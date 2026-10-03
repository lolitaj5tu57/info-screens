const { test, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

process.env.RECEPTIONIST_KEY = "test-receptionist";
process.env.OBSERVER_KEY = "test-observer";
process.env.SAFETY_KEY = "test-safety";

const storage = require("../src/server/storage/storage-service");
const persistence = require("../src/server/storage/persistence");
const raceService = require("../src/server/services/race-service");
const driverService = require("../src/server/services/driver-service");
const {
    raceState,
    SESSION_STATES,
    RACE_MODES,
} = require("../src/server/state/race-state");

let tempDir;

function resetRace() {
    raceService.restoreSessions([], null);
    raceState.sessionState = null;
    raceState.mode = null;
    raceState.timer = 0;
}

// Saves to disk and reads it back, like a real restart would.
function restart(raceEndsAt) {
    const file = path.join(tempDir, "state.json");
    storage.saveState(persistence.createSnapshot(raceEndsAt), file);
    resetRace();
    return storage.loadState(file);
}

beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "racetrack-"));
    resetRace();
});

afterEach(() => {
    fs.rmSync(tempDir, { recursive: true, force: true });
});

test("saves state to a file and loads the same data back", () => {
    const file = path.join(tempDir, "nested", "state.json");
    const state = { version: 1, sessions: [], mode: "Safe" };

    storage.saveState(state, file);

    assert.deepStrictEqual(storage.loadState(file), state);
    assert.strictEqual(fs.existsSync(`${file}.tmp`), false);
});

test("returns null when there is no saved file yet", () => {
    assert.strictEqual(
        storage.loadState(path.join(tempDir, "missing.json")),
        null,
    );
});

test("returns null instead of crashing when the file is broken", (t) => {
    const file = path.join(tempDir, "state.json");
    fs.writeFileSync(file, "{ not json");
    t.mock.method(console, "warn", () => {});

    assert.strictEqual(storage.loadState(file), null);
});

test("restores sessions, drivers and the current session", () => {
    const first = raceService.createSession();
    raceService.createSession();
    driverService.addDriver(first, "Ana");
    driverService.addDriver(first, "Bia");

    const snapshot = restart(null);
    assert.strictEqual(raceService.getSessions().length, 0);

    persistence.applySnapshot(snapshot);

    const sessions = raceService.getSessions();
    assert.strictEqual(sessions.length, 2);
    assert.deepStrictEqual(
        sessions[0].drivers.map((driver) => driver.name),
        ["Ana", "Bia"],
    );
    assert.strictEqual(raceState.sessionState, SESSION_STATES.UPCOMING);
    // The current session must be the same object that is in the list,
    // otherwise changes to one would not show up in the other.
    assert.strictEqual(raceService.getCurrentSession(), sessions[0]);
});

test("resumes a running race with the time that was left", () => {
    raceService.createSession();
    raceService.startSession();
    raceState.timer = 60000;
    const now = Date.now();

    const snapshot = restart(now + 40000);
    const remaining = persistence.applySnapshot(snapshot, now + 10000);

    assert.strictEqual(remaining, 30000);
    assert.strictEqual(raceState.timer, 30000);
    assert.strictEqual(raceState.sessionState, SESSION_STATES.ACTIVE);
    assert.strictEqual(raceState.mode, RACE_MODES.SAFE);
});

test("comes back in Finish mode when the time ran out during the restart", () => {
    raceService.createSession();
    raceService.startSession();
    raceState.mode = RACE_MODES.HAZARD;
    const now = Date.now();

    const snapshot = restart(now + 5000);
    const remaining = persistence.applySnapshot(snapshot, now + 20000);

    assert.strictEqual(remaining, 0);
    assert.strictEqual(raceState.timer, 0);
    assert.strictEqual(raceState.mode, RACE_MODES.FINISH);
    // The session stays Active so the safety official can still end it.
    assert.strictEqual(raceState.sessionState, SESSION_STATES.ACTIVE);
});

test("keeps a stopped timer as it was", () => {
    raceService.createSession();
    raceService.startSession();
    raceState.mode = RACE_MODES.FINISH;
    raceState.timer = 12000;

    const remaining = persistence.applySnapshot(restart(null));

    assert.strictEqual(remaining, 0);
    assert.strictEqual(raceState.timer, 12000);
    assert.strictEqual(raceState.mode, RACE_MODES.FINISH);
});

const { test, beforeEach } = require("node:test");
const assert = require("node:assert");

const raceService = require("../src/server/services/race-service");
const { raceState } = require("../src/server/state/race-state");

beforeEach(() => {
    raceService.resetSessions();
    raceState.session = null;
    raceState.sessionState = null;
    raceState.mode = null;
    raceState.timer = 0;
});

test("numbers sessions in the order they are created", () => {
    const first = raceService.createSession();
    const second = raceService.createSession();
    const third = raceService.createSession();

    assert.deepStrictEqual(
        [first.number, second.number, third.number],
        [1, 2, 3],
    );
});

test("a session keeps its number after an earlier one finishes", () => {
    raceService.createSession();
    raceService.createSession();
    raceService.startSession();
    raceService.finishSession();
    raceService.endSession();
    raceService.startSession();

    assert.deepStrictEqual(
        raceService.getSessions().map((s) => s.number),
        [2],
    );
});

test("a new session never takes a number that is still in use", () => {
    raceService.createSession();
    const second = raceService.createSession();
    raceService.createSession();
    raceService.removeSession(second.id);

    assert.strictEqual(raceService.createSession().number, 4);
});

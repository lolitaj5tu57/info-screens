const { test, beforeEach } = require("node:test");
const assert = require("node:assert");

process.env.NODE_ENV = "development";
process.env.PERSIST = "false";
process.env.RECEPTIONIST_KEY = "receptionist-key";
process.env.OBSERVER_KEY = "observer-key";
process.env.SAFETY_KEY = "safety-key";

const raceService = require("../src/server/services/race-service");
const driverService = require("../src/server/services/driver-service");
const { setupSocketEvents } = require("../src/server/socket/events");
const { raceState } = require("../src/server/state/race-state");

const LOCKED = /after the race has started/;

beforeEach(() => {
    raceService.resetSessions();
    raceState.session = null;
    raceState.sessionState = null;
    raceState.mode = null;
    raceState.timer = 0;
});

// A session with two drivers whose race the Safety Official has started.
function startedSession() {
    const session = raceService.createSession();
    driverService.addDriver(session, "Ana");
    driverService.addDriver(session, "Bia");
    raceService.startSession();
    return session;
}

function driverNames(session) {
    return session.drivers.map((driver) => driver.name);
}

test("a driver cannot be added once the race has started", () => {
    const session = startedSession();

    assert.throws(() => driverService.addDriver(session, "Cai"), LOCKED);
    assert.deepStrictEqual(driverNames(session), ["Ana", "Bia"]);
});

test("a driver cannot be renamed once the race has started", () => {
    const session = startedSession();

    assert.throws(
        () => driverService.editDriver(session, "Ana", "Ann"),
        LOCKED,
    );
    assert.deepStrictEqual(driverNames(session), ["Ana", "Bia"]);
});

test("a driver cannot be removed once the race has started", () => {
    const session = startedSession();

    assert.throws(() => driverService.removeDriver(session, "Ana"), LOCKED);
    assert.deepStrictEqual(driverNames(session), ["Ana", "Bia"]);
});

test("drivers stay locked after the race has finished", () => {
    const session = startedSession();
    raceService.finishSession();
    raceService.endSession();

    assert.throws(() => driverService.addDriver(session, "Cai"), LOCKED);
});

test("the next session can still be changed while a race is running", () => {
    startedSession();
    const next = raceService.createSession();

    driverService.addDriver(next, "Cai");
    driverService.addDriver(next, "Dan");
    driverService.editDriver(next, "Cai", "Cid");
    driverService.removeDriver(next, "Dan");

    assert.deepStrictEqual(driverNames(next), ["Cid"]);
});

// Just enough of Socket.IO to run the event handlers without a real server.
function connectReceptionist() {
    const io = {
        handlers: {},
        on(event, handler) {
            this.handlers[event] = handler;
        },
        emit() {},
    };
    setupSocketEvents(io);

    const socket = {
        handshake: { auth: { role: "receptionist" } },
        handlers: {},
        errors: [],
        join() {},
        on(event, handler) {
            this.handlers[event] = handler;
        },
        emit(event, payload) {
            if (event === "command:error") {
                this.errors.push(payload.message);
            }
        },
    };
    io.handlers.connection(socket);
    return socket;
}

test("the front desk gets an error when it changes a started race", () => {
    const session = startedSession();
    const receptionist = connectReceptionist();
    const sessionId = session.id;

    receptionist.handlers["driver:add"]({ sessionId, name: "Cai" });
    receptionist.handlers["driver:edit"]({
        sessionId,
        currentName: "Ana",
        newName: "Ann",
    });
    receptionist.handlers["driver:remove"]({ sessionId, name: "Bia" });

    assert.strictEqual(receptionist.errors.length, 3);
    for (const message of receptionist.errors) {
        assert.match(message, LOCKED);
    }
    assert.deepStrictEqual(driverNames(session), ["Ana", "Bia"]);
});

const { test, beforeEach, afterEach, mock } = require("node:test");
const assert = require("node:assert");

process.env.NODE_ENV = "development";
process.env.RECEPTIONIST_KEY = "receptionist-key";
process.env.OBSERVER_KEY = "observer-key";
process.env.SAFETY_KEY = "safety-key";

const storage = require("../src/server/storage/storage-service");
const raceService = require("../src/server/services/race-service");
const { raceState } = require("../src/server/state/race-state");

// events.js reads PERSIST from config when it is loaded, so each test loads
// a fresh copy of both with the flag it needs.
function loadEvents(persist) {
    process.env.PERSIST = persist;
    delete require.cache[require.resolve("../src/server/config/config")];
    delete require.cache[require.resolve("../src/server/socket/events")];
    return require("../src/server/socket/events");
}

// Just enough of Socket.IO to run the handlers without a real server.
function createFakeIo() {
    return {
        handlers: {},
        emitted: [],

        on(event, handler) {
            this.handlers[event] = handler;
        },

        emit(event, payload) {
            this.emitted.push({ event, payload });
        },

        to(room) {
            return {
                emit: (event, payload) => {
                    this.emitted.push({ room, event, payload });
                },
            };
        },
    };
}

function connect(io, role) {
    const socket = {
        handshake: { auth: { role } },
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

let saveState;
let loadState;

beforeEach(() => {
    raceService.resetSessions();
    raceState.session = null;
    raceState.sessionState = null;
    raceState.mode = null;
    raceState.timer = 0;
    saveState = mock.method(storage, "saveState", () => {});
    loadState = mock.method(storage, "loadState", () => null);
});

afterEach(() => {
    mock.restoreAll();
});

test("a successful command saves the state", () => {
    const io = createFakeIo();
    loadEvents("true").setupSocketEvents(io);
    const receptionist = connect(io, "receptionist");

    receptionist.handlers["session:create"]();

    assert.strictEqual(saveState.mock.callCount(), 1);
    const snapshot = saveState.mock.calls[0].arguments[0];
    assert.strictEqual(snapshot.sessions.length, 1);
    assert.strictEqual(snapshot.currentSessionId, snapshot.sessions[0].id);

    const status = io.emitted.find(
        (event) => event.event === "persistence:status",
    );
    assert.ok(status);
    assert.strictEqual(status.payload.success, true);
});

test("a failed command does not save the state", () => {
    const io = createFakeIo();
    loadEvents("true").setupSocketEvents(io);
    const receptionist = connect(io, "receptionist");
    const display = connect(io, "display");

    receptionist.handlers["driver:add"]({ sessionId: "missing", name: "Ana" });
    display.handlers["race:start"]();

    assert.strictEqual(receptionist.errors.length, 1);
    assert.strictEqual(display.errors.length, 1);
    assert.strictEqual(saveState.mock.callCount(), 0);
});

test("restores the saved state when the server starts", () => {
    const session = {
        id: "saved",
        number: 4,
        status: "Upcoming",
        drivers: [],
        cars: [],
        laps: [],
        lastCrossingTime: {},
    };
    loadState.mock.mockImplementation(() => ({
        version: 1,
        sessions: [session],
        currentSessionId: "saved",
        sessionState: "Upcoming",
        mode: null,
        timer: 0,
        raceEndsAt: null,
    }));

    loadEvents("true").setupSocketEvents(createFakeIo());

    assert.strictEqual(loadState.mock.callCount(), 1);
    assert.strictEqual(raceService.getCurrentSession().number, 4);
});

test("with PERSIST=false nothing is read or written", () => {
    loadState.mock.mockImplementation(() => {
        throw new Error("loadState should not be called");
    });
    const io = createFakeIo();
    loadEvents("false").setupSocketEvents(io);
    const receptionist = connect(io, "receptionist");

    receptionist.handlers["session:create"]();

    assert.strictEqual(loadState.mock.callCount(), 0);
    assert.strictEqual(saveState.mock.callCount(), 0);
    assert.strictEqual(raceService.getSessions().length, 1);
});

test("a save failure reports an error without crashing", () => {
    saveState.mock.mockImplementation(() => {
        throw new Error("Simulated disk error");
    });
    const io = createFakeIo();

    loadEvents("true").setupSocketEvents(io);
    const receptionist = connect(io, "receptionist");
    receptionist.handlers["session:create"]();
    const status = io.emitted.find(
        (event) => event.event === "persistence:status",
    );

    assert.ok(status);
    assert.strictEqual(status.payload.success, false);
    assert.match(
        status.payload.message,
        /Could not save race state: Simulated disk error/,
    );
    // The command still changes in-memory state.
    assert.strictEqual(raceService.getSessions().length, 1);
    assert.strictEqual(saveState.mock.callCount(), 1);
});

test("persistence status is sent only to the employees room", () => {
    const io = createFakeIo();
    loadEvents("true").setupSocketEvents(io);
    const receptionist = connect(io, "receptionist");
    receptionist.handlers["session:create"]();
    const status = io.emitted.find(
        (event) => event.event === "persistence:status",
    );

    assert.ok(status, "persistence status should be emitted");
    assert.strictEqual(status.room, "employees");
    assert.strictEqual(status.payload.success, true);

    // Status must not be emitted as a global broadcast.
    assert.strictEqual(
        io.emitted.some(
            (event) =>
                event.event === "persistence:status" &&
                !event.room,
        ),
        false,
    );
});

const { test, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const { io } = require("socket.io-client");
process.env.NODE_ENV = "development";
process.env.PERSIST = "false";
process.env.RECEPTIONIST_KEY = "test-receptionist";
process.env.OBSERVER_KEY = "test-observer";
process.env.SAFETY_KEY = "test-safety";
const { setupSocketServer } = require("../src/server/socket/socket-server");
const {
    RECEPTIONIST_KEY,
    OBSERVER_KEY,
    SAFETY_KEY,
} = require("../src/server/config/config");
const raceService = require("../src/server/services/race-service");
const { raceState } = require("../src/server/state/race-state");
const { cleanup } = require("../src/server/socket/events");

let httpServer;
let ioServer;
let port;

function listen(server) {
    return new Promise((resolve) => {
        server.listen(0, () => {
            resolve(server.address().port);
        });
    });
}

function connectClient(role, key) {
    return new Promise((resolve, reject) => {
        const client = io(`http://localhost:${port}`, {
            autoConnect: false,
            auth: { role, key },
        });
        client.once("connect", () => resolve(client));
        client.once("connect_error", reject);
        client.connect();
    });
}

function connectDisplay() {
    return io(`http://localhost:${port}`, {
        autoConnect: false,
        auth: { role: "display" },
    });
}

function waitForEvent(socket, event) {
    return new Promise((resolve) => {
        socket.once(event, resolve);
    });
}

function resetRaceState() {
    raceService.resetSessions();
    raceState.session = null;
    raceState.sessionState = null;
    raceState.mode = null;
    raceState.timer = 0;
}

async function createSession(client) {
    const sessionsPromise = waitForEvent(client, "sessions:update");
    client.emit("session:create");
    const payload = await sessionsPromise;
    return payload.sessions[0];
}

async function addDriver(client, sessionId, name) {
    const sessionsPromise = waitForEvent(client, "sessions:update");
    client.emit("driver:add", { sessionId, name });
    const payload = await sessionsPromise;
    return payload.sessions[0];
}

before(async () => {
    httpServer = http.createServer();
    ioServer = setupSocketServer(httpServer);
    port = await listen(httpServer);
});

beforeEach(() => {
    resetRaceState();
});

after(async () => {
    cleanup();
    ioServer.close();
    httpServer.close();
});

test("display receives initial race state", async () => {
    const client = connectDisplay();
    const promise = waitForEvent(client, "race:state");
    client.connect();
    const payload = await promise;
    assert.ok("sessionState" in payload);
    assert.ok("mode" in payload);
    client.disconnect();
});

test("display receives initial sessions", async () => {
    const client = connectDisplay();
    const promise = waitForEvent(client, "sessions:update");
    client.connect();
    const payload = await promise;
    assert.ok(Array.isArray(payload.sessions));
    client.disconnect();
});

test("receptionist can create a session", async () => {
    const client = await connectClient("receptionist", RECEPTIONIST_KEY);
    const session = await createSession(client);
    assert.equal(session.status, "Upcoming");
    client.disconnect();
});

test("receptionist cannot remove the current session", async () => {
    const client = await connectClient("receptionist", RECEPTIONIST_KEY);
    const session = await createSession(client);
    const errorPromise = waitForEvent(client, "command:error");
    client.emit("session:remove", {
        sessionId: session.id,
    });
    const payload = await errorPromise;
    assert.match(payload.message, /No session found/i);
    client.disconnect();
});

test("receptionist can remove a session if it is not current", async () => {
    const client = await connectClient("receptionist", RECEPTIONIST_KEY);
    const currentSession = await createSession(client);
    const secondSessionPromise = waitForEvent(client, "sessions:update");
    client.emit("session:create");
    const secondPayload = await secondSessionPromise;
    const secondSession = secondPayload.sessions.find(
        (session) => session.id !== currentSession.id,
    );
    const removePromise = waitForEvent(client, "sessions:update");
    client.emit("session:remove", {
        sessionId: secondSession.id,
    });
    const payload = await removePromise;
    assert.equal(payload.sessions.length, 1);
    assert.equal(payload.sessions[0].id, currentSession.id);
    client.disconnect();
});

test("receptionist can add a driver", async () => {
    const client = await connectClient("receptionist", RECEPTIONIST_KEY);
    const session = await createSession(client);
    const updatedSession = await addDriver(client, session.id, "John Smith");
    assert.equal(updatedSession.drivers.length, 1);
    assert.equal(updatedSession.drivers[0].name, "John Smith");
    client.disconnect();
});

test("receptionist can edit a driver", async () => {
    const client = await connectClient("receptionist", RECEPTIONIST_KEY);
    const session = await createSession(client);
    await addDriver(client, session.id, "John Smith");
    const sessionsPromise = waitForEvent(client, "sessions:update");
    client.emit("driver:edit", {
        sessionId: session.id,
        currentName: "John Smith",
        newName: "Michael Smith",
    });
    const payload = await sessionsPromise;
    assert.equal(payload.sessions[0].drivers[0].name, "Michael Smith");
    client.disconnect();
});

test("receptionist can remove a driver", async () => {
    const client = await connectClient("receptionist", RECEPTIONIST_KEY);
    const session = await createSession(client);
    await addDriver(client, session.id, "John Smith");
    const sessionsPromise = waitForEvent(client, "sessions:update");
    client.emit("driver:remove", {
        sessionId: session.id,
        name: "John Smith",
    });
    const payload = await sessionsPromise;
    assert.equal(payload.sessions[0].drivers.length, 0);
    client.disconnect();
});

test("safety can start a race", async () => {
    const receptionist = await connectClient(
        "receptionist",
        RECEPTIONIST_KEY,
    );
    await createSession(receptionist);
    receptionist.disconnect();
    const safety = await connectClient("safety", SAFETY_KEY);
    const statePromise = waitForEvent(safety, "race:state");
    safety.emit("race:start");
    const payload = await statePromise;
    assert.equal(payload.sessionState, "Active");
    assert.equal(payload.mode, "Safe");
    safety.disconnect();
});

test("safety can change race mode", async () => {
    const receptionist = await connectClient(
        "receptionist",
        RECEPTIONIST_KEY,
    );
    await createSession(receptionist);
    receptionist.disconnect();
    const safety = await connectClient("safety", SAFETY_KEY);
    const startPromise = waitForEvent(safety, "race:state");
    safety.emit("race:start");
    await startPromise;
    const modePromise = waitForEvent(safety, "race:state");
    safety.emit("race:mode", { mode: "Hazard" });
    const payload = await modePromise;
    assert.equal(payload.mode, "Hazard");
    safety.disconnect();
});

test("safety can end a session from Finish mode", async () => {
    const receptionist = await connectClient(
        "receptionist",
        RECEPTIONIST_KEY,
    );
    await createSession(receptionist);
    receptionist.disconnect();
    const safety = await connectClient("safety", SAFETY_KEY);
    let statePromise = waitForEvent(safety, "race:state");
    safety.emit("race:start");
    await statePromise;
    statePromise = waitForEvent(safety, "race:state");
    safety.emit("race:mode", { mode: "Finish" });
    await statePromise;
    statePromise = waitForEvent(safety, "race:state");
    safety.emit("race:end-session");
    const payload = await statePromise;
    assert.equal(payload.sessionState, "Finished");
    assert.equal(payload.mode, "Danger");
    safety.disconnect();
});

test("observer can record a lap", async () => {
    const receptionist = await connectClient(
        "receptionist",
        RECEPTIONIST_KEY,
    );
    const session = await createSession(receptionist);
    const updatedSession = await addDriver(
        receptionist,
        session.id,
        "John Smith",
    );
    const carNumber = updatedSession.drivers[0].carNumber;
    receptionist.disconnect();
    const safety = await connectClient("safety", SAFETY_KEY);
    const statePromise = waitForEvent(safety, "race:state");
    safety.emit("race:start");
    await statePromise;
    safety.disconnect();
    const observer = await connectClient("observer", OBSERVER_KEY);
    const leaderboardPromise = waitForEvent(
        observer,
        "leaderboard:update",
    );
    observer.emit("lap:record", { carNumber });
    const payload = await leaderboardPromise;
    const row = payload.rows.find(
        (item) => item.carNumber === carNumber,
    );
    assert.ok(row);
    assert.equal(row.currentLap, 1);
    observer.disconnect();
});

test("display receives session updates", async () => {
    const display = connectDisplay();
    const initialPromise = waitForEvent(display, "sessions:update");
    display.connect();
    await initialPromise;
    const receptionist = await connectClient(
        "receptionist",
        RECEPTIONIST_KEY,
    );
    const displayUpdatePromise = waitForEvent(
        display,
        "sessions:update",
    );
    receptionist.emit("session:create");
    const payload = await displayUpdatePromise;
    assert.equal(payload.sessions.length, 1);
    assert.equal(payload.sessions[0].status, "Upcoming");
    receptionist.disconnect();
    display.disconnect();
});

test("display receives leaderboard updates", async () => {
    const display = connectDisplay();
    display.connect();
    await waitForEvent(display, "leaderboard:update");
    const receptionist = await connectClient(
        "receptionist",
        RECEPTIONIST_KEY,
    );
    const sessionLeaderboardPromise = waitForEvent(
        display,
        "leaderboard:update",
    );
    const session = await createSession(receptionist);
    await sessionLeaderboardPromise;
    const driverLeaderboardPromise = waitForEvent(
        display,
        "leaderboard:update",
    );
    receptionist.emit("driver:add", {
        sessionId: session.id,
        name: "John Smith",
    });
    const payload = await driverLeaderboardPromise;
    assert.equal(payload.rows.length, 1);
    assert.equal(payload.rows[0].driverName, "John Smith");
    receptionist.disconnect();
    display.disconnect();
});

test("display receives race state updates", async () => {
    const display = connectDisplay();
    display.connect();
    await waitForEvent(display, "race:state");

    const receptionist = await connectClient(
        "receptionist",
        RECEPTIONIST_KEY,
    );
    await createSession(receptionist);
    receptionist.disconnect();
    const safety = await connectClient("safety", SAFETY_KEY);
    const statePromise = waitForEvent(display, "race:state");
    safety.emit("race:start");
    const payload = await statePromise;
    assert.equal(payload.sessionState, "Active");
    assert.equal(payload.mode, "Safe");
    safety.disconnect();
    display.disconnect();
});

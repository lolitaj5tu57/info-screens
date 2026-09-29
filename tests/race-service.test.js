const { test, beforeEach } = require("node:test");
const assert = require("node:assert");

const raceService = require("../src/server/services/race-service");
const {
    raceState,
    SESSION_STATES,
    RACE_MODES,
} = require("../src/server/state/race-state");

beforeEach(() => {
    raceService.resetSessions();
    raceState.session = null;
    raceState.sessionState = null;
    raceState.mode = null;
    raceState.timer = 0;
});

test("creates a session and makes it the current upcoming session", () => {
    const session = raceService.createSession();
    assert.ok(session);
    assert.strictEqual(raceState.session, session);
    assert.strictEqual(
        raceState.sessionState,
        SESSION_STATES.UPCOMING
    );
});

test("starts the current upcoming session", () => {
    const session = raceService.createSession();
    const result = raceService.startSession();
    assert.strictEqual(result, true);
    assert.strictEqual(
        raceState.sessionState,
        SESSION_STATES.ACTIVE
    );
    assert.strictEqual(
        raceState.mode,
        RACE_MODES.SAFE
    );
    assert.strictEqual(
        session.status,
        SESSION_STATES.ACTIVE
    );
});

test("finishes the current active session", () => {
    raceService.createSession();
    raceService.startSession();
    const result = raceService.finishSession();
    assert.strictEqual(result, true);
    assert.strictEqual(raceState.sessionState, SESSION_STATES.ACTIVE);
    assert.strictEqual(raceState.mode, RACE_MODES.FINISH);
});

test("ends a finished race session", () => {
    raceService.createSession();
    raceService.startSession();
    raceService.finishSession();
    const result = raceService.endSession();
    assert.strictEqual(result, true);
    assert.strictEqual(raceState.sessionState, SESSION_STATES.FINISHED);
    assert.strictEqual(raceState.mode, RACE_MODES.DANGER);
    assert.strictEqual(raceState.session.status, SESSION_STATES.FINISHED);
});

test("moves to the next session after the current session is finished", () => {
    raceService.createSession();
    raceService.startSession();
    raceService.finishSession();
    raceService.endSession();
    const secondSession = raceService.createSession();
    const result = raceService.startSession();
    assert.strictEqual(result, true);
    assert.strictEqual(raceState.session, secondSession);
    assert.strictEqual(raceState.sessionState, SESSION_STATES.ACTIVE);
    assert.strictEqual(raceState.mode, RACE_MODES.SAFE);
});

test("cannot start an already active session", () => {
    raceService.createSession();
    raceService.startSession();
    const result = raceService.startSession();
    assert.strictEqual(result, false);
    assert.strictEqual(raceState.sessionState, SESSION_STATES.ACTIVE);
});

test("cannot finish a session that is not active", () => {
    raceService.createSession();
    const result = raceService.finishSession();
    assert.strictEqual(result, false);
    assert.strictEqual(raceState.sessionState, SESSION_STATES.UPCOMING);
});

test("cannot end a session before finish mode", () => {
    raceService.createSession();
    raceService.startSession();
    const result = raceService.endSession();
    assert.strictEqual(result, false);
    assert.strictEqual(raceState.sessionState, SESSION_STATES.ACTIVE);
    assert.strictEqual(raceState.mode, RACE_MODES.SAFE);
});

test("cannot change race mode after finish", () => {
    raceService.createSession();
    raceService.startSession();
    raceService.finishSession();
    const result = raceService.changeMode(RACE_MODES.SAFE);
    assert.strictEqual(result, false);
    assert.strictEqual(raceState.mode, RACE_MODES.FINISH);
});

test("removes a session from the queue", () => {
    raceService.createSession();
    const session = raceService.createSession();
    const result = raceService.removeSession(session.id);
    assert.strictEqual(result, true);
    assert.strictEqual(raceService.getSession(session.id), undefined);
});

test("cannot remove the current active session", () => {
    const session = raceService.createSession();
    raceService.startSession();
    const result = raceService.removeSession(session.id);
    assert.strictEqual(result, false);
    assert.strictEqual(raceState.session, session);
});

test("returns only unfinished sessions", () => {
    const firstSession = raceService.createSession();
    raceService.startSession();
    raceService.finishSession();
    raceService.endSession();
    const secondSession = raceService.createSession();
    const sessions = raceService.getSessions();
    assert.strictEqual(sessions.includes(firstSession), false);
    assert.strictEqual(sessions.includes(secondSession), true);
});

test("returns a session by id", () => {
    const session = raceService.createSession();
    const result = raceService.getSession(session.id);
    assert.strictEqual(result, session);
});

test("returns undefined for an unknown session id", () => {
    const result = raceService.getSession("unknown-id")
    assert.strictEqual(result, undefined);
});

test("returns the current session", () => {
    const session = raceService.createSession();
    const result = raceService.getCurrentSession();
    assert.strictEqual(result, session);
});

test("changes the race mode during an active session", () => {
    raceService.createSession();
    raceService.startSession();
    const result = raceService.changeMode(RACE_MODES.HAZARD);
    assert.strictEqual(result, true);
    assert.strictEqual(raceState.mode, RACE_MODES.HAZARD);
});

test("changes race mode from hazard to danger", () => {
    raceService.createSession();
    raceService.startSession();
    raceService.changeMode(RACE_MODES.HAZARD);
    const result = raceService.changeMode(RACE_MODES.DANGER);
    assert.strictEqual(result, true);
    assert.strictEqual(raceState.mode, RACE_MODES.DANGER);
});

test("cannot change race mode when session is not active", () => {
    raceService.createSession();
    const result = raceService.changeMode(RACE_MODES.HAZARD);
    assert.strictEqual(result, false);
    assert.strictEqual(raceState.mode, null);
});

test("cannot change to an invalid race mode", () => {
    raceService.createSession();
    raceService.startSession();
    const result = raceService.changeMode("InvalidMode");
    assert.strictEqual(result, false);
    assert.strictEqual(raceState.mode, RACE_MODES.SAFE);
});

test("cannot remove a session that does not exist", () => {
    const result = raceService.removeSession("unknown-id");
    assert.strictEqual(result, false);
});

test("cannot set current session when queue is empty", () => {
    const result = raceService.setCurrentSession();
    assert.strictEqual(result, false);
    assert.strictEqual(raceState.session, null);
});

test("sets the next session as current", () => {
    raceService.createSession();
    const secondSession = raceService.createSession();
    raceService.startSession();
    raceService.finishSession();
    raceService.endSession();
    const result = raceService.setCurrentSession();
    assert.strictEqual(result, true);
    assert.strictEqual(raceState.session, secondSession);
    assert.strictEqual(raceState.sessionState, SESSION_STATES.UPCOMING);
});

test("cannot move to the next session when current session is the last one", () => {
    const session = raceService.createSession();
    raceService.startSession();
    raceService.finishSession();
    raceService.endSession();
    const result = raceService.setCurrentSession();
    assert.strictEqual(result, false);
    assert.strictEqual(raceState.session, session);
});

test("adds a new session without replacing the current session", () => {
    const firstSession = raceService.createSession();
    const secondSession = raceService.createSession();
    assert.strictEqual(raceState.session, firstSession);
    assert.notStrictEqual(raceState.session, secondSession);
    assert.strictEqual(raceState.sessionState, SESSION_STATES.UPCOMING);
});

test("returns sessions in queue order", () => {
    const firstSession = raceService.createSession();
    const secondSession = raceService.createSession();
    const thirdSession = raceService.createSession();
    const sessions = raceService.getSessions();
    assert.deepStrictEqual(sessions, [
        firstSession,
        secondSession,
        thirdSession
    ]);
});

test("excludes a finished session from the queue", () => {
    const firstSession = raceService.createSession();
    const secondSession = raceService.createSession();
    raceService.startSession();
    raceService.finishSession();
    raceService.endSession();
    const sessions = raceService.getSessions();
    assert.strictEqual(sessions.includes(firstSession), false);
    assert.strictEqual(sessions.includes(secondSession), true);
});

test("cannot finish a session that is already in finish mode", () => {
    raceService.createSession();
    raceService.startSession();
    const firstResult = raceService.finishSession();
    const secondResult = raceService.finishSession();
    assert.strictEqual(firstResult, true);
    assert.strictEqual(secondResult, false);
    assert.strictEqual(raceState.mode, RACE_MODES.FINISH);
});

test("changes race mode from safe to danger", () => {
    raceService.createSession();
    raceService.startSession();
    const result = raceService.changeMode(RACE_MODES.DANGER);
    assert.strictEqual(result, true);
    assert.strictEqual(raceState.mode, RACE_MODES.DANGER);
});

test("can finish a session directly from safe mode", () => {
    raceService.createSession();
    raceService.startSession();
    const result = raceService.finishSession();
    assert.strictEqual(result, true);
    assert.strictEqual(raceState.mode, RACE_MODES.FINISH);
    assert.strictEqual(raceState.sessionState, SESSION_STATES.ACTIVE);
});

const { createRaceSession } = require("../models/race-session");
const {
    raceState,
    SESSION_STATES,
    RACE_MODES,
    changeSessionState,
    changeRaceMode
} = require("../state/race-state");
const sessions = [];

function createSession() {
    const number = Math.max(0, ...sessions.map((s) => s.number)) + 1;
    const session = createRaceSession(number);
    sessions.push(session);
    if (raceState.session === null) {
        setCurrentSession();
    }
    return session;
}

function removeSession(sessionId) {
    const index = sessions.findIndex(
        session => session.id === sessionId
    );
    if (index === -1 || raceState.session?.id === sessionId) {
        return false;
    }
    sessions.splice(index, 1);
    return true;
}

function setCurrentSession() {
    if (sessions.length === 0) {
        return false;
    }
    if (raceState.session === null) {
        raceState.session = sessions[0];
    } else {
        const currentIndex = sessions.findIndex(
            session => session.id === raceState.session.id
        );
        if (currentIndex === -1 || currentIndex + 1 >= sessions.length) {
            return false;
        }
        raceState.session = sessions[currentIndex + 1];
    }
    raceState.sessionState = SESSION_STATES.UPCOMING;
    return true;
}

function startSession() {
    if (raceState.session === null) {
        return false;
    }
    if (raceState.sessionState === SESSION_STATES.FINISHED) {
        if (!setCurrentSession()) {
            return false;
        }
    }
    if (!changeSessionState(SESSION_STATES.ACTIVE)) {
        return false;
    }
    raceState.mode = RACE_MODES.SAFE;
    raceState.session.status = SESSION_STATES.ACTIVE;
    return true;
}

function finishSession() {
    if (raceState.session === null) {
        return false;
    }
    if (!changeRaceMode(RACE_MODES.FINISH)) {
        return false;
    }
    return true;
}

function endSession() {
    if (raceState.session === null) {
        return false;
    }
    if (raceState.mode !== RACE_MODES.FINISH) {
        return false;
    }
    if (!changeSessionState(SESSION_STATES.FINISHED)) {
        return false;
    }
    raceState.session.status = SESSION_STATES.FINISHED;
    raceState.mode = RACE_MODES.DANGER;
    return true;
}

function changeMode(toMode) {
    if (raceState.session === null) {
        return false;
    }
    if (raceState.session.status !== SESSION_STATES.ACTIVE) {
        return false;
    }
    if (!changeRaceMode(toMode)) {
        return false;
    }
    return true;
}

function getSessions() {
    return sessions.filter(
        session => session.status !== SESSION_STATES.FINISHED
    );
}

function getSession(sessionId) {
    return sessions.find(session => session.id === sessionId);
}

function getCurrentSession() {
    return raceState.session;
}

function resetSessions() {
    sessions.length = 0;
}

function exportSessions() {
    return sessions;
}

function restoreSessions(savedSessions, currentSessionId) {
    sessions.splice(0, sessions.length, ...savedSessions);
    raceState.session =
        sessions.find(session => session.id === currentSessionId) || null;
}

module.exports = {
    createSession,
    removeSession,
    setCurrentSession,
    startSession,
    finishSession,
    endSession,
    changeMode,
    getSessions,
    getSession,
    getCurrentSession,
    resetSessions,
    exportSessions,
    restoreSessions,
}

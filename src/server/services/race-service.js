const { createRaceSession } = require("../models/race-session");
const {
    raceState,
    SESSION_STATES,
    RACE_MODES,
    changeSessionState,
    changeRaceMode
} = require("../state/race-state");
const upcomingSessions = [];

function createSession() {
    const session = createRaceSession();
    upcomingSessions.push(session);
    if (raceState.session === null) {
        setCurrentSession();
    }
    return session;
}

function removeSession(sessionId) {
    const index = upcomingSessions.findIndex(
        session => session.id === sessionId
    );
    if (index === -1) {
        return false;
    }
    upcomingSessions.splice(index, 1);
    return true;
}

function setCurrentSession() {
    if (upcomingSessions.length === 0) {
        return false;
    }
    const upcomingSession = upcomingSessions[0];
    removeSession(upcomingSession.id);
    raceState.session = upcomingSession;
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
    return true;
}

function changeMode(toMode) {
    if (raceState.session === null) {
        return false;
    }
    if (!changeRaceMode(toMode)) {
        return false;
    }
    return true;
}

function getSessions() {
    return upcomingSessions;
}

function getSession(sessionId) {
    return upcomingSessions.find(session => session.id === sessionId);
}

function getCurrentSession() {
    return raceState.session;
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
    getCurrentSession
}

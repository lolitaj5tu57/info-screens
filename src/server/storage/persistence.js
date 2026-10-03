const raceService = require("../services/race-service");
const { raceState, RACE_MODES } = require("../state/race-state");

const SNAPSHOT_VERSION = 1;

// The current session is saved as an id, because raceState.session points at
// one of the objects in the sessions list and JSON can't keep that link.
// A running timer is saved as the moment the race ends (raceEndsAt), so it
// keeps counting down correctly even while the server is off.
function createSnapshot(raceEndsAt = null) {
    return {
        version: SNAPSHOT_VERSION,
        sessions: raceService.exportSessions(),
        currentSessionId: raceState.session ? raceState.session.id : null,
        sessionState: raceState.sessionState,
        mode: raceState.mode,
        timer: raceState.timer,
        raceEndsAt,
    };
}

// Puts a saved snapshot back into memory. Returns how many milliseconds the
// race timer still has to run, or 0 when there is no timer to resume.
function applySnapshot(snapshot, now = Date.now()) {
    raceService.restoreSessions(snapshot.sessions, snapshot.currentSessionId);
    raceState.sessionState = snapshot.sessionState;
    raceState.mode = snapshot.mode;
    raceState.timer = snapshot.timer;

    if (snapshot.raceEndsAt === null) {
        return 0;
    }

    const remaining = snapshot.raceEndsAt - now;
    if (remaining > 0) {
        raceState.timer = remaining;
        return remaining;
    }

    // The race ran out while the server was down.
    raceState.timer = 0;
    raceState.mode = RACE_MODES.FINISH;
    return 0;
}

module.exports = {
    SNAPSHOT_VERSION,
    createSnapshot,
    applySnapshot,
};

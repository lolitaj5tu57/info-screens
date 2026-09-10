const { SESSION_STATES } = require("../state/race-state");

function createRaceSession() {
    return {
        status: SESSION_STATES.UPCOMING,
        drivers: [],
        cars: [],
        laps: [],
        lastCrossingTime: {},
        timeRemaining: null,
    };
}

module.exports = {
    createRaceSession,
};

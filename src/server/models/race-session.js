const { randomUUID } = require("node:crypto");
const { SESSION_STATES } = require("../state/race-state");

function createRaceSession() {
    return {
        id: randomUUID(),
        status: SESSION_STATES.UPCOMING,
        drivers: [],
        cars: [],
        laps: [],
        lastCrossingTime: {},
    };
}

module.exports = {
    createRaceSession,
};

const { randomUUID } = require("node:crypto");
const { SESSION_STATES } = require("../state/race-state");

function createRaceSession(number) {
    return {
        id: randomUUID(),
        number,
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

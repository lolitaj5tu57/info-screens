const { createLap } = require("../models/lap");
const { raceState, SESSION_STATES } = require("../state/race-state");

function getCarLaps(session, carNumber) {
    return session.laps.filter((lap) => lap.carNumber === carNumber);
}

function recordCrossing(session, carNumber, now = Date.now()) {
    if (raceState.sessionState !== SESSION_STATES.ACTIVE) {
        throw new Error("Cannot record a lap: race session is not active");
    }

    const lastCrossing = session.lastCrossingTime[carNumber];
    session.lastCrossingTime[carNumber] = now;

    if (lastCrossing === undefined) {
        return null; // first crossing just starts lap 1 — nothing completed yet
    }

    const carLaps = getCarLaps(session, carNumber);
    const lapNumber = carLaps.length + 1;
    const lapTime = now - lastCrossing;

    const lap = createLap(carNumber, lapNumber, lapTime);
    session.laps.push(lap);
    return lap;
}

function getFastestLap(session, carNumber) {
    const carLaps = getCarLaps(session, carNumber);
    if (carLaps.length === 0) {
        return null;
    }
    return carLaps.reduce((fastest, lap) =>
        lap.lapTime < fastest.lapTime ? lap : fastest,
    );
}

function getCurrentLapNumber(session, carNumber) {
    if (session.lastCrossingTime[carNumber] === undefined) {
        return 0;
    }
    return getCarLaps(session, carNumber).length + 1;
}

module.exports = {
    recordCrossing,
    getFastestLap,
    getCurrentLapNumber,
};

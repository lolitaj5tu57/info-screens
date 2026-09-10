const { RACE_DURATION } = require("../config/config");
const {
    raceState,
    changeSessionState,
    SESSION_STATES,
} = require("../state/race-state");

function startTimer(onTick) {
    raceState.timer = RACE_DURATION;
    const startedAt = Date.now(); // save the exact time the race started

    const interval = setInterval(() => {
        // check the real time instead of just counting down,
        // so small delays never make the number wrong
        const elapsed = Date.now() - startedAt;
        raceState.timer = Math.max(RACE_DURATION - elapsed, 0);

        if (onTick) {
            onTick(raceState.timer);
        }

        if (raceState.timer <= 0) {
            clearInterval(interval); // stop checking the time
            changeSessionState(SESSION_STATES.FINISHED); // now this DOES end the race
        }
    }, 1000);

    return interval;
}

module.exports = {
    startTimer,
};

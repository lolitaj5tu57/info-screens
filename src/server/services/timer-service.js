const { RACE_DURATION } = require("../config/config");
const {
    raceState,
    changeRaceMode,
    RACE_MODES,
} = require("../state/race-state");

function startTimer(onTick, duration = RACE_DURATION) {
    raceState.timer = duration;
    const startedAt = Date.now();

    const interval = setInterval(() => {
        const elapsed = Date.now() - startedAt;
        raceState.timer = Math.max(duration - elapsed, 0);

        if (raceState.timer <= 0) {
            clearInterval(interval);
            changeRaceMode(RACE_MODES.FINISH);
        }

        if (onTick) {
            onTick(raceState.timer);
        }
    }, 1000);

    return interval;
}

module.exports = {
    startTimer,
};

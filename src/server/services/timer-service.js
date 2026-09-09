const { RACE_DURATION } = require("../config/config");

function startTimer(session, onTick) {
    session.timeRemaining = RACE_DURATION;
    const startedAt = Date.now(); // save the exact time the race started

    const interval = setInterval(() => {
        // check the real time instead of just counting down,
        // so small delays never make the number wrong
        const elapsed = Date.now() - startedAt;
        session.timeRemaining = Math.max(RACE_DURATION - elapsed, 0);

        if (onTick) {
            onTick(session.timeRemaining);
        }

        if (session.timeRemaining <= 0) {
            clearInterval(interval); // stop checking the time; this does NOT end the race
        }
    }, 1000);

    return interval;
}

module.exports = {
    startTimer,
};

function createRaceSession() {
    return {
        status: "upcoming",
        mode: "safe",
        drivers: [],
        laps: [],
        timeRemaining: null,
    };
}

module.exports = {
    createRaceSession,
};

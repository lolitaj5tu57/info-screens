// Formats a duration in milliseconds as MM:SS, used for the race timer.
// Returns '--:--' when there's no duration yet.
export function formatTime(ms) {
    if (ms === null || ms === undefined) {
        return "--:--";
    }
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

// Formats a duration in milliseconds as M:SS.mmm, used for lap times,
// where the extra precision matters for telling close laps apart.
// Returns '--:--.---' when the car hasn't completed a lap yet, so it
// never looks like the fastest time on the leaderboard.
export function formatLapTime(ms) {
    if (ms === null || ms === undefined) {
        return "--:--.---";
    }
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    const milliseconds = ms % 1000;
    return `${minutes}:${String(seconds).padStart(2, "0")}.${String(milliseconds).padStart(3, "0")}`;
}

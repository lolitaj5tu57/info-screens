const { test, afterEach, mock } = require("node:test");
const assert = require("node:assert");

process.env.NODE_ENV = "development";
process.env.RECEPTIONIST_KEY = "test";
process.env.OBSERVER_KEY = "test";
process.env.SAFETY_KEY = "test";

const { startTimer } = require("../src/server/services/timer-service");
const { raceState, RACE_MODES } = require("../src/server/state/race-state");

afterEach(() => {
    mock.timers.reset();
});

test("counts down and reports the remaining time every second", () => {
    mock.timers.enable({ apis: ["setInterval", "Date"] });
    raceState.mode = RACE_MODES.SAFE;
    const ticks = [];

    startTimer((remaining) => ticks.push(remaining));

    mock.timers.tick(1000);
    mock.timers.tick(1000);

    assert.deepStrictEqual(ticks, [59000, 58000]);
    assert.strictEqual(raceState.timer, 58000);
});

test("finishes the race when the timer reaches zero", () => {
    mock.timers.enable({ apis: ["setInterval", "Date"] });
    raceState.mode = RACE_MODES.SAFE;
    const ticks = [];

    startTimer((remaining) => ticks.push(remaining));
    mock.timers.tick(60000);

    assert.strictEqual(raceState.timer, 0);
    assert.strictEqual(raceState.mode, RACE_MODES.FINISH);

    assert.strictEqual(ticks.at(-1), 0);
});

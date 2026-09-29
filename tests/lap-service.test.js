const { test, beforeEach } = require("node:test");
const assert = require("node:assert");

const {
    recordCrossing,
    getFastestLap,
    getCurrentLapNumber,
} = require("../src/server/services/lap-service");
const { createRaceSession } = require("../src/server/models/race-session");
const {
    raceState,
    SESSION_STATES,
    RACE_MODES,
} = require("../src/server/state/race-state");

let session;

beforeEach(() => {
    session = createRaceSession();
    raceState.sessionState = SESSION_STATES.ACTIVE;
    raceState.mode = RACE_MODES.SAFE;
});

test("the first crossing starts lap 1 without recording a lap", () => {
    assert.strictEqual(recordCrossing(session, 3, 1000), null);
    assert.strictEqual(session.laps.length, 0);
});

test("the second crossing completes lap 1, timed from the first", () => {
    recordCrossing(session, 3, 1000);
    const lap = recordCrossing(session, 3, 46312);

    assert.deepStrictEqual(lap, { carNumber: 3, lapNumber: 1, lapTime: 45312 });
});

test("each lap is timed from the previous crossing", () => {
    recordCrossing(session, 3, 0);
    recordCrossing(session, 3, 45000);
    const lap2 = recordCrossing(session, 3, 87000);

    assert.strictEqual(lap2.lapNumber, 2);
    assert.strictEqual(lap2.lapTime, 42000);
});

test("cars are timed independently", () => {
    recordCrossing(session, 3, 0);
    recordCrossing(session, 5, 2000);
    const car3 = recordCrossing(session, 3, 45000);
    const car5 = recordCrossing(session, 5, 49000);

    assert.strictEqual(car3.lapTime, 45000);
    assert.strictEqual(car5.lapTime, 47000);
    assert.strictEqual(car5.lapNumber, 1);
});

test("current lap is 0 before crossing, then counts up from 1", () => {
    assert.strictEqual(getCurrentLapNumber(session, 3), 0);
    recordCrossing(session, 3, 0);
    assert.strictEqual(getCurrentLapNumber(session, 3), 1);
    recordCrossing(session, 3, 45000);
    assert.strictEqual(getCurrentLapNumber(session, 3), 2);
});

test("fastest lap is null until a lap is completed", () => {
    assert.strictEqual(getFastestLap(session, 3), null);
    recordCrossing(session, 3, 0);
    assert.strictEqual(getFastestLap(session, 3), null);
});

test("fastest lap is the lowest time, not the most recent", () => {
    recordCrossing(session, 3, 0);
    recordCrossing(session, 3, 45000);
    recordCrossing(session, 3, 87000);
    recordCrossing(session, 3, 133000);

    assert.strictEqual(getFastestLap(session, 3).lapTime, 42000);
});

test("laps still record in Finish mode while the session is active", () => {
    recordCrossing(session, 3, 0);
    raceState.mode = RACE_MODES.FINISH;

    assert.strictEqual(recordCrossing(session, 3, 45000).lapTime, 45000);
});

test("refuses to record when the session is not active", () => {
    for (const state of [SESSION_STATES.UPCOMING, SESSION_STATES.FINISHED]) {
        raceState.sessionState = state;
        assert.throws(() => recordCrossing(session, 3, 1000), /not active/);
    }
});

test("a refused crossing leaves the session untouched", () => {
    raceState.sessionState = SESSION_STATES.UPCOMING;

    assert.throws(() => recordCrossing(session, 3, 1000));
    assert.deepStrictEqual(session.lastCrossingTime, {});
    assert.deepStrictEqual(session.laps, []);
});

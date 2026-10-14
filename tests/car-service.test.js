const { test } = require("node:test");
const assert = require("node:assert");

const {
    TOTAL_CARS,
    getAvailableCarNumbers,
    assignCar,
} = require("../src/server/services/car-service");
const { createRaceSession } = require("../src/server/models/race-session");

test("every car is available in an empty session", () => {
    assert.deepStrictEqual(
        getAvailableCarNumbers(createRaceSession()),
        [1, 2, 3, 4, 5, 6, 7, 8],
    );
});

test("assigned cars are no longer available", () => {
    const session = createRaceSession();
    session.drivers.push({ name: "Ann", carNumber: 1 });
    session.drivers.push({ name: "Ben", carNumber: 3 });

    assert.deepStrictEqual(getAvailableCarNumbers(session), [2, 4, 5, 6, 7, 8]);
});

test("refuses to assign a car when all are taken", () => {
    const session = createRaceSession();
    for (let number = 1; number <= TOTAL_CARS; number++) {
        session.drivers.push({ name: `Driver ${number}`, carNumber: number });
    }

    assert.throws(() => assignCar(session), /No available cars/);
});

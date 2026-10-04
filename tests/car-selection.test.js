const { test } = require("node:test");
const assert = require("node:assert");

const { assignCar } = require("../src/server/services/car-service");
const { addDriver } = require("../src/server/services/driver-service");

function sessionWithCars(...carNumbers) {
    return {
        drivers: carNumbers.map((carNumber, index) => ({
            name: `Driver ${index + 1}`,
            carNumber,
        })),
    };
}

test("assigns the lowest free car when none is chosen", () => {
    assert.strictEqual(assignCar(sessionWithCars(1, 2)).number, 3);
});

test("assigns the chosen car when it is free", () => {
    assert.strictEqual(assignCar(sessionWithCars(1), 5).number, 5);
});

test("rejects a chosen car that is already taken", () => {
    assert.throws(() => assignCar(sessionWithCars(4), 4), /already taken/);
});

test("rejects a car number that does not exist", () => {
    const session = sessionWithCars();
    assert.throws(() => assignCar(session, 0), /does not exist/);
    assert.throws(() => assignCar(session, 9), /does not exist/);
    assert.throws(() => assignCar(session, 2.5), /does not exist/);
    assert.throws(() => assignCar(session, "3"), /does not exist/);
});

test("adds a driver in the chosen car", () => {
    const session = sessionWithCars();
    const driver = addDriver(session, "Ana", 7);
    assert.strictEqual(driver.carNumber, 7);
    assert.deepStrictEqual(session.drivers, [{ name: "Ana", carNumber: 7 }]);
});

test("does not add the driver when the chosen car is taken", () => {
    const session = sessionWithCars(7);
    assert.throws(() => addDriver(session, "Bia", 7), /already taken/);
    assert.strictEqual(session.drivers.length, 1);
});
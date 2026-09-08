const { createCar } = require("../models/car");

const TOTAL_CARS = 8;

function getAvailableCarNumbers(session) {
    const usedNumbers = session.drivers.map((driver) => driver.carNumber);
    const available = [];
    for (let number = 1; number <= TOTAL_CARS; number++) {
        if (!usedNumbers.includes(number)) {
            available.push(number);
        }
    }
    return available;
}

function assignCar(session) {
    const [nextNumber] = getAvailableCarNumbers(session);
    if (nextNumber === undefined) {
        throw new Error("No available cars to assign");
    }
    return createCar(nextNumber);
}

module.exports = {
    TOTAL_CARS,
    getAvailableCarNumbers,
    assignCar,
};

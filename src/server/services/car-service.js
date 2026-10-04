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

function assignCar(session, carNumber) {
    if (carNumber === undefined || carNumber === null) {
        const [nextNumber] = getAvailableCarNumbers(session);
        if (nextNumber === undefined) {
            throw new Error("No available cars to assign");
        }
        return createCar(nextNumber);
    }

    if (
        !Number.isInteger(carNumber) ||
        carNumber < 1 ||
        carNumber > TOTAL_CARS
    ) {
        throw new Error(`Car ${carNumber} does not exist`);
    }
    if (!getAvailableCarNumbers(session).includes(carNumber)) {
        throw new Error(`Car ${carNumber} is already taken in this session`);
    }
    return createCar(carNumber);
}

module.exports = {
    TOTAL_CARS,
    getAvailableCarNumbers,
    assignCar,
};

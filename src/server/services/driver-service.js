const { createDriver } = require("../models/driver");
const { assignCar } = require("./car-service");
const { SESSION_STATES } = require("../state/race-state");

const MAX_DRIVERS = 8;
const STARTED = [SESSION_STATES.ACTIVE, SESSION_STATES.FINISHED];

// Once the Safety Official starts a race its drivers are out on the track, so
// only sessions that haven't started yet can be changed.
function requireNotStarted(session) {
    if (STARTED.includes(session.status)) {
        throw new Error("Drivers can't be changed after the race has started");
    }
}

function addDriver(session, name, carNumber) {
    requireNotStarted(session);
    if (session.drivers.length >= MAX_DRIVERS) {
        throw new Error(
            "Race session already has the maximum number of drivers",
        );
    }
    if (session.drivers.some((driver) => driver.name === name)) {
        throw new Error(
            `Driver name "${name}" is already taken in this session`,
        );
    }

    const car = assignCar(session, carNumber);
    const driver = createDriver(name, car.number);
    session.drivers.push(driver);
    return driver;
}

function editDriver(session, currentName, newName) {
    requireNotStarted(session);
    const driver = session.drivers.find((d) => d.name === currentName);
    if (!driver) {
        throw new Error(`Driver "${currentName}" not found`);
    }
    if (
        newName !== currentName &&
        session.drivers.some((d) => d.name === newName)
    ) {
        throw new Error(
            `Driver name "${newName}" is already taken in this session`,
        );
    }

    driver.name = newName;
    return driver;
}

function removeDriver(session, name) {
    requireNotStarted(session);
    const index = session.drivers.findIndex((d) => d.name === name);
    if (index === -1) {
        throw new Error(`Driver "${name}" not found`);
    }

    const [removed] = session.drivers.splice(index, 1);
    return removed;
}

module.exports = {
    MAX_DRIVERS,
    addDriver,
    editDriver,
    removeDriver,
};

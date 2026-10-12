const { test, beforeEach } = require("node:test");
const assert = require("node:assert");

const {
    addDriver,
    editDriver,
    removeDriver,
} = require("../src/server/services/driver-service");
const { createRaceSession } = require("../src/server/models/race-session");

let session;

beforeEach(() => {
    session = createRaceSession();
});

test("adds a driver in the lowest free car", () => {
    const driver = addDriver(session, "Ann");

    assert.deepStrictEqual(driver, { name: "Ann", carNumber: 1 });
    assert.deepStrictEqual(session.drivers, [driver]);
});

test("gives each new driver the next free car", () => {
    addDriver(session, "Ann");
    addDriver(session, "Ben");
    const third = addDriver(session, "Cat");

    assert.strictEqual(third.carNumber, 3);
});

test("rejects a ninth driver", () => {
    for (let i = 1; i <= 8; i++) {
        addDriver(session, `Driver ${i}`);
    }

    assert.throws(() => addDriver(session, "Driver 9"), /maximum/);
    assert.strictEqual(session.drivers.length, 8);
});

test("rejects a duplicate name in the same session", () => {
    addDriver(session, "Ann");

    assert.throws(() => addDriver(session, "Ann"), /already taken/);
});

test("allows the same name in a different session", () => {
    addDriver(session, "Ann");
    const other = createRaceSession();

    assert.strictEqual(addDriver(other, "Ann").carNumber, 1);
});

test("a rejected driver leaves the session untouched", () => {
    addDriver(session, "Ann");
    const before = structuredClone(session.drivers);

    assert.throws(() => addDriver(session, "Ann"));
    assert.deepStrictEqual(session.drivers, before);
});

test("renames a driver and keeps their car", () => {
    addDriver(session, "Ann");
    addDriver(session, "Ben");

    const renamed = editDriver(session, "Ben", "Bea");

    assert.deepStrictEqual(renamed, { name: "Bea", carNumber: 2 });
    assert.strictEqual(session.drivers[1].name, "Bea");
});

test("allows renaming a driver to their current name", () => {
    addDriver(session, "Ann");

    assert.strictEqual(editDriver(session, "Ann", "Ann").name, "Ann");
});

test("rejects renaming to a name another driver has", () => {
    addDriver(session, "Ann");
    addDriver(session, "Ben");

    assert.throws(() => editDriver(session, "Ben", "Ann"), /already taken/);
    assert.strictEqual(session.drivers[1].name, "Ben");
});

test("rejects editing a driver that does not exist", () => {
    assert.throws(() => editDriver(session, "Nobody", "Ann"), /not found/);
});

test("removes a driver", () => {
    addDriver(session, "Ann");
    addDriver(session, "Ben");

    const removed = removeDriver(session, "Ann");

    assert.strictEqual(removed.name, "Ann");
    assert.deepStrictEqual(
        session.drivers.map((d) => d.name),
        ["Ben"],
    );
});

test("removing a driver frees their car for the next driver", () => {
    addDriver(session, "Ann");
    addDriver(session, "Ben");
    addDriver(session, "Cat");
    removeDriver(session, "Ben");

    assert.strictEqual(addDriver(session, "Dan").carNumber, 2);
});

test("rejects removing a driver that does not exist", () => {
    assert.throws(() => removeDriver(session, "Nobody"), /not found/);
});

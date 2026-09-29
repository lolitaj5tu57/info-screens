const { test } = require("node:test");
const assert = require("node:assert");

process.env.NODE_ENV = "development";
process.env.RECEPTIONIST_KEY = "receptionist-key";
process.env.OBSERVER_KEY = "observer-key";
process.env.SAFETY_KEY = "safety-key";

const {
    authenticateReceptionist,
    authenticateObserver,
    authenticateSafety,
} = require("../src/server/socket/authentication");

test("accepts the correct key for each employee role", async () => {
    assert.strictEqual(
        await authenticateReceptionist("receptionist-key"),
        true,
    );
    assert.strictEqual(await authenticateObserver("observer-key"), true);
    assert.strictEqual(await authenticateSafety("safety-key"), true);
});

test("rejects a key that belongs to another role", async () => {
    assert.strictEqual(await authenticateReceptionist("safety-key"), false);
});

test("rejects a missing key", async () => {
    assert.strictEqual(await authenticateSafety(undefined), false);
});

test("answers a correct key without delaying", async () => {
    const startedAt = Date.now();
    await authenticateSafety("safety-key");
    assert.ok(Date.now() - startedAt < 100);
});

test("delays the answer when the key is wrong", async () => {
    const startedAt = Date.now();
    await authenticateSafety("wrong");
    assert.ok(Date.now() - startedAt >= 450);
});

require("dotenv").config();

const PORT = 3000;
const REQUIRED_KEYS = ["RECEPTIONIST_KEY", "OBSERVER_KEY", "SAFETY_KEY"];
const missingKeys = REQUIRED_KEYS.filter((name) => !process.env[name]);

// The employee interfaces can't be protected without their access keys, so
// refuse to start and explain how to set them instead of crashing.
if (missingKeys.length > 0) {
    console.error(`Missing access keys: ${missingKeys.join(", ")}

Set every key before starting the server, either in a .env file in the
project root (copy .env.example) or in the shell:

    export RECEPTIONIST_KEY=<receptionist key>
    export OBSERVER_KEY=<lap-line observer key>
    export SAFETY_KEY=<safety official key>
    npm start
`);
    process.exit(1);
}

const RECEPTIONIST_KEY = process.env.RECEPTIONIST_KEY;
const OBSERVER_KEY = process.env.OBSERVER_KEY;
const SAFETY_KEY = process.env.SAFETY_KEY;

let RACE_DURATION;
if (process.env.NODE_ENV === "production") {
    RACE_DURATION = 10 * 60000;
    console.log("Running in production mode");
} else if (process.env.NODE_ENV === "development") {
    RACE_DURATION = 60000;
    console.log("Running in development mode");
}

// Saving race data to disk is on unless PERSIST=false is set in .env.
const PERSIST = process.env.PERSIST !== "false";

module.exports = {
    PORT,
    RECEPTIONIST_KEY,
    OBSERVER_KEY,
    SAFETY_KEY,
    RACE_DURATION,
    PERSIST,
};

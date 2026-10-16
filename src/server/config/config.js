require('dotenv').config();

const PORT = 3000;
const RECEPTIONIST_KEY = process.env.RECEPTIONIST_KEY;
const OBSERVER_KEY = process.env.OBSERVER_KEY;
const SAFETY_KEY = process.env.SAFETY_KEY;

if (!RECEPTIONIST_KEY) {
    throw new Error('Missing environment variable RECEPTIONIST_KEY');
} else if(!OBSERVER_KEY) {
    throw new Error('Missing environment variable OBSERVER_KEY');
} else if(!SAFETY_KEY) {
    throw new Error('Missing environment variable SAFETY_KEY');
}

let RACE_DURATION;
if (process.env.NODE_ENV === 'production') {
    RACE_DURATION = 10 * 60000;
    console.log('Running in production mode');
} else if (process.env.NODE_ENV === 'development') {
    RACE_DURATION = 60000;
    console.log('Running in development mode');
}

// Saving race data to disk is on unless PERSIST=false is set in .env.
const PERSIST = process.env.PERSIST !== 'false';

module.exports = {
    PORT,
    RECEPTIONIST_KEY,
    OBSERVER_KEY,
    SAFETY_KEY,
    RACE_DURATION,
    PERSIST
};

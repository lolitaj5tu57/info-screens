const { RECEPTIONIST_KEY } = require('../config/config');
const { OBSERVER_KEY  } = require('../config/config');
const { SAFETY_KEY } = require('../config/config');

async function authenticate(providedKey, expectedKey) {
    if (providedKey === expectedKey) {
        return true;
    } else {
        await new Promise(resolve => setTimeout(resolve, 500));
        return false;
    }
}

async function authenticateReceptionist(providedKey) {
    return authenticate(providedKey, RECEPTIONIST_KEY);
}
async function authenticateObserver(providedKey) {
    return authenticate(providedKey, OBSERVER_KEY);
}
async function authenticateSafety(providedKey) {
    return authenticate(providedKey, SAFETY_KEY);
}

module.exports = {
    authenticateReceptionist,
    authenticateObserver,
    authenticateSafety
};

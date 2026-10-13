const fs = require("node:fs");
const path = require("node:path");

const DEFAULT_FILE = path.join(__dirname, "../../../data/state.json");

// Writes to a temporary file first and then renames it, so a crash in the
// middle of a write never leaves a half-written state.json behind.
function saveState(state, file = DEFAULT_FILE) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const temporaryFile = `${file}.tmp`;
    fs.writeFileSync(temporaryFile, JSON.stringify(state, null, 2));
    fs.renameSync(temporaryFile, file);
}

function loadState(file = DEFAULT_FILE) {
    if (!fs.existsSync(file)) {
        return null;
    }
    try {
        return JSON.parse(fs.readFileSync(file, "utf8"));
    } catch (error) {
        console.warn(`Ignoring unreadable state file: ${error.message}`);
        return null;
    }
}

module.exports = {
    DEFAULT_FILE,
    saveState,
    loadState,
};

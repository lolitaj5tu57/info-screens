const SESSION_STATES = {
    UPCOMING: "Upcoming",
    ACTIVE: "Active",
    FINISHED: "Finished",
};

const RACE_MODES = {
    SAFE: "Safe",
    HAZARD: "Hazard",
    DANGER: "Danger",
    FINISH: "Finish",
};

const raceState = {
    session: null,
    sessionState: null,
    mode: null,
    timer: 0
}

const validSessionStateTransitions = {
    [SESSION_STATES.UPCOMING]: [
        SESSION_STATES.ACTIVE
    ],
    [SESSION_STATES.ACTIVE]: [
        SESSION_STATES.FINISHED
    ],
};

const validRaceModeTransitions = {
    [RACE_MODES.SAFE]: [
        RACE_MODES.HAZARD,
        RACE_MODES.DANGER,
        RACE_MODES.FINISH,
    ],
    [RACE_MODES.HAZARD]: [
        RACE_MODES.SAFE,
        RACE_MODES.DANGER,
        RACE_MODES.FINISH,
    ],
    [RACE_MODES.DANGER]: [
        RACE_MODES.SAFE,
        RACE_MODES.HAZARD,
        RACE_MODES.FINISH,
    ],
    [RACE_MODES.FINISH]: [
        RACE_MODES.DANGER,
    ]
};

function validateSessionTransition(fromState, toState) {
    if (!validSessionStateTransitions[fromState]) {
        return false;
    }
    if (!validSessionStateTransitions[fromState].includes(toState)) {
        return false;
    }
    return true;
}

function validateRaceModeTransition(fromState, toState) {
    if (!validRaceModeTransitions[fromState]) {
        return false;
    }
    if (!validRaceModeTransitions[fromState].includes(toState)) {
        return false;
    }
    return true;
}

function changeRaceMode(toMode) {
    if (!validateRaceModeTransition(raceState.mode, toMode)) {
        return false;
    }
    raceState.mode = toMode;
    return true;
}

function changeSessionState(toState) {
    if (!validateSessionTransition(raceState.sessionState, toState)) {
        return false;
    }
    raceState.sessionState = toState;
    return true;
}

module.exports = {
    SESSION_STATES,
    RACE_MODES,
    raceState,
    validSessionStateTransitions,
    validRaceModeTransitions,
    validateSessionTransition,
    validateRaceModeTransition,
    changeRaceMode,
    changeSessionState,
}

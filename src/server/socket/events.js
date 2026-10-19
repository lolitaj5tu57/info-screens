const driverService = require("../services/driver-service");
const lapService = require("../services/lap-service");
const raceService = require("../services/race-service");
const timerService = require("../services/timer-service");
const { raceState, RACE_MODES } = require("../state/race-state");
const { PERSIST } = require("../config/config");
const storage = require("../storage/storage-service");
const persistence = require("../storage/persistence");
const path = require("node:path");
const PERSISTENCE_STATUS_FILE = path.join(
    __dirname,
    "../../../data/persistence-status.json",
);

const COMMAND_ROLES = {
    "session:create": "receptionist",
    "session:remove": "receptionist",
    "driver:add": "receptionist",
    "driver:edit": "receptionist",
    "driver:remove": "receptionist",
    "race:start": "safety",
    "race:mode": "safety",
    "race:end-session": "safety",
    "lap:record": "observer",
};

let timerInterval = null;
// When the running race timer reaches zero, as a timestamp. Saved to disk so
// the countdown can continue after a restart.
let raceEndsAt = null;

function loadPersistenceStatus() {
    if (!PERSIST) {
        return {
            success: true,
            disabled: true,
            message: "Persistence is disabled",
        };
    }
    return (
        storage.loadState(PERSISTENCE_STATUS_FILE) || {
            success: null,
            message: "No previous save status available",
        }
    );
}
let lastPersistenceStatus = loadPersistenceStatus();

function toSessionPayload(session) {
    return {
        id: session.id,
        number: session.number,
        status: session.status,
        drivers: session.drivers.map((driver) => ({
            name: driver.name,
            carNumber: driver.carNumber,
        })),
    };
}

function sessionsPayload() {
    return { sessions: raceService.getSessions().map(toSessionPayload) };
}

function raceStatePayload() {
    return { sessionState: raceState.sessionState, mode: raceState.mode };
}

function leaderboardPayload() {
    const session = raceService.getCurrentSession();
    if (!session) {
        return { rows: [] };
    }

    const rows = session.drivers
        .map((driver) => {
            const fastest = lapService.getFastestLap(session, driver.carNumber);
            return {
                carNumber: driver.carNumber,
                driverName: driver.name,
                fastestLap: fastest ? fastest.lapTime : null,
                currentLap: lapService.getCurrentLapNumber(
                    session,
                    driver.carNumber,
                ),
            };
        })
        .sort((a, b) => {
            if (a.fastestLap === b.fastestLap) return 0;
            if (a.fastestLap === null) return 1;
            if (b.fastestLap === null) return -1;
            return a.fastestLap - b.fastestLap;
        });

    return { rows };
}

function broadcastSessions(io) {
    io.emit("sessions:update", sessionsPayload());
}

function broadcastRaceState(io) {
    io.emit("race:state", raceStatePayload());
}

function broadcastLeaderboard(io) {
    io.emit("leaderboard:update", leaderboardPayload());
}

function requireSession(sessionId) {
    const session = raceService.getSession(sessionId);
    if (!session) {
        throw new Error(`No session found with id ${sessionId}`);
    }
    return session;
}

function requireCurrentSession() {
    const session = raceService.getCurrentSession();
    if (!session) {
        throw new Error("There is no current race session");
    }
    return session;
}

function stopTimer() {
    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
    raceEndsAt = null;
}

function persist(io) {
    if (!PERSIST) {
        lastPersistenceStatus = {
            success: true,
            disabled: true,
            message: "Persistence is disabled",
        };
        io.to("employees").emit("persistence:status", lastPersistenceStatus);
        return lastPersistenceStatus;
    }
    try {
        storage.saveState(persistence.createSnapshot(raceEndsAt));
        lastPersistenceStatus = {
            success: true,
            message: "Race data saved successfully",
        };
    } catch (error) {
        console.error(`Could not save race state: ${error.message}`);
        lastPersistenceStatus = {
            success: false,
            message: "Failed to save race data. Please try again.",
        };
    }
    // Save the result separately, including failures
    try {
        storage.saveState(lastPersistenceStatus, PERSISTENCE_STATUS_FILE);
    } catch (error) {
        console.error(`Could not save persistence status: ${error.message}`);
    }
    io.to("employees").emit("persistence:status", lastPersistenceStatus);
    return lastPersistenceStatus;
}

function startRaceTimer(io, duration) {
    stopTimer();
    timerInterval = timerService.startTimer((remaining) => {
        io.emit("timer:update", { remaining });
        if (remaining <= 0) {
            timerInterval = null;
            raceEndsAt = null;
            broadcastRaceState(io);
            persist(io);
        }
    }, duration);
    raceEndsAt = Date.now() + raceState.timer;
}

function restoreSavedState(io) {
    if (!PERSIST) {
        return;
    }
    const snapshot = storage.loadState();
    if (!snapshot) {
        return;
    }
    if (snapshot.version !== persistence.SNAPSHOT_VERSION) {
        console.warn("Ignoring saved race state from an unknown version");
        return;
    }

    const remaining = persistence.applySnapshot(snapshot);
    if (remaining > 0) {
        startRaceTimer(io, remaining);
    }
    console.log("Restored saved race state");
}

function register(socket, event, handler, io) {
    socket.on(event, (payload) => {
        if (socket.handshake.auth.role !== COMMAND_ROLES[event]) {
            socket.emit("command:error", {
                message: `Role is not permitted to send ${event}`,
            });
            return;
        }

        try {
            handler(payload || {});
        } catch (error) {
            socket.emit("command:error", { message: error.message });
            return;
        }
        persist(io);
    });
}

function setupSocketEvents(io) {
    restoreSavedState(io);

    io.on("connection", (socket) => {
        const role = socket.handshake.auth.role;
        if (["receptionist", "observer", "safety"].includes(role)) {
            socket.join("employees");
            socket.emit("persistence:status", lastPersistenceStatus);
        }
        socket.emit("race:state", raceStatePayload());
        socket.emit("sessions:update", sessionsPayload());
        socket.emit("timer:update", { remaining: raceState.timer });
        socket.emit("leaderboard:update", leaderboardPayload());

        socket.on("persistence:save", () => {
            if (!["receptionist", "observer", "safety"].includes(role)) {
                return;
            }
            persist(io);
        });

        register(
            socket,
            "session:create",
            () => {
                raceService.createSession();
                broadcastRaceState(io);
                broadcastSessions(io);
                broadcastLeaderboard(io);
            },
            io,
        );

        register(
            socket,
            "session:remove",
            ({ sessionId }) => {
                if (!raceService.removeSession(sessionId)) {
                    throw new Error(`No session found with id ${sessionId}`);
                }
                broadcastSessions(io);
            },
            io,
        );

        register(
            socket,
            "driver:add",
            ({ sessionId, name, carNumber }) => {
                driverService.addDriver(
                    requireSession(sessionId),
                    name,
                    carNumber,
                );
                broadcastSessions(io);
                broadcastLeaderboard(io);
            },
            io,
        );

        register(
            socket,
            "driver:edit",
            ({ sessionId, currentName, newName }) => {
                driverService.editDriver(
                    requireSession(sessionId),
                    currentName,
                    newName,
                );
                broadcastSessions(io);
                broadcastLeaderboard(io);
            },
            io,
        );

        register(
            socket,
            "driver:remove",
            ({ sessionId, name }) => {
                driverService.removeDriver(requireSession(sessionId), name);
                broadcastSessions(io);
                broadcastLeaderboard(io);
            },
            io,
        );

        register(
            socket,
            "race:start",
            () => {
                if (!raceService.startSession()) {
                    throw new Error("The race could not be started");
                }

                startRaceTimer(io);

                broadcastRaceState(io);
                broadcastSessions(io);
                broadcastLeaderboard(io);
            },
            io,
        );

        register(
            socket,
            "race:mode",
            ({ mode }) => {
                if (!raceService.changeMode(mode)) {
                    throw new Error(`Cannot change race mode to ${mode}`);
                }
                if (mode === RACE_MODES.FINISH) {
                    stopTimer();
                }
                broadcastRaceState(io);
            },
            io,
        );

        register(
            socket,
            "race:end-session",
            () => {
                if (!raceService.endSession()) {
                    throw new Error(
                        "The session can only be ended once the race is in Finish mode",
                    );
                }
                stopTimer();
                broadcastRaceState(io);
                broadcastSessions(io);
            },
            io,
        );

        register(
            socket,
            "lap:record",
            ({ carNumber }) => {
                lapService.recordCrossing(requireCurrentSession(), carNumber);
                broadcastLeaderboard(io);
            },
            io,
        );
    });
}

function cleanup() {
    stopTimer();
}

module.exports = {
    setupSocketEvents,
    cleanup,
};

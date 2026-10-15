import { authenticate } from "../shared/auth.js";
import { formatTime } from "../shared/utils.js";

document.addEventListener("DOMContentLoaded", () => {
    authenticate("safety", (socket) => {
        const container = document.createElement("div");
        container.classList.add("race-control");
        const sessionStateElement = document.createElement("div");
        sessionStateElement.classList.add("session-state");
        const raceModeElement = document.createElement("div");
        raceModeElement.classList.add("race-mode");
        const timerElement = document.createElement("div");
        timerElement.classList.add("timer");
        const errorElement = document.createElement("div");
        errorElement.classList.add("command-error");
        const controlsGrid = document.createElement("div");
        controlsGrid.classList.add("controls-grid");
        const safeButton = document.createElement("button");
        safeButton.textContent = "Safe";
        safeButton.classList.add("race-control-button");
        const hazardButton = document.createElement("button");
        hazardButton.textContent = "Hazard";
        hazardButton.classList.add("race-control-button");
        const dangerButton = document.createElement("button");
        dangerButton.textContent = "Danger";
        dangerButton.classList.add("race-control-button");
        const finishButton = document.createElement("button");
        finishButton.textContent = "Finish";
        finishButton.classList.add("race-control-button");
        const startButton = document.createElement("button");
        startButton.textContent = "Start Race";
        startButton.classList.add("race-control-button");
        const endSessionButton = document.createElement("button");
        endSessionButton.textContent = "End Session";
        endSessionButton.classList.add("race-control-button", "end-session-button");
        startButton.disabled = true;
        safeButton.disabled = true;
        hazardButton.disabled = true;
        dangerButton.disabled = true;
        finishButton.disabled = true;
        endSessionButton.disabled = true;
        endSessionButton.style.display = "none";
        const driversContainer = document.createElement("div");
        driversContainer.classList.add("drivers");

        controlsGrid.append(
            safeButton,
            hazardButton,
            dangerButton,
            finishButton,
            startButton,
        );

        container.append(
            sessionStateElement,
            raceModeElement,
            timerElement,
            errorElement,
            controlsGrid,
            endSessionButton,
            driversContainer
        );
        document.body.appendChild(container);

        let currentSessionState = null;
        socket.on("race:state", ({ sessionState, mode }) => {
            currentSessionState = sessionState;
            sessionStateElement.textContent = sessionState;
            raceModeElement.textContent = mode;

            const isFinishing =
                sessionState === "Active" && mode === "Finish";

            controlsGrid.style.display = isFinishing ? "none" : "grid";

            endSessionButton.style.display = isFinishing ? "block" : "none";
            endSessionButton.disabled = !isFinishing;

            if (sessionState === "Upcoming") {
                startButton.disabled = false;
                safeButton.disabled = true;
                hazardButton.disabled = true;
                dangerButton.disabled = true;
                finishButton.disabled = true;
            }

            if (sessionState === "Active") {
                startButton.disabled = true;

                if (mode === "Safe") {
                    safeButton.disabled = true;
                    hazardButton.disabled = false;
                    dangerButton.disabled = false;
                    finishButton.disabled = false;
                }

                if (mode === "Hazard") {
                    safeButton.disabled = false;
                    hazardButton.disabled = true;
                    dangerButton.disabled = false;
                    finishButton.disabled = false;
                }

                if (mode === "Danger") {
                    safeButton.disabled = false;
                    hazardButton.disabled = false;
                    dangerButton.disabled = true;
                    finishButton.disabled = false;
                }

                if (mode === "Finish") {
                    safeButton.disabled = true;
                    hazardButton.disabled = true;
                    dangerButton.disabled = true;
                    finishButton.disabled = true;
                }
            }

            if (sessionState === "Finished") {
                startButton.disabled = false;
                safeButton.disabled = true;
                hazardButton.disabled = true;
                dangerButton.disabled = true;
                finishButton.disabled = true;
            }
        });

        startButton.addEventListener("click", () => {
            socket.emit("race:start");
        })

        socket.on("timer:update", ({ remaining }) => {
            timerElement.textContent = formatTime(remaining);
        });

        safeButton.addEventListener("click", () => {
            socket.emit("race:mode", { mode: "Safe" });
        })

        hazardButton.addEventListener("click", () => {
            socket.emit("race:mode", { mode: "Hazard" });
        })

        dangerButton.addEventListener("click", () => {
            socket.emit("race:mode", { mode: "Danger" });
        })

        finishButton.addEventListener("click", () => {
            socket.emit("race:mode", { mode: "Finish" });

        })

        endSessionButton.addEventListener("click", () => {
            socket.emit("race:end-session");

        })

        socket.on("command:error", ({ message }) => {
            errorElement.textContent = message;
        });

        socket.on("sessions:update", ({ sessions }) => {
            let upcomingSession = null;
            for (const session of sessions) {
                if (session.status === "Upcoming") {
                    upcomingSession = session;
                    break;
                }
            }
            driversContainer.textContent = "";
            if (upcomingSession !== null) {
                startButton.disabled = currentSessionState === null
                    || currentSessionState === "Active"
                    || upcomingSession.drivers.length === 0;
                driversContainer.textContent = "";
                for (const driver of upcomingSession.drivers) {
                    const driverElement = document.createElement("div");
                    driverElement.textContent =
                        `${driver.name} — Car ${driver.carNumber}`;
                    driversContainer.appendChild(driverElement);
                }
            } else {
                driversContainer.textContent = "No upcoming races.";
                startButton.disabled = true;
            }
        });
    });
});

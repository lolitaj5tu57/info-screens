import { authenticate } from "../shared/auth.js";

const SESSION_ACTIVE = "Active";
const SESSION_FINISHED = "Finished";

// columns per car count, so 8 cars lay out 4×2 instead of 6+2
const COLUMNS_BY_CAR_COUNT = [0, 1, 2, 3, 2, 3, 3, 4, 4];

const statusElement = document.getElementById("status");
const buttonsElement = document.getElementById("buttons");

let socket = null;
let sessionState = null;
let carNumbers = [];

function isRecording() {
    return sessionState === SESSION_ACTIVE;
}

function updateStatus() {
    if (isRecording()) {
        statusElement.textContent = "Tap a car as it crosses the lap line";
    } else if (sessionState === SESSION_FINISHED) {
        statusElement.textContent = "Race session ended";
    } else {
        statusElement.textContent = "Waiting for the race to start";
    }
}

function updateButtonState() {
    for (const button of buttonsElement.children) {
        button.disabled = !isRecording();
    }
}

function buildButtons() {
    buttonsElement.style.setProperty(
        "--columns",
        COLUMNS_BY_CAR_COUNT[carNumbers.length] || 4,
    );
    buttonsElement.replaceChildren();

    for (const carNumber of carNumbers) {
        const button = document.createElement("button");
        button.className = "car-button";
        button.textContent = carNumber;
        button.disabled = !isRecording();
        button.addEventListener("click", () => {
            socket.emit("lap:record", { carNumber });
        });
        buttonsElement.append(button);
    }
}

authenticate("observer", (connectedSocket) => {
    socket = connectedSocket;

    socket.on("race:state", (state) => {
        sessionState = state.sessionState;
        updateStatus();
        updateButtonState();
    });

    socket.on("leaderboard:update", ({ rows }) => {
        // Rows arrive sorted by lap time, so sort by car number to keep each
        // button in a fixed place, and only rebuild when the set of cars
        // changes — otherwise a rebuild could land in the middle of a tap.
        const numbers = rows.map((row) => row.carNumber).sort((a, b) => a - b);
        if (numbers.join() !== carNumbers.join()) {
            carNumbers = numbers;
            buildButtons();
        }
    });

    socket.on("command:error", ({ message }) => {
        statusElement.textContent = message;
        setTimeout(updateStatus, 3000);
    });
});

import { connectSocket } from "../shared/socket.js";
import { setupFullscreenButton } from "../shared/fullscreen.js";
import { formatTime, formatLapTime } from "../shared/utils.js";

const MODE_CLASSES = {
    Safe: "flag-safe",
    Hazard: "flag-hazard",
    Danger: "flag-danger",
    Finish: "flag-finish",
};

const flagSwatch = document.getElementById("flag-swatch");
const flagLabel = document.getElementById("flag-label");
const timerElement = document.getElementById("timer");
const boardElement = document.getElementById("board");
const rowsElement = document.getElementById("rows");
const emptyElement = document.getElementById("empty");

function createCell(value, className) {
    const cell = document.createElement("td");
    cell.className = className;
    cell.textContent = value;
    return cell;
}

function renderRows(rows) {
    boardElement.hidden = rows.length === 0;
    emptyElement.hidden = rows.length > 0;
    rowsElement.replaceChildren();

    rows.forEach((row, index) => {
        const tableRow = document.createElement("tr");
        tableRow.append(
            createCell(index + 1, "position"),
            createCell(row.carNumber, "car"),
            createCell(row.driverName, "driver"),
            createCell(formatLapTime(row.fastestLap), "lap-time"),
            createCell(row.currentLap, "lap"),
        );
        rowsElement.append(tableRow);
    });
}

function renderFlag(mode) {
    flagSwatch.className = "flag-swatch";
    if (MODE_CLASSES[mode]) {
        flagSwatch.classList.add(MODE_CLASSES[mode]);
    }
    flagLabel.textContent = mode || "Waiting";
}

const socket = connectSocket("display");

socket.on("leaderboard:update", ({ rows }) => {
    renderRows(rows);
});

socket.on("timer:update", ({ remaining }) => {
    timerElement.textContent = formatTime(remaining);
});

socket.on("race:state", (state) => {
    renderFlag(state.mode);
});

setupFullscreenButton("fullscreen");

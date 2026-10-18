import { authenticate } from "../shared/auth.js";

const MAX_DRIVERS = 8;
const TOTAL_CARS = 8;

const sessionsElement = document.getElementById("sessions");
const errorElement = document.getElementById("error");
const addSessionButton = document.getElementById("add-session");

const retrySaveButton = document.createElement("button");
retrySaveButton.textContent = "Retry Save";
retrySaveButton.id = "retry-save";
retrySaveButton.hidden = true;
sessionsElement.before(retrySaveButton);

const persistenceStatusElement = document.createElement("p");
persistenceStatusElement.id = "persistence-status";
persistenceStatusElement.setAttribute("role", "status");
persistenceStatusElement.dataset.status = "waiting";
persistenceStatusElement.textContent = "Waiting for update";
sessionsElement.before(persistenceStatusElement);

let socket = null;
let sessions = [];
let errorTimer = null;

// Car picked in each session's form, kept so a re-render from a broadcast
// doesn't reset the dropdown while the receptionist is still typing.
const selectedCars = {};

function showError(message) {
    errorElement.textContent = message;
    errorElement.hidden = false;
    clearTimeout(errorTimer);
    errorTimer = setTimeout(() => {
        errorElement.hidden = true;
    }, 4000);
}

function createDriverRow(session, driver, locked) {
    const row = document.createElement("li");
    row.className = "driver";

    const car = document.createElement("span");
    car.className = "car";
    car.textContent = driver.carNumber;

    const name = document.createElement("span");
    name.className = "name";
    name.textContent = driver.name;

    const rename = document.createElement("button");
    rename.textContent = "Rename";
    rename.addEventListener("click", () => {
        const newName = prompt(`New name for ${driver.name}:`, driver.name);
        if (newName && newName.trim() && newName.trim() !== driver.name) {
            socket.emit("driver:edit", {
                sessionId: session.id,
                currentName: driver.name,
                newName: newName.trim(),
            });
        }
    });

    const remove = document.createElement("button");
    remove.textContent = "Remove";
    remove.addEventListener("click", () => {
        socket.emit("driver:remove", {
            sessionId: session.id,
            name: driver.name,
        });
    });

    row.append(car, name);
    if (!locked) {
        row.append(rename, remove);
    }
    return row;
}

function getAvailableCars(session) {
    const taken = session.drivers.map((driver) => driver.carNumber);
    const available = [];
    for (let number = 1; number <= TOTAL_CARS; number++) {
        if (!taken.includes(number)) {
            available.push(number);
        }
    }
    return available;
}

function createCarSelect(session) {
    const select = document.createElement("select");
    select.className = "car-select";
    select.setAttribute("aria-label", "Car");

    const auto = document.createElement("option");
    auto.value = "";
    auto.textContent = "Any car";
    select.append(auto);

    for (const number of getAvailableCars(session)) {
        const option = document.createElement("option");
        option.value = String(number);
        option.textContent = `Car ${number}`;
        select.append(option);
    }

    const previous = selectedCars[session.id];
    if (previous && select.querySelector(`option[value="${previous}"]`)) {
        select.value = previous;
    }

    select.addEventListener("change", () => {
        selectedCars[session.id] = select.value;
    });

    return select;
}

function createSessionCard(session) {
    // A race that has started is shown read-only: its drivers are already on
    // the track. The server refuses these changes as well.
    const locked = session.status !== "Upcoming";

    const card = document.createElement("section");
    card.className = "session";

    const header = document.createElement("header");
    header.className = "session-header";

    const title = document.createElement("h2");
    title.textContent = `Session ${session.number}`;

    const status = document.createElement("span");
    status.className = "status";
    status.textContent = session.status;

    const removeSession = document.createElement("button");
    removeSession.textContent = "Remove session";
    removeSession.addEventListener("click", () => {
        socket.emit("session:remove", { sessionId: session.id });
    });

    header.append(title, status);
    if (!locked) {
        header.append(removeSession);
    }

    const drivers = document.createElement("ul");
    drivers.className = "drivers";
    for (const driver of session.drivers) {
        drivers.append(createDriverRow(session, driver, locked));
    }

    if (locked) {
        const note = document.createElement("p");
        note.className = "locked";
        note.textContent = "Race started, drivers can no longer be changed.";
        card.append(header, drivers, note);
        return card;
    }

    const form = document.createElement("form");
    form.className = "add-driver";

    const input = document.createElement("input");
    input.type = "text";
    input.placeholder = "Driver name";
    input.dataset.sessionId = session.id;

    const carSelect = createCarSelect(session);

    const submit = document.createElement("button");
    submit.type = "submit";
    submit.textContent = "Add driver";

    if (session.drivers.length >= MAX_DRIVERS) {
        input.disabled = true;
        carSelect.disabled = true;
        submit.disabled = true;
        input.placeholder = "Session full";
    }

    form.append(input, carSelect, submit);
    form.addEventListener("submit", (event) => {
        event.preventDefault();
        const name = input.value.trim();
        if (!name) {
            showError("Enter a driver name first");
            return;
        }
        const payload = { sessionId: session.id, name };
        if (carSelect.value) {
            payload.carNumber = Number(carSelect.value);
        }
        socket.emit("driver:add", payload);
        input.value = "";
        delete selectedCars[session.id];
    });

    card.append(header, drivers, form);
    return card;
}

function render() {
    // A broadcast can arrive mid-typing, so carry the focused input's value
    // and focus across the rebuild.
    const active = document.activeElement;
    const focusedSessionId =
        active && active.tagName === "INPUT" ? active.dataset.sessionId : null;
    const focusedValue = focusedSessionId ? active.value : null;

    sessionsElement.replaceChildren();

    if (sessions.length === 0) {
        const empty = document.createElement("p");
        empty.className = "empty";
        empty.textContent = "No race sessions yet.";
        sessionsElement.append(empty);
        return;
    }

    sessions.forEach((session) => {
        sessionsElement.append(createSessionCard(session));
    });

    if (focusedSessionId) {
        const input = sessionsElement.querySelector(
            `input[data-session-id="${focusedSessionId}"]`,
        );
        if (input) {
            input.value = focusedValue;
            input.focus();
        }
    }
}

authenticate("receptionist", (connectedSocket) => {
    socket = connectedSocket;

    retrySaveButton.addEventListener("click", () => {
        socket.emit("persistence:save");
    });

    addSessionButton.addEventListener("click", () => {
        socket.emit("session:create");
    });

    socket.on("sessions:update", (payload) => {
        sessions = payload.sessions;
        render();
    });

    socket.on("command:error", ({ message }) => {
        showError(message);
    });

    socket.on("persistence:status", ({ success, message, disabled }) => {
        if (success === null) {
            persistenceStatusElement.textContent = disabled
                ? "Persistence is disabled"
                : "Waiting for save status";
            persistenceStatusElement.dataset.status = "waiting";
            persistenceStatusElement.hidden = false;
            retrySaveButton.hidden = true;
            return;
        }
        persistenceStatusElement.textContent = message;
        persistenceStatusElement.dataset.status = success ? "success" : "error";
        persistenceStatusElement.hidden = false;
        retrySaveButton.hidden = success || disabled;
        if (!success) {
            showError(message);
        }
    });
});

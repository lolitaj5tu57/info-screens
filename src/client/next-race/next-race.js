import { connectSocket } from "../shared/socket.js";
import { setupFullscreenButton } from '../shared/fullscreen.js';

const socket = connectSocket("display", undefined);

document.addEventListener("DOMContentLoaded", () => {
    const container = document.createElement("div");
    container.classList.add("next-race");
    const title = document.createElement("h1");
    title.textContent = "Upcoming Race";
    const driversContainer = document.createElement("div");
    driversContainer.classList.add("drivers");
    const paddockMessage = document.createElement("div");
    paddockMessage.classList.add("paddock-message");
    paddockMessage.textContent = "Proceed to the paddock";
    paddockMessage.hidden = true;
    const fullscreenButton = document.createElement("button");
    fullscreenButton.textContent = "Fullscreen";
    fullscreenButton.classList.add("fullscreen-button");
    fullscreenButton.id = "fullscreen-button";

    container.append(
        title,
        driversContainer,
        paddockMessage,
        fullscreenButton,

    );
    document.body.appendChild(container);

    setupFullscreenButton(fullscreenButton.id);

    socket.on("sessions:update", ({ sessions }) => {
        let upcomingSession = null;
        for(const session of sessions) {
            if (session.status === "Upcoming") {
                upcomingSession = session;
                break;
            }
        }
        if (upcomingSession !== null) {
            driversContainer.textContent = "";
            for (const driver of upcomingSession.drivers) {
                const driverElement = document.createElement("div");
                driverElement.textContent = `${driver.name} — Car ${driver.carNumber}`;
                driversContainer.appendChild(driverElement);
            }
        } else {
            driversContainer.textContent = "";
        }
    });

    socket.on("race:state", ({ sessionState}) => {
        if (sessionState === "Finished") {
            paddockMessage.hidden = false;
        } else {
            paddockMessage.hidden = true;
        }
    });
});

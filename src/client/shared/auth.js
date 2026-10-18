import { connectSocket } from "./socket.js";

// Asks the employee for their access key, tries to connect with it, and
// keeps re-asking until the server accepts the key. Cancelling the
// prompt is treated as a wrong key and just prompts again.
// role must be one of: 'receptionist', 'observer', 'safety'.
export function authenticate(role, onSuccess) {
    const key = prompt("Enter your access key:");
    const socket = connectSocket(role, key);
    let started = false;

    // Socket.IO fires 'connect' again every time it reconnects (for example
    // after a server restart). The screen must only be built once, and the
    // listeners it registered on this socket keep working after a reconnect.
    socket.on("connect", () => {
        if (started) {
            return;
        }
        started = true;
        onSuccess(socket);
    });

    // While the server is down every reconnect attempt fails too. Socket.IO
    // keeps socket.active true while it is still retrying, and sets it to
    // false only when the server rejected the key.
    socket.on("connect_error", () => {
        if (socket.active) {
            return;
        }
        alert("Invalid access key. Please try again.");
        authenticate(role, onSuccess);
    });
}

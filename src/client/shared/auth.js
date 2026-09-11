import { connectSocket } from './socket.js';

// Asks the employee for their access key, tries to connect with it, and
// keeps re-asking until the server accepts the key (or the user gives up).
// role must be one of: 'receptionist', 'observer', 'safety'.
export function authenticate(role, onSuccess) {
    const key = prompt('Enter your access key:');
    const socket = connectSocket(role, key);

    socket.on('connect', () => {
        onSuccess(socket);
    });

    socket.on('connect_error', () => {
        alert('Invalid access key. Please try again.');
        socket.disconnect();
        authenticate(role, onSuccess);
    });
}

/* global io */

export function connectSocket(role, key) {
    return io({
        auth: { role, key },
    });
}
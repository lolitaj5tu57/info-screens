const {Server} = require("socket.io");
const { setupSocketEvents } = require('./events');
const {
    authenticateReceptionist,
    authenticateObserver,
    authenticateSafety
} = require("./authentication");

function setupSocketServer(server) {
    const io = new Server(server);
    io.use(async (socket, next) => {
        const key = socket.handshake.auth.key;
        const role = socket.handshake.auth.role;
        if (role === 'receptionist') {
            const authenticated = await authenticateReceptionist(key);
            if (authenticated) {
                next();
            } else {
                return next(new Error('Invalid key'));
            }
        } else if (role === 'observer') {
            const authenticated = await authenticateObserver(key);
            if (authenticated) {
                next();
            } else {
                return next(new Error('Invalid key'));
            }
        } else if (role === 'safety') {
            const authenticated = await authenticateSafety(key);
            if (authenticated) {
                next();
            } else {
                return next(new Error('Invalid key'));
            }
        } else if (role === 'display') {
            next();
       } else {
            return next(new Error('Invalid role'));
        }
    });
    setupSocketEvents(io);
    return io;
}

module.exports = {
    setupSocketServer
}

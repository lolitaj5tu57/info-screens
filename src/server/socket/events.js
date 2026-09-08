function setupSocketEvents(io) {
    io.on('connection', (socket) => {
        console.log('client connected');
    });
}

module.exports = {
    setupSocketEvents
}

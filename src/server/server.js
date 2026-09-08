const express = require('express');
const { setupSocketServer } = require('./socket/socket-server');
const http = require('http');
const app = express();
app.use(express.static('src/client'));
const server = http.createServer(app);
const { PORT } = require('./config/config');
setupSocketServer(server);
server.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
app.get('/', (req, res) => {
    res.send('Racetrack server is running');
});

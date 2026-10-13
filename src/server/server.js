const express = require('express');
const { setupSocketServer } = require('./socket/socket-server');
const { setupRoutes } = require('./routes/routes');
const http = require('http');
const app = express();
app.use(express.static('src/client'));
setupRoutes(app);
const server = http.createServer(app);
const { PORT } = require('./config/config');
setupSocketServer(server);
server.listen(PORT, "0.0.0.0", () => {
  console.log(`Server is running on port ${PORT}`);
});
app.get('/', (req, res) => {
    res.send('Racetrack server is running');
});

const path = require("path");

function setupRoutes(app) {
    app.get("/front-desk", (req, res) => {
        res.sendFile(
            path.join(__dirname, "../../client/front-desk/index.html")
        );
    });

    app.get("/race-control", (req, res) => {
        res.sendFile(
            path.join(__dirname, "../../client/race-control/index.html")
        );
    });

    app.get("/lap-line-tracker", (req, res) => {
        res.sendFile(
            path.join(__dirname, "../../client/lap-line-tracker/index.html")
        );
    });

    app.get("/leader-board", (req, res) => {
        res.sendFile(
            path.join(__dirname, "../../client/leader-board/index.html")
        );
    });

    app.get("/next-race", (req, res) => {
        res.sendFile(
            path.join(__dirname, "../../client/next-race/index.html")
        );
    });

    app.get("/race-countdown", (req, res) => {
        res.sendFile(
            path.join(__dirname, "../../client/race-countdown/index.html")
        );
    });

    app.get("/race-flags", (req, res) => {
        res.sendFile(
            path.join(__dirname, "../../client/race-flags/index.html")
        );
    });
}

module.exports = {
    setupRoutes
};

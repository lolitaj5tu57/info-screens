# 🏁 Racetrack Info-Screens

![Node.js](https://img.shields.io/badge/Runtime-Node.js-green)
![JavaScript](https://img.shields.io/badge/Language-JavaScript-yellow)
![Socket.IO](https://img.shields.io/badge/Real--time-Socket.IO-black)
![Status](https://img.shields.io/badge/Status-Completed-success)

Real-time information and race-control system for Beachside Racetrack.
It provides employee interfaces for managing sessions and controlling
races, plus public displays for spectators and race participants.
Connected clients receive live updates through Socket.IO.

---

## 🚀 Features

- Create and remove race sessions
- Manage drivers in upcoming sessions
- Assign cars to drivers
- Support up to 8 drivers per session
- Run races with different development and production durations
- Control race modes:
    - **Safe** --- green flag
    - **Hazard** --- yellow flag
    - **Danger** --- red flag
    - **Finish** --- chequered flag
- Record lap crossings and calculate lap times
- Display the fastest laps, leaderboard information, timer, and flag
  status
- Show information about the next race
- Provide a full-screen race-flags display
- Authenticate employee interfaces with separate access keys
- Update connected interfaces in real time without polling
- Validation and error handling
- The interfaces are reachable by devices on other networks
- Each interface is designed for a specific device

---

## ✨ Additional Features and Extra Tasks

The following items are optional extensions beyond the core MVP requirements.

- **Data persistence** — automatically save race and session data to data/state.json and restore it after a server restarts.
- **Front Desk persistence status** — display save status, report persistence errors, and provide a manual retry button when saving fails.
- **Manual car selection** — allow the receptionist to choose a car for a driver instead of relying only on automatic assignment.
- **Automated tests** — expand coverage for edge cases, race-state transitions, and real-time event handling.

---

## 🛠 Technologies

- Node.js
- JavaScript
- Express / HTTP routing
- Socket.IO
- HTML
- CSS
- Automated tests

---

## 🏗 Project Structure

```text
src/server/       Server, configuration, models, services, state, Socket.IO, routes and storage
src/client/       Shared client utilities and seven application interfaces
tests/            Automated tests
data/             Runtime persistence data
nodemon.json      Nodemon development configuration
.env.example      Environment variable template
package.json      npm scripts and dependencies
package-lock.json Locked dependency versions
.eslint*          ESLint configuration
.prettier*        Prettier configuration
.stylelint*       Stylelint configuration
.gitignore        Files excluded from Git
.gitattributes    Git attributes configuration
README.md         Project documentation
```

---

## ⚙️ Setup

### Prerequisites

- Install Node.js and npm.
- Clone or download the repository.
- Open a terminal in the project root directory.

### Install Dependencies

```bash
npm install
```

### Configure Environment Variables

Create a `.env` file in the project root using `.env.example` as a
template.

```env
RECEPTIONIST_KEY=replace_with_a_receptionist_key
OBSERVER_KEY=replace_with_an_observer_key
SAFETY_KEY=replace_with_a_safety_official_key
NODE_ENV=development
```

Replace the example values with your own secrets. Do not commit `.env`
or real access keys to version control. The server should not start if
required employee access keys are missing.

---

## ▶️ Run the Application

### Development

```bash
npm run dev
```

Development mode uses a 1-minute race duration for quicker testing.

### Production

```bash
npm start
```

Production mode uses a 10-minute race duration.

> Run these commands from the project root. Confirm the available
> scripts in `package.json` if your local configuration differs.

### Open the interfaces on other devices (ngrok)

The server listens on port 3000 on all network interfaces. On the same Wi-Fi,
other devices can already open `http://<your-computer-ip>:3000/leader-board`.
To reach the interfaces from any network (for example a phone on mobile data),
expose the server with [ngrok](https://ngrok.com):

1. Install ngrok and connect your free account (one time):

    ```bash
    brew install ngrok
    ngrok config add-authtoken <your-token>
    ```

2. Start the server, then start the tunnel in a second terminal:

    ```bash
    npm start
    ngrok http 3000
    ```

3. ngrok prints a public address, for example
   `https://ab12-34-56.ngrok-free.dev`. Add the route to it on any device:

    | Interface        | Address                                              |
    | ---------------- | ---------------------------------------------------- |
    | Front Desk       | `https://ab12-34-56.ngrok-free.dev/front-desk`       |
    | Race Control     | `https://ab12-34-56.ngrok-free.dev/race-control`     |
    | Lap-line Tracker | `https://ab12-34-56.ngrok-free.dev/lap-line-tracker` |
    | Leader Board     | `https://ab12-34-56.ngrok-free.dev/leader-board`     |
    | Next Race        | `https://ab12-34-56.ngrok-free.dev/next-race`        |
    | Race Countdown   | `https://ab12-34-56.ngrok-free.dev/race-countdown`   |
    | Race Flags       | `https://ab12-34-56.ngrok-free.dev/race-flags`       |

On the free plan, ngrok shows a "You are about to visit…" page the first time
each browser opens the address. Select **Visit Site** to continue. The real-time
connection uses the same address, so no other setup is needed.

---

## 🖥️ Application Interfaces

The application has three employee interfaces and four public display
interfaces.

### Employee Interfaces

| Route               | Purpose                                                                                                                   | Access                       |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| `/front-desk`       | Create and manage upcoming sessions and drivers, <br/>view persistence status and errors, and retry failed saves manually | Receptionist access key      |
| `/race-control`     | Start and control a race, change race modes, and end a session                                                            | Safety Official access key   |
| `/lap-line-tracker` | Record laps when cars cross the lap line                                                                                  | Lap-line Observer access key |

Each employee interface uses its own access key. Authentication takes place before the real-time connection is established.
Invalid keys produce an error, and the server delays its response to an incorrect key.

### Public Displays

| Route             | Purpose                                                                       |
| ----------------- | ----------------------------------------------------------------------------- |
| `/leader-board`   | Show standings, fastest laps, current lap information, timer, and flag status |
| `/next-race`      | Show drivers and information for the next session                             |
| `/race-countdown` | Display the race countdown                                                    |
| `/race-flags`     | Display the current race flag in full screen                                  |

Public displays do not require employee access keys. They include a full-screen control.

---

## 📖 User Guide

One race from start to finish. Employee screens ask for their access key from
`.env` first; public displays have a **Full screen** button.

**1. Set up sessions (Front Desk).** Press **Add race session**, then add
drivers by name. Pick a car or leave **Any car**. Up to 8 drivers per session,
names must be unique. Drivers can be renamed or removed until the race starts.

![Front Desk](docs/user-guide/01-front-desk.png)

**2. Drivers check Next Race.** It lists the next session's drivers and their
cars.

![Next Race](docs/user-guide/02-next-race.png)

**3. Start and control the race (Race Control).** **Start Race** sets the flag
to Safe and starts the timer. During the race, switch between **Safe**,
**Hazard** and **Danger**; the Race Flags screens turn green, yellow or red.

| Race Control                                                                          | Race Flags                                         |
| ------------------------------------------------------------------------------------- | -------------------------------------------------- |
| <img src="docs/user-guide/04-race-control-racing.png" alt="Race Control" width="240"> | ![Hazard flag](docs/user-guide/10-flag-hazard.png) |

**4. Record laps (Lap-line Tracker).** Tap a car each time it crosses the line.
The first tap starts lap 1.

![Lap-line Tracker](docs/user-guide/05-lap-line-tracker.png)

**5. Follow the race (Leader Board).** Cars sorted by fastest lap, with the
current lap, time left and flag. Race Countdown shows the time left.

![Leader Board](docs/user-guide/06-leader-board.png)

**6. Finish and end the session.** Press **Finish**, or the timer reaches zero:
the flags turn chequered and Race Control shows **End Session**. When the cars
are back, press it: the flag turns red, Next Race tells the next drivers to
proceed to the paddock, and Race Control is ready for the next start.

| Race Control in Finish                                                                          | Next Race after the session                            |
| ----------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| <img src="docs/user-guide/11-race-control-finish.png" alt="Race Control in Finish" width="240"> | ![Next Race](docs/user-guide/13-next-race-paddock.png) |

---

## 🏎️ Race Modes and Session Lifecycle

### Race Modes

| Mode   | Flag      | Meaning                 |
| ------ | --------- | ----------------------- |
| Safe   | Green     | Normal racing           |
| Hazard | Yellow    | Drive slowly            |
| Danger | Red       | Stop driving            |
| Finish | Chequered | Proceed to the pit lane |

### Session Lifecycle

A session is configured before the race starts. The Safety Official
starts the race, and the system activates the timer and broadcasts the
current race state to connected clients.

When the timer reaches zero or the Safety Official finishes the race,
the race enters the finish state. Lap crossings can still be recorded
during Finish mode. After the session has ended, further lap recordings
must be rejected, and the lap-line tracker should indicate that the
session is no longer active.

The session-ending workflow prepares the system for the next session.
Available actions depend on the current race state.

---

## 🔄 Real-Time Communication

### Socket.IO keeps the server and connected interfaces synchronized

1. A client connects to the server.
2. An employee client authenticates with the access key for its interface.
3. The client sends an event when a user performs an action.
4. The server validates the action and updates the authoritative race state through the relevant service.
5. The server broadcasts the resulting state or event to connected clients.
6. Each client updates its interface using server-confirmed data.

### Socket.IO Reconnection Handling

Socket.IO automatically attempts to reconnect when the server becomes temporarily unavailable, for example, during a server restart.

- **Prevent duplicate initialization:** Client interfaces are initialized only once after the first successful connection, preventing duplicate panels and event listeners after reconnection.
- **Preserve event listeners:** Existing Socket.IO event listeners continue to work after the connection is restored.
- **Handle connection errors:** Temporary connection failures should not be reported as invalid access keys. Authentication errors are handled separately from network or server availability errors.
- **Support authentication retries:** When the server rejects an access key, the interface displays an error and allows the user to try again.

---

## 🔌 Real-time API (Socket.IO)

All interfaces communicate over Socket.IO. HTTP is used only to serve the pages and establish the socket connection; race data is not fetched or polled over HTTP.

### Connecting

Clients pass a role and, for employee interfaces, an access key in the Socket.IO handshake:

```js
const key = prompt("Enter your access key:");

const socket = io({
    auth: {
        role: "observer",
        key,
    },
});
```

| Role           | Interface                                           | Key required             |
| -------------- | --------------------------------------------------- | ------------------------ |
| `receptionist` | Front Desk                                          | Yes — `RECEPTIONIST_KEY` |
| `safety`       | Race Control                                        | Yes — `SAFETY_KEY`       |
| `observer`     | Lap-line Tracker                                    | Yes — `OBSERVER_KEY`     |
| `display`      | Leader Board, Next Race, Race Countdown, Race Flags | No                       |

An incorrect key is rejected after a 500 ms delay with `Invalid key`. The interface should display the error and prompt the user to try again. An unrecognised role is rejected with `Invalid role`.

After a successful connection, the server sends the current state to the connecting socket so that the interface can render the current information immediately, without waiting for a later update.

### Client → Server Commands

| Event              | Sent by                                 | Payload                               |
| ------------------ | --------------------------------------- | ------------------------------------- |
| `session:create`   | Receptionist                            | None                                  |
| `session:remove`   | Receptionist                            | `{ sessionId }`                       |
| `driver:add`       | Receptionist                            | `{ sessionId, name, carNumber? }`     |
| `driver:edit`      | Receptionist                            | `{ sessionId, currentName, newName }` |
| `driver:remove`    | Receptionist                            | `{ sessionId, name }`                 |
| `persistence:save` | Receptionist, Observer, Safety Official | None                                  |
| `race:start`       | Safety Official                         | None                                  |
| `race:mode`        | Safety Official                         | `{ mode }`                            |
| `race:end-session` | Safety Official                         | None                                  |
| `lap:record`       | Lap-line Observer                       | `{ carNumber }`                       |

Commands are authorized according to the socket role. Unauthorized commands handled by the standard command registration function are rejected with `command:error`.
The `persistence:save` event uses separate authorization logic and silently ignores requests from unauthorized roles.

### Server → Client Updates

| Event                | Sent to             | Payload                                                                                                                   |
| -------------------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `sessions:update`    | All clients         | `{ sessions: [Session] }` — upcoming sessions in order                                                                    |
| `race:state`         | All clients         | `{ sessionState, mode }`                                                                                                  |
| `timer:update`       | All clients         | `{ remaining }` — milliseconds remaining, from the server-authoritative timer                                             |
| `leaderboard:update` | All clients         | `{ rows: [LeaderboardRow] }`                                                                                              |
| `command:error`      | Sending socket only | `{ message }`                                                                                                             |
| `persistence:status` | Employees room      | `{ success, message, disabled? }` — reports save success or failure; <br/>disabled indicates that persistence is disabled |

### Payload Shapes

```js
Session = {
    id: string,
    number: number,
    status: "Upcoming" | "Active" | "Finished",
    drivers: [{ name: string, carNumber: number }],
};

LeaderboardRow = {
    carNumber: number,
    driverName: string,
    fastestLap: number | null, // milliseconds; null until a lap is completed
    currentLap: number, // 0 means the car has not crossed the lap line
};
```

### Car Selection

The `carNumber` field in `driver:add` is optional. If provided, it must be a car number from 1 to 8 that is not already assigned to another driver in that session. Otherwise, the command is rejected. If omitted, the driver receives the lowest available car number.

### Session State and Race Modes

`sessionState` represents the lifecycle of the current session: `Upcoming`, `Active`, or `Finished`.

`mode` represents the flag shown to drivers: `Safe`, `Hazard`, `Danger`, or `Finish`. The mode and session lifecycle are independent. A session remains `Active` during Finish mode so lap times can still be recorded while cars return to the pit lane. Lap recording stops only when the session is no longer active.

### Errors

Service-level rejections—such as duplicate driver names, more than eight drivers, an unavailable or invalid car number, a lap recorded while the session is inactive, or an invalid mode transition—are returned to the sending socket as `command:error` with a human-readable `message`. Other clients are not notified about the rejected command.

---

## 💾 Persistence

Race data is automatically saved to `data/state.json` after every successful command. On startup, the server restores saved sessions, drivers, laps, the current session, session state, and race mode.

If a race was running before a restart, the timer resumes based on the stored race end time. Time elapsed while the server was stopped is counted. If the race duration expires while the server is offline, the race resumes in `Finish` mode, and the Safety Official can end the session through the usual workflow.

### Front Desk Save Status

The Front Desk displays persistence status messages to help the receptionist identify whether race data was saved successfully.

- **Successful save:** displays a confirmation message.
- **Failed save:** displays an error message and a notification.
- **Manual retry:** the **Retry Save** button appears after a save failure and allows the receptionist to request another save.
- **Persistence disabled:** the interface indicates that persistence is disabled and hides the retry button.

Persistence status notifications are restricted to the employee’s room and are not broadcast to public displays.
Persistence is enabled by default. Set `PERSIST=false` in `.env` to disable loading and saving data. When disabled, the server starts without restoring saved data, and changes are not persisted across restarts.
To clear saved data, stop the server and delete the `data` folder. The folder is ignored by Git. `nodemon.json` is configured to prevent `npm run dev` from restarting whenever the persistence file changes.

---

## 🧪 Tests

The repository includes tests:

```text
tests/
├── car-selection.test.js
├── car-service.test.js
├── driver-service.test.js
├── driver-lock.test.js
├── race-service.test.js
├── timer-service.test.js
├── lap-service.test.js
├── session-numbering.test.js
├── socket-events.test.js
├── persistence.test.js
├── persistence-events.test.js
└── authentication.test.js
```

Run the test command configured in `package.json`;

To run the tests, execute the following command:

```bash
npm test
```

---

## 🔐 Security

- Keep employee access keys in environment variables.
- Use separate keys for the receptionist, lap-line observer, and
  safety official.
- Never commit real credentials to the repository.
- Validate employee authentication before allowing protected real-time
  actions.
- Apply a delay when an access key is incorrect.
- Do not expose employee-only actions to public display clients.

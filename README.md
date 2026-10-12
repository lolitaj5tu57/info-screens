## Real-time API (Socket.IO)

All interfaces communicate over Socket.IO. HTTP is used only to serve the pages and
establish the socket connection — no data is fetched or polled over HTTP.

### Connecting

Clients pass a role (and, for employee interfaces, an access key) in the handshake:

```js
io({ auth: { role: "observer", key: "662e0f6c" } });
```

| Role           | Interface                                           | Key required             |
| -------------- | --------------------------------------------------- | ------------------------ |
| `receptionist` | Front Desk                                          | yes — `RECEPTIONIST_KEY` |
| `safety`       | Race Control                                        | yes — `SAFETY_KEY`       |
| `observer`     | Lap-line Tracker                                    | yes — `OBSERVER_KEY`     |
| `display`      | Leader Board, Next Race, Race Countdown, Race Flags | no                       |

An incorrect key is rejected after a 500 ms delay with the error `Invalid key`; the
interface must show a message and re-prompt. An unrecognised role is rejected with
`Invalid role`.

Immediately after a successful connection the server pushes the current state to that
socket, so every display renders correctly on load without waiting for the next change.

### Client → server (commands)

| Event              | Sent by      | Payload                                                  |
| ------------------ | ------------ | -------------------------------------------------------- |
| `session:create`   | receptionist | —                                                        |
| `session:remove`   | receptionist | `{ sessionId }`                                          |
| `driver:add`       | receptionist | `{ sessionId, name, carNumber? }`                        |
| `driver:edit`      | receptionist | `{ sessionId, currentName, newName }`                    |
| `driver:remove`    | receptionist | `{ sessionId, name }`                                    |
| `race:start`       | safety       | —                                                        |
| `race:mode`        | safety       | `{ mode }` — one of `Safe`, `Hazard`, `Danger`, `Finish` |
| `race:end-session` | safety       | —                                                        |
| `lap:record`       | observer     | `{ carNumber }`                                          |

Commands are authorised by the socket's role: a command sent by the wrong role is
rejected with `command:error`.

### Server → client (updates)

| Event                | Sent to                 | Payload                                                   |
| -------------------- | ----------------------- | --------------------------------------------------------- |
| `sessions:update`    | all                     | `{ sessions: [Session] }` — upcoming sessions in order    |
| `race:state`         | all                     | `{ sessionState, mode }`                                  |
| `timer:update`       | all                     | `{ remaining }` — milliseconds left, server-authoritative |
| `leaderboard:update` | all                     | `{ rows: [LeaderboardRow] }` — sorted, fastest first      |
| `command:error`      | the sending socket only | `{ message }`                                             |

### Payload shapes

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
    fastestLap: number | null, // milliseconds, null until a lap is completed
    currentLap: number, // 0 = has not crossed the lap line yet
};
```

### Car selection

`carNumber` on `driver:add` is optional. When it is given it must be a car from 1 to 8
that no other driver in that session is using; otherwise the command is rejected. When
it is left out, the driver gets the lowest free car.

### State and mode values

`sessionState` is the runtime lifecycle of the current session and comes from
`raceState.sessionState`: `Upcoming`, `Active`, `Finished`.

`mode` is the flag shown to drivers and comes from `raceState.mode`: `Safe`, `Hazard`,
`Danger`, `Finish`. Mode changes independently of `sessionState` — a session stays
`Active` through every mode, including `Finish`, so lap times are still recorded while
cars return to the pit lane. Recording stops only when the session is no longer
`Active`.

### Errors

Service-level rejections (duplicate driver name, more than 8 drivers, a chosen car that
is taken or does not exist, a lap recorded while the session is not active, an invalid
mode transition) are returned to the sending socket as `command:error` with a
human-readable `message`. No other client is notified.

## Persistence

Race data is saved to `data/state.json` after every successful command, so the server
can be restarted without losing anything. When the server starts it reads that file and
puts back the sessions, drivers, laps, the current session, its state and the flag.

A race that was running keeps counting down across the restart. The file stores the
moment the race ends, so the time that passed while the server was off is counted too.
If the race time ran out while the server was off, the race comes back in `Finish` mode
and the safety official ends the session as usual.

Persistence is on by default. Set `PERSIST=false` in `.env` to start with empty data on
every restart; nothing is read or written then. To clear the saved data, stop the server
and delete the `data` folder. The folder is ignored by git, and `nodemon.json` keeps
`npm run dev` from restarting every time the file is saved.

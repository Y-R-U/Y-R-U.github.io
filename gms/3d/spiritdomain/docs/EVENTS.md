# Events

`sim.drainEvents()` returns `{t:'name', ...}` records after each step. `js/main.js` hands each one to every listener
(`__game.on(fn)`); the renderer is the first listener. Add a row here when you add an event.

| t | fields | when |
|---|---|---|
| `slash` | x, z, yaw, combo | a swing starts (combo 0, 1, 2... alternates the arc direction) |
| `dash` | x, z, yaw | a dash starts |
| `domainCharge` | stage (the one coming) | `domain.expand()` accepted; 0.6 s of anticipation, nothing has moved |
| `domainWave` | stage, from, to (metres) | the front starts rolling. Sweep enemies as `domain.front` passes them; 2.3 s |
| `domainSettled` | stage, full | outline is final, camera is back; `full` on the last stage |

Timings live in `MOMENT` (`js/sim/domain.js`).

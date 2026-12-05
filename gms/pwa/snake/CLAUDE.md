# Snake-eee — working notes

Arena snake PWA, plain `<script>` globals, no build step. Live at
games.br8t.com/gms/pwa/snake/. Read `MULTIPLAYER.md` before touching
`js/net.js`, `js/netgame.js`, `js/rooms.js` or `server/`.

Do not "fix": the sub-linear body curve, mass conservation (never clamp a
pellet's value up), the AI skill tiers (tier 0's flaws are deliberate).

## Deploy
`server/deploy.sh` (room server, health-checked with rollback) and
`STATIC=1 server/deploy.sh` for the client too. Commit first. The client
rsync excludes `server/`, `tools/`, `*.md`. Bump `CACHE_NAME` in `sw.js`
when the asset list changes; `mpgate` checks `ASSETS` against index.html.

## Tests
- `cd server && go test ./...`
- `node gms/pwa/snake/tools/mpgate.mjs` (from the repo root; 52 checks)
- `node gms/pwa/snake/tools/perfbench.mjs [baselineRoot] [root]`
- Hooks: `?test` skips the account layer; `?net=ws://…` picks a room server;
  `?p2p=0` forces relay; `game.net._dropSocket()` kills the socket without a
  goodbye (reconnect path); `window.__netlog` records handoffs and reconnects.

## 2026-10-11 hub review changes
- `sw.js` v10: network-first with a 3 s timeout (lie-fi no longer hangs
  boot), `cache:'no-cache'` fetches, query URLs (share links, `?test`) served
  from and stored under the plain path, old query entries purged on activate.
- Death/win screens scroll (`safe center`) and go to one row of stat tiles
  under 500px tall; no backdrop blur while in a room.
- Centre HUD (mass, goal bar, kills) drops below `--br8t-account-space` on
  screens under 600px wide, like the leaderboard.
- Audio: unlock on pointerdown/touchend/click/keydown for the page's life,
  `audioSession.type='playback'`, suspend when hidden.
- Silent room reconnect (see MULTIPLAYER.md); `#reconnect-pill`.
- Grid doubles its spacing below 24px on screen. Note the furthest level zoom
  (0.34) gives 27px, so in today's game it never triggers.
- Menu/dead/won no longer clear the canvas every frame.
- Floating joystick: the base follows the finger past the rim (reverse after
  a long drag now takes one stick radius, ~65px, instead of the whole drag).
- Death screen names the killer ("Eaten by X, your regular" for regulars,
  "You hit the edge of the arena"); `#rival-toast` for killing a regular or a
  regular overtaking you (8 s between toasts, 30 s per regular; kills always show).

## Safe spawns (2026-10-11)
`Snake.placeSafely(snakes)` (snake.js) runs for every bot, room player and
remote player before it joins. The new body stays `SPAWN_HUMAN_AHEAD` (650px)
clear of a human's head in its forward cone, `SPAWN_HUMAN_SIDE` elsewhere,
`SPAWN_BOT_GAP` from bot heads; the new head stays clear of every body and
faces away from the nearest human. Up to `SPAWN_TRIES` samples, else the
roomiest. Before: ~3% of spawns landed in reach of the player's head.

## Settings screen (2026-10-16)
Menu ⚙️ Settings → `#settings-screen`, built by `js/settings.js` (`GameSettings`):
sound on/off + volume (device-only key `snakeio_settings`, applied to `Audio` at boot),
full screen, br8t account row and the shared `/lib/feedback/` bug/idea row (both
skipped under `?test`/`?soak`). `sw.js` is v11 with `js/settings.js` in ASSETS.

## Food density + more bots (2026-12-06)
- **Ambient food follows `CONFIG.FOOD_PROFILE`**, a "U" across the radius:
  densest in the centre (~19x the old uniform density), thin mid-arena
  (~2.8x), a second band by the wall (~9x). `FOOD_COUNT` 600 → 3,600,
  `FOOD_MAX` 6,000. The arena is cut into 24 equal-width rings, each with a
  target (density × ring area); `World.replenish` tops each ring back to its
  target (≤ `FOOD_RESPAWN_PER_FRAME`), so an eaten-out patch refills where it
  was. Death/boost pellets carry `ring: -1` and never suppress ambient food.
  A follower promoted to host rebuilds the ring counts (`recountRings`).
- `BOT_COUNT` 15 → 28. Rooms use `ROOM_BOT_COUNT` 20 (minus one per extra
  player, floor `NG.MIN_BOTS`): every snake is in every 20/s snapshot.
- **Food lookup is `FoodGrid`** (collision.js): a fixed dense grid rebuilt each
  frame by counting sort into Int32Arrays. Bot food search uses it too (it was
  a linear scan of every pellet per decision); the smart tiers' cluster check
  samples nearby candidates instead of random pellets from the whole arena.
- **Pellet drawing**: visible pellets are counting-sorted by colour and drawn a
  colour at a time (fillStyle set per colour, not per pellet); pellets at or
  under `FOOD_LOD_PX` on screen (ambient food from level 7 on) are a two-rect
  cross. **Sprites were tried and are much slower**: drawImage measured 25µs+
  a pellet in GPU Chrome against ~2µs an arc. Measure before going back.
- `tools/foodgate.mjs` (node, no browser): profile shape, per-ring refill,
  death pellets vs ambient, `recountRings`, FoodGrid vs brute force. Each check
  was falsified against a broken copy.
- `tools/perfbench.mjs` now has three scenes (early centre, late crowded,
  edge) and re-seeds before each of its 3 runs (it used to measure the player
  drifting off the field, which made the late food pass read ~0 ms).
- Measured (perfbench, GPU Chrome, render ms laptop 2x / phone 3x, base → new):
  early centre 0.75 → 1.26 / 0.35 → 0.62 (11 → 120 pellets in a phone view);
  late crowd 7.37 → 8.56 / 2.51 → 3.05 (food pass 4.41 → 4.66 with 50% more
  pellets on screen; the rest is 28 bots all crowded into view); edge
  2.94 → 3.43 / 1.46 → 1.57. Level-9 zoom, phone, natural field: 0.82 → 1.14.
  Update stays 0.05–0.14 ms.
- Room traffic per follower (host sim, 120 s): snapshots 6.2 → 7.5 KB/s at
  `ROOM_BOT_COUNT` (10.9 at 28 bots), food events 1.2 → 2.0 KB/s, the one-off
  `world` message on join/handoff 24 → 130 KB (chunked). Ambient pellets sit
  on whole pixels to keep those rows short.
- Early growth is roughly 2–4x faster (a tier-2 bot-driven player: ~100 → ~200–500
  mass in the first 2 minutes). `FOOD_VALUE` was left at 1.

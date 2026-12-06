# Sandbox S9 — checkpoint (Lacquer frame salon + Nexus Frames showroom / parts bazaar)

## DONE (committed)
- `js/data/salon.js`: venue hours (salon 10–22, showroom 08–20), 16 colours, 8 accent glows, 4 finishes (matte/gloss/chrome/pearl),
  11 decals (stripes, numbers, emblems, 3 LINKDAY plate variants), 5 face plates, flat prices, `lookCost`, `cleanLook`.
- Sim (`js/sim/game_state.js`): `sb.looks[uid]` per frame (old saves get `{}`), `frameLook, salonState, buyLook, venueOpen,
  venueEnter, venueLeave`; `sb.venue {id, from}` like `sb.socket`. Story: `frameLook` → null, `salonState` → null.
  Rentals can't be styled (`reason:'rental'`); the owned base frame can.
- `js/actors/livery.js`: `lookPaint(kind, look)` → paint object for createRobot (`inherit:true` keeps the kind's unset fields;
  `applyPaint` in materials.js now also handles the rental `paint` slot and `inherit`), `dressRobot(api, look)` hangs chest +
  shoulder decal planes and the face plate on bones, anchors measured from the bind-pose mesh.
- `js/game/frames.js`: player body uses the look; body key includes it, so `G.frames.sync()` rebuilds after a purchase.
- World: `js/world/venue.js` (shared street front + cutaway shell + neon sign canvas), `js/world/salon.js` (Brightline west
  arcade door at (−24, 62) facing east; turntable + ring light, swatch wall, decal board, stylist desk, monorail view),
  `js/world/showroom.js` (Aurum NW block door at (−22.5, −66); 3 plinths with spot cones before the gold-plaza vista window,
  parts counter + shelves). Registered in world.js / brightline.js (sandbox only), spawn points `salon` / `showroom`.
- `js/game/districts.js`: names, ambience, residents (stylist Vee, Kit, clerk Dov, Ash, plinth frames), boot resumes inside a venue.
- `js/game/venues.js`: enter/leave (fade), turntable showpiece + live preview robot, studio camera (rig.fixed), lines,
  interact routing (showroom → `openWarehouse('frames')`, bazaar → `openWarehouse('market')`). Wired in game.js.

- `js/ui/panel_salon.js` side-docked panel (portrait: bottom half), tabs paint / decals / face plate, live preview on the
  turntable, studio camera framed per orientation. Warehouse figure tinted from the look. HUD pins P (salon) / N (showroom).
- Tests: `tools/sim/test.mjs` S9 test (story gate, price, rental refusal, hours, credits, same-look, per-frame persistence,
  venue resume, factory reset, S8 saves). 40/40 green.
- CDP (Metal, 412x915 + 915x412, 0 JS errors): showroom 98 calls / 125k tris, salon 101 calls / 110k tris, 60 fps.
  Story New Game: intro cards + HIRA beats, no venues, rental mats unchanged.

## Decisions
- Rentals cannot be styled; the owned base frame and bought frames can. Looks are keyed by frame uid.
- Flat prices per part; only changed parts are charged; going back to factory is free. Full look ~550 cr.
- The bazaar is not a new economy: showroom plinths open Warehouse frames (buy + Mk), the parts counter opens Sal's market.
- Hours: salon 10:00-22:00, showroom 08:00-20:00 (sandbox clock).

## NEXT
- Sandbox-only cosmetic/utility parts at the bazaar (optional, not done).
- Showroom polish: plinth spot cones barely read by day; sofa sitter stands.
- S8 backlog (kiosk panel live while open, look-out drag) not done.

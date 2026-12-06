# Sandbox S5 — checkpoint (The Socket)

## DONE
- **Entrance**: Aurum Plaza, on the shopfront of the north-east block at (20, −66) (`buildSocketFront`, sandbox only, built
  with the Bot Brokerage). Lit door frame, sliding glass doors that open as you walk up (they stay shut when closed), a
  camera-facing neon "the Socket" sign floating over the walkway, an OPEN 16–04 plate, a floor ring. The neon dims when closed.
- **Door-slide + fade**: `districts.travel(id, { via: 'fade' })` is a plain black fade (no relay tunnel). The interior exit door
  slides too. Exiting puts you on the walkway at the Aurum `socket` spawn point.
- **Interior** `js/world/socket.js` (district id `socket`, registered in world.js): a cutaway sky lounge in the capsule.js style
  (it reuses `buildView`, `glassMaterial`, `wallSegs`, and the wall and floor canvases, now exported). There's a big window wall
  with the glass-tower and monorail view, tied to the sandbox clock. Back-left bar: a counter with gold posts and an underglow,
  three shelves of glowing bottles, the neon sign, pendant lamps, four stools, a taste-feed menu board on the west wall.
  East wall: three charging booths (shell, bench, coloured halo), and the middle one is the player's. There are three high
  tables and plants. 3 point lights (bar, booth neon, window spill tied to night) plus additive light pools.
- **Frames**: Ozzy the barkeep, 3 regulars with lines (Juno, Pim, Tess; tap to hear a line, shown as a subtitle,
  non-blocking), and 3 ambient frames (two charging in booths, one leaning at a table). They're residents in districts.js,
  which gained `exact/face/anim/y/r/lod/noShadow` options. No story content.
- **Camera**: the same rig options as home. Landscape: yaw 0, dist 1.6. Portrait: yaw −0.22, dist 2.55, anchor kp 0.97
  (the whole room fits; rotating further made the side walls hide the bar or the booths).
- **Taste-feeds** (`js/data/socket.js`): **one active at a time**. Buying a different one replaces it, and buying the same
  one tops it back up to full. Durations are game time (1 game min = 1 real s), so Unlink and sleep use them up. Price
  = base × 1.09^(level−1), the same curve as contract pay, so a feed is worth about the same at every level. The bar only
  serves 16:00–04:00.
  | Feed | Base cr (L1) | Hours | Effect |
  |---|---|---|---|
  | Citrus Spark | 20 | 8 | +10% XP |
  | Grandma's Stew | 30 | 10 | +10% contract pay |
  | Rain on Tin | 18 | 8 | +40% energy and shield regen (energy too, because the base frame has no shield) |
  | Salt & Vinegar | 15 | 6 | +20% credits from kills |
  | Ghost Pepper | 22 | 6 | Heat cools 50% faster |
  | Midnight Cocoa | 25 | 12 | Bots break down half as often |
- **Charging booth**: 12 cr × 1.09^(lv−1) and 20 game minutes give a full repair plus shield and energy. A frame that's already full isn't charged.
- **Hours**: 16:00–04:00. Outside those hours the door stays shut and you get the toast "The Socket · closed · Opens at 16:00 · it's 08:09…".
  If you're inside after 04:00 you can stay and charge, but the bar refuses with "Last orders were at 04:00".
- **Saves**: `sandbox.feed {id, until}` (absolute game minute) and `sandbox.socket {from}`. **Reloading inside the Socket boots
  you inside it.** ⌂ Unlink works from inside (minutes counted from Aurum), and heading out from home returns you to Aurum.
- HUD: a feed chip under the clock/bots ("Citrus Spark · 7h 58m", in the feed's colour). The minimap label reads "The Socket".
- Bar panel `socket` (js/ui/panel_socket.js): a "Tasting now" line, 6 feed cards (Top up / Swap / price), and a charging note. Portrait is one column.
- Sim: `socketState, buyFeed, socketCharge, socketEnter/Leave, feedInfo, feedFx`. Hooks are in giveXp, finishContract
  (`out.feedBonus`), kill loot creditMult, the heat tick, `runBots` brkMult, and stat extras. All of them are sandbox-gated.
- Test "Sandbox Socket" (tools/sim/test.mjs 36/36): story gate, hours gate, price, +XP, chip countdown on game time, save/load
  of time left, expiry via advanceMinutes, top-up/replace, regen on/off, bot luck, +10% contract pay through a real contract,
  booth charge (cost, full repair, +20 min, refuses when full), socket flag persists, S4 saves load, story save untouched.
- Perf (headless Metal, 915×412): Socket 60 fps, **99 draw calls, 121k tris**, 3 point lights (capsule home: 68 calls, 34k).
  The 7 robots are most of the tris. Residents cast no shadows and the 3 ambient ones use `lod:'far'`, which took it down from
  132 calls / 289k tris.
- Manager extra: portrait `.pn-extra` now wraps, with children `flex-shrink:0` and buttons `nowrap`. Contracts "Refresh 25" now reads
  in full on its own row under the threat tabs. Landscape is unchanged.

## NEXT
- The regulars' lines are flavour only. A small "regular of the week" or a rumour board could come later.
- Booth charging is cheap and passes time. If it makes repair kits pointless, raise the fee or cap uses per day.
- Feeds don't show in the warehouse stat sheet; only the HUD chip shows them.
- The exterior door is 85 m from the contract board. A minimap pin for the Socket would help players find it.
- The Socket is in the dev start-point list, and it builds fine in Story (with no clock), but there is no way in from Story.

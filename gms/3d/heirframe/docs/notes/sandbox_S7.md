# Sandbox S7 — checkpoint (room tiers 4–5 + letting agency)

## DONE
- **Tier 4 Terraces cliff loft** (`loft`, home district `terraces`) and **tier 5 Aurum penthouse** (`penthouse`, home `aurum_plaza`)
  in js/data/rooms.js + `ROOM_SPECS` in js/world/capsule.js. Everything new is behind `s.spill`, so tiers 1–3 build as before.
  - Both: bigger rooms (7.0×4.4 / 7.8×4.8, taller), near floor-to-ceiling glass, the bed on a raised **dais** (split level, lit step),
    a lounge (sofa facing the view, low table, floor lamp) and a dining table with pendant lamps, a warm **sunset patch** on the floor
    and a dusk-tinted window spill light. Dock pads keep working (floor glow strips instead of wall hooks on full-height glass).
  - Loft: oak floor, a **balcony** past the glass doors (deck, glass rail, planters, lounger), wall-of-window mullions.
  - Penthouse: marble floor (gold seams), dark walnut walls with gold lines, gold mullions, gold-legged furniture, a bar cart,
    a palm, a big gold-bordered rug.
- **Views** live in js/world/capsule_views.js (`buildVistaView`), all tied to the clock through three uniforms (night, dusk, sunY):
  - `sunOf(min)`: the sun arcs 06:00–20:00 on the sky plane; the sunset bell peaks at 19:00 (softer dawn bell at 06:24).
  - Terraces: shader cliffs (strata, grass ledges, vine curtains, white villas with lit windows at night, thin far falls), a valley
    floor with a river, and the **waterfall** right of the balcony: an upper sheet onto a mossy ledge, mist sprites there, then the
    long drop (reuses water.js `createWaterfall`/`createMist`; brightness follows night/dusk).
  - Aurum: the **gold plaza** far below (marble rings, gold inlay, fountain pool, walking people, ring-road traffic, lamps that glow at
    night), the skyline **statue** (exported from skyline.js, ×0.14, emissive so it reads gold-white; `fog:false` because the
    interior FogExp2 turned it into a purple silhouette), gilded towers with the sunset in their panes, flying pods.
- **Perf** (headless Metal, landscape / portrait): loft 85 / 82 calls, 63k tris; penthouse 86 / 77 calls, 62k / 55k tris
  (tier 3 is 76 calls, 50k tris).
- **Letting agency** kiosk in Aurum Plaza at (17, 25) (sandbox only, built next to the Brokerage), minimap pin **L** (green).
  It opens the room panel in agency mode (one "Letting agency" tab, title "Letting agency"). **View** is a live viewing: a fade
  into the home scene built as that tier (`viewing` in js/game/sandbox.js; nothing changes in the sim). The HUD says
  "Viewing · <tier>", the bed says "Just a viewing", the terminal opens the viewing list (viewed tier first), the door or
  "Back to the agency" fades back to the kiosk, and **Move in** there makes it home (deposit, then `sim.unlink`). Move in also works
  straight from the kiosk. The room terminal's Letting tab still previews in place. CSS thumbnails for both new tiers.
- **Prices** (aspirational mid/late goals; deposits are the gate, rent ≈ 10–22% of a day's income):
  | Tier | Level | Deposit | Rent/night |
  |---|---|---|---|
  | Terraces loft | 10 | 6,000 | 280 |
  | Aurum penthouse | 16 | 18,000 | 520 |
  `node tools/sim/bots.mjs --days 30` has two new runs ("climbs homes": moves when the level allows and deposit + 2 nights are
  saved; within 2 levels of the gate the bot shop keeps that in reserve):
  - hand only: studio d2 · apartment d5 · **loft d10 (L10, ~2 h real play)** · **penthouse d20 (L17, ~4.2 h)**; rent 13–23% of daily income.
  - hand + bots (typical): studio d2 · apartment d5 · **loft d11 (L11, ~2.3 h)** · **penthouse d21 (L18, ~4.5 h)**; rent 8–15%.
  Saving for the penthouse stalls the fleet for ~10 days, which is the intended trade-off. The penthouse's binding gate is money,
  not level (L16 arrives ~day 16).
- **S6 backlog**: couriers give way (slow + sidestep around the player, crowd and each other, never off the nav grid): frames
  within 0.6 m of a player standing in the path dropped 294 → 14 of 1,000, min distance 0.01 → 0.55 m. Sandbox Legacy shows
  "Link Core / Link Protocol" instead of Heir Core (keyed on `voices == null`, which only sandbox has). Socket panel: the charging
  booth line now sits above the feed grid, the buff note below.
- Tests: `node tools/sim/test.mjs` 38/38 (new S7 test: five tiers, level and deposit gates, rent, home districts, short Aurum unlink,
  penthouse rent debt, no second deposit, harness puts loft in days 8–16 and penthouse in days 16–28). cloudsync 19/19.
  Story New Game still runs its intro cards and HIRA beats, no agency/brokerage, HIRE decal, 0 JS errors.
- Drivers: scratchpad/s7/{home,agency,walk,story,dbg}.mjs.

## NEXT
- Day views are a touch hazy next to night/sunset (both tiers). The default top-down home camera mostly sees floor; the views
  shine with the camera pulled back or low. A "look out" camera button at the window would sell them.
- No street door into the loft or penthouse (use ⌂ Unlink, like the apartment). A Crown Tower lobby door in Aurum is natural.
- Agency kiosk interact radius is the shared kiosk 3 m; fine, but the green ring is small next to the Brokerage's.

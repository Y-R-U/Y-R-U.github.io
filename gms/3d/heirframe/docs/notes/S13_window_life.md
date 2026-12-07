# S13 window life — working notes

Started 2026-12-07. Brief: MANAGER_STATE.md "S13 window life queued".

## Plan
1. Read backdrop.js, textures.js (makeInteriorTexture), materials.js (interiorMaterial, facadeGlass), world.js fade/time hooks.
2. Baseline: fps + screenshots (day + dusk) of heaviest office-floor city view, headless Metal.
3. New `officeWindowMaterial()`: world-pos shader, per-cell hash -> state (dark / lit-empty / blinds / picture / TV),
   time uniform drives TV flicker + rare events (walker, light-on-then-blinds, 2-at-table) scheduled by
   hash(cell, floor(t/period)).
4. Swap backdrop.js stone tiers to the office material; shops keep shoppers but get subtle drift/bob.
5. facadeGlass lit cells: add blinds / TV / rare passer-by.
6. Shared time uniform ticked from render loop.
7. After: fps, screenshots, 2-frame motion proof, console clean Story + Sandbox, comparison jpg.

## Checklist
- [x] notes file (this)
- [x] read code
- [x] baseline fps + screenshots
- [x] office window shader
- [x] backdrop swap
- [x] shop motion
- [x] facadeGlass variety
- [x] time uniform hookup
- [x] after fps + screenshots + motion frames
- [x] console clean Story + Sandbox
- [x] docs/notes/S13_windows.jpg
- [x] commit

## Log
- 23:41 read code; baseline captured (before_*.jpg). fps 1280x720 dpr1 high uncapped: aurum_s 556, aurum_close 562, terraces 441, portside 505
- design: new js/world/windows.js holds shared GLSL (hash, robot-frame SDF figure, wRoom() room states + events,
  wShoppers()). M.officeGlow (new, stone-tier slots) uses it; shopGlow keeps its texture minus the baked shoppers,
  SDF shoppers drawn on top with drift/bob + a slow walker; facadeGlass lit cells call wRoom with non-dark states.
  Time: createMaterials(reflection, tier, time) gets world.js `time` uniform object (already ticked in update()).
  Slot vertical position from vUv.y (box front face; batch keeps uv); cell.y = slot bottom world y.
- 23:46 first wiring works (t1_*). fps noisy run-to-run (baseline re-run 400 vs 562 earlier) -> need interleaved A/B (bak/ copies + HEAD swap)
- 23:51 motion proof works (walker, blinds-down event seen in seq/ frames). TV/screen wall too saturated -> toned down, bezels
- 23:53 shops: texture shoppers removed, SDF robot shoppers sway/shuffle + slow walker per 14 m (seq/v3shop_*, shop3.jpg). office glass reflects sky. Next: facade check, perf A/B, Story/Sandbox console
- 23:58 perf A/B interleaved x3 (1280x720 dpr1 high, uncapped metal): aurum_s 330->337, terraces 237->232, portside 295->291, aurum_close 357->363, shop 295->289 => within noise (<=2%)
- 00:05 Story (dev-free title→new, skipintro) and Sandbox (title→new→Linkday) start clean: 0 console errors. brightline,
  arcology, arcology_servers, stacks (high) + aurum/terraces at low/med: 0 errors. Comparison: docs/notes/S13_windows.jpg.

## Result (what shipped)
- js/world/windows.js: WINDOW_GLSL (hash, robot-frame SDF figure with cyan visor, wRoom, wShoppers) + officeMaterial().
- Office strips (tiered() stone storeys, M.officeGlow, 3.2 m bays): dark 50% (glass mirrors sky), lit+empty 20%
  (ceiling gradient, desk line, rare monitor), blinds 17% (part/fully down, slats, leak when lit), picture 7%, TV 6%
  (1/4 of those a 2x2 screen wall; colours change every 1–3 s with flicker, room tinted).
- Events: period 26 s, offset per cell; a cell runs one with p = 0.03 (office) / 0.05 (glass lit cells only):
  54% walker crosses (~3–4 s at 1.15 m/s; lit rooms with blinds < 70%), light-on → blinds down → light off → blinds up
  (dark rooms) / blinds down + light off & on (lit) / blinds up for a while (blinds rooms), 8% two seated at a table
  with coffee/talk arm gestures (room light comes on with them).
- Shops (shopGlow): texture keeps shelves/lights, baked 26 silhouettes removed; SDF shoppers ~45% of 1.3 m slots,
  sway ±0.35 m, leg shuffle, some bob / raise an arm; one in two 14 m tiles has a slow walker (0.84 m/s).
- facadeGlass lit cells: lit 42% / blinds 26% / TV 16% / picture 16% + rare walkers etc. through the same wRoom.
- Known: night look of office strips is close to day (blinds albedo stays pale, lit rooms cool-grey); could warm the
  tint mix (step(0.55,s1) in wRoom) or brighten lit share at night via uNight later. Shopper feet use the old 5.6 m
  tile mapping, so on nexus balcony floors (5 m step) some shoppers sit off the floor line, as the old texture did.

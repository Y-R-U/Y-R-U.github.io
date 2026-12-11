# SPIRIT DOMAIN — engine contract

Vanilla ES modules, **no build step, nothing fetched from another origin**. Three.js 0.180.0 vendored: importmap
`three` → `../../lib/three/0.180.0/three.module.js`, `three/addons/` → `../../lib/three/0.180.0/addons/`.
1 unit = 1 m. Ground is XZ, Y up. +Z is toward the camera (down-screen).
Few comments, only where genuinely confusing. Files small and sensible (< ~600 lines).

## Layers (keep them apart)
```
js/sim/**     pure logic. NO three, NO DOM, runs in node. Fixed 60 Hz step, seeded RNG. Emits events.
js/data/**    plain data tables: zones, anomalies, bosses, items, boons, skills, secrets, story. Pure.
js/world/**   map generation. Pure, runs in node.
js/render/**  three.js. Reads sim state + events, never writes sim state.
js/ui/**      DOM screens + HUD. Talks to the sim through actions.
js/meta/**    save, shop, ascension, progression. Pure where possible.
js/input.js  js/audio/**  js/main.js  js/config.js
tools/**      node tests, headless scripts, galleries
```
Sim API: `createSim({seed, zone, loadout, meta})` → `sim.step(input)`, `sim.state`, `sim.drainEvents()`.
Input: `{mx, mz, aimX, aimZ, attack, dash, skill1, skill2, expand, interact}`.
Events are `{t:'name', ...}`; renderer, audio and UI subscribe through one bus. Document each in `docs/EVENTS.md`.

## World
`generateZone(zoneId, seed)` → `{size, anchor, buildings[], props[], secrets[], survivors[], streets, walkable(x,z)}`.
Everything breakable is a **breakable**: `{id, kind, x, y, z, rot, hp, stage, solid, flammable, shape}`.
Buildings are built from ~2 m segments (wall, window, roof slab, sign, awning), each a breakable, so a facade can be
chewed open. Losing supports collapses what is above. Stages: intact → cracked → broken → rubble; burnt variant.
Fire lives in the sim: burning breakables tick, spread by chance to flammable neighbours, burn out to a charred stage,
hurt enemies and the player. Cap simultaneous fires.

## The look — decided, do not re-litigate
- Scene renders to a LOW-RES target (about 360 px tall on desktop 1080p; ~3 device-independent px per texel, ~2–2.5 on
  phones), upscaled with NEAREST. Orthographic camera, ~50° pitch, fixed yaw. Camera position snaps to whole texels,
  with the remainder applied as a sub-texel offset of the final blit so scrolling is smooth and nothing shimmers.
- Post at low res: depth+normal edge pass (1 texel dark outline on silhouettes, 1 texel lighter highlight on inner convex
  edges), per-zone colour grade, ordered dither into a limited ramp, small bloom for emissives, vignette.
- Textures: procedural pixel-art canvases at 16 px/m, NEAREST, in shared atlases. Hand-designed patterns with
  hue-shifted shading, not noise.
- Characters: **voxel/low-poly chibis** (head ≈ 45% of height, painted pixel faces, 1 texel outline) lit by the same lights.
  Per-part instanced meshes.
- **Light grid**: a top-down world-XZ render target. Domain mask, player aura, fires, neon, skill flashes are additive splats
  into it; every world material samples it through one shared shader chunk. Unlimited lights at fixed cost. Outside the
  light: near-black, desaturated blue-violet, but silhouettes still readable (moon rim). Inside: warm, saturated, alive.
- One shadow-casting directional light. Tall things in front of the player dissolve with a screen-door dither.
- Domain border: rolling volumetric-looking pixel clouds (layered, animated, lit from the inside edge, curling wisps,
  flashes deep inside). World edge: a towering static version.

## Budgets
60 fps on a desktop, 45+ on a mid phone. < 150 draw calls, < 350k triangles, 120 anomalies alive, 60 fires, 600 debris.
Quality tiers high/med/low with an auto step-down. Zero per-frame allocation in hot loops.

## Screens
Layouts that must work: desktop landscape (primary), phone landscape 844×390, phone portrait 390×844.
Keep the **top-right 60×60 CSS px clear** (shared login avatar; use `--br8t-account-space`). Fullscreen icon sits left of it.
All dialogs are styled in-game panels; never alert/confirm/prompt. Touch targets ≥ 44 px. UI text is readable pixel-style
(CSS pixel font must be local or drawn; no font CDN). Respect safe-area insets.

## Save
`localStorage`: `spiritdomain.save.v1`, `spiritdomain.settings.v1`. Versioned with migration. A mid-dimension resume slot, if
any, uses a third key that is never synced. Cloud: `/lib/auth/localsync.js` `syncLocalKeys({gameId:'spiritdomain', ...,
nudge:'callout', canPester: () => on a menu})`. Loading it must never block or break the game offline.

## Known traps (all paid for before)
- Boot: inline classic script in index.html reports module failures and offers a cache-busting reload (copy the pattern in
  `../throng/index.html`).
- Audio: unlock on pointerdown + touchend + keydown, listeners kept for the page lifetime, resume whenever not running;
  set `navigator.audioSession.type='playback'` before creating the context.
- `pow(max(x,0.0),k)` always; one NaN pixel + bloom = black screen.
- Survivors traps: armour is `dmg*(1-a/(a+K))`, never flat; spawns bias into the player's heading; outrun stragglers are
  recycled ahead; check HP vs damage curves as ratios per zone.
- Headless testing: raw CDP over WebSocket with `Network.setCacheDisabled`. Start Chrome with
  `~/.claude/bin/cdp start --port 932N -- --use-angle=metal` (without the flag it software-renders). Stop what you start.
- A gate that has never been seen to fail proves nothing: break the build once on purpose.

## Test hooks (URL)
`?zone=N` start in a zone, `?seed=`, `?auto=1` bot plays, `?shot=name` fixed staged view, `?god=1`, `?lvl=N`, `?q=low|med|high`,
`?stage=K` domain already expanded K times. `window.__game` exposes sim, renderer, meta.

## Rules for every agent
- You are the only agent running. Do not spawn others. Touch only `gms/3d/spiritdomain/**`.
- **Do not commit, push or deploy** — the manager does. Other sessions' dirty files are in this repo; leave them alone.
- Ports: http 8820–8829, cdp 9320–9329. Stop your servers and browsers when done.
- Run only quick tests for what you changed. Never sit polling long runs.
- LOOK at your screenshots (Read the PNG) and fix what is ugly before finishing. Keep final shots in `docs/notes/shots/`.
- Finish with `docs/notes/<lane>_report.md` (< 120 lines): what exists, how to use it, what is NOT done or NOT verified.
  Final message to the manager: ≤ 25 lines.

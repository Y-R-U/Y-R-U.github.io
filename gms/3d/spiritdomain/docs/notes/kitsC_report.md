# Kits C: D8 Carnival, D9 Inverted Heights, D10 Folded Throne (lane 8a)

Not committed. Bosses not built (lieutenants still stand-ins). Throne prop is a placeholder seat on a dais at (0,-5.6) for lane 8b.

## Files
- New layouts: js/world/kits/{carnival,heights,throne}.js
- New render kits: js/render/kits/{carnival,heights,throne}{,_tiles,_props,_ground}.js
- Wiring: generate.js LAYOUTS 8/9/10, render/kits/index.js KITS, breakage.js VEHICLE += dodgem, cashvan
- fx.js weather(): optional `look.weather` {vel,size,flutter,in,out}; absent = old ash behaviour. Heights uses it for the paper storm.
- Every kit sets look.wetSky. lookFor/DIM_LOOK untouched (already only remaps Ashfall).

## Contents
- **D8 The Carnival That Stayed** — styles canvas/gilt/mirror/ghost/caravan/hoard. Hall of Mirrors closes the square; Ghost Train, Candyfloss, Penny Arcade, Madame Zola, Bingo, Big Top Bar, Coconut Shy, Sideshow, Toffee Apples, Ticket Office, Generator House... South band: broken big wheel (huge silhouette), carousel, dodgem track, helter-skelter, coconut shy, booths. ~25 props (bunting, bulb poles, popcorn/floss carts, clown bins, teacups, horses, FUN letters, pennyfall, cables). Midway plywood checker, mud/straw/popcorn/ticket decals. Faded red/yellow grade under bulb light.
- **D9 Inverted Heights** — styles curtain/granite/portland/clad/bean/lobby, façades flipped (doors upright), cornices become torn foundations with rebar, roofs are torn street slabs. First Ledger Bank (reception, safe door), Trading Floor (desks, quote board), Beancounter coffee, Shred-All, Meridian House lobby with revolving doors, Shredder Room, Vault Annex... Plaza ticker, floating slabs, hanging desks/chairs/lamps, inverted crown tower, upside-down bull, cash vans. Paper-storm weather, grey-green ledger grade.
- **D10 The Folded Throne** — styles obsidian/gilded/basalt/porphyry/jet/sigil with gold veins. Atlas dedupe proxy pulls every other kit's tiles; models()/RUBBLE merged from all kits. Throne Hall closes the square; red runner from the anchor to the dais, column rows, braziers, banners, sigil ring. North row is folded: launderette fused to cathedral wall, ice-cream fused to club, ticket hall, bingo, glasshouse, flipped tower, smelter, each joined by a gold seam pillar. South band "the Fold": nine floor patches (ash/frost/neon/carnival/moss/water/slag/vesper/ledger) each with a signature piece (train-carriage stair, bus, coffin, carousel horse, mushroom tree, sunk car, ladle, saint, floating slab).

## Budgets (kitshot, high tier, 1920x1080)
| kit | domain calls/tris | wide calls/tris | broken calls/tris |
|---|---|---|---|
| carnival | 22 / 126k | 21 / 211k | 25 / 149k |
| heights | 22 / 111k | 21 / 186k | 28 / 142k |
| throne | 22 / 140k | 21 / 241k | 25 / 156k |
Live auto-play (stage 3, ~35 foes): 28–31 calls, 144–183k tris, 60 fps (metal). All within <150 calls / <350k tris.

## Reachability (flood fill, scratch reach.mjs)
| dim | reachable | free | arena box free | breakables | lights |
|---|---|---|---|---|---|
| baseline ashfall stand-in | 97.2% | 83.1% | 76.8% | 1830 | 22 |
| 8 carnival | 100.0% | 84.5% | 85.6% | 1592 | 37 |
| 9 heights | 99.7% | 86.8% | 81.1% | 1636 | 29 |
| 10 throne | 97.2% | 84.1% | 86.9% | 1649 | 50 |
Arena box (x±21, z−3.5..14) has no solids; the throne/columns sit just outside it.

## Bot (`tools/bot.mjs --zone N --n 6 --level 30`), before → after
| zone | before (Ashfall stand-in) | after |
|---|---|---|
| D8 | 0/6, end 0:21, all combat deaths | 0/6, end 0:23–0:27, combat (anomaly8, balloon), 0 timeouts |
| D9 | 0/6, end 0:52, combat | 0/6, end 0:46, combat (paper, clerk), 0 timeouts |
| D10 | 0/6, end 0:12, combat | 0/6, end 0:12, combat (gilt ×6), 0 timeouts |
`--band ascended`: D8 0:51, D9 1:12, D10 0:26 (baseline 0:59/0:59/0:21). No timeouts, no stuck. Losses are the known D8+ curve; not retuned.
God-mode bot 900 s ×3 per zone: all TIME at stage 2–3 as baseline, longest-still 1–3 s, except D10 seed 2 stays at stage 0 (19 kills in 300 s): traced — the player is never stuck (moves freely round the square); gilt foes have ~10k HP at level 30, so this is the damage curve, not the map.

## Tests
test.mjs, rpg_test.mjs, lt_test.mjs, audio_node.mjs all pass.

## Shots
docs/notes/shots/kitsC_{carnival,heights,throne}_{domain,wide,broken}.png, plus kitsC_{carnival,heights}_south.png (landmark band).

## Weak / follow-ups
- Heights south atrium reads flat and grey; the floating slabs and hanging desks are hard to read from top-down. The revolving doors read as kiosks.
- Carnival's big wheel is a strong silhouette in wide view but busy at domain scale; the carousel canopy is the best piece.
- Throne: the placeholder seat is small against the hall; lane 8b's real throne should be bigger. Fold patches are flat colour fields; their seams need more height variation. Many lights (50) — fine on budget, but watch mobile.
- Three D10 folded buildings reuse other kits' styles directly; the "impossible joins" are only seam pillars, not true geometry fusion.
- tools/kittris.mjs still hardcodes port 8828 (not touched).

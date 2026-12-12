# SPIRIT DOMAIN — manager state
Read first, then PLAN.md, CONTRACT.md, DECISIONS.md.

## Standing orders (Aaron, 2026-12-11)
- Manager runs sub-agents ONE at a time, each focused on one area with enough room to make it look good.
- Commit + push + deploy at milestones is pre-authorised (git-archive export, explicit paths, never the working tree).

## Build order
| # | Lane | Scope | State |
|---|---|---|---|
| 1 | look | pixel pipeline, light grid, domain + clouds, zone 1 city kit, hero, walkable | DONE, manager reviewed shots + reran tests |
| 2 | combat | sim, weapons, enemies of zone 1, spirit/expand loop, boons, The Landlord, input, HUD | DONE, manager reviewed shots + reran tests |
| 3 | breakage | segment destruction, collapse, fire spread, debris, hit/skill FX, juice | DONE, manager reviewed |
| 4 | rpg | items, equipment screen, inventory, stats, shop, smith, Sanctum, save + cloud, ascension | DONE, manager reviewed |
| 5 | bestiary | anomaly types + glitch movement + elites for all zones, boss framework | |
| 6 | zones A | zones 2–4 kits + bosses | |
| 7 | zones B | zones 5–7 kits + bosses | |
| 8 | zones C | zones 8–10 kits + bosses, Cho'roch + mimic reveal | |
| 9 | secrets/story | secrets, codex grid, companions, titles, quests, intro/outro, endless | |
| 10 | audio | procedural music + SFX per zone | |
| 11 | balance/QA | bot harness, curve tuning, phone perf, three layouts | |
Blind visual critic after 1, 3 and 8. First public milestone after 4.

## Log
- 2026-12-11: docs written.
- 2026-12-11: Aaron sent the original .yyp (manifest only). Renamed from WARDLIGHT to SPIRIT DOMAIN. If a .yyz arrives, read its numbers before/into lane 2.
- 2026-12-11: lane 1 (look) launched.
- 2026-12-11: Aaron confirmed: build from the brief. Do NOT wait for or ask again about the original project files.
- 2026-12-11: lane 1 landed (docs/notes/look_report.md). Looks excellent; no critic round needed yet. Carry-forward: cloud bank facing a lit facade blows out near white at stage 0; flat roofs plain; enemies must be ~1,000 tris; real phone unproven.
- 2026-12-11: lane 2 (combat) launched.
- 2026-12-11: lane 2 handed back unfinished. Sim tested in node; HUD/input/combat rendering written but NEVER loaded; css/ui.css is still lane 1's. The permission classifier denied its bundled command (css + shots + detached http server 8820 + headless Chrome 9320). Not retried by agent or manager: waiting for Aaron's OK to run the local server + browser. DO NOT commit/push this tree until it boots (the live page is lane 1, 7c83929f).
- 2026-12-12: Aaron approved local http server + headless Chrome testing for this and all later lanes. Controls fixed: Space=attack, E=expand, mobile expand button always visible showing charge. Lane 2 resumed.
- 2026-12-12: lane 2 landed: boots, Dimension 1 plays through, bot 55/60, 60 fps with 116 alive. Pushed. Carry-forward: buried hero needs see-through silhouette; hood peak reads as topknot from behind; cloak glints near invisible; Soul Anchor cap unenforced (lane 4); real phone untested.
- 2026-12-12: lane 3 (breakage) launched.
- 2026-12-12: lane 3 landed (bot 28/30, 5:50; 32 draws/266k tris at 120 foes+60 fires+600 debris). Pushed. Carry-forward: one repeated flame sprite; lane-2 cross skill blooms to a white bar (given to lane 4); med/low tiers never looked at.
- 2026-12-12: lane 4 (rpg) launched.
- 2026-12-12: lane 4 landed (63 bases, 40 uniques, 7 sets, Sanctum/Shop/Smith/Seer, save+cloud, ascension; bot 29/30). Registered in projects.js (wip) + screenshot; pushed. NOT on games.br8t.com hub yet (wait for more dimensions). Carry-forward: gear-screen hero too zoomed/blocky; Sanctum reuses the Ashfall square (should look its own place); D1 trivially won from run 2 (fine, later dims carry difficulty); bags fill fast; coins pile up late; drop name tags overlap.

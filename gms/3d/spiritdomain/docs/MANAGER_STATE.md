# SPIRIT DOMAIN — manager state
Read first, then PLAN.md, CONTRACT.md, DECISIONS.md.

## Standing orders (Aaron, 2026-12-11)
- Manager runs sub-agents ONE at a time, each focused on one area with enough room to make it look good.
- Commit + push + deploy at milestones is pre-authorised (git-archive export, explicit paths, never the working tree).

## Build order
| # | Lane | Scope | State |
|---|---|---|---|
| 1 | look | pixel pipeline, light grid, domain + clouds, zone 1 city kit, hero, walkable | DONE, manager reviewed shots + reran tests |
| 2 | combat | sim, weapons, enemies of zone 1, spirit/expand loop, boons, The Landlord, input, HUD | RUNNING |
| 3 | breakage | segment destruction, collapse, fire spread, debris, hit/skill FX, juice | |
| 4 | rpg | items, equipment screen, inventory, stats, shop, smith, Sanctum, save + cloud, ascension | |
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

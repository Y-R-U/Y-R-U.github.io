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
| 5 | bestiary | anomaly types + glitch movement + elites for all zones, boss framework | DONE |
| 6 | zones A | zones 2–4 kits + bosses | DONE |
| 7 | zones B | zones 5–7 kits + bosses | DONE |
| 8 | zones C | zones 8–10 kits + bosses, Cho'roch + mimic reveal | kits done (8a); bosses (8b) next |
| 9 | secrets/story | secrets, codex grid, companions, titles, quests, intro/outro, endless | |
| 10 | audio | procedural music + SFX per zone | DONE |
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
- 2026-12-12: lane 5 (bestiary) launched, then STOPPED by the manager at Aaron's request (pause ~8 h). Its partial edits are uncommitted on disk; the live site is 459bda7a. On resume: SendMessage the same lane-5 agent to continue (it was about to start its browser checks), or if that fails, start a fresh lane 5 that first reads the partial work. Do not resume until Aaron says so.
- 2026-12-12: Aaron said continue. The old lane-5 agent was gone, so a fresh lane-5 agent was started. It finishes on top of the partial work on disk (brief = the original lane-5 brief plus a resume note).
- 2026-12-12: Aaron allowed 3 concurrent agents for now, then back to 1 once these finish. Running: lane 5 (ports 8820-23), lane 10 audio (8826/9326, owns js/audio/**), lane 6a city kits D2-4 (8828/9328; new kit files only; manager applies generate.js/zones.js registration after lane 5 lands). Bosses for D2-4 are still lane 6b, to run after.
- 2026-12-12: lane 10 (audio) landed: 51 SFX, generative music per zone + Sanctum, tools/audio.html, mute toggle. audio_node 0 problems (manager re-ran). Not committed alone because its main.js hook sits in lane 5's partial main.js; commit together with lane 5. Unverified: real listening, phone, iPhone silent switch. New lane 5–9 events need sounds later.
- 2026-12-12: lane 6a (kits D2-4: drowned/neon/overgrowth) landed; viewed shots, strong. NOT yet wired in: after lane 5 lands, the manager applies kitsA_report.md patches 1 (generate.js LAYOUTS) + 2 (renderer.js skip DIM_LOOK for non-ashfall), and ideally 3 (wet sky colour uniform) + 4 (sunk vehicles explode), then checks D2-4 in-game. Carry-forward: hero cloak reads tan/gold in the domain light, not black; check this.
- 2026-12-12: lane 5 landed (36 zone anomalies + 9 mutated returns, 14 elites, 9 mini-bosses, CURVE, tools/bestiary.html, campaign.mjs; fixed the soft-lock where a maxed-boon level-up opened an empty picker). Manager wired kits D2-4 (generate.js LAYOUTS; VEHICLE adds sunk cars/hearse/taxi; renderer DIM_LOOK skip was already done by lane 5). Bot with --level 25: D2 6/6, D3 5/6, D4 5/6. In-game shots mgr_d{2,3,4}_play.png: 22 draw calls, 113–150k tris, 60 fps. Lanes 5, 10 and 6a committed together. Back to ONE agent at a time.
- OPEN DESIGN QUESTION (DECISIONS D7, for Aaron): run boons carry across dimensions after a clear, which forced a very steep curve (D10 = 454x HP of D1). Recommend capping carried boons (or resetting boons per dimension) in lane 11 so the curve can be gentler. The no-ascension wall is currently D8–9, not the 5–6 the brief asks for.
- Carry-forward from lane 5/6a: wet-sky colour is hard-coded in shaders.js (lavender floodwater in D2/D3; add a look uniform); small dark anomalies read poorly at play zoom; Slag Golem ~1.3k tris; 120 mixed = 349.6k tris (at the limit); bus fuse flash turns the whole bus white often from D6 up; stand-in lieutenants lt2–lt10 get only a light; D2-10 never human-played; touch not driven; the HUD title overlaps the D3 VOID sign.
NEXT: lane 6b = bosses for D2–4 (Mother Undertow, DJ Flatline, The Gardener) replacing lt2–lt4, plus the wet-sky uniform.
- 2026-12-13: lane 6b landed: Mother Undertow, DJ Flatline, The Gardener (3 phases, 6–9 attacks each, intros, drops, 11 SFX), wetSky uniform, HUD title backing. Bot --level 25: D2-4 5/6 each, boss fights 51–101 s. The manager's test.mjs found the old generic boss loop failing for lt4 (a level-1 player in D1 can't out-damage the Gardener's grafting in 240 s); lieutenants now skip that loop and are covered by tools/lt_test.mjs in their own zone and gear band (it passes). NOTE: lt_test is NOT part of test.mjs; run it too.
- Carry-forward: the hero cloak still reads tan/gold in the domain light in D2 and blue-capped in D4. It must read as a BLACK hooded cloak (Aaron's spec); give it to the next lane that touches render, or lane 11. Gardener's face only reads close; Undertow P3 is busy; Flatline's arms look like lightning; strobe fairness needs a human.
NEXT: lane 7a = city kits D5-7 (Last Platform, Slagworks, Saint Vesper's), then 7b = their lieutenants.
- 2026-12-13: lane 7a landed: kits frost (D5), slag (D6), vesper (D7) wired in; drowned_walls.js → kit_walls.js; building front letter `l`; hero cloak now reads BLACK in all 7 kits (fixed in hero.js; manager viewed it). Tests all pass (manager re-ran). Bot --n 6 at level 30 AND the ascended band: 0/6 in D5–D7, both before and after the kits (combat deaths, not reachability). So the D5+ curve is too steep for a fresh-start bot; this ties to DECISIONS D7 (boon carry-over). Lane 11 must fix it. Weak: frost busiest and boxy trains; slag smelter roof looks like camo; vesper's glass light is subtle.
NEXT: lane 7b = lieutenants D5-7 (The 00:00, Foreman Crucible, Sister Suture). Tune each fight with lt_test's band (in-zone, reduced life), not the 0/6 campaign bot.
- 2026-12-13: lane 7b landed: The 00:00, Foreman Crucible and Sister Suture (3 phases, 6–8 moves each; boss.js gains dmgK/addHp; a tether outliving a boss kill was fixed). In-zone fights last 39–120 s. The campaign bot still dies to trash before the bosses in D5–7. All 4 suites pass (manager re-ran). Weak: Crucible model ~0.9k tris (small); lt6/lt7 only slightly harder than D2–4; the 00:00 may be oversized; lt5 seed 4 lasts 39 s.
NEXT: lane 8a = kits D8–10 (Carnival That Stayed, Inverted Heights, The Folded Throne), then 8b = lieutenants D8–9 + Cho'roch + mimic reveal + ending, then the blind critic round, then lane 11 balance (needs Aaron's D7 answer, or the recommended default).
- 2026-12-13: Aaron is low on weekly usage. Plan: let lane 8a finish, verify and push it, then PAUSE. Start nothing new until Aaron says continue.
- 2026-12-13: lane 8a landed: kits carnival (D8), heights (D9, paper storm via the new look.weather), throne (D10, built from all 9 kits; placeholder throne on the dais at (0,-5.6)). All 10 dimensions now have their own city. All 4 suites pass (manager re-ran); shots viewed. Bot 0/6 at D8–10 (curve; D10 gilt foes have ~10k HP). Weak: D9 atrium flat and grey; revolving doors look like kiosks; D10 "impossible joins" are only gold seams; the placeholder throne is small; kittris.mjs hardcodes port 8828.
- PAUSED after 8a at Aaron's request (low weekly usage). On resume: lane 8b = lieutenants D8 (Ringmaster Nobody) and D9 (The Auditor) + Cho'roch + mimic reveal + ending (it may need splitting in two); then the blind critic; then lane 9 (secrets/story/companions/endless/Sanctum look); then lane 11 balance (DECISIONS D7: default to the recommendation if Aaron hasn't answered); then the games.br8t.com hub.
- 2026-12-14: Aaron said continue (use up the week's usage; it resets tomorrow). Lane 8b split: 8b = Cho'roch + mimic + ending + throne; 8c = D8/D9 lieutenants.
- 2026-12-14: REAL PLAYTEST: Aaron's son reached D7 with only 1 prestige. The bot's 0/6 from D5 up is NOT how people play: the curve may be close already. Aaron: HOLD OFF on any rebalance and on D7 (boon reset). Lane 11 must start from human feedback, not the bot; do not change the curve or the boon carry-over without Aaron's say.
- 2026-12-15: lane 8b landed (resumed once after the weekly limit): Cho'roch (4 phases, 15 moves), a 19 s skippable reveal, the Mimic (2 phases; it copies the hero's swings, dash and skill), the outro, meta.final and meta.endless, the Mimic-Breaker title, the Folded Regalia set, 15 SFX. tools/choroch_test.mjs runs inside test.mjs; --break proves it fails. All suites pass (manager re-ran); shots viewed. Weak: the throne is still the old prop (not a new black-gold one); Cho'roch's body reads as a cluttered box pile at play zoom; subtitles never seen in a shot; the player can stand over the rising Mimic; the ascended band is too easy (99–170 s); boss takes 2% from world/fire damage now. Nobody has played it.
- Aaron: finish 8b, then no new agents (low usage). NEXT on resume: 8c = Ringmaster Nobody (D8) + The Auditor (D9); then the throne and Cho'roch-look polish; then the blind critic; then lane 9; then lane 11 (from human feedback only; curve ON HOLD).

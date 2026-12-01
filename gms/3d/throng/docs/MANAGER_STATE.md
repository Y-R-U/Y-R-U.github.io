# THRONG — manager state

Read this first, then PLAN.md, CONTRACT.md, DECISIONS.md.

## Standing orders (Aaron, 2026-11-13)
- Manager decides; list decisions for his review at the start of each milestone.
- Max 2 sub-agents at a time. Manager picks model + effort.
- Resume automatically after a usage reset (cron tick in the manager session).
- Commit + push to Pages and deploy to the server at each milestone.
- Playable + beautiful first; then fake online, real online, rankings/rooms, events, leagues.
- Must work in mobile portrait, mobile landscape, desktop landscape. Camera starts close, pulls out with crowd size, punch zoom.

## STATE @ 2026-11-13 (start)
- Docs written. Nothing built yet.
- M1 wave 1 launched: lane G `throng-gameplay`, lane R `throng-render` (both Opus/high).
- Each lane writes `docs/notes/<lane>_report.md` when done and `docs/notes/<lane>_requests.md` for cross-lane asks.

## STATE @ 2026-11-13 01:55
- Lane G LANDED (report in docs/notes/G_report.md). `node tools/sim_test.mjs` PASS, re-run by the manager. Game plays end to end against lane R's renderer.
- Lane R still running (art passes). Manager sent it G's requests + a critique of its first late-game shot (dull roads, hard-edged crowd discs, flat roofs, grey patch under the crown).
- Known G gaps: audio never listened to; wanderer persona weak (mean 70); no pause screen.

## STATE @ 2026-11-13 02:20
- BOTH wave-1 lanes landed. First playable committed + pushed: f863a4e3 (unlisted, not in projects.js). `docs/notes/shots/` and `refs/` are gitignored.
- Manager screenshots of the real game: works in all 3 layouts, 60 fps headless, 0 errors. Weak: camera too close (rank-1 off screen at 347), plain huge near buildings, pixelated ground texture, crowd reads speckled, minimap intrudes in portrait.
- Wave 2 launched: R2 (camera + art pass, report → docs/notes/R2_report.md) and G2 (M1 loose ends + M2 fake online, ladder, leagues, economy, shop, daily, settings; report → docs/notes/G2_report.md). Ports: R2 cdp 9270-9279 / http 8750-8759; G2 cdp 9280-9289 / http 8760-8769.
- TODO manager: confirm Pages deployed f863a4e3 (deployments API), tell Aaron the URL.

## NEXT (after wave 2)
1. Integrate, tests, screenshots x3 layouts, commit, push.
2. Screenshot for assets/screenshots/throng.jpg, register in projects.js (own hunk only), deploy to games.br8t.com (needs a deploy path: add to games/deploy.sh GAMES is NOT safe while ragdojo work is uncommitted — rsync the game folder directly).
3. Wave 3 = M3 real online: Go room server (lane S) + client net layer (lane N).

## NEXT (old)
1. When both lanes land: integrate, run `node tools/sim_test.mjs`, boot headless (`?auto=1`), screenshots in all three layouts, fix seams.
2. Blind critic (Sonnet) vs `refs/reference.png`; one art pass on the worst items.
3. Commit (explicit paths only), push, check the Pages deployment API, tell Aaron the URL + REVIEW decisions.
4. M1 wave 2: audio polish, results screen juice, perf on phone; then register + deploy to games.br8t.com.

## STATE @ 2026-11-13 05:50
- Both wave-2 agents (R2 a5eef911ec9d38110, G2 ad68a88a9708075be) died on the usage limit mid-task; resumed in place via SendMessage after the reset. If they die again: SendMessage the same ids rather than starting fresh.

## STATE @ 2026-11-13 (wave 2 landed)
- R2 + G2 landed. Tests green (sim_test, meta_test, render_map_test). Committed + pushed a9792514; registered in projects.js with assets/screenshots/throng.jpg.
- DEPLOYED to games.br8t.com/gms/3d/throng/ by rsync of `git archive HEAD gms/3d/throng` (minus docs/, tools/) — NOT via games/deploy.sh, and no hub card yet (games/js/games.js untouched).
- Manager-seen weak spots: big crowds overhang buildings and the roof cutaway looks odd; "x2 SIZE!" toast is washed out; audio never listened to; Bronze may be too easy.
- Wave 3 launched: lane O (real online, host-run + Go relay server, port 8024; owns server/**, js/net/**, and may edit G's files) and lane R3 (cosmetics hats/trails/flags from G_requests, building overhang, phone perf; owns js/render/**, js/world/**). Ports: O cdp 9280-9289 / http 8760-8769; R3 cdp 9270-9279 / http 8750-8759.

## NEXT (after wave 3)
1. Tests, screenshots, commit, push, rsync deploy. Server deploy: server/deploy.sh (CONFIRM=yes), first time needs the Caddy route.
2. Hub card on games.br8t.com (check games/ for uncommitted ragdojo work first).
3. Wave 4 = M4: modes (Teams, King of the Plaza, Infection), date-scheduled events, second district theme; br8t account + cloud save.
- TODO next tick: Pages was mid-rollout for a9792514 (new files js/meta/*, js/ui/lobby.js gave 404/503 right after the build). Re-check `curl -o /dev/null -w "%{http_code}" https://yru.br8t.com/gms/3d/throng/js/meta/save.js`; if still 404, empty commit + push.

## STATE @ 2026-11-13 10:50
- Wave-3 agents (O a15fe67d3e64c7b48, R3 a3836a77d21cecb71) died on the usage limit; resumed in place via SendMessage. Pages rollout of a9792514 confirmed (200s).

## STATE @ 2026-11-13 (wave 3 landed — M3 shipped)
- O + R3 landed. Manager re-ran sim_test, meta_test, render_map_test, server/test.sh, net_test (x4 after fixing a too-tight continuity threshold: now per sim time, ≤110; `--break=migrate` still fails 5 checks).
- Commits 9414eb4a + 07b6c49b pushed. Static deployed by `git archive HEAD gms/3d/throng | rsync` minus docs/ tools/ server/.
- SERVER DEPLOYED: `cd server && CONFIRM=yes RUN_TESTS=1 ./deploy.sh` → systemd `throng` on 127.0.0.1:8024, Caddy route /gms/3d/throng/api/* (backup /etc/caddy/Caddyfile.bak-throng-20261113-015117), data /srv/data/throng. Health: https://games.br8t.com/gms/3d/throng/api/health. Other sites checked 200 after the reload.
- `CONFIG.NET.ONLINE_PUBLIC = true` (Online button on for everyone).
- NOT verified: a real two-device match through production (only handshake + on-box tests); real phone fps; audio by ear.
- Wave 4 launched: G4 (modes, scheduled events, seasons, cloud save, loose ends; owns everything except render/world/server) and R4 (second district theme, weather, roofs, cosmetics legibility; owns js/render/**, js/world/**). Ports: G4 cdp 9280-9289 / http 8760-8769; R4 cdp 9270-9279 / http 8750-8759.

## NEXT (after wave 4)
1. Tests (all five suites), screenshots, commit, push, rsync deploy; server deploy only if server/ changed.
2. Hub card on games.br8t.com (check `git status games/ lib/` for others' uncommitted work first; deploy hub-only from git archive).
3. Wave 5 = M5: blind-critic art pass (Sonnet critics), balance sweeps, tutorial polish, real-device checklist for Aaron.

## STATE @ 2026-11-13 15:50
- Wave-4 agents (G4 a3cf9dc7e0b7e9ee0, R4 aabb406b96b7c7ef3) died on the spend limit almost immediately (little done); resumed in place via SendMessage.

## STATE @ 2026-11-13 (Aaron: one at a time)
- Aaron: "Maybe we will need to run 1 at a time?" → ONE sub-agent at a time on THRONG from now on.
- R4 (aabb406b96b7c7ef3, render themes/weather/zones) PAUSED by the manager mid-task; its partial edits are on disk in js/render/**. When G4 (a3cf9dc7e0b7e9ee0) lands: verify + commit G4 only if the tree with R4's half-done render files still boots (else commit after R4), then resume R4 with SendMessage to the same id.

## STATE @ 2026-11-13 20:50
- G4 died on the limit again (was waiting on test arms); resumed alone via SendMessage. R4 stays paused until G4 lands (one at a time).

## STATE @ 2026-11-13 (G4 landed and shipped; R4 running alone)
- G4 landed. Manager verified in a clean release tree (HEAD + G4 files, committed renderer): sim_test + meta_test PASS, all 5 modes + menu boot with 0 errors. NOT re-run by the manager: net_test with G4's changes (G4 reports PASS).
- Manager fixes: portrait menu header moved under the account row (sign-in callout was clipped over the coin pill) in css/ui.css; server/hub.go `plausible()` now accepts early ends for lcs/infection after 40 s (no unit test for that branch yet).
- Commit e4f073ba pushed (gameplay + server files only; render files left uncommitted for R4). Static + server redeployed; health OK.
- R4 (aabb406b96b7c7ef3) resumed and running ALONE. Its files: js/render/**, js/world/**, tools/render_*, docs/CONTRACT.md, docs/notes/R*.
- New REVIEW decisions from G4 are in DECISIONS.md D14–D18.

## NEXT (after R4)
1. All suites + net_test, screenshots per theme, commit, push, rsync deploy.
2. Hub card on games.br8t.com.
3. Wave 5 (ONE agent at a time): blind-critic art pass, balance sweeps for the new modes (Teams blue bias 8/12, LCS circle, Infection), unit test for the lcs/infection plausibility branch, lobby shows the host's mode pick (server field), per-mode online boards, real-device checklist for Aaron.

## STATE @ 2026-11-13 (R4 landed — M4 shipped)
- R4 landed. Manager: sim_test, meta_test, render_map_test PASS on the full tree; all five themes, LCS+rain and the menu boot with 0 errors; screenshots looked at (night-neon, snow, LCS zone all good).
- Commit 5d8d9139 pushed; static deployed. Server unchanged since e4f073ba's hub.go deploy.
- HUB CARD: deliberately NOT added. games/ is clean, but nothing in THRONG has been human-played (Aaron pulled Voidcast from the hub for that). Add only when Aaron says so.
- Wave 5 launched, ONE agent: G5 (render asks 20–29, server tests + lobby mode + per-mode boards, balance sweeps, hardening, first-session audit, docs/PLAYTEST.md). Report → docs/notes/G5_report.md. Ports cdp 9280-9289 / http 8760-8769.

## NEXT (after G5)
1. All suites incl. net_test + server/test.sh; commit; push; rsync deploy; server deploy (schema migration — read G5's deploy note first).
2. Then ONE render agent: blind-critic art pass (Sonnet critics vs refs/reference.png are cheap — but still one at a time), weakest items from R4_report (sunny-day flat streets, festival canopy, night-neon blockiness, outer fog ring, 3D emote bubble, white pedestrians on evening paving).
3. Give Aaron docs/PLAYTEST.md; ask about the hub card.

## STATE @ 2026-11-13 (Aaron played it)
- Aaron played on desktop + phone: "looks and plays well". Two asks, sent to G5 (a62be449b97a55eb6, resumed after dying on the limit) as its first items: (A) Settings option for mouse follow-pointer steering on desktop; (B) results popup top-right corner hidden under the account badge on mobile; audit all sheets.
- Aaron on agents: the point of one-at-a-time is fewer agents cold-restarting a big context after a 5-hour reset. Keep briefs small enough to land inside a window; after G5, use fresh tightly scoped agents rather than long ones.

## STATE @ 2026-11-13 (Aaron: PAUSE after G5 ships)
- Aaron: pause THRONG after G5's work is verified and shipped (weekly usage). Hub card APPROVED ("yes also add hub card").
- When G5 lands: all suites, screenshots, commit, push, rsync deploy, server deploy, hub card. Then CronDelete 3de94b4f and launch NOTHING more.
- If G5 dies on the limit: do NOT resume it. Ship what passes, leave the rest on disk with a note here, cancel the cron.
- Deferred until Aaron restarts: art pass (NEXT item 2), whatever his phone playtest finds.
- HUB CARD DONE: commit 9e58f48c, games.js + throng.jpg deployed to games.br8t.com (card sits after SKYPUTT). THRONG is NOT in games/deploy.sh GAMES (own deploy, noted there).

## STATE @ 2026-11-14 (G5 landed — wave 5 shipped — PAUSED)
- G5 landed. Manager re-ran sim_test, meta_test, render_map_test, server/test.sh, net_test (classic): all PASS. Screenshots of menu + results (390x664, 844x390) looked at.
- Shipped: mouse follow-pointer setting (default ON for mouse), popups clear of the account badge, fullscreen toggle (Settings; iPhone gets an Add to Home Screen hint), per-mode online boards (schema 2), lobby shows host mode, Teams + Infection rebalance, guest reload rejoin, docs/PLAYTEST.md, ?fps=1.
- PAUSED at Aaron's request. Cron tick cancelled. No agents running. To restart: NEXT item 2 (art pass, one agent) and whatever Aaron's phone playtest finds.
- Open small items: early-leave row shows live rank under "Counted as last place"; crown on a 4-person crowd at kick-off; minified three.js not on the box (1.3 MB saving); locker ≈ 17 h of play (prices unreviewed).

## STATE @ 2026-11-16 (decisions reviewed; still PAUSED)
- Aaron approved D1, D3, D4, D5, D7, D11 (for now), D12, D13, D14 (for now), D15, D17, D18. D16 deferred. New TODO D20: rooms pick 2/3/5-minute matches; events at other lengths.

## STATE @ 2026-11-17 (still PAUSED)
- New TODO D21: LCS counts for rating. Phone testing over wireless adb: adb installed (brew android-platform-tools); phone = S22 Ultra 192.168.0.98; BLOCKED by macOS Local Network permission for iTerm (System Settings → Privacy & Security → Local Network). Aaron may retry later; needs a fresh pairing code each time until paired.

## STATE @ 2026-11-17 (first real-phone test; still PAUSED)
- Wireless adb works: paired with the S22 Ultra (SM-S908E, 192.168.0.98). `adb mdns services` gives the connect port; `adb forward tcp:9290 localabstract:chrome_devtools_remote`; then raw CDP to the THRONG tab. Never use `?auto=1` on Aaron's phone (rated match on his real save): use `__game.start({kind:'practice'}); __game.setAuto(true)`.
- Tested in Android split screen only (384x314–359 CSS px, dpr 2.81), Practice LCS on autopilot, 60 s: 60 fps, worst frame 38 ms, 0 errors, up to 647 figures.
- FOUND (to fix on restart):
  1. Adaptive quality had dropped to `lite` at dpr 1 while holding a flat 60 fps (auto = medium on touch). Picture is visibly blocky on a 2.8-dpr screen. It should step back up when there is headroom, or not drop that far.
  2. LCS "OUT!" banner reads "No respawns in Last Crowd Standing. Watching the rest… — respawning…" (contradiction).
  3. Small/near-square viewports (split screen): results card overflows sideways (right column and Play Again clipped, scrollbars); HUD leaderboard overlaps the pause button; "OUT!" overlaps the leaderboard.
- NOT yet tested on the phone: full-screen portrait and landscape, fullscreen toggle, an online match phone vs Mac.
- Second run, Chrome FULL SCREEN portrait (384x692 CSS px), Practice LCS autopilot 72 s: 59–60 fps at medium @ dpr 1.5, worst frame 64 ms (start) / 62 ms (958 figures), 0 errors. Results card and Settings look right; badge clear of the results card; Fullscreen toggle present.
- Finding 1 revised: full screen stays at medium@1.5; the drop to lite@1 was seen only in split screen (still should recover when there is headroom). 1.5 of 2.8 dpr is soft but acceptable; consider 2.0 on phones that hold 60.
- Finding 2 confirmed full screen, plus: the LCS "OUT!" banner never clears (it waits for a respawn) and sits under "X takes it" at the end; it names the final winner, not who knocked you out.
- New: Settings shows the Mouse option on a touch-only phone (hide when no fine pointer).
- Still untested on the phone: landscape, tapping the fullscreen toggle, online phone vs Mac.

## RESTART LIST (ordered; project still PAUSED)
1. **Nearby-crowd indicators (Aaron, 2026-11-17, "important"):** today only the leader gets an edge arrow + number. Every crowd near you should get one: an edge arrow with its count when it is off screen or only partly on screen, and a count label over crowds on screen, so on a small screen you can tell whether the crowd whose edge you see is bigger or smaller than you. Manager's suggestion: tint by threat (bigger than you = red/warning, smaller = green/edible), cap at ~4 nearest within a range that scales with camera zoom, leader keeps its crown.
2. LCS knock-out banner: wrong text, never clears, names the winner.
3. Hide the Mouse setting when there is no fine pointer.
4. Quality: recover from lite when there is headroom; consider dpr 2.0 on phones holding 60.
5. Split-screen / tiny viewport layout (results card, HUD overlaps).
6. D20 match lengths (2/3/5 min rooms, events); D21 LCS counts for rating (after a sweep).
7. Early-leave row rank; crown at kick-off tie; minified three.js on the box.
8. Art pass (one agent), then anything else from phone testing (landscape, fullscreen tap, online phone vs Mac still untested).

## STATE @ 2026-11-17 (UNPAUSED — chain of three, ONE agent at a time)
- Aaron: "start new, kick off an agent to do 1-5 (7 as well). If it finishes, kick off an agent for 6. If that also manages to finish you can start the art pass."
- Cron tick d1c13959 (17,47 * * * *) re-created for auto-resume.
- CHAIN:
  A. G6 `ab4e9116874da32f8` (Opus/high) RUNNING: restart-list items 1–5 + the two display oddities from 7. Report → docs/notes/G6_report.md. Ports cdp 9280-9289 / http 8760-8769. (Minified three.js NOT given to the agent: needs files on the box; manager job at a deploy.)
  B. After A is verified + shipped: G7 = item 6 (D20 room match lengths 2/3/5 min + event lengths, ladder stays 2:00; D21 LCS counts for rating after a mode_sweep comparison with Classic, scale points if easier; server may need a room field → server deploy).
  C. After B is shipped: art pass (NEXT item 2 from the wave-4 list; blind critics vs refs/reference.png, weakest R4 items).
- Each landing: all suites, screenshots, commit explicit paths, push, rsync deploy (server deploy only if server/ changed), then launch the next. Check on Aaron's phone when it is connected (adb may need `adb connect`; never ?auto=1 there).

## STATE @ 2026-11-17 (chain A shipped)
- G6 landed. Manager re-ran sim_test, meta_test, render_map_test, threat_test, net_test: PASS. Looked at nearby-indicator shots (384x692 classic, 844x390 teams): labels + threat chips + edge arrows read well. NOT re-run by the manager: the three CDP tests (hud_nearby, layout, quality) — G6 reports PASS with break arms.
- Not verified anywhere: indicators in a browser online match; dpr 2 on the real S22; S Pen as "fine pointer".
- Next: chain B (G7: D20 match lengths + D21 LCS rating).
- Chain B LAUNCHED: G7 `a2519909210184cf3` (Opus/high): D20 match lengths + D21 LCS rating. Report → docs/notes/G7_report.md. Server likely changes → read its deploy note, back up /srv/data/throng/throng.db (+ -wal), server first, then static. After shipping B: launch chain C (art pass).

## STATE @ 2026-11-17 (chain B shipped)
- G7 landed (died once on the limit, resumed). Manager re-ran sim_test, meta_test, render_map_test, threat_test, server/test.sh, net_test (default): PASS.
- Shipped: room match lengths 2/3/5 min (server `len` field, no schema change; only ≤2:00 results go on boards), Marathon Wednesday event (5:00 Teams/KOTH/Infection, 19–23 UTC), pedestrian refill halves after 120 s, LCS moves the ladder rating (gains ×0.73, losses ×0.65; Master +19% per minute vs Classic, others within 10%).
- Open for Aaron: (1) a player knocked out in LCS who leaves before the end drops to 8th — keep elimination place instead? (2) 5:00 pays up to 37% more coins per wall-clock minute; (3) daily challenges are easier in Marathon; (4) Practice has no length picker.
- Not verified: phone fps in a 5:00 late game (~7,000 people on the map); a two-browser online match at 3:00/5:00.
- Next: chain C (art pass), ONE agent.
- Chain B DEPLOYED (commit a3663dbf; server redeployed after db backup 20261117-050411; static rsynced; health OK; other sites 200). Chain C LAUNCHED: R5 `a3ca4c91e738ef874` (Opus/high) art pass, owns js/render/**, js/world/**, tools/render_*. Report → docs/notes/R5_report.md. Ports cdp 9270-9279 / http 8750-8759. After R5: verify (suites + CDP tests + LOOK at before/after shots in scratchpad/r5), commit, push, rsync deploy, then STOP: chain complete, cancel cron d1c13959, report to Aaron.

## STATE @ 2026-11-17 (chain C shipped — CHAIN COMPLETE, idle)
- R5 art pass landed. Manager re-ran sim_test, meta_test, render_map_test, threat_test: PASS; compared before/after mid-match and sunny-day portrait shots: more saturated, crowds read as one team-colour mass, cut-away roofs are paved terraces, kerb lines. NOT re-run by the manager: the three CDP tests (R5 reports PASS).
- Still weak (R5): rain puddles read as patches, paving invisible at phone zoom, roof terrace odd/white in snow, festival pink cast + canopy, outer fog ring unchecked, no emote bubble. Nothing judged in motion or on a phone.
- Cron d1c13959 cancelled. No agents. Waiting for Aaron: phone impressions; answers on (1) LCS leave-after-knockout place, (2) 5:00 coin rate; D20/D21 review; D16 still deferred.
- Manager todo at next deploy: minified three.js to the box.

## 2026-11-30 — mode info + How to play (manager, no agent)
Aaron: "plays well on phone". Added ⓘ after the mode buttons (sheet: current mode, length, tips) and a How to play button in Settings (and in the mode sheet). New js/ui/howto.js; sheets get `open` in their ctl. layout_test menu,mouse PASS. Commit b17043c3, pushed, static deployed.

## STATE @ 2026-12-01 (UNPAUSED — chain of two, ONE agent at a time)
- Aaron: abilities (D22) then a fish/reef world (D23). "1 sub agent at a time please, you can continue after any 5hr reset."
- G8 agent a011e787a92d07a2c (Opus) LAUNCHED; cron 705a4e0f (17,47) for auto-resume.
- G8 = D22 Wild mode + abilities + countdown rings. Report → docs/notes/G8_report.md. Ports cdp 9280-9289 / http 8760-8769.
- G9 (after G8 ships) = D23 Reef world art.
- Each landing: manager runs the full suite once in the background, screenshots, commit explicit paths, push, rsync deploy (server only if server/ changed), then launch the next. If an agent dies on a limit with a huge context, prefer a fresh tightly scoped agent for the remainder.

## STATE @ 2026-12-01 (G8 shipped, G9 running)
- G8 landed. Manager full suite: sim, meta, render_map, threat, server/test.sh, net_test, net_test --mode=wild all PASS. Commit c777126c, pushed, server redeployed (db backup 20261130-153315), static rsynced, ability.js live.
- Open for Aaron (G8): Ink also steals from bigger crowds while active (pure defence measured useless); 12–18 s staggered first fire; timer keeps running while respawning; Wild has no online board; Wild in quick-match / Mode of the Day / cup later?
- G9 agent a4db52c941f572046 (Opus) LAUNCHED: Reef world skin (sim unchanged), World setting City/Reef/Mix. Report → docs/notes/G9_report.md. Cron 705a4e0f still on.

## STATE @ 2026-12-01 (G9 shipped — CHAIN COMPLETE, idle)
- G9 landed. Manager full suite PASS (sim, meta, render_map, threat, server, net_test) + hud_nearby_test all 18 cases PASS. Reef shots checked.
- Open for Aaron (G9): Mix start on Reef? online quick match world on a clock? Night Market dark reef? reef-specific locker items? Weak: rectangular coral beds read as trays from far out, bland open sand pulled out, small wreck, hat fin colours, night caustics.
- Cron 705a4e0f cancelled. No agents.

## STATE @ 2026-12-01 (G10 reef polish running)
- Aaron: "Continue". G10 agent adea4f629935a4a05 (Opus): reef weak spots (organic coral outlines, sand variation, bigger wreck, night reef, cosmetics on fish, visible Ink cloud). Report → docs/notes/G10_report.md. Cron e2d5a7fc (17,47). Aaron's G8/G9 questions still open; defaults kept as built.

## STATE @ 2026-12-01 (G10 shipped, idle)
- G10 landed; manager full suite PASS (sim hashes unchanged, meta, render_map, threat, net_test). Shots checked. Cron e2d5a7fc cancelled, no agents.
- Weak: perimeter row reads as a wall fully pulled out; wreck mid-size at mid zoom; night glow pastel; ink cloud a bit bubbly; city uOuter double sRGB (left alone).

## STATE @ 2026-12-01 (Dino Plains chain, ONE agent at a time)
- Aaron: "get started on dinosaurs, go with Velociraptors… Split this up into small agents especially for modelling so the dinosaurs look good. Run 1 agent at a time." (D24)
- Chain: P1 raptor model + preview page (js/render/raptor.js, same interface as fish.js) → P2 plains world (js/render/plains.js; swamps on building footprints; trees/bushes only in swamps; World setting City/Reef/Plains/Mix; wire raptor.js) → P3 diplodocus model + placement wading in swamps → P4 scattering critters + polish pass.
- Each landing: manager checks shots, runs the suite (P2+ only; P1 is a standalone module), commits, pushes, deploys, launches next.
- P1 agent a37c3cf8502f88e82 (Opus) LAUNCHED. Cron 4a211df3 (17,47).
- P1 shipped to repo (raptor.js + tools/model_view.html, one revision round for top-down readability: 156/101 tris). Not wired yet. P2 next.
- P2 agent a79df0e9bd12e0f02 (Opus) LAUNCHED: plains world + wiring + World setting.
- P2 landed: manager suite PASS incl. net_test (agent could not run it). Shipped. P3 (diplodocus) next.
- P3 agent aec8fb665c2448b80 (Opus) LAUNCHED: diplodocus. P4 brief must include: critters scattering; swamps read as dark squares pulled out; grass murky/plain at mid zoom; raptor LOD (lite model when far out, ~1 ms in busy 5:00); dusk murky on medium; landmark weak pulled out.
- P3 agent died on the 5-hour limit (resets 1:10pm Brisbane) while running its final tests ("Reads clearly at d90. Running the tests now."). Next tick after reset: SendMessage to resume it (nearly done; small remainder).
- P3 landed (resumed once after limit). Manager suite PASS. Shipped. P4 next.
- P4 agent a3e3c3769e3a0774c (Opus) LAUNCHED: critters + plains polish.

## STATE @ 2026-12-01 (PAUSED by Aaron mid-P4)
- Aaron: "Pause until I let you know". P4 agent a3e3c3769e3a0774c stopped mid-work (its uncommitted edits are left in the working tree, unverified); cron 4a211df3 cancelled. On restart: resume P4 with SendMessage (or review the diff and start a fresh small agent).

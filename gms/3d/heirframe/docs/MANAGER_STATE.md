# HEIRFRAME — Manager State

Read this first when resuming. Then DECISIONS.md, then docs/BUILD_PLAN.md (once the planner writes it).

## Run protocol (Aaron's rules)
- Aaron may send a **number N** → let running agents finish until only N remain; don't launch replacements beyond N.
- **"pause for X mins"** → SendMessage every running agent: PAUSE X minutes. Agents checkpoint notes and sleep.
- Manager makes most game decisions; ask Aaron only for true preferences. Push to Pages at playable milestones.
- Live: https://yru.br8t.com/gms/3d/heirframe/ · Local: http://192.168.0.236:8841/gms/3d/heirframe/ (python http.server on site root, port 8841)

## Phase 0 (started 2026-09-26) — 6 agents in parallel (Aaron: up to 6)
Agents: planner, world, robots, ui, systems, audio — briefs in TEAM_BRIEF.md + the launch prompts; notes in docs/notes/<name>.md
| Agent | Owns |
|---|---|
| planner | docs/DESIGN, STORY, MISSIONS, ECONOMY, VO_LINES, BUILD_PLAN |
| world | index.html, js/main.js, js/engine/*, js/world/*, js/fx/* |
| robots | js/actors/*, tools/robot_gallery.html |
| ui | js/ui/*, css/*, tools/ui_kit.html |
| systems | js/sim/*, js/data/*, tools/sim/* |
| audio | js/audio/*, audio/*, tools/vo/*, tools/audio_test.html |

Contracts: see TEAM_BRIEF.md "Shared contracts".

## UI ⇄ engine contract (v0)
`import { ui } from './ui/ui.js'` — `ui.mount(el)`, `ui.hud.set({...})`, `ui.controls.move` {x,y}, `ui.on(evt, fn)` for 'attack'|'skill'|'dodge'|'warehouse'|'contracts'|'pause', `ui.toast`, `ui.loot`, `ui.damage(x,y,n,kind)`, `ui.dialogue.show({...})→Promise`, `ui.panel.open(name,data)`, `ui.marker` (off-screen objective arrow). Full spec in js/ui/README.md (ui agent writes).

## Agent cap / cutoff plan
- 2026-09-26: Aaron said **"2"**. The 6 Phase-0 agents finish their current work; after that, **at most 2 agents run at once**.
- A usage limit is expected at some point in the next 5-hour window. Every agent was told to checkpoint `docs/notes/<name>.md` (DONE / IN PROGRESS / NEXT) about every 15 minutes.
- **When an agent dies mid-task:** read its notes file, check its files still work (index.html boots, `node tools/sim/test.mjs` passes, robots.js and ui.js import), then launch a fresh agent with "continue from docs/notes/<name>.md".
- **When Aaron types after a limit:** the limit has reset. Relaunch the next batch in that same turn; don't ask.
- Agent IDs, for SendMessage while they're alive: planner ac84f603…, world ad12d866…, robots abb8f1ae…, ui a97d1aef…, systems a160b945…, audio ad71b039….

## Log
- 2026-09-26: folder scaffolded, refs copied to refs/, NEONHAUL music copied to audio/music (menu, cruise_a/b, cruise_day, docked, boss 49s, net 24s).
- 2026-09-26: planner DONE (DESIGN, STORY, MISSIONS, ECONOMY, VO_LINES, BUILD_PLAN; ~26k words). Decisions D11–D15 recorded; systems/audio/robots/ui/world messaged to align. 5 agents still running.
- 2026-09-26: Aaron said **"1"**, with a usage limit expected within minutes. Cap is now **1 agent**. Launch nothing new until the limit resets.
  **RESUME CHECKLIST (after the limit):** (1) Each running agent (world, robots, ui, systems, audio) may have died mid-task. Read each docs/notes/<name>.md and check its deliverable works. (2) Relaunch unfinished agents one at a time, up to the cap Aaron gives, each told to "continue from docs/notes/<name>.md". (3) Then run the P1 integration agent (owns js/game/*, per BUILD_PLAN P1). (4) Commit only gms/3d/heirframe/ and push once P1 is playable.
- 2026-09-26 (after reset): all 5 remaining Phase-0 agents died at the limit. Manager audit: game boots at 60 fps (285 calls / 607k tris); VO 133/133 P0 clips done; sim smoke tests pass; UI not screenshot-verified; systems balance/tests/README unfinished. Gameplay view looks washed out and the robot reads small (art pass later).
## Phase 1 (2 agents)
- **integrator**: js/game/* + js/main.js + js/engine/player.js (world agent is gone) → BUILD_PLAN P1 first playable. Notes: docs/notes/integrator.md
- **finisher**: systems leftovers (balance.mjs, test.mjs, js/sim/README.md) then UI verification (ui_kit, screenshots, rarity 7-tier, dialogue→audio.vo). Owns js/sim, js/data, tools/sim, js/ui, css, tools/ui_kit.html. Notes: docs/notes/finisher.md
- 2026-09-26: checkpoint commit 42eff3c3 pushed (heirframe folder only; walk-around, not in projects.js). integrator + finisher running.
- 2026-09-26: **live checkpoint hung on the boot watchdog** (Aaron reported it). Cause: the world agent vendored 4 three addons into shared `gms/lib/three/0.180.0/addons/` (outside the game folder), and my folder-only commit left them untracked, so they 404'd live. Local testing hid it because http.server serves the working tree. Fixed in 40d18a4e; the live load verified in a fresh profile (ready 4.5 s, only the optional js/game/game.js 404s).
  **PRE-PUSH CHECK from now on:** `git status --short gms/lib` for new vendored files, then after deploy run `scratchpad/mgr/live.mjs` (fresh profile, port 9313) against the LIVE url and read its list of failed requests.
- 2026-09-26: Aaron asked for a fullscreen toggle. Manager added js/ui/fullscreen.js + buttons in the HUD menu row and the title corner (locks landscape). Pushed 3155c878 (snapshot incl. finisher's work + integrator's partial P1: title, intro dialogue, HUD). Live verified in a fresh profile: ready 7.3 s, zero failed requests. finisher DONE; running: integrator, art.
- 2026-09-26: both agents died at the limit again; resumed as integrator(2) + art(2). Pushed 3a98127c (A1-M1 + contracts + combat + loot + marble floor). Live check below.
  live verified: fresh profile, ready, zero failed requests
- Aaron: right-side look/zoom/reset view → sent to integrator as priority (D16).
- 2026-09-26: art round 1 DONE (4 blind critic rounds, 3–4/10, crowd/cafés/totems/trees/fountain/skyline ring/billboard hook; see notes/art.md). Pushed 57adccfa. Live check: 1st run "ready false 96 s" was host GPU contention (3 headless Chromes); the retry was ready in 9 s with 0 failed requests. The title screen draw load (495 calls / 860k tris) is on art round 2's list.
- Running: integrator (P1 polish + D16 camera look; pitch amended to ~12–70° per art finding), art round 2 (phone perf, floor clutter, chrome contrast, low-pitch vistas).
- 2026-09-26 22:34: pushed 767f8114 (camera look controls, touch fix, uber batching). Terminal was restarted; agents resumed via SendMessage (art round 2 ae37ea26…, integrator #3 a07ab74e…).
- 2026-09-26 22:47: Aaron wants to look up → manager added D17 look-up + debug readout (297b4c75, camera.js only). Tested at 0/+20/+45° up: 60 fps, 151–229 calls. Waiting for his angle report.
- 2026-09-26 22:58: Aaron on S22 (tier high): look-up approved, readout removed (a7f16938). fps: look-up ~70, crowd view 44–52, idle ~56 (60 Hz adaptive cap), dragging 70–100 (120 Hz touch boost). Civilians get stuck on planters. Both sent to art round 2.
- 2026-09-26 23:10: Aaron: HIRA sounded like a little girl → manager redesigned the voice (young woman, f0 ~211–242 Hz, lighter FX) and regenerated 26 lines; pushed 9a741c4a. Aaron: the lake could look better → sent to art round 2 (depth colour, fresnel, layered normals, sun glitter, falls foam).
- 2026-09-26 23:21: art round 2 DONE (lake, floor, crowd pathing 0 stuck, vistas ≤253 calls, title 268/619k, fade any yaw). Pushed c45b5e05; live verified. Launched art round 3 (phone fill-rate, haze, falls mist, floor grounding). integrator #3 still running (told about the ?noui bug).
- 2026-09-26 23:45: **P1 PLAYABLE** (integrator #3; table in notes/integrator.md). Decisions D19–D21. Pushed f786c40a; live verified (ready 5 s, 0 bad). Launched **P2a gameplay** agent (notes/gameplay.md). Running: art round 3 + gameplay P2a. P2b (Brightline district) after art round 3.
- 2026-09-27 00:15: art round 3 DONE (dpr-3 frame 12–19→6–8 ms, same look; aerial haze, falls mist, contact AO; black-frame half-float overflow fixed). Exposure test (?exp=0.65/0.5) only darkens the foreground; the milky distance is the haze colour, so the grade is kept (D18). Pushed ee1aaada; live verified. Launched **P2b world** (Brightline district, district API, relay, boss_kettle, drop-pod). Running: gameplay P2a + world P2b.

## CURRENT STATE SNAPSHOT (2026-09-27, before manager compaction)
- Live = ee1aaada (art r3) on top of P1 PLAYABLE (f786c40a). Cap: **2 agents**.
- Running: **gameplay P2a** (ae99e6a3…, notes/gameplay.md) and **world P2b Brightline** (ae783c5a…, notes/art.md "P2b"). Either may die at the usage limit, so resume via SendMessage to its id (the transcript survives) or relaunch "continue from notes".
- On each agent report: verify the boot + `?auto=1&speed=3&fresh` 40 s smoke (scratchpad/world/shot.mjs, port 9310) + `node tools/sim/test.mjs --quick`, `git status --short gms/lib`, commit `-- gms/3d/heirframe` only, push, then run scratchpad/mgr/live.mjs (fresh profile, port 9313).
- Next after P2a+P2b: integrate the district switch (gameplay), then P3 (Act 2: Verdant Terraces + Nexus Arcology). 11 districts are planned (DESIGN §8); only Aurum is built, Brightline is in progress.
- Open look items: gameplay-floor critic score 3/10, distant haze colour (not exposure), falls curl and foam ring. Aaron is happy with the look (D18).
- Aaron's queue: a **NEONHAUL graphics/game pass** (manager-run sub-agents) AFTER HEIRFRAME, which has priority. Start by reading neonhaul docs/MANAGER_STATE.md, ART_PASS.md and SCORES.md and the original prompts.
- Size (tracked, 2026-09-27): runtime ≈ 20.2 MB = music 15.2 MB (15 tracks) + VO 3.2 MB (134 clips) + js 1.2 MB + css 0.15 MB + shared three 0.180 (2 MB folder, ~1.3 MB used). Not needed at runtime: refs 5.4 MB (ui_kit only), docs 0.3 MB, tools 0.25 MB.
- 2026-09-27 04:53: both agents (P2a gameplay, P2b world) died at the limit (P2a starting the heat responder module, P2b after the Mk II visuals with the relay end-to-end test next). Both resumed via SendMessage after the reset. Nothing new pushed since ee1aaada.
- 2026-09-27 05:10: **P2b DONE** (Brightline district + API, relay, breakables, Kettle, drop-pod, Mk II; critic 5/10 vs refs 8; perf in budget). Pushed ef931a2f (includes P2a in progress; the auto smoke passes); live verified (ready 9 s, 0 bad). Launched **art round 4** (Brightline/Aurum look: window-dimming re-judge, far crowds, billboards, Aurum milky distance). Told gameplay P2a about the district API; the integration is P2c if it runs out of room. Running: gameplay P2a + art r4.
- 2026-09-27 09:50+: both agents (gameplay P2a, art r4 a5204b2a…) died at the limit; resumed via SendMessage after the reset.
- 2026-09-27: **art r4 DONE** (interior-lit windows, far-crowd sprites 1 call, sky swarm, billboard reels + tower ads; critic flat at 4.2–4.3, +0.1 ms). Pushed 1e952941. Open ideas: ?grade=gold (ask Aaron), a lower default camera/zoom for the gameplay frame (Aaron likes the current one, so ask first), far-tower spires. Launched **P3w world** (a576a0f9…: verdant + nexus districts, Halloran boss). Running: gameplay P2a + P3w.
- 2026-09-27: **P2a PLAYABLE** (gameplay notes). Push held: P3w's world.js imported missing verdant/nexus (boot broken); asked it to stub them. Launched **P3g gameplay** (a27cc35e…: P2c then P3 systems then Act 2 staging). Running: P3w + P3g. D22.
- 2026-09-27: pushed e6d210b8 (P2a PLAYABLE + P3w verdant WIP) after P3w reported boot green; live check below.
  live verified e6d210b8: 0 bad; ready 21 s and 31 s under agent GPU contention, then 7.2 s (143 reqs, 0.95 MB before ready; scratchpad/mgr/live_net.mjs lists the slowest requests).
- 2026-09-27 14:50+: P3w (a576a0f9…) and P3g (a27cc35e…) died at the limit; resumed via SendMessage.
- 2026-09-27: **P3w DONE** (terraces/arcology/arcology_servers, lifts, halloran/seraph/turret; critic 3.9→5.0; no leaks). Pushed 2ff86b9c. Forwarded its requests to P3g. Launched **art r5** (a6ac34c7…: crowd variety, gameplay-frame richness). Running: P3g + art r5.
- 2026-09-27: Aaron → D23. Art r5 redirected from crowd variety to lake motion and then the P4 districts (portside, stacks, home pod). Parked: the dialogue speaker-portrait UI, to revisit after the main game is built.
- 2026-09-27 23:40+: P3g + art r5 died at the limit; resumed via SendMessage.
- 2026-09-28: **art r5/5b DONE** (lake motion ?lake=old A/B; portside/stacks/home; unwired civ anims in anims.js). Pushed 6629232b. Launched **P5w world** (a1d2a52e…: spine/hullside/meridian/helm, spider/sovereign/human body). Running: P3g + P5w.
- 2026-09-28 04:40+: P3g + P5w died at the limit; resumed. Aaron: ?district links only change the title backdrop (Continue/New go to Aurum), so he asked for a debug path with god mode + start point → D24, given to P3g as top priority.
- 2026-09-28: Aaron: title Settings rendered under the title → manager fix (.hf-panel z-index 20), pushed 5e219a57. **D24 dev mode DONE** (P3g), verified (straight-in to portside, 0 js/dev fetches on a normal boot); pushed a3cdd733, live verified. Running: P3g (A2-M5, VO) + P5w.
- 2026-09-28: Aaron: cap **1 agent**; both 5-hour and weekly usage are nearly out (resets tomorrow). Let P3g + P5w finish; launch nothing new while both run, and afterwards at most 1. Verify and push what finishes. On Aaron's next message after the reset: resume or relaunch 1 agent (P3g first; gameplay leads, world is ahead).
- 2026-09-28: **P5w DONE** (12 districts, Act 5–6 kinds; requests for gameplay in the art.md P5w section). Pushed; live check done. Aaron confirmed cap = 1 ('only a single sub'). Running: P3g only.
- 2026-09-29: P3g died at the weekly limit (UI for rep standing and Fabricator recalibrate); resumed after the reset. Cap 1.
- 2026-09-30: **P3 PLAYABLE** (P3g). Pushed 4189c931; live verified (4.5 s, 0 bad). D25. Next: one P4 gameplay agent (Acts 3–4).
- 2026-09-30: launched **P4 agent** (a4930957…, sole agent: Acts 3–4, day/night, rain, heist/wetwork, VO, dev leftovers). Notes: gameplay.md 'P4'.
- 2026-10-01 00:30+: P4 died at the limit; resumed via SendMessage.
- 2026-10-01: **P4 PLAYABLE**, pushed 7ac30106, live verified (4.6 s, 0 bad). D26. Launched **P5 agent** (a242d597…, sole agent: Acts 5–6, bosses, endings, Heirlooms, Nightmare, VO).
- 2026-10-01: Aaron: 98% of the 5-hour window is used, so P5 will be cut off soon. On his next message: resume the P5 agent (a242d597…) by SendMessage, or relaunch 'continue from the gameplay.md P5 section'.
- 2026-10-01 05:30+: P5 died at the limit (early, still reading); resumed via SendMessage.
- 2026-10-01: P5 agent handed back PARTIAL (the auto-mode classifier returned 'no verdict' ×9). Tree verified green; pushed checkpoint b9d25424. Resumed P5 for its unverified items (closing/theEnd/epilogue travel, Dray re-measure, reload check, regressions).
- 2026-10-01: **P5 PLAYABLE**, pushed; live check above. D27. Scratchpad world/ and mgr/live.mjs were wiped (shot.mjs recreated; live_net.mjs survives). Next: P6.
- 2026-10-01: launched **P6 agent** (af05d504…, sole agent: Landfall, Overclock, Legacy, Succession, Voice Hunts, settings, 60 h soak, low/med perf, coach-after-dev-jump bug). After P6: the manager registers projects.js + a screenshot.
- 2026-10-02 03:50+: P6 died at the limit (voice relics); resumed via SendMessage.
- 2026-10-02 08:50+: P6 died at the limit during the 30-min memory soak (checkpoint 7: 60 h soak passed except level 8 pacing + Brawler grunt TTK); resumed.
- 2026-10-01: **P6 PLAYABLE**, pushed dcea3fde; registered in projects.js + assets/screenshots/heirframe.jpg (3e908283), live verified. Launched **P7 polish** (a3cc7f94…: speaker portrait, soak stall, Gunner defend). After P7: HEIRFRAME only (NEONHAUL removed from our queue per D29).
- 2026-10-01: Aaron: don't start NEONHAUL (another agent owns it). D29.
- 2026-10-01 13:50+: P7 died at the limit (before capturing portraits); resumed.
- 2026-10-01: **P7 DONE** (3D speaker busts; heat spiral, escortee and autopilot fixes; soak 1→34 contracts in 30 min). Pushed; live check done. No agent running. Open: human speakers are a faceless hologram mannequin; codex/board portraits are still SVG.
- 2026-10-01: Aaron proposed anonymous avatars for humans → D30 Veils. Launched the P8 veils agent (sole).
- 2026-10-01: **P8 Veils DONE** (D30, Mara Flux+LTX ping-pong; start=end loop rejected: near-still and snaps at frame 89). Pushed 64e97b23; live check done. No agent running; waiting for Aaron's playtest.
- 2026-10-01: Aaron playtest → fixes by the manager: the pause/panel freeze (enemies/boss/props/dayNight were still ticking; proved by a control run, HP 120→32 unpaused vs 120 paused), the DEV pill moved mid-left and enlarged, ?god=1&onehit=1. Pushed 8a1d7e00.
- 2026-10-01: Aaron: the opening HIRA→Harmony handover felt cut off → gaps between story lines (450 same speaker / 900 change / 1600 around the Harmony PA, per-beat 'gap'), and HIRA's line now ends 'Anyway, enjoy your shift!' (VO regenerated, ASR-clean). Pushed 129e9606 + 5ced3ef5.

## CURRENT STATE SNAPSHOT (2026-10-01, before manager compaction #2)
- Live = HEAD on main; all phases P1–P8 done (12 districts, a 6-act story, both endings, the endless post-game, Veils + Mara's unveil portrait). Registered in projects.js.
- No agents running. Cap = 1 (Aaron). Waiting for Aaron's playtest feedback; under D23, visual work only on his flags.
- Recent playtest fixes by the manager: pause freezes the world, the DEV pill mid-left plus ?god=1&onehit=1, dialogue gaps, and HIRA's opening line.
- Pre-push: node --check, `node tools/sim/test.mjs --quick`, the auto smoke via scratchpad/world/shot.mjs (port 9310; recreate it from git history/notes if the scratchpad was wiped), a 0 js/dev fetch check, git status gms/lib; after push, scratchpad/mgr/live_net.mjs (port 9313).
- NEONHAUL is NOT ours (D29).
- 2026-10-10: Aaron: distant bots had a bright white 'shadow' (a gold bot with a white one). Cause: the far-crowd impostors use alpha-to-coverage, but the planar mirror is single-sampled, so they wrote fractional alpha into it; the floor reads mirror alpha as 'object here' and let its bright sky term through, drawing a white smear under every far bot (hiding the far crowd removed it; envMapIntensity 0 on robots did not). Fix: the mirror draws a cutout copy on a mirror-only layer (MIRROR_ONLY_LAYER 2), and the a2c alpha is sharpened with fwidth so far bots stop reading see-through (farcrowd.js, reflection.js, world.js).
- 2026-10-11: **hub-review pass** (approved list; D23 respected, no Portside floor patch). Portrait pause: phone held upright = `frameBody` returns before any update or draw (0 calls, shiftClock/world time frozen) and game.js `paused` includes the portrait query; play resumes on rotating back. GPU tiers: Adreno ≥730 high, other 7xx med; Xclipse 9xx high, other Xclipse med. Warehouse at 844×390/915×412: one-line header, blurb hidden, compact slots, 2-col stat strip that scrolls (third row peeks), empty stash = 'Stash empty' + contracts hint (filtered: 'No <slot> parts'). Error-safe frame: `tick` = try/catch/finally around `frameBody`, rAF in finally, `world.update` guarded on its own so a broken district updater can't freeze the picture, one 'Something glitched' toast, each error logged once. Audio: `navigator.audioSession.type='playback'` before the context (unlock + visibility suspend/resume were already there). Governor stage 2 (`createGovernor(tier, apply, degrade)` → `world.degrade('msaa'|'mirror'|'shadows')`): after 3 windows under 40 fps (or under 45 at the dpr floor), MSAA off (a2c materials recompiled without it, far crowd swaps to its cutout material everywhere, mirror-only copy hidden), then mirror every other frame, then PCF hard shadows; one step per ~4.5 s, never undone, steps that change nothing on the tier are skipped; `governor.stageUp()` forces the next one for testing. High/med/low at 60 fps never trigger it (D18). Bust: med/low redraw every 2nd frame with accumulated dt; box size cached (offsetWidth, invalidated by ResizeObserver/resize/new line; getBoundingClientRect broke on the open-scale animation). Tap the tracker or the off-screen objective arrow → auto-walk on the nav grid (`G.autoWalk`, re-routes every 1.5 s if the objective moved >3 m); stick/world tap/re-path cancels; 'Auto-walking · <label>' pill under the tracker; chevron collapses the tracker; the arrow is not tappable over the joystick zone (it would swallow drags). Known, pre-existing (same at HEAD): `?auto=1&speed=3` autopilot stalls at 3 contracts in Aurum.
- 2026-10-16: **br8t account + feedback** (feedback lane, not yet committed/deployed). `js/account.js` mounts the shared `/lib/auth/ui.js` avatar; it is shown only on the title screen and while Settings is open (polled every 250 ms; `--br8t-account-space` is 0 in play), skipped under `?auto`/`?test`/`?nocloud`/`?noui`/`?shot`. Settings ▸ Account section: account row + the shared `/lib/feedback/` bug/idea row. The title fullscreen button and the Settings close button shift left of the avatar. **No cloud saves yet** (follow-up: js/sim/save.js uses several keys and generations, so it needs a real localsync design, not a one-liner).
- 2026-10-17: **cloud saves** (not committed/deployed). `js/cloud_sync.js` (pure, node-tested by `node tools/sim/cloudsync.mjs`) + browser glue in `js/account.js` mirror `heirframe.save.main` to `users/{uid}/games/heirframe` via the strict `slot.loadForUser/saveForUser` CAS (Ragdojo's pattern; NOT localsync, which resolves two played saves silently by newest-wins). Revisions are content hashes of the raw save text; `heirframe.cloud.v1` keeps `{rev, at, base, owner}` so a device that played on since its last sync fast-forwards and a device that didn't adopts; both changed, another account's save, or a different seed (New Game) → inline chooser ("This device: … / Account: …", corner callout on the title, inline under the Settings account row, never a modal). Adopting writes the old local save to `.bak`; "Keep this device" stores the replaced account save as `prev` in the doc. Writes: ≥30 s apart, only on progress (level/xp/credits/contracts/story/…) or every 5 min of playtime, plus a flush on hide. Anonymous/signed out/offline = local only. Cloud is skipped under ?auto ?test ?nocloud ?noui ?shot ?dev. A new device whose cloud read lands after the title is up reloads once (session once-guard).

## SANDBOX MODE program (started 2026-12-07) — READ docs/SANDBOX.md
Aaron: "start a sub agent so you can manage them but only 1 at a time, split the work into sensible chunks, kick off 1 agent
at a time. You can continue automatically after any 5hr/usage reset." Manager decides most things; ask Aaron only for true
preferences (S8 human bodies needs his go-ahead: Blender not installed).
- Portrait mode shipped first: a2d5a5fc, 764f6567, 80e5d393 (Pages). games.br8t.com NOT redeployed (auto-mode blocks the
  manager's rsync; Aaron has the command).
- **Deploy (Aaron 2026-12-07: allowed after every milestone, no need to ask; he and his child are the only users):**
  after review, push to Pages AND deploy to games.br8t.com from a CLEAN export of the committed tree, never the working
  folder (a running agent's half-edits live there):
  `D=$(mktemp -d) && git -C ~/cc/yru/site archive HEAD gms/3d/heirframe | tar -x -C $D && rsync -az --delete --exclude='PLAN.md' --exclude='*.md' --exclude=/tools/ --exclude=/refs/ --exclude=/docs/ $D/gms/3d/heirframe/ br8t:/srv/apps/br8tgames/site/gms/3d/heirframe/`
  Also check `git status --short gms/lib` (new vendored three addons must be committed + rsynced too).
- **Cap: 1 agent.** Phases S1→S5 in SANDBOX.md §9. Agents commit their heirframe paths only; the MANAGER pushes after review
  (check `git rev-list --left-right --count origin/main...HEAD`, no autostash rebase; other sessions share the tree).
- **Resume after a limit/compaction:** ListAgents (don't assume an agent is alive) → read docs/notes/sandbox_S<n>.md →
  verify the tree (index.html boots in both orientations, `node tools/sim/test.mjs`) → relaunch "continue from notes" or
  start the next phase → push reviewed commits.
### Sandbox log
- 2026-12-07: SANDBOX.md written; S1 agent launched. Portrait build deployed to games.br8t.com (80e5d393).
- 2026-12-07: **S1 DONE** 511868ca (title Story/Sandbox, `heirframe.save.sandbox`, Linkday card, owned Base Frame, 500 cr,
  level-gated districts, Concord-restricted story districts). Reviewed (32/32 sim, 19/19 cloudsync, screenshots both
  orientations), pushed + deployed. Manager calls on the agent's open points: Stacks hostel door toast is replaced by S2's
  capsule home; restricted districts keep their §8 levels after Story (fine); BACKLOG for a later polish phase: neutral
  fixer instead of "Mara Quill" in Sandbox twist dialogues, remove HIRE decal from the owned Base Frame, decide whether
  Legacy "Pass the Frame" belongs in Sandbox. S2 agent launched.
- 2026-12-07: **S2 DONE** 509f5b4b (clock 1 s = 1 game min, day rolls at 06:00, 7 nights then 40 cr/night with debt chip,
  ⌂ Nm Unlink + one-time card, Pod scene reskinned as POD 2207 capsule home, sleep, head out). 33/33 sim, 19/19 cloudsync.
  Pushed + deployed. Accepted the agent's calls (rent 40, Unlink refused at Heat 3★, going out costs no time).
  Capsule is DARK and cramped at default camera → S3's top priority. S3 agent launched.
- 2026-12-07: **S3 DONE** ae1193bb (js/world/capsule.js cutaway rooms with shader window views tied to the clock,
  room terminal panel with 12 upgrades, Stacks studio L3 450+75/night, Brightline apt L6 1400+140/night, letting).
  34/34 sim. Pushed + deployed. Landscape capsule now looks great. Portrait home framing is weak (room is a thin strip,
  bed cropped) → folded into S4 as task 0. Backlog: Brightline day-view contrast; optional item perks.
- 2026-12-07: **S4 DONE** a0db11c2 (portrait home framing, per-orientation rig.view) + 3dfa9b7c (worker bots: Skitter/Dash/
  Mule, dock 2/3/5, speed/reliability upgrades, breakdowns, 6h away-queue cap, wake toast, HUD chip, Aurum Brokerage kiosk,
  tools/sim/bots.mjs harness: hand stays ahead, no runaway, sleep/unlink spam = 0). 35/35 sim. Pushed + deployed.
  Backlog: bots have no 3D presence; "≈ cr a day" assumes 24h. S5 agent launched (The Socket).
- 2026-12-07: **S5 DONE** 09bce3b0 (The Socket in Aurum NE block, door-slide fade interior, 6 taste-feeds one-at-a-time,
  charging booth, Ozzy + 3 regulars, open 16–04; portrait Contracts "Refresh" clip fix). 36/36 sim. Pushed + deployed.
  Aaron asked for the later phases: SANDBOX.md §9 now runs S6–S12 + H (H needs Aaron); cron fc318697 continues to S12.
  Backlog into S6: Socket minimap pin; charging-vs-repair-kit balance. S6 agent launched.
- 2026-12-07: **S6 DONE** 754ba429 (bots on home dock + Aurum couriers via js/game/botviz.js, neutral fixer Ines Ferro ·
  Open Work, LINKDAY R-1 plate on owned frame, Brightline day contrast, Succession + Voices hidden in Sandbox, S/B minimap
  pins, booth 25×L + 3/day cap, 20h bot day). 37/37 sim. Pushed + deployed. Backlog: couriers walk through player/crowd,
  Heir Core rank name in Sandbox Legacy tab, Socket charging note below fold in landscape. S7 agent launched.
- 2026-12-07: **S7 DONE** e6b9b30c + 54b94ee6 (Terraces cliff loft L10 6000+280/night with waterfall, Aurum penthouse
  L16 18000+520/night with gold plaza/statue/sunset, letting agency kiosk in Aurum with live viewings + L pin, couriers
  give way, "Link Core" in sandbox Legacy, Socket booth note above fold). 38/38 sim. Pushed + deployed. Penthouse night
  is the best room yet. Backlog: loft/penthouse DAY views hazy/pale (loft worst); no street door to tiers 3–5 (Crown
  Tower lobby idea); "Look out" window camera → S8 task 0. S8 agent launched.
- 2026-12-07: **S8 DONE** 5821e502 (Look out window camera all tiers; contract kiosk: Trusted gate, 4 lease levels
  2k→32k, commission 13% / sourced 35%→55%, riders on game time with the shared 6h away cap, upkeep, panel + terminal tab,
  Aurum kiosk with queueing riders + K pin; harness models rep). 39/39 sim. Pushed + deployed. Accepted: rider fails cost
  kiosk standing only. Backlog: close-up window views look flat (low-detail facades) in Look out; kiosk panel not live
  while open; look-out not draggable. S9 agent launched.
- 2026-12-08: **S9 DONE** 2284b293 (agent hit the 5h limit mid-phase with no notes; resumed via SendMessage after reset
  and finished). Lacquer frame salon in Brightline (paint/finish/decals/face plates per owned frame, live turntable,
  pin P, 10–22) + Nexus Frames showroom/parts bazaar in Aurum (reuses Warehouse frames/Mk + market, pin N, 08–20).
  40/40 sim. Pushed + deployed. Backlog → S10 task 0: portrait salon panel title overlapped by the credits pill
  ("FRAME SAL◯N"); showroom spot cones weak by day; sofa NPC stands; S8 kiosk-live/look-out-drag still open.
- 2026-12-08: **S10 DONE** a525ec74 (salon header fit, live bots/kiosk/room/exchange panels with clock running,
  draggable Look out, sofa sitter) + 6f04597f (let out old rooms L8+, venue shares 10–30% with dividends + owner
  discounts, the Exchange on Brightline pin X with 6 tickers, played-time rule so sleep-spam loses, reload reseeds prices,
  combined Income chip, property wake toast, tools/sim/property.mjs). 41/41 sim. Pushed + deployed. Accepted all 6
  agent decisions. Backlog: 3D owner's plaque; icon-only inactive tabs hide "Venue shares". S11 agent launched.
- 2026-12-08: **S11 DONE** 7ec9b45d (Quietlight Human Factors offer Day 3/L3, Brightline booth pin Q, stipend on linked
  minutes only, 6 beats Tess→Vee→Dov→data drop→label→Rue at night, keep/remove/turn endings, journal + HUD chip).
  42/42 sim. Pushed + deployed. → S12 task 0: "Suits your X" badge bug on special contract cards (shows on the Data drop
  card; agent believes Story Voice Hunt/Crackdown too) and extend the short-landscape 3-choice dialogue fix to Story
  (pre-existing clipping, noted 2026-12-07). S12 agent launched (final planned phase before H).
- 2026-12-08: **S12 DONE** c08dbd2a (special-card gold tags instead of "Suits your X"; compact 3-choice dialogue on
  short landscape in BOTH modes — Story Rook verified) + fec5b59d (Portside sky suite L24 48k+950, Starwell observatory
  L28 90k+1600 gated on Story finale, Portside cargo-lane runs kiosk pin R with ghost + NPC records, race ≤0.6× contracts).
  43/43 sim. Pushed + deployed. **S1–S12 COMPLETE; program paused, cron stopped. Phase H needs Aaron.**
  Polish backlog for a future pass: tiers 6–7 default room camera reads like the penthouse (views shine only in Look out);
  daytime haze on loft/sky suite; Milky Way blocky up close; portrait timer meter overlaps credits pill; 3D owner's
  plaque; icon-only inactive tabs hide "Venue shares"; arena variant / more circuits.
- 2026-12-08: **H1 launched** (Aaron's go-ahead): human body pipeline in tools/humans/ + tools/character_creator.html,
  no game integration. Notes: docs/notes/humans_H1.md. **Aaron: when the 5h limit hits, do NOT auto-resume — wait for
  his prompt.** (No cron running.)
- 2026-12-08: **H1 DONE** (d19c9d7f, 0c394e68, 7fe176db; reviewed and pushed). The MPFB → GLB pipeline is in
  tools/humans/build_humans.py, run headless in Blender in about 15 s. The body has 35 bones, 12 body and 17 face
  morphs, refitted clothes and hair, and hide masks. The creator page is at tools/character_creator.html.
  assets/humans/ is 9.7 MB in total and one dressed character is about 3.4 MB. Body: 18.7k triangles, CC0 only,
  no genitals. Added js/lib/GLTFLoader.js (r180). Contact sheet: docs/notes/humans_H1_contact.jpg.
  Known gaps: the skin looks a bit plastic, long hair looks low-poly, there's slight clipping at extreme
  settings, and two T-shirts show the MakeHuman logo.
  H2 (game integration: js/actors/human.js, room body, Sandbox creator card, idle/walk clips) waits for Aaron.
- 2026-12-08: **H1b launched** (Aaron's brief): two human archetypes.
  - LOCK-INS: gaunt, pale, saggy and thin. They wear hospital gowns that can be see-through, always with underwear
    underneath, or just plain underwear.
  - LIVERS: healthy, muscular, voluptuous or fat, with wild hair and layered clothes.
  Work order: (a) the Lock-in/Liver random generator, (b) gowns and underwear, (c) many more haircuts (punk, wavy,
  curly, afro and others), (d) realism experiments, (e) Liver clothing.
  Licences: CC0, or CC-BY with a credit line. No nude or genital option (Aaron may make one privately later).
  Notes: docs/notes/humans_H1b.md. Same 5h-limit rule: wait for Aaron.
- 2026-12-08: **H1c queued** (Aaron), to run AFTER H1b: animations for the 35-bone human rig.
  - Clips: walk, run, talking gestures, mouthing words, sit, stand up, a few dance types, one-hand wave, both
    hands up, lie down.
  - Mouthing words needs face shapes: MPFB face rig, expression units or visemes, or add mouth morph keys.
  - Sources: hand-keyed or procedural in Blender (CC0), or CMU mocap (free for any use), retargeted. Avoid Mixamo
    (no redistributing raw files from a public repo).
  - Keep clips small: compressed tracks, one shared clip GLB or JSON.
  - Add a clip picker and a talk toggle to the creator.
- 2026-12-08: **H1b DONE** (7231d5ed, 3dc0d7e1, c6640ded; pushed).
  - What it added: Lock-in and Liver generator; 6 underwear sets; 2 gowns with adjustable see-through; 18 hairstyles
    with neon and two-tone colours; Liver layers; realism kept: ACES tone mapping, pores, eyes, hair sheen.
  - Download per person: Lock-ins about 3.5 MB, Livers about 3.9 MB. assets/humans is 26 MB in the repo.
  - My review: Lock-ins look right. Livers came out too samey (jeans and jackets), the coat has spikes, and the
    fuzzy jackets read as fur. These went into H1c as task 0.
- 2026-12-08: **H1c launched**: task 0 fixes, then the animation clip list above and mouth shapes for talking.
  Notes: docs/notes/humans_H1c.md.
- 2026-12-08: **S13 "window life" queued** (Aaron), to run after H1c. Affects Story and Sandbox.
  - **The problem:** js/world/backdrop.js:26 fills every upper-floor window slot on stone tiers with M.shopGlow.
    That uses makeInteriorTexture() (js/world/textures.js:129): a static strip of 26 shopper silhouettes. Whole
    floors therefore read as rows of still robots.
  - **Aaron's direction:** real offices rarely show people.
  - **Default window states, the common case:**
    - dark;
    - lit and empty;
    - blinds closed or part-closed;
    - a picture on the wall;
    - a flickering TV or screen wall.
  - **Rare deliberate events:**
    - a figure walks past the window, from one room to the next;
    - a light flicks on, then the blinds close;
    - very rarely, 2 figures at a table with occasional talk gestures and drinking.
    - At most 1–2 events visible at a time.
  - **Constraints:**
    - Keep it cheap: a time-uniform shader or a small sprite atlas, per-cell hash states, no per-window meshes.
    - Ground-level shopfronts can keep shoppers, but should probably get subtle motion too.
    - Also check the facadeGlass lit cells (js/world/materials.js:92) for the same variety.
- 2026-12-08: **H1c DONE** (95c68123, fbd4988f, fd14d29f; pushed).
  - 18 clips, all CC0 and procedural, in assets/humans/clips.json (137 KB, about 60 KB gzipped).
  - Feet stay on the floor at any body size. Talking: 5 mouth shapes plus a blink, driven by typed text.
  - Task 0 fixed the coat spikes, fur-looking jackets and sock bands, and added skirts, shorts and tees to Livers.
  - **Review:** clips read well. The new Liver tee, shorts and scarf look crude: holes or patches, a notch, a
    collar-like flap. Skirts don't follow the legs.
  - Next human pass (H1d, if Aaron wants it): garment quality, teeth/tongue, a run flight phase.
- 2026-12-08: **S13 launched** (window life). Notes: docs/notes/S13_window_life.md.
- 2026-12-08: **S13 DONE** (d94889a5; pushed + DEPLOYED). Commit d94889a5 only, which predates this log entry.
  - New js/world/windows.js holds the shader office rooms: dark 50%, lit 20%, blinds 17%, art 7%, TV 6%.
  - Rare events: walkers, light and blind changes, two robots at a table.
  - Shop shoppers now move, and the old static silhouettes are removed. FPS is unchanged, within ±2%.
  - Backlog: night windows look too much like day; warmer and more lit at night would fix it.
- 2026-12-08: **S13b** (48bd832a; deployed): shop shoppers now differ by storey and are thinned out. Walkers are rare
  events, about one per 28 m of storey every 3 minutes, entering from beyond the edges. ?walkrate=1 forces them, for
  testing. Fixes Aaron's report: "same people on all 4 levels, synced walkers".
- 2026-12-08: **S14 polish launched** (Aaron: "continue for any other improvements"). Items: night windows, portrait
  timer overlap, Venue shares tab, tier 6–7 identity, loft haze, Milky Way, owner's plaque. Notes:
  docs/notes/S14_polish.md.
  Queued next: **H1d**, human clothing tidy-up (tee holes, shorts notch, scarf, skirts following the legs, teeth,
  a run flight phase).
- 2026-12-08: **S14 DONE** (1d0d587c..5ce2ed0b, 8 commits; pushed + DEPLOYED). Fixed:
  - night office windows (winNight uniform);
  - portrait meter;
  - Exchange/terminal tab labels;
  - sky suite and observatory identity;
  - day haze;
  - Milky Way noise;
  - owner's plaque (Sandbox).
  FPS unchanged. Sheet: docs/notes/S14_polish.jpg. Backlog: cool-tinted rooms with blinds glow almost white at
  night; warehouse tabs are still icon-only.
- 2026-12-08: **H1d launched**: human clothing tidy-up (tee, shorts, scarf, skirt skinning, teeth/tongue, run
  flight phase, wave), plus an optional fix for the night-blinds white glow. Notes: docs/notes/humans_H1d.md.
- 2026-12-09: **H1d DONE** (3fc5b2be, 3b1c2c8b, df92d8bb, 275f91e0; pushed + deployed). Fixed:
  - clean tank top; tee no longer flickers;
  - exact-cut hems, no shorts notch;
  - wrapped scarf;
  - skirt/coat skinning pelvis→thigh→calf;
  - CC0 teeth and tongue;
  - run flight phase; wave straightened;
  - night blinds; soft hairline.
  Liver average download is now 4.31 MB, over the 4 MB budget. Cheap cuts: teeth decimation 0.08, scarf 8 sides.
  Known issues: skirt hems web between the legs on big strides; tank straps show under sheer gowns.
  Next big step is **H2** (humans into the game), which needs Aaron's go.
- 2026-12-11: **Aaron:**
  - Racing payout is my call. **Decision: keep the 0.6× contract-income/min cap.** Racing stays a fun side earner,
    never better than contracts or bots. Aaron will review in play.
  - Go-ahead for humans in the game. H2–H4 added to SANDBOX.md §9.
  - Bug: you can walk off the edge just behind the start → barrier (H2 task 0).
  - The camera see-through fade is a bit glitchy; a friend suggests dithering → improve if possible (H2 task 0).
  - One agent at a time. **Auto-resume after 5h resets is now ALLOWED**, via an hourly session cron.
- 2026-12-11: **H2 DONE** (512c84fe..c1a67103, 8 commits; pushed + DEPLOYED).
  - Aurum terrace west rail. See-through: a screen-space dithered ellipse round the player, eased.
  - Shared runtime: js/actors/human.js.
  - Body drift: js/sim/body.js. Fully linked, rested to wasting takes 25 days; 18 h/day linked holds steady.
  - Body in the rig in all 7 tiers; Linkday body card; Mirror; Body line.
  - Room fps 178→147, still 60 at the cap. First room visit downloads 4.7 MB lazily. Tests: 44/0.
  - Known issues:
    - long hair fans out when lying down;
    - stiff midi skirts;
    - arms float slightly;
    - cold first load takes about 9 s;
    - the drift-sheet tee shows brown blotches (check);
    - arms lie spread wide.
- 2026-12-11: **H3 launched** (the human side). Notes: docs/notes/H3_human_side.md.
- 2026-12-11: **H3 DONE** (1543b6fc..f4aa2dc6, 6 commits; pushed + DEPLOYED).
  - docs/HUMANS.md bible plus 8 named humans (js/data/humans.js).
  - "Get up" in your own body (human walk speed falls with drift).
  - Lullaby Rest corridor (`hall`) and The Glasshouse (`garden`) rooftop. The roof door unlocks after a note that
    appears from day 4 or after the chip thread.
  - Livers: 5 in the evening, 2 by day. They talk with visemes, and ties tick at most once a day.
  - Activities: meal, dance, beds, stretch.
  - Pell Varga, a Lock-in in pod 2209.
  - Fixed: skirt waistband poking through the tee (hide masks across garments); lying arms.
  - Tests 45/0. Garden: 60 fps capped, about 128 uncapped.
  - My review: dialogue uses the ROBOT portrait for humans (needs human portraits); the Glasshouse camera is high, so
    humans read small; Pell's skin reads tan; the meal teleports; no phone fps measured yet.
- 2026-12-11: **H4 launched**: task 0 = the review items above; then clinic/gym/bathhouse and Lock-in neighbours.
  Notes: docs/notes/H4_places.md.
- 2026-12-11: **H4 DONE** (b4fea81d, c795d64f, 0832e39f; pushed + DEPLOYED).
  - Human dialogue portraits (js/game/humanface.js).
  - Glasshouse camera closer. Lock-ins read pale. Activities walk you to the spot.
  - Phone caps: 3–4 animated humans; off-screen humans skip skinning.
  - Corridor neighbours (2211 Ottilie, 2213 Tobin, Edda, Hollis, Wren) plus drone and shuffle moments.
  - **Rest Clinic** (lift; 08–18; body scan with an honest readout; walking bars).
  - **Boiler Room** gym (Glasshouse back stairs at tie 2; treadmill; bar with Tam). Bathhouse skipped (it would
    undress the Livers).
  - "Pell stands up" 4-beat arc.
  - Tests 46/0. Every place holds 60 capped.
  - Known issues:
    - long hair fans up when lying;
    - 2211's door leaf blocks the view;
    - no clinic closing kick-out;
    - subtle scan sweep;
    - portrait cutaway shows the backdrop.
  - **H2–H4 plan COMPLETE. Hourly cron deleted.** Next steps need Aaron.

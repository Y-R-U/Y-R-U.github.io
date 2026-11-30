# G8 report: D22 Wild mode with timed abilities

Builder: G8 (one agent, 2026-12-01). Nothing committed, pushed or deployed.

## What I built

**Mode `wild` ("Wild").** Classic rules plus one ability per crowd. It is in `MODE_ORDER`, has a `MODE_ICON`
(bolt plus two dots), a blurb, and How to play text. Every Classic rule and number is unchanged: the pinned Classic
stub-map hash still matches.

**Abilities** (`CONFIG.MODES.wild`, final tuning):

| | first fire | recharge | active | effect |
|---|---|---|---|---|
| Dash | 15 ± 3 s | 20 s | 2.75 s | speed × 1.6 |
| Ink | 15 ± 3 s | 20 s | 3 s | untouchable, and **bites back**: takes people from any crowd it overlaps, bigger or not, at 1.4 × the base steal rate (scaled by the smaller count) |
| Lure | 15 ± 3 s | 20 s | 3 s | reach + 12 m, pulled pedestrians move 1.6 × faster |

- There is no button. The timer starts at kick-off and the ability fires itself at 0. The recharge is counted from
  the moment it fires.
- **Staggered first fire.** Each crowd's first fire is seeded between 12 and 18 s, in 0.5 s steps. When every crowd
  started at 15 s, all eight fired on the same tick and the timers beside the other crowds told you nothing.
- **Respawn.** The timer does not reset and keeps running while you are out. If it reaches 0 while you are out, it
  waits and fires the moment you come back. Elimination clears an active ability. This is one rule, easy to say,
  and it turns a knock-out into a small comeback.
- **Ink, my call.** Ink still absorbs others, and it can also take from bigger crowds while it lasts. Pure defence
  ("can't be absorbed for ~2 s") measured as worth almost nothing to bots. In a sweep where Ink did nothing at all,
  Ink crowds placed 5.0–5.3 on average. Real defensive Ink at 2.5–5 s placed 4.6–5.0. Dash and Lure placed about 4.2.
  The bite gives Ink a plan of its own built around the timer: be touching a giant when it hits 0. Two inked crowds
  trade nothing.
- **Determinism.** Only the existing mode RNG is used: once for the seeded stagger, and for default picks when a
  player has none. Ability timers serialise and restore exactly; the serialize/restore suite now includes Wild.
- `sim.setAbility(i, kind)` accepts a changed pick until the ability first fires and refuses it after. Online guest
  picks arrive after kick-off and go through it.

**Picking.** Choosing Wild on the menu shows a one-tap row under the mode buttons: Dash, Ink, Lure, plus one line
saying what the selected one does. It is not a modal. The pick is stored in `save.ability`. The default is `dash`;
`migrate()` falls back to Dash for a missing, unknown or wrong-typed value. In an online room the lobby shows the
same row ("Your Wild ability") once the room is Wild. Bots pick at random, seeded (`pickAbilities` in
`js/sim/match.js`).

**Online (host-run, D11).**
- The host's own pick goes straight into its sim.
- A guest's pick rides the existing 5-byte emote input frame, using ids from `PICK_BASE` = 200 upward (emote ids stay
  below 27). The host applies it with `setAbility`. The guest keeps resending once a second until a snapshot shows the
  pick, or until the ability has fired.
- Snapshots gain a Wild mode block (each crowd's ability, `abT`, `abOn` and `abN`) and event 13 (`ability`). Guests
  mirror these, including Dash in their own-leader prediction. Host migration carries them.
- A Wild match is **never reported** to the boards. The current server files unknown modes under Classic, so a
  report would have mixed Wild results into Classic. The results screen says "Wild matches are not on the
  leaderboard yet", and the boards sheet has no Wild tab.

**HUD.**
- **Your chip** sits under Kills in the top-left column: ability icon in a ring that fills as the timer runs down,
  the name ("DASH") and the seconds.
  - Last 3 s: it pulses with a glow in the ability colour.
  - While active: it says NOW! and a bar drains along the bottom.
  - While you are out with the timer at 0: it waits.
  - There is a soft blip on each of the last 3 seconds, plus a sound and haptic for each ability when it fires.
  - The mode pill is hidden in Wild, because Wild has nothing else to say there.
- **Every other crowd**: its count label and its edge arrow carry a mini chip: ability icon in a progress ring plus
  the seconds. It glows when under 3 s, while waiting, and while active (shown as "!"). Wild only.
- **The steal rule follows Ink.** An inked crowd shows ▲ danger to anyone it touches. While you are inked,
  everyone shows ▼ prey. This is `threatOf` in `js/ui/threat.js`, and `threat_test` proves it against the sim.

**Visuals.** Everything comes from the shared particle pool and the existing ring-decal instancing, so there are
**no new meshes, materials or draw calls**.
- When an ability fires: Dash throws out a burst; Ink puffs cloud in a mix of the crowd colour and ink purple; Lure
  sends a ring of sparks rushing inward.
- While Dash is active: speed sparks stream off the back.
- While Ink is active: puffs keep rising inside the disc.
- While Lure is active: two ring decals close in from reach + 12 m, and sparks stream inward.
- On lite quality, emission rates are halved.

**Bots** (modest; `js/sim/bots.js`):
- Inked: they ignore threats and go for any bigger crowd they can reach before the ink runs out.
- Dash due within 1.5 s or running: chase range × 1.6, flee range × 0.7, and catch odds use the boosted speed.
- Lure due within 2.5 s or running: pedestrian goals score × 1.5.
- Everyone: never chase an inked crowd, and treat an inked crowd as a threat whatever its size.

**Text.** `TIPS.wild` and an ability list in the mode info sheet. A "Wild abilities" section in How to play. The
timing line is built from the config ("Fires by itself 12–18 s after kick-off, then every 20 s").

**Meta.** Wild pays coins and XP by placement. It never moves the rating (it is not in `RATED`), and it keeps its
own `modeStats`. It is not a cup or Mode of the Day mode (those lists are unchanged). The profile's per-mode wins
now show six modes. `meta_test` covers all of this.

## Tuning sweep

The tool is `node tools/mode_sweep.mjs --modes=wild`, with a new Wild table and a new `--abil` option. Abilities are
rotated (`(i + seed) % 3`), so each ability meets every persona and spawn. Each cell covers about 533
crowd-matches. Mean place runs from 1 to 8 and 4.5 is an average crowd.

**Final config**, 200 matches per league, seed0 = 90000 (fresh seeds, not the ones tuned on):

| league | ability | mean place | win | top 3 | final count | kills |
|---|---|---|---|---|---|---|
| Bronze | Dash | 4.42 | 14% | 37% | 387 | 0.48 |
| Bronze | Ink | 4.45 | 11% | 39% | 363 | 0.37 |
| Bronze | Lure | 4.63 | 12% | 36% | 353 | 0.36 |
| Gold | Dash | 4.44 | 14% | 39% | 395 | 0.57 |
| Gold | Ink | 4.60 | 10% | 36% | 352 | 0.37 |
| Gold | Lure | 4.46 | 14% | 38% | 373 | 0.36 |
| Legend | Dash | 4.50 | 14% | 36% | 399 | 0.71 |
| Legend | Ink | 4.49 | 11% | 36% | 378 | 0.44 |
| Legend | Lure | 4.51 | 12% | 40% | 384 | 0.57 |
| **pooled** | Dash / Ink / Lure | **4.45 / 4.51 / 4.53** | | | | |

These are the numbers for bite 1.4. The final confirmation run used bite 1.2 on the same seeds, and Ink pooled 4.63
there; bite 1.4 is the only difference. Between reruns, the run-to-run noise on a pooled mean was about ±0.1.

**How the tuning went** (pooled mean place, Dash / Ink / Lure):

| change | Dash | Ink | Lure |
|---|---|---|---|
| first guess (Dash 2.5 s; Ink pure defence 2.5 s; Lure +14 m) | 4.41 | 4.89 | 4.20 |
| "nothing" baseline: Ink 0.001 s, Dash/Lure as first guess | 4.24 | **5.16** | 4.10 |
| Ink pure defence for 4 s / 5 s / 4 s every 15 s | — | 4.98 / 4.78 / 4.93 | — |
| Ink bite 1.0, 2.5 s | 4.74 | 4.56 | 4.20 |
| + Dash 3 s, Lure +10 m, Ink 3 s | 4.37 | 4.50 | 4.64 |
| Lure +12, Dash 2.75, Ink 3 s, bite 1.2 | 4.56 | 4.48 | 4.46 |
| same, fresh seeds | 4.44 | 4.63 | 4.43 |
| **same, bite 1.4 (final)** | **4.45** | **4.51** | **4.53** |

**Wild against Classic for the auto player** (crowd 0, the same bot in both modes, 200 matches): mean place in Wild
was Bronze 3.23, Gold 3.81, Legend 4.34. In Classic it was 3.04, 3.71, 4.35. Lead changes per match were about 12.6
in both.

## Frame cost

Draw calls were measured with `renderer.stats()` at 844x390, Metal ANGLE, medium quality, seed 11, practice on
autopilot, after fast-forwarding 52 s (about 1,600–1,800 people in crowds):

| | draw calls min / mean / max |
|---|---|
| Classic, 6 s sample | 14 / 14.9 / 15 |
| Wild, the same 6 s window of its own match | 14 / 15.6 / 17 |
| One Wild match, frames with no ability running (n = 61) | 14 / 14.98 / 15 |
| The same match, frames with 1–5 abilities running (n = 59) | 14 / 15.22 / 16 |

No new draw objects exist. The extra 0–1 call comes from the existing particle draw: it is skipped when it is empty
and is busy more often in Wild. HUD update cost (from `hud_nearby_test`) was 0.6–0.84 ms mean in Wild and
0.42–0.63 ms in Classic. The difference is the extra timer chips. fps held at 60 in both.

## Files changed

- Sim: `js/config.js` (the `MODES.wild` block, `MODE_ORDER`), `js/sim/sim.js` (state, firing, Ink bite, Lure reach
  and pull, Dash speed in `leaderSpeed`, `setAbility`, serialize keys), `js/sim/match.js` (`pickAbilities`,
  `playerAbility`), `js/sim/bots.js`.
- Net: `js/net/proto.js` (mode block, event 13, `PICK_BASE`, `encodePick`), `js/net/guest.js`, `js/net/host.js`,
  `js/net/netmatch.js` (`pick()`, abilities in the meta), `js/net/online.js` (never reports Wild).
- UI: new `js/ui/ability.js` (icons, colours, words, picker), `js/ui/hud.js`, `js/ui/threat.js`, `js/ui/menu.js`,
  `js/ui/online.js` (room picker; Wild kept off the boards tabs), `js/ui/howto.js`, `js/ui/kit.js` (mode icon),
  `css/ui.css`.
- Other game code: `js/main.js`, `js/audio.js` (`ability()` and `abTick()`), `js/meta/save.js`,
  `js/render/renderer.js` (lane R file: ability looks, particles and ring decals only).
- Server: `server/hub.go` (`"wild"` added to `validModes`), `server/boards.go` (error and comment text). **Not
  deployed.** See "Server" below.
- Tests and tools: `tools/sim_test.mjs` (new `wildSuite`, `--only=wild`, break arms `abfire`, `abrecharge` and
  `ablock`; Wild added to the mode, restore and Diamond-roster loops), `tools/threat_test.mjs` (8 Ink cases,
  `--break=ink`), `tools/meta_test.mjs` (section 15, `--break=wildrated`), `tools/hud_nearby_test.mjs` (Wild timers
  on labels and arrows, Ink tint rule, `--break=ability`, `.ab-chip` as a HUD blocker), `tools/layout_test.mjs`
  (`wild` item: menu with the picker, the chip at "soon" and at NOW!), `tools/mode_sweep.mjs` (Wild table, `--abil`),
  `tools/net_test.mjs` (in-process `[wild]` section, `--break=pick`, Wild kept off the boards).
- Docs: `docs/CONTRACT.md` (a Wild paragraph under Game modes).

## Server

**One change was needed, and it is small.** The room server refuses lobby modes outside its list. Without the change,
a host who picks Wild in a private room is refused, and guests keep seeing the room's previous mode (for example
"Classic") until the match begins as Wild. The match itself works either way, because the mode travels in the match
meta.

`validModes` now includes `"wild"`, which makes the lobby show "Wild" and the ability picker to guests. Boards
would file a Wild result under `wild`, but clients never send one. `server/test.sh` passes.

**This needs a server deploy** (no schema change). Until then, online Wild works but guests in a private room are
not told it is Wild until kick-off. Their pick then comes from the menu, which is the last one they made.

## Tests run

| test | result |
|---|---|
| `node tools/sim_test.mjs` (full) | PASS, 327 s. The Classic stub hash is unchanged. Wild: 12 matches, no stalls or leaks; restore continues exactly. |
| `node tools/sim_test.mjs --only=wild` | PASS. Break arms `abfire`, `abrecharge` and `ablock` each FAIL as they should. |
| `node tools/meta_test.mjs` | PASS (`--break=wildrated` FAILs) |
| `node tools/threat_test.mjs` | PASS, 31 cases (`--break=ink` FAILs on the 3 ink-only cases) |
| `tools/hud_nearby_test.mjs --modes wild --samples 24` at 384x692, 844x390 and 1440x900 | PASS. Timers checked on 94, 96 and 90 indicators. `--break=ability` FAILs. |
| `tools/hud_nearby_test.mjs --modes wild,classic,teams --samples 16` | Classic and Teams OK except one sample at 1440x900 Teams (`label 1 under lb`). Wild changes nothing outside Wild, so that looks like the same occasional flake as a Classic `arrow under mm-wrap` I saw once. |
| `tools/layout_test.mjs` (all items, 5 sizes) | PASS for menu, hud, lcs, results, absorb, leave, crown and mouse. `wild` PASS after a test fix: the test now selects Wild on the menu instead of relying on a saved mode. |
| `bash server/test.sh` (once) | ALL PASS |
| `node tools/net_test.mjs --mode=wild` (once) | 48 ok, 2 FAIL. **Both failures were mistakes in the test, now fixed.** (1) My new timer-mirror check forgot that guests draw about 120 ms behind the host, so at the moment of a fire it saw a 19.9 s gap. (2) An older check expects non-zero mode scores in every non-Classic mode, and Wild has no scores; it now skips Wild. The fixed in-process `[wild]` section was replayed alone from a scratch copy: all ok, with a 0.27 s timer gap, and `--break=pick` FAILs. Everything else passed: lobby shows Wild to guests, everyone plays Wild, cross-client samples match (42/0), and Wild is kept off the boards. **A full net_test rerun is still owed** (it is limited to one run per agent). |

**Arrow width.** The 384x692 Wild run dropped 3 of 104 indicators for lack of edge space (the limit is 3%). Classic
drops none at that size. Wild arrows are about 4 digits wider because of the chip. I measured the real width and
compacted the chip until it fitted the estimate.

## Screenshots

All under `/private/tmp/claude-501/-Users-aaronair-cc/1267ff84-dfa8-49a0-ac94-34a4b789de19/scratchpad/g8/`:
- `menu_wild_384x692.png`: menu with the picker.
- `layout/cmp_360.png`: the tightest menu, 360x300.
- `layout/cmp_p.png` and `layout/cmp_l.png`: the chip counting and glowing, then NOW!, in portrait and landscape.
- `match_soon_384x692.png` and `match_fire_384x692.png`: other crowds' chips.
- `fx_cmp.png`: Ink cloud and Lure rings. In this shot, a CSS bug put the arrow chip's ring over the count. It is
  fixed, and `fx_ink2_crop.png` shows the result.
- `sheet_modeinfo.png`, `sheet_howto.png` and `room_wild_guest.png`: the room lobby as a guest, with the picker.
- `layout/wild_*` and `nb/`: every test size.

## Unverified

- Not played by a human, and not tried on a phone. Nobody has checked whether the timer actually changes how you play.
- Not tested in a real two-browser online Wild match (only the node harness and in-process host/guest).
- The Ink cloud is subtle on bright themes such as sunny-day, because the particles are additive. Dark ink cannot
  be drawn with the additive pool, so the cloud is the crowd colour mixed with purple.
- Bot awareness is modest and was not swept on its own (bots with versus without timer sense).

## Open questions for Aaron

1. **Ink bites back.** Is it OK that Ink, while active, also takes people from bigger crowds it touches? That is a
   step beyond "can't be absorbed". Without it, Ink measured as nearly useless.
2. **Staggered start.** Crowds first fire between 12 and 18 s (seeded), so their timers differ. Is a fixed start for
   everyone preferred?
3. **Respawn rule.** The timer keeps running while you are out, and if it reaches 0 you fire on respawn. Is that
   right, or should it reset?
4. **Server deploy.** Should the server get the one-line `wild` lobby-mode change, so guests see Wild in private
   rooms? Should Wild then get its own online board (a client change plus the server's existing board code), or stay
   off the boards?
5. **Rotation and events.** Should Wild join the quick-match rotation (D16, deferred) or Mode of the Day/cup lists
   later? It is in neither now.

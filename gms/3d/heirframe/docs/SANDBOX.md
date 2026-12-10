# HEIRFRAME — Sandbox Mode (design + build plan)

Status: v1, 2026-12-07. Agreed with Aaron in chat; the manager owns this file.
Portrait support already shipped (80e5d393). Every new screen must work in **both** orientations (css/portrait.css pattern).

## 1. What it is
A second mode on the title screen: **Story** (the existing game, untouched) and **Sandbox** (free play in the same city).
Same codebase and engine with a `mode: 'sandbox'` flag, not a copied folder. Story progress, saves and balance must not change.

## 2. Premise: "Linkday"
- On finishing school it is tradition to leave home with a small purse from your parents, a base frame
  (the HireFrame R-1 look, but *owned*, not rented) and **7 prepaid nights** in a capsule room at the Lullaby Rest.
- At the start you choose a **name and pronouns** (he/she/they). A human body creator comes later (§8).
- Humans almost never go outside; they live through their frames. The sandbox's hidden optional thread is that human side.
- **Optional mystery (later phase):** a research firm offers a weekly stipend for wearing a "telemetry chip". Taking it is
  just money. Curiosity leads into a side thread about who is watching. Ignoring it costs nothing.
- **No Story spoilers:** Hullside, Meridian, the Helm and Landfall show as *Restricted by Concord* in Sandbox until the
  player has finished Story mode (then they unlock as a reward). No Vael/heir-key/ark material appears in Sandbox.

## 3. Core loop
Contracts stay the early way to earn (no story cards, no story gating, no HIRA tutorial chain beyond basics).
Progression: contracts by hand → buy a cheap **worker bot** that runs low-tier contracts while you're away →
a fleet + better tiers → (reputation-gated) your own **contract kiosk** where riders take your posted jobs for a cut →
property and businesses (let rooms, buy a share of a venue, invest).

## 4. Your room is where your body lives
Your human body lies in its rig in your room; your frame docks on a cradle beside it. Room tiers:
1. **Capsule room**, Lullaby Rest (the existing home.js Pod scene) — start.
2. **Stacks studio** — neon pipe canyon, rain on the window.
3. **Brightline apartment** — glass canyon, the monorail passing the window.
4. **Terraces cliff loft** — waterfall by the balcony.
5. **Aurum penthouse** — gold plaza and statue below, sunset.
6. **Portside sky suite** — shuttles launching past the window.
7. **Starwell observatory** — after Story is finished.
Rent is paid per night; prepaid nights run out on day 8. Inside each room the player upgrades bed/rig, lighting,
cradle, shelves, plants, art. **The room must look great even at tier 1**, and the window view is the star of each tier.

## 5. ⌂ Unlink button (go home)
A HUD button showing travel time, e.g. **⌂ 27m** (game minutes, from distance + district hops). Tapping it drops the Link:
you wake in your room instantly while your frame walks itself home, and the game clock advances by that time.
The first time, a small card (not a blocking modal; Aaron dislikes modals) explains it with **Go home (27m)** and
**Don't ask again**. Game time matters: shops open/close, rent is due, contracts refresh per shift.

## 6. World structure
Streets stay walkable districts (existing 180 m scenes, transit relays between them). Buildings are **door-slide + fade**
into small interior scenes (cheap to build, look their best, safe for phone fps). No seamless city.

## 7. Places (backlog, pick per phase)
The Socket (charging lounge with a view; menu = taste-feeds sent down the Link) · frame salon (paint, decals, face plate) ·
parts bazaar + Nexus showroom · arena · frame racing (Portside cargo lanes) · Bot Brokerage · Exchange (investing) ·
letting agency (preview each home's window view) · Archive / Museum of the Journey · Temple of Harmony ·
hidden human places (bathhouse, gym, clinic, rooftop garden).

## 8. Human bodies (needs Aaron)
Best route: Blender + MakeHuman's MPFB plugin → one base body with morph targets (height, build, nose, eyes, brows…),
material-driven skin/hair colour, swappable hair and outfits → a character-creator test page in tools/ first.
**Setup done 2026-12-08:** Blender 5.3.0 (`brew install --cask blender`, CLI `blender`), MPFB extension (build 20261010)
from extensions.blender.org, and the CC0 MakeHuman system asset pack loaded (23 skins, 10 hair, 20 clothes, 3 eyes).
Licence checked: MPFB code is GPLv3 (we never ship it); core assets and generated models are CC0, so exported bodies
can ship in the game. User-contributed assets may be CC-BY (attribution) — use CC0 only, or credit them.
Headless smoke test: `bpy.ops.mpfb.create_human()` → 19,158-vertex base body. Nudity: Aaron (2026-12-08) — the bare MPFB base body (no genitals, smooth) is PG/G and fine to show as-is; default
clothing still preferred for the default look;
any anatomical option is a local-only build whose files are never committed (the repo is public). Do not start this
phase without Aaron's go-ahead.

## 9. Build phases (one agent at a time; each sized for one 5-hour window)
| # | Phase | Done when |
|---|---|---|
| S1 | **Mode select + Sandbox foundation**: title Story/Sandbox choice (stacked in portrait), separate save slot `heirframe.save.sandbox` (cloud sync stays Story-only for now), sandbox flag that turns off story cards/barks/intro/gating, Linkday start card (name + pronouns + purse + owned base frame), restricted story districts. | Sandbox new game → free play in Aurum with contracts; Story save untouched; `node tools/sim/test.mjs` green; both orientations screenshot-checked |
| S2 | **Game clock + ⌂ Unlink + capsule room as home**: clock in HUD, rent/nights, ⌂ Nm button + first-time card, fade-to-room, wake in Lullaby Rest capsule (home.js), go back out via relay. | Unlink from any district lands in the room with time advanced; rent ticks; card shows once |
| S3 | **Room upgrades + tiers 1–3**: in-room upgrade catalogue (buy/place, persistent), capsule polish pass so tier 1 looks great, Stacks studio + Brightline apartment with real window views, letting kiosk to move. | Buy 3+ upgrades, move to tier 2 and 3, views look great in both orientations |
| S4 | **Worker bots**: Bot Brokerage kiosk, buy/upgrade bots, they earn from low-tier contracts over game time (and while away, capped), can break; earnings summary on waking. | Bot income visible and balanced (node harness), no runaway economy |
| S5 | **First interior venue: The Socket** (door-slide fade interior with a city view, social/charging, taste-feed buffs). | Walk in/out, buff works, looks great |
| S6 | **Polish pass**: bots visible (on the home dock + a few walking in Aurum), neutral fixer instead of Mara in Sandbox dialogues, owned Base Frame without the HIRE decal, Brightline day-view contrast, decide Legacy "Pass the Frame" in Sandbox. | All backlog items in MANAGER_STATE log closed |
| S7 | **Room tiers 4–5**: Terraces cliff loft (waterfall) + Aurum penthouse (gold plaza, sunset), letting agency kiosk with view previews. | Both look great both orientations; prices fit the bot-era economy |
| S8 | **Contract kiosk (commission)**: reputation-gated; post jobs, riders take them for a cut; kiosk upgrades. | Harness shows it as the next rung after bots, no runaway |
| S9 | **More venues**: frame salon (paint, decals, face plate) + parts bazaar / Nexus showroom. | Walk in/out, cosmetics persist |
| S10 | **Property + investing**: let out your old rooms, buy a share of a venue, the Exchange. | Late-game money sink/earner balanced in harness |
| S11 | **Telemetry-chip thread**: weekly stipend + the optional "who is watching" side story. | Ignorable; pays; thread completes |
| S12 | **Tier 6–7 + arena / frame racing** (Portside sky suite, Starwell observatory after Story). | — |
| H | **Human bodies + character creator** (§8). DONE as H1–H1d (tools/humans/, tools/character_creator.html, assets/humans/). | — |
| H2 | **Your body in the game** (Aaron 2026-12-11).
- **Task 0:** a barrier at the start-area edge the player can walk off; smoother camera see-through (stable dither/fade).
- **Module:** a `js/actors/human.js` loader shared with the creator.
- **Creator:** a Linkday body creator after name and pronouns. Existing saves get a default and can edit it at a room "Mirror".
- **Room:** your body lies in its rig in every room tier (lazy-loaded, breathing).
- **Body drift:** a gentle, reversible body-condition stat. Long Link time drifts you toward the Lock-in look. | Body visible in every room tier, both orientations; Story untouched; fps OK |
| H3 | **The human side** (Aaron's backstory brief).
- **Backstories:** docs/HUMANS.md (Lock-ins vs Livers, a few named humans).
- **Hidden meet-up:** the first hidden Liver meet-up place (rooftop garden or bathhouse) with animated, talking NPC humans, found through hints and the telemetry thread.
- **Undoing drift:** human activities that reverse body drift. | Found, visited and talked to; ignorable |
| H4 | **More human places + Lock-in neighbours**: clinic, gym, bathhouse; glimpses of neighbours in their pods. | — |

## 10. Rules for every phase agent
- Read this file, then `docs/MANAGER_STATE.md` (Sandbox section), `docs/DECISIONS.md`, and the code you touch.
- **Story mode must behave exactly as before.** Gate everything on the mode flag.
- Mobile-first, both orientations; portrait CSS goes in `css/portrait.css` media blocks. Non-blocking UI, never `alert()`.
- Far fewer comments; only where genuinely confusing.
- Run **targeted** tests only (`node tools/sim/test.mjs` and your own); headless CDP screenshots at 412×915 and 915×412.
  Local server: `http://localhost:8841/gms/3d/heirframe/` (python http.server on the site root).
- Checkpoint `docs/notes/sandbox_S<n>.md` (DONE / IN PROGRESS / NEXT) about every 20 minutes.
- **Commit only your heirframe paths** (`git add <paths>`, never `-A`); other sessions share this repo. Do not push,
  rebase, stash or deploy: the manager pushes after review.

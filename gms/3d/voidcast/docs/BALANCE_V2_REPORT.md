# VOIDCAST balance v2: sponsors, SUBS tree, Open Contract endgame (2026-12-05)

Responding to Aaron's three notes: sponsor offers interrupt too much, the
permanent tree maxes out in act II, and Open Contract has no way to win.

## 1. Sponsor offers no longer interrupt

- Each viewer milestone (`BOON_STEPS`) rolls **one** boon.
  - **Common (rarity 0) stat boons are signed automatically** with a toast, for
    example `Sponsor: NovaCola · 🧲 +18% pull`. Several signed close together
    share one toast (at most one every 1.5 s, e.g. `Sponsors: … · … · +2 more`).
    There is no pause.
  - **Big deals (rarity 1 uncommon and rarity 2 rare)** go on a stack shown as
    the **💼 SPONSORS n** button in the bottom-right of the HUD. Desktop shows
    an `E` keycap, and the start-of-run hint now reads "… · E sponsor deals".
    Tap or press E to open it. Only then does the run pause. The existing pick
    panel shows one pick-of-3 (or 4 with Trending Tab 3) per stacked deal,
    drawn from big deals only. The title reads "Pick one · 2 deals waiting".
    The run resumes after the last pick.
- The stack holds 3, or up to 5 with the new Sponsor Lounge upgrade. Past the
  cap, the oldest deal auto-signs as a big boon with a toast. Unopened deals die
  with the run.
- `?auto` opens the stack immediately, so soaks still equip a full boon set.
- Placement: the button sits bottom-right, **one row above the centred tier
  bar** so it cannot collide with it on a 390 px phone. The alien chat lifts
  above it while it is showing (`#hud:has(.hud-offers.show) .hud-chat`). It is
  nowhere near the top-right account avatar, so it needs no
  `--br8t-account-space` offset. It is 44 px tall, in the right-thumb zone, and
  has `.no-drag`, so a touch on it never starts the steering stick.
- Toasts now wrap (`max-width:min(92vw,560px)`) instead of running off a phone.

Screenshots (forced 2-deal stack):

| size | HUD | pick panel |
|---|---|---|
| portrait 390×844 | `docs/shots/sponsors_hud_390x844.png` | `docs/shots/sponsors_pick_390x844.png` |
| landscape 844×390 | `docs/shots/sponsors_hud_844x390.png` | `docs/shots/sponsors_pick_844x390.png` |
| desktop 1440×900 | `docs/shots/sponsors_hud_1440x900.png` | `docs/shots/sponsors_pick_1440x900.png` |

Each run of that script checked the flow: tap (phones) or `E` (desktop) opens the panel paused with
2 waiting. The 1st pick shows the 2nd. The 2nd pick resumes the run and hides the button.

## 2. The SUBS tree now lasts the campaign

### Why it broke (measured)

v1 paid `peakViewers / 300000` (+ clear bonus). Peak viewers climb from ~1e7 on
contract 1 to 1e9–1e10 from act II on, so a single act II contract paid
9–24k SUBS against a 44,147-SUBS tree.

**Before**: autopilot campaign on the original code, buying the cheapest affordable upgrade after each contract:

| end of | SUBS/run (avg) | cumulative earned | tree bought (cost) |
|---|---|---|---|
| act I | 4,836 | 48,360 | **100%** (it was 37% after contract 9 and 100% after contract 10) |
| act II | 15,401 | 202,370 | 100% (158k banked, nothing to spend it on) |
| act III | 24,882 | 451,186 | 100% |
| act IV | 15,402 | 605,203 | 100% |
| act V | 22,600 | 831,207 | 100% |

### What changed

- **Earnings** (`Run._finish`, `ECON`):
  `SUBS = fee + 22·(peak/1e6)^0.3 + clear%·200 + 40·rivals swallowed`,
  then × Sponsor Cut, × 0.45 on a loss, as before. In story, the fee is each contract's
  own `subs` field, which already existed in `story.js` but was never used
  (60 + 45·act + 8·slot, +320 on bosses). In Open Contract and events the fee is 70 + 45·act.
  The viewer term is compressed on purpose: a 1e8 and a 1e9 peak differ by only
  ×2. So skill still pays, but the act fee carries progression.
- **Tree** (`upgrades.js`): it now has 15 lines and 87 pips (was 10 lines, 43 pips),
  and costs 75,790 SUBS in all (was 44,147).
  - Each line has a `vals[]` table. **Levels 1–5 keep their exact v1 effects**,
    and the later levels add less per step.
  - Cost = `base·(l+1)²`, a curve rather than v1's flat ×2.05 doubling. The first
    pip of each line costs 30–160 and the last costs 1.1k–4.3k.
  - More levels: Rig 8 (+190 mass), Retention 8 (−57%), Tidal 8 (+55%), Sponsor
    Cut 8 (+95%), Thruster 8 (+34%), Airtime 8 (+55 s), Warm Open 6 (+1.6),
    Casing 5 (−80%), Trending 4 (×2.6), Backup Feed 3.
  - New lines that unlock by act (they show greyed out with "Unlocks when you
    reach Act N"):

    | act | line | max |
    |---|---|---|
    | II | 🛋 **Sponsor Lounge**: big-deal stack +1 per level (2 levels) | stack of 5 |
    | II | 🎬 **Showrunner**: combo window | +30% |
    | III | 🧊 **Mass Compression**: mass | +15% |
    | IV | 📶 **Signal Boost**: hype gain | +25% |
    | V | 🕳 **Event Horizon**: radius | +6% |

    A line counts as unlocked once `story.unlocked` reaches that act, once the
    story is done, or once you already own a level of it.
- **Existing saves** (`save.js`, v1 → v2): every line's max only went up, and
  levels 1–5 mean the same thing. So owned levels carry over untouched, and no
  SUBS or levels are taken away. The new levels and lines simply appear. I tested
  this with a synthetic v1 save holding every v1 line maxed plus 31k SUBS: it
  loads as v2 with the same levels, the same `permMods` (start mass 130, decay
  ×0.55, etc.) and the same bank. Screenshots:
  `docs/shots/upgrades_v1save_390x844.png` and `docs/shots/upgrades_v1save_390x844_end.png`.

**After**: same autopilot campaign and same greedy buying, new code:

| end of | SUBS/run (avg) | cumulative earned | pips bought | cost bought |
|---|---|---|---|---|
| act I | 443 | 4,428 | **32%** | 6% |
| act II | 804 | 12,469 | 49% | 16% |
| act III | 999 | 22,459 | **63%** | 29% |
| act IV | 1,189 | 34,345 | 76% | 44% |
| act V | 1,334 | 47,687 | **85%** | 61% |

The last ~29.6k SUBS come from post-game play. An Open Contract with a near-full
tree pays ~1,250, so that is roughly 24 runs. Event rewards (800–1,500 plus
milestones) shorten it. There is something to buy at every point through act V.

### Power ceiling

| contracts 31–50, autopilot | avg sim-seconds to win, act IV / V |
|---|---|
| no tree | 36 s / 51 s (1 loss) |
| v1 tree maxed (original code) | 11 s / 17 s |
| **v2 tree maxed** | **10 s / 12 s** |

So the maxed v2 tree is about as strong as the maxed v1 tree, which already
roughly halved clear times. Against the growth curve `r = R0·(1+m/M0)^0.26`, the
new lines are worth ×1.06 radius (Horizon) × 1.15^0.26 ≈ ×1.037 (Compression),
about **×1.10 effective radius**. `TIER_R` steps are ×1.3–1.55 apart, so that is
a quarter to a third of a tier. Rig 8 starts you at r 2.46 rather than 2.25, just
over the tier-3 line of 2.40.

## 3. Open Contract endgame

- **Swallowing rivals** (all modes): you swallow a rival when your radius is
  ≥ 1.25× theirs and its centre is inside your rim (`RIVAL.SWALLOW_RATIO`).
  - What happens: the rival is pulled into you and shrinks over 0.7 s, with two
    rings, two bursts, a screen shake, a "SWALLOWED name" pop, a "RIVAL
    SWALLOWED" banner, a toast with the score bonus, new chat lines, and its row
    struck through on the board.
  - Rewards: its mass, +1.1 hype, +5 combo, a score bonus of 12% of your current
    viewer score (+25k), and +40 SUBS.
  - The rival does not respawn. Its clearance stays its own, so story quotas and
    `rival` objectives are computed exactly as before.
  - The autopilot now chases any rival it can swallow.
- **Rivals hunting you**: this already existed as a bite when a rival is 1.22×
  bigger: −22% mass, −0.7 hype, 1.2 s stun, with a 3.5 s cooldown, and it was
  never a game over. **I kept it as a soft penalty and added a knock-back**: you
  are thrown 9 m plus 0.8× the rival's radius directly away, so a rival can no
  longer chain-bite you while you are stunned in contact. Backup Feed still
  shrugs off the mass loss, but you are still knocked back.
  - In Open Contract, rivals never out-grow the player (max rival radius 2–5 vs
    yours 30+), so bites were 0 in every soak, before and after.
- **Winning early** (Open Contract only, `ENDGAME`): the run ends as a WIN when
  any of these is true:
  - your own clearance is ≥ 85%;
  - your mass-only radius is ≥ 30 (hype does not count);
  - every rival is swallowed **and** you hold ≥ 55% of the sector.

  The 55% gate matters because rivals are tiny early on. Without it, eating both
  rivals at second 15 ended the run with a low score.

  An early win adds `viewer score × 1.0 × fraction of clock left`. The results
  screen gets an "Every rival swallowed" or "Planet eaten" card and kicker. A
  run that times out still ends exactly as before.
- **Why the early end was needed**: on the original code, a probe run had eaten
  96% of the sector by ~44 s, and the remaining ~106 s were dead air.
- **Story and events**: rivals can be swallowed (it fits, and the Rival Swarm
  event literally says "Eat them or be eaten"). There is no early end, so contract
  and event win conditions are untouched. In a probe of the current event (Rival
  Swarm), all 6 rivals were swallowed and the run went its full clock.

**Open Contract soaks** (`?auto&lite&nocs`, acts I/III/V, sim time):

| | runs | win rate | rivals swallowed/run | avg score | avg SUBS | avg length |
|---|---|---|---|---|---|---|
| before, no tree | 12 | 0% (all time out) | 0 | 93.0M | 7,082 | 150 s |
| before, maxed tree | 12 | 0% | 0 | 100.4M | 12,603 | 150 s |
| **after, no tree** | 18 | **100%** (16 every-rival, 2 size) | **3.33 of 3.33** | **103.9M** | 642 | 36 s |
| **after, maxed tree** | 18 | **100%** (15 every-rival, 3 size) | 3.33 of 3.33 | **124.5M** | 1,254 | 9 s |

Scores stay comparable, so old ladder bests are still beatable.

## Verification

- `node tools/controls_test.mjs` gives **41/41**, three runs in a row. `--break` still fails
  with 17/41 passed.
  - I had to make one change to the test: it now also stubs `run._rivalContact`.
    Its own comment already said "keep the run quiet: no rivals biting". A
    rival bite used to only *slow* the hole, so the direction still read
    correctly. Now it knocks the hole sideways, and the test failed 2 runs in 4,
    each time on a measured bite (`bitten:1, kb>0`). The original code passed
    3/3 on the same harness.
- Soaks ran on the turbo harness: extra fixed 0.05 s `run.update` steps, read by
  `elapsed` / `__state.run.time`, never wall-clock. The harness is in the session
  scratchpad (`campaign.mjs`, `oneoff.mjs`). The baseline ran against an
  untouched copy of the original code served separately.

## Files changed

- `js/config.js`: `ECON` (new SUBS formula terms, `EARLY_WIN_SCORE`), `RIVAL`
  (swallow / knock-back / bite-hype), the new `ENDGAME` block.
- `js/upgrades.js`: the PERM tree rewrite (`vals`, `act`, `permCost`,
  `permAvailable`, `permMax`, new `permMods` fields), plus boon `short` labels,
  `SPONSORS`, `isBigOffer`, and `drawBoons(…, minRarity)`.
- `js/game.js`: the sponsor stack (`offers`, `openOffers`, `_autoBoon`,
  `_flushSigned`), rival swallow, knock-back, the dying animation,
  `_endgameWin`, score and SUBS changes, and the autopilot rival chase.
- `js/main.js`: the offers button and `E` key, run-event wiring, the results
  kicker, and `__state.run.{offers,rivalsSwallowed,bitten,rivalsAlive}`.
- `js/hud.js`: `offers()` badge, `rivaleaten` chat, swallowed rows on the board,
  and the Open Contract objective text.
- `js/ui.js`: pick-panel title with the count, locked act-gated upgrades, and
  the endgame results card.
- `js/save.js`: v2 marker; levels carry over.
- `index.html`: the `#hud-offers` button, hint text, How-to-Play copy.
- `style.css`: `.hud-offers`, chat lift, swallowed board rows, `.up.locked`, toast wrap.
- `tools/controls_test.mjs`: stubs rival contact (see Verification).
- `CLAUDE.md`: Roguelite-layers section rewritten with all of the above.
- `docs/BALANCE_V2_REPORT.md` (this file) and the `docs/shots/sponsors_*` and
  `upgrades_v1save_*` screenshots.

## Uncertain, and questions for Aaron

1. **Your own save probably still has a huge SUBS bank.** v1 paid ~158k by the
   end of act II, and the whole v2 tree costs 75.8k. Because nothing may be
   taken away, a save like yours can buy the entire new tree on its first visit
   to the upgrades screen.
   - The rebalance only shows on fresh saves, or once that bank is spent.
   - Want a one-time conversion for banks above some figure (e.g. bank → 25%)?
     I did not do it because the brief said never take SUBS away.
2. **The autopilot is a strong player.** It clears story contracts in 10–50 s of
   their 110–215 s clocks, so I can't fully tune difficulty on it.
   - The SUBS curve is mostly robust to skill, because the viewer term is
     compressed and the fee is fixed.
   - A slower human will earn a little less per contract (maybe 10–25%), so
     might sit nearer 30% / 55% / 80% of the tree at the end of acts I / III / V.
     That is still inside the brief.
3. **Open Contract with a maxed tree ends in ~9 s of sim time.** The run is
   genuinely over by then: rivals eaten and the hole over 30 m. Is that too
   short? Possible fixes:
   - raise the thresholds;
   - make rivals rubber-band so they stay a threat. They never out-grow you in
     Open Contract today, so the bite never happens there.
4. **Events still have the dead-air tail** once the planet is eaten. Should the
   same early win (minus the ladder) apply there?
5. **A timed-out Open Contract is still a `lose`** and still pays only 45% SUBS,
   exactly as before. Now that there is a real win, that seemed right to keep,
   but say if timeouts should pay in full.
6. **"Big deal" means rarity ≥ 1**, which is about 35–40% of milestone rolls, or
   ~4 deals in a 12-milestone run. If that is still too many decisions, rarity 2
   only would make it ~1 per run.

# G11 report: Wild ability retune (3.5 s, faster absorbing, stronger Ink, new Lure)

Builder: G11 (2026-12-02). Nothing committed, pushed or deployed.

## Final numbers (`CONFIG.MODES.wild.abilities`)

| | dur | effect | other |
|---|---|---|---|
| Dash | **3.5 s** (was 2.75) | speed × **1.8** (was 1.6) | absorb × 1.6 |
| Ink | **3.5 s** (was 3) | untouchable, bite 1.4 × base from any crowd it touches (now also an **equal** one), **edge 0.1** | absorb × 1.6, **grace 0.5 s** |
| Lure | **3.5 s** (was 3) | reach + 12 m, pull × 1.6 (unchanged) | absorb × 1.6, **trickle 0.08** |

What each new knob does:

- **absorb** (task 2, per ability, all 1.6): while an ability runs, the normal steal from a smaller crowd you are touching is × 1.6.
  Ink also eats a smaller crowd at `max(bite rate, normal rate × absorb)`. Before, Ink actually ate smaller crowds
  *slower* than a plain Classic steal (bite 1.4 had no ratio boost), so this was a hidden nerf as well.
- **Ink edge 0.1**: the bite used to scale with overlap depth, so a bigger crowd that runs (bots always run from Ink)
  kept it at the rim and Ink took ~8/s. Now the bite is × `edge + (1 − edge) × overlap`, so a rim contact still bites at
  least 10%. This is what fixes Aaron's "I timed it out perfectly … but I didn't take enough".
- **Ink at equal counts**: 100 v 100 with Ink took nothing (the sim's equal-count skip ran before the Ink check). Fixed,
  wild only.
- **Ink grace 0.5 s**: after Ink ends nothing can take your people for 0.5 s (you can still eat). It is derived from the
  existing `abT`/`abN` (`inkGrace(c)` in sim.js), so it needs no new snapshot field. Against bots it measured as almost
  no difference (they have already run away); against a crowd that keeps pushing it is what lets an early/late Ink get
  away (4× pusher, early Ink: you end with 87 with grace vs 51 without). Kept because it is cheap and it is exactly the
  "consumed the moment it ended" case.
- **Lure trickle 0.08**: every other crowd within Lure reach (its edge inside your reach circle) loses people to you at
  `0.08 × (stealBase + stealPer × smaller count)` per second, full when touching, falling to 0 at the reach edge, any
  size. A smaller crowd you touch is eaten by the normal steal at × absorb instead; inked or graced crowds are immune.
  That is ~4.5/s at contact for a 100 crowd, ~15 people over 3.5 s: "some, not all". Trickles are ordinary `steal`
  events (they render and network like any steal).
- **Dash 1.8**: the numbers said otherwise. With every other change in, Dash was clearly last (pooled 4.88 vs Ink 4.31,
  Lure 4.32 at mult 1.6). 1.8 brings it in line; 2.0 overshoots.

Why trickle 0.08: it is the strongest lever in whole matches. Pooled mean place (150 matches/league):
trickle 0 → Lure 4.60, 0.06 → 4.56–4.69, 0.08 → 4.51, 0.12 → 4.09–4.32, 0.4 (first guess) was absurd in duels
(flipped a 2× crowd every time). Ink edge was picked from the duel targets (0 → 1.5× safe 38%; 0.08 → 58%;
0.12 → 71%; 0.15 → 75% and 2× → 42%).

## Bots (`js/sim/bots.js`)

New: **Ink due within 2.5 s** → a crowd up to 1.6× our size that we can reach by about the fire time (within
`speed × (abT + 0.6)`) stops being a threat and becomes the target, scored higher the closer the arrival is to `abT`.
If we would arrive more than 0.8 s early it is still a threat (no feeding ourselves to it early). Existing rules kept:
inked bots dive into bigger crowds, dash-soon chases harder, lure-soon heads for busy streets, everyone avoids inked
crowds. This moved Ink from 4.52 to 4.31 pooled on its own (same seeds), which is why Lure/Dash then needed the
numbers above. Not done: lure bots do not seek out other crowds for the trickle (it happens passively).

## (a) Timing duels: `node tools/wild_balance.mjs`

Real sim, real map 1, you (scripted) v one enemy bot (opportunist, skill 0.8, its own ability never fires),
pedestrians/pickups off, 24 trials per cell. See the tool header for the exact script. `safe` = the enemy can no longer
take from you (under 1.06 × your size) at contact + 6 s. Ratio 1.00 is exactly equal counts, so it is a knife edge.

### Before (G8 tuning)
```
wild_balance: you=100, gap 6 m, 24 trials per cell, enemy bot opportunist; dash {first:15,cd:20,dur:2.75,mult:1.6} ink {first:15,cd:20,dur:3,bite:1.4} lure {first:15,cd:20,dur:3,pad:12,pull:1.6}

== dash   (you / Δ = you − enemy / alive / safe; at contact + 6 s)
ratio  enemy  contact    off: you    Δ  alive safe   early: you    Δ  alive safe   timed: you    Δ  alive safe   timed−off  timed−early
 0.50     50    10/24        112    72  100% 100%         121    84  100% 100%         121    84  100% 100%          12            0
 0.80     80    15/24        122    62  100% 100%         149   105  100% 100%         150   108  100% 100%          45            3
 1.00    100    23/24        100     0  100% 100%         100     0  100% 100%         100     0  100% 100%           0            0
 1.25    125    24/24        100   -26  100%   0%         100   -26  100%   0%         100   -25  100%   0%           1            1
 1.50    150    24/24         98   -54  100%   0%          98   -54  100%   0%          99   -51  100%   0%           3            3
 2.00    200    24/24         96  -107  100%   0%          97  -107  100%   0%          99  -102  100%   0%           5            5

== ink   (you / Δ = you − enemy / alive / safe; at contact + 6 s)
ratio  enemy  contact    off: you    Δ  alive safe   early: you    Δ  alive safe   timed: you    Δ  alive safe   timed−off  timed−early
 0.50     50    10/24        112    72  100% 100%         112    72  100% 100%         110    70  100% 100%          -2           -2
       timed Ink: at ink end you 112 vs 38; then 3 s later you 124 vs 26
 0.80     80    15/24        122    62  100% 100%         122    63  100% 100%         123    67  100% 100%           4            4
       timed Ink: at ink end you 119 vs 61; then 3 s later you 137 vs 43
 1.00    100    23/24        100     0  100% 100%         100     0  100% 100%         100     0  100% 100%           0            0
       timed Ink: at ink end you 100 vs 100; then 3 s later you 100 vs 100
 1.25    125    24/24        100   -26  100%   0%         100   -25  100%   0%         128    31  100%  67%          57           56
       timed Ink: at ink end you 120 vs 105; then 3 s later you 128 vs 97
 1.50    150    24/24         98   -54  100%   0%         100   -50  100%   0%         113   -25  100%  33%          30           26
       timed Ink: at ink end you 115 vs 135; then 3 s later you 113 vs 137
 2.00    200    24/24         96  -107  100%   0%          99  -101  100%   0%         120   -60  100%  17%          47           41
       timed Ink: at ink end you 123 vs 177; then 3 s later you 120 vs 180

== lure   (you / Δ = you − enemy / alive / safe; at contact + 6 s)
ratio  enemy  contact    off: you    Δ  alive safe   early: you    Δ  alive safe   timed: you    Δ  alive safe   timed−off  timed−early
 0.50     50    10/24        112    72  100% 100%         112    72  100% 100%         112    72  100% 100%           0            0
 0.80     80    15/24        122    62  100% 100%         122    62  100% 100%         122    62  100% 100%           0            0
 1.00    100    23/24        100     0  100% 100%         100     0  100% 100%         100     0  100% 100%           0            0
 1.25    125    24/24        100   -26  100%   0%         100   -26  100%   0%         100   -26  100%   0%           0            0
 1.50    150    24/24         98   -54  100%   0%          98   -54  100%   0%          98   -54  100%   0%           0            0
 2.00    200    24/24         96  -107  100%   0%          96  -107  100%   0%          96  -107  100%   0%           0            0
```

### After (final)
```
wild_balance: you=100, gap 6 m, 24 trials per cell, enemy bot opportunist; dash {first:15,cd:20,dur:3.5,mult:1.8,absorb:1.6} ink {first:15,cd:20,dur:3.5,bite:1.4,edge:0.1,absorb:1.6,grace:0.5} lure {first:15,cd:20,dur:3.5,pad:12,pull:1.6,absorb:1.6,trickle:0.08}

== dash   (you / Δ = you − enemy / alive / safe; at contact + 6 s)
ratio  enemy  contact    off: you    Δ  alive safe   early: you    Δ  alive safe   timed: you    Δ  alive safe   timed−off  timed−early
 0.50     50    10/24        112    72  100% 100%         121    84  100% 100%         121    84  100% 100%          12            0
 0.80     80    15/24        122    62  100% 100%         150   106  100% 100%         150   106  100% 100%          44            0
 1.00    100    23/24        100     0  100% 100%         100     0  100% 100%         100     0  100% 100%           0            0
 1.25    125    24/24        100   -26  100%   0%          99   -26  100%   0%         100   -25  100%   0%           1            1
 1.50    150    24/24         98   -54  100%   0%          98   -55  100%   0%         100   -51  100%   0%           3            4
 2.00    200    24/24         96  -107  100%   0%          96  -108  100%   0%         100  -100  100%   0%           7            7

== ink   (you / Δ = you − enemy / alive / safe; at contact + 6 s)
ratio  enemy  contact    off: you    Δ  alive safe   early: you    Δ  alive safe   timed: you    Δ  alive safe   timed−off  timed−early
 0.50     50    10/24        112    72  100% 100%         112    73  100% 100%         113    74  100% 100%           2            1
       timed Ink: at ink end you 126 vs 24; then 2.5 s later you 131 vs 23
 0.80     80    15/24        122    62  100% 100%         124    66  100% 100%         127    72  100% 100%          10            6
       timed Ink: at ink end you 139 vs 41; then 2.5 s later you 144 vs 41
 1.00    100    23/24        100     0  100% 100%         100     0  100% 100%         144    85  100% 100%          85           85
       timed Ink: at ink end you 140 vs 60; then 2.5 s later you 146 vs 57
 1.25    125    24/24        100   -26  100%   0%         100   -25  100%   0%         151    75  100%  96%         101          100
       timed Ink: at ink end you 138 vs 87; then 2.5 s later you 151 vs 75
 1.50    150    24/24         98   -54  100%   0%         100   -50  100%   0%         152    53  100%  63%         107          103
       timed Ink: at ink end you 144 vs 106; then 2.5 s later you 152 vs 99
 2.00    200    24/24         96  -107  100%   0%          99  -102  100%   0%         160    20  100%  38%         127          122
       timed Ink: at ink end you 155 vs 145; then 2.5 s later you 160 vs 140

== lure   (you / Δ = you − enemy / alive / safe; at contact + 6 s)
ratio  enemy  contact    off: you    Δ  alive safe   early: you    Δ  alive safe   timed: you    Δ  alive safe   timed−off  timed−early
 0.50     50    10/24        112    72  100% 100%         113    75  100% 100%         113    74  100% 100%           2           -0
 0.80     80    15/24        122    62  100% 100%         124    66  100% 100%         128    75  100% 100%          12            9
 1.00    100    23/24        100     0  100% 100%         124    49  100% 100%         119    38  100% 100%          38          -11
 1.25    125    24/24        100   -26  100%   0%         105   -15  100%   4%         109    -6  100%  38%          19            9
 1.50    150    24/24         98   -54  100%   0%         104   -43  100%   0%         113   -23  100%   0%          31           19
 2.00    200    24/24         96  -107  100%   0%         101   -98  100%   0%         110   -80  100%   0%          27           18
```

Against a crowd that **keeps pushing into you** (`--enemy=push`, a player who never backs off), Ink timed at contact,
before → after: 1.25× safe 67% → 83%; 1.5× 67% → 83% (you 130 → 209 v them 119 → 46); 2× 67% → 83%
(Δ +44 → +205). A crowd that sits on an Ink gets eaten at any size; bots never do this because they flee from Ink.

Reading the tables:
- **Ink** does what was asked against bots: fired at contact v 1.25× it is safe 96% (was 67%), v 1.5× 63% (was 33%),
  v 2× 38% safe and otherwise "escape richer" (you 160 v 96 with no ability). At ink end v 1.5× you are already 144
  v 106; afterwards nothing eats you back (the enemy ran). Timed beats early and off at every ratio with contact.
- **Lure** timed beats off everywhere and early at 0.8 and ≥1.25 (by 9–19); at exactly 1.00 early wins (any edge
  before contact decides an equal fight). It never flips a 1.5× or 2× crowd, as intended.
- **Dash** timed ≈ early in this duel. It is a movement ability: its value is catching (0.8×: +44 over no ability)
  and the 3.5 s window covers contact whether fired at contact or 3 s before. The test does not capture what good
  Dash timing looks like (firing as you start a chase).

## (b) Whole matches: `node tools/mode_sweep.mjs --modes=wild --abil=rot --matches=200 --seed0=90000`

Abilities rotated over crowds (~533 crowd-matches per cell), 600 matches.

**Before (G8):**
```
league     ability  n    mean place  win   top3  final count  kills
Bronze     dash   534         4.42   14%   37%          387   0.48
Bronze     ink    533         4.45   11%   39%          363   0.37
Bronze     lure   533         4.63   12%   36%          353   0.36
Gold       dash   533         4.44   14%   39%          395   0.57
Gold       ink    534         4.60   10%   36%          352   0.37
Gold       lure   533         4.46   14%   38%          373   0.36
Legend     dash   533         4.50   14%   36%          399   0.71
Legend     ink    533         4.49   11%   36%          378   0.44
Legend     lure   534         4.51   12%   40%          384   0.57
pooled     Dash 4.45 / Ink 4.51 / Lure 4.53
```

**After (final):**
```
league     ability  n    mean place  win   top3  final count  kills
Bronze     dash   534         4.63   12%   34%          376   0.63
Bronze     ink    533         4.47   13%   39%          380   0.48
Bronze     lure   533         4.40   13%   40%          392   0.34
Gold       dash   533         4.55   13%   36%          393   0.71
Gold       ink    534         4.39   13%   41%          396   0.52
Gold       lure   533         4.57   11%   36%          374   0.36
Legend     dash   533         4.50   14%   36%          447   1.04
Legend     ink    533         4.44   12%   39%          403   0.58
Legend     lure   534         4.55   11%   37%          370   0.52
pooled     Dash 4.56 / Ink 4.43 / Lure 4.51   (win 13% / 13% / 12%)
```
All three within 0.13 of a place and 2 points of win rate; G8 measured rerun noise at about ±0.1 on a pooled mean.
Final crowd sizes went up for everyone (faster absorbing), kills up most for Dash.

Single-ability runs (`--abil=dash|ink|lure`, 60 matches/league; "you" = the auto player, mean place, Bronze/Gold/Legend):
before Dash 3.03/3.72/3.78, Ink 2.82/3.30/4.13, Lure 3.18/3.10/4.18;
after Dash 3.80/3.07/3.47, Ink 3.02/3.90/4.52, Lure 3.70/3.47/4.68. At 60 matches these swing by ±0.3 and say
little; the rotated table is the one to trust.

## (c) Classic unchanged

```
[stub] 24 matches  (determinism hash b8a3eae1)
[real] 24 matches  (determinism hash cc249bd5)
```
`node tools/sim_test.mjs` full: PASS in 119 s. Both pinned hashes are Classic and unchanged; every new code path is
behind `AB` (Wild only). The Classic sweep (same seeds) is identical before/after: you place 2.90 / 3.78 / 4.12.

## Tests run
- `node tools/sim_test.mjs` (full) PASS. Wild suite gained three checks (absorb × while active, Ink bites an equal crowd,
  Lure trickles a few from a bigger crowd 3 m away and nothing when off); `--only=wild --break=g11` FAILs all three.
- `node tools/threat_test.mjs` PASS, 35 cases (4 new grace cases; the HUD tint now also follows Ink at equal counts
  and the grace window). `--break=ink` FAILs as it should.
- wild_balance and mode_sweep as above. Not run (manager's): net_test, server, layout/hud CDP tests.

## Online / wire format
No wire change; proto.js untouched. Grace is derived from `abT`/`abN`, which snapshots already carry; trickles are
normal `steal` events; Dash speed comes from the shared config on both host and guest. `lureAcc` is added to
`serialize()`/restore (optional on restore, so old saves restore with it zeroed).

## Files changed
- `js/config.js` (wild abilities), `js/sim/sim.js` (`inkGrace`, absorb, Ink edge/equal/smaller-crowd rate, `stepLure`,
  `lureAcc` serialize), `js/sim/bots.js` (Ink-soon targeting)
- `js/ui/threat.js` (equal-count Ink, grace), `js/ui/ability.js` (ABILITY_TEXT), `js/ui/howto.js` (Wild tips)
- `tools/wild_balance.mjs` (new), `tools/sim_test.mjs`, `tools/threat_test.mjs`
- `docs/CONTRACT.md` (Wild paragraph), this report

## Weak or uncertain
- The duel never shows you being *consumed* (alive is 100% everywhere): a smaller crowd that runs at contact is faster
  than the bigger one on open ground. Real deaths come from corners and multi-crowd fights, which the duel does not
  model. "Safe" and Δ are the useful columns.
- Ink against a crowd that keeps pushing wipes it at any ratio (2× pusher ends with ~35). Bots flee from Ink, so it
  only matters online against humans who do not back off. I tried a fade for very big targets (`far`), it did not help
  the pusher case (once the gap closes the full rate returns) and I removed it.
- Ink v 2× is 38% safe against bots: a little more than "just escape richer". edge 0.08 would give ~29%.
- Dash timing is not really tested by the contact duel (see above).
- `abilityTiming()` was untouched (it only gives fire times). The Ink picker line grew from ~110 to 124 characters
  (`.ab-line` under the mode buttons); layout_test `wild` should be re-run by the manager.
- Lure bots do not deliberately hunt the trickle; human Lure players near fights may get more out of it than bots do.

## Questions for Aaron
1. Ink now flips a fight it is fired into at up to ~1.5× (usually) and wipes anyone who keeps pushing into it. Is that
   too punishing for online players who sit on an inked crowd, or is "back off from Ink" the right lesson?
2. Lure's trickle is deliberately small (~15 people from a crowd you touch over 3.5 s, less further out). Should it be
   more visible (e.g. a stronger number with a cap per crowd)?
3. Dash got faster (×1.8) to keep up. OK, or would you rather it stay ×1.6 and get something else?


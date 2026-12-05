# VOIDCAST controls + hub readiness — 2026-12-05

## What was wrong, and why

Every input (arrows, WASD, mouse drag, touch drag) was rotated **90°** on screen:
right moved the hole *down*, down moved it *left*, left moved it *up*, up moved it *right*.

The cause was the screen-to-ground mapping in `Controls.read()`. It rotated the
input by `CAM.YAW` as if yaw 0 meant "screen-right = world +x", but `Run._place`
puts the camera **behind** the target along `-(sin YAW, cos YAW)`. So screen-up on
the ground is `+(sin YAW, cos YAW)` and screen-right is `(-cos YAW, sin YAW)`;
the old formula produced the screen-down vector for "right". It was a wrong
basis (rotated 90°), not a sign flip on one axis, and not key-turning.

Keys now match on `e.code` first, so WASD sits in the same physical place on
non-QWERTY layouts, and `e.key` is the fallback. In the baseline run, s/a/d showed
"no move". That was an artefact of my first harness, which ended the run early;
it was not a game bug.

**Touch on phones had exactly the same 90° error.** It shared `read()`. The
baseline run of the test tool on the untouched code measured touch-right going
to 92° (down) and so on. Fixing the basis fixed touch as well. Mobile drag is
otherwise identical (same relative joystick, same 74 px full-tilt ring, same
stick visual). So this is a behaviour change on phones, a correction rather than
a regression. Anyone used to the old feel will notice it.

Baseline on the original code (`--only keys,touch`): **1/25 passed**, every
direction off by 80–100°.

## The new scheme (`js/controls.js`)

Each input produces a **screen-space** vector (x right, y down). One function,
`Controls.toWorld(sx, sy)`, maps it to the ground through the camera yaw.

- **Keyboard:** arrows / WASD move the hole up, down, left and right on screen.
  Diagonals are normalised. A keypress takes over from a parked mouse until the
  mouse really moves (>6 px). Arrow keys `preventDefault` so they never scroll.
- **Mouse / trackpad (pointerType `mouse`):** the hole steers **toward the
  pointer**, whether hovering or clicking and dragging. Speed ramps from 0 at a
  deadzone (`10px + 0.35 × hole screen radius`) to full at +140 px. The hole
  therefore settles under a resting pointer instead of orbiting it. Leaving the
  window stops it. At run start the steering stays quiet until the mouse moves,
  so the pointer left on the GO button doesn't yank the hole.
  *Why:* a relative drag joystick is awkward on a trackpad. Holding a click while
  dragging is tiring, and the old stick appeared under the cursor. "Go where I
  point" is the hole.io / agar.io convention, needs no click, and matches the
  hand exactly. Click-drag does the same thing, so nothing surprises someone who
  instinctively drags.
- **Wheel / two-finger scroll:** the game has no zoom, so the wheel is ignored.
  `preventDefault` stops page scroll and ctrl+wheel pinch-zoom, except inside the
  scrollable menu panels (`.pbody`, `.modal-in`), which still scroll.
- **Touch / pen:** unchanged relative drag joystick (now with the right basis).
- `main.js` supplies `controls.anchor()`, which gives the hole's on-screen position
  and radius by projecting `player.group.position` through the camera.

**Hints:** `html[data-input]` is `desktop` or `touch` from
`matchMedia('(hover: hover) and (pointer: fine)')`, live-updated. `.only-desktop`
and `.only-touch` swap the How to Play card text. A new HUD pill (`#hud-hint`)
fades in and out over 6 s at the start of each run: "Point to steer · or ←↑↓→ / WASD"
on desktop, "Drag anywhere to steer" on phones.

## Verification: `tools/controls_test.mjs`

This runs real headless Chrome over CDP (`--use-angle=metal`), `?nosave&nocs&lite&mode=oneoff`.
Each case teleports the hole home and dispatches real `Input.dispatchKeyEvent`,
`dispatchMouseEvent` or `dispatchTouchEvent`. It then projects the before and after
world positions through the **same** camera, so follow lag can't fake a direction.
Tolerance is 15°. Desktop runs at 1440×900; touch runs in a 390×844 mobile
emulation with touch enabled. Boon drafts and the clock are neutralised so the
run doesn't pause.

```
node tools/controls_test.mjs            # exit 0
node tools/controls_test.mjs --break    # flips screen-x in Controls.toWorld; must exit 1
```

### Normal run (exit 0)

```
VOIDCAST controls test
PASS  desktop hint mode                        html[data-input]=desktop
PASS  key ArrowUp → up                         want -90°, got -90.0° err 0.0° len 103px
PASS  key ArrowDown → down                     want 90°, got 90.0° err 0.0° len 100px
PASS  key ArrowLeft → left                     want 180°, got -175.9° err 4.1° len 127px
PASS  key ArrowRight → right                   want 0°, got -4.6° err 4.6° len 127px
PASS  key ArrowUp+ArrowRight → up+right        want -45°, got -40.8° err 4.2° len 117px
PASS  key ArrowDown+ArrowRight → down+right    want 45°, got 35.8° err 9.2° len 114px
PASS  key ArrowDown+ArrowLeft → down+left      want 135°, got 145.1° err 10.1° len 114px
PASS  key ArrowUp+ArrowLeft → up+left          want -135°, got -139.2° err 4.2° len 116px
PASS  key w → up                               want -90°, got -90.5° err 0.5° len 107px
PASS  key s → down                             want 90°, got 90.0° err 0.0° len 104px
PASS  key a → left                             want 180°, got -176.2° err 3.8° len 127px
PASS  key d → right                            want 0°, got -4.6° err 4.6° len 127px
PASS  key w+d → up+right                       want -45°, got -40.8° err 4.2° len 117px
PASS  key s+a → down+left                      want 135°, got 145.1° err 10.1° len 114px
PASS  key diagonal speed normalised            2-key/1-key screen distance 0.94 (unnormalised ≈ 1.4; speed 10.5)
PASS  mouse hover → right                      want 0°, got -2.8° err 2.8° len 119px
PASS  mouse hover → down                       want 90°, got 90.7° err 0.7° len 92px
PASS  mouse hover → left                       want 180°, got -176.9° err 3.1° len 118px
PASS  mouse hover → up                         want -90°, got -90.7° err 0.7° len 97px
PASS  mouse hover → up+right                   want -45°, got -40.7° err 4.3° len 110px
PASS  mouse hover → down+right                 want 45°, got 36.6° err 8.4° len 105px
PASS  mouse hover → down+left                  want 135°, got 144.2° err 9.2° len 105px
PASS  mouse hover → up+left                    want -135°, got -139.8° err 4.8° len 109px
PASS  mouse resting on hole → stays            moved 0.0px (want ~0)
PASS  mouse drag → right                       want 0°, got -3.2° err 3.2° len 132px
PASS  mouse drag → down                        want 90°, got 90.4° err 0.4° len 102px
PASS  mouse drag → left                        want 180°, got -177.1° err 2.9° len 132px
PASS  mouse drag → up                          want -90°, got -90.4° err 0.4° len 109px
PASS  key ArrowUp → up (pointer parked left)   want -90°, got -89.7° err 0.3° len 104px
PASS  wheel → hole does not move               moved 0.0px (want ~0)
PASS  wheel → page does not scroll             scrollY 0
PASS  phone hint mode                          html[data-input]=touch
PASS  touch drag → right                       want 0°, got -2.8° err 2.8° len 109px
PASS  touch drag → down                        want 90°, got 90.2° err 0.2° len 84px
PASS  touch drag → left                        want 180°, got -177.2° err 2.8° len 109px
PASS  touch drag → up                          want -90°, got -90.2° err 0.2° len 90px
PASS  touch drag → up+right                    want -45°, got -40.4° err 4.6° len 101px
PASS  touch drag → down+right                  want 45°, got 36.5° err 8.5° len 97px
PASS  touch drag → down+left                   want 135°, got 143.7° err 8.7° len 97px
PASS  touch drag → up+left                     want -135°, got -139.7° err 4.7° len 101px

41/41 passed
```

The residual 5–10° on some diagonals is perspective: a 45° move on the ground
doesn't project to exactly 45° under a pitched camera.

### `--break` run (exit 1)

```
VOIDCAST controls test  [--break: screen-x inverted]
PASS  desktop hint mode                        html[data-input]=desktop
PASS  key ArrowUp → up                         want -90°, got -90.0° err 0.0° len 107px
PASS  key ArrowDown → down                     want 90°, got 90.0° err 0.0° len 101px
FAIL  key ArrowLeft → left                     want 180°, got -4.1° err 175.9° len 131px
FAIL  key ArrowRight → right                   want 0°, got -175.4° err 175.4° len 127px
FAIL  key ArrowUp+ArrowRight → up+right        want -45°, got -139.3° err 94.3° len 117px
FAIL  key ArrowDown+ArrowRight → down+right    want 45°, got 144.2° err 99.2° len 114px
FAIL  key ArrowDown+ArrowLeft → down+left      want 135°, got 36.1° err 98.9° len 116px
FAIL  key ArrowUp+ArrowLeft → up+left          want -135°, got -40.8° err 94.2° len 120px
PASS  key w → up                               want -90°, got -89.5° err 0.5° len 104px
PASS  key s → down                             want 90°, got 90.0° err 0.0° len 101px
FAIL  key a → left                             want 180°, got -4.1° err 175.9° len 127px
FAIL  key d → right                            want 0°, got -175.4° err 175.4° len 132px
FAIL  key w+d → up+right                       want -45°, got -140.4° err 95.4° len 120px
FAIL  key s+a → down+left                      want 135°, got 34.9° err 100.1° len 115px
PASS  key diagonal speed normalised            2-key/1-key screen distance 0.92 (unnormalised ≈ 1.4; speed 10.5)
FAIL  mouse hover → right                      want 0°, got -177.2° err 177.2° len 119px
PASS  mouse hover → down                       want 90°, got 89.3° err 0.7° len 92px
FAIL  mouse hover → left                       want 180°, got -2.9° err 177.1° len 118px
PASS  mouse hover → up                         want -90°, got -89.3° err 0.7° len 97px
FAIL  mouse hover → up+right                   want -45°, got -139.4° err 94.4° len 110px
FAIL  mouse hover → down+right                 want 45°, got 143.4° err 98.4° len 106px
FAIL  mouse hover → down+left                  want 135°, got 35.7° err 99.3° len 105px
FAIL  mouse hover → up+left                    want -135°, got -40.1° err 94.9° len 109px
PASS  mouse resting on hole → stays            moved 0.0px (want ~0)
FAIL  mouse drag → right                       want 0°, got -176.8° err 176.8° len 132px
PASS  mouse drag → down                        want 90°, got 89.6° err 0.4° len 101px
FAIL  mouse drag → left                        want 180°, got -3.2° err 176.8° len 132px
PASS  mouse drag → up                          want -90°, got -89.6° err 0.4° len 109px
PASS  key ArrowUp → up (pointer parked left)   want -90°, got -90.3° err 0.3° len 104px
PASS  wheel → hole does not move               moved 0.0px (want ~0)
PASS  wheel → page does not scroll             scrollY 0
PASS  phone hint mode                          html[data-input]=touch
FAIL  touch drag → right                       want 0°, got -177.2° err 177.2° len 109px
PASS  touch drag → down                        want 90°, got 89.8° err 0.2° len 84px
FAIL  touch drag → left                        want 180°, got -2.8° err 177.2° len 109px
PASS  touch drag → up                          want -90°, got -89.8° err 0.2° len 90px
FAIL  touch drag → up+right                    want -45°, got -139.6° err 94.6° len 101px
FAIL  touch drag → down+right                  want 45°, got 143.5° err 98.5° len 97px
FAIL  touch drag → down+left                   want 135°, got 36.3° err 98.7° len 97px
FAIL  touch drag → up+left                     want -135°, got -40.3° err 94.7° len 101px

17/41 passed, 24 FAILED
```

The pure up and down cases still pass under `--break`, as they should, because
only the x axis was flipped. Every case with a horizontal component fails.

### Hub checks (scratchpad script, not committed)

At 390×844, 844×390 and 1440×900, with the account layer live from `localhost`:
- `--br8t-account-space` resolved to 52px. The avatar clears the home top-right
  (subs pill and gear), the panel headers, and the in-run pause/timer block.
- The sign-in pill appeared on the home and results screens, never in the HUD
  shots.
- `br8t_pester.games` went up by exactly 1 per `__game.win()` (3→4, 4→5, 5→6),
  which shows `matchCompleted` fires once per finished run.
- No console exceptions.

## Screenshots

`gms/3d/voidcast/docs/shots/`:
`home_*`, `upgrades_*`, `hud_*`, `results_*` at `390x844`, `844x390` and `1440x900`,
plus `desktop_1440x900.png` and `phone_390x844.png` from the controls test.

## Hub wiring

- `js/cloud.js`: `syncLocalKeys({ gameId: 'voidcast', keys: ['voidcast.save.v1'], describe, nudge: 'callout', canPester, pesterHoldMs: 6000 })`.
  The save has no mid-run state, so the single blob is safe to sync.
- `main.js` loads it with a dynamic `import()` plus `catch`, and skips it under
  `?nosave`, `?auto` and `?shot`.
  - `canPester` is `mode === 'home' || (mode === 'play' && !run)`, which covers
    menus and results. It is false mid-run, while paused, during cutscenes and
    at boot.
  - `matchCompleted` runs in `endRun` for wins and losses, not abandons.
- CSS: `.home-top`, `.hud-tr` and `.phead` add `var(--br8t-account-space, 0px)` on the right.
- `games/js/games.js`: a live VOIDCAST card using shot `voidcast`. The "untested"
  comment is updated.
- `games/deploy.sh`: `"gms/3d/voidcast"` added to `GAMES`.

## Files changed

- `gms/3d/voidcast/js/controls.js` (rewritten: screen-space input, `toWorld`, mouse follow, wheel, `e.code` keys)
- `gms/3d/voidcast/js/main.js` (anchor, input-kind flag, `hud.hint()`, cloud import, `matchCompleted`, `__game.controls`)
- `gms/3d/voidcast/js/hud.js` (`hint()`)
- `gms/3d/voidcast/js/cloud.js` (new)
- `gms/3d/voidcast/index.html` (help card variants, `#hud-hint`)
- `gms/3d/voidcast/style.css` (account-space shifts, hint pill, `.only-*`)
- `gms/3d/voidcast/tools/controls_test.mjs` (new)
- `gms/3d/voidcast/docs/CONTROLS_REPORT.md` and `docs/shots/*.png` (new)
- `games/js/games.js` (card and comment only)
- `games/deploy.sh` (one `GAMES` line)

## Uncertain / for the manager

- **Phones change feel.** Touch was 90° off before and is now correct. If Aaron
  "learned" the old mapping it will feel different. The task said not to
  regress touch, but leaving it wrong would have kept the same bug.
- `deploy.sh` rsyncs the whole folder minus `*.md`, so `tools/` and
  `docs/shots/` (~3.3 MB of PNGs) would ship. Consider an `EXTRA` exclude like
  heirframe/silt use. I didn't add one because I was told to edit only the
  `GAMES` line.
- Nobody has played it by hand yet. The steering feel constants
  (`MOUSE_RAMP` 140 px, deadzone) are reasoned, not playtested.
- `projects.js` was not touched.
- Nothing is committed or deployed.

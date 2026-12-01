# P1: the Dino Plains raptor (D24)

This step adds two files and changes nothing else:
- `js/render/raptor.js`, the crowd figure;
- `tools/model_view.html`, a standalone preview.

The game is untouched. `index.html?shot=1&seed=7` loads with 0 errors after both rounds.

## Interface
`createRaptors(people, shared, detail = 1)` has exactly the same contract as `createFish`:
- It returns `{ mesh, tris, setCount(n), dispose() }`.
- The mesh starts hidden (`visible = false`), with `frustumCulled = false`.
- It is one draw call that reads the people's instance buffer (`iA`, `iB`, `iC`), the same as fish. No new per-instance data.
- `detail`: 0 = lite, 1 = medium/high. Pass `quality === 'lite' ? 0 : 1`, as the renderer does for fish.

There is one extra export, `RAPTOR_NEUTRALS`: a near-grey neutral palette for `crowd.setNeutralPalette` (see the P2 notes).

## Revision round (top-down readability)
The manager's feedback on round 1 was that from the game camera a pack read as shrimp or fish. The causes were:
- a fan tail;
- chevrons running the whole length of the body;
- a small head;
- side-sticking ruff and arm feathers that read as fins.

What changed:
- **Top silhouette is now head, neck, body bulge, thin tail.**
  - The head is about 35 % wider (0.28 m across in model units, against a 0.42 m body) on a narrow neck.
  - The shoulders and hips are wider.
  - The tail is thinner and shorter (the tip moved from −0.86 to −0.78), and ends in one small tuft instead of a 3-feather fan.
- **Face reads from above.**
  - The snout is a dark mask (region 9: deep team colour, dark brown on wild raptors).
  - Bright yellow eyes with black pupils sit high on the head, under a dark brow, so they show from the top.
  - The crest is now a single swept-back feather that reads as part of the head.
- **Removed:**
  - the neck ruff;
  - the side-sticking arm fans (the arms are now one small feather flat against the chest);
  - two of the five back chevrons (the remaining three sit on the hips and tail).
- **Legs:**
  - The hips are set wider (x ±0.17) with much thicker thighs, which bulge past the body outline from above.
  - The hip swing went from 0.75 to 0.85 rad.
  - The swinging foot now arcs outward, by up to 0.09 at the toe, so the stride shows from the top.
  - See `run_topdown.png`.
- **Red away from orange:** a saturation lift (up to 1.4×, scaled by team saturation) on team-coloured areas only: back, feathers and belly glow. Wild raptors and hat accents are untouched. Team red now reads clearly redder than the people's orange-looking red shirts in the same light (`cmp_start_*`).
- **Hats:** a smaller crest made hats weaker, so the back stripes now also take the hat colour, and the hat crest and tail tuft grow more (crest 2.2×, tuft 1.4×).
- **Foot slide:** I made no dedicated fix. The bigger hip swing brings foot speed in the stance phase closer to ground speed at a normal sprint. The shader has no per-instance ground speed, so an exact match would need crowd.js data.

## Design (current)
- **Shape:** one loft from tail tip to snout, with a pentagon cross-section and a flat top on medium/high and a square cross-section on lite. It includes:
  - a lower jaw, a red mouth and 2 white teeth;
  - a swept crest, a tail tuft and tucked feathered arms;
  - three-joint digitigrade legs (thigh, shin, long foot) with a sickle claw.
- **Shading:** flat-shaded, the same as the fish.
- **Colour regions** (`aPR.y`):

  | region | colour |
  |---|---|
  | back and flanks | team colour, with the fish's team glow and the saturation lift |
  | belly | cream, visible only from low angles |
  | feathers | team colour, darker at the tips |
  | stripes | dark chevrons on the hips and tail |
  | shins | darker team colour |
  | snout mask | deep team colour |
  | eye | yellow |
  | other | pupil, brow, claws, teeth, mouth |

- **Wild raptors (loose neutrals):** any colour with low saturation becomes sand or grey-brown, varied per figure by a hash, with stripes and no glow. The 30 % recruit tint still pulls them toward the team look.
- **Animation:** all in the vertex shader.
  - **Legs:** hip swing ±0.85, knee flex on the swing phase, the foot follows, and the toe arcs outward on the swing. L and R are half a cycle apart. Cadence is `phase × 1.25`.
  - **Body:** run bob, forward lean, and a stiff tail swinging against the stride.
  - **Head:** held steady against the bob.
  - **Arms:** pump while running.
  - **Idle:** breathing, a slow tail drift, quick bird-like head turns and nods, and the jaw snapping open now and then.
  - **Per instance:** each figure has its own phase, plus `look` as a time offset.
  - **Horde gait:** the head goes lower, the lean is stronger and the jaw opens wide.
- **Locker hats:** the hat id is in `iB.z`. The crest, tail tuft, arm feather and back stripes take the fish's per-hat colour table, with the glow. The crest grows 2.2× and the tuft 1.4×.
- **Scale:** `iC.w × 1.4 × uFigScale`, about 2.1 m snout to tail.

## Triangles per figure

| detail | raptor, round 1 | raptor, now | person | fish |
|---|---|---|---|---|
| 1 (medium/high) | 176 | **156** | 148 | 72 |
| 0 (lite) | 110 | **101** | 139 | 46 |

There is still one draw call per figure batch.

## Preview tool
`tools/model_view.html` is a standalone page. It runs the real `people.js` buffer, `crowd.js` (formation, gait, yaw lag, leaders, wild wanderers) and `camera.js`, with the sunny-day light and the game's ACES+saturation grade, on plain green ground.
- **Views:**
  - `turn`: turntable;
  - `cycle`: 6 frozen run phases;
  - `start`: a 14-raptor crowd and an 8-raptor rival under the closest game camera, with 60 wild raptors around. This is the opening seconds of a match.
  - `pack`: 300 plus 60 plus 40 wild raptors under the real camera for a 300 crowd;
  - `far`: about 2,000 figures.
- **Parameters:**
  - `fig=raptor|fish|people`, the same scene with another figure;
  - `detail=0|1`, `n`, `neutrals`, `hat=1..11`, `speed` (0 = idle);
  - turntable only: `g` (3 = horde), `solo`, `yaw/cd/cp/cyaw`;
  - `still`, `hud`, `t`.
- **Driving it:** it sets `window.__harness`, so `tools/render_shot.mjs` drives it unchanged:
  ```
  node tools/render_shot.mjs --port 9283 --url "http://127.0.0.1:8763/gms/3d/throng/tools/model_view.html?view=start" --out x.png --w 384 --h 692 --dsf 2 --wait 0.3
  ```

## Screenshots
- **Current:** `/private/tmp/claude-501/-Users-aaronair-cc/1267ff84-dfa8-49a0-ac94-34a4b789de19/scratchpad/p1/final2/`.
- **Round 1, for comparison:** `p1/final/`.

**Phone zoom (384×692 @2):**
- `cmp_start_people_fish_raptor_crop.png`: the start zoom with people, fish and raptors side by side.
- `cmp_pack_people_fish_raptor_crop.png`: the same at the 300-pack zoom.
- `start_phone_raptor.png`, `start_phone_raptor_lite.png`, `start_phone_people.png`, `start_phone_fish.png`.
- `pack_phone_raptor.png`, `pack_phone_raptor_lite.png`, `pack_phone_people.png`, `pack_phone_fish.png`, `pack_phone_idle.png`.
- Hats: `start_phone_hats.png`, `pack_phone_hats.png` (beanie → pink), `pack_phone_hats_tophat.png`.

**Model and animation:**
- 4-angle sheets (side, three-quarter, rear three-quarter, top): `solo_team_idle.png`, `solo_team_run.png`, `solo_wild_run.png`, `solo_hat_idle.png`, `solo_horde.png`.
- `turntable_trio.png` and `turntable_trio_lite.png`.
- `run_topdown.png`: two stride phases from straight above, with the thighs and feet past the outline.
- `runcycle_6phases.png`.

**Pulled out:** `far_raptor.png`, `far_raptor_lite.png`, `far_fish.png`.

## Three weakest things I still see
1. **In a dense 300 pack the individual raptor shape gets lost.** It reads as a red block with dark dots (the snouts), much as the people pack reads as shirts. At the start zoom and for small packs, the head, neck, body and tail read clearly as raptors, and wild raptors read best of all.
2. **Hats are weaker than round 1 in a big pack.** The crest is smaller and the tail fan is gone. Stripes, crest and tuft carry the accent, and they read well at start zoom, but in a 300 pack a pink-hat crowd shows only specks. A per-hat full-back colour band would fix it, at the cost of team readability.
3. **Legs are still sticks and the feet still slide slightly at full sprint.** The shin and foot are 3-sided, and the shader has no per-instance ground speed. From above, the thigh bulges and the outward foot arc do the work.

## Notes for P2 (world agent)
- **Swap in.** Wire it exactly where the renderer does `createFish`:
  ```js
  const raptors = createRaptors(people, shared, quality === 'lite' ? 0 : 1);
  raptors.mesh.renderOrder = 1;
  ```
  - Show it instead of `people.mesh` on the plains.
  - Call `raptors.setCount(crowd.stats.drawn)` each frame.
- **Leaders:** call `crowd.setFishMode(true)` on the plains too. The leader is then drawn as a bigger raptor (1.35×, or 2× with a leader variant) instead of being skipped for the hero mesh. The rank-1 crown is independent. Turn the hat mesh, hero meshes and the people reflection off on the plains, as on the reef.
- **Ground placement:** raptors stand on `iA.y` (hop height), like people.
- **Shadows:** `people.shadows` (blob shadows) work as they are.
- **Neutral palette:** use `crowd.setNeutralPalette(RAPTOR_NEUTRALS)`, or any near-grey palette. A saturated sandy palette is the wrong choice: the shader treats saturated colours as team colours and adds the glow. The city's default whites/greys also come out sandy.
- **Grass colour:** green teams on green grass are the weakest contrast. Consider a warmer, more golden plains grass, or a slightly darker one.
- **Gait:** speed and phase come from crowd.js unchanged. For faster-looking legs, raise `× 1.25` in the shader.
- **Leftover cleanup:** the HTTP server (8763) and Chrome (9283) are stopped.

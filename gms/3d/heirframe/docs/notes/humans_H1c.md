# HEIRFRAME H1c — animations (+ H1b quick fixes) — notes

Resume file. Update every ~20 min. Commit only own paths, prefix "HEIRFRAME H1c:", never push/rebase/stash.

## Plan
Task 0 (<45 min): coat sleeve weights, Liver randomiser variety, fuzzy jacket texture, sock band, regen 2 sheets.
Main: clips as one shared compact file (rotation-only tracks, quantised, + hips translation scaled by leg length),
Anim tab in creator (clip picker, speed, loop, talk text + toggle), visemes as shape keys driven from text.

## Checklist
- [x] T0 coat sleeve spikes (weights)
- [x] T0 Liver randomiser variety (lower wear, vivid tints, wild hair, heavy/muscular bodies, accessories)
- [x] T0 fuzzy jacket texture
- [x] T0 sock band at ankles (Lock-ins)
- [x] T0 regen humans_H1b_lockins.jpg / humans_H1b_livers.jpg
- [x] clips: idle, walk, run
- [x] clips: wave, hands up, talk gestures x3
- [x] visemes (jaw open, O/U, E/I, M/B/P, F/V, blink) + text→viseme timeline + talk toggle
- [x] clips: sit down / seated idle / stand up + chair prop
- [x] clips: 3+ dances
- [x] clips: lie down / lying idle / get up + bed/floor
- [x] Lock-in (slow/slumped) vs Liver (energetic) params
- [x] Anim tab; both orientations; extreme morph check
- [x] contact sheet docs/notes/humans_H1c_clips.jpg; CREDITS.md
- [ ] final report

## Progress log
- 2026-12-07 start; read H1/H1b notes.
- T0 DONE, commit 95c68123. Coat: garments.build_gown now tags only lofted skirt verts as helper-skirt (sleeves below
  zj had been matched to the skirt helper). New CC0 separates in garments.build_separates: lower_skirt_mini/midi,
  lower_shorts, top_tee (kinds top/lower; page SLOTS top/lower hidden when an outfit covers). Glasses bug: state.face
  was shared by face sliders AND the glasses slot (clamp loop zeroed id) -> glasses slot is now state.glasses (SK()).
  Sock band = MPFB shoe sock tile tinted with the shoe; SOCK_UV rect per shoe GLB, own sock colour (state.shoes.sock).
  Fabrics flattened (canvas/wool had blotchy noise that read as fur). Visemes v_aa/v_oo/v_ee/v_mbp/v_fv + blink built
  from MakeHuman expression units (targets/expression/units/caucasian) as extra refit states -> body + lashes keys.
  Full build `--reuse-garments` = 54 s; garments one-off: GONLY=a,b blender -b --python tools/humans/garments.py -- $GEN.
  Scratch: /private/tmp/claude-501/s/125481234388/scratchpad/h1c (exp.mjs shots, sheet.py, expr.jpg).
- Anim design: tools/humans/clips.mjs (node, three from repo lib) loads body.glb skeleton, ports armPose -> neutral
  world orientations Wn; clips authored as per-bone char-frame rotations (X=pitch fwd, Y=twist, Z=roll; +X=char left,
  +Z=forward) composed FK: local = n.q * Wn^-1 * Q * Wn. Output assets/humans/clips.json (base64 int16 quats).
  Page: contact verts (heel/toe/knee/butt/back/head) via SkinnedMesh.getVertexPosition -> ground shift; chair adapts.
- Clips v1 committed (2nd commit). node tools/humans/clips.mjs regenerates (0.2 s). Page: ?clip=NAME&ct=SEC freezes a
  pose (FROZEN), &vis={"v_aa":1} forces visemes, &talk=text. Harness scratch h1c/anim.mjs (one load, many poses ->
  grid) and vis.mjs (viseme strip). Gotchas: props were added to root before the GLB -> root.children[0] was the chair
  (now charScene). Energy slerp-scaling breaks big-pose gestures -> amp:0 on wave/hands_up/sit/lie.
- NEXT: extreme morph check (gaunt/tall/heavy), landscape shot, clip contact sheet, CREDITS, final notes.
- Chair fix: measureSeat double-added the scene offset (seat at floor); footRef (feet pin) now measured at neutral.
  Chair height/depth follow the body (thigh-back contacts / knees) -> no separate seat-height param.
- Extreme morphs (heavy+short, gaunt+tall+slumped) checked: feet stay on the floor in walk/run/sit/lie/dance, heavy
  bodies get extra upper-arm abduction (MORPH_ARM) so arms clear the hips. Landscape + portrait Anim tab checked.
- Sheet docs/notes/humans_H1c_clips.jpg. clips.json 137 KB raw (~70 KB gzip), 18 clips, ~9.4k keys.

## Known issues (H1c)
- Skirts/coat hems are weighted to the skirt helper: legs poke through when walking/running, skirts ride up seated.
- Lofted shorts have a notch at the crotch. Scarf flaps poke through tees.
- Energy (amplitude) slerp-scales deltas; gestures with large base poses (wave, hands up, sit, lie) are excluded.
- Run keeps one foot on the floor (contact grounding has no flight phase). Lying uses a floor mat (no bed).
- Wave forearm leans in toward the head a little; hands are a single curl per finger (35-bone rig).
- Mouth cavity is a dark ellipsoid on the head bone (no teeth/tongue).

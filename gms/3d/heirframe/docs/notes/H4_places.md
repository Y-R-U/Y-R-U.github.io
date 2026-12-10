# H4 — more human places + Lock-in neighbours (Sandbox only)

Status: STARTED 2026-12-11. Agent: H4 builder.

## Plan / checklist
- [ ] Read docs (SANDBOX §2/§7/§9, HUMANS.md, MANAGER_STATE H3 review, H2/H3 notes, human code)
- [ ] T0a dialogue portraits for humans (lazy cached offscreen face render, both orientations)
- [ ] T0b Glasshouse camera closer/lower
- [ ] T0c Pell pale under corridor lights
- [ ] T0d meal beat: fade instead of teleport
- [ ] T0e mobile cap: low-tier/high-DPR limits animated humans + offscreen skip
- [ ] 1 Lock-in neighbours in Lullaby Rest corridor (2-3 pods, lines in bible) + rare corridor moments
- [ ] 2a place one (clinic) + humans + activity + hook
- [ ] 2b place two (bathhouse or gym) + humans + activity + hook
- [ ] 3 through-line mini-arc (3-4 beats), ignorable, no spoilers
- [ ] node tests for new pure logic; test.mjs green
- [ ] Story smoke: title -> Aurum 0 console errors
- [ ] fps per place (headless Metal uncapped), bytes per place
- [ ] contact sheet docs/notes/H4_places.jpg
- [ ] commits (explicit paths, "HEIRFRAME H4:")

## Log
- Decisions: places = **Rest Clinic** (corridor lift, open 08–18, Quietlight; body scan readout + walking bars) and
  **the Boiler Room** gym (Glasshouse back stairs; unlocks at Bram or Kesh tie 2; open 06–09 + 18–02; treadmill + pads).
  Arc "Pell stands up": Pell asks (3rd look, roof found) → Mari's spare coat → clinic tech: "his legs can take him" →
  bring the coat, he stands in his doorway for a minute. Pure: js/sim/humans.js arcNext/openAt/gymUnlocked/scanReport.
- DONE: pure sim + game_state humanArc/humanGym/humanScan + test 'H4 places' (46/0).
- DONE (untested): bust.js 'still' mode (p.img) + portrait.js p.img; js/game/humanface.js face cam (lazy, cached jpeg).
- NEXT: wire portraits + T0 fixes in humanside.js; then corridor neighbours; then js/world/humanplaces2.js clinic/gym.
- b4fea81d WIP commit: all code paths in (neighbours 2211 ajar / 2213 frosted, drone + washroom shuffler moments, lift →
  clinic, Glasshouse back stairs → gym, scan/physio/treadmill/lift beats, walkTo for activities, face-cam portraits,
  npc frustum cull + half-rate on phones). First flow run: 0 errors, all places load. Tuned gym brighter, clinic dimmer.
- NEXT: verify drone/shuffler visible, arc end-to-end, Glasshouse camera, Pell pale, portrait shots, perf, Story.
- Verified (scripts in scratchpad/h4: flow.mjs, arc.mjs, coat.mjs, views.mjs, pg.mjs, pc.mjs, exp.mjs, story.mjs):
  arc 0→1→2→3→4 end-to-end, 0 errors; coat binding fixed (apply after standing pose); slumped-head portraits use a lower
  camera; portrait-orientation camera tightened (distP 1.0, pitchP -12) for garden/clinic/gym. Story: aurum_plaza, 0 errs.
- Perf note: this machine's WindowServer/replayd load makes uncapped fps noisy (clinic same scene 100–222 between runs).
- HUMANS.md v2 + CREDITS note done. NEXT: perf numbers, sheet, final commit.
- Perf (headless Metal, vsync off, 915x412, high tier DPR 1.75): hall 126 (3 NPCs), clinic 138 (3), Glasshouse 120 (5),
  Boiler Room 146 (3); all 60 flat at the cap. Low tier (DPR 1): 177 / 161 / 202 / 226. Machine was noisy (one clinic
  run read 60-100; WindowServer at 80% CPU), the numbers above are the clean pass.
- Bytes: 0 new asset files. Code +56 kB raw (humanplaces2 19 kB, humanface 5 kB, humanside +21 kB, data +10 kB).
  New lazily cached garments first time you meet these people: corridor ~1.7 MB (long hair, shift gown, short04, singlet),
  clinic ~1.3 MB (hair_short01, singlet_briefs, + generator hair), gym ~1.2 MB (ponytail, dreads) after swapping shoes/
  underwear to already-cached items.
- Sheet docs/notes/H4_places.jpg. DONE except known issues (see final report).

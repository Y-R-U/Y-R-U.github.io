# Sandbox S3 — checkpoint

## DONE
- **Capsule polish.** Sandbox homes are a new builder, `js/world/capsule.js`; Story's Pod 4471 in home.js is untouched
  (`HOME` picks the builder, layout, env and ambience from `HOME.sandbox = { tier, look, clock }`, which game.js sets per session).
  The room is a cutaway with no south wall, hanging in its canyon. The window view is real shader geometry behind the back wall:
  near and far facades with alley gaps, sky, a hazy abyss, pipes, drones and a walkway (Stacks), or glass towers plus a monorail
  that passes every 26 s (Brightline). It parallaxes as you move. Day and night follow the sandbox clock (night 20:30 to 05:00,
  ramps either side) and drive the window-spill light colour. Lighting: 3 point lights (bed lamp, window spill, desk), additive
  floor light pools and emissive strips. About 73 draw calls and 45k tris at 60 fps in headless Metal.
- **Home camera** (`js/engine/camera.js`; every option is off by default, so the districts and Story don't change):
  `rig.bounds` (clamps the look point), `rig.anchor` (pulls it toward the room centre; `kp` sets a stronger pull in portrait),
  `rig.distScale`, `rig.pitchBias` (−14°), `rig.lookLift`. `sandbox.js` sets them when you enter home and clears them when you leave.
- **Upgrades.** `js/data/rooms.js` has 12 items in 8 slots (bed ×2, lights ×2, cradle, shelves, plant ×2, art ×2, rug, blinds)
  costing 45–520 cr. Only the highest level owned in each slot shows. Sim: `roomState`, `buyRoomItem`, saved in
  `sandbox.room.owned`. Buying rebuilds the room in place behind the open panel, so the item shows up at once.
- **Tiers.** Capsule: 40 cr a night. Stacks studio: Lv3, 450 cr deposit, 75 cr a night, rain on the glass. Brightline
  apartment: Lv6, 1,400 cr deposit, 140 cr a night. `moveRoom` takes the deposit once per tier (never again for a tier you
  have lived in) and refunds unused prepaid capsule nights at 40 cr each. Rent is charged per tier. `homeDistrict()` returns
  stacks or brightline; ⌂ Unlink counts hops from the home district. The HUD label and wake/rent/sleep text follow the tier.
  The Stacks hostel door only lets you in while home is in the Stacks.
- **Room terminal** (desk on the west wall, interactable `terminal`) opens the `room` panel (`js/ui/panel_room.js`):
  an Upgrades tab and a Letting tab. Letting offers preview (rebuilds home as that tier, keeping your items), move in, and back.
  Both orientations; portrait is one column.
- Tests: `node tools/sim/test.mjs` 34/34. The new test covers buy, persistence across a reload, level gate, deposit and refund,
  per-tier rent, a second move with no deposit, unlink hops, and S2-save migration. Story New Game still runs its intro cards
  and HIRA beats, and the Story Pod 4471 still builds with its family tree and codex.

## NEXT
- The Brightline view by day reads a little washed out next to the night view. It needs a pass on sky depth and tower contrast.
- Only the Lullaby door in the Stacks leads home. There is no door into the Brightline apartment from the district; use ⌂ Unlink.
- The letting kiosk exists only in the room. A street kiosk in the Stacks or Brightline could reuse `room:preview`/`room:move`.
- Items are cosmetic, and so is the cradle. Small perks (bed: a better rest buff; cradle: faster repair) could come with S4/S5.

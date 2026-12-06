# Sandbox S7 — checkpoint (room tiers 4–5 + letting agency)

## DONE
- Tier data: `loft` (Terraces, L10, 6,000 + 280/night) and `penthouse` (Aurum, L16, 18,000 + 520/night) in js/data/rooms.js.
- js/world/capsule_views.js: Terraces cliff view (shader cliffs, valley floor, two-stage waterfall + mist beside the balcony)
  and Aurum plaza view (gold plaza shader far below, the skyline statue at 0.14 scale, gilded towers, pods), sky with a sun
  that sets at 19:00 (`sunOf`), sunset bell tied to the clock.
- capsule.js: specs for both tiers, bed dais (split level), balcony, lounge + dining set, marble floor + walnut/gold walls
  for the penthouse, sunset floor patch, dusk-tinted spill light. ~85 calls / 62k tris landscape.

## IN PROGRESS
- Look tuning (day haze), letting agency kiosk, harness, tests.

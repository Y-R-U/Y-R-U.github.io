# Sandbox S12: room tiers 6–7 and Portside lane runs

## DONE
- **Task 0** (commit c08dbd2a):
  - Special contract cards (Crackdown, Voice Hunt, Quietlight / Rue) now show a gold `.cc-tag` instead of "Suits your …".
  - The compact 3-choice dialogue on short landscape now applies in both modes.
  - Story screenshots taken at 915×412 and 412×915.
- **Tier 6, Portside sky suite** (`skysuite`):
  - L24, 48,000 deposit, 950/night; home district is Portside.
  - Window: a cargo yard far below, cranes and freighters, a breakwater launch pad, and a shuttle launch every 50 s. By day it leaves a smoke plume; by night it is a glow trail. Spill light pulses at night, and cargo drones fly past.
  - Interior: steel I-beam mullions, a concrete wall, a departures holo board, a model shuttle on a plinth.
- **Tier 7, Starwell observatory** (`observatory`):
  - L28, 90,000 deposit, 1,600/night.
  - Needs `storyClear` (the Story save's `finale` flag). Until then the room terminal shows "Finish Story mode to open", and `moveRoom` returns `reason: 'story'`.
  - Brass dome ribs, an oculus, a tracking telescope (an interactable that also opens Look out), a star-chart floor.
  - The view looks out over a sea of clouds, with spires, a ringed planet and a Milky Way band. Nothing in it spoils the Story.
- Both tiers can be let: setup costs are 10,000 and 17,000 in `LET.setup`.
- **Gate harness** (`bots.mjs`, typical climber):
  - sky suite on day 34–38 (about 7.5 h of play);
  - observatory on day 51 (about 11 h) for a player who has finished Story; it never appears for one who has not.
- **Lane runs** (Portside cargo-lane time trial, sandbox only):
  - Files: `js/data/race.js`, sim functions `race*` in `game_state.js`, `js/game/race.js` runtime, `js/ui/panel_race.js`.
  - Entry: a kiosk "CARGO LANE RUNS" at (0, -37) with the orange **R** minimap pin.
  - Requires L18, no active contract, being in Portside. The fee is 10×1.09^(L-1), about 51 cr at L20.
  - The run: one lap through 8 gates (about 224 m, about 52 s for the base frame), a 3-2-1 countdown, the current and next gate as beacons, a timer meter, and an objective marker.
  - The best lap's ghost is replayed as a translucent cyan frame, recorded at 10 Hz and stored in the save.
  - Leaderboard: six NPC lap records from 44.7 s to 64.5 s.
  - Purse: the top four are paid 3.4 / 2.3 / 1.6 / 1.1 × the fee.
  - The run is scratched (fee lost) on leaving Portside, taking a contract, Unlinking or any non-free state, or on a lap over 3× ref. A lap under 0.6× ref is refused.
- **Harness** `tools/sim/race.mjs`: winning every run pays at most 0.51× hand-contract cr/min (median 0.38; hand pay is a 5-day rolling mean). The test asserts < 0.6.
- **Tests**: a new S12 test, and the S7 test updated to seven tiers. `node tools/sim/test.mjs`: 43/43.

## NEXT
- A 3D owner's plaque in venues.
- Icon-only inactive tabs that hide "Venue shares" (backlog, not started).
- Milky Way band is blocky up close (the hash grid shows); a smoother noise would help.
- The sky suite's daytime haze washes the yard out; it is strongest at dusk and night.
- Portrait: the shared contract/race meter overlaps the credits pill (existing meter layout).
- A Lane runs arena variant, or more circuits (Rust Yard, Terraces).

# Lane 9a: secrets, companions, titles

**Biggest finding: every dimension used to be played on the Ashfall Row map.** `main.js` built the city from `?zone` (default 1), so D2–D10 streets only appeared in test URLs. Fixed: a real save boots into `meta.zone`'s city; entering a new dimension saves, reloads with `?go=1` and starts the run (param stripped, clamped 1–10, cannot loop). Side effects: the Sanctum now stands in the current dimension's square (lane 9b's look to decide); on iPhone, audio stays silent after that reload until the next tap.

## Secrets (44): 4 × D1–D10, 2 Sanctum, 2 menus
Conditions: `stage N`, `relic`, `cleared` (this street beaten), `final` (Mimic broken), `count N` (found already), `quiet` (nothing within 8 m).

| where | object | place | condition | reward |
|---|---|---|---|---|
| D1 | The Ceremonial Sword | On a scorched wall in front of the cinema | – | item: The Ceremonial Blade |
| D1 | The Polished Drawers | In a back yard behind the high street | – | companion: The Scavenger |
| D1 | The Unburnt Tapestry | Hung in the memorial garden | – | title: Weaver |
| D1 | The Final Demand | Nailed to a lamp post on Cinder Lane | cleared | fight: The Debt Collector → legendary + title Debt-Free |
| D2 | The Clean Teacup | On a café table by the canal | – | skill: Undertow |
| D2 | The Dry Birdcage | In the drowned garden | – | companion: The Mending Wren |
| D2 | The Gilded Lifebuoy | Hung on the canal railings | – | item: The Gilded Lifebuoy |
| D2 | The Dry Shirt | On a washing line in a back yard | quiet | title: Dry Cleaned |
| D3 | The Warm Coffin | On the south pavement, outside the florists | – | fight: The Plus-One → legendary + title On the List |
| D3 | The Honest Jukebox | Outside the club on the high street | – | skill: Encore |
| D3 | The Sign With Your Name | Leaning against the club front | relic brokenRecord | title: Headliner |
| D3 | The Backwards Cat | On the pavement by the mansions | – | item: The Backwards Paw |
| D4 | The Moth Jar | In a back yard gone to seed | – | companion: The Shield Moth |
| D4 | The Perfect Rose | Behind the statue in the garden | – | item: The Perfect Rose |
| D4 | The Gnome Facing the Wall | Down the east alley | quiet | title: Green Fingers |
| D4 | The Rattling Packet | At the west crossroads | – | skill: Seed Bomb |
| D5 | The Board With Your Name | In the corner of the concourse | stage 4 | fight: The Ghost Guard → legendary + title Passenger |
| D5 | The Ticket Dated Today | At the west crossroads | – | item: The Return Ticket |
| D5 | The Ticking Watch | In the ice of a back yard | – | skill: Stopwatch |
| D5 | The Breathing Suitcase | Outside Left Luggage | – | companion: The Lantern Cat |
| D6 | The Punched Card | By the time office | – | title: Clocked In |
| D6 | The Cold Ingot | Among the slag heaps | – | item: The Cold Ingot |
| D6 | The Golden Ladle | On the east side street | – | skill: Molten Pour |
| D6 | The Spark in the Lamp | In the corner of the yard | quiet | companion: The Ember Wisp |
| D7 | The Polished Wheelchair | Outside A&E | – | fight: Matron, After Hours → legendary + title Lights Out |
| D7 | The Unbroken Window | Propped before the cathedral | – | title: Saint of Nothing |
| D7 | The Silent Hymn Book | Among the graves | – | skill: Vesper Hymn |
| D7 | The Upside-Down Candle | Down the east alley | – | item: The Upside-Down Candle |
| D8 | The Kennel | On the south pavement by the animal sheds | count 12 | companion: The Sniffer |
| D8 | The Bell That Rings Itself | In a back yard | – | fight: The Strongman’s Twin → legendary + title Ring the Bell |
| D8 | The Printed Fortune | Outside Madame Zola’s | – | title: Fortunate |
| D8 | The Glass Coconut | In the corner of the fairground square | – | item: The Glass Coconut |
| D9 | The Desk the Right Way Up | By the bank | – | skill: Audit |
| D9 | The Plant Growing Up | In the hanging garden | stage 3 | title: Right Way Up |
| D9 | The Briefcase of Dry Ink | In a back yard | – | item: The Red Pen |
| D9 | The Stamp: APPROVED | On the south pavement | – | fight: The Countersignatory → legendary + title Approved |
| D10 | The Child’s Crown | Beside the dais | – | item: The Child’s Crown |
| D10 | The Paper Bird | At the west crossroads | – | title: Unfolded |
| D10 | The Door in the Floor | In the sunken court | – | skill: Fold |
| D10 | Your Empty Chair | In a back court | final | title: Heir Apparent |
| sanctum | The Cold Brazier | At the edge of the Sanctum | – | item: The Cold Brazier’s Coal |
| sanctum | The Loose Flagstone | Before the seer’s stone | count 10 | companion: The Paper Crane |
| menu | The Patient Logo | On the title screen | – | title: Persistent |
| menu | The Darkness Setting | In the settings | – | item: The Dimmer Switch |

Mix: 12 never-rolled items, 11 titles, 6 secret mini-bosses (each a recoloured, tougher mini-boss with one borrowed move; drops a legendary + a title), 8 secret skills (12 skills in all, picked in pause → Skills), 7 companions. 9 are conditional.

**Play.** Within 2.2 m and inside the light: press F, click/tap the object itself (a capture listener on `#stage`, so the swing or stick never sees it), or tap the Examine button that shows only when near. No markers: each is an ordinary prop with one thing wrong, plus a 0.25 s glint every 9 s. Placement spirals from the hint to clear ground with nothing solid just south (the camera looks north); it joins the collider marked `secret`, which `W.crush` skips. Reveal: three-burst pixel shimmer, light flash, the object lifts and dissolves, a chime, and a non-blocking card (5.5 s or tap). A failed condition gives a one-line reason. Found ids live in `meta.secrets`; a new run starts with them spent. Menus: logo tapped 5×, Settings → "Let the dark in" at 100. Sanctum: click the blue brazier or the flagstone by the seer.

## Companions (one at a time; Codex → Companions, Sanctum only)
Beside the hero on the side it is not facing, so never hidden. Rat fetches pickups · Wren heals 3%/4 s under 80% life · Moth 15% shield every 12 s in a fight · Cat aura +1.2 m · Wisp homing burn spark each second · Sniffer (needs 12 found) whines louder as it nears an unfound secret within 14 m (`sniff` event) and edges towards it · Crane (needs 10 found) pins an anomaly every 5 s. No randomness; one part in the shared actor batch, so no extra draw calls (shots: 21–30 calls, ≤134k tris).

## Titles (32; Codex → Titles; only the worn one counts)
11 from secrets, 6 from secret bosses, 9 lieutenants, Mimic-Breaker, 5 achievements (Ascend, 5,000 kills, 10/25/all secrets). Bonuses 2–6%. The worn title shows in the Sanctum profile line. Migration: old saves keep wearing Mimic-Breaker, earned lieutenant titles are back-filled, the first Mimic clear auto-wears it. **Before, every owned title applied at once; now only the worn one does.** The curve is untouched; these are optional small buffs, flagged for Aaron.

## Code
data `secrets.js` `titles.js` `pets.js` `secretbosses.js`, secret uniques in `items_unique.js` (`SECRET_UNIQUE_IDS`, out of `UNIQUE_IDS`), 8 skills · world `js/world/secrets.js` · sim `secrets.js` `pets.js`, `interact` latch, `act {t:'secret'|'pet'}`, director pays `secretWon` and holds the street mini while a secret one is up · meta `claimSecret` (pays once) `checkTitles` `wearTitle` `wearPet`; new fields `title` `pets` `pet` `secretSkills` · render `secretmodels.js` (51 voxel models) `secretview.js`, bestiary recolours · ui `js/ui/secrets.js` (card, Examine, Codex) + Codex buttons in pause and the Sanctum bar · 5 sfx; events in `docs/EVENTS.md` · `?shot=secret|codex|pet`.

## Tests
`tools/secrets_test.mjs` (inside `test.mjs`: 290 ok, all pass; `lt_test` and `audio_node` pass). It covers: tables and mix; placement on 30 maps (clear, nav-reachable, inside the final light, ≤3 m from the hint); reach and light; paid once, survives save/load, spent next run; all six conditions both ways; all 6 secret bosses wake, use 2+ moves, die, drop and pay; all 7 companions finite, close, replay identically, each behaviour measured; worn-only titles and migration; every secret unique and skill changes a brawl. **Broken on purpose:** removing `claimSecret`'s once-guard made 3 checks FAIL; removing the relic check made 1 FAIL; both restored.
Real CDP input (both servers are now stopped): a mouse click on the teacup finds it and a click 300 px away does not; touch tap at 844×390; the Examine button by touch at 390×844; F key; a click wakes the Strongman's Twin. Real-save flow: logo ×5, D3 save boots the neon city, brazier click, wear a title, D3 entry has no reload, D4 entry reloads into the Overgrowth, slider, reload keeps everything; no page errors.
Improvement rounds: (1) pets moved out from behind the hero and scaled up; placement avoids occluded spots; the cathedral glass stands up. (2) lifebuoy moved out from under a jetty; Codex fluid grid for phones; touch tap no longer closes its own card; compact card on landscape; card drawn above the Sanctum pins.
Shots `docs/notes/shots/secrets_*`: in_place, reveal, click_mouse, click_touch, boss_wakes, sanctum_brazier, d4_arrival, codex_desktop, codex_phone_landscape, codex_phone_portrait, titles, companions, companions_pick.

## Weak
- D9 desk, D6 lamp and D3 coffin read poorly on dark kits; the models are quick voxel work and want an art pass.
- Shimmer particles are 1–2 texels; the flash reads more than the sparkle.
- Secret-boss twists are stats, colour and one move; no new attacks or lines. The legendary is a random roll, not themed.
- The Sniffer points at gated secrets too.
- Not played on a real phone.

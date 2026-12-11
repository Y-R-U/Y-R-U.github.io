# SPIRIT DOMAIN — design

Slug `gms/3d/spiritdomain`. A 3D top-down pixel-art action RPG. You are trapped in a pocket
dimension: a dead city, pitch dark, full of things that move wrong. The only light is the one you make.

## The original
Aaron's GameMaker game "Spirit Domain". Only its project manifest has been seen (no code, no art). It had: one room, a player with
a **slash** attack, walls, health bars, coins to spend, item pickups, a **help button**, and three enemies: the plain **Anomaly**,
the **Swift Anomaly** and the **Brute Anomaly**. Keep all of these recognisable: those three are the core enemies of Dimension 1 (and
return mutated later), the slash is the starting sword attack, and there is a help button.

## Aaron's brief (requirements — every line here must be true at the end)
- Three.js, 3D top-down, **pixel graphics that look fancy / AAA**. Style reference: `refs/style_ref.jpg`
  (chunky chibi characters, big heads, 1px dark outlines, rich warm-vs-blue palette, readable silhouettes).
- **Broken-down city, dark and ominous. He called this out as important.** Decorative shops (ice-cream
  parlour, supermarket...) burnt and partly collapsed.
- Much of the scenery breaks apart further when hit. Fire has a chance to set things burning.
- A small area around you is your spirit zone: bright, against a very dark world. Kills fill spirit energy; when
  full a button GLOWS; click it and the zone expands outward from its current edge. Camera zooms out to show it.
- The domain border is fancy clouds. Each dimension has an END; the first is easy enough to finish.
- 10 dimensions, each clearly harder, each with its own unique graphics, anomalies and boss. Level/prestige is
  needed at some point to get further. Finishing one gives a reward that affects the rest of the game.
- Anomalies look weird and unnatural, some with glitch movement. Bosses are much larger.
- Cho'roch is the master boss behind it all; every zone boss fights for him. Beating him at the end of 10 reveals
  he was a MIMIC anomaly (so the story can continue).
- Endless mode (looped graphics are fine).
- All RPG aspects: levels, stats, equipment screen, armour and swords (mostly from bosses, very rarely from normal
  mobs, also buyable), different effects, more/better upgrades, more items.
- A separate shop. One buyable means death restarts the current dimension rather than everything.
- Prestige that makes you more powerful.
- Save, synced to the account when logged in. Space top-right for the login icon.
- Hidden secrets in plain sight (ceremonial sword on a wall, fancy chest of drawers, a tapestry...). Click one for
  a special item / title / mini-boss / ability / helper. A grid of all of them; unfound ones are a black
  question mark. A good number of them.
- **Hero look (Aaron, 2026-12-12):** short BLACK hair, wearing a BLACK hooded cloak (hood up, face still visible) with a
  faint sparkle in the cloth, so the hair is mostly hidden. Gear changes go on top of this; the cloak slot recolours/reshapes it.
- **Controls (Aaron, 2026-12-12):** desktop SPACE = attack, E = expand (Shift = dash, mouse aims/clicks attack too).
  Mobile has a permanent EXPAND button that shows the spirit charge filling while not ready, and glows when ready.
- Desktop (WASD + arrows) is the focus, landscape. Mobile landscape AND portrait also supported: mostly transparent
  virtual joystick bottom-left, simple attack button right, a setting to swap sides. Fullscreen toggle icon.
- Optimised.

## Story
The city was pulled out of the world in one night and folded into a pocket with no outside. Cho'roch did it.
Whatever he touches forgets its own shape: those are the **anomalies**. You woke with a **wardlight**, a scrap of
domain that pushes the dark back. Expand it or be forgotten. Each dimension is one more folded district, held by a
lieutenant. Tone: spare, eerie, dry humour from the survivors. Short lines, never walls of text; all skippable.

## Core loop (one dimension, 8–14 min; dimension 1 is 6–8)
1. Arrive at the Anchor with a small claimed domain (radius 9 m). You also carry a small moving aura (5 m).
2. Fight anomalies coming out of the dark. Kills drop **spirit** (fills the orb), XP, coins, rarely gear.
3. Orb full → EXPAND glows → press → slow-mo, camera pulls out, a wave of light rolls outward, clouds recede,
   everything caught in it is knocked back / weak ones are purified, colour returns to the claimed streets.
4. Every expansion opens streets, shops, secrets, survivors, and provokes a stronger surge. An elite/mini-boss
   arrives mid-way.
5. Last expansion covers the district → the lieutenant arrives. Kill it → dimension purified → choose the **relic**
   (permanent) → Sanctum → next dimension.

Inside the domain: slow regen, +damage, spirit skills recharge faster. Outside in the **Murk**: allowed, better
loot, but Dread builds up and drains you if you linger. The world's outer edge is a solid towering cloud wall.

Standing still and kiting forever must both lose. See "survivors traps" in CONTRACT.md.

## Death
- Default: the domain collapses. You keep level, gear, coins, relics, secrets. You lose run boons and fall back to
  Dimension 1.
- **Soul Anchor** (shop consumable, stackable to 3; one free at the start): instead you restart the current
  dimension with the boons you entered it with.
- Expensive/ascension options soften it later (Deep Roots: begin at a later cleared dimension).

## Progression
- **Level** 1–100, persistent. Stats: Might (damage), Vigor (HP/armour), Spirit (energy, skill power, domain),
  Swift (speed, attack speed, crit). 3 points a level, with an auto-assign default and free respec at the Sanctum.
- **Boons** (run upgrades, pick 1 of 3 on level-up and from shrines): ≥ 45, five families (Blade, Ember, Frost,
  Storm, Ward), 4 tiers, with ≥ 10 cross-family fusions that visibly change how you fight.
- **Skills**: dash for everyone, plus 2 equippable active slots from ≥ 12 skills (some only from secrets).
- **Gear** slots: weapon, helm, chest, gloves, boots, cloak, ring, amulet. 6 rarities. Weapon classes with
  different swings: sword, greatsword, daggers, spear, hammer, scythe, staff. ≥ 60 base items, ≥ 30 uniques with
  real effects (not only +%), ≥ 6 sets. Worn gear is visible on the character.
- **Smith**: upgrade +1..+10, reroll an affix, salvage.
- **Relics**: one per dimension, permanent, each changes a rule.
- **Ascension** (prestige): unlocked after Dimension 3. Resets level, coins and dimension; keeps gear marked as
  bound, relics, secrets, titles. Grants Echoes to spend on a tree of ≥ 24 nodes, and a visible aura rank. Tuning
  target: a decent player needs the first ascension around Dimension 5–6.
- **Survivors** rescued in dimensions move to the Sanctum: Shopkeeper, Smith, Seer (ascension/respec), Archivist
  (codex), and colour characters. Simple quests per dimension (3 each).
- **Companions**: ≥ 6, mostly from secrets.
- **Titles**: ≥ 25, small bonus each.

## The ten dimensions
| # | Name | Look (unique kit per zone) | Lieutenant |
|---|---|---|---|
| 1 | Ashfall Row | burnt high street: ice-cream parlour, supermarket, cinema front, bus, embers, ash snow | **The Landlord** — a walking terraced house with a doorway mouth |
| 2 | The Drowned Quarter | flooded canals, sunken tram, jetties, hanging laundry, green-black water | **Mother Undertow** — drowned bell-diver with too many hoses |
| 3 | Neon Mortuary | dead nightlife: arcades, noodle bars, flickering signs, rain, wet reflections | **DJ Flatline** — a speaker stack with ribs |
| 4 | The Overgrowth | botanical garden and zoo eaten by fungus, spores, glasshouses | **The Gardener** — antlered, plants hands in the ground |
| 5 | Last Platform | frozen railway terminus, trains in ice, departure boards counting wrong | **The 00:00** — a train that unfolds legs |
| 6 | Slagworks | foundry, conveyor belts, molten channels, cranes | **Foreman Crucible** — pours himself |
| 7 | Saint Vesper's | hospital fused to a cathedral, wheelchairs, stained glass, candles | **Sister Suture** — stitched from the congregation |
| 8 | The Carnival That Stayed | big wheel, carousel, hall of mirrors, popcorn, bunting | **Ringmaster Nobody** — an empty costume, three shadows |
| 9 | Inverted Heights | finance towers hanging upside down, floating slabs, paper storm | **The Auditor** — counts your items against you |
| 10 | The Folded Throne | pieces of all nine folded into an impossible palace of black gold | **Cho'roch** → on death peels open: MIMIC |

≥ 4 anomaly types unique to each zone + shared ones that return recoloured/mutated. Elite modifiers (Glitched,
Burning, Splitting, Mirrored, Heavy, Haunted...).

Anomaly movement vocabulary: frame-skipping, teleport-stutter, moving only when unseen, walking backwards,
limbs lagging behind body, z-fighting duplicates, scale popping, moving on a grid, reversing time along their path.

## Secrets
≥ 40 (4 a zone) + some in the Sanctum and the menu. Always visible objects that are slightly *off* from their
surroundings. Tap/click when near. Never hinted by a marker; a late-game companion may sniff them.

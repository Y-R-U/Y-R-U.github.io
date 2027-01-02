# Tidebreak

Serve the site root over HTTP and open `/gms/3d/tidebreak/`. The game imports Three.js and the account component from the site. Device sound levels use `tidebreak.mix`. The default Auto soundtrack crossfades from Slipstream to Suncrest in Empire and back on exit. Settings can pin either track on this device via `tidebreak.soundtrack`. Only `tidebreak.v1` is synced.

## Course and equipment

A finished campaign win or loss increments the run count. Quitting from Settings leaves it unchanged. Saves predating the counter start at the number of known victories. Reset progress restores the practice course and keeps device audio preferences.

| Course | Gate pairs | Encounters |
| --- | ---: | --- |
| Completed runs 0–2 | 16 | Tide King |
| Completed runs 3 and above | 30 | Two rotating mini-bosses and a final boss |

Open the Armoury at base to check upcoming gate unlocks or inspect any model. Guard and Repeater gates are available immediately. Reaching a stage permanently adds its gates to eligible courses. Locked equipment slots give normal recruitment or power until then.

| Stage | New gate |
| --- | --- |
| 3 | Motorbike |
| 5 | Sun cannon |
| 7 | Jeep |
| 10 | Emberwing |
| 13 | Tank |
| 16 | Harpoon |
| 20 | Bulldozer |
| 24 | Arc rifle |
| 30 | Digger |
| 32 | Helicopter |
| 35 | Ice Angel |
| 40 | Flamethrower |
| 50 | Jet |
| 60 | Phoenix |
| 65 | Railgun |
| 75 | Ironwing stealth fighter |
| 80 | Siege Mech |
| 85 | Plasma cannon |
| 90 | Bloodwing |
| 100 | Rocket battery |
| 110 | Missile swarm |
| 125 | Acid Viper |
| 150 | Volt Wisp and Gravity gun |
| 175 | Sky Destroyer |
| 200 | Shield Turtle |
| 250 | Orbital laser |

Use the left lane to recruit and change equipment. The right lane increases weapon power and offers weapon or companion gates. Line up early to shoot numbered locks. A gate still showing a lock at the crossing gives no reward. Each run starts on foot with a carbine. Starting squad, HP and base power upgrades carry over.

The buttons at base show the next stat increase including island bonuses. Each Power purchase also adds 0.05 to special weapon multipliers before gear bonuses and 15% of the original value to normal power gates. Each Squad purchase adds 0.01 to vehicle multipliers. Each HP purchase adds 5% of the original health pickup value.

Unlocked weapon gates and gold gates show the immediate change in power per soldier with current gear. A weapon replaces the existing weapon while keeping the stronger multiplier. If needed it adds enough base power to beat one single-value gold gate by 10%. Larger multi-value gates can still be stronger. Gate previews update with each pickup. These are the starting values.

| Gate pair | Reward | What changes |
| --- | --- | --- |
| 4 | Guard | Plating, +45 HP and 25% less damage. Armour persists through vehicle changes. |
| 6 and 13 | Repeater, Sun cannon | Replace weapon multiplier with ×1.6 or ×2.5. |
| 9 and 15 | Motorbike, Jeep | Faster steering or extra HP. |
| 11 and 21 | Emberwing | Fireball support. A second pickup grants 30 HP. |
| 17 and 23 | Harpoon, Arc rifle | ×2.95 pierces locks or ×3.4 chains to three extra enemies. |
| 18 and 22 | Tank, Bulldozer | More HP or protection from infantry contact. |
| 25 and 28 | Digger, Jet | Salvage 25 coins or take flight and evade infantry. |
| 29 and 30 | Ironwing, Rocket battery | Evade infantry with ×2.25 power or fire volleys of rockets with ×2.5 power. |

Advanced right gates offer sustained fire on row 10, piercing shots on 16, plasma splash on 20, missiles on 25, gravity on 27 and an orbital strike every eight volleys on 29.

Right-side companion gates add pets to the current squad. Each pet can be collected once per run. Duplicates give a health pickup. Volt Wisp and Shield Turtle occupy rows 3 and 7. Ice Angel freezes approaching enemies for 1.2 seconds from row 8. Phoenix burns the road from row 14. Bloodwing drains life from row 19 and Acid Viper poisons enemies from row 24.

Vehicle power multipliers replace the previous vehicle bonus and stack with the weapon. Each campaign mini-boss defeated adds 25 coins to the result, including a loss. Breakjaw aims a single charge. Broadside targets mirrored lanes. Move to the centre between shots. Ironclaw attacks the edges from stage 7 and Stormcoil attacks the centre from stage 8. Their appearances rotate across four stages. Faster guards run past the final boss. Milestones at stages 10, 20, 30 and 40 feature the Kraken, Iron Colossus, Storm Dragon and Necromancer, repeating every 40 stages. They also appear on even stages from 16. Open Armoury → Bosses to preview their attacks and models.

## Checks

- Run `node --test *.test.mjs` from this folder.
- In a fresh browser profile finish three runs, reload, and check both red diamonds. Finish another run and confirm they remain. Check reset cancellation, then confirm reset in that disposable profile.
- The viewer reports geometry counts and measured frame rate. Above 100 soldiers it uses the game's reduced-detail ranks. Live combat simulates the front fighters individually and renders reserve ranks in batches.

## Suncrest Isle

Finish all three practice runs, then win three full runs to unlock Build Empire. Wins can be separated by losses. Quitting does not count. Older saves with an island keep access. For other old saves, up to three past wins may have been in practice, so only wins beyond the third are guaranteed full wins.

The island costs 600 coins. Each expansion raises the ruler level by one and adds 10% land area. Expansion costs begin at 660 and grow by 18%. The map fits the coastline to the screen. About shows the actual hectares, population, income and castle size.

- Fund a forester at island level 1. At level 2 found a village and fund the market.
- The settlement gains 9% area per upgrade. Town, city, capital and metropolis unlock at settlement levels 4, 7, 10 and 13.
- The sawmill needs a forester and settlement level 2. Shipyard, foundry and castle require larger settlements. The castle requires island level 8 and a city.
- Build a Bakery at island level 3 with a Market, then a Blacksmith at level 4 with a Sawmill. Each matched level adds 20% of one partner level’s base tax. Both workshops gain model details at levels 2 and 3.
- Collect taxes for eight hours by default, plus two hours per Bank level (Settlement, island 9 and City) into the same wallet as run rewards. Purchases settle elapsed time at the old tax rate. The clock and save are client-side.
- Open Market for a trading stall, Bakery for a miller, and Shipyard for a merchant fleet. Each Castle level adds space for a Treasury or Gardens upgrade. Preview shows an upgrade before payment.
- Five animated characters and three moving ships are the visual limits. The island renders at about 15 frames per second while active with motion enabled. More levels still increase population and taxes.

The Forester opens a Quarry at island level 6 and a Gold mine at 8. At 11 the Blacksmith can fund a Jewel cutter. Pair mine levels with the quarry and jewel cutters with the mine for extra hourly taxes.

## Outer Isles

Build the Shipyard, then buy Harvest Key, Clover Cay and Reef Point at levels 6, 8 and 10. Each level of farms, livestock and fisheries paired with a matching level of restaurants on Spice Bay (12) adds 190 coins per hour before tax bonuses.

## Unlimited upgrades

The About screen links to six projects. Once a project unlocks, further upgrades require only coins. Each new level adds one percentage point. At current level n the next price equals the starting price times (1 + 0.12n + 0.01n²).

| Site | Parent | Island | Starting price | Effect |
| --- | --- | ---: | ---: | --- |
| Academy | Settlement | 9 | 9,000 | Starting squad and recruits |
| Infirmary | Settlement | 10 | 10,000 | Base HP and health pickups |
| Arsenal | Foundry | 11 | 11,000 | Starting power and power pickups |
| Exchange | Market | 12 | 12,000 | Normal tax income |
| Customs | Shipyard | 13 | 13,000 | Normal tax income |
| Research lab | Foundry | 14 | 15,500 | Gold gate power |

Academy fractions contribute to volley damage immediately. Only whole soldiers appear on the road. Exchange and Customs bonuses add together and exclude lighthouse rewards. Stormtide loan squads have fixed upgrades.

## Armoury shop

Spend coins once and switch each variant on or off for free. The Rescue bike costs 520 at stage 4 and adds 30 HP at the bike gate. The Barbed harpoon costs 1,250 at stage 17 and adds 8% to Harpoon damage. Previous Harpoon purchases retain access to that gate.

The Exotic Pet Store requires island level 10, settlement level 7 and market level 3. Build it for 6,000 coins to unlock Volt Wisp (20,000). Upgrade at island levels 12 and 14 to unlock Shield Turtle (40,000). The Armoury shop links to the building. Existing owners keep their purchases. Both animate at home. Choose one starter until additional slots unlock. Each owned reserve pet has a 40% chance of appearing in an ordinary power slot until its normal stage unlock. The event loan squad stays separate.

## Stormtide

After practice, Special events opens a monthly challenge with a fixed loan squad against both new bosses and the King. Three victories unlock three choices. Each prize can be picked once each calendar month (UTC). Losses cost nothing. A pending choice stays in the save even across a month boundary. Campaign coins, stage, runs and Empire win requirements are separate.

Storm Guard replaces the Guard pickup with 60 HP and the Tempest cannon replaces Sun cannon power with ×2.7. The lighthouse adds 100 coins per hour after buying land. Every duplicate adds 2 percentage points to that item. Each complete trio adds 10 percentage points to all three themed rewards. Incomplete collections carry over. Two full collections give +20% set and +2% individual, yielding 73.2 HP, ×3.294 and 122 coins per hour. A different event uses its own collection. Timing and rewards use the game save and device clock.

Run `node --test *.test.mjs` for course, unlock, cost and tax checks.

[Combat timings and lane comparisons](BALANCE.md) include the upgrade budget and replay instructions.

## Pet sanctuary and regions

Armoury → Pets opens the island projects for pet training. The sanctuary at island 12 adds 4% per skill level up to 40%. Rare, Epic and Legendary crowns appear at levels 3, 6 and 10. The hatchery at 16 converts a pair of Rare or better companions into a starter of the first species, leaving both parents available. Buy Twin lodges at 18 and the Sky tower at 22 for a second and third starter. The Exotic Pet Store is required for these projects. Loan squads ignore training.

After Suncrest, the campaign visits Palm Keys, Cinder Strait, Frost Sound, Golden Narrows and Neon Reach in ten-stage chapters. The cycle repeats from stage 61. Regional terrain shares the renderer and keeps one landmark strip in memory.

## Challenges and seasonal rewards

Special events → Challenges opens after practice. Boss Rush pays 100 coins per boss and 300 extra for all five. Endless Survival pays 135 per completed wave. Clear the rush and survive eight waves to earn Aurora Emberwing as a permanent starter option with 10% more fireball damage. Select it in Armoury → Pets. Daily and weekly missions count completed campaign runs only, reset in UTC and pay once per objective.

Halloween runs throughout October against the Necromancer. Christmas runs throughout December against the Storm Dragon. Each has three prizes and a separate collection. Each army prize adds 25 starting HP, each weapon adds 5% to the Repeater multiplier and each building pays 100 coins per hour after buying land. These amounts grow with repeats and sets. Previews are available all year.

After stage 15 the Tide King adopts a local attack in each new region. The Reef King changes sides, Cinder marks a wider zone, Frost targets the centre, Dune attacks faster and Neon scans across three lanes. The four milestone opponents keep their own attacks.

## Island guild and sanctuary

Open Build Empire → Guild for trade and decorations. Build a trade fleet at the Shipyard to start production. Existing fleets start when first opening the Guild or funding another project. A Forester produces 12 timber per level each hour, a Quarry 8 stone, a Farm 10 grain and a Jewel cutter 4 gems. Each store holds 24 hours of its current output. The first three fleet levels each provide one ship. Loaded vessels leave the island and return with cargo when their timer ends. Unload to collect coins. Device time determines readiness, just as it does for taxes.

| Route | Cargo | Minutes | Coins |
| --- | --- | ---: | ---: |
| Harbour ferry | 2 timber | 10 | 240 |
| Citadel run | 4 timber, 4 stone | 30 | 1,100 |
| Spice convoy | 10 grain, 6 stone | 60 | 2,900 |
| Crown passage | 16 timber, 16 grain, 8 gems | 120 | 8,100 |

Select Decorate for three castle designs, lanterns, cherry trees and the guardian statue. A purchased style stays in your inventory. Toggle individual decorations or switch roofs for free. Hide pins to watch residents shopping, fishing, working the fields and forging.

Select Sanctuary on the island map to preview and build the four pet facilities. Training and breeding share their progress with Armoury → Pets.

## Awards and combat changes

Special events → Awards holds nine permanent medals and a repeating seven-day supply track after practice. Claims use UTC days. Missing days preserves the next reward. Campaign bosses change attacks at half HP from stage 16. The helicopter unlocks at 32, Siege Mech at 80 and Sky Destroyer at 175. See BALANCE.md for combat replays.

Battery saver in Settings caps the rendering resolution at one physical pixel per CSS pixel. It keeps the same soldiers and game rules. This setting is local to the device.

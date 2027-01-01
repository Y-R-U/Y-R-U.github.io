# Tidebreak

Serve the site root over HTTP and open `/gms/3d/tidebreak/`. The game imports Three.js and the account component from the site. Device sound levels use `tidebreak.mix`. The default Auto soundtrack crossfades from Slipstream to Suncrest in Empire and back on exit. Settings can pin either track on this device via `tidebreak.soundtrack`. Only `tidebreak.v1` is synced.

## Course and equipment

A finished win or loss increments the run count. Quitting from Settings leaves it unchanged. Saves predating the counter start at the number of known victories. Reset progress restores the practice course and keeps device audio preferences.

| Course | Gate pairs | Encounters |
| --- | ---: | --- |
| Completed runs 0–2 | 16 | Tide King |
| Completed runs 3 and above | 30 | Breakjaw, Broadside, Tide King |

Open the Armoury at base to check upcoming gate unlocks or inspect any model. Guard and Repeater gates are available immediately. Reaching a stage permanently adds its gates to eligible courses. Locked equipment slots give normal recruitment or power until then.

| Stage | New gate |
| --- | --- |
| 2 | Motorbike |
| 3 | Sun cannon |
| 4 | Jeep |
| 5 | Emberwing |
| 6 | Tank |
| 8 | Bulldozer |
| 10 | Digger |
| 12 | Jet |

Use the left lane to recruit and change equipment. The right lane increases weapon power and offers weapon or companion gates. Line up early to shoot numbered locks. A gate still showing a lock at the crossing gives no reward. Each run starts on foot with a carbine. Starting squad, HP and base power upgrades carry over.

| Gate pair | Reward | What changes |
| --- | --- | --- |
| 4 | Guard | Plating, +45 HP and 25% less damage. Armour persists through vehicle changes. |
| 6 and 13 | Repeater, Sun cannon | Replace weapon multiplier with ×1.6 or ×2.5. |
| 9 and 15 | Motorbike, Jeep | Faster steering or extra HP. |
| 11 and 21 | Emberwing | Fireball support. A second pickup grants 30 HP. |
| 18 and 22 | Tank, Bulldozer | More HP or protection from infantry contact. |
| 25 and 28 | Digger, Jet | Salvage 25 coins or take flight and evade infantry. |

Vehicle power multipliers replace the previous vehicle bonus and stack with the weapon. Each mini-boss defeated adds 25 coins to the result, including a loss. Breakjaw aims a single charge. Broadside targets mirrored lanes. Move to the centre between shots. When the King arrives, his faster guards run past him before the final duel.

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
- Collect taxes for up to eight hours into the same wallet as run rewards. Purchases settle elapsed time at the old tax rate. The clock and save are client-side.
- Special Events is an empty schedule until a live event is added.

Run `node --test *.test.mjs` for course, unlock, cost and tax checks.

[Combat timings and lane comparisons](BALANCE.md) include the upgrade budget and replay instructions.

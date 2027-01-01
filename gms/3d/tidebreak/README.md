# Tidebreak

Serve the site root over HTTP and open `/gms/3d/tidebreak/`. The game imports Three.js and the account component from the site. Device sound levels use `tidebreak.mix`. Only `tidebreak.v1` is synced.

## Course and equipment

A finished win or loss increments the run count. Quitting from Settings leaves it unchanged. Saves predating the counter start at the number of known victories. Reset progress restores the practice course and keeps device audio preferences.

| Course | Gate pairs | Encounters |
| --- | ---: | --- |
| Completed runs 0–2 | 16 | Tide King |
| Completed runs 3 and above | 30 | Breakjaw, Broadside, Tide King |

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

- Run `node --test course.test.mjs` from this folder.
- In a fresh browser profile finish three runs, reload, and check both red diamonds. Finish another run and confirm they remain. Check reset cancellation, then confirm reset in that disposable profile.
- The viewer reports geometry counts and measured frame rate. Above 100 soldiers it uses the game's reduced-detail ranks. Live combat simulates the front fighters individually and renders reserve ranks in batches.

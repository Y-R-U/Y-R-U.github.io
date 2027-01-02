# Tidebreak combat timings

Run `node simulate.mjs` here to replay the lane and upgrade comparisons. The browser and simulation use the same combat code. The simulation skips rendering and sound. These are scripted game times at 60 Hz, from deployment to the killing hit, excluding pauses and the result animation. These timings exclude rendering delays and cannot predict human win rates.

## First attempt

The King enters at 27.9 seconds. On these routes the guard clears and the first hit lands at 33.8 seconds. L means the left gate and R the right. Repeat the pattern until the last row. The player starts moving to the next lane immediately after each gate, then dodges the final boss's attacks about 0.38 seconds after the warning.

| Gate pattern | Seconds | Result |
| --- | ---: | --- |
| L | 46.35 | 5,394 boss HP left |
| LLLR | 43.43 | 2,331 boss HP left |
| LR | 43.02 | Win with 14 HP |
| RL | 46.35 | 966 boss HP left |
| RRRL | 45.73 | Win with 15 HP |
| R | 43.43 | 5,160 boss HP left |
| LLRLRRRLLLRLRRLR | 43.70 | Win with 64 HP |

Alternating from the left takes the Repeater but skips Guard. Starting on the right does the reverse. The last route takes both. Starting at stage 3 it also grabs the Motorbike, and at stage 5 it adds the Sun cannon. Before each unlock, ordinary recruitment and power gates fill those slots.

## What the first 345 coins buy

Stage 2 on the short course has 14,000 boss HP. Using the last route above, the results change with the same steering and different purchases. Levels below are purchases above the starting values.

| Squad / HP / Power | Total spent | Seconds | Result |
| --- | ---: | ---: | --- |
| 0 / 0 / 0 | 0 | 46.35 | 5,949 boss HP left |
| 1 / 1 / 1 | 120 | 47.48 | 2,154 boss HP left |
| 3 / 0 / 0 | 210 | 46.35 | 3,534 boss HP left |
| 0 / 3 / 0 | 210 | 49.75 | 3,773 boss HP left |
| 0 / 0 / 3 | 210 | 46.35 | 307 boss HP left |
| 2 / 1 / 2 | 260 | 46.25 | Win with 30 HP |
| 1 / 1 / 3 | 290 | 45.40 | Win with 50 HP |

Each Power purchase adds 0.5 starting power, 15% of the original gold gate value and 0.05 to weapon multipliers before item bonuses. Squad adds one soldier and 0.01 to vehicle multipliers. HP adds 25 and raises health pickups by 5% of their base values. Boss health depends on stage and course length, independent of purchases.

## A winning progression

Use the last route in the first table. On the long course append LLLRRLLLRRRLRR. This selects equal numbers of left and right gates overall. There is no special evasive action for the mini-bosses. It assumes consecutive victories, no taxes and no spending outside combat upgrades. The first three completed attempts are always short, even after a loss. Later retries of stages 1–3 have separate long-course tuning.

| Stage | Squad / HP / Power | Cumulative cost | Seconds | HP left | Coins earned this run |
| --- | --- | ---: | ---: | ---: | ---: |
| 1 | 0 / 0 / 0 | 0 | 43.70 | 64 | 345 |
| 2 | 2 / 1 / 2 | 260 | 46.25 | 30 | 390 |
| 3 | 3 / 2 / 3 | 530 | 47.43 | 29 | 435 |
| 4 | 3 / 3 / 4 | 760 | 70.90 | 25 | 770 |
| 5 | 4 / 4 / 5 | 1,180 | 71.92 | 28 | 815 |
| 6 | 5 / 5 / 6 | 1,690 | 73.12 | 27 | 860 |
| 7 | 6 / 6 / 7 | 2,290 | 75.67 | 37 | 905 |
| 8 | 7 / 7 / 8 | 2,980 | 77.02 | 36 | 950 |
| 9 | 8 / 8 / 9 | 3,760 | 78.22 | 33 | 995 |
| 10 | 9 / 9 / 10 | 4,630 | 81.27 | 35 | 1,040 |
| 11 | 9 / 9 / 10 | 4,630 | 76.17 | 98 | 1,085 |
| 12 | 9 / 9 / 10 | 4,630 | 71.42 | 163 | 1,130 |
| 13 | 9 / 9 / 10 | 4,630 | 65.80 | 328 | 1,175 |
| 14 | 9 / 9 / 10 | 4,630 | 61.22 | 397 | 1,220 |
| 15 | 9 / 9 / 10 | 4,630 | 56.97 | 457 | 1,265 |

If the first three attempts include losses, the same upgrades and long route beat stages 1, 2 and 3 in 67.17, 69.03 and 69.88 seconds with 41, 23 and 23 HP left respectively.

From stages 11–15 the King loses 150,000 HP per stage, enemy strength falls and the march speeds up. Ordinary boss HP then stays at 590,000 while payouts keep rising. All 30 gate pairs and both mini-bosses remain.

## Mixed encounters and late weapons

From stage 7 the encounter pairs rotate every four stages. Ironclaw and Broadside come first, followed by Breakjaw and Stormcoil, then Ironclaw and Stormcoil, then the original pair. Ironclaw pinches both edges for 20 damage and Stormcoil shocks the central strip for 24. Both have the same 1.55 second warning as the original encounters.

The Harpoon becomes available at stage 16 and passes through locks to hit enemies. The Arc rifle arrives at stage 24 and chains to three extra troops even while breaking a lock. Picking either weapon costs a recruitment opportunity. Holding the Sun cannon remains viable.

| Stage 24 route | Squad | Final gun | Seconds | HP left |
| --- | ---: | --- | ---: | ---: |
| Original route | 31 | Sun cannon | 56.97 | 459 |
| Right at row 17 | 28 | Harpoon | 56.62 | 468 |
| Right at row 23 | 28 | Arc rifle | 55.43 | 496 |
| Right at both | 25 | Arc rifle | 56.62 | 468 |

These runs use the same 9 / 9 / 10 purchases. Taking both weapons sacrifices three more recruits and gives the Kraken more time to attack. The table excludes any store or event bonuses.

## Shuffled lane orders

Each cell counts wins out of 120 seeded shuffles with the purchases above. The 30-row course alternates rounding up and down for the 75% splits. The simulation still hits gates on time and dodges the final boss. A player who misses gates or warnings should expect different results.

| Stage | Mostly left | Equal | Mostly right |
| --- | ---: | ---: | ---: |
| 1 | 19 | 65 | 11 |
| 2 | 3 | 25 | 9 |
| 3 | 3 | 15 | 0 |
| 4 | 0 | 19 | 0 |
| 10 | 0 | 14 | 1 |
| 15 | 43 | 93 | 98 |

## Companions and long-term progression

The right lane offers Emberwing at stage 10, Ice Angel at 35, Phoenix at 60, Bloodwing at 90, Acid Viper at 125, Volt Wisp at 150 and Shield Turtle at 200. They travel together and benefit from the same weapon upgrades. A duplicate pet grants a health pickup worth 30 HP before scaling. Ice Angel pauses enemy advances for 1.2 seconds. Phoenix burns the road. Bloodwing heals during combat. Acid Viper increases damage by 20% during its poison window.

A purchased Volt Wisp or Shield Turtle can join at deployment. One can start by default. Twin lodges and the Sky tower raise capacity to two and three respectively. Each owned reserve pet below its normal unlock has an independent 40% chance per run to appear at a bonus gate in place of ordinary right-lane power. The Stormtide trial keeps its original stage 9 loan course and boss, excluding shop pets and bonus gates.

The stage 200 route `LLRLRRRRLLRLRRLRLLRRRRLRRRRLLL` collects all seven companions and ends on the Rocket battery. At 60 Hz it wins in 58.48 seconds with 623 HP left and earns 9,590 coins. The same 9 / 9 / 10 upgrades cost 4,630 coins total. No purchases from the shop or island are required. This route also passes at 30 and 120 Hz.

## Milestone fights

Every tenth stage cycles through the four challengers. Every milestone retains both mini-bosses and limits each volley to one fourteenth of the final boss's starting HP. The first milestone keeps stage 10's tuned 1,340,000 HP. Later milestones use 708,000 HP, 20% above the normal course. Even stages from 16 onward also draw from the challengers. The Tide King and regional regents cover odd campaign stages. Stormtide retains the original Tide King.

| Stage | Boss | Attack | Seconds | HP left |
| --- | --- | --- | ---: | ---: |
| 10 | Kraken | Alternating half-road slams | 81.27 | 35 |
| 20 | Iron Colossus | Break the armour to reduce hammer damage from 38 to 18 | 61.03 | 362 |
| 30 | Storm Dragon | Three lightning strikes in sequence, then reverse | 59.00 | 410 |
| 40 | Necromancer | Nine guards rise, then eighteen in phase two | 61.22 | 357 |

The table uses the same balanced route and 9 / 9 / 10 purchases, without island buffs. Iron Colossus armour covers the first 25% of total HP. It takes 60% of normal damage until that layer breaks. Campaign gold gates gain a further 1% of their upgraded value per laboratory level.

## Phase two

Starting at campaign stage 16, the final boss changes attacks at half HP. A volley crossing that threshold stops at 50%. The old warning is cancelled and the player gets 1.25 seconds to react. Damage is capped at one eighteenth of total HP per volley until that first new strike resolves. Two overlapping warnings deal at most one hit. Event and challenge fights retain their original attacks.

| Boss | Move | Response |
| --- | --- | --- |
| Kraken | Tidal crush | Stay between both tentacles in the centre. |
| King or regent | Twin siege | Cross to the open side when the centre and your side light up. |
| Iron Colossus | Fault line | Leave the centre, then dodge the hammer aimed at your new position. |
| Storm Dragon | Thunder cage | Move between the edge strikes, then escape the centre burst. |
| Necromancer | Drowned legion | Cross to the safe side and clear two ranks of guards after each curse. |

The hammer and centre burst give 0.85 seconds of follow-up warning. The replay waits 0.38 seconds after each warning before selecting a clear destination among left, centre and right. At 60 Hz the first phase changes occurred at 51.87 seconds on stages 16 and 17, 54.92 on stage 20, 52.88 on stage 30 and 53.57 on stage 40.

## Late vehicles

| Left gate | Stage | Vehicle | Base multiplier | Ability |
| --- | ---: | --- | ---: | --- |
| 20 | 32 | Helicopter | ×1.55 | Fast steering and immunity to infantry contact |
| 23 | 80 | Siege Mech | ×1.6 | Shockwave on pickup and every 2.04 seconds, reaching eight units ahead |
| 26 | 175 | Sky Destroyer | ×1.85 | Flight and 1.5 seconds of shielding every four seconds |

The Destroyer and Shield Turtle share a single half-damage shield. A new pulse keeps the longer duration. The Mech clears nearby infantry and adds 25% of a volley against nearby bosses during each 0.55-second shockwave.

## Advanced weapon gates

Each new weapon uses a fixed right-lane gate. The original Repeater, Sun cannon, Harpoon and Arc rifle remain on their original rows. Taking a lower-tier weapon later switches its effect and preserves the higher multiplier, with the minimum power bonus still applied. The loan event uses the original four weapons.

| Weapon | Unlock stage | Row | Base multiplier | Effect |
| --- | ---: | ---: | ---: | --- |
| Flamethrower | 40 | 10 | ×3.8 | Maintains road fire for 0.85 seconds after each volley |
| Railgun | 65 | 16 | ×4.2 | Full damage through locks and every guard |
| Plasma cannon | 85 | 20 | ×4.6 | Splash damage within 2.4 units of the first guard |
| Missiles | 110 | 25 | ×5 | Up to four independent targets |
| Gravity gun | 150 | 27 | ×5.4 | Draws troops into the middle of the road |
| Orbital laser | 250 | 29 | ×6 | Every eighth volley deals quadruple damage |

At stage 250, the simulation takes a single weapon and picks the left side at all other weapon gates. The other choices match the balanced route. Squad sizes differ because some weapon gates face vehicle upgrades and others face recruitment. Each test uses levels 9 / 9 / 10 and no island or shop purchases.

| Weapon | Squad | Seconds | HP left |
| --- | ---: | ---: | ---: |
| Flamethrower | 32 | 59.52 | 448 |
| Railgun | 32 | 58.83 | 447 |
| Plasma cannon | 35 | 57.13 | 475 |
| Missiles | 35 | 56.28 | 488 |
| Gravity gun | 31 | 56.62 | 480 |
| Orbital laser | 35 | 54.23 | 527 |

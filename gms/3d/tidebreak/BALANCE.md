# Tidebreak combat timings

Run `node simulate.mjs` here to replay the lane and upgrade comparisons. The browser and simulation use the same combat code. The simulation skips rendering and sound. These are scripted game times at 60 Hz, from deployment to the killing hit, excluding pauses and the result animation. These timings exclude rendering delays and cannot predict human win rates.

## First attempt

The King enters at 27.9 seconds. On these routes the guard clears and the first hit lands at 33.8 seconds. L means the left gate and R the right. Repeat the pattern until the last row. The player starts moving to the next lane immediately after each gate, then dodges the King's attacks about 0.38 seconds after the warning.

| Gate pattern | Seconds | Result |
| --- | ---: | --- |
| L | 46.35 | 5,394 boss HP left |
| LLLR | 43.43 | 2,331 boss HP left |
| LR | 43.02 | Win with 14 HP |
| RL | 46.35 | 966 boss HP left |
| RRRL | 45.73 | Win with 15 HP |
| R | 43.43 | 5,160 boss HP left |
| LLRLRRRLLLRLRRLR | 43.70 | Win with 64 HP |

Alternating from the left takes the Repeater but skips Guard. Starting on the right does the reverse. The last route takes both. Starting at stage 2 it also grabs the Motorbike, and at stage 3 it adds the Sun cannon. Before each unlock, ordinary recruitment and power gates fill those slots.

## What the first 345 coins buy

Stage 2 on the short course has 14,700 boss HP. Using the last route above, the results change with the same steering and different purchases. Levels below are purchases above the starting values.

| Squad / HP / Power | Total spent | Seconds | Result |
| --- | ---: | ---: | --- |
| 0 / 0 / 0 | 0 | 46.35 | 6,368 boss HP left |
| 1 / 1 / 1 | 120 | 47.48 | 2,208 boss HP left |
| 3 / 0 / 0 | 210 | 46.35 | 3,300 boss HP left |
| 0 / 3 / 0 | 210 | 49.75 | 4,115 boss HP left |
| 0 / 0 / 3 | 210 | 46.35 | 528 boss HP left |
| 2 / 1 / 2 | 260 | 46.08 | Win with 34 HP |
| 1 / 1 / 3 | 290 | 45.40 | Win with 50 HP |

Each Power purchase adds 0.5 starting power, 15% of the original gold gate value and 0.05 to weapon multipliers before item bonuses. Squad adds one soldier and 0.01 to vehicle multipliers. HP adds 25 and raises health pickups by 5% of their base values. Boss health depends on stage and course length, independent of purchases.

## A winning progression

Use the last route in the first table. On the long course append LLLRRLLLRRRLRR. This selects equal numbers of left and right gates overall. There is no special evasive action for the mini-bosses. It assumes consecutive victories, no taxes and no spending outside combat upgrades. The first three completed attempts are always short, even after a loss. Later retries of stages 1–3 have separate long-course tuning.

| Stage | Squad / HP / Power | Cumulative cost | Seconds | HP left | Coins earned this run |
| --- | --- | ---: | ---: | ---: | ---: |
| 1 | 0 / 0 / 0 | 0 | 43.70 | 64 | 345 |
| 2 | 2 / 1 / 2 | 260 | 46.08 | 34 | 390 |
| 3 | 3 / 2 / 3 | 530 | 46.93 | 41 | 435 |
| 4 | 3 / 3 / 4 | 760 | 72.08 | 39 | 770 |
| 5 | 4 / 4 / 5 | 1,180 | 74.82 | 38 | 815 |
| 6 | 5 / 5 / 6 | 1,690 | 78.72 | 44 | 860 |
| 7 | 6 / 6 / 7 | 2,290 | 80.25 | 38 | 905 |
| 8 | 7 / 7 / 8 | 2,980 | 81.43 | 44 | 950 |
| 9 | 8 / 8 / 9 | 3,760 | 82.47 | 50 | 995 |
| 10 | 9 / 9 / 10 | 4,630 | 84.50 | 37 | 1,040 |
| 11 | 9 / 9 / 10 | 4,630 | 78.88 | 113 | 1,085 |
| 12 | 9 / 9 / 10 | 4,630 | 70.57 | 263 | 1,130 |
| 13 | 9 / 9 / 10 | 4,630 | 65.80 | 328 | 1,175 |
| 14 | 9 / 9 / 10 | 4,630 | 61.22 | 397 | 1,220 |
| 15 | 9 / 9 / 10 | 4,630 | 56.78 | 461 | 1,265 |

If the first three attempts include losses, the same upgrades and long route beat stages 1, 2 and 3 in 67.17, 68.68 and 69.20 seconds with 41, 24 and 39 HP left respectively.

From stages 11–15 the King loses 185,000 HP per stage, enemy strength falls and the march speeds up. After that the difficulty stays flat while payouts keep rising. All 30 gate pairs and both mini-bosses remain.

## Mixed encounters and late weapons

From stage 7 the encounter pairs rotate every four stages. Ironclaw and Broadside come first, followed by Breakjaw and Stormcoil, then Ironclaw and Stormcoil, then the original pair. Ironclaw pinches both edges for 20 damage and Stormcoil shocks the central strip for 24. Both have the same 1.55 second warning as the original encounters.

The Harpoon becomes available at stage 7 and passes through locks to hit enemies. The Arc rifle arrives at stage 9 and chains to three extra troops even while breaking a lock. Picking either weapon costs a recruitment opportunity. Holding the Sun cannon remains viable.

| Stage 9 route | Squad | Final gun | Seconds | HP left |
| --- | ---: | --- | ---: | ---: |
| Original route | 30 | Sun cannon | 82.47 | 50 |
| Right at row 17 | 27 | Harpoon | 81.62 | 71 |
| Right at row 23 | 27 | Arc rifle | 78.72 | 140 |
| Right at both | 24 | Arc rifle | 81.43 | 75 |

These runs use the same 8 / 8 / 9 purchases. Taking both weapons sacrifices three more recruits and gives the King more time to attack. The table excludes any store or event bonuses.

## Shuffled lane orders

Each cell counts wins out of 120 seeded shuffles with the purchases above. The 30-row course alternates rounding up and down for the 75% splits. The simulation still hits gates on time and dodges the King. A player who misses gates or warnings should expect different results.

| Stage | Mostly left | Equal | Mostly right |
| --- | ---: | ---: | ---: |
| 1 | 19 | 65 | 11 |
| 2 | 3 | 22 | 0 |
| 3 | 8 | 32 | 9 |
| 4 | 0 | 16 | 0 |
| 10 | 3 | 44 | 8 |
| 15 | 79 | 114 | 119 |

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

Stage 2 on the short course has 13,600 boss HP. Using the last route above, the results change with the same steering and different purchases. Levels below are purchases above the starting values.

| Squad / HP / Power | Total spent | Seconds | Result |
| --- | ---: | ---: | --- |
| 0 / 0 / 0 | 0 | 46.35 | 5,268 boss HP left |
| 1 / 1 / 1 | 120 | 47.38 | 1,739 boss HP left |
| 3 / 0 / 0 | 210 | 46.35 | 2,490 boss HP left |
| 0 / 3 / 0 | 210 | 49.47 | 3,241 boss HP left |
| 0 / 0 / 3 | 210 | 46.35 | 643 boss HP left |
| 2 / 1 / 2 | 260 | 46.08 | Win with 32 HP |
| 1 / 1 / 3 | 290 | 45.57 | Win with 44 HP |

Each Power purchase adds 0.5 starting power and increases normal gold gate values by 15% of their original value. Squad still adds one soldier and HP still adds 25. Boss health depends on stage and course length, independent of purchases.

## A winning progression

Use the last route in the first table. On the long course append LLLRRLLLRRRLRR. This selects equal numbers of left and right gates overall. There is no special evasive action for the mini-bosses. It assumes consecutive victories, no taxes and no spending outside combat upgrades. The first three completed attempts are always short, even after a loss. Later retries of stages 1–3 have separate long-course tuning.

| Stage | Squad / HP / Power | Cumulative cost | Seconds | HP left | Coins earned this run |
| --- | --- | ---: | ---: | ---: | ---: |
| 1 | 0 / 0 / 0 | 0 | 43.70 | 64 | 345 |
| 2 | 2 / 1 / 2 | 260 | 46.08 | 32 | 390 |
| 3 | 3 / 2 / 3 | 530 | 46.77 | 40 | 435 |
| 4 | 3 / 3 / 4 | 760 | 71.92 | 32 | 770 |
| 5 | 4 / 4 / 5 | 1,180 | 74.30 | 30 | 815 |
| 6 | 5 / 5 / 6 | 1,690 | 77.02 | 44 | 860 |
| 7 | 6 / 6 / 7 | 2,290 | 78.38 | 37 | 905 |
| 8 | 7 / 7 / 8 | 2,980 | 79.40 | 37 | 950 |
| 9 | 8 / 8 / 9 | 3,760 | 80.25 | 42 | 995 |
| 10 | 9 / 9 / 10 | 4,630 | 81.27 | 42 | 1,040 |
| 11 | 9 / 9 / 10 | 4,630 | 76.52 | 100 | 1,085 |
| 12 | 9 / 9 / 10 | 4,630 | 69.20 | 224 | 1,130 |
| 13 | 9 / 9 / 10 | 4,630 | 64.95 | 279 | 1,175 |
| 14 | 9 / 9 / 10 | 4,630 | 61.22 | 325 | 1,220 |
| 15 | 9 / 9 / 10 | 4,630 | 57.47 | 375 | 1,265 |

If the first three attempts include losses, the same upgrades and long route beat stages 1, 2 and 3 in 67.17, 69.20 and 69.20 seconds with 41, 9 and 34 HP left respectively.

From stages 11–15 the King loses 110,000 HP per stage, enemy strength falls and the march speeds up. After that the difficulty stays flat while payouts keep rising. All 30 gate pairs and both mini-bosses remain.

## Shuffled lane orders

Each cell counts wins out of 120 seeded shuffles with the purchases above. The 30-row course alternates rounding up and down for the 75% splits. The simulation still hits gates on time and dodges the King. A player who misses gates or warnings should expect different results.

| Stage | Mostly left | Equal | Mostly right |
| --- | ---: | ---: | ---: |
| 1 | 19 | 65 | 11 |
| 2 | 3 | 22 | 0 |
| 3 | 8 | 32 | 9 |
| 4 | 0 | 15 | 0 |
| 10 | 1 | 21 | 1 |
| 15 | 39 | 94 | 91 |

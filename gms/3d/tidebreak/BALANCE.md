# Tidebreak combat timings

Run `node simulate.mjs` here to replay the lane and upgrade comparisons. The browser and simulation use the same combat code. The simulation skips rendering and sound. These are scripted game times at 60 Hz, from deployment to the killing hit, excluding pauses and the result animation. They measure game balance, not phone performance or human win rates.

## First attempt

The King enters at 27.9 seconds. On these routes the guard clears and the first hit lands at 33.8 seconds. L means the left gate and R the right. Repeat the pattern until the last row. The player starts moving to the next lane immediately after each gate, then dodges the King's attacks about 0.38 seconds after the warning.

| Gate pattern | Seconds | Result |
| --- | ---: | --- |
| L | 47.6 | King has 10,561 of 11,800 HP left |
| LLLR | 44.4 | King has 7,005 HP left |
| LR | 44.4 | King has 4,718 HP left |
| RL | 44.7 | Win with 39 HP |
| RRRL | 46.4 | King has 99 HP left |
| R | 43.4 | King has 9,561 HP left |
| LLRLRRLLRLRLRRLR | 43.9 | Win with 90 HP |

Alternating from the right takes Guard, Emberwing and the Sun cannon. Alternating from the left misses all three. In the original release the mixed route LLLLLRRRLLRLRRLLRLLLRLLRLLRLRL beat stages 1–11 with no upgrades.

## What the first 345 coins buy

Stage 2 on the short course has 26,600 boss HP. Using the last route above, the results change with the same steering and different purchases. Levels below are purchases above the starting values.

| Squad / HP / Power | Total spent | Seconds | Result |
| --- | ---: | ---: | --- |
| 0 / 0 / 0 | 0 | 47.6 | 10,627 boss HP left |
| 1 / 1 / 1 | 120 | 48.6 | 3,628 boss HP left |
| 3 / 0 / 0 | 210 | 47.6 | 5,303 boss HP left |
| 0 / 3 / 0 | 210 | 50.7 | 6,894 boss HP left |
| 0 / 0 / 3 | 210 | 47.6 | 1,343 boss HP left |
| 2 / 1 / 2 | 260 | 47.3 | Win with 33 HP |
| 1 / 1 / 3 | 290 | 46.8 | Win with 45 HP |

Each Power purchase adds 0.5 starting power and increases normal gold gate values by 15% of their original value. Squad still adds one soldier and HP still adds 25. Boss health depends on stage and course length, independent of purchases.

## A winning progression

Use the last route in the first table. On the long course append LLLRRLLLRRRLRR. This selects equal numbers of left and right gates overall. There is no special evasive action for the mini-bosses. It assumes consecutive victories, no taxes and no spending outside combat upgrades. The first three completed attempts are always short, even after a loss. Later retries of stages 1–3 have separate long-course tuning.

| Stage | Squad / HP / Power | Cumulative cost | Seconds | HP left | Coins earned this run |
| --- | --- | ---: | ---: | ---: | ---: |
| 1 | 0 / 0 / 0 | 0 | 43.9 | 90 | 345 |
| 2 | 2 / 1 / 2 | 260 | 47.3 | 33 | 390 |
| 3 | 3 / 2 / 3 | 530 | 48.0 | 42 | 435 |
| 4 | 3 / 3 / 4 | 760 | 76.7 | 15 | 770 |
| 5 | 4 / 4 / 5 | 1,180 | 77.4 | 24 | 815 |
| 6 | 5 / 5 / 6 | 1,690 | 78.0 | 33 | 860 |
| 7 | 6 / 6 / 7 | 2,290 | 78.9 | 37 | 905 |
| 8 | 7 / 7 / 8 | 2,980 | 79.7 | 42 | 950 |
| 9 | 8 / 8 / 9 | 3,760 | 80.4 | 51 | 995 |
| 10 | 9 / 9 / 10 | 4,630 | 81.4 | 51 | 1,040 |
| 11 | 9 / 9 / 10 | 4,630 | 76.5 | 113 | 1,085 |
| 12 | 9 / 9 / 10 | 4,630 | 71.6 | 180 | 1,130 |
| 13 | 9 / 9 / 10 | 4,630 | 66.8 | 247 | 1,175 |
| 14 | 9 / 9 / 10 | 4,630 | 62.4 | 297 | 1,220 |
| 15 | 9 / 9 / 10 | 4,630 | 58.0 | 363 | 1,265 |

From stages 11–15 the King loses 150,000 HP per stage, enemy strength falls and the march speeds up. After that the difficulty stays flat while payouts keep rising. All 30 gate pairs and both mini-bosses remain.

## Shuffled lane orders

Each cell counts wins out of 120 seeded shuffles with the purchases above. The 30-row course alternates rounding up and down for the 75% splits. The simulation still hits gates on time and dodges the King. A player who misses gates or warnings should expect different results.

| Stage | Mostly left | Equal | Mostly right |
| --- | ---: | ---: | ---: |
| 1 | 8 | 37 | 11 |
| 2 | 0 | 12 | 2 |
| 3 | 0 | 13 | 5 |
| 4 | 0 | 9 | 0 |
| 10 | 0 | 12 | 1 |
| 15 | 32 | 87 | 86 |

# Soak 2026-11-28T22-31-08-falsify-listener: FAIL

14 min wall, timescale 1, portrait 390×844 DPR 3 touch, ANGLE-Metal headless. 4 sorties (c172 / f35 / jumbo / herc / bathtub), 4 airport hops. CSV: `soak-2026-11-28T22-31-08-falsify-listener.csv`.

| rule | result | detail |
|---|---|---|
| errors | PASS | none |
| heap | **FAIL** | post-GC heap after 3 min warm-up 41.8 → 65.4 MB (56.5 %), slope 2.228 MB/min, R² 0.8, fitted growth 57.6 % — CLIMBING |
| gpu | PASS | 2 repeat readings vs their first; none grew past +max(10 %, 3) (largest change geo 2/-1, tex 1/1) |
| fps | PASS | fps p10 first 5 min 59.9, last 5 min 59.9 (0 %) |
| frozen | PASS | none; longest frame 133 ms |

Thumb actions: freeFlight 4, view 20, stick 9, flyThere 3, thr 6, thrAuto 6, land 3, quit 4, startHere 1, planeChip 3, demandIt 1, demandTakeoff 1.

Hops: 154s ferry→farm (c172, 78 s); 252s start→airbase (f35); 376s ferry→royal (f35, 50 s); 694s ferry→airbase (jumbo, 131 s).

## Quiet readings (AI sent home, after GC)

| t s | key | why | geometries | textures | programs | Δgeo % | Δtex % | heap MB |
|---|---|---|---|---|---|---|---|---|
| 3 | menu:royal | boot menu | 47 | 13 | 32 | — | — | 34.3 |
| 5 | royal:c172 | on the ground | 68 | 19 | 40 | — | — | 37.4 |
| 157 | farm:c172 | after FLY THERE | 42 | 16 | 34 | — | — | 40 |
| 246 | menu:farm | menu after c172 | 19 | 10 | 23 | — | — | 40.2 |
| 256 | airbase:f35 | after START HERE | 36 | 14 | 32 | — | — | 40.9 |
| 378 | royal:f35 | after FLY THERE | 70 | 22 | 47 | — | — | 45.2 |
| 489 | menu:royal | menu after f35 | 46 | 14 | 34 | -2.1 | 7.7 | 44.5 |
| 492 | royal:jumbo | on the ground | 63 | 17 | 39 | — | — | 46.8 |
| 697 | airbase:jumbo | after FLY THERE | 42 | 14 | 34 | — | — | 61.4 |
| 732 | menu:airbase | menu after jumbo | 18 | 10 | 23 | — | — | 61.1 |
| 736 | airbase:herc | on the ground | 38 | 14 | 30 | — | — | 63 |
| 833 | menu:airbase | menu after herc | 20 | 11 | 23 | 11.1 | 10 | 63 |



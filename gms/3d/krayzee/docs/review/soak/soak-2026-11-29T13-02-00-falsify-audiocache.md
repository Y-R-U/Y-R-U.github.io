# Soak 2026-11-29T13-02-00-falsify-audiocache: FAIL

16 min wall, timescale 1, portrait 390×844 DPR 3 touch, ANGLE-Metal headless. 6 sorties (c172 / f35 / jumbo / herc / bathtub), 5 airport hops. CSV: `soak-2026-11-29T13-02-00-falsify-audiocache.csv`.

| rule | result | detail |
|---|---|---|
| errors | PASS | none |
| heap | **FAIL** | post-GC heap after 3 min warm-up 40.7 → 49.3 MB (21.1 %), slope 0.501 MB/min, R² 0.625, fitted growth 15.8 % — CLIMBING |
| buffers | **FAIL** | 2 repeat menu readings; largest growth menu:royal 12.8 MB (21.8 %) at t=953 |
| gpu | PASS | 5 repeat readings vs their first; none grew past +max(10 %, 3) (largest change geo 2/-14, tex 1/-1) |
| fps | PASS | fps p10 first 5 min 59.9, last 5 min 59.9 (0 %) |
| frozen | PASS | none; longest frame 517 ms |

Thumb actions: freeFlight 6, view 23, land 54, flyThere 3, quit 6, planeChip 5, startHere 4, stick 4, thr 2, thrAuto 2, demandIt 4, demandTakeoff 6, reel 2.

Hops: 171s start→airbase (f35); 264s ferry→royal (f35, 20 s); 489s start→airbase (herc); 649s start→farm (bathtub); 808s start→royal (c172).

## Quiet readings (AI sent home, after GC)

| t s | key | why | geometries | textures | programs | Δgeo % | Δtex % | heap MB |
|---|---|---|---|---|---|---|---|---|
| 3 | menu:royal | boot menu | 48 | 15 | 33 | — | — | 35.1 |
| 6 | royal:c172 | on the ground | 68 | 19 | 40 | — | — | 38.3 |
| 162 | menu:royal | menu after c172 | 50 | 15 | 33 | 4.2 | 0 | 40.5 |
| 174 | airbase:f35 | after START HERE | 31 | 18 | 36 | — | — | 38.5 |
| 267 | royal:f35 | after FLY THERE | 71 | 22 | 46 | — | — | 43.2 |
| 322 | menu:royal | menu after f35 | 46 | 14 | 33 | -4.2 | -6.7 | 42.1 |
| 326 | royal:jumbo | on the ground | 55 | 18 | 40 | — | — | 43.2 |
| 481 | menu:royal | menu after jumbo | 46 | 14 | 33 | -4.2 | -6.7 | 43.3 |
| 492 | airbase:herc | after START HERE | 39 | 14 | 34 | — | — | 41.6 |
| 640 | menu:airbase | menu after herc | 19 | 11 | 22 | — | — | 42 |
| 652 | farm:bathtub | after START HERE | 27 | 15 | 36 | — | — | 42.4 |
| 800 | menu:farm | menu after bathtub | 20 | 11 | 23 | — | — | 43 |
| 811 | royal:c172 | after START HERE | 54 | 20 | 45 | -20.6 | 5.3 | 46.4 |
| 953 | menu:royal | menu after c172 | 48 | 16 | 34 | 0 | 6.7 | 46.4 |



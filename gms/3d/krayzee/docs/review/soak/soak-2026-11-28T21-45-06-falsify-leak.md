# Soak 2026-11-28T21-45-06-falsify-leak: FAIL

14 min wall, timescale 1, portrait 390×844 DPR 3 touch, ANGLE-Metal headless. 4 sorties (c172 / f35 / jumbo / herc / bathtub), 4 airport hops. CSV: `soak-2026-11-28T21-45-06-falsify-leak.csv`.

| rule | result | detail |
|---|---|---|
| errors | PASS | none |
| heap | **FAIL** | post-GC heap after 3 min warm-up 59.6 → 101.9 MB (71 %), slope 4.298 MB/min, R² 0.925, fitted growth 78.1 % — CLIMBING |
| gpu | **FAIL** | 2 repeat readings vs their first; GREW past +max(10 %, 3): menu:royal geo +60 tex +19 (largest change geo 60/2, tex 19/2) |
| fps | PASS | fps p10 first 5 min 59.9, last 5 min 59.9 (0 %) |
| frozen | PASS | none; longest frame 1700 ms |

Thumb actions: freeFlight 4, view 20, stick 9, flyThere 3, thr 6, thrAuto 6, land 3, quit 4, startHere 1, planeChip 2, demandIt 1, demandTakeoff 1.

Hops: 162s ferry→farm (c172, 87 s); 257s start→airbase (f35); 422s ferry→royal (f35, 91 s); 697s ferry→airbase (jumbo, 134 s).

## Quiet readings (AI sent home, after GC)

| t s | key | why | geometries | textures | programs | Δgeo % | Δtex % | heap MB |
|---|---|---|---|---|---|---|---|---|
| 3 | menu:royal | boot menu | 48 | 14 | 33 | — | — | 34.4 |
| 5 | royal:c172 | on the ground | 68 | 18 | 40 | — | — | 37.7 |
| 164 | farm:c172 | after FLY THERE | 88 | 27 | 82 | — | — | 57.6 |
| 246 | menu:farm | menu after c172 | 64 | 20 | 62 | — | — | 57.8 |
| 260 | airbase:f35 | after START HERE | 87 | 27 | 75 | — | — | 60.2 |
| 424 | royal:f35 | after FLY THERE | 133 | 39 | 113 | — | — | 79.2 |
| 489 | menu:royal | menu after f35 | 108 | 33 | 91 | 125 | 135.7 | 78.8 |
| 492 | royal:jumbo | on the ground | 125 | 36 | 96 | — | — | 82 |
| 699 | airbase:jumbo | after FLY THERE | 149 | 45 | 138 | — | — | 97.5 |
| 732 | menu:airbase | menu after jumbo | 125 | 41 | 120 | — | — | 97.3 |
| 735 | airbase:herc | on the ground | 145 | 45 | 126 | — | — | 99.6 |
| 833 | menu:airbase | menu after herc | 127 | 43 | 121 | 1.6 | 4.9 | 100.1 |

## Notes

- t=252 aircraft chip f35 had no effect

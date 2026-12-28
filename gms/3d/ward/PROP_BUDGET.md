# Ward hospital props · 28 December 2026

The target is roughly 90% fewer triangles with little visible loss. The 43 real-world placements in `js/layout.js` went from 226,130 on High to 33,742 (85.1% fewer). This excludes architecture, people, hidden damage effects and the magic world. The four beds now use 1,919–1,999 each. Keep enough segments for large wheels, cushion edges, hand openings and cloth that deforms.

## Compare or roll back

- Open `dev_compare.html#bed3` to compare any placement at all four damage stages. Drag and pinch to inspect. The preview gives falling objects an empty floor. Neighbours in the game may block spills. Counts are for the intact meshes.
- Load the game with `?props=original&quality=high` to use the original builders. The default is compact at every quality. Texture quality still follows the game setting.
- To revert just one type, remove it from the COMPACT set in `js/props/index.js`. The original source including the preload list is in Git revision `a8902724`. A local archive is in `~/cc/ward-backups/ward-props-a8902724.tar.gz`, with paths relative to Ward. Extract to a scratch directory and compare before restoring specific files.
- `compact-bed.js` supplies the chassis and rails. `bed.js` supplies the four bedding profiles. Other builders use the compact geometry profile only during construction. Keep cache keys separate. Preserve the material names and spatial separation that `js/twin/real.js` uses to identify movable pieces. Plant damage now selects individual leaf islands independent of vertex count.

## Checks from the Ward directory

- `node tools/test_ward_props.mjs` checks all placements against original High, including damage group names, geometry, interactions and collision boxes. Set QUALITY to low, medium or ultra to change the baseline. Node 24.
- `node tools/test_twin.mjs` runs the simulation. With Ward served on 8815 and a disposable Chrome debug profile on 9244, run `node tools/test_twin.mjs browser 9244 /tmp` for damage, switching, reload and repair. The browser test uses local saves in that profile.
- `node tools/ward_memory.mjs 9244` compares fresh High starts using the project's WebGL allocation counter at 384 × 692, DPR 2.8125, NPCs on, story off. Desktop Chrome with Metal measured 141.58 → 135.41 MiB. Buffers fell from 25.27 to 19.10 MiB. Textures stayed at 106.66 MiB and renderbuffers at 9.65 MiB. This excludes browser display buffers and driver overhead. The sampled first-person frame drew 287,047 → 97,563 triangles. Frame counts depend on the camera.

## Intact meshes on High

| Placement | Original | Compact | Saved |
| --- | ---: | ---: | ---: |
| bed1 | 16,994 | 1,919 | 88.7% |
| headwall1 | 5,894 | 948 | 83.9% |
| cabinet1 | 3,080 | 686 | 77.7% |
| ivstand1 | 3,098 | 532 | 82.8% |
| monitor1 | 2,676 | 500 | 81.3% |
| overbed1 | 2,626 | 352 | 86.6% |
| armchair1 | 5,032 | 568 | 88.7% |
| curtain1 | 3,644 | 568 | 84.4% |
| bed2 | 17,966 | 1,939 | 89.2% |
| headwall2 | 5,894 | 948 | 83.9% |
| cabinet2 | 5,238 | 1,054 | 79.9% |
| ivstand2 | 4,576 | 802 | 82.5% |
| monitor2 | 2,678 | 502 | 81.3% |
| overbed2 | 4,666 | 1,020 | 78.1% |
| armchair2 | 5,032 | 568 | 88.7% |
| curtain2 | 3,508 | 540 | 84.6% |
| bed3 | 19,878 | 1,999 | 89.9% |
| headwall3 | 5,894 | 948 | 83.9% |
| cabinet3 | 4,890 | 1,144 | 76.6% |
| ivstand3 | 4,086 | 734 | 82.0% |
| monitor3 | 2,678 | 502 | 81.3% |
| overbed3 | 3,132 | 532 | 83.0% |
| armchair3 | 5,536 | 616 | 88.9% |
| curtain3 | 3,780 | 596 | 84.2% |
| bed4 | 17,834 | 1,919 | 89.2% |
| headwall4 | 5,894 | 948 | 83.9% |
| cabinet4 | 5,790 | 1,198 | 79.3% |
| ivstand4 | 3,358 | 628 | 81.3% |
| monitor4 | 2,678 | 502 | 81.3% |
| overbed4 | 3,066 | 446 | 85.5% |
| armchair4 | 5,032 | 568 | 88.7% |
| curtain4 | 3,644 | 568 | 84.4% |
| sink | 4,780 | 844 | 82.3% |
| bins | 2,784 | 504 | 81.9% |
| glovebox | 2,376 | 404 | 83.0% |
| whiteboard | 1,982 | 302 | 84.8% |
| obs_trolley | 4,438 | 846 | 80.9% |
| wheelchair | 8,048 | 1,472 | 81.7% |
| tv | 740 | 144 | 80.5% |
| clock | 680 | 142 | 79.1% |
| radiator | 3,476 | 572 | 83.5% |
| plant | 2,796 | 500 | 82.1% |
| sidetable | 4,258 | 718 | 83.1% |
| Total | 226,130 | 33,742 | 85.1% |

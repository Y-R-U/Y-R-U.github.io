# Ward hospital props · 28 December 2026

The target is roughly 90% fewer triangles with little visible loss. The 43 real-world placements in `js/layout.js` went from 226,130 on High to 33,742 (85.1% fewer). This excludes architecture, people, hidden damage effects and the magic world. The four beds now use 1,919–1,999 each. Keep enough segments for large wheels, cushion edges, hand openings and cloth that deforms.

## Compare or roll back

- Open `dev_compare.html#bed3` to compare any placement at all four damage stages. Drag and pinch to inspect. The preview gives falling objects an empty floor. Neighbours in the game may block spills. Counts are for the intact meshes.
- Load the game with `?props=original&quality=high` to use the original builders. The default is compact at every quality. Use the separate propTextures option below for textures.
- To revert just one type, remove it from the COMPACT set in `js/props/index.js`. The original source including the preload list is in Git revision `a8902724`. A local archive is in `~/cc/ward-backups/ward-props-a8902724.tar.gz`, with paths relative to Ward. Extract to a scratch directory and compare before restoring specific files.
- `compact-bed.js` supplies the chassis and rails. `bed.js` supplies the four bedding profiles. Other builders use the compact geometry profile only during construction. Keep cache keys separate. Preserve the material names and spatial separation that `js/twin/real.js` uses to identify movable pieces. Plant damage now selects individual leaf islands independent of vertex count.

## Texture switching

Ward props default to Lite. Wood, fabric, vinyl and curtains stay Lite. In `js/places/ward/labels.js`, each shared atlas (print, board, screen) switches from 512 to 768 pixels wide when a front-facing readable surface in the camera frustum comes within 2 m. The check runs every 100 ms and allows 600 ms outside the view or beyond 2.4 m before returning to Lite. It follows moved geometry and skips solid LED cells. It does not test occlusion by other objects.

Keep the UV layout identical at both scales. `js/props/textures.js` replaces the GPU allocation on the shared texture so existing material clones update together. Ward's sleep hook resets the textures and drops cached Fine canvases.

- Use `?propTextures=debug` to see active Fine sheets, `?propTextures=lite` to lock Lite, or `?propTextures=fine` to force Fine labels. `?propTextures=original` restores the previous texture settings independently of geometry.
- Before this change, the affected sources were archived at `~/cc/ward-backups/ward-before-label-lod-6ee7370f.tar.gz` from revision `6ee7370f`. Extract to a scratch directory for comparison.
- Run `node tools/test_ward_labels.mjs 9244` with the disposable browser setup below. On the same High start with compact geometry, estimated WebGL allocations went from 135.41 to 117.27 MiB (textures 106.66 to 88.52 MiB). The bed measured 118.93, monitor 119.77 and board 120.60 MiB. These desktop measurements exclude browser and driver overhead. Travelling to another room can retain additional room assets.

## Checks from the Ward directory

- `node tools/test_ward_props.mjs` checks all placements against original High, including damage group names, geometry, interactions and collision boxes. Set QUALITY to low, medium or ultra to change the baseline. Node 24.
- `node tools/test_twin.mjs` runs the simulation. With Ward served on 8815 and a disposable Chrome debug profile on 9244, run `node tools/test_twin.mjs browser 9244 /tmp` for damage, switching, reload and repair. The browser test uses local saves in that profile.
- `node tools/ward_memory.mjs 9244` compares fresh High starts using the project's WebGL allocation counter at 384 × 692, DPR 2.8125, NPCs on, story off. Before adaptive textures, desktop Chrome with Metal measured 141.58 → 135.41 MiB. Buffers fell from 25.27 to 19.10 MiB. Textures stayed at 106.66 MiB and renderbuffers at 9.65 MiB. This excludes browser display buffers and driver overhead. The sampled first-person frame drew 287,047 → 97,563 triangles. Frame counts depend on the camera.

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

## Other zones

28 December 2026. Real prop placements at High, including stored damage meshes. Counts exclude the building shell, terrain, distant scenery, people and magic forms.

| Zone | Placements | Original | Compact | Saved |
| --- | ---: | ---: | ---: | ---: |
| Home | 126 | 250,645 | 101,316 | 59.6% |
| Station | 114 | 95,055 | 34,279 | 63.9% |
| Unit | 147 | 208,315 | 91,541 | 56.1% |
| Bush | 188 | 113,682 | 63,446 | 44.2% |
| Park | 182 | 124,007 | 73,694 | 40.6% |
| Road | 79 | 59,850 | 33,564 | 43.9% |
| Total | 836 | 851,554 | 397,840 | 53.3% |

Open [Home comparison](dev_compare.html?zone=home#sofa1) and pick any zone. Both panes share the same texture settings to isolate geometry. The sofa goes from 11,396 to 1,768 triangles. The tree retains half the individual leaves and the grass in Home and Unit uses two wider blades per tuft. Foliage changes are easiest to see close up. Simple boxes and individual damage parts limit further savings.

- Use `?props=original&propTextures=original&quality=high` for the original builders and textures. The geometry switch also restores yard grass. Backups are under `~/cc/ward-backups/ward-before-{zone-props,wave}-0db2c79c.tar.gz` and in Git at `0db2c79c`.
- `js/places/kit.js` scopes compact detail to the build. Preserve part names, hidden pieces, collider data and four vertices per leaf for shedding. Keep the per-axis scale interpolation in `js/twin/rig.js` for pottery and beanbags.
- `js/places/sheets.js` uses the Ward face checks. Printed art and signs use 50% width and height, rising to 75% within 2 m in view. They return to Lite after 600 ms outside the 2.4 m limit or view, or immediately on sleep. Both canvases are kept in CPU memory for fast swaps. Only the active size needs GPU storage. Home goes from 1216 × 2000 to 608 × 1000 or 912 × 1500. Outdoor foliage sheets are capped at 512 and fabric normals at 128. Use `?propTextures=lite`, `fine`, `debug` or `original`.
- Run `node tools/test_zone_props.mjs` on Node 24 to compare all placements and check damage and repair. With a disposable Chrome on port 9447, run `node tools/test_zone_sheets.mjs 9447`, `node tools/test_zone_cache.mjs 9447 medium`, `node tools/test_home_start.mjs 9447` and `node tools/test_wave_programs.mjs 9447 home,unit,station,park,bush,road,ward`.
- Medium desktop Chrome at 384 × 692, DPR 2.8125, 1024 MiB test budget. After the second lap back to Home, estimated WebGL allocations fell from 393 to 341 MiB. Cached Home returned in 44 ms. These figures exclude CPU memory and phone driver overhead.

## Street and creature pass

30 December 2026. Town and Drive share the street art in `js/world/pixels.js`. Lite filters all four channels independently before upload. The 13 surface layers are 256² each and foliage is 512². Signs stay at 1024 × 2048 so small print stays readable. Use `?place=town&propTextures=original` for a full-size comparison. Procedural painting still runs at source resolution. This saves GPU storage and leaves painting time largely unchanged.

Medium desktop Chrome at 692 × 384 and DPR 2 estimated 59.9 → 42.9 MiB in Town and 69.7 → 52.7 MiB in Drive at entry. The shared art saves 17 MiB including mipmaps. Count that once if both use the same textures. These figures exclude browser and driver overhead.

Town and Drive now reserve 85 and 95 MiB before quality scaling, down from 400 each. Rooms can stay resident within the existing device budget. Always dispose the street worlds themselves because they own singleton state. In disposable Chrome run `node tools/test_street_budget.mjs 9474` with the debugging port in place of 9474. It checks both atlas profiles, cache limits and reuse of Home's twin across Town. Two warm returns took 50 and 104 ms locally. Hardware and load matter.

| Mesh or group | Before | After |
| --- | ---: | ---: |
| Hero car including interior | 11,399 | 7,123 |
| Dog and lead | 4,252 | 2,252 |
| Home exterior and ambulance | 4,340 | 2,196 |
| Station finds | 1,992 | 1,363 |
| Unit finds | 1,222 | 633 |
| Hollow Log boss including decoys | 14,852 | 5,902 |
| Breakable hollow log, each | 1,914 | 868 |
| Den | 4,172 | 2,420 |
| Termites | 1,420 | 652 |

Counts cover all mesh children in the same Medium Home builder probe. The breakable log uses the compact zone test. Segment counts vary with the active geometry profile. The boss measured 6,208 in the Bush pose test. The Bush additions were in development locally at handover. Preserve the two separate damage parts, rig and all fourteen legs. Check with `node tools/test_zone_props.mjs bush` and `node tools/game/log_look.mjs 9474 /tmp/ward-log wide face,side` when those additions are present.

The standalone car, finds, dog and creature edits are model changes. Only the breakable log switches back with `props=original` among the meshes listed here. Local pre-pass snapshot lives at `~/cc/ward-backups/ward-before-street-20261230-012551.tgz`. Compare individual files before restoring to protect later work.

## Unfinished flats and yard

30 December 2026. Compared with 91cccb44. These are mesh counts, including hidden damage stages in the prop totals. They do not all appear in one frame.

| Geometry | Previous compact | New |
| --- | ---: | ---: |
| Site, 113 placements | 64,260 | 55,320 |
| Tarp including three poses | 7,092 | 3,252 |
| Road, 79 placements | 33,564 | 32,724 |
| Home distant scenery, Medium | 22,420 | 14,124 |
| Landlord body, High | 15,399 | 9,715 |
| Door, chain and six poles, High | 9,658 | 6,294 |
| Hosemaster, High | 8,247 | 5,977 |

- Site cloth samples the supported corners and the hem. The cable reel on Road and Site uses a single winding profile. Home uses outward window faces and larger, fewer leaves. The prelit backdrop only uploads position and colour. Use `props=original` to compare the scenery, reels and tarp.
- Site uses a 512 × 256 sheet, rising to the full 1024 × 512 within 2 m of readable faces. Use `propTextures=original` to keep the full sheet. Other zones retain their existing Fine sizes.
- The Landlord's equipment draws only 4,158 triangles between pole attacks on High. Keep the door and chain before the pole indices in `kit()`. The simpler meshes keep all bones, chain links, keys and attacks. Boss revisions are independent of the prop switch.
- Medium desktop Chrome at 692 × 384 and DPR 2 estimated Site entry at 76.5 → 74.0 MiB and Home yard at 74.2 → 72.9 MiB. The same yard view at x=1, z=3, yaw=3.1, pitch=0.14 drew 114,195 → 105,899 triangles in 23 calls. These are WebGL allocations and frame counters, not phone timings.
- On Node 24 run `node tools/test_boss_meshes.mjs` and `node tools/test_zone_props.mjs`. For a disposable Chrome on debugging port 9474 run `node tools/test_zone_sheets.mjs 9474`. The browser combat tests are `tools/game/test_lord.mjs` and `tools/game/test_hose.mjs`.
- Local backups under `~/cc/ward-backups/` are `ward-site-20261230-131049.tgz` and `home-shell-20261230-131049.js`. Compare individual files before restoring.

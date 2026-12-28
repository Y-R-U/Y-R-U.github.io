# Ward performance pass, 28 December 2026

## Results

Local Chrome at 384 × 692, DPR 2.8125, Medium, story off. The route test uses the optional 1024 MiB budget to keep all seven places. Default device limits remain unchanged. Compare with Git revision `5bf41d18` and the archive at `~/cc/ward-backups/ward-performance-before-5bf41d18.tar.gz`.

| Measurement | Before | After |
| --- | ---: | ---: |
| Estimated WebGL allocations after returning to Home with all zones loaded | 341 MiB | 327 MiB |
| Live programs at Home after the performance test route | 609 | 557 |
| Triangles in the Park start view | 155,288 | 151,718 |
| Triangles in the Road start view | 168,203 | 164,633 |
| Home startup character assets transferred, first and repeat launch on the new build | 279,960 bytes | 0 bytes |

Second lap cached trips took 41–117 ms including 46 ms for Home. These are individual runs on desktop hardware. They exclude CPU-side caches from graphics memory counts. Shader compilation varies substantially with browser cache state. No first-entry speedup or phone FPS is guaranteed.

## How it works

- `js/places/prefetch.js` uses idle time after startup to build unvisited exits' props. It hands each placement to the matching stage once. Low quality and devices reporting 2 GB or less skip the queue. Geometry arrays are capped at 6 MiB on 4 GB devices and 12 MiB otherwise. Materials, canvases and JS objects are additional. The game builds missing placements on demand. Entering an unvisited area still needs its shell, lighting, actors and final GPU setup. Live stages remain isolated because they swap global uniforms, land and simulation state.
- `js/places/light/radiance.js` loads optional offline room lighting for Home, Station and Unit. It verifies the layout, solver inputs and output. Late, missing or stale files use the existing live solver and browser cache. Occlusion still depends on the current furniture. Initial depth passes only visit the room's candidate casters. Refreshing a damaged floor uses the live scene. Temporary resolve materials and depth targets are released.
- Materials participating in a world switch share a linked shader with their ring variants where the regular material hook controls compilation. Custom shaders retain separate variants. During normal play the side uniform is zero.
- Park and Road share tree shapes and instanced grass. One set of seeds describes the two worlds, with fewer blades at distance. Outdoor visibility accounts for changes to the projection as well as movement. Empty batches skip uploads. The lawn and forest floor use 768 px tiles. Normalized 16-bit buffers store bounded colours and UVs. HDR, tiling, editable normals and positions stay full precision.
- Only Auto adapts resolution. Long runs of poor frames trigger a trial sooner. A failed trial restores the earlier value. Distant characters can skip pose calculations while paths and timers advance. Speakers and characters returning into view catch up immediately.
- The browser caches character files and keyed voice lines by content version. Saves, story manifests, HTML and code retain their usual update behaviour. Rebuild the character version list after changing binary or WebP files.
- GPU block compression and more aggressive simplification remain deferred. The large room targets are rendered at runtime and need to remain writable. Most surface maps are painted procedurally. Replacing those with encoded assets needs a separate visual and device compatibility comparison.

## Compare and maintain

Append individual query options as needed. Use `ahead=off` to disable detached prop building, `ring=separate` for separate transition shaders, `buffers=float` for full vertex precision, `light=live&bake=full` for the original lighting path, and `propTextures=original` for original surface sizes.

From this directory with Node 24, regenerate assets using `node tools/bake_rooms.mjs` and `node tools/version_people.mjs`. Both accept `--check`. Regenerate the startup preload list with `node tools/start_files.mjs 9461` when imports change.

Use a disposable Chrome profile on debugging port 9461 and the Ward server on 8815. The tests change local saves in that profile. Run browser tests sequentially.

```sh
node tools/test_tuning.mjs
node tools/test_ward_cache.mjs
node tools/test_ward_props.mjs
node tools/test_zone_props.mjs
node tools/test_twin.mjs
node tools/test_warm_assets.mjs 9461
node tools/test_performance.mjs 9461
node tools/test_lighting.mjs 9461
node tools/test_home_start.mjs 9461
node tools/test_zone_cache.mjs 9461 medium
node tools/test_wave_programs.mjs 9461 home,ward,station,bush,road,park
node tools/test_return.mjs 9461 '' 20
```

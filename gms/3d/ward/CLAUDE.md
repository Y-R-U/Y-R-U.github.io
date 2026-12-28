# Hospital room props

The real hospital room now uses compact geometry for all 43 placements. See [PROP_BUDGET.md](PROP_BUDGET.md) before changing props or damage. Keep the original builders available via `?props=original` and check the movable parts with `node tools/test_ward_props.mjs`.

Ward uses Lite prop surfaces with distance-based Fine labels. Check the texture section of PROP_BUDGET.md before changing the atlases or Ward's update hook.

The sink mirror keeps its shaders ready with a 4 × 4 target. It grows on visible first-person captures and shrinks after 1.5 seconds out of view. Keep mirror.sleep() before the cache weighs Ward in js/main.js. Use node tools/test_ward_mirror.mjs 9244 with a disposable Chrome profile on a local server at 8815. The test sets the High cache budget to 300 MiB. Backup at ~/cc/ward-backups/ward-before-mirror-daed4da4.tar.gz.

Ward keeps its lighting bake and scene in the existing room cache. Leave the player and key shadow buffers and temporary damage maps out of the cache. twin.resume() redraws shadows and damage from the simulation before play. Reuse lighting.keyTarget() for shadow updates. The mirror test also checks a damaged whiteboard on return. Lighting backup at ~/cc/ward-backups/ward-before-shadow-cache-daed4da4.tar.gz.

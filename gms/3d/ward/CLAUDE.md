## Ward optimisation handover · 30 December 2026

See [PROP_BUDGET.md](PROP_BUDGET.md#unfinished-flats-and-yard) for the latest Site, Home, Road, Landlord and Hosemaster measurements. Keep the Landlord’s attack poles last in the equipment mesh so they can be skipped between attacks. Use `node tools/test_boss_meshes.mjs` and `node tools/test_zone_props.mjs` when changing those models. Site signs use Lite at distance and full resolution within 2 m. The [earlier street pass](PROP_BUDGET.md#street-and-creature-pass) covers Town and Drive caching.

# Hospital room props

The real hospital room now uses compact geometry for all 43 placements. See [PROP_BUDGET.md](PROP_BUDGET.md) before changing props or damage. Keep the original builders available via `?props=original` and check the movable parts with `node tools/test_ward_props.mjs`.

Ward uses Lite prop surfaces with distance-based Fine labels. Check the texture section of PROP_BUDGET.md before changing the atlases or Ward's update hook.

The sink mirror keeps its shaders ready with a 4 × 4 target. It grows on visible first-person captures and shrinks after 1.5 seconds out of view. Keep mirror.sleep() before the cache weighs Ward in js/main.js. Use node tools/test_ward_mirror.mjs 9244 with a disposable Chrome profile on a local server at 8815. The test sets the High cache budget to 300 MiB. Backup at ~/cc/ward-backups/ward-before-mirror-daed4da4.tar.gz.

Ward keeps its lighting bake and scene in the existing room cache. Leave the player and key shadow buffers and temporary damage maps out of the cache. twin.resume() redraws shadows and damage from the simulation before play. Reuse lighting.keyTarget() for shadow updates. The mirror test also checks a damaged whiteboard on return. Lighting backup at ~/cc/ward-backups/ward-before-shadow-cache-daed4da4.tar.gz.

LAN phone chat now has separate Claude and Codex inboxes. Use node ~/cc/phonelink/phonelink.mjs wait --agent claude and say --agent claude for Claude. See ~/cc/phonelink/README.md. Do not deploy phonelink.

The normal room budget is unchanged. ?cacheMiB=1024 opts into a larger estimate for testing, capped at 1024 MiB and ignored when the browser reports 4 GB RAM or less. On LAN HTTP the browser may omit deviceMemory. Already visited exits have eviction priority, followed by recent and frequent visits. Unvisited exits still preload modules and prepare assets in settle(). Run node tools/test_ward_cache.mjs. Backup at ~/cc/ward-backups/ward-before-cache-priority-78260f06.tar.gz.

Zone caching pass (28 Dec 2026). Home, station and unit share js/places/light/lighting.js. Bush, park and road own their light.js. All release temporary shadow buffers on sleep. Keep the stage.back → settle → finishLight sequence so sun shadows are redrawn before the first frame. Keep partial floor patches intact. Home's 25 drawings use their original cell sizes in a tighter sheet. The framed sunset above the phone keeps the hallmirror save ID and breakable glass. During covered loading forge.build groups up to 12 materials per scene scan.

From Ward, run node tools/test_zone_cache.mjs 9443 medium with disposable Chrome on debugging port 9443 and Ward on 8815. Output is lap, destination, go() milliseconds, cached MiB, all estimated WebGL MiB and GL error. With the 1024 MiB test budget, Medium desktop Chrome at phone resolution measured 447 → 393 MiB with Home active after all seven zones and 106 → 89 MiB for Home cached alone. These are estimates. Use the full 20-trip test_return.mjs to compare repeat visits after the cache fills. Backups in ~/cc/ward-backups/ward-before-zone-sleep-86521718.tar.gz and ward-before-shader-batches-86521718.tar.gz.

Home refresh in free play now runs ripen under the loading screen. The earlier ward:seen mark measures a draw behind the cover. Use window.__seen to check when the cover opens. For comparison use ?startup=early. Run node tools/test_home_start.mjs 9445 on a disposable Chrome profile. Story sequences and cached returns retain their usual startup paths. Backup at ~/cc/ward-backups/ward-before-home-start-da7985f9.tar.gz.

A saved magic world calls other() inside enter(), before the normal warmup. Keep the loading screen informed at grown, finished and waves. The phone watchdog warns after 15 seconds without a progress update. test_home_start.mjs switches to magic and reloads to check that path. Backup at ~/cc/ward-backups/ward-before-magic-boot-36ab0c0f.tar.gz.

Home and the five other non-hospital zones now use compact props and Lite textures by default. See [PROP_BUDGET.md](PROP_BUDGET.md#other-zones) for the counts, original switches, adaptive print sheets and tests. Keep the four vertices per loose leaf and the independent damage parts. Unit uses per-axis scales in the damage rig.

## Zone performance, 28 December 2026

See [PERFORMANCE.md](PERFORMANCE.md) for measurements, rollback switches and tests. After changing people assets run `node tools/version_people.mjs` to invalidate cached files. Rebuild static room lighting with `node tools/bake_rooms.mjs` after lighting or layout changes. Run `node tools/start_files.mjs PORT` with disposable Chrome after changing the startup import graph. The exit queue builds detached props only. Never mount a second live stage in that queue because the active scene owns shared lighting and simulation state.

## Camera and spell controls

Mouse look defaults off. Enable it in Settings, click the view to capture, click again to attack and use Esc to release. Browsers that decline capture use motion inside the view. Keys 1–4 follow equipped spells. Z casts the unlocked shield even if unequipped. Both inputs share forward-half targeting in js/game/fight.js. Guided bolts still use the regular collision trace. Third-person walls fade to 10% opacity by default. Set Cutaway wall opacity to 0% for the old cutaway. Run node tools/test_aim.mjs PORT against disposable Chrome for desktop and touch checks.

## Passive inventory, 29 December 2026

Open the book in magic and choose Inventory, or press I. The 50 finds in js/game/bag.js grant continuous bonuses while active. The first stack starts active. Gathering, Shaping and Warding open seven additional slots and increase stack size to 999 at 200 combined levels. Shaping grows the pack from 15 to 40 spaces. Each doubling of a stack adds 22% of base strength. Probabilities and damage reduction combine through the remaining chance to avoid immunity.

Keep legacy item IDs and slot keys. Old saves migrate on load. The new hero.bag stores slots, active keys and ground stacks by zone. Drops in a full pack stay at the defeated creature. Manual drops land at the player. Collection works from anywhere in that zone. Award Gathering XP only on the original find. The illustrated items and interactions live in js/ui/relics.js and js/ui/inventory.js. Keep js/game/figures.js consistent with combat bonuses.

Run node tools/game/test_inventory.mjs for the model. With a disposable browser profile use node tools/game/test_book.mjs PORT /tmp/ward-book and node tools/game/test_figures.mjs PORT /tmp/ward-figures for touch, saves and combat.

## Coins and spell details

Gathering 2 unlocks sales from the pack or the current zone. Prices start at 10, 25, 60, 140 and 350 by rarity. Each further level adds 2% of base value, rounded down once for the entire sale. The quantity and balance are previewed before confirmation. Coins persist in hero.bag.coins. No shop is connected yet.

Spell descriptions and computed previews live in js/ui/magic.js. Both the Spells tab and skill milestones open the detail panel. Inspecting never equips. When adding a spell, include its short purpose, effects and practical advice in MAGIC and test the figures against combat.

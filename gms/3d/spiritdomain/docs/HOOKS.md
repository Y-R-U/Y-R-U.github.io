# Hooks for later lanes

## Loadout: `createSim({ seed, zone, stage, loadout, god, level })`

```
loadout = { weapon:'sword', skills:['pulse','swallows'], level, xp, coins,
  attributes: { might, vigor, spirit, swift } | null,   // null = auto-assigned, 3 points a level
  gear:    [{ id, mods:[mod], effects:[def] }],
  sources: [{ id, kind, def, v }],                      // titles, curses, anything else
  relics:  ['spareKey'],                                // ids in js/data/relics.js
  boons:   [{ id, tier }] }                             // held on entry (Soul Anchor, next dimension)
```

Stats: `mod = { s, add?, inc?, more? }`, final = `(base + sum add) * (1 + sum inc) * product more`. Stat names are the
keys of `BASE` in `js/sim/stats.js`. `state.stats` is the result; call `W.refresh()` after changing a source.

Effects: gear effects, relics and boons share one `def`: `{ mods(v), on:{hook}, mul(W,ctx,v,m), ...flags }`.
Hooks: `hit kill swing dash dashEnd hurt skill mote wave tick`, each `(W, ctx, v, m)`; `m` is that source's own memory.
A piece of gear that burns or chills should set `applies:'burn'|'chill'` on its def, which unlocks the boons with
`wants` (they are never offered otherwise). `W` is documented at the top of `js/sim/combat.js`.

## Meta: `js/meta/meta.js` (in memory only)

`createMeta()`, `loadout(meta)`, `onDeath(meta, state, useAnchor)` -> `{zone, anchored}`,
`onComplete(meta, state)` -> `{relic, first}`. Replace storage here; nothing else writes meta.

- Death keeps level, xp, coins, gear, relics; clears `entryBoons`; returns to Dimension 1.
- A Soul Anchor (one at the start) keeps the dimension and `entryBoons`. **The cap of 3 is not enforced yet.**
- `onComplete` stores the run's boons in `entryBoons`. Only Dimension 1 exists, so `meta.zone` is never advanced.

## UI actions

`sim.act({t:'pick',i})`, `{t:'reroll'}`, `{t:'skills',ids:[a,b]}`. While `state.choice` is set the sim waits.
`state.calm = true` stops spawns, bosses and the stage clock (title screen, staged shots, tests).

## Breakables (lane 3)

Listen for `breakHit` and `crush`. After changing `solid`, call `W.nav.rebuild(x0,z0,x1,z1)`. `js/main.js` `restore()`
resets `stage, burnt, solid, gone, hp` between runs; extend it if you add state.

## Adding an anomaly or boss

Row in `js/data/foes.js` (+ a brain in `js/sim/foes.js` if it moves in a new way), body in `js/render/foes.js`, weight in
`js/data/zones.js`. Bosses: `js/data/bosses.js`, phases and moves as cue lists run by `js/sim/boss.js`.

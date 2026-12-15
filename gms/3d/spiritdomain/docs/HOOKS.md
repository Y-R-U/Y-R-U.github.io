# Hooks for later lanes

## Loadout: `createSim({ seed, zone, stage, loadout, god, level, dim, zd })`

`zd` = whole zone data (endless: `endlessZone(depth)` from `js/data/endless.js`; `zd.bossHp/bossDmg` override the lieutenant). `loadout.survivors` = ids already home, or null for nobody on the street (endless, staged scenes).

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

`js/sim/breakage.js` owns them. `W.impact(h, dmg, team)` damages pieces inside any attack shape (combat calls it);
`W.hurtPiece(b, dmg, {team, x, z, fiery})`, `W.ignite(b, chance)`, `W.explode(b)`, `W.crush(b)`. Live state:
`S.fires` (cap `FIRE_CAP` 60) and `S.falls`. Props opt in with `explosive: radius` (blast) or `flammable`; cars are
`VEHICLE` kinds. `zone.reset()` restores every piece between runs and returns the changed ids (main.js re-syncs them).

## Adding an anomaly or boss

Row in `js/data/foes.js` (+ a brain in `js/sim/foes.js` if it moves in a new way), body in `js/render/foes.js`, weight in
`js/data/zones.js`. Bosses: `js/data/bosses.js`, phases and moves as cue lists run by `js/sim/boss.js`.
Optional boss fields: `line` (intro dialogue), `obj` (HUD objective), `phaseLines[]`, `tick(W, b, dt)` every step,
`beat(b)` = beat length in s (then cue times, `dur` and winds are in beats and moves start on a beat).
`b.force = 'moveId'` makes the next pick that move (staged shots). Lieutenants of D2-4: `js/data/lieutenants.js`; D5-7: `js/data/lieutenantsB.js` (render in `js/render/lieutenants/viewB.js`). `def.dmgK` scales a boss and its adds' damage, `def.addHp` its adds' hp. `S.tether {x,z,len,t}` pulls the player back to a pin (cleared on boss death). Shots: `fz=` moves the fixed camera off the boss. D8-9: `js/data/lieutenantsC.js` (render `js/render/lieutenants/viewD.js`, bodies `ringmaster.js`/`auditor.js`). `def.shell` = the boss itself is always immune (damage goes through a linked foe); `def.aim(W, b)` tells the bot what to hit; `S.invert` (seconds) flips player movement; `W.inv {gear, bag}` is the carried inventory, fed from `loadout.carry` (bag count).

// One company in bush, park and street works that is far too strong and stays in its corner (TUNE.strong). They come when the hero is within sight of their fire, never follow him far, and once beaten are away for a while. Saved: record.strong[place] = until when.
import { TUNE } from './tuning.js';
import { heroLevel } from './level.js';
import { tooStrong } from './dire.js';
export function createStrong({ data, record, player, skills }) {
  const T = TUNE.strong; let C = null, den = null, stage = null, t = 0; const far = q => Math.hypot(q.x - player.pos.x, q.z - player.pos.z), ours = l => l.filter(m => m.strong), clock = () => data?.clock || 0;
  return {
    get den() { return den; }, get at() { return C; },
    async build(s, forge, turn) { stage = s; C = T[s.place.id] || null; if (!C || !s.place.skin) return; const { createDen } = await import('../mobs/den.js'); if (stage !== s) return; const d = createDen({ x: C.x, z: C.z, groundAt: s.place.groundAt || (() => 0) }); await forge.build(s.scene, forge.meshes(d.object), turn); if (stage !== s) { d.dispose(); return; } d.object.visible = false; den = d; s.scene.add(d.object); },
    // quiet: nobody else needs the room (a boss, a story, a happening)
    update(dt, mobs, over, on, quiet) {
      if (!C) return;
      const away = (record.strong?.[stage.place.id] || 0) > clock();
      if (den) { den.object.visible = over && far(C) < T.show; den.fire.visible = !away; }
      if (!on || (t += dt) < 0.4) return; t = 0; const l = ours(mobs.list);
      if (l.length) { if (!quiet && !l.some(m => m.aware) || far(C) > T.near + 6 && l.every(m => !m.aware)) for (const m of l) mobs.remove(m); return; }
      if (away || !quiet || far(C) > T.near || far(C) < 7) return;
      C.who.forEach(([kind, level], i) => { const a = i / C.who.length * Math.PI * 2 + 0.6, p = { x: C.x + Math.sin(a) * 1.9, z: C.z + Math.cos(a) * 1.9 }, m = mobs.spawn(kind, { ...p, level, seed: 91 + i * 17 }); m.guest = m.strong = true; m.lump = T.lump; m.stats = { ...m.stats, dmg: m.stats.dmg * T.dmg }; m.max = m.health = m.max * T.hp; m.def = Object.create(m.def, { leash: { value: T.leash }, sight: { value: T.sight }, hearing: { value: T.hearing } }); }); const all = ours(mobs.list), h = heroLevel(skills.level); for (const m of all) m.dire = tooStrong(m, all, h); mobs.brain.nav.ready();
    },
    // the last of them has something on him
    beaten(m, mobs) { if (!m.strong) return; if (ours(mobs.list).some(q => q !== m && q.up)) return; m.prize = true; (record.strong ||= {})[stage.place.id] = clock() + T.again * 60; },
    leave() { den?.dispose(); den = stage = C = null; },
  };
}

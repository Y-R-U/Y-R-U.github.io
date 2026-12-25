// Creatures who are about for a reason of their own: they are nobody's enemies, come when the hero is near enough to see them and are gone when he is not.
// list: () => [{ key, kind, x, z, seed, variant }]   own(q, m, dt, hands): what each does   hurt(q): somebody has hit one; it does them no harm
export function createTroupe(C, { x, z, near = 27, far = 36, list, own, hurt = () => {} }) {
  let all = [], wait = 0;
  const api = {
    get all() { return all; }, of: key => all.find(q => q.key === key), get here() { return all.length > 0; },
    update(dt) {
      if (!C.magic || !C.mobs || C.fight.down) { all = []; return; } all = all.filter(q => C.mobs.list.includes(q.m) && q.m.up); if ((wait -= dt) > 0) return; wait = 0.3; const d = C.far(x, z);
      if (d > far) { for (const q of all) C.mobs.remove(q.m); all = []; return; } const want = list(); for (const q of all.filter(q => !want.some(w => w.key === q.key))) { C.mobs.remove(q.m); all.splice(all.indexOf(q), 1); }
      if (d < near) { const w = want.find(w => !all.some(q => q.key === w.key)); if (w) { const m = C.mobs.spawn(w.kind, { x: w.x, z: w.z, home: { x: w.x, z: w.z }, level: C.level(0), seed: w.seed || 5, variant: w.variant }), q = { ...w, m, t: 0 }; m.tame = m.guest = true; m.own = (o, dt2, hero, h) => { q.t += dt2; if (o.health < o.max - 0.01) { const hit = o.max - o.health > 0.5; o.health = o.max; o.hp = 1; if (hit) hurt(q); } own(q, o, dt2, h); }; all.push(q); wait = 0.12; } }
    },
    leave() { for (const q of all) { q.m.own = null; if (C.mobs?.list.includes(q.m)) C.mobs.remove(q.m); } all = []; },
  };
  return api;
}
// holds one of its idle movements for as long as it is asked to
export function keep(m, sub, dur) { m.act = 'idle'; if (m.sub !== sub) { m.sub = sub; m.t = 0; } m.dur = dur; if (m.t >= dur) m.t = 0; m.u = Math.min(1, m.t / dur); }

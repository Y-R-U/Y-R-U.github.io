// Things that stand on other things. The simulation only knows floor plans, so this keeps a lamp with its table: it goes along when the table is
// shoved, comes down when the table goes over, and cannot be put back on a table that still lies on its side. No three.js.
import { KINDS, LIMITS } from '../twin/kinds.js';
export function linkSupports(sim) {
  const up = new Map(), down = new Map();
  for (const e of sim.list()) if (KINDS[e.kind]?.perched) {
    let best = null, area = Infinity; for (const o of sim.list()) if (o !== e && o.base.length) for (const r of o.base) { const dx = e.home.x - o.home.x, dz = e.home.z - o.home.z, s = Math.sin(o.home.rot), c = Math.cos(o.home.rot), lx = dx * c - dz * s, lz = dx * s + dz * c; if (Math.abs(lx - r.x) <= r.w / 2 && Math.abs(lz - r.z) <= r.d / 2 && r.w * r.d < area) { area = r.w * r.d; best = { o, lx, lz }; } }
    if (best) { up.set(e.id, best); down.set(best.o.id, [...(down.get(best.o.id) || []), e.id]); }
  }
  let busy = false;
  const off = sim.on(ev => {
    if (busy || !ev.entity) return; busy = true;
    try {
      if (ev.type === 'hit' && ev.changed) for (const id of down.get(ev.entity.id) || []) {
        const e = sim.get(id), o = ev.entity, { lx, lz } = up.get(id); if (e.step >= 3) continue;
        const fell = KINDS[o.kind].mode === 'topple' && o.step >= 2, s = Math.sin(o.rot), c = Math.cos(o.rot);
        if (e.step < 3 && o.step === 1) { e.x = o.x + lx * c + lz * s; e.z = o.z - lx * s + lz * c; }
        const to = fell ? 3 : Math.min(3, Math.max(e.step + 1, o.step - 1)); sim.hit(id, e.health - e.max * LIMITS[to - 1] + (to < 3 ? 0.001 : 0), ev.dir, o.id);
      }
      if (ev.type === 'repair') { const s = up.get(ev.entity.id); if (s && s.o.step) sim.repair(s.o.id, ev.by); }
    } finally { busy = false; }
  });
  return { up, down, off };
}

import { survivorsOf } from '../data/survivors.js';
import { createNav } from '../sim/nav.js';

// Puts a dimension's survivors in the ring their expansion opens: the nearest clear, reachable ground to the spot
// `ang` degrees round the Anchor, halfway between the last radius and the new one, kept clear of secrets.
export function placeSurvivors(zone) {
  const L = survivorsOf(zone.id); if (!L.length) return [];
  const nav = createNav(zone), a = zone.anchor, out = []; nav.flood(zone.spawn.x, zone.spawn.z, 600);
  for (const d of L) {
    const r0 = zone.radii[d.stage - 1] + 1.6, r1 = zone.radii[d.stage] - 1.6, th = d.ang * Math.PI / 180, mid = (r0 + r1) / 2;
    let best = null;
    for (let k = 0; k < 1400 && !best; k++) {
      const s = Math.sqrt(k) * 0.3, b = k * 2.399, x = a.x + Math.cos(th) * mid + Math.cos(b) * s, z = a.z + Math.sin(th) * mid + Math.sin(b) * s, r = Math.hypot(x - a.x, z - a.z);
      if (r < r0 || r > r1 || !zone.walkable(x, z, 0.6) || !nav.reachable(x, z)) continue;
      if (!zone.collider.free(x, z + 1.4, 0.5) || zone.secrets.some((q) => Math.hypot(q.x - x, q.z - z) < 3)) continue;
      best = { x, z };
    }
    const p = best || { x: a.x + Math.cos(th) * mid, z: a.z + Math.sin(th) * mid };
    out.push({ id: d.id, x: p.x, z: p.z, stage: d.stage, pack: d.pack || 0, placed: !!best });
  }
  return out;
}

import { secretsOf } from '../data/secrets.js';

// Puts a dimension's four secrets on its streets: the nearest clear ground to each hint, spiralling out, so a kit's
// own clutter never swallows or hides one. Solid ones join the collider (marked `secret`, so nothing crushes them).
export function placeSecrets(zone) {
  const out = [], col = zone.collider;
  for (const d of secretsOf(zone.id)) {
    const [hx, hz] = d.shape || [0.3, 0.3], r = Math.max(hx, hz) + 0.55; let px = d.at[0], pz = d.at[1], ok = false;
    for (let k = 0; k < 900 && !ok; k++) {
      const a = k * 2.399, s = Math.sqrt(k) * 0.22, x = d.at[0] + Math.cos(a) * s, z = d.at[1] + Math.sin(a) * s;
      // Clear ground, and nothing solid just south of it: the camera looks north, so that would hide it.
      if (zone.walkable(x, z, r) && col.free(x, z + r + 0.9, 0.45) && col.free(x, z + r + 2, 0.5) && out.every((o) => Math.hypot(o.x - x, o.z - z) > 3)) { px = x; pz = z; ok = true; }
    }
    const s = { id: d.id, x: px, z: pz, y: 0, rot: 0, r: Math.max(hx, hz), placed: ok, secret: true, solid: true, shape: { hx, hy: 1, hz } };
    col.add(s); out.push(s);
  }
  return out;
}

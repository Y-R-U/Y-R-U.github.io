import { rng, hash } from '../sim/rng.js';
import { createCollider } from './collide.js';
import * as ashfall from './kits/ashfall.js';

// Zone number → layout kit. Later zones register here and in js/render/kits/index.js under the same `kit` name.
export const LAYOUTS = { 1: ashfall };
export const zoneIds = () => Object.keys(LAYOUTS).map(Number);

// World boundary: a superellipse, so the cloud wall has corners to it without ever having a hard one.
export function makeEdge(a, b, n = 4.5) {
  return (th) => {
    const c = Math.abs(Math.cos(th)) / a, s = Math.abs(Math.sin(th)) / b;
    return Math.pow(Math.pow(c, n) + Math.pow(s, n), -1 / n) * (1 + 0.02 * Math.sin(th * 7 + 1) + 0.015 * Math.sin(th * 13));
  };
}

export function generateZone(zoneId, seed = 1) {
  const kit = LAYOUTS[zoneId] || LAYOUTS[1];
  const R = rng(hash(`${kit.meta.id}:${seed}`));
  const zone = {
    id: kit.meta.id, kit: kit.meta.kit, name: kit.meta.name, seed,
    size: kit.meta.size, anchor: kit.meta.anchor, radii: kit.meta.radii,
    edge: makeEdge(kit.meta.edge.a, kit.meta.edge.b, kit.meta.edge.n),
    buildings: [], breakables: [], props: [], secrets: [], survivors: [], streets: [],
    ground: { rects: [], decals: [] }, lights: [], fires: [], spawn: { x: kit.meta.anchor.x, z: kit.meta.anchor.z + 2.6 },
  };
  zone.add = (b) => {
    b.id = zone.breakables.length;
    b.y ??= 0; b.rot ??= 0; b.stage ??= 0; b.burnt ??= 0; b.variant ??= 0; b.solid ??= false; b.flammable ??= false;
    b.maxHp ??= b.hp ?? 30; b.hp ??= b.maxHp;
    b.above ??= [];
    zone.breakables.push(b);
    return b;
  };
  kit.build(zone, R);
  delete zone.add;
  const col = createCollider(zone.size);
  for (const b of zone.breakables) if (b.solid && b.stage < 3) col.add(b);
  zone.collider = col;
  zone.inside = (x, z, m = 0) => {
    const dx = x - zone.anchor.x, dz = z - zone.anchor.z;
    return Math.hypot(dx, dz) < zone.edge(Math.atan2(dz, dx)) - m;
  };
  zone.walkable = (x, z, r = 0.42) => zone.inside(x, z, 1.5) && col.free(x, z, r);
  return zone;
}

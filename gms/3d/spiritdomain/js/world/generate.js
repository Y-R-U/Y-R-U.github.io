import { rng, hash } from '../sim/rng.js';
import { createCollider } from './collide.js';
import { placeSecrets } from './secrets.js';
import { placeSurvivors } from './survivors.js';
import * as ashfall from './kits/ashfall.js';
import * as drowned from './kits/drowned.js';
import * as neon from './kits/neon.js';
import * as overgrowth from './kits/overgrowth.js';
import * as frost from './kits/frost.js';
import * as slag from './kits/slag.js';
import * as vesper from './kits/vesper.js';
import * as carnival from './kits/carnival.js';
import * as heights from './kits/heights.js';
import * as throne from './kits/throne.js';

// Zone number → layout kit. Later zones register here and in js/render/kits/index.js under the same `kit` name.
export const LAYOUTS = { 1: ashfall, 2: drowned, 3: neon, 4: overgrowth, 5: frost, 6: slag, 7: vesper, 8: carnival, 9: heights, 10: throne };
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
    // Dimensions without a kit of their own yet play on Ashfall's streets under their own number.
    id: LAYOUTS[zoneId] || !(zoneId >= 2 && zoneId <= 10) ? kit.meta.id : zoneId, kit: kit.meta.kit, name: kit.meta.name, seed,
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
  zone.secrets = placeSecrets(zone);
  zone.survivors = placeSurvivors(zone);
  // Breakage writes straight into the records; reset() puts the district back as generated and returns the ids it touched.
  const fresh = zone.breakables.map((b) => [b.stage, b.burnt, b.solid, b.hp]);
  zone.reset = () => {
    const out = [];
    zone.breakables.forEach((b, i) => {
      const f = fresh[i];
      if (b.stage === f[0] && b.burnt === f[1] && b.solid === f[2] && b.hp === f[3] && !b.gone && !b.fire && !b.fallen && !b.falling && !b.spent) return;
      if (f[2] && !b.solid) col.add(b); else if (!f[2] && b.solid) col.remove(b);
      [b.stage, b.burnt, b.solid, b.hp] = f; b.gone = b.falling = b.fallen = b.spent = false; b.fire = b.fuse = 0; delete b.restY; out.push(i);
    });
    return out;
  };
  return zone;
}

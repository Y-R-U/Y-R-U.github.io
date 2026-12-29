// The town under the feet: how high the ground is, what stops the hero, and the way round it. Everything comes from the tiles that stand (street.js notes it while it builds). No three.js.
import { ROADS, JUNCTIONS, EDGE, ENDS, endFrame, drives, heightAt, ss, clamp } from './map.js';
import { createWorld } from '../engine/collide.js';
import { createNav } from '../mobs/nav.js';
const { abs, min, max, hypot, floor, atan2, sin, cos } = Math, LOW = -0.125, CROWN = 0.10, CELL = 4, NEAR = 7.5, SPAN = 46, HALF = 29;

// roads near a square of four metres: which, and about how far along
const grid = new Map(), keyOf = (x, z) => (floor(x / CELL) + 500) * 4096 + floor(z / CELL) + 2048;
for (const id in ROADS) { const R = ROADS[id], n = Math.ceil(R.hw + NEAR); for (let s = 0; s <= R.line.len; s += 2) { const p = R.line.at(min(s, R.line.len - 1e-3)); for (let i = -n; i <= n; i += CELL / 2) for (let j = -n; j <= n; j += CELL / 2) { const k = keyOf(p.x + i, p.z + j), d = hypot(i, j), l = grid.get(k) || grid.set(k, []).get(k), q = l.find(e => e.R === R); if (!q) l.push({ R, s, d }); else if (d < q.d) { q.s = s; q.d = d; } } } }
const CORNERS = JUNCTIONS.flatMap(j => j.corners.map(c => ({ ...c }))), CLOSED = ENDS.map(e => ({ ...e, f: endFrame(e), hw: ROADS[e.road].hw })), hit = { v: 99, on: null, side: 0, s: 0, off: 0 };
// v: metres beyond the kerb, below 0 on the road; on: the road; off: to the left of its middle
export function street(x, z) {
  hit.v = 99; hit.on = null; const l = grid.get(keyOf(x, z)); if (!l) return hit;
  for (const { R, s: s0 } of l) {
    let s = s0, off = 0, over = 0; for (let i = 0; i < 3; i++) { const p = R.line.at(clamp(s, 0, R.line.len - 1e-3)), dx = x - p.x, dz = z - p.z; over = dx * p.tx + dz * p.tz; off = dx * p.tz - dz * p.tx; s = clamp(s + over, 0, R.line.len); }
    const p = R.line.at(clamp(s, 0, R.line.len - 1e-3)), out = abs((x - p.x) * p.tx + (z - p.z) * p.tz), v = max(abs(off) - R.hw, out > 0.4 ? out : -99); if (v < hit.v) { hit.v = v; hit.on = R; hit.side = Math.sign(off); hit.s = s; hit.off = off; }
  }
  // the round corners of a junction
  if (hit.v > 0) for (const c of CORNERS) { const dx = x - c.C[0], dz = z - c.C[1], d = hypot(dx, dz); if (d > c.r * 2.2) continue; const a = atan2(dz, dx) - c.a0, u = atan2(sin(a), cos(a)); if (c.da > 0 ? u < 0 || u > c.da : u > 0 || u < c.da) continue; hit.v = c.r - d; hit.side = 0; if (hit.v < 0) hit.off = hit.on ? hit.on.hw : 0; }
  return hit;
}
const drop = q => { let k = 1; if (q.side) for (const d of drives) if (d.road === q.on.id && d.side === q.side) k = min(k, ss(d.w / 2 - 0.1, d.w / 2 + 0.55, abs(d.s - q.s))); return k; };
export function floorAt(x, z) {
  const q = street(x, z), v = q.v, h = heightAt(x, z); if (v > 60) return h + 0.02; if (v <= 0) return h + LOW + CROWN * max(0, 1 - (q.off / q.on.hw) ** 2);
  if (v < 1.3) { const top = LOW - 0.015 + (0.015 - LOW) * (0.16 + 0.84 * drop(q)); return h + (v < 0.03 ? LOW + (top - LOW) * v / 0.03 : top + (0.05 - top) * (v - 0.03) / 1.27); } return h + (v < EDGE.verge ? 0.035 : v < EDGE.path ? 0.04 : 0.02);
}

// town: js/world/tiles.js. bounds: of the place
export function createSpace(town, bounds, radius) {
  const world = createWorld([], bounds.w / 2, bounds.d / 2, radius), on = new Set(), at = { x: 1e9, z: 1e9, n: -1 }, near = { floors: [] }, extra = []; let nav = null; const c = { x: 1e9, z: 1e9 };
  function refresh(x, z, force) {
    const n = town.stats.made * 1000 + town.stats.dropped; if (!force && hypot(x - at.x, z - at.z) < 4 && n === at.n) return; at.x = x; at.z = z; at.n = n; const want = new Set(); near.floors.length = 0;
    for (const e of town.live.values()) { if (hypot(e.t.x - x, e.t.z - z) > SPAN + 75) continue; for (const r of e.solids) if (hypot(r.x - x, r.z - z) < SPAN + max(r.hw, r.hd)) want.add(r); for (const f of e.floors) if (hypot(f.x - x, f.z - z) < SPAN) near.floors.push(f); }
    for (const r of on) if (!want.has(r)) { world.remove(r); on.delete(r); } for (const r of want) if (!on.has(r)) { world.add(r); on.add(r); }
  }
  // the grid for finding a way lies round the hero and goes along with him; walk.js asks for it at each touch
  const shift = q => ({ x: q.x + c.x, z: q.z + c.z }), hold = v => clamp(v, -HALF + 0.4, HALF - 0.4);
  const local = { rects: [], radius }, bare = { rects: [], radius }; const wrap = src => { let own = null; const L = src ? bare : local; return { get W() { return own?.W; }, ready() { L.rects.length = 0; for (const r of world.rects) if (!(src && r.low)) L.rects.push({ ...r, x: r.x - c.x, z: r.z - c.z }); own ||= createNav({ world: L, halfW: HALF, halfD: HALF, cell: 0.24 }); own.ready(); }, room: (x, z) => own.room(x - c.x, z - c.z), nearestFree(x, z, R) { const q = own.nearestFree(hold(x - c.x), hold(z - c.z), R); return q && shift(q); }, path(x0, z0, x1, z1, R) { const q = own.path(x0 - c.x, z0 - c.z, hold(x1 - c.x), hold(z1 - c.z), R); return { ...q, path: q.path?.map(([a, b]) => [a + c.x, b + c.z]) }; } }; };
  const full = wrap(false), thin = wrap(true);
  world.nav = (low, p) => { if (p && hypot(p.x - c.x, p.z - c.z) > 6) { c.x = p.x; c.z = p.z; } nav = low ? thin : full; nav.ready(); return nav; };
  return { world, near, refresh, extra, clear() { for (const r of on) world.remove(r); on.clear(); at.x = 1e9; near.floors.length = 0; },
    groundAt(x, z) { let y = floorAt(x, z); for (const f of near.floors) { const dx = x - f.x, dz = z - f.z; if (abs(dx) + abs(dz) > f.hw + f.hd + 1) continue; const lx = dx * f.c - dz * f.s, lz = dx * f.s + dz * f.c; if (abs(lx) > f.hw || abs(lz) > f.hd) continue; y = max(y, f.y0 + (f.y1 - f.y0) * (lz + f.hd) / (2 * f.hd || 1) + (f.drape ? heightAt(x, z) : 0)); } return y; } };
}

// Circle against oriented rectangles, plus hard room bounds. No three.js, so Node can test it.
const SKIN = 1e-4, STEP = 0.06;

export function toWorldRect(c, at = { x: 0, z: 0, rot: 0 }, tag = '') {
  const s = Math.sin(at.rot), k = Math.cos(at.rot), rot = at.rot + (c.rot || 0);
  return { x: at.x + c.x * k + c.z * s, z: at.z - c.x * s + c.z * k, hw: c.w / 2, hd: c.d / 2, s: Math.sin(rot), c: Math.cos(rot), tag };
}

export function createWorld(rects, halfW, halfD, radius) {
  const R = radius, bx = halfW - R, bz = halfD - R;
  const reach = rects.map(r => Math.hypot(r.hw, r.hd) + R);

  // signed distance from the circle centre to the rect, with the push direction in world space
  const hit = { d: 0, nx: 0, nz: 0 };
  function probe(r, x, z) {
    const dx = x - r.x, dz = z - r.z;
    const lx = dx * r.c - dz * r.s, lz = dx * r.s + dz * r.c;
    const ox = Math.abs(lx) - r.hw, oz = Math.abs(lz) - r.hd;
    let nx = 0, nz = 0;
    if (ox <= 0 && oz <= 0) {
      if (ox > oz) { hit.d = ox; nx = lx < 0 ? -1 : 1; } else { hit.d = oz; nz = lz < 0 ? -1 : 1; }
    } else {
      const ex = Math.max(ox, 0) * (lx < 0 ? -1 : 1), ez = Math.max(oz, 0) * (lz < 0 ? -1 : 1);
      hit.d = Math.hypot(ex, ez); nx = ex / hit.d; nz = ez / hit.d;
    }
    hit.nx = nx * r.c + nz * r.s; hit.nz = -nx * r.s + nz * r.c;
    return hit;
  }

  // r.low: how high a thing is that one steps over. It stops nobody who walks, but it is still in the way of whatever wants to stand there (depth, free)
  const EDGE = 0.24, over = { h: 0, d: 9, nx: 0, nz: 0 };
  const solid = (x, z, tol = 1e-5) => { if (Math.max(Math.abs(x) - bx, Math.abs(z) - bz) > tol) return false; for (let i = 0; i < rects.length; i++) { const r = rects[i]; if (r.low || Math.abs(x - r.x) > reach[i] || Math.abs(z - r.z) > reach[i]) continue; if (R - probe(r, x, z).d > tol) return false; } return true; };
  let base = 0;
  const world = {
    // what lies under the feet at (x, z): h eased from its edge inwards, d to its edge, n the way out
    under(x, z) { over.h = 0; over.d = 9; for (let i = 0; i < rects.length; i++) { const r = rects[i]; if (!r.low || Math.abs(x - r.x) > reach[i] + EDGE || Math.abs(z - r.z) > reach[i] + EDGE) continue; const q = probe(r, x, z), k = Math.min(1, Math.max(0, 1 - q.d / EDGE)), h = r.low * k * k * (3 - 2 * k); if (h > over.h) { over.h = h; over.d = q.d; over.nx = q.nx; over.nz = q.nz; } } return over; },
    rects, radius: R, enabled: true,
    // reach is fixed here: add a rect at its largest, then move or shrink it freely
    add(r) { rects.push(r); reach.push(Math.hypot(r.hw, r.hd) + R); return r; },
    remove(r) { const i = rects.indexOf(r); if (i >= 0) { rects.splice(i, 1); reach.splice(i, 1); } },
    // trim(): away with everything added after mark()
    mark() { base = rects.length; }, trim() { rects.length = reach.length = Math.min(rects.length, base); },
    // > 0 means the player overlaps something
    depth(x, z) {
      let worst = Math.max(Math.abs(x) - bx, Math.abs(z) - bz);
      for (const r of rects) worst = Math.max(worst, R - probe(r, x, z).d);
      return worst;
    },
    free: (x, z, tol = 1e-5) => world.depth(x, z) <= tol,
    move(p, dx, dz) {
      const len = Math.hypot(dx, dz);
      if (!(len > 0)) return p;
      if (!world.enabled) { p.x += dx; p.z += dz; return p; }
      const n = Math.ceil(len / STEP); dx /= n; dz /= n;
      for (let i = 0; i < n; i++) {
        const x0 = p.x, z0 = p.z;
        if (settle(p, x0 + dx, z0 + dz)) continue;
        if (settle(p, x0 + dx, z0) || settle(p, x0, z0 + dz)) continue;
        break;
      }
      return p;
    },
    // nothing here that stops somebody who walks
    open: solid,
    // nearest free point, for a spawn that the layout has blocked
    nearestFree(x, z) {
      for (let r = 0; r < 6; r += 0.1) for (let a = 0; a < 6.28; a += 0.3) {
        const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
        if (world.free(px, pz)) return { x: px, z: pz };
      }
      return { x, z };
    },
  };

  function settle(p, x, z) {
    for (let it = 0; it < 8; it++) {
      let moved = false;
      for (let i = 0; i < rects.length; i++) {
        const r = rects[i];
        if (r.low || Math.abs(x - r.x) > reach[i] || Math.abs(z - r.z) > reach[i]) continue;
        const h = probe(r, x, z);
        if (h.d < R) { const k = R - h.d + SKIN; x += h.nx * k; z += h.nz * k; moved = true; }
      }
      x = Math.max(-bx, Math.min(bx, x)); z = Math.max(-bz, Math.min(bz, z));
      if (!moved) break;
    }
    if (!solid(x, z, 1e-5)) return false;
    p.x = x; p.z = z; return true;
  }
  return world;
}

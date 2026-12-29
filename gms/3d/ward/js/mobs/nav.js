// Finding a way round the furniture. Reads the same rectangles as js/engine/collide.js, live, so whatever falls over is in the way at once.
// The room becomes a grid of "how much space is here"; paths are A* over it, a slice per tick, then pulled straight. No three.js.
const { sqrt, abs, min, max, floor, ceil, hypot } = Math;
export function rectDistance(r, x, z) { const dx = x - r.x, dz = z - r.z, a = abs(dx * r.c - dz * r.s) - r.hw, b = abs(dx * r.s + dz * r.c) - r.hd; return a <= 0 && b <= 0 ? max(a, b) : hypot(max(a, 0), max(b, 0)); }

export function createNav({ world, halfW, halfD, cell = 0.2 }) {
  const W = ceil(2 * halfW / cell), D = ceil(2 * halfD / cell), N = W * D, X = i => (i + 0.5) * cell - halfW, REACH = 1.0, rects = world.rects;
  let space = new Float32Array(N), next = new Float32Array(N), at = -1, dirty = true, stamp = 0, sum = 0;
  const g = new Float32Array(N), from = new Int32Array(N), seen = new Uint32Array(N), shut = new Uint32Array(N), heap = new Int32Array(N * 4 + 8), key = new Float32Array(N * 4 + 8); let run = 0, size = 0;
  const cellOf = (x, z) => max(0, min(W - 1, floor((x + halfW) / cell))) + W * max(0, min(D - 1, floor((z + halfD) / cell)));
  const push = (i, k) => { let c = size++; while (c > 0) { const p = c - 1 >> 1; if (key[p] <= k) break; heap[c] = heap[p]; key[c] = key[p]; c = p; } heap[c] = i; key[c] = k; };
  const pop = () => { const r = heap[0], i = heap[--size], k = key[size]; let c = 0; for (;;) { let q = 2 * c + 1; if (q >= size) break; if (q + 1 < size && key[q + 1] < key[q]) q++; if (key[q] >= k) break; heap[c] = heap[q]; key[c] = key[q]; c = q; } heap[c] = i; key[c] = k; return r; };
  const print = () => { let s = rects.length; for (const r of rects) if (r.x < 900) s = (s * 31 + r.x * 7.13 + r.z * 3.7 + r.hw + r.s) % 1e6; return s; };

  // rebuilt in the background, forty rectangles at a time
  function build(n) {
    if (at < 0) { for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) next[j * W + i] = min(REACH, halfW - abs(X(i)), halfD - abs((j + 0.5) * cell - halfD)); at = 0; }
    for (const end = min(rects.length, at + n); at < end; at++) {
      const r = rects[at]; if (r.x > 900 || !(r.hw > 0)) continue; const ex = abs(r.hw * r.c) + abs(r.hd * r.s) + REACH, ez = abs(r.hw * r.s) + abs(r.hd * r.c) + REACH;
      for (let j = max(0, floor((r.z - ez + halfD) / cell)); j <= min(D - 1, floor((r.z + ez + halfD) / cell)); j++) for (let i = max(0, floor((r.x - ex + halfW) / cell)); i <= min(W - 1, floor((r.x + ex + halfW) / cell)); i++) { const d = rectDistance(r, X(i), (j + 0.5) * cell - halfD), o = j * W + i; if (d < next[o]) next[o] = d; }
    }
    if (at >= rects.length) { [space, next] = [next, space]; at = -1; dirty = false; stamp++; }
  }
  const nav = {
    W, D, cell, get stamp() { return stamp; }, get dirty() { return dirty; },
    check() { const p = print(); if (p !== sum) { sum = p; dirty = true; at = -1; } },
    tick() { if (dirty) build(40); },
    ready() { nav.check(); while (dirty) build(1e9); },
    space: (x, z) => space[cellOf(x, z)],
    // exact free distance at a point: negative = inside something
    room(x, z) { let d = min(halfW - abs(x), halfD - abs(z)); for (const r of rects) { const q = max(r.hw, r.hd) * 1.42 + d; if (abs(x - r.x) > q || abs(z - r.z) > q) continue; d = min(d, rectDistance(r, x, z)); } return d; },
    nearestFree(x, z, R) { if (nav.room(x, z) >= R) return { x, z }; for (let r = 0.1; r < 9; r += 0.1) for (let a = 0, n = max(8, r * 22 | 0); a < n; a++) { const px = x + Math.cos(a / n * 6.2832) * r, pz = z + Math.sin(a / n * 6.2832) * r; if (nav.room(px, pz) >= R + 0.005) return { x: px, z: pz }; } return null; },
    // nearest grid cell with room enough
    openCell(x, z, R) { const c = cellOf(x, z); if (space[c] >= R) return c; const ci = c % W, cj = c / W | 0; for (let r = 1; r < 14; r++) { let b = -1, d = 1e9; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (max(abs(i), abs(j)) !== r || ci + i < 0 || cj + j < 0 || ci + i >= W || cj + j >= D) continue; const o = c + i + j * W, q = i * i + j * j; if (space[o] >= R && q < d) { d = q; b = o; } } if (b >= 0) return b; } return -1; },
    // nearest spot in the largest connected piece of the place, so nobody is born in a pocket behind the sofa
    openSpot(x, z, R) {
      const id = new Int32Array(N), st = []; let n = 0, best = 0, big = 0; for (let i = 0; i < N; i++) { if (id[i] || space[i] < R) continue; n++; let c = 0; st.push(i); id[i] = n; while (st.length) { const k = st.pop(), a = k % W, b = k / W | 0; c++; for (let q = 0; q < 4; q++) { const u = a + DI[q], v = b + DJ[q]; if (u < 0 || v < 0 || u >= W || v >= D) continue; const o = v * W + u; if (!id[o] && space[o] >= R) { id[o] = n; st.push(o); } } } if (c > big) { big = c; best = n; } }
      const h = cellOf(x, z); if (id[h] === best && nav.room(x, z) >= R) return { x, z }; let d = 1e9, r = -1; for (let i = 0; i < N; i++) if (id[i] === best) { const q = (X(i % W) - x) ** 2 + (((i / W | 0) + 0.5) * cell - halfD - z) ** 2; if (q < d) { d = q; r = i; } } return r < 0 ? null : { x: X(r % W), z: ((r / W | 0) + 0.5) * cell - halfD };
    },
    straight(x0, z0, x1, z1, R) { const L = hypot(x1 - x0, z1 - z0), n = ceil(L / (cell * 0.45)); for (let i = 1; i <= n; i++) if (space[cellOf(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n)] < R) return false; return true; },
    // skip(rect) = this one can be looked over
    sees(x0, z0, x1, z1, skip) {
      for (const r of rects) { if (r.x > 900 || skip(r)) continue; const dx = x1 - x0, dz = z1 - z0, ax = (x0 - r.x) * r.c - (z0 - r.z) * r.s, az = (x0 - r.x) * r.s + (z0 - r.z) * r.c, bx = dx * r.c - dz * r.s, bz = dx * r.s + dz * r.c; let t0 = 0, t1 = 1; for (const [a, b, h] of [[ax, bx, r.hw], [az, bz, r.hd]]) { if (abs(b) < 1e-9) { if (abs(a) > h) { t0 = 2; break; } continue; } let p = (-h - a) / b, q = (h - a) / b; if (p > q) [p, q] = [q, p]; t0 = max(t0, p); t1 = min(t1, q); } if (t0 <= t1) return false; }
      return true;
    },
    // A search that can be spread over ticks: step(s, n) until s.done; s.path = [[x, z]...] or null
    search(x0, z0, x1, z1, R) { return { x0, z0, x1, z1, R, a: -1, b: -1, done: false, path: null, started: false }; },
    step(s, n) {
      if (!s.started) { s.started = true; s.a = nav.openCell(s.x0, s.z0, s.R * 0.98); s.b = nav.openCell(s.x1, s.z1, s.R); if (s.a < 0 || s.b < 0) { s.done = true; return 0; } run++; size = 0; s.run = run; g[s.a] = 0; from[s.a] = -1; seen[s.a] = run; push(s.a, 0); s.best = s.a; s.bd = 1e9; }
      if (s.run !== run) { s.started = false; return nav.step(s, n); }      // someone else used the workspace: start again
      const bi = s.b % W, bj = s.b / W | 0; let used = 0;
      while (size && used < n) {
        const c = pop(); if (shut[c] === run) continue; shut[c] = run; used++; if (c === s.b) { s.best = c; break; } const i = c % W, j = c / W | 0, hd = hypot(i - bi, j - bj); if (hd < s.bd) { s.bd = hd; s.best = c; }
        for (let q = 0; q < 8; q++) { const di = DI[q], dj = DJ[q], a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= W || b >= D) continue; const o = b * W + a; if (shut[o] === run || space[o] < s.R) continue; if (di && dj && (space[c + di] < s.R || space[c + dj * W] < s.R)) continue; const w = g[c] + (di && dj ? 1.41421 : 1) * (1 + 1.6 * max(0, s.R + 0.22 - space[o])); if (seen[o] === run && g[o] <= w) continue; seen[o] = run; g[o] = w; from[o] = c; push(o, w + hypot(a - bi, b - bj)); }
      }
      if (!size || shut[s.b] === run) { s.done = true; s.reached = shut[s.b] === run; const p = []; for (let c = s.best; c >= 0; c = from[c]) p.push([X(c % W), ((c / W | 0) + 0.5) * cell - halfD]); p.reverse(); s.path = nav.pull(p, s.R); if (s.reached && space[cellOf(s.x1, s.z1)] >= s.R) s.path[s.path.length - 1] = [s.x1, s.z1]; }
      return used;
    },
    pull(p, R) { const o = [p[0]]; let i = 0; while (i < p.length - 1) { let k = min(p.length - 1, i + 40); while (k > i + 1 && !nav.straight(p[i][0], p[i][1], p[k][0], p[k][1], R)) k--; o.push(p[k]); i = k; } return o; },
    path(x0, z0, x1, z1, R) { const s = nav.search(x0, z0, x1, z1, R); while (!s.done) nav.step(s, 1e9); return s; },
    // Everywhere one can get to from here, in one go: (x, z) => what path().reached would say. Holds until the furniture moves
    reach(x0, z0, R) {
      const a0 = nav.openCell(x0, z0, R * 0.98); if (a0 < 0) return () => false; const been = new Uint8Array(N), st = [a0]; been[a0] = 1;
      while (st.length) { const c = st.pop(), i = c % W, j = c / W | 0; for (let q = 0; q < 8; q++) { const di = DI[q], dj = DJ[q], a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= W || b >= D) continue; const o = b * W + a; if (been[o] || space[o] < R || di && dj && (space[c + di] < R || space[c + dj * W] < R)) continue; been[o] = 1; st.push(o); } }
      return (x, z) => { const b = nav.openCell(x, z, R); return b >= 0 && !!been[b]; };
    },
    // slides a circle along whatever is there
    move(p, dx, dz, R) {
      const L = hypot(dx, dz), n = max(1, ceil(L / 0.08)); let ok = true;
      for (let k = 0; k < n; k++) { const x = p.x, z = p.z; let a = x + dx / n, b = z + dz / n;
        for (let it = 0; it < 5; it++) { let hit = false; a = max(-halfW + R, min(halfW - R, a)); b = max(-halfD + R, min(halfD - R, b)); for (const r of rects) { const e = max(r.hw, r.hd) * 1.42 + R; if (abs(a - r.x) > e || abs(b - r.z) > e) continue; const ux = a - r.x, uz = b - r.z, lx = ux * r.c - uz * r.s, lz = ux * r.s + uz * r.c, ox = abs(lx) - r.hw, oz = abs(lz) - r.hd; if (ox >= R || oz >= R) continue; let nx = 0, nz = 0, d; if (ox <= 0 && oz <= 0) { if (ox > oz) { d = ox; nx = lx < 0 ? -1 : 1; } else { d = oz; nz = lz < 0 ? -1 : 1; } } else { const ex = max(ox, 0), ez = max(oz, 0); d = sqrt(ex * ex + ez * ez); if (d >= R) continue; nx = ex / d * (lx < 0 ? -1 : 1); nz = ez / d * (lz < 0 ? -1 : 1); } const q = R - d + 1e-4; a += (nx * r.c + nz * r.s) * q; b += (-nx * r.s + nz * r.c) * q; hit = true; } if (!hit) break; if (it === 4) ok = false; }
        const before = nav.room(x, z), after = ok ? R : nav.room(a, b); if (!ok && after < R - 0.01 && after <= before + 1e-6) return false; p.x = a; p.z = b; }
      return ok;
    },
  };
  nav.ready(); return nav;
}
const DI = [1, -1, 0, 0, 1, 1, -1, -1], DJ = [0, 0, 1, -1, 1, -1, 1, -1];
// How big the place is, asked of the collision world itself
export function boundsOf(world) { const F = 1e5; return { halfW: F - world.depth(F, 0) + world.radius, halfD: F - world.depth(0, F) + world.radius }; }

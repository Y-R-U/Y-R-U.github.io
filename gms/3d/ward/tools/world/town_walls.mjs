// The town on foot without a browser: node tools/world/town_walls.mjs [svg file]. Fills the ground from the parents' front path as far as somebody can walk: both footpaths of every road and every door must be reached, nothing beyond the fences.
import { registerHooks } from 'node:module'; import fs from 'node:fs';
const three = new URL('../../../../lib/three/0.160.0/three.module.js', import.meta.url).href; registerHooks({ resolve: (id, c, next) => id === 'three' ? { url: three, shortCircuit: true } : next(id, c) });
const M = await import('../../js/world/map.js'), { buildTile } = await import('../../js/world/street.js'), { street, floorAt } = await import('../../js/world/walk.js'), { NOTES } = await import('../../js/world/notes.js'), { ROADS, TILES, DOORS, EDGE } = M; let bad = 0; const fail = m => { if (++bad < 24) console.log('FAIL', m); };
const C = 0.12, X0 = -220, Z0 = -900, W = Math.round(500 / C), D = Math.round(960 / C), R = 0.24, free = new Uint8Array(W * D).fill(1), solids = [], gardens = [];
for (const t of TILES) { const it = buildTile(t); let r; do r = it.next(); while (!r.done); solids.push(...r.value.k.solids); gardens.push(...(r.value.k.homes || []).filter(h => Number.isFinite(h.gate))); }
for (const r of solids) { if (!Number.isFinite(r.x + r.z + r.hw + r.hd)) { fail('a wall that is no number'); continue; } const e = Math.hypot(r.hw, r.hd) + R; for (let j = Math.max(0, Math.floor((r.z - e - Z0) / C)); j <= Math.min(D - 1, (r.z + e - Z0) / C); j++) for (let i = Math.max(0, Math.floor((r.x - e - X0) / C)); i <= Math.min(W - 1, (r.x + e - X0) / C); i++) { const dx = X0 + (i + 0.5) * C - r.x, dz = Z0 + (j + 0.5) * C - r.z, a = Math.abs(dx * r.c - dz * r.s) - r.hw, b = Math.abs(dx * r.s + dz * r.c) - r.hd; if (Math.hypot(Math.max(a, 0), Math.max(b, 0)) < R) free[j * W + i] = 0; } }
const at = (x, z) => Math.floor((z - Z0) / C) * W + Math.floor((x - X0) / C), seen = new Uint8Array(W * D), from = new Int32Array(W * D), st = [at(-0.8, -14.4)]; seen[st[0]] = 1; let n = 0; for (let h = 0; h < st.length; h++) { const q = st[h]; n++; for (const d of [1, -1, W, -W]) { const o = q + d; if (o < 0 || o >= W * D || seen[o] || !free[o]) continue; seen[o] = 1; from[o] = q; st.push(o); } }
const near = (x, z, r) => { const n = Math.ceil(r / C), q = at(x, z); for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) if (i * i + j * j <= n * n && seen[q + j * W + i]) return true; return false; };
// The front path must be reachable straight through the fence, even without a drive.
if (!gardens.length) fail('no front gates tested');
for (const { f, gate, l } of gardens) {
  const c = Math.cos(f.yaw), s = Math.sin(f.yaw);
  // Houses beyond the roadworks have a clear path but no connection to town yet.
  const beyond = l.road === 'banksia' && f.x > 195.2;
  for (let i = -9; i <= 6; i++) {
    const x = f.x + c * gate + s * i / 10, z = f.z - s * gate + c * i / 10;
    if (!(beyond ? free : seen)[at(x, z)]) { fail('blocked gate ' + [l.road, l.no, l.fence, x, z]); break; }
  }
}
console.log('front paths checked', gardens.length);
for (const d of DOORS) { if (!near(d.x, d.z, 0.55)) fail('door not reached: ' + d.id); if (!seen[at(d.sx, d.sz)]) fail('nobody can stand outside ' + d.id); } for (const q of NOTES) if (!near(q.sx, q.sz, 0.5)) fail('cannot be read: ' + q.id);
for (const l of M.LOTS) { const f = M.frameOf(l.road, l.side, l.s), q = (lx, lz) => [f.x + Math.cos(f.yaw) * lx + Math.sin(f.yaw) * lz, f.z - Math.sin(f.yaw) * lx + Math.cos(f.yaw) * lz]; if (near(...q(0, -21), 0.6)) fail(`the back garden is open: ${l.road} ${l.side} no. ${l.no} ${l.kind}, drive ${l.drive}, ${l.w.toFixed(1)} m`); }
let paths = 0; for (const id in ROADS) { const o = ROADS[id]; if (o.beyond || o.short) continue; const L = o.line.len; for (const side of [1, -1]) for (let s = 1; s < L - 1; s += 1) { if (id === 'jubilee' && s < 7 || id === 'banksia' && (s > L - 6 || s < 74)) continue; if (M.atCorner(id, side, s, 0.5)) continue; const p = o.line.at(s, side * (o.hw + (EDGE.verge + EDGE.path) / 2)); paths++; if (!near(p.x, p.z, 0.75)) fail(`footpath blocked: ${id} side ${side} at ${s} (${p.x.toFixed(1)}, ${p.z.toFixed(1)})`); } for (let s = 1; s < L; s += 2) { if (id === 'jubilee' && s < 7 || id === 'banksia' && (s > L - 6 || s < 74)) continue; const p = o.line.at(s); if (!near(p.x, p.z, 0.5)) fail(`road blocked: ${id} at ${s}`); } }
// Only the two narrow side paths and the public frontage extend past the gardens.
const southern = TILES.filter(t => t.place);
const inLane = (x,z) => southern.some(t => {
  const { back, path, gate } = M.SOUTH;
  if (z < back) return Math.abs(x - (t.entrance + (z - back) * (t.gate - t.entrance) / (path - back))) < 1.9;
  return z <= path + 5 && x >= t.s0 && x <= t.s1 || z <= gate && Math.abs(x - t.gate) < 1.4;
});
for (const t of southern) {
  if (near(t.gate, M.SOUTH.gate + 1, .3)) fail('gate bypass ' + t.place);
  for (let x = t.s0 + 1; x < t.s1; x++) if (!near(x,M.SOUTH.path,.25)) fail('blocked southern path ' + x);
  for (let z = M.SOUTH.path; z < M.SOUTH.gate; z++) if (!near(t.gate,z,.25)) fail('blocked approach ' + t.place);
}
// how far away from a street anybody can get: gardens reach 14 m, the lanes and the hospital's grounds further
const known = new Map(), reach = (x, z) => { const m = Math.round(x) * 4096 + Math.round(z); if (!known.has(m)) { let d = 1e9; for (const id in ROADS) if (!ROADS[id].beyond) d = Math.min(d, ROADS[id].line.near(x, z).d - ROADS[id].hw); known.set(m, d); } return known.get(m); }; let first = 0; const far = new Map(); for (let j = 0; j < D; j += 4) for (let i = 0; i < W; i += 4) { if (!seen[j * W + i]) continue; const x = X0 + (i + 0.5) * C, z = Z0 + (j + 0.5) * C; const d = reach(x, z); const most = x > 170 && z < -560 ? 52 : x < 145 && z > -385 && z < -300 && x > 95 ? 40 : EDGE.front + 13.8; if (d > most && !(z > -6 && inLane(x,z))) { const k = `${Math.round(x / 8) * 8},${Math.round(z / 8) * 8}`; far.set(k, (far.get(k) || 0) + 1); first = 1; } } // the places where the way out begins
if (first) { const out = new Map(), xz = q => [X0 + (q % W + 0.5) * C, Z0 + (Math.floor(q / W) + 0.5) * C], memo = new Map(), dist = (x, z) => { const m = Math.round(x) * 4096 + Math.round(z); if (memo.has(m)) return memo.get(m); let d = 1e9; for (const id in ROADS) if (!ROADS[id].beyond) d = Math.min(d, ROADS[id].line.near(x, z).d - ROADS[id].hw); memo.set(m, d); return d; }; for (let i = 0; i < st.length; i += 9973) { let q = st[i], [x, z] = xz(q); if (dist(x, z) < 45 || x > 170 && z < -560) continue; while (q && dist(...xz(q)) > 19) q = from[q]; const k = xz(q).map(v => Math.round(v / 3) * 3).join(); out.set(k, (out.get(k) || 0) + 1); } if (out.size) fail('ways out: ' + [...out].slice(0, 12).map(([k, n]) => `(${k}) ${n}`).join('  ')); }
for (const [k, c] of far) if (c > 3) fail(`one gets behind the houses near ${k}`);
// no step higher than a stair where one walks
let steep = 0; for (let j = 0; j < D; j += 3) for (let i = 0; i < W; i += 3) if (seen[j * W + i] && i % 9 === 0) { const x = X0 + (i + 0.5) * C, z = Z0 + (j + 0.5) * C, a = floorAt(x, z), b = floorAt(x + 0.12, z); if (!Number.isFinite(a)) { fail('height is no number'); break; } if (Math.abs(a - b) > 0.2) steep++; } if (steep > 0) fail('steps too high: ' + steep); void street;
if (process.argv[2]) { const K = 3, w = Math.floor(W / K), h = Math.floor(D / K), px = Buffer.alloc(w * h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) px[j * w + i] = seen[j * K * W + i * K] ? 220 : free[j * K * W + i * K] ? 90 : 0; fs.writeFileSync(process.argv[2], Buffer.concat([Buffer.from(`P5 ${w} ${h} 255\n`), px])); }
console.log(JSON.stringify({ solids: solids.length, walkable_m2: Math.round(n * C * C), paths })); console.log(bad ? `${bad} FAILED` : 'OK'); process.exit(bad ? 1 : 0);

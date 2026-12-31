// The town round the car: tiles are made in slices while driving, shown near or far, and thrown away behind it. Trees near by are drawn many at once.
import * as THREE from 'three';
import { TILES, TREES, heightAt } from './map.js';
import { buildTile, leafGeometry } from './street.js';
import { growTree, TREE_KINDS } from './plants.js';
import { material, depth } from './shading.js';
import { Mesh3 } from './mesh.js';
const { hypot, min, max, cos, sin } = Math;
export const REACH = { low: [170, 70, 20], medium: [215, 85, 26], high: [260, 100, 32], ultra: [300, 130, 45] };      // tiles, full detail, nearest version of trees

export function instanced(geo, mat, cap, extra = false) {
  const g = new THREE.InstancedBufferGeometry(); g.setIndex(geo.index); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); const A = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4), B = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4), C = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3); for (const [k, a] of [['iA', A], ['iB', B], ['iC', C]]) { a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); } void extra; g.instanceCount = 0;
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.matrixAutoUpdate = false; m.visible = false;
  return { m, g, n: 0, cap, start() { this.n = 0; }, put(x, y, z, s, yaw, r = 1, gg = 1, b = 1) { if (this.n >= cap) return; const i = this.n++; A.array.set([x, y, z, s], i * 4); B.array.set([cos(yaw), sin(yaw), 0, 0], i * 4); C.array.set([r, gg, b], i * 3); }, lean(x, z) { B.array[(this.n - 1) * 4 + 2] = x; B.array[(this.n - 1) * 4 + 3] = z; },
    send() { g.instanceCount = this.n; m.visible = this.n > 0; if (!this.n) return; for (const [a, k] of [[A, 4], [B, 4], [C, 3]]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * k); a.needsUpdate = true; } } };
}

export function createTown({ quality = 'high' } = {}) {
  const [far, near, close] = REACH[quality] || REACH.high, group = new THREE.Group(), casters = { hard: new THREE.Group(), cut: new THREE.Group(), many: new THREE.Group() }, live = new Map(), byTile = new Map(), sphere = new THREE.Sphere(), fr = new THREE.Frustum(), pm = new THREE.Matrix4(); group.name = 'town'; let busy = null, dead = false; const stats = { made: 0, dropped: 0, worst: 0, wait: 0, tiles: 0 };
  for (const t of TILES) byTile.set(t.id, TREES.filter(q => q.road === t.road && q.at >= t.s0 && q.at < t.s1).map(q => ({ ...q, y: heightAt(q.x, q.z) })));
  // trees: a near and a middle version of each kind, and the middle one once more for the sun
  const shapes = TREE_KINDS.map(k => [0, 1].map(l => { const m = new Mesh3(); growTree(m, k, l); return m.geometry(); })), sets = {}; TREE_KINDS.forEach((k, i) => { const n = TREES.filter(t => t.kind === k).length; sets[k] = { l: shapes[i].map(g => instanced(g, material('cut', { inst: true }), min(n, 90))), sun: instanced(shapes[i][1], depth('cut', true), min(n, 90)), r: { gum: 7.5, brush: 5, plane: 5.4, jac: 5, bottle: 2.7, frangi: 2.4, cypress: 3.2, palm: 5 }[k], h: { gum: 7, brush: 4.6, plane: 5, jac: 4.2, bottle: 2.4, frangi: 2, cypress: 3, palm: 4.6 }[k] }; for (const s of sets[k].l) group.add(s.m); casters.many.add(sets[k].sun.m); });
  const dist = (t, x, z) => hypot(t.x - x, t.z - z);
  function finish(t, { k, g }) {
    const h = k.geometry(), l = g.n ? leafGeometry(g) : null, mesh = (geo, m, to) => { const o = new THREE.Mesh(geo, m); o.position.set(t.x, 0, t.z); o.matrixAutoUpdate = false; o.updateMatrix(); o.updateMatrixWorld(true); o.matrixWorldAutoUpdate = false; o.name = t.id; to.add(o); return o; };
    const e = { t, hard: mesh(h, material('hard'), group), sunHard: mesh(h, depth('hard'), casters.hard), leaves: null, sunLeaves: null, near: null, trees: byTile.get(t.id), gates: k.gates || [], solids: k.solids, floors: k.floors, homes: k.homes || [], window: k.window }; if (l) { e.leaves = mesh(l, material('cut'), group); e.sunLeaves = mesh(l.clone(), depth('cut'), casters.cut); const p = l.userData.parts; e.sunLeaves.geometry.setDrawRange(p[0], p[1] - p[0]); e.sunLeaves.geometry.userData = {}; e.sunLeaves.geometry.setAttribute("position", l.attributes.position); } live.set(t.id, e); stats.made++; return e;
  }
  function drop(e) { for (const o of [e.hard, e.leaves, e.sunHard, e.sunLeaves]) if (o) { o.removeFromParent(); o.geometry.dispose(); } live.delete(e.t.id); stats.dropped++; }
  const next = (x, z) => { let best = null, d0 = far; for (const t of TILES) if (!live.has(t.id) && busy?.t !== t) { const d = dist(t, x, z); if (d < d0) { d0 = d; best = t; } } return best; };
  // one slice of work, at most `ms`
  function work(x, z, ms) {
    const t0 = performance.now(); let n = 0; do { if (!busy) { const t = next(x, z); if (!t) break; busy = { t, it: buildTile(t) }; } const a = performance.now(), r = busy.it.next(); if (r.done) { const t = busy.t; busy = null; finish(t, r.value); stats.worst = max(stats.worst, performance.now() - a); break; } stats.worst = max(stats.worst, performance.now() - a); n++; } while (performance.now() - t0 < ms && n < 400); stats.wait = busy ? 1 : 0; return !!busy;
  }
  const api = {
    group, casters, live, stats, shapes, sets,
    gates(x, z, dt) {
      for (const e of live.values()) if (e.near) for (const gate of e.gates) swingGate(e, gate, x, z, dt);
    },
    // everything round a point, behind a loading picture
    async fill(x, z, turn, reach = far) { for (;;) { const t = next(x, z); if (dead || !t || dist(t, x, z) > reach) break; const it = buildTile(t); let r; do { r = it.next(); await turn(); } while (!r.done); finish(t, r.value); await turn(); } },
    // the nearest tile that is missing within 45 m, all at once; false when there is none
    near45(x, z) { const t = next(x, z); if (!t || dist(t, x, z) > 45) return false; const it = buildTile(t); let r; do r = it.next(); while (!r.done); finish(t, r.value); return true; },
    update(camera, x, z, ms = 2) {
      work(x, z, ms); for (const e of live.values()) { const d = dist(e.t, x, z); if (d > far + 45) { drop(e); continue; } const n = d < near + (e.near ? 8 : 0); if (n !== e.near) { e.near = n; const h = e.hard.geometry; h.setDrawRange(0, n ? h.index.count : h.userData.big); if (e.leaves) { const p = e.leaves.geometry.userData.parts; n ? e.leaves.geometry.setDrawRange(p[0], p[2] - p[0]) : e.leaves.geometry.setDrawRange(0, p[1]); } } }
      fr.setFromProjectionMatrix(pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); const c = camera.position; for (const k in sets) for (const s of sets[k].l) s.start();
      for (const e of live.values()) if (e.near) for (const t of e.trees) { const S = sets[t.kind]; sphere.center.set(t.x, t.y + S.h * t.s, t.z); sphere.radius = S.r * t.s; if (!fr.intersectsSphere(sphere)) continue; const v = 1 + 0.10 * t.tint; S.l[hypot(t.x - c.x, t.z - c.z) < close * (t.kind === 'gum' ? 1.25 : 1) ? 0 : 1].put(t.x, t.y, t.z, t.s, t.yaw, v, v, 1); }
      for (const k in sets) for (const s of sets[k].l) s.send(); stats.tiles = live.size;
    },
    // trees that may throw a shadow into the square round (x, z)
    shade(x, z, r) { for (const k in sets) sets[k].sun.start(); for (const e of live.values()) for (const t of e.trees) if (hypot(t.x - x, t.z - z) < r) sets[t.kind].sun.put(t.x, t.y, t.z, t.s, t.yaw); for (const k in sets) sets[k].sun.send(); },
    triangles: () => [...live.values()].reduce((n, e) => n + e.hard.geometry.index.count / 3 + (e.leaves?.geometry.index.count || 0) / 3, 0),
    dispose() { dead = true; busy = null; for (const e of [...live.values()]) drop(e); for (const k in sets) for (const s of [...sets[k].l, sets[k].sun]) s.g.dispose(); shapes.flat().forEach(g => g.dispose()); },
  };
  return api;
}

// Rotate just the gate's vertices inside the street batch. Restore from the closed
// pose every time so the packed normals never accumulate rounding errors.
function swingGate(tile, gate, x, z, dt) {
  const { c, s, start, end } = gate, dx = x - gate.x, dz = z - gate.z;
  const across = Math.abs(dx * c - dz * s), depth = dx * s + dz * c;
  if (across > 1.25 || Math.abs(depth) > 1.85) gate.target = 0;
  else if (!gate.target && across < 0.85 && Math.abs(depth) < 1.48)
    gate.target = (gate.angle || depth) < 0 ? -1 : 1;
  if (gate.angle === gate.target) return;
  const step = Math.min(dt, 0.1) * 4;
  gate.angle += Math.max(-step, Math.min(step, gate.target - gate.angle));
  const a = gate.angle * Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a);
  const hx = gate.x - tile.t.x - c * 0.5, hz = gate.z - tile.t.z + s * 0.5;
  const attrs = (gate.hard ? tile.hard : tile.leaves).geometry.attributes;
  const pos = attrs.position, normal = attrs.normal.data;
  gate.rest ||= pos.array.slice(start * 3, end * 3);
  gate.normals ||= normal.array.slice(start * 4, end * 4);
  for (let i = start; i < end; i++) {
    const j = (i - start) * 3, k = (i - start) * 4;
    const u = gate.rest[j] - hx, v = gate.rest[j + 2] - hz;
    pos.array[i * 3] = hx + ca * u + sa * v;
    pos.array[i * 3 + 2] = hz - sa * u + ca * v;
    normal.array[i * 4] = Math.round(ca * gate.normals[k] + sa * gate.normals[k + 2]);
    normal.array[i * 4 + 2] = Math.round(-sa * gate.normals[k] + ca * gate.normals[k + 2]);
  }
  // An offscreen tile can wait several frames for its next GPU upload.
  if (!pos.updateRanges.some(r => r.start === start * 3)) pos.addUpdateRange(start * 3, (end - start) * 3);
  if (!normal.updateRanges.some(r => r.start === start * 4)) normal.addUpdateRange(start * 4, (end - start) * 4);
  pos.needsUpdate = normal.needsUpdate = true;
}

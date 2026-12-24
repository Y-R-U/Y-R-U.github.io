// Toolbox for magical forms. A form file exports { build(k, e), poses(step, info), light }; see README in index.js.
import * as THREE from 'three';
import { merge, mtx, apply, surf, tube as fullTube, lathe, ball as fullBall, spline, noise, rng, rbox, plate, roundPoly, pillow, xf, shade } from '../../props/geo.js';
import { Rig, hash } from '../../twin/rig.js';
import { KINDS } from '../../twin/kinds.js';
import { hook, WARD_LOOK } from '../../twin/look.js';
export { surf, lathe, spline, noise, rng, rbox, plate, roundPoly, pillow, xf, shade };

// small things get by with fewer sides
export const ball = (x, y = x, z = x, seg = 12) => { const m = Math.max(x, y, z); return fullBall(x, y, z, m < 0.014 ? Math.min(seg, 5) : m < 0.03 ? Math.min(seg, 6) : m < 0.06 ? Math.min(seg, 9) : seg); };
export const tube = (path, r, o = {}) => { const m = typeof r === 'function' ? Math.max(r(0), r(0.5), r(0.25)) : r; return fullTube(path, r, { ...o, radial: Math.min(o.radial ?? 8, m < 0.006 ? 3 : m < 0.012 ? 4 : m < 0.022 ? 5 : m < 0.05 ? 6 : 99) }); };
const FLORA = { vertexColors: true, side: THREE.DoubleSide };
export const MATS = {
  flora: hook(Object.assign(new THREE.MeshLambertMaterial(FLORA), { name: 'magic-flora' }), 'flora', WARD_LOOK),
  sap: hook(Object.assign(new THREE.MeshLambertMaterial(FLORA), { name: 'magic-sap' }), 'sap', WARD_LOOK),
};
const col = new THREE.Color();

export class Form {
  constructor(rig) { this.rig = rig; this.lists = new Map(); this.opts = new Map(); this.m = new THREE.Matrix4(); this.name = 'main'; this.seed = 0; }
  // later adds go to this part. Options as in rig.js: pivot, loose (step at which it comes off), flat, hidden
  part(name, o = {}) { if (!this.opts.has(name)) this.opts.set(name, o); this.name = name; return this; }
  at(p, r, fn, s) { const o = this.m; this.m = o.clone().multiply(mtx(p, r, s)); fn(this); this.m = o; return this; }
  // glow 0..1; sway: how far the wind moves it, a number or (x, y, z) => number in the form's own space; wet gives the shiny material;
  // grain 0..1: roughness of stone or bark; moss: green grows on what faces up.
  // mode: see look.js (eye, breath, flame, flow, pool, float) with ph = phase 0..1, val = number or (x, y, z) => number and u = (x, y, z) => [a, b], both in the geometry's own space
  add(geo, color, { glow = 0, sway = 0, wet = false, grain = 0.3, moss = false, mode = 0, ph = 0, val = 0, u: uvOf = null, p, r, s } = {}) {
    const g = geo.clone(), raw = g.attributes.position.array.slice(); if (p || r || s) apply(g, mtx(p, r, s)); apply(g, this.m); mend(g);
    const P = g.attributes.position, n = P.count, c = new Float32Array(n * 4), u = new Float32Array(n * 2), w = new Float32Array(n * 2), k = g.attributes.k, wind = (this.seed++ * 0.618) % 1, still = grain + (moss ? 2 : 0); col.set(color);
    for (let i = 0; i < n; i++) {
      const q = k ? k.getX(i) : 1, x = raw[i * 3], y = raw[i * 3 + 1], z = raw[i * 3 + 2]; c[i * 4] = col.r * q; c[i * 4 + 1] = col.g * q; c[i * 4 + 2] = col.b * q; c[i * 4 + 3] = 1 - (typeof glow === 'function' ? glow(P.getX(i), P.getY(i), P.getZ(i)) : glow);
      if (uvOf) [u[i * 2], u[i * 2 + 1]] = uvOf(x, y, z); else { u[i * 2] = typeof sway === 'function' ? sway(P.getX(i), P.getY(i), P.getZ(i)) : sway; u[i * 2 + 1] = wind; }
      w[i * 2] = mode ? mode + 0.98 * (ph % 1) + 0.005 : 0; w[i * 2 + 1] = mode ? typeof val === 'function' ? val(x, y, z) : val : still;
    }
    g.deleteAttribute('k'); g.setAttribute('color', new THREE.BufferAttribute(c, 4)); g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); g.setAttribute('uv1', new THREE.BufferAttribute(w, 2));
    const key = this.name + (wet ? '|sap' : '|flora'); if (!this.lists.has(key)) this.lists.set(key, []); this.lists.get(key).push(g); return this;
  }
  finish() {
    const nodes = new Map();
    for (const [key, list] of this.lists) {
      const [name, m] = key.split('|'), g = merge(list), o = new THREE.Mesh(g, MATS[m]); o.name = m; o.castShadow = o.receiveShadow = true;
      if (name === 'main') { this.rig.body.add(o); continue; }
      if (!nodes.has(name)) {
        const q = { ...this.opts.get(name) }, b = new THREE.Box3(); for (const [k2, l2] of this.lists) if (k2.startsWith(name + '|')) l2.forEach(x => { x.computeBoundingBox(); b.union(x.boundingBox); });
        const w = b.getSize(new THREE.Vector3()); q.pivot ||= b.getCenter(new THREE.Vector3()).toArray(); q.flat ??= w.y < 0.6 * Math.min(w.x, w.z); q.size ??= (q.flat ? w.y : w.x) / 2;
        nodes.set(name, this.rig.part(name, q));
      }
      nodes.get(name).add(o);
    }
  }
}

// ---- shapes several forms share ----
// four triangles: folded along the rib, bent down at the tip
function foldedLeaf(len, w, fold, bend, wide = 0.4) {
  const g = new THREE.BufferGeometry(), y = v => -bend * len * v * v, up = w / 2 * fold, P = [0, 0, 0, -w / 2, up + y(wide), wide * len, w / 2, up + y(wide), wide * len, 0, y(1), len, 0, y(wide), wide * len], n = [0, 1, bend * 0.4], N = [];
  for (const q of [[0, 1, 0.1 + bend * 0.3], [fold * 1.2, 1, bend], [-fold * 1.2, 1, bend], [0, 1, bend * 1.6], [0, 1, bend]]) { const l = Math.hypot(...q); N.push(...q.map(v => v / l)); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(10).fill(0), 2)); g.setIndex([0, 1, 4, 0, 4, 2, 1, 3, 4, 4, 3, 2]); g.setAttribute('k', new THREE.Float32BufferAttribute([0.42, 0.95, 0.95, 1.2, 0.62], 1)); return g;
}
export const leaf = (len, w, fold = 0.25, bend = 0.3) => foldedLeaf(len, w, fold, bend, 0.45);
export const blade = (h, w, lean) => surf((u, v) => [(u - 0.5) * w * (1 - v * 0.9), h * v * (1 - 0.12 * v), lean * v * v], 1, 2, { grid: { u: [0, 1], v: [0, 0.5, 1] } });
export function rock(w, h, d, seed, rough = 0.03, div = 3) { const g = rbox(w, h, d, Math.min(w, h, d) * 0.16, 1, [1 + Math.round(w * div * 2), 1 + Math.round(h * div * 2), 1 + Math.round(d * div * 2)]), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = q => noise((x + z * 0.7) * 5 + seed + q, y * 6 + z * 4 + q * 3); p.setXYZ(i, x + n(0) * rough, y + n(5) * rough, z + n(9) * rough); } g.computeVertexNormals(); return weld(g); }
// smooth the seams computeVertexNormals leaves where faces share positions but not vertices
// tips and poles can come out with no normal at all, which turns into black blocks in the mirrored floor: give them their faces' own
const mend = g => {
  const n = g.attributes.normal, p = g.attributes.position, ix = g.index?.array, bad = new Map(); for (let i = 0; i < n.count; i++) if (!(n.getX(i) ** 2 + n.getY(i) ** 2 + n.getZ(i) ** 2 > 0.01)) bad.set(i, new THREE.Vector3());
  if (!bad.size) return; const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), N = ix ? ix.length : p.count;
  for (let t = 0; t < N; t += 3) { const q = ix ? [ix[t], ix[t + 1], ix[t + 2]] : [t, t + 1, t + 2]; if (!q.some(i => bad.has(i))) continue; a.fromBufferAttribute(p, q[0]); b.fromBufferAttribute(p, q[1]).sub(a); c.fromBufferAttribute(p, q[2]).sub(a); b.cross(c); for (const i of q) bad.get(i)?.add(b); }
  for (const [i, v] of bad) { if (!(v.lengthSq() > 0)) v.set(0, 1, 0); v.normalize(); n.setXYZ(i, v.x, v.y, v.z); }
};
function weld(g) { const p = g.attributes.position, n = g.attributes.normal, m = new Map(); const key = i => [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.round(v * 5e3)).join(); for (let i = 0; i < p.count; i++) { const k = key(i), a = m.get(k) || [0, 0, 0]; a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i); m.set(k, a); } for (let i = 0; i < p.count; i++) { const a = m.get(key(i)), l = Math.hypot(...a) || 1; n.setXYZ(i, a[0] / l, a[1] / l, a[2] / l); } return g; }
export const bone = (len, r) => lathe([[0, 0], [r * 1.5, r * 0.5], [r * 1.9, r * 1.5], [r * 1.1, r * 3.2], [r * 0.8, len * 0.5], [r * 1.1, len - r * 3.2], [r * 1.9, len - r * 1.5], [r * 1.5, len - r * 0.5], [0, len]], 6, { crease: 180 });
export function mushroom(k, x, y, z, h, color, glow = 0.55) { k.at([x, y, z], [noise(x * 40, z * 9) * 0.3, 0, noise(z * 40, x * 9) * 0.3], () => { k.add(lathe([[h * 0.13, 0], [h * 0.08, h * 0.5], [h * 0.1, h * 0.85]], 5, { crease: 180 }), '#cfd8c4', { glow: 0.12 }); k.add(lathe([[h * 0.08, h * 0.78], [h * 0.42, h * 0.74], [h * 0.4, h * 0.86], [h * 0.25, h * 1.02], [0, h * 1.1]], 8, { crease: 120 }), color, { glow }); }); }
// a carved sign: one stave with twigs, sometimes a ring. Never a letter anyone could read.
export function rune(k, x, y, z, s, seed, color, o = {}) {
  const R = rng(seed + 3), line = (a, b, c, d, w = 1) => k.add(tube([[x + a * s, y + b * s, z], [x + (a + c) / 2 * s, y + (b + d) / 2 * s, z + s * 0.012], [x + c * s, y + d * s, z]], t => s * 0.036 * w * (0.45 + 0.55 * Math.sin(Math.PI * Math.min(1, t * 0.8 + 0.2))), { radial: 4, cap: false }), color, { glow: 0.85, grain: 0, ...o });
  line(0, 0, 0, 1, 1.25); const n = 2 + (R() * 2 | 0); let last = 0.12; for (let i = 0; i < n; i++) { const h = last + 0.1 + R() * 0.2, up = R() < 0.6 ? 0.2 : -0.18, both = R() < 0.6, q = R() < 0.5 ? 1 : -1, w = 0.2 + R() * 0.12; line(0, h, q * w, h + up, 0.9); if (both) line(0, h, -q * w, h + up, 0.9); last = h; if (last > 0.75) break; }
  if (R() < 0.55) k.add(tube(Array.from({ length: 11 }, (_, i) => [x + Math.sin(i * 0.6283) * s * 0.11, y + s * 1.12 + Math.cos(i * 0.6283) * s * 0.11, z]), s * 0.026, { radial: 4, cap: false }), color, { glow: 0.85, grain: 0, ...o });
}
// a ball that looks at you and blinks. open 0..1: how far the lids part
export const eye = (k, r, color, { open = 0.8, ph = 0, ...o } = {}) => k.add(fullBall(r, r, r, o.seg || 16), color, { wet: false, mode: 1, ph, val: (x, y) => y / r, u: () => [open, 0], ...o });
export const flame = (k, x, y, z, h, ph = 0) => k.add(lathe([[0, 0], [h * 0.16, h * 0.12], [h * 0.2, h * 0.3], [h * 0.12, h * 0.62], [h * 0.04, h * 0.88], [0, h]], 7, { crease: 180 }), '#ffb45a', { glow: 1, mode: 3, ph, val: (a, b) => b, u: (a, b) => [0, b / h], p: [x, y, z] });
export function candle(k, x, y, z, h, r = 0.02, ph = 0, color = '#e9dfc4') {
  k.add(shade(lathe([[r * 1.7, 0], [r * 1.5, h * 0.06], [r * 1.02, h * 0.14], [r, h * 0.9], [r * 1.1, h * 0.97], [r * 0.8, h], [r * 0.5, h * 0.94], [0, h * 0.93]], 9, { crease: 90 }), (a, b) => 0.7 + 0.5 * b / h), color, { p: [x, y, z], grain: 0.1, glow: (a, b) => 0.12 + 0.4 * Math.max(0, (b - y) / h) ** 3 });
  for (let i = 0; i < 2; i++) { const a = ph * 40 + i * 2.4; k.add(ball(r * 0.3, h * 0.2, r * 0.3, 5), color, { p: [x + Math.cos(a) * r * 0.95, y + h * 0.76, z + Math.sin(a) * r * 0.95], grain: 0.1, glow: 0.2 }); } flame(k, x, y + h * 0.93, z, 0.045 + r * 0.9, ph);
}
// a root or branch through the given points, with knots
export function root(k, pts, r0, r1 = r0 * 0.3, { n = 14, radial = 7, color = '#5a4431', seed = 1, ...o } = {}) {
  const path = spline(pts, n); k.add(shade(tube(path, t => (r0 + (r1 - r0) * t) * (1 + 0.22 * noise(t * 9 + seed, seed)), { radial }), (x, y, z) => 0.72 + 0.5 * noise(x * 30 + z * 24, y * 13 + seed)), color, { grain: 0.85, ...o }); return path;
}
const GREENS = ['#3b6b2f', '#557f34', '#2b5538', '#7d9440'];
export const sprig = (k, p, R, n = 5, size = 0.08, o = {}) => { for (let i = 0; i < n; i++) { const a = R() * 6.283, z = size * (0.7 + 0.6 * R()); k.add(cheapLeaf(z, z * 0.62), (o.colors || GREENS)[R() * (o.colors || GREENS).length | 0], { grain: 0.15, sway: 0.2, ...o, p: [p[0], p[1], p[2]], r: [0.2 + R() * 0.9, a, 0] }); } };
export const cheapLeaf = (l, w) => foldedLeaf(l, w, 0.35, 0.3);
export function skull(k, s, eye) {
  k.add(ball(s * 0.5, s * 0.48, s * 0.58, 14), '#d9d2bd', { p: [0, s * 0.55, -s * 0.05] }); k.add(rbox(s * 0.55, s * 0.34, s * 0.42, s * 0.12, 2), '#cfc7b0', { p: [0, s * 0.2, s * 0.28] });
  for (const q of [-1, 1]) { k.add(ball(s * 0.15, s * 0.16, s * 0.1, 10), '#0b0908', { p: [q * s * 0.2, s * 0.52, s * 0.44] }); k.add(ball(s * 0.06, s * 0.06, s * 0.05, 8), eye, { glow: 1, p: [q * s * 0.2, s * 0.52, s * 0.51] }); k.add(lathe([[0, 0], [s * 0.055, s * 0.02], [s * 0.03, s * 0.16], [0, s * 0.2]], 5), '#e8e2cf', { p: [q * s * 0.17, s * 0.09, s * 0.44], r: [Math.PI - 0.1, 0, 0] }); }
  k.add(xf(lathe([[0, 0], [s * 0.05, 0], [0, s * 0.12]], 3), null, null, null), '#15100e', { p: [0, s * 0.31, s * 0.49] }); for (let i = -2; i <= 2; i++) k.add(rbox(s * 0.07, s * 0.09, s * 0.05, s * 0.015), '#e8e2cf', { p: [i * s * 0.09, s * 0.05, s * 0.46] });
}

export function buildForm(def, entity, { floorFree }) {
  const object = new THREE.Group(); object.name = 'magic:' + entity.kind; object.userData.entity = entity; object.position.set(entity.x, 0, entity.z); object.rotation.y = entity.rot;
  let handle = null;
  const rig = new Rig(entity, object, { floorFree, points() {
    const out = [];
    for (const c of handle.chunks) { const p = rig.parts.get(c.groups[0].node.name); if (p && (p.loose || p.hidden)) continue; REST(c); for (let i = 0; i < c.pos.length; i++) out.push(c.pos[i]); }
    return out;
  } });
  const k = new Form(rig); def.build(k, entity); k.finish();
  const names = [...rig.parts.values()];
  // things on a wall: askew, hanging by a corner, on the floor against the wall; the same as the real ones in twin/real.js
  const turn = (r, pv) => { const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...r)), q = new THREE.Vector3(...pv).applyMatrix4(m); return { p: [pv[0] - q.x, pv[1] - q.y, pv[2] - q.z], r }; };
  function wallPose(step) {
    if (!step) return {}; const P = rig.points(), b = new THREE.Box3().setFromArray(P), sgn = hash(entity.id) < 0.5 ? -1 : 1, pv = def.pivot || [sgn > 0 ? b.min.x + 0.03 : b.max.x - 0.03, b.max.y - 0.03, 0], low = b.max.x - b.min.x > 0.7 ? 0.5 : 1;
    if (step === 1) return { body: turn([-0.02, 0, -sgn * 0.09 * low], pv) };
    if (step === 2 || !entity.drop) { const o = turn([-0.07, 0, -sgn * (step === 3 ? 0.7 : 0.42) * low], pv); o.p[2] += 0.015; return { body: o }; }
    const r = [-0.17, 0, sgn * 0.1], m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...r)), v = new THREE.Vector3(), a = new THREE.Box3(); for (let i = 0; i < P.length; i += 3) a.expandByPoint(v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(m));
    return { body: { p: [entity.drop[0] - (a.min.x + a.max.x) / 2, -a.min.y, entity.drop[1] - KINDS[entity.kind].drop[1] / 2 - a.min.z], r, floor: true } };
  }
  return {
    object, rig, light: def.light, prepare() {},
    attach(h) { handle = h; for (const p of names) if (p.hidden) p.g.scale.setScalar(1e-4), p.g.position.copy(p.pivot).multiplyScalar(1 - 1e-4); return names.some(p => p.hidden); },
    setStep(step, info = {}) {
      const c = Math.cos(entity.rot), s = Math.sin(entity.rot), d = info.dir || { x: 1, z: 0 }, side = d.x * c - d.z * s < 0 ? -1 : 1, poses = { ...(def.wall ? wallPose(step) : null), ...def.poses?.(step, { e: entity, side }) };
      for (const [n, q] of Object.entries(poses)) if (q.floor && q.floor !== true && rig.parts.get(n)) { const p = rig.parts.get(n); p.fixed = q.floor; if (p.down) p.spot = null; }
      rig.setStep(step, poses, info);
    },
    update: dt => rig.update(dt),
  };
}
import { rest as REST } from '../../twin/batch.js';

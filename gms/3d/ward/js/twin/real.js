// How the real props break. Everything is made from the props' own geometry: connected pieces are found once, on the first blow, and
// given to parts that can bend, slide or drop. A few small extras (spilt water, crumpled paper, a cracked screen) wait hidden inside.
import * as THREE from 'three';
import { mat } from '../props/materials.js';
import { ball, lathe, surf, tube, noise, xf, merge } from '../props/geo.js';
import { KINDS } from './kinds.js';
import { Rig, hash } from './rig.js';
import { islands, rest, regroup } from './batch.js';

const BACK = { 1: 0.14, 2: 0.5, 3: 0.33, 4: 0.74 }, col = new THREE.Color();      // BACK: how far each bed's backrest is raised
const mesh = (m, g, color) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); col.set(color); for (let i = 0; i < n; i++) col.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); const o = new THREE.Mesh(g, mat(m)); o.name = m; o.castShadow = m !== 'clear'; o.receiveShadow = m !== 'clear'; return o; };
const touch = (a, b, gap) => [0, 1, 2].every(k => a.min[k] <= b.max[k] + gap && b.min[k] <= a.max[k] + gap);

// joins pieces that touch into things: a cup with its handle, a vase with its flowers
function things(list, gap = 0.004, max = 14) {
  const out = [];
  for (const i of list) {
    const near = out.filter(o => o.items.some(j => touch(i, j, gap))), t = { items: [i], min: [...i.min], max: [...i.max] };
    for (const o of near) { out.splice(out.indexOf(o), 1); t.items.push(...o.items); for (let k = 0; k < 3; k++) { t.min[k] = Math.min(t.min[k], o.min[k]); t.max[k] = Math.max(t.max[k], o.max[k]); } }
    out.push(t);
  }
  const vol = o => o.max.reduce((v, m, k) => v * (m - o.min[k] + 0.01), 1);
  return out.sort((a, b) => vol(b) - vol(a)).slice(0, max);
}

const above = y => i => i.min[1] > y - 0.006;
const paper = seed => { const g = ball(0.036, 0.03, 0.034, 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + 0.3 * noise(p.getX(i) * 60 + seed, p.getY(i) * 60 + p.getZ(i) * 40); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } g.computeVertexNormals(); return g; };
const puddle = (r, seed) => wobble(lathe([[0, 0.0045], [r * 0.85, 0.0045], [r, 0.001]], 26, { crease: 180 }), seed);
function wobble(g, seed) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.28 * Math.sin(a * 2 + seed) * Math.cos(a * 3 + seed * 2) + 0.12 * Math.sin(a * 5 + seed); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k * 0.8); } return g; }
function crack(w, h, seed) {                               // thin bright splinters from one point, flat in xy
  const l = [], cx = (hash('c', seed) - 0.5) * w * 0.5, cy = (hash('d', seed) - 0.5) * h * 0.5, inside = (x, y) => [Math.max(-w / 2, Math.min(w / 2, x)), Math.max(-h / 2, Math.min(h / 2, y)), 0], r = Math.max(w, h), t = r * 0.0035 + 0.0004;
  for (let i = 0; i < 11; i++) { let a = i * 0.571 + hash('a', seed + i) * 0.4; const pts = [[cx, cy, 0]]; let x = cx, y = cy; for (let k = 0; k < 4; k++) { x += Math.cos(a) * r * 0.17; y += Math.sin(a) * r * 0.17; a += (hash('b', seed + i * 9 + k) - 0.5) * 0.8; const q = inside(x, y); pts.push(q); if (q[0] !== x || q[1] !== y) break; } l.push(tube(pts, t, { radial: 3, cap: false })); }
  for (const f of [0.1, 0.22]) l.push(tube(Array.from({ length: 12 }, (_, i) => inside(cx + Math.cos(i * 0.571) * r * f * (0.8 + 0.4 * hash('r', i + seed)), cy + Math.sin(i * 0.571) * r * f)), t * 0.7, { radial: 3, cap: false }));
  return merge(l);
}

const hand = e => (e.facts.variant ?? e.facts.bay) % 2 ? 1 : -1;      // even bays have the lamp on the other side
// split(list, api): hands pieces to parts. extras(api): hidden bits, added before merging. poses(step, info): see rig.js
const REAL = {
  bed: {
    split(l, a) {
      const cloth = l.filter(i => /linen|blanket|vinyl/.test(i.mat)), pillow = cloth.filter(i => i.mat === 'linen' && i.max[0] - i.min[0] < 0.75 && i.mid[2] < -0.5), lying = cloth.filter(i => !pillow.includes(i));
      const top = things(pillow, 0.002, 2); top.forEach((t, i) => a.loose('pillow' + i, t, 2, true));
      const mattress = a.part('mattress', { pivot: [0, 0.52, 0], loose: 2 }); a.give(mattress, lying, (x, y, z) => z >= -0.075);
      a.give(a.part('headend', { pivot: [0, 0.52, -0.075], parent: mattress }), lying, (x, y, z) => z < -0.075);
      for (const s of [-1, 1]) a.give(a.part(s < 0 ? 'railL' : 'railR', { pivot: [s * 0.488, 0.42, 0.24], loose: 3, flat: true, size: 0.02 }), l.filter(i => /plastic|steel|print/.test(i.mat) && Math.abs(i.mid[0]) > 0.45 && i.mid[0] * s > 0 && i.min[2] > -0.12 && i.max[2] < 0.6 && i.min[1] > 0.09 && i.max[1] < 0.9 && i.max[0] - i.min[0] < 0.08));
    },
    poses(step, { e, side }) {
      const s = e.spill || side, off = !!e.spill, back = BACK[e.facts.variant] || 0, rail = s < 0 ? 'railL' : 'railR', o = {};
      if (step === 1) { o.mattress = { p: [s * 0.05, 0.004, 0.03], r: [0, s * 0.045, 0] }; o[rail] = { p: [s * 0.03, -0.02, 0], r: [0.13, 0.05 * s, -s * 0.42] }; }
      if (step >= 2) {
        o.mattress = { floor: off ? { p: step === 2 ? [s * 0.66, 0.31 - 0.52, 0.3] : [s * 0.72, 0.33 - 0.52, 0.3], r: [0, s * 0.05, -s * (step === 2 ? 0.76 : 0.86)] } : { p: [s * 0.08, 0.012, 0.01], r: [0, s * 0.035, -s * 0.03] } };
        if (off) o.headend = { r: [-back, 0, 0] }; else if (step === 3) o.body = { r: [0.05, 0, s * 0.045], p: [0, 0.03, 0] }; o[rail] = { p: [s * 0.05, -0.06, 0.02], r: [0.2, 0, -s * 0.7] };
      }
      return o;
    },
  },
  curtain: { cloth: true },
  ivstand: {
    extras(a) { const p = a.extra('puddle', { loose: 2, flat: true, size: 0.001, at: 'along' }); p.add(mesh('clear', puddle(0.34, 2), '#5f8290')); p.children[0].geometry.translate(0, 0.002, 0); },
    split(l, a) {
      things(l.filter(i => i.min[1] > 1.7 && /clear|print/.test(i.mat) || i.mat === 'plastic' && i.min[1] > 1.7 && i.max[1] < 1.9), 0.012, 2).forEach((t, i) => a.loose('bag' + i, t, 3, true, [0, 1.98, 0]));
    },
    poses: (step, { side }) => step === 1 ? { body: { r: [0, 0, 0] }, bag0: { r: [0.25, 0.7, side * 0.3] }, bag1: { r: [-0.2, -0.6, 0.35] } } : step === 2 ? { bag0: { r: [0.1, 0.9, 0.2] } } : {},
  },
  cabinet: {
    split(l, a) {
      const up = l.filter(above(0.85)).filter(i => i.max[0] - i.min[0] < 0.4); things(up).forEach((t, i) => a.loose('item' + i, t, 2));
      a.give(a.part('drawer', { pivot: [0, 0.75, 0.2] }), l.filter(i => i.min[2] > 0.19 && i.min[1] > 0.6 && i.max[1] < 0.84)); a.give(a.part('door', { pivot: [0.2, 0.31, 0.2] }), l.filter(i => i.min[2] > 0.19 && i.min[1] > 0.1 && i.max[1] < 0.5));
    },
    poses: step => ({ drawer: { p: [[0, 0, 0], [0.004, -0.004, 0.09], [0.01, -0.02, 0.16], [0.03, -0.05, 0.2]][step], r: [step * 0.04, 0, step * 0.02] }, door: { r: [0, [0, 0.35, 1.1, 1.9][step], step === 3 ? 0.12 : 0] } }),
  },
  overbed: { split(l, a) { things(l.filter(above(0.853)).filter(i => i.max[0] - i.min[0] < 0.6)).forEach((t, i) => a.loose('item' + i, t, 2)); a.give(a.part('top', { pivot: [0, 0.82, 0] }), l.filter(i => i.min[1] > 0.79 && i.max[0] - i.min[0] > 0.6)); },
    poses: step => ({ top: { r: [[0, 0, 0], [0, 0, 0.05], [0.1, 0, 0.12], [0.3, 0.1, 0.28]][step] } }) },
  armchair: { split(l, a) { const v = l.filter(i => i.mat === 'vinyl' && i.min[1] > 0.32 && i.max[1] < 0.52 && i.max[0] - i.min[0] > 0.4); a.loose('cushion', things(v, 0.004, 1)[0], 2, true); things(l.filter(i => i.mat === 'blanket'), 0.004, 1).forEach(t => a.loose('towel', t, 2, true)); things(l.filter(i => i.mat === 'vinyl' && i.min[1] > 0.94), 0.004, 1).forEach(t => a.loose('headrest', t, 3, true)); },
    poses: step => step === 1 ? { cushion: { p: [0.02, 0.03, 0.05], r: [0.08, 0.12, 0.03] } } : {} },
  bins: {
    extras(a) { for (let i = 0; i < 9; i++) { const g = a.extra('rubbish' + i, { loose: 2, flat: true, size: 0.026 }); g.add(mesh('linen', paper(i * 7), ['#f1f1ec', '#dfe8ea', '#7fa9cf', '#f4efe2'][i % 4])); } },
    split(l, a) { for (const s of [-1, 1]) { const lid = l.filter(i => i.min[1] > 0.625 && i.mid[0] * s > 0); a.loose(s < 0 ? 'lidL' : 'lidR', things(lid, 0.004, 1)[0], 3, true, [s * 0.2, 0.633, -0.17]); } },
    poses: step => step === 1 ? { lidL: { r: [-0.5, 0, 0] }, lidR: { r: [-0.22, 0, 0.05] } } : step === 2 ? { lidL: { r: [-1.7, 0, 0] }, lidR: { r: [-1.1, 0, 0.1] } } : {},
  },
  obs_trolley: { split(l, a) { things(l.filter(above(0.919)).filter(i => i.max[0] - i.min[0] < 0.5)).forEach((t, i) => a.loose('item' + i, t, 2)); [[0.18, 0.375], [0.37, 0.545], [0.54, 0.675], [0.67, 0.765], [0.77, 0.865]].forEach(([y, z], n) => a.give(a.part('drawer' + n, { pivot: [0, (y + z) / 2, 0.2] }), l.filter(i => i.min[2] > 0.185 && i.min[1] > y && i.max[1] < z && i.max[0] - i.min[0] < 0.55))); },
    poses: step => step ? { drawer1: { p: [0, 0, 0.05 * step] }, drawer3: { p: [0, 0, 0.07 * step], r: [step * 0.03, 0, 0] }, drawer4: { p: [0.01, 0, 0.03 * step], r: [0, step * 0.03, 0] } } : {} },
  wheelchair: { split(l, a) { for (const s of [-1, 1]) { const w = l.filter(i => i.mid[0] * s > 0.25 && Math.hypot(i.mid[1] - 0.303, i.mid[2] + 0.14) < 0.29 && i.max[1] < 0.61 && i.min[0] * s > 0.2 && i.max[2] < 0.17); a.give(a.part(s < 0 ? 'wheelL' : 'wheelR', { pivot: [s * 0.268, 0.303, -0.14], loose: s > 0 ? 3 : 0, size: 0.035 }), w); } },
    poses: step => step ? { wheelL: { r: [step * 0.7, 0, [0, 0.05, 0.16, 0.34][step]] }, wheelR: { r: [step * -0.5, 0, [0, 0, -0.13, 0][step]] } } : {} },
  plant: {
    extras(a) { const g = a.extra('soil', { loose: 2, flat: true, size: 0.001, at: 'along' }); const p = wobble(lathe([[0, 0.05], [0.08, 0.04], [0.17, 0.012], [0.22, 0.001]], 22, { crease: 180 }), 5); for (let i = 0; i < p.attributes.position.count; i++) p.attributes.position.setY(i, p.attributes.position.getY(i) * (1 + 0.5 * noise(p.attributes.position.getX(i) * 40, p.attributes.position.getZ(i) * 40))); p.computeVertexNormals(); g.add(mesh('matte', p, '#4a372a')); },
    // Each leaf is a separate island in both meshes, independent of its vertex count.
    split(l, a) { l.filter(i => i.mat === 'leaf').forEach((i, n) => { if (n % 3 === 0) a.loose('leaf' + n, { items: [i], min: i.min, max: i.max }, n % 2 ? 2 : 3, true); }); },
  },
  sidetable: { split(l, a) { things(l.filter(i => i.min[1] > 0.55 && i.max[0] - i.min[0] < 0.4), 0.006).forEach((t, i) => a.loose('item' + i, t, 2)); } },
  monitor: { wall: true, pivot: [0, 1.46, 0.02], screen: true },
  tv: { wall: true, pivot: [-0.45, 3.6, 0.04], screen: true },
  whiteboard: { wall: true }, clock: { wall: true }, glovebox: { wall: true },
  headwall: { split(l, a) { things(l.filter(i => i.min[2] > 0.095 && i.max[1] < 1.565), 0.006).forEach((t, i) => a.loose('item' + i, t, i ? 3 : 2)); a.give(a.part('lamp', { pivot: [-0.98 * hand(a.entity), 1.6, 0.035] }), l.filter(i => i.min[1] > 1.565 && i.max[2] > 0.08)); a.give(a.part('sign', { pivot: [0.13, 2.13, 0.01] }), l.filter(i => i.min[1] > 1.86 && i.min[0] > -0.14 && i.max[0] < 0.14)); a.give(a.part('rail', { pivot: [-1.1, 1.42, 0] }), l.filter(i => i.min[1] > 1.24 && i.max[1] < 1.6 && i.min[2] <= 0.095)); },
    poses: (step, { e }) => ({ lamp: { r: [step * 0.12, step * 0.3 * hand(e), step * 0.25 * hand(e)] }, sign: { r: [0, 0, [0, 0.06, 0.4, 0.95][step]] }, rail: { r: [0, 0, [0, -0.008, -0.02, -0.045][step]], p: [0, 0, step * 0.006] } }) },
  sink: { split(l, a) { a.give(a.part('basin', { pivot: [0.28, 0.8, 0] }), l.filter(i => i.min[1] > 0.3 && i.max[1] < 1.12)); a.give(a.part('box', { pivot: [-0.36, 1.35, 0] }), l.filter(i => i.min[0] > -0.47 && i.max[0] < -0.33 && i.min[1] > 1.1)); a.give(a.part('towels', { pivot: [0.62, 1.58, 0] }), l.filter(i => i.min[0] > 0.35 && i.min[1] > 1.15)); },
    poses: step => ({ basin: { r: [step * 0.03, 0, [0, 0.03, 0.07, 0.13][step]] }, box: { r: [0, 0, step * -0.18] }, towels: { r: [0, 0, [0, 0, 0.12, 0.3][step]] } }) },
  radiator: { poses: step => ({ body: { p: [0, [0, -0.01, -0.03, -0.06][step], step * 0.008], r: [step * 0.02, 0, [0, 0.008, 0.02, 0.036][step]] } }) },
};

// info: { entity, floorFree, extra: false }
export function buildReal(entity, object, { floorFree }) {
  const def = REAL[entity.kind] || {}, rig = new Rig(entity, object, { points, floorFree }), names = new Set();
  let handle = null, split = false, shapes = null;
  const part = (n, o) => { names.add(n); return rig.part(n, o); }, lists = new Map();
  const api = {
    part, entity,
    extra: (n, o) => { const g = part(n, { hidden: true, ...o }); rig.parts.get(n).extra = true; return g; },
    give(node, items, test) { const l = lists.get(node) || []; for (const i of items) { const p = i.chunk.pos; l.push([i.chunk, test ? i.verts.filter(v => test(p[v * 3], p[v * 3 + 1], p[v * 3 + 2])) : i.verts]); } lists.set(node, l); return node; },
    loose(n, t, from, soft = false, pivot = null) {
      if (!t) return; const w = t.max.map((v, k) => v - t.min[k]), mid = t.min.map((v, k) => (v + t.max[k]) / 2), thin = w[1] <= Math.min(w[0], w[2]) || !soft && w[1] < 0.6 * Math.min(w[0], w[2]) ? 1 : w[2] < w[0] ? 2 : 0, flat = thin === 1;
      const g = part(n, { pivot: pivot || mid, loose: from, flat, lie: thin === 2 ? 'x' : 'z', size: Math.max(0.003, w[thin] / 2) }), p = rig.parts.get(n); p.w = w; if (pivot) p.mid = mid; api.give(g, t.items);
    },
  };
  def.extras?.(api);
  if (def.screen) {
    const s = object.getObjectByName('screen'); if (s) {
      s.geometry.computeBoundingBox(); const b = s.geometry.boundingBox;
      const g = api.extra('crack', {}); g.add(mesh('gloss', xf(crack(b.max.x - b.min.x, b.max.y - b.min.y, entity.id.length + (entity.facts.bay || 0)), [(b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2, b.max.z + 0.0015], null), '#dfe9ec'));
    }
  }

  function points() {                                      // everything still attached to the body
    const out = [];
    for (const c of handle.chunks) { rest(c); for (const g of c.groups) { let p = g.node; while (p && p !== rig.body && p !== object) p = p.parent; const q = rig.parts.get(g.node.name); if (p !== rig.body || q && (q.loose || q.extra)) continue; const l = g.idx, n = l ? l.length : c.count; for (let j = 0; j < n; j += 1) { const v = (l ? l[j] : j) * 3; out.push(c.pos[v], c.pos[v + 1], c.pos[v + 2]); } } }
    return out;
  }
  function prepare() {
    if (split) return; split = true;
    if (def.cloth) { if (handle.chunks.some(c => c.mesh.material.name === 'curtain')) shapes = clothShapes(handle, entity); return; }
    if (!def.split) return;
    def.split(handle.chunks.filter(c => !rig.parts.get(c.groups[0].node.name)?.extra).flatMap(islands), api); regroup(handle, lists);
  }
  // wall things: askew, hanging by a corner, on the floor against the wall
  function wallPose(step) {
    const P = points(), min = [9, 9, 9], max = [-9, -9, -9]; for (let i = 0; i < P.length; i++) { const k = i % 3; min[k] = Math.min(min[k], P[i]); max[k] = Math.max(max[k], P[i]); }
    const sgn = hash(entity.id) < 0.5 ? -1 : 1, pv = def.pivot || [sgn > 0 ? min[0] + 0.03 : max[0] - 0.03, max[1] - 0.03, 0], turn = (r, pivot) => { const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...r)), q = new THREE.Vector3(...pivot).applyMatrix4(m); return { p: [pivot[0] - q.x, pivot[1] - q.y, pivot[2] - q.z], r }; };
    if (step === 0) return {}; const low = max[0] - min[0] > 0.7 ? 0.5 : 1;
    if (step === 1) return { body: turn([-0.02, 0, -sgn * 0.09 * low], pv) };
    if (step === 2 || !entity.drop) { const b = turn([-0.07, 0, -sgn * (step === 3 ? 0.7 : 0.42) * low], pv); b.p[2] += 0.015; return { body: b }; }
    const r = [-0.17, 0, sgn * 0.1], m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...r)), v = new THREE.Vector3(), lo = [9, 9, 9], hi = [-9, -9, -9];
    for (let i = 0; i < P.length; i += 3) { v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(m); lo[0] = Math.min(lo[0], v.x); lo[1] = Math.min(lo[1], v.y); lo[2] = Math.min(lo[2], v.z); hi[0] = Math.max(hi[0], v.x); }
    return { body: { p: [entity.drop[0] - (lo[0] + hi[0]) / 2, -lo[1], entity.drop[1] - KINDS[entity.kind].drop[1] / 2 - lo[2]], r, floor: true } };
  }
  let cloth = null;
  return {
    object, rig, prepare, get busy() { return !!cloth; },
    attach(h) { handle = h; for (const p of rig.parts.values()) if (p.hidden) p.g.scale.setScalar(1e-4), p.g.position.copy(p.pivot); return rig.parts.size > 0; },
    setStep(step, info = {}) {
      if (!step && !split) return; prepare();
      if (def.cloth) { if (shapes) cloth = { from: shapes.now(), to: step, t: info.animate === false ? 1 : 0 }; rig.setStep(step, {}, info); return; }
      const c = Math.cos(entity.rot), s = Math.sin(entity.rot), d = info.dir || { x: 1, z: 0 }, side = d.x * c - d.z * s < 0 ? -1 : 1, poses = def.wall ? wallPose(step) : def.poses?.(step, { e: entity, side }) || {};
      if (def.screen && step >= 2) poses.crack = { s: 1 };
      if (step === 1) for (const p of rig.parts.values()) if (p.loose && p.w && !poses[p.name] && !p.extra) {     // small things slide or tip where they stand
        const r = k => hash(entity.id + p.name, k), tip = !p.flat && r(1) < 0.5; poses[p.name] = { p: [(r(2) - 0.5) * 0.06, tip ? ((p.lie === 'x' ? p.w[2] : p.w[0]) - p.w[1]) / 2 : 0, (r(3) - 0.5) * 0.06], r: tip ? p.lie === 'x' ? [Math.PI / 2, 0, 0] : [0, 0, r(4) < 0.5 ? -Math.PI / 2 : Math.PI / 2] : [0, (r(5) - 0.5) * 0.9, 0] };
      }
      for (const [n, q] of Object.entries(poses)) if (q.floor && q.floor !== true) { const p = rig.parts.get(n); p.fixed = q.floor; if (p.down) p.spot = null; }
      rig.setStep(step, poses, info);
    },
    update(dt) {
      let on = rig.update(dt);
      if (cloth) { cloth.t = Math.min(1, cloth.t + dt / 0.7); shapes.blend(cloth.from, cloth.to, cloth.t * cloth.t * (3 - 2 * cloth.t)); if (cloth.t === 1) cloth = null; on = true; }
      return on;
    },
  };
}

// The curtain is one long sheet per side; its steps are four shapes of the same vertices.
function clothShapes(h, e) {
  const f = e.facts.variant % 2 ? -1 : 1, TOP = 2.305, H = 1.97, sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const c = h.chunks.find(k => k.mesh.material.name === 'curtain'); rest(c);
  const g = c.groups[0], ix = c.mesh.geometry.index.array, half = new Uint8Array(c.count), ends = [[9, -9], [9, -9]];
  for (let i = 0; i < c.count; i++) { const k = half[i] = Math.abs(c.pos[i * 3] - f * -1.4) < 0.4 ? 0 : 1, z = c.pos[i * 3 + 2]; ends[k][0] = Math.min(ends[k][0], z); ends[k][1] = Math.max(ends[k][1], z); }
  const steps = [{ pos: c.pos, nor: c.nor }];
  for (const s of [1, 2, 3]) {
    const pos = new Float32Array(c.pos.length), nor = new Float32Array(c.pos.length);
    for (let i = 0; i < c.count; i++) {
      const k = half[i], x0 = f * (k ? 1.85 : -1.4), [z0, z1] = ends[k], L = z1 - z0, inward = k ? -f : f; let x = c.pos[i * 3], y = c.pos[i * 3 + 1], z = c.pos[i * 3 + 2];
      const u = (z - z0) / L, w = (TOP - y) / H, q = x - x0, weak = k ? 0.6 : 1;
      if (s < 3) {
        const drop = s === 1 ? 0.42 * weak * sm(0.42, 1, u) : (0.25 + 1.45 * weak) * sm(0.12, 0.85, u);
        y -= drop * (1 - 0.12 * w); x += inward * (0.1 * drop * w + 0.03 * Math.sin(w * 7 + u * 9) * drop); z -= L * 0.32 * drop * sm(0.1, 1, u) * (1 - 0.5 * w);
      } else {
        const b = w - 0.5, a = u - 0.5, lump = 0.5 + 0.5 * noise(u * 5 + k * 9 + e.facts.variant, w * 4), dome = Math.max(0, 1 - (b * b * 3.4 + a * a * 2.6));
        x = x0 + b * 0.62 + inward * 0.05 + q * 0.35 + 0.05 * noise(u * 6, w * 5 + 3); z = z0 + L * 0.5 + a * (L * 0.75 + 0.2) + 0.07 * noise(w * 6 + 9, u * 5); y = 0.012 + dome * (0.07 + 0.17 * lump) + Math.abs(q) * 0.55 * dome + 0.012 * lump;
      }
      const low = 0.012 + 0.03 * (0.5 + 0.5 * noise(u * 14, w * 9)) + Math.abs(q) * 0.3;
      if (y < low) { const over = low - y; y = low + Math.min(0.1, over * 0.12); x += inward * over * 0.38 * (0.6 + 0.4 * noise(u * 8 + k, w * 6)); z += over * 0.12 * noise(w * 9, u * 7); }
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
    }
    for (let k = c.at; k < c.at + c.n; k += 3) { const [A, B, C] = [0, 1, 2].map(j => (ix[k + j] - c.start) * 3), ux = pos[B] - pos[A], uy = pos[B + 1] - pos[A + 1], uz = pos[B + 2] - pos[A + 2], vx = pos[C] - pos[A], vy = pos[C + 1] - pos[A + 1], vz = pos[C + 2] - pos[A + 2], n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; for (const v of [A, B, C]) for (let j = 0; j < 3; j++) nor[v + j] += n[j]; }
    for (let i = 0; i < nor.length; i += 3) { const l = Math.hypot(nor[i], nor[i + 1], nor[i + 2]) || 1; nor[i] /= l; nor[i + 1] /= l; nor[i + 2] /= l; }
    steps.push({ pos, nor });
  }
  const cur = { pos: Float32Array.from(c.pos), nor: Float32Array.from(c.nor) }; g.pos = cur.pos; g.nor = cur.nor;
  return { now: () => ({ pos: cur.pos.slice(), nor: cur.nor.slice() }), blend(a, to, t) { const b = steps[to]; for (let i = 0; i < cur.pos.length; i++) { cur.pos[i] = a.pos[i] + (b.pos[i] - a.pos[i]) * t; cur.nor[i] = a.nor[i] + (b.nor[i] - a.nor[i]) * t; } g.dirty = true; } };
}

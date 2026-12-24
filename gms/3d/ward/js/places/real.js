// How a place's things break. Like js/twin/real.js, but the parts are named while the thing is built instead of being found afterwards, and a part
// may also change shape from step to step (a bush shedding its leaves). Registered per kind with defineKinds().
import * as THREE from 'three';
import { Rig, hash } from '../twin/rig.js';
import { rest } from '../twin/batch.js';
import { KINDS } from '../twin/kinds.js';
import { skin } from '../twin/skins.js';

const DEFS = {};
export function defineKinds(kinds, defs) {
  Object.assign(KINDS, kinds); Object.assign(DEFS, defs);
  if (!skin.placeReal) { const ward = skin.real; skin.placeReal = true; skin.real = (e, ctx) => DEFS[e.kind] ? buildPlaceReal(e, ctx.object, ctx) : ward(e, ctx); }
}
const rot = (r, pivot) => { const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...r)), q = new THREE.Vector3(...pivot).applyMatrix4(m); return { p: [pivot[0] - q.x, pivot[1] - q.y, pivot[2] - q.z], r }; };
export { rot as turnAbout, hash };

export function buildPlaceReal(entity, object, { floorFree }) {
  const def = DEFS[entity.kind], kind = KINDS[entity.kind], opts = object.userData.parts || {}, groups = object.children.filter(c => c.name.startsWith('part:')), box = new THREE.Box3(); groups.forEach(g => g.removeFromParent());
  const rig = new Rig(entity, object, { points, floorFree }), shapes = []; let handle = null, morph = null, B = null;
  for (const g of groups) {
    const name = g.name.slice(5), o = opts[name]; box.makeEmpty(); for (const m of g.children) { m.geometry.computeBoundingBox(); box.union(m.geometry.boundingBox); }
    const w = box.getSize(new THREE.Vector3()).toArray(), mid = box.getCenter(new THREE.Vector3()).toArray(), thin = w[1] <= Math.min(w[0], w[2]) || o.flat ? 1 : w[2] < w[0] ? 2 : 0;
    if (o.size === 0.001) mid[1] = box.min.y;      // spills lie on their underside
    const p = rig.part(name, { pivot: mid, flat: thin === 1, lie: thin === 2 ? 'x' : 'z', size: Math.max(0.003, w[thin] / 2), ...o, parent: o.parent ? rig.parts.get(o.parent).g : undefined });
    Object.assign(rig.parts.get(name), { w, extra: !!o.hidden, still: !!o.still }); p.add(...g.children);
  }
  function points() {                                      // everything still attached to the body
    const out = []; for (const c of handle.chunks) { const p = rig.parts.get(c.groups[0].node.name); if (p && (p.loose || p.extra)) continue; rest(c); for (let i = 0; i < c.pos.length; i++) out.push(c.pos[i]); }
    return out;
  }
  const bounds = () => { if (B) return B; const P = points(); B = { min: [9, 9, 9], max: [-9, -9, -9] }; for (let i = 0; i < P.length; i++) { const k = i % 3; B.min[k] = Math.min(B.min[k], P[i]); B.max[k] = Math.max(B.max[k], P[i]); } return B; };
  // wall things: askew, hanging by a corner, on the floor against the wall
  function hung(step) {
    if (!step) return {}; const b = bounds(), sgn = hash(entity.id) < 0.5 ? -1 : 1, pv = [sgn > 0 ? b.min[0] + 0.03 : b.max[0] - 0.03, b.max[1] - 0.03, 0], low = b.max[0] - b.min[0] > 0.6 ? 0.5 : 1;
    if (step === 1) return { body: rot([-0.02, 0, -sgn * 0.12 * low], [0, b.max[1], 0]) };
    if (step === 2 || !entity.drop) { const q = rot([-0.07, 0, -sgn * (step === 3 ? 0.7 : 0.45) * low], pv); q.p[2] += 0.015; return { body: q }; }
    const a = def.flop ? -1.48 : -0.2, r = [a, 0, sgn * (def.flop ? 0.14 : 0.06)], q = floorAt(r); return { body: { p: [entity.drop[0] - q.x, -q.y, entity.drop[1] - kind.drop[1] / 2 - q.z], r, floor: true } };
  }
  function floorAt(r) { const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...r)), v = new THREE.Vector3(), P = points(), lo = [9, 9, 9], hi = [-9, -9, -9]; for (let i = 0; i < P.length; i += 3) { v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(m); lo[0] = Math.min(lo[0], v.x); hi[0] = Math.max(hi[0], v.x); lo[1] = Math.min(lo[1], v.y); lo[2] = Math.min(lo[2], v.z); hi[2] = Math.max(hi[2], v.z); } return { x: (lo[0] + hi[0]) / 2, y: lo[1], z: lo[2], cz: (lo[2] + hi[2]) / 2 }; }
  // things standing on furniture: nudged, tipped over where they stand, then on the floor in front
  function perched(step) {
    if (!step) return {}; const b = bounds(), s = hash(entity.id, 3) < 0.5 ? -1 : 1, base = [s * Math.min(0.08, (b.max[0] - b.min[0]) / 2), b.min[1], 0];
    if (step === 1) return { body: { p: [s * 0.025, 0, 0.02], r: [0, s * 0.35, 0] } };
    const flat = def.upright, r = flat ? [0.03, s * 0.6, s * 0.05] : [0.08, s * 0.5, -s * 1.5], q = floorAt(r);
    if (step === 2 || !entity.drop) return { body: { p: [-q.x * 0.6 + base[0] * 0.3, b.min[1] - q.y, -q.cz * 0.8], r } };
    return { body: { p: [entity.drop[0] - q.x, -q.y, entity.drop[1] - q.cz], r, floor: true } };
  }
  return {
    object, rig, prepare() {}, get busy() { return !!morph; },
    attach(h) {
      handle = h; for (const p of rig.parts.values()) if (p.hidden) { p.g.scale.setScalar(1e-4); p.g.position.copy(p.pivot); }
      for (const [n, fn] of Object.entries(def.shapes || {})) for (const c of h.chunks) if (c.groups[0].node.name === n) shapes.push({ c, fn });
      return rig.parts.size > 0 || shapes.length > 0;
    },
    setStep(step, info = {}) {
      const c = Math.cos(entity.rot), s = Math.sin(entity.rot), d = info.dir || { x: 0, z: 1 }, dir = [d.x * c - d.z * s, d.x * s + d.z * c], side = dir[0] < 0 ? -1 : 1;
      const base = kind.mode === 'drop' ? kind.perched ? perched(step) : hung(step) : {}, poses = { ...base, ...def.poses?.(step, { e: entity, side, dir, v: entity.facts.variant, base }) };
      if (step === 1) for (const p of rig.parts.values()) if (p.loose && !p.still && !poses[p.name] && !p.extra) { const r = k => hash(entity.id + p.name, k); poses[p.name] = { p: [(r(2) - 0.5) * 0.05, 0, (r(3) - 0.5) * 0.05], r: [0, (r(5) - 0.5) * 0.8, 0] }; }
      for (const [n, q] of Object.entries(poses)) if (q.floor && q.floor !== true) { const p = rig.parts.get(n); p.fixed = q.floor; if (p.down) p.spot = null; }
      if (shapes.length) {
        for (const q of shapes) {
          if (!q.pos) { rest(q.c); q.pos = Float32Array.from(q.c.pos); q.nor = Float32Array.from(q.c.nor); const g = q.c.groups[0]; g.pos = q.pos; g.nor = q.nor; }
          q.from = { pos: q.pos.slice(), nor: q.nor.slice() }; q.to = step ? q.fn(step, { pos: q.c.pos, nor: q.c.nor, count: q.c.count, e: entity, dir, v: entity.facts.variant }) : q.c;
        }
        morph = { t: info.animate === false ? 1 : 0, step };
      }
      rig.setStep(step, poses, info);
    },
    update(dt) {
      let on = rig.update(dt);
      if (morph) {
        morph.t = Math.min(1, morph.t + dt / 0.85); const t = morph.t, k = t * t * (3 - 2 * t);
        for (const q of shapes) { const { from: a, to: b } = q, lift = q.to.lift || 0; for (let i = 0; i < q.pos.length; i++) { q.pos[i] = a.pos[i] + (b.pos[i] - a.pos[i]) * k; q.nor[i] = a.nor[i] + (b.nor[i] - a.nor[i]) * k; } if (lift && t < 1) for (let i = 0; i < q.pos.length; i += 3) { const m = Math.hypot(b.pos[i] - a.pos[i], b.pos[i + 2] - a.pos[i + 2]); q.pos[i + 1] += Math.sin(Math.PI * t) * Math.min(0.35, m) * lift; } q.c.groups[0].dirty = true; }
        if (t === 1) morph = null; on = true;
      }
      return on;
    },
  };
}

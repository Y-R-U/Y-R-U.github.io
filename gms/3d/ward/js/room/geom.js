import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ROOM } from '../layout.js';

const W = ROOM.w / 2, D = ROOM.d / 2;

// Wall frames: local x runs along the wall, y up, z out into the room. SIGN turns a world coordinate into local x.
export const SIGN = { n: 1, s: -1, e: 1, w: -1 };
export const FRAME = {
  n: new THREE.Matrix4().makeTranslation(0, 0, -D),
  s: new THREE.Matrix4().makeRotationY(Math.PI).setPosition(0, 0, D),
  e: new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(W, 0, 0),
  w: new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(-W, 0, 0),
};

const srgb = (hex) => new THREE.Color(hex);

export function rbox(w, h, d, r = 0.004) {
  r = Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4);
  if (r <= 0.0005) return new THREE.BoxGeometry(w, h, d);
  const g = new THREE.BoxGeometry(1, 1, 1, 3, 3, 3), p = g.attributes.position, n = g.attributes.normal;
  const half = [w / 2, h / 2, d / 2], v = [0, 0, 0], c = [0, 0, 0], q = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    for (let k = 0; k < 3; k++) {
      const t = p.getComponent(i, k), s = Math.sign(t), edge = Math.abs(t) > 0.4;
      v[k] = s * (edge ? half[k] : half[k] - r);
      c[k] = s * (half[k] - r);
    }
    q.set(v[0] - c[0], v[1] - c[1], v[2] - c[2]).normalize();
    p.setXYZ(i, c[0] + q.x * r, c[1] + q.y * r, c[2] + q.z * r);
    n.setXYZ(i, q.x, q.y, q.z);
  }
  return g;
}

// Sweep a 2D profile [[out, y], ...] along local x from a to b. Smooth normals unless `flat`.
export function sweep(profile, a, b, { caps = true, flat = false } = {}) {
  const pos = [], nor = [], uv = [], idx = [];
  const seg = [];
  for (let i = 0; i < profile.length - 1; i++) {
    const dz = profile[i + 1][0] - profile[i][0], dy = profile[i + 1][1] - profile[i][1], l = Math.hypot(dz, dy) || 1;
    seg.push([dy / l, -dz / l]);
  }
  const nAt = (i, s) => {
    if (flat) return seg[s];
    const p = seg[Math.max(0, i - 1)], q = seg[Math.min(seg.length - 1, i)];
    if (p[0] * q[0] + p[1] * q[1] < 0.5) return seg[s];
    const l = Math.hypot(p[0] + q[0], p[1] + q[1]);
    return [(p[0] + q[0]) / l, (p[1] + q[1]) / l];
  };
  for (let s = 0; s < seg.length; s++) {
    const o = pos.length / 3;
    for (const i of [s, s + 1]) for (const x of [a, b]) {
      const m = nAt(i, s);
      pos.push(x, profile[i][1], profile[i][0]); nor.push(0, m[1], m[0]); uv.push(x, profile[i][1]);
    }
    idx.push(o, o + 1, o + 2, o + 2, o + 1, o + 3);
  }
  if (caps) for (const [x, dir] of [[a, -1], [b, 1]]) {
    const o = pos.length / 3;
    const tris = THREE.ShapeUtils.triangulateShape(profile.map(p => new THREE.Vector2(p[0], p[1])), []);
    for (const p of profile) { pos.push(x, p[1], p[0]); nor.push(dir, 0, 0); uv.push(p[0], p[1]); }
    for (const t of tris) {
      const [A, B, C] = t.map(i => profile[i]);
      const ccw = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]);
      idx.push(...((ccw > 0) === (dir < 0) ? [t[0], t[1], t[2]] : [t[0], t[2], t[1]]).map(i => i + o));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

export function tube(points, r, seg = 6, per = 6) {
  const c = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)), false, 'catmullrom', 0.2);
  return new THREE.TubeGeometry(c, Math.max(2, (points.length - 1) * per), r, seg, false);
}

// Collects geometry per material key and emits one merged mesh for each.
export class Builder {
  constructor(name, frame) { this.name = name; this.frame = frame || new THREE.Matrix4(); this.sets = {}; }
  // For the 'solid' material uv carries (roughness, metalness), so paint, metal, rubber and plastic share one draw call.
  add(key, g, { color = '#ffffff', rough = 0.5, metal = 0, at, rot, raw } = {}) {
    const m = new THREE.Matrix4();
    if (rot) m.makeRotationFromEuler(new THREE.Euler(...rot));
    if (at) m.setPosition(...at);
    g.applyMatrix4(m);
    if (!raw) g.applyMatrix4(this.frame);
    if (g.index === null) g.setIndex([...Array(g.attributes.position.count).keys()]);
    const n = g.attributes.position.count, c = srgb(color);
    if (!g.attributes.color) {
      const a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
      g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    }
    if (key === 'solid') {
      const a = new Float32Array(n * 2);
      for (let i = 0; i < n; i++) a.set([rough, metal], i * 2);
      g.setAttribute('uv', new THREE.BufferAttribute(a, 2));
    }
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
    (this.sets[key] ||= []).push(g);
    return this;
  }
  box(key, x, y, z, w, h, d, o = {}) {
    const g = rbox(w, h, d, o.r ?? 0.003);
    if (o.grain) grainUV(g, w, h, d, o.grain, o.grainAt);
    return this.add(key, g, { ...o, at: [x, y, z] });
  }
  quad(key, x0, y0, x1, y1, z, o = {}) {
    const g = new THREE.PlaneGeometry(x1 - x0, y1 - y0);
    if (!o.keepUV) { const p = g.attributes.position, u = g.attributes.uv;
      for (let i = 0; i < 4; i++) u.setXY(i, p.getX(i) + (x0 + x1) / 2, p.getY(i) + (y0 + y1) / 2); }
    if (o.flip) g.rotateY(Math.PI);
    return this.add(key, g, { ...o, at: [(x0 + x1) / 2, (y0 + y1) / 2, z] });
  }
  cyl(key, x, y, z, r, len, axis = 'y', o = {}) {
    const g = new THREE.CylinderGeometry(o.r1 ?? r, r, len, o.seg || 14, 1);
    return this.add(key, g, { ...o, at: [x, y, z], rot: axis === 'x' ? [0, 0, Math.PI / 2] : axis === 'z' ? [Math.PI / 2, 0, 0] : undefined });
  }
  build(materials) {
    const grp = new THREE.Group(); grp.name = this.name;
    for (const [k, list] of Object.entries(this.sets)) {
      const m = new THREE.Mesh(mergeGeometries(list), materials[k]);
      m.name = `${this.name}:${k}`; m.matrixAutoUpdate = false; grp.add(m);
    }
    return grp;
  }
}

// Wood UVs: v follows the grain direction, one texture repeat covers 0.6 x 1.2 m.
function grainUV(g, w, h, d, axis, at) {
  const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, off = at ? at[2] : (w * 7.3 + h * 3.1) % 1, sh = at || [0, 0];
  for (let i = 0; i < p.count; i++) {
    const v = [p.getX(i) + sh[0], p.getY(i) + sh[1], p.getZ(i)], a = 'xyz'.indexOf(axis);
    const nn = [Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i))];
    let b = [0, 1, 2].filter(k => k !== a).sort((s, t) => nn[s] - nn[t])[0];
    u.setXY(i, v[b] / 0.6 + off, v[a] / 1.2 + off * 0.7);
  }
}

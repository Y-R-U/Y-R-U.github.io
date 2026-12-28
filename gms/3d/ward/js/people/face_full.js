// What a smile and the brows do to every corner of the finished head, worked out on the mesh; js/story/face.js plays it. Not needed for whoever has a light file (js/people/lite.js): there it is written down.
import * as THREE from 'three';
import { pack } from './blend/pack.js';
import { nearest } from './lite.js';
const { clamp } = THREE.MathUtils, gauss = (d, r) => Math.exp(-d * d / (r * r)), CH = ['smile', 'inner', 'brow'], turn = () => new Promise(r => setTimeout(r));   // made in small pieces, between frames

export async function learnFace(person) {
  const { sex, outfit } = person.info, P = await pack('body'), mesh = person.meshes[0], G = mesh.geometry, pos = G.attributes.position, nor = G.attributes.normal, base = P.a['pos_' + sex], nb = base.length / 3, uv = P.a.uv;
  // which corner of the finished mesh came from which corner of the head; the same walk as in people/blend/index.js
  const files = outfit === 'nurse' ? ['scrubs'] : ['casual', 'coat'].includes(outfit) ? [outfit] : outfit === 'visitor' ? ['jumper', 'tee'] : ['pyjamas']; let from = null;
  if (person.lite?.from) from = person.lite.from; else for (const f of files) {
    const C = await pack(`outfit_${sex}_${f}`), hide = C.a.hide, seen = new Uint8Array(nb), l = [], I = P.a.index, low = hide.length * 8; for (let t = 0; t < I.length / 3; t++) { if (t < low && (hide[t >> 3] >> (7 - (t & 7))) & 1) continue; for (let j = 0; j < 3; j++) { const v = I[t * 3 + j]; if (!seen[v]) { seen[v] = 1; l.push(v); } } }
    if (l.length + C.a.pos.length / 3 === pos.count) { from = l; break; }
  }
  if (!from) return null;
  await turn(); const at = new Int32Array(nb).fill(-1); from.forEach((v, i) => { at[v] = i; });
  // landmarks: the painted brows, and the corners of the mouth, which a smile moves most
  const smile = P.a[`m_${sex}_smile`], si = P.a[`mi_${sex}_smile`], [bx0, by0, bx1, by1] = P.brow[sex], X = v => base[v * 3], Y = v => base[v * 3 + 1], Z = v => base[v * 3 + 2], inBrow = [];
  for (const v of from) { const a = uv[v * 2] * 512, b = uv[v * 2 + 1] * 512; if (a > bx0 && a < bx1 && b > by0 && b < by1 && Z(v) > 0 && Math.abs(X(v)) < 0.075) inBrow.push(v); }
  const eye = P.joints[sex].eye_l, by = inBrow.length ? inBrow.reduce((s, v) => s + Y(v), 0) / inBrow.length : eye[1] + 0.022;
  const D = {}, add = (ch, v, x, y, z) => { const d = D[ch] ||= new Map(), q = d.get(v) || [0, 0, 0]; q[0] += x; q[1] += y; q[2] += z; d.set(v, q); };
  si.forEach((v, i) => { if (at[v] >= 0) add('smile', v, smile[i * 3], smile[i * 3 + 1], smile[i * 3 + 2]); });
  for (const v of from) {
    const x = Math.abs(X(v)), y = Y(v), s = Math.sign(X(v)) || 1; if (Z(v) < eye[2] - 0.05 || y < eye[1] - 0.002 || y > by + 0.075) continue;
    const up = y < by ? clamp((y - eye[1] - 0.004) / Math.max(0.004, by - eye[1] - 0.004), 0, 1) : gauss(y - by, 0.028);
    const inn = up * gauss(x - 0.016, 0.017), all = up * gauss(x - 0.034, 0.034); if (inn > 0.02) add('inner', v, -s * 0.0012 * inn, 0.0052 * inn, 0.0004 * inn); if (all > 0.02) add('brow', v, 0, 0.0058 * all, 0);
  }
  await turn();
  // corners on a uv seam lie on the same spot and must move and shine as one; shading changes with the shape
  const same = new Map(); for (const v of from) { if (Y(v) < eye[1] - 0.16 || Z(v) < -0.02) continue; const k = `${Math.round(X(v) * 2e4)},${Math.round(Y(v) * 2e4)},${Math.round(Z(v) * 2e4)}`; same.has(k) ? same.get(k).push(v) : same.set(k, [v]); }
  const weld = new Map(); for (const l of same.values()) for (const v of l) weld.set(v, l[0]); const tris = []; { const I = nearest(G), n = from.length; for (let t = 0; t < I.length; t += 3) if (I[t] < n && weld.has(from[I[t]]) && weld.has(from[I[t + 1]]) && weld.has(from[I[t + 2]])) tris.push(from[I[t]], from[I[t + 1]], from[I[t + 2]]); }
  const rest = pos.array, normalsOf = d => { const A = new Map(), p = v => { const i = at[v] * 3, q = d?.get(v); return q ? [rest[i] + q[0], rest[i + 1] + q[1], rest[i + 2] + q[2]] : [rest[i], rest[i + 1], rest[i + 2]]; }; for (let t = 0; t < tris.length; t += 3) { const a = p(tris[t]), b = p(tris[t + 1]), c = p(tris[t + 2]), ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; for (let j = 0; j < 3; j++) { const k = weld.get(tris[t + j]), q = A.get(k); if (q) { q[0] += n[0]; q[1] += n[1]; q[2] += n[2]; } else A.set(k, [...n]); } } for (const q of A.values()) { const l = Math.hypot(...q) || 1; q[0] /= l; q[1] /= l; q[2] /= l; } return A; };
  const touched = [], rows = {};
  async function learn() { await turn(); const flat = normalsOf(null), all = new Set(), by_ = {}; for (const c of CH) { await turn(); const bent = normalsOf(D[c]); await turn(); const r = by_[c] = new Map(); for (const v of weld.keys()) { const k = weld.get(v), a = flat.get(k), b = bent.get(k), q = D[c].get(v); if (!a) continue; const n = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; if (q || Math.hypot(...n) > 0.004) { r.set(v, [...(q || [0, 0, 0]), ...n]); all.add(v); } } } touched.length = 0; for (const v of all) touched.push(at[v]); for (const c of CH) { const d = rows[c] = new Float32Array(all.size * 6); let i = 0; for (const v of all) { const q = by_[c].get(v); if (q) d.set(q, i); i += 6; } } }
  // wrinkles and softness of the head only: k 0..1. Not at the back under the hair, which would let it through. near: how far round the eyes nothing moves
  async function age(k, near) {
      const scalp = G.attributes.kind, d = P.a[`m_${sex}_old`], low = eye[1] - 0.13, how = v => { const x = X(v), y = Y(v), z = Z(v), i = at[v], w = i < 0 || P.a.kind[v * 4 + 1] > 127 ? 0 : clamp((y - low) / 0.05, 0, 1) * k * (1 - gauss(Math.hypot(Math.abs(x) - eye[0], y - eye[1]), near)), b = i < 0 ? 1 : clamp((z - eye[2] + 0.125) / 0.065, 0, 1); return i >= 0 && scalp.getW(i) < 0.5 ? w : w * b * b * (3 - 2 * b); };
      for (let i = 0; i < from.length; i++) { const v = from[i], w = how(v); if (w) for (let j = 0; j < 3; j++) pos.array[i * 3 + j] += d[v * 3 + j] * w; }
      // the hair goes with the skin it grows on
      const hair = person.meshes[1].geometry.attributes.position, on = person.roots; if (on) { for (let i = 0; i < on.length; i++) { const v = on[i], w = how(v); if (w) for (let j = 0; j < 3; j++) hair.array[i * 3 + j] += d[v * 3 + j] * w; } hair.needsUpdate = true; }
      pos.needsUpdate = true; await learn();
  }
  await learn(); return { touched, rows, age };
}

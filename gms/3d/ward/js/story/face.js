// Faces that feel something: smile, brows and lids, moved on the finished head of a Blender person. Nothing is sent to the graphics card while a face is at rest.
//   const face = await faceOf(person); face.feel('soft', 0.8); face.apply(dt) after person.update(); face.age(0.4) once, for people between thirty and seventy
import * as THREE from 'three';
import { pack } from '../people/blend/pack.js';
import { quat } from '../people/blend/rig.js';
const { clamp } = THREE.MathUtils, gauss = (d, r) => Math.exp(-d * d / (r * r));
// smile, inner = inner ends of the brows up, brow = whole brow up, lid = lids lower (+) or wider (-)
export const MOODS = {
  rest:     { smile: 0.18, inner: 0.16, brow: 0.06, lid: 0.03 },
  soft:     { smile: 0.55, inner: 0.35, brow: 0.3, lid: 0.13 },
  smile:    { smile: 0.9, inner: 0.24, brow: 0.45, lid: 0.26 },
  worry:    { smile: -0.35, inner: 1.15, brow: 0.1, lid: 0.1 },
  sad:      { smile: -0.15, inner: 0.9, brow: -0.2, lid: 0.32 },
  surprise: { smile: 0, inner: 0.4, brow: 1.2, lid: -0.16 },
  tired:    { smile: -0.1, inner: 0.3, brow: -0.4, lid: 0.42 },
  wild:     { smile: -0.12, inner: 0.85, brow: 0.75, lid: -0.6 },
  dry:      { smile: 0.36, inner: -0.1, brow: 0.35, lid: 0.24 },
};
const CH = ['smile', 'inner', 'brow'], turn = () => new Promise(r => setTimeout(r));   // made in small pieces, between frames

export async function faceOf(person) {
  const { sex, outfit } = person.info, P = await pack('body'), mesh = person.meshes[0], G = mesh.geometry, pos = G.attributes.position, nor = G.attributes.normal, base = P.a['pos_' + sex], nb = base.length / 3, uv = P.a.uv, B = person.rig.B;
  // which corner of the finished mesh came from which corner of the head; the same walk as in people/blend/index.js
  const files = outfit === 'nurse' ? ['scrubs'] : ['casual', 'coat'].includes(outfit) ? [outfit] : outfit === 'visitor' ? ['jumper', 'tee'] : ['pyjamas']; let from = null;
  for (const f of files) {
    const C = await pack(`outfit_${sex}_${f}`), hide = C.a.hide, seen = new Uint8Array(nb), l = [], I = P.a.index, low = hide.length * 8; for (let t = 0; t < I.length / 3; t++) { if (t < low && (hide[t >> 3] >> (7 - (t & 7))) & 1) continue; for (let j = 0; j < 3; j++) { const v = I[t * 3 + j]; if (!seen[v]) { seen[v] = 1; l.push(v); } } }
    if (l.length + C.a.pos.length / 3 === pos.count) { from = l; break; }
  }
  if (!from) return { feel() {}, apply() {}, age() {}, mood: 'rest' };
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
  const weld = new Map(); for (const l of same.values()) for (const v of l) weld.set(v, l[0]); const tris = []; { const I = G.index.array, n = from.length; for (let t = 0; t < I.length; t += 3) if (I[t] < n && weld.has(from[I[t]]) && weld.has(from[I[t + 1]]) && weld.has(from[I[t + 2]])) tris.push(from[I[t]], from[I[t + 1]], from[I[t + 2]]); }
  const rest = pos.array, normalsOf = d => { const A = new Map(), p = v => { const i = at[v] * 3, q = d?.get(v); return q ? [rest[i] + q[0], rest[i + 1] + q[1], rest[i + 2] + q[2]] : [rest[i], rest[i + 1], rest[i + 2]]; }; for (let t = 0; t < tris.length; t += 3) { const a = p(tris[t]), b = p(tris[t + 1]), c = p(tris[t + 2]), ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; for (let j = 0; j < 3; j++) { const k = weld.get(tris[t + j]), q = A.get(k); if (q) { q[0] += n[0]; q[1] += n[1]; q[2] += n[2]; } else A.set(k, [...n]); } } for (const q of A.values()) { const l = Math.hypot(...q) || 1; q[0] /= l; q[1] /= l; q[2] /= l; } return A; };
  const touched = [], rows = {}; let p0, n0;
  async function learn() { await turn(); const flat = normalsOf(null), all = new Set(); for (const c of CH) { await turn(); const bent = normalsOf(D[c]); await turn(); const r = rows[c] = new Map(); for (const v of weld.keys()) { const k = weld.get(v), a = flat.get(k), b = bent.get(k), q = D[c].get(v); if (!a) continue; const n = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; if (q || Math.hypot(...n) > 0.004) { r.set(v, [...(q || [0, 0, 0]), ...n]); all.add(v); } } } touched.length = 0; touched.push(...all); const lo = Math.min(...touched.map(v => at[v])), hi = Math.max(...touched.map(v => at[v])); api.range = [lo * 3, (hi - lo + 1) * 3]; p0 = touched.map(v => { const i = at[v] * 3; return [rest[i], rest[i + 1], rest[i + 2], nor.array[i], nor.array[i + 1], nor.array[i + 2]]; }); }
  const now = { smile: 0, inner: 0, brow: 0, lid: 0 }, to = { ...MOODS.rest }, drawn = { smile: 0, inner: 0, brow: 0 };
  let held = 0;
  const api = {
    mood: 'rest', feel(name, k = 1) { held = 0; const m = MOODS[name] || MOODS.rest, r = MOODS.rest; api.mood = name; for (const c in to) to[c] = r[c] + (m[c] - r[c]) * k; },
    // wrinkles and softness of the head only: k 0..1. Not at the back under the hair, which would let it through. near: how far round the eyes nothing moves
    async age(k, near = 0.024) {
      const scalp = G.attributes.kind, d = P.a[`m_${sex}_old`], low = eye[1] - 0.13, how = v => { const x = X(v), y = Y(v), z = Z(v), i = at[v], w = i < 0 || P.a.kind[v * 4 + 1] > 127 ? 0 : clamp((y - low) / 0.05, 0, 1) * k * (1 - gauss(Math.hypot(Math.abs(x) - eye[0], y - eye[1]), near)), b = i < 0 ? 1 : clamp((z - eye[2] + 0.125) / 0.065, 0, 1); return i >= 0 && scalp.getW(i) < 0.5 ? w : w * b * b * (3 - 2 * b); };
      for (let i = 0; i < from.length; i++) { const v = from[i], w = how(v); if (w) for (let j = 0; j < 3; j++) pos.array[i * 3 + j] += d[v * 3 + j] * w; }
      // the hair goes with the skin it grows on
      const hair = person.meshes[1].geometry.attributes.position, on = person.roots; if (on) { for (let i = 0; i < on.length; i++) { const v = on[i], w = how(v); if (w) for (let j = 0; j < 3; j++) hair.array[i * 3 + j] += d[v * 3 + j] * w; } hair.needsUpdate = true; }
      pos.needsUpdate = true; await learn();
    },
    apply(dt) {
      // a smile comes and goes; the eyes keep it a little longer
      held += dt; const fade = to.smile > 0 ? 0.6 + 0.4 * Math.exp(-Math.max(0, held - 1.4) / 1.6) : 1; let move = 0; for (const c in now) now[c] += (to[c] * (c === 'smile' ? fade : 1) - now[c]) * (1 - Math.exp(-dt * (c === 'smile' ? 2.4 : 3.4))); for (const c of CH) move = Math.max(move, Math.abs(now[c] - drawn[c]));
      const la = P.lidAngle, l = now.lid; if (Math.abs(l) > 0.01) for (const b of [B.lid_l, B.lid_r]) { const a = 2 * Math.asin(clamp(b.quaternion.x, -1, 1)); b.quaternion.copy(quat(a + la * l * (1 - clamp(a / la, 0, 1)), 0, 0)); }
      if (move < 0.012) return; Object.assign(drawn, { smile: now.smile, inner: now.inner, brow: now.brow });
      const pa = pos.array, na = nor.array; for (let i = 0; i < touched.length; i++) { const v = touched[i], o = at[v] * 3, q = p0[i]; let x = q[0], y = q[1], z = q[2], nx = q[3], ny = q[4], nz = q[5]; for (const c of CH) { const r = rows[c].get(v); if (r) { const w = drawn[c]; x += r[0] * w; y += r[1] * w; z += r[2] * w; nx += r[3] * w; ny += r[4] * w; nz += r[5] * w; } } pa[o] = x; pa[o + 1] = y; pa[o + 2] = z; na[o] = nx; na[o + 1] = ny; na[o + 2] = nz; }
      for (const a of [pos, nor]) { a.clearUpdateRanges(); a.addUpdateRange(...api.range); a.needsUpdate = true; }
    },
    get now() { return now; },
  };
  await learn(); return api;
}

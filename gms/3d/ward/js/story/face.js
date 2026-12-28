// Faces that feel something: smile, brows and lids, moved on the finished head of a Blender person. Nothing is sent to the graphics card while a face is at rest.
//   const face = await faceOf(person); face.feel('soft', 0.8); face.apply(dt) after person.update(); face.age(0.4) once, for people between thirty and seventy
import * as THREE from 'three';
import { quat } from '../people/blend/rig.js';
const { clamp } = THREE.MathUtils;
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
const CH = ['smile', 'inner', 'brow'];

export async function faceOf(person) {
  const G = person.meshes[0].geometry, pos = G.attributes.position, nor = G.attributes.normal, B = person.rig.B, L = person.lite?.face || await (await import('../people/face_full.js')).learnFace(person); if (!L) return { feel() {}, apply() {}, age() {}, mood: 'rest' };
  const { touched } = L; let p0, range; function start() { p0 = new Float32Array(touched.length * 6); let lo = 1e9, hi = 0; touched.forEach((v, i) => { for (let j = 0; j < 3; j++) { p0[i * 6 + j] = pos.array[v * 3 + j]; p0[i * 6 + 3 + j] = nor.array[v * 3 + j]; } lo = Math.min(lo, v); hi = Math.max(hi, v); }); range = [lo * 3, (hi - lo + 1) * 3]; }
  const now = { smile: 0, inner: 0, brow: 0, lid: 0 }, to = { ...MOODS.rest }, drawn = { smile: 0, inner: 0, brow: 0 };
  let held = 0;
  const api = {
    learnt: L, mood: 'rest', feel(name, k = 1) { held = 0; const m = MOODS[name] || MOODS.rest, r = MOODS.rest; api.mood = name; for (const c in to) to[c] = r[c] + (m[c] - r[c]) * k; },
    // once, right after the body is made: js/people/face_full.js. A light body has it already
    async age(k, near = 0.024) { const was = person.lite?.face?.age; if (person.lite?.face) { if (was?.[0] !== k || was[1] !== near) console.error('people: made for another age, run tools/people_lite/bake.mjs', person.lite.name, k, near); return; } await L.age(k, near); start(); },
    apply(dt) {
      // a smile comes and goes; the eyes keep it a little longer
      held += dt; const fade = to.smile > 0 ? 0.6 + 0.4 * Math.exp(-Math.max(0, held - 1.4) / 1.6) : 1; let move = 0; for (const c in now) now[c] += (to[c] * (c === 'smile' ? fade : 1) - now[c]) * (1 - Math.exp(-dt * (c === 'smile' ? 2.4 : 3.4))); for (const c of CH) move = Math.max(move, Math.abs(now[c] - drawn[c]));
      const la = person.rig.info.lidAngle, l = now.lid; if (Math.abs(l) > 0.01) for (const b of [B.lid_l, B.lid_r]) { const a = 2 * Math.asin(clamp(b.quaternion.x, -1, 1)); b.quaternion.copy(quat(a + la * l * (1 - clamp(a / la, 0, 1)), 0, 0)); }
      if (move < 0.012) return; Object.assign(drawn, { smile: now.smile, inner: now.inner, brow: now.brow });
      const pa = pos.array, na = nor.array; const { smile, inner, brow } = L.rows, a = drawn.smile, b = drawn.inner, c = drawn.brow; for (let i = 0, k = 0; i < touched.length; i++, k += 6) { const o = touched[i] * 3; for (let j = 0; j < 3; j++) { pa[o + j] = p0[k + j] + smile[k + j] * a + inner[k + j] * b + brow[k + j] * c; na[o + j] = p0[k + 3 + j] + smile[k + 3 + j] * a + inner[k + 3 + j] * b + brow[k + 3 + j] * c; } }
      for (const a of [pos, nor]) { a.clearUpdateRanges(); a.addUpdateRange(...range); a.needsUpdate = true; }
    },
    get now() { return now; },
  };
  start(); return api;
}

// Gargle: the stone toad above the basin, woken up. The small carved one is folded away inside its merged mesh and this one, made of parts that move, sits in its place.
// He wears what he keeps: a tap handle for a crown and the basin plug on its chain.
import * as THREE from 'three';
import { buildForm, ball, tube, lathe, spline, eye, shade, noise } from '../skins/magic/form.js';
import { islands } from '../twin/batch.js';
const { sin, cos, PI } = Math, TOAD = '#86a066', PALE = '#cfd6a0', DARK = '#4c5f3a', BRASS = '#c4913c', X = new THREE.Vector3(1, 0, 0);
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

const def = {
  build(k) {
    const skin = { grain: 0.9, glow: 0.16 }, wart = (x, y, z, r) => k.add(ball(r, r * 0.75, r, 6), DARK, { p: [x, y, z] });
    k.part('main');
    k.add(shade(ball(0.15, 0.108, 0.125, 18), (x, y, z) => 0.72 + 0.4 * noise(x * 44, z * 44 + y * 30) + y), TOAD, { ...skin, p: [0, 0.105, 0] });
    k.add(shade(ball(0.118, 0.088, 0.09, 16), (x, y) => 0.85 + 0.16 * sin(y * 260)), PALE, { ...skin, p: [0, 0.092, 0.048] });
    for (const s of [-1, 1]) {
      k.add(shade(ball(0.062, 0.062, 0.095, 12), () => 0.86), TOAD, { ...skin, p: [s * 0.138, 0.058, -0.005], r: [0, s * 0.35, 0] });
      for (let i = -1; i <= 1; i++) k.add(ball(0.013, 0.009, 0.034, 6), PALE, { p: [s * 0.155 + i * 0.026, 0.01, 0.09], r: [0, i * 0.35 + s * 0.2, 0] });
    }
    [[-0.09, 0.185, -0.045, 0.015], [0.07, 0.19, -0.05, 0.012], [0.12, 0.15, -0.03, 0.013], [-0.13, 0.14, 0.02, 0.01], [0.0, 0.205, -0.055, 0.011]].forEach(a => wart(...a));
    k.add(shade(tube(spline([[0.105, 0.115, 0.07], [0.122, 0.06, 0.1], [0.098, 0.014, 0.118]], 7), t => 0.028 - 0.006 * t, { radial: 8 }), () => 0.95), TOAD, skin); for (let i = -1; i <= 1; i++) k.add(ball(0.011, 0.008, 0.028, 6), PALE, { p: [0.098 + i * 0.021, 0.009, 0.14], r: [0, i * 0.4, 0] });
    // chain of office
    for (let i = 0; i < 22; i++) { const a = -1.35 + i / 21 * 2.7, y = 0.165 - 0.085 * cos(a) ** 2, z = 0.02 + 0.118 * cos(a) ** 0.8; k.add(ball(0.0072, 0.0072, 0.0072, 5), '#d9dde0', { wet: true, grain: 0, p: [sin(a) * 0.118, y, z] }); }
    k.part('plug', { pivot: [0, 0.082, 0.142] }); k.add(lathe([[0, -0.009], [0.027, -0.009], [0.032, 0.006], [0.033, 0.011], [0, 0.011]], 16), '#1b1c20', { wet: true, grain: 0.05, p: [0, 0.052, 0.146], r: [PI / 2 - 0.12, 0, 0] }); k.add(tube(Array.from({ length: 13 }, (_, i) => [sin(i * PI / 6) * 0.0095, 0.052 + cos(i * PI / 6) * 0.0095, 0.161]), 0.0026, { radial: 4, cap: false }), '#e2e5e7', { wet: true, grain: 0 });
    k.part('throat', { pivot: [0, 0.135, 0.04] }); k.add(shade(ball(0.08, 0.032, 0.06, 12), () => 1.05), PALE, { grain: 0.4, glow: 0.16, p: [0, 0.122, 0.05] });
    k.part('jaw', { pivot: [0, 0.172, -0.015] });
    k.add(shade(ball(0.112, 0.03, 0.094, 16), (x, y, z) => 0.95 + 0.12 * noise(x * 50, z * 50)), PALE, { ...skin, p: [0, 0.158, 0.042] }); k.add(ball(0.1, 0.012, 0.084, 14), '#6d2734', { wet: true, grain: 0, p: [0, 0.178, 0.042] }); k.add(ball(0.045, 0.01, 0.055, 9), '#d2707c', { wet: true, grain: 0, p: [0, 0.187, 0.05] });
    k.add(tube(Array.from({ length: 13 }, (_, i) => { const a = -1.45 + i / 12 * 2.9; return [sin(a) * 0.112, 0.171, 0.04 + cos(a) * 0.095]; }), 0.007, { radial: 5 }), DARK, { wet: true });
    k.part('head', { pivot: [0, 0.172, -0.015] });
    k.add(shade(ball(0.122, 0.062, 0.102, 18), (x, y, z) => 0.8 + 0.35 * noise(x * 48 + 3, z * 48 + y * 20)), TOAD, { ...skin, p: [0, 0.208, 0.034] }); k.add(ball(0.102, 0.01, 0.085, 14), '#501b27', { wet: true, grain: 0, p: [0, 0.181, 0.041] });
    k.add(tube(Array.from({ length: 15 }, (_, i) => { const a = -1.5 + i / 14 * 3; return [sin(a) * 0.119, 0.183 + 0.012 * Math.abs(sin(a)) ** 3, 0.036 + cos(a) * 0.1]; }), 0.0095, { radial: 6 }), '#5d6d52', { wet: true });
    for (const s of [-1, 1]) {
      k.add(shade(ball(0.05, 0.047, 0.047, 14), () => 0.95), TOAD, { ...skin, p: [s * 0.064, 0.25, 0.046] }); k.add(ball(0.0065, 0.005, 0.005, 5), '#20281b', { p: [s * 0.017, 0.222, 0.132] });
      k.at([s * 0.068, 0.256, 0.062], [0, s * 0.18, 0], () => eye(k, 0.0425, '#ffcf3a', { open: 0.74, ph: 0.33, seg: 18 }));
    }
    [[0.1, 0.235, -0.012, 0.011], [-0.105, 0.225, 0.0, 0.013], [0.03, 0.262, -0.005, 0.009], [-0.02, 0.255, 0.07, 0.008]].forEach(a => wart(...a));
    for (const s of [-1, 1]) { k.part(s < 0 ? 'browL' : 'browR', { pivot: [s * 0.064, 0.292, 0.085] }); k.add(shade(tube(spline([[s * 0.022, 0.284, 0.094], [s * 0.066, 0.303, 0.098], [s * 0.112, 0.286, 0.07]], 7), t => 0.0095 + 0.004 * sin(PI * t), { radial: 6 }), () => 0.7), DARK, { grain: 0.9 }); }
    k.part('crown', { pivot: [0, 0.262, 0.0] }); k.at([0, 0.262, -0.004], [-0.1, 0, 0.12], () => { const b = { wet: true, grain: 0.15 }; k.add(lathe([[0.03, 0], [0.03, 0.01], [0.013, 0.017], [0.012, 0.04], [0.021, 0.046], [0.021, 0.056], [0.009, 0.064], [0, 0.066]], 12, { crease: 60 }), BRASS, b); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + 0.5; k.add(tube([[0, 0.05, 0], [cos(a) * 0.05, 0.05, sin(a) * 0.05]], 0.0068, { radial: 6 }), BRASS, b); k.add(ball(0.0125, 0.0125, 0.0125, 8), BRASS, { ...b, p: [cos(a) * 0.055, 0.05, sin(a) * 0.055] }); } k.add(ball(0.008, 0.004, 0.008, 6), '#d8443a', { glow: 0.5, p: [0, 0.0665, 0] }); });
    k.part('arm', { pivot: [-0.108, 0.115, 0.06] }); k.add(shade(tube(spline([[-0.106, 0.118, 0.06], [-0.124, 0.062, 0.098], [-0.1, 0.014, 0.118]], 7), t => 0.028 - 0.006 * t, { radial: 8 }), () => 0.95), TOAD, skin); for (let i = -1; i <= 1; i++) k.add(ball(0.011, 0.008, 0.028, 6), PALE, { p: [-0.1 + i * 0.021, 0.009, 0.14], r: [0, i * 0.4, 0] });
  },
};

export function createGuide({ twin, scene }) {
  const e = twin.sim.get('sink'), f = buildForm(def, { ...e, id: 'gargle', kind: 'sink' }, { floorFree: () => true }), o = new THREE.Group(), inner = f.object, parts = {}; for (const [n, p] of f.rig.parts) parts[n] = p; for (const n of ['crown', 'browL', 'browR']) parts.head.g.add(parts[n].g);
  inner.position.set(0, 0, 0); inner.rotation.set(0, 0, 0); o.add(inner); o.name = 'gargle'; const c = cos(e.rot), s = sin(e.rot), at = [0, 0.955, 0.125]; o.position.set(e.x + at[0] * c + at[2] * s, at[1], e.z - at[0] * s + at[2] * c); o.rotation.y = e.rot; o.visible = false; o.userData.dynamic = true; scene.add(o); o.traverse(m => { m.castShadow = false; m.frustumCulled = false; });
  fold(); const set = (n, r, q = 1) => { const p = parts[n]; p.g.quaternion.setFromEuler(new THREE.Euler(...r)); p.g.scale.setScalar(1); if (Array.isArray(q)) p.g.scale.set(...q); p.g.position.copy(p.pivot).sub(p.pivot.clone().multiply(p.g.scale).applyQuaternion(p.g.quaternion)); };
  // the carved toad: every separate piece of the basin that fits inside this box
  function fold() { const h = twin.handles.magic.get('sink'); if (!h) return; for (const ch of h.chunks) { const P = ch.mesh.geometry.attributes.position; for (const q of islands(ch)) if (q.min[0] > -0.15 && q.max[0] < 0.15 && q.min[1] > 0.93 && q.max[1] < 1.13 && q.min[2] > -0.03 && q.mid[2] > 0.03 && q.max[2] < 0.21) { for (const v of q.verts) { ch.pos.set([0, 1.0, 0.0], v * 3); const i = ch.start + v, k = ch.start + q.verts[0]; P.setXYZ(i, P.getX(k), P.getY(k), P.getZ(k)); } } P.needsUpdate = true; for (const g of ch.groups) g.dirty = true; } }
  let t = 0, size = 0.62, to = 0.62, talk = 0, mood = 0, lean = 0, hop = 9, point = 0, turn = 0, blinkless = 0; void blinkless;
  const api = {
    object: o, mouth: null, pointing: false, awake: false, at: new THREE.Vector3(o.position.x, 1.2, o.position.z), base: e.rot,
    wake() { api.awake = true; to = 1.12; hop = 0; }, jump() { hop = 0; }, sleep() { api.awake = false; to = 0.62; size = 0.62; },
    update(dt, eye) {
      o.visible = twin.world === 'magic' && !twin.switching || twin.switching && twin.world === 'magic'; if (!o.visible) return; t += dt; hop += dt; size += (to - size) * (1 - Math.exp(-dt * 7)); const m = Math.min(1, api.mouth?.() || 0); talk += (m - talk) * (1 - Math.exp(-dt * 30)); mood += ((m > 0.05 ? 1 : 0) - mood) * (1 - Math.exp(-dt * 4)); point += ((api.pointing ? 1 : 0) - point) * (1 - Math.exp(-dt * 7));
      const h = Math.min(1, hop / 0.45), jump = 4 * h * (1 - h) * 0.1, squash = hop < 0.45 ? 1 + 0.12 * sin(h * PI) : 1 - 0.14 * Math.exp(-(hop - 0.45) * 9) * cos((hop - 0.45) * 26), br = sin(t * 1.9) * 0.012, thin = 1 / Math.sqrt(squash);
      const want = api.awake ? Math.max(-1, Math.min(1, wrap(Math.atan2(eye.x - o.position.x, eye.z - o.position.z) - e.rot))) : 0; turn += (want - turn) * (1 - Math.exp(-dt * 4)); o.rotation.y = e.rot + turn; o.position.y = at[1] + jump; o.scale.set(size * thin * (1 + br), size * squash * (1 - br), size * thin * (1 + br));
      const up = api.awake ? Math.max(-0.5, Math.min(0.12, -Math.atan2(eye.y - 1.2, Math.max(0.5, Math.hypot(eye.x - o.position.x, eye.z - o.position.z))) * 0.8)) : 0.05; lean += (up - lean) * (1 - Math.exp(-dt * 4));
      const beat = mood * (0.06 * sin(t * 6.1) + 0.05 * sin(t * 3.7)); set('head', [lean - talk * 0.2 + beat, mood * 0.09 * sin(t * 2.3), mood * 0.07 * sin(t * 3.1)]); set('jaw', [lean * 0.7 + talk * 0.44 + beat * 0.6, mood * 0.05 * sin(t * 2.3), mood * 0.05 * sin(t * 3.1)]); const puff = 1 + 0.16 * sin(t * 2.6) * (1 - mood) + 0.3 * talk; set('throat', [0, 0, 0], [1 + (puff - 1) * 0.4, puff, puff]);
      for (const [n, q] of [['browL', -1], ['browR', 1]]) set(n, [-0.25 * talk, 0, q * (-0.16 + 0.34 * mood * sin(t * 1.7 + q) + 0.2 * talk)]); set('plug', [0.08 * sin(t * 2.2) + beat, 0, 0.12 * sin(t * 1.6)]); set('crown', [0.05 * sin(t * 5) * mood, 0, 0.06 * sin(t * 4.1) * mood]);
      set('arm', [-1.75 * point + mood * (1 - point) * -0.35 * Math.max(0, sin(t * 2.9)), 0.5 * point, -0.25 * point]);
    },
    dispose() { o.removeFromParent(); o.traverse(m => m.geometry?.dispose()); },
  };
  void X; return api;
}

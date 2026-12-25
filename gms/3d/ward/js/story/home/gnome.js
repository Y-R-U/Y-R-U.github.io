// Grout: the garden gnome, on his own two boots. The one that stands in the flower bed is veiled while he is about, and this one, made of parts that move, is there instead.
import * as THREE from 'three';
import { buildForm, ball, tube, lathe, spline, rbox, eye, shade, noise } from '../../skins/magic/form.js';
const { sin, cos, abs, PI } = Math, SKIN = '#e2a184', COAT = '#3f7fb8', HAT = '#d23c2c', BEARD = '#f2ede0', BOOT = '#4a2f22', BRASS = '#c4913c', MOSS = '#5f8a3c';
const wrap = a => Math.atan2(sin(a), cos(a));
const def = {
  build(k) {
    k.part('main'); for (const s of [-1, 1]) { k.add(ball(0.038, 0.028, 0.06, 9), BOOT, { wet: true, p: [s * 0.043, 0.028, 0.026] }); k.add(lathe([[0.034, 0], [0.03, 0.035], [0.028, 0.06]], 9), '#6a5a34', { grain: 0.7, p: [s * 0.042, 0.035, 0.004] }); }
    k.add(shade(lathe([[0, 0.075], [0.074, 0.08], [0.094, 0.135], [0.082, 0.185], [0.058, 0.225], [0, 0.235]], 16, { crease: 180 }), (x, y) => 0.7 + 1.5 * y), COAT, { grain: 0.4 }); k.add(lathe([[0.094, 0], [0.097, 0.012], [0.093, 0.024]], 16), '#3a2418', { p: [0, 0.125, 0] }); k.add(rbox(0.034, 0.030, 0.012, 0.003), BRASS, { wet: true, p: [0, 0.137, 0.096] });
    // moss where a gentleman should not have it, and a trowel in his belt like a sword
    for (const [x, y, z, r] of [[0.03, 0.10, -0.086, 0.02], [-0.02, 0.105, -0.088, 0.024], [-0.055, 0.1, -0.07, 0.015], [0.0, 0.085, -0.08, 0.02]]) k.add(ball(r, r * 0.7, r * 0.5, 7), MOSS, { grain: 0.9, p: [x, y, z] });
    k.at([0.092, 0.135, 0.02], [0.35, 0, 0.12], () => { k.add(tube([[0, 0.055, 0], [0, 0.01, 0]], 0.008, { radial: 6 }), '#8a4f2a', { grain: 0.6 }); k.add(shade(lathe([[0.018, 0], [0.019, -0.03], [0.012, -0.07], [0, -0.092]], 8), () => 1), '#a9b2b8', { wet: true, grain: 0.1, p: [0, 0.008, 0], s: [1, 1, 0.3] }); });
    k.part('jaw', { pivot: [0, 0.243, 0.01] }); k.add(shade(lathe([[0, -0.13], [0.026, -0.105], [0.056, -0.045], [0.063, -0.004], [0.045, 0.012], [0, 0.014]], 14, { crease: 180 }), (x, y) => 0.8 + 0.25 * abs(sin(x * 150 + y * 40))), BEARD, { grain: 0.5, p: [0, 0.236, 0.028], s: [1, 1, 0.74] }); k.add(ball(0.026, 0.006, 0.014, 9), '#c8505c', { wet: true, grain: 0, p: [0, 0.248, 0.056] });
    k.part('head', { pivot: [0, 0.24, 0] }); k.add(ball(0.066, 0.060, 0.062, 15), SKIN, { grain: 0.2, p: [0, 0.282, 0.004] }); k.add(ball(0.032, 0.012, 0.016, 10), '#3a0f14', { p: [0, 0.252, 0.05] }); k.add(ball(0.025, 0.022, 0.025, 10), '#e0745c', { wet: true, p: [0, 0.279, 0.072] }); for (const s of [-1, 1]) k.add(ball(0.018, 0.014, 0.012, 7), '#e58a72', { p: [s * 0.043, 0.268, 0.048] });
    for (const s of [-1, 1]) { k.at([s * 0.027, 0.302, 0.049], [0, s * 0.15, 0], () => eye(k, 0.0195, '#5fd0ff', { open: 0.86, ph: 0.42, seg: 13 })); k.add(ball(0.012, 0.022, 0.017, 7), SKIN, { p: [s * 0.069, 0.283, 0], r: [0, 0, -s * 0.25] }); k.add(shade(tube(spline([[0, 0.262, 0.074], [s * 0.03, 0.258, 0.07], [s * 0.066, 0.272, 0.045]], 7), t => 0.0125 * (1 - 0.75 * t), { radial: 6 }), () => 0.95), BEARD, { grain: 0.4 }); }
    for (const s of [-1, 1]) { k.part(s < 0 ? 'browL' : 'browR', { pivot: [s * 0.028, 0.325, 0.062] }); k.add(tube(spline([[s * 0.007, 0.322, 0.068], [s * 0.03, 0.331, 0.066], [s * 0.056, 0.32, 0.048]], 6), t => 0.0085 + 0.003 * sin(PI * t), { radial: 5 }), BEARD, { grain: 0.6 }); }
    k.part('hat', { pivot: [0, 0.32, 0] }); k.add(shade(tube(spline([[0, 0.318, 0], [0, 0.38, -0.010], [0.012, 0.44, -0.03], [0.052, 0.478, -0.05], [0.095, 0.452, -0.052]], 10), t => 0.071 * (1 - t) ** 0.8 + 0.004, { radial: 13 }), (x, y) => 0.75 + 0.3 * noise(x * 40, y * 40)), HAT, { grain: 0.4 }); k.add(tube(Array.from({ length: 15 }, (_, i) => [cos(i * PI / 7) * 0.070, 0.326, sin(i * PI / 7) * 0.068]), 0.0125, { radial: 6, cap: false }), BEARD, { grain: 0.7 }); k.add(ball(0.020, 0.020, 0.020, 9), '#ffd24a', { glow: 0.7, p: [0.099, 0.442, -0.052] }); k.add(ball(0.013, 0.007, 0.016, 7), '#241c1a', { wet: true, p: [-0.045, 0.375, 0.038] });      // Colin
    for (const s of [-1, 1]) { k.part(s < 0 ? 'armL' : 'armR', { pivot: [s * 0.066, 0.205, 0] }); k.add(tube(spline([[s * 0.062, 0.205, 0], [s * 0.104, 0.17, 0.012], [s * 0.112, 0.125, 0.03]], 6), 0.022, { radial: 7 }), COAT, { grain: 0.4 }); k.add(ball(0.021, 0.020, 0.021, 8), SKIN, { p: [s * 0.112, 0.112, 0.035] }); k.add(tube([[s * 0.112, 0.108, 0.04], [s * 0.114, 0.082, 0.05]], 0.0075, { radial: 5 }), SKIN, {}); }
  },
};
// at: somewhere else than his own bed, for js/game/happenings/grout.js; then somebody else says when he is to be seen
export function createGnome({ twin, scene }, at = null) {
  const e = twin.sim.get('gnome1'), f = buildForm(def, { ...e, id: 'grout', kind: 'gnome' }, { floorFree: () => true }), o = new THREE.Group(), parts = {}; for (const [n, p] of f.rig.parts) parts[n] = p; for (const n of ['browL', 'browR', 'hat']) parts.head.g.add(parts[n].g);
  f.object.position.set(0, 0, 0); f.object.rotation.set(0, 0, 0); o.add(f.object); o.name = 'grout'; o.userData.dynamic = true; o.visible = false; const home = at || { x: e.home.x + 0.3, z: e.home.z, rot: PI / 2 }; o.position.set(home.x, 0, home.z); o.rotation.y = home.rot; // this garden's own light and colours, taken from what already grows in it
  const own = {}; (at ? scene : scene.getObjectByName('props'))?.traverse(m => { if (m.isMesh && (at || m.parent?.name === 'only:magic') && /^(home|park|bush|road)-(flora|sap)$/.test(m.material.name)) own[m.material.name.slice(5)] ||= m.material; });
  o.traverse(m => { m.castShadow = false; m.frustumCulled = false; if (m.isMesh && own[m.name]) m.material = own[m.name]; }); scene.add(o);
  const E = new THREE.Euler(), set = (n, x, y = 0, z = 0) => { const p = parts[n]; p.g.quaternion.setFromEuler(E.set(x, y, z)); p.g.position.copy(p.pivot).sub(p.pivot.clone().applyQuaternion(p.g.quaternion)); };
  let t = 0, up = 0, to = 0, size = 1, hop = 9, talk = 0, mood = 0, point = 0, turn = 0, on = false;
  const api = {
    object: o, mouth: null, pointing: false, target: null, at: new THREE.Vector3(home.x, 0.72, home.z), base: home.rot, get up() { return to === 1; },
    // face down in the soil until someone comes; then on his feet
    lie() { to = up = 0; size = 1; hop = 9; }, wake(now) { to = 1; if (now) up = 1; else hop = 0; }, jump() { hop = 0; }, stand(x, z) { home.x = x; home.z = z; o.position.set(x, 0, z); },
    update(dt, eye) {
      const show = at ? o.visible : twin.world === 'magic' && e.state !== 'away'; if (!at && show !== on) { on = show; if (show) twin.veil('gnome1', true); } o.visible = show; if (!show) return; t += dt; hop += dt;
      up += (to - up) * (1 - Math.exp(-dt * 9)); size += ((to ? 1.95 : 1.25) - size) * (1 - Math.exp(-dt * 6)); const m = Math.min(1, api.mouth?.() || 0); talk += (m - talk) * (1 - Math.exp(-dt * 30)); mood += ((m > 0.05 ? 1 : 0) - mood) * (1 - Math.exp(-dt * 5)); point += ((api.pointing ? 1 : 0) - point) * (1 - Math.exp(-dt * 8));
      const h = Math.min(1, hop / 0.5), jump = 4 * h * (1 - h) * 0.32, stamp = mood * abs(sin(t * 7.3)) * 0.02 * up, look = api.pointing && api.target ? api.target : eye, want = wrap(Math.atan2(look.x - home.x, look.z - home.z) - home.rot); turn += (Math.max(-2, Math.min(2, want)) * up - turn) * (1 - Math.exp(-dt * 6)); o.rotation.set(0, home.rot + turn, 0); o.position.y = jump + stamp + (1 - up) * 0.09 * size; o.scale.setScalar(size);
      const kick = (1 - up) * (0.05 + mood * 0.12); f.object.rotation.set((1 - up) * (PI / 2 - 0.08) + kick * sin(t * 13) * 0.4 + (1 - h) * -0.25 * (hop < 0.5 ? 1 : 0), 0, (1 - up) * 0.12 * sin(t * 2)); api.at.set(o.position.x + (1 - up) * 0.3, up * 0.29 * size + 0.12, o.position.z);
      const tall = Math.max(-0.75, Math.min(0.1, -Math.atan2(eye.y - 0.55, Math.max(0.4, Math.hypot(eye.x - home.x, eye.z - home.z))) * 0.85)) * up, beat = mood * (0.07 * sin(t * 9.1) + 0.05 * sin(t * 5.3));
      set('head', tall - talk * 0.10 + beat, mood * 0.12 * sin(t * 3.7), mood * 0.10 * sin(t * 4.9)); set('jaw', tall * 0.55 + talk * 0.42 + beat, 0, 0); set('hat', 0.10 * sin(t * 9.1 - 0.9) * mood, 0, 0.07 * sin(t * 1.7) + 0.09 * sin(t * 7) * mood);
      for (const [n, s] of [['browL', -1], ['browR', 1]]) set(n, 0, 0, s * (0.42 - 0.25 * talk + 0.1 * mood * sin(t * 2.7)));
      // fists on the hips, one of them shaken; an arm out for whatever he is complaining about
      const shake = mood * (1 - point) * Math.max(0, sin(t * 1.6)); set('armL', -0.2 - shake * (1.9 + 0.35 * sin(t * 16)), 0, -0.55 + shake * 0.5); set('armR', -0.2 - 1.45 * point - (1 - up) * 1.2, 0.0, 0.55 - 0.35 * point);
    },
    dispose() { o.removeFromParent(); o.traverse(m => m.geometry?.dispose()); },
  };
  return api;
}

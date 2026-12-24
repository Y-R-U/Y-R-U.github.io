// The keeper of the ring, joined up: brain.js decides, view.js moves him, this file adds bark chips, dust and the ground marks that warn.
//   const bear = createGuardian({ scene, world, groundAt, ring: { x, z, r }, light, shade, hooks: { onAttackPlayer(info), onDamageEntity(id, amount, dir), onEvent(e) } });
//   bear.update(dt, { x, z, r }, camera);   after the player, before drawing.   bear.hit(amount, dir)   bear.raycast(o, d, far)   bear.overlap(x, z, r, { dir, arc })
//   bear.b: { state, respect, guard, patience, carry }.   While b.carry is set the hero is at carry.x, carry.z.   Events and states: see brain.js. Numbers and lines: data.js
import * as THREE from 'three';
import { createBearBrain } from './brain.js';
import { createBearView } from './view.js';
import { setShade } from './material.js';
import { BEAR, LINES } from './data.js';
import { createMotes, K } from '../motes.js';
import { setMobLight } from '../material.js';
import { T } from '../../twin/look.js';
export { BEAR, LINES };
const Z = BEAR.scale / 1.95, BARK = ['#4d443b', '#3f382f', '#5a4f43'], LEAF = ['#3b4334', '#2a3227', '#5a4f38'], DUST = '#8a8f8c', A = new THREE.Vector3(), { sin, cos, min, max, hypot, abs, PI } = Math;
export function createGuardian({ scene, world = null, groundAt = () => 0, ring = { x: 0, z: 0 }, home = null, exit = null, light = null, shade = null, hooks = {}, seed, things = null, always = false } = {}) {
  const view = createBearView({ groundAt }), motes = createMotes(scene); scene.add(view.object); if (light) setMobLight(light); if (shade) setShade(shade); const y = (x, z) => groundAt(x, z);
  const bits = (...a) => motes.throw(...a), waves = [], brain = createBearBrain({ world, ring, home, exit, seed, out: { attack: i => hooks.onAttackPlayer?.(i), entity: (...a) => hooks.onDamageEntity?.(...a), event: e => { react(e); hooks.onEvent?.(e); } } }), b = brain.b; if (things) brain.setThings(things); let puff = 0;
  function dust(x, z, n, size = 0.5, up = 0.5, spread = 1.3) { bits(K.dust, x, y(x, z) + 0.15, z, { n, size, color: DUST, life: 1.0, v: [0, up, 0], spread, grav: -0.1, drag: 2, grow: 1.3, floor: false }); }
  function react(e) {
    const s = sin(b.yaw), c = cos(b.yaw), g = y(b.x, b.z);
    if (e.type === 'chip') { const d = e.dir || { x: s, z: c }, x = b.x - d.x * 0.8, z = b.z - d.z * 0.8, n = 4 + min(10, (e.amount || 10) / 4); view.flash(d); bits(K.thorn, x, g + 1.2, z, { n: n * 0.7, size: 0.075, color: BARK, life: 0.9, v: [-d.x * 1.2, 2.2, -d.z * 1.2], spread: 1.8, grav: 7, drag: 0.6 }); bits(K.leaf, x, g + 1.4, z, { n, size: 0.10, color: LEAF, life: 1.7, v: [-d.x * 0.8, 1.6, -d.z * 0.8], spread: 1.5, grav: 2, drag: 2 }); }
    if (e.type === 'stamp') { waves.push({ x: b.x + s * 0.9, z: b.z + c * 0.9, t: 0, life: 0.75, r: e.reach + 0.5 }); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; dust(b.x + s * 0.9 + sin(a) * 1.2, b.z + c * 0.9 + cos(a) * 1.2, 1, 0.55, 0.7, 0.8); } bits(K.leaf, b.x, g + 2.4, b.z, { n: 14, size: 0.11, color: LEAF, life: 2, v: [0, 1, 0], spread: 1.8, grav: 1.8, drag: 2 }); }
    if (e.type === 'bonk') { bits(K.leaf, e.x, y(e.x, e.z) + 5, e.z, { n: 46, size: 0.15, color: LEAF, life: 3.6, v: [0, -0.4, 0], spread: 2.4, grav: 1.5, drag: 1.4 }); bits(K.leaf, b.x, g + 2.3, b.z, { n: 16, size: 0.11, color: LEAF, life: 1.8, v: [0, 2, 0], spread: 2, grav: 2, drag: 2 }); dust(e.x, e.z, 7, 0.6); }
    if (e.type === 'guard') { dust(b.x - s, b.z - c, 9, 0.75, 0.6, 1.8); bits(K.thorn, b.x, g + 1.4, b.z, { n: 16, size: 0.085, color: BARK, life: 1.1, v: [0, 2.6, 0], spread: 2.6, grav: 7, drag: 0.5 }); }
    if (e.type === 'respect') { bits(K.halo, b.x, g + 1.6, b.z, { n: 12, size: 0.35, color: '#ffb04a', life: 2.2, v: [0, 1.1, 0], spread: 1.4, grav: -0.3, drag: 1.2, floor: false }); }
    if (e.type === 'out') { const h = b.to; dust(h.x, h.z, 6, 0.5); } if (e.type === 'recover' && e.name === 'charge') dust(b.x + s, b.z + c, 8, 0.7, 0.4, 1.5);
  }
  const L2 = (o, d, p, r) => { const x = o.x - p.x, yy = o.y - p.y, z = o.z - p.z, B = x * d.x + yy * d.y + z * d.z, C = x * x + yy * yy + z * z - r * r, q = B * B - C; return q < 0 ? -1 : max(0, -B - Math.sqrt(q)); };
  const guardian = {
    object: view.object, view, brain, b, motes, lines: LINES, mob: b, triangles: view.triangles, get state() { return b.state; }, get respect() { return b.respect; },
    hit: (amount, dir, info) => brain.hit(amount, dir, info), begin: brain.begin, giveUp: h => brain.giveUp(h), reset() { brain.reset(); view.place(); },
    // his two halves as balls: what a blow or a spell can meet
    balls() { const g = y(b.x, b.z), s = sin(b.yaw), c = cos(b.yaw), up = view.quad.c.rear; return [{ x: b.x - s * 0.55, y: g + 1.15, z: b.z - c * 0.55, r: 0.85 }, { x: b.x + s * 0.55, y: g + 1.25 + up * 1.1, z: b.z + c * 0.55, r: 0.85 }, { x: b.x + s * (1.45 - 0.7 * up), y: g + 1.45 + up * 1.7, z: b.z + c * (1.45 - 0.7 * up), r: 0.48 }].map(p => ({ x: b.x + (p.x - b.x) * Z, y: g + (p.y - g) * Z, z: b.z + (p.z - b.z) * Z, r: p.r * Z })); },
    raycast(o, d, far = 30, r = 0) { let t = far, hit = false; for (const p of guardian.balls()) { const q = L2(o, d, p, p.r + r); if (q >= 0 && q < t) { t = q; hit = true; } } return hit ? { mob: b, distance: t, point: { x: o.x + d.x * t, y: o.y + d.y * t, z: o.z + d.z * t } } : null; },
    overlap(x, z, r, { dir = null, arc = PI } = {}) { return guardian.balls().some(p => { const dx = p.x - x, dz = p.z - z, d = hypot(dx, dz); return d < r + p.r && (!dir || d < p.r || abs(Math.atan2(dx * dir.z - dz * dir.x, dx * dir.x + dz * dir.z)) < arc); }) ? [b] : []; },
    bodies: () => { const s = sin(b.yaw), c = cos(b.yaw), up = min(1, view.quad.c.rear); return [[-0.55, 0.76], [0.55, 0.76], [1.30 - 0.7 * up, 0.62]].map(([f, r]) => ({ x: b.x + s * f * Z, z: b.z + c * f * Z, r: r * Z })); },
    // keeps the hero out of him: call after moving the hero. If the hero has his back to a tree, the bear gives way instead
    push(p, r = 0.24) {
      if (b.carry) return; const over = q => { const dx = p.x - q.x, dz = p.z - q.z, d = hypot(dx, dz) || 1e-3, k = q.r + r - d; return k > 0 ? { x: dx / d * k, z: dz / d * k } : null; };
      for (const q of guardian.bodies()) { const o = over(q); if (o) { if (world?.move) world.move(p, o.x, o.z); else { p.x += o.x; p.z += o.z; } } }
      for (const q of guardian.bodies()) { const o = over(q); if (o && hypot(o.x, o.z) > 0.03) { b.x -= o.x; b.z -= o.z; } }
    },
    update(dt, hero, camera) {
      brain.update(dt, hero); guardian.draw(dt, hero, camera);
    },
    draw(dt, hero, camera) {
      const on = always || T.twMix.value.x > 0.5 || T.twMix.value.y > 0.5; view.object.visible = on; view.update(dt, b, hero); view.object.updateMatrixWorld(true); motes.begin(); if (!on) { motes.end(); return; } const s = sin(b.yaw), c = cos(b.yaw), g = y(b.x, b.z);
      for (const [f, r] of [[0.95, 0.62], [-0.9, 0.62], [0, 1.15]]) motes.put(K.shadow, b.x + s * f * Z, y(b.x + s * f * Z, b.z + c * f * Z) + 0.03, b.z + c * f * Z, Z, '#000', f > 0 ? 0.42 * (1 - Math.min(1, view.quad.c.rear * 1.3)) : f ? 0.46 : 0.5 * (1 - 0.6 * view.quad.c.rear), r, r * 1.05, 0, b.yaw);
      if (b.state === 'wind' && b.attack.dmg && b.name === 'stamp') motes.put(K.mark, b.x, g + 0.06, b.z, b.attack.reach / 0.88, '#ff8a2a', 0.85 * min(1, b.u * 3), 1, 1, 0, 0, b.u * 0.88);
      if (b.state === 'wind' && (b.name === 'swipe' || b.name === 'charge')) { const far = b.name === 'charge' ? 3.4 : 1.95, r = b.name === 'charge' ? 1.05 : 1.5, x = b.x + s * far, z = b.z + c * far; motes.put(K.mark, x, y(x, z) + 0.06, z, r, '#ff8a2a', 0.8 * min(1, b.u * 3), 1, b.name === 'charge' ? 2.2 : 0.85, 0, b.yaw, b.u * 0.88); }
      for (let i = waves.length - 1; i >= 0; i--) { const w = waves[i]; w.t += dt; const u = w.t / w.life; if (u >= 1) { waves.splice(i, 1); continue; } motes.put(K.mark, w.x, g + 0.08, w.z, w.r * (0.2 + 0.8 * Math.sqrt(u)) / 0.88, '#ffc27a', (1 - u) * 1.2, 1, 1, 0, 0, 0); }
      puff -= dt; if (b.state === 'strike' && b.name === 'charge' && puff < 0) { puff = 0.07; dust(b.x - s * 1.2, b.z - c * 1.2, 1, 0.55, 0.35, 0.5); } if (b.state === 'strike' && b.name === 'roar' && puff < 0) { puff = 0.05; view.mark('mouth', A); const f = b.attack.reach; bits(K.leaf, A.x, A.y, A.z, { n: 2, size: 0.10, color: LEAF, life: 0.9, v: [s * f * 1.1, 0.3, c * f * 1.1], spread: 2.4, grav: 0.8, drag: 0.7, floor: false }); bits(K.dust, A.x + s * 1.3, A.y - 0.3, A.z + c * 1.3, { n: 1, size: 0.3, color: '#b8a8c8', life: 0.7, v: [s * f, 0, c * f], spread: 1.4, grav: 0, drag: 0.8, grow: 2, floor: false, alpha: 0.28 }); }
      if (b.state === 'asleep' && puff < 0) { puff = 2.4; view.mark('mouth', A); bits(K.dust, A.x, A.y, A.z, { n: 1, size: 0.22, color: '#a9b0b2', life: 1.8, v: [s * 0.3, 0.35, c * 0.3], spread: 0.1, grav: -0.05, drag: 0.6, grow: 2, floor: false, alpha: 0.7 }); }
      // what he gives: an acorn with a light in it
      if (b.state === 'pass' && b.t > 0.7 && b.u < 0.62) { view.mark('handL', A); const k = Math.min(1, (b.t - 0.7) * 2.5, (0.62 - b.u) * 12); motes.put(K.halo, A.x, A.y + 0.32 + 0.03 * sin(b.t * 3), A.z, 0.42 * k, '#ffb04a', 1); motes.put(K.halo, A.x, A.y + 0.32 + 0.03 * sin(b.t * 3), A.z, 0.13 * k, '#fff2c8', 1); }
      motes.simulate(dt); motes.end(); void camera;
    },
    dispose() { scene.remove(view.object, motes.mesh); motes.mesh.geometry.dispose(); motes.mesh.material.dispose(); view.dispose(); setShade(null); },
  };
  return guardian;
}

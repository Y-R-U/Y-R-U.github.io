// The Bin Chicken Emperor, joined up: brain.js decides, view.js moves him, this file adds feathers, dust and the ground marks that warn.
//   const boss = createEmperor({ scene, world, groundAt, ring: { x, z, r }, home: { x, z, yaw }, light, shade, things: id => bool, hooks: { onAttackPlayer(info), onDamageEntity(id, amount, dir), onEvent(e) } });
//   lighting.addBody(boss.object) gives him a sharp shadow.
//   boss.update(dt, { x, z, r, safe }, camera)   after the player, before drawing.   boss.begin() only when the player chose to.   boss.push(player.pos) keeps the hero out of him and the throne.
//   boss.overlap(x, z, r, { dir, arc }) and boss.raycast(o, d, far) give what a blow or a spell meets: boss.b or a courtier; hand it to boss.hit(amount, dir, who).
//   boss.b: { x, z, hp 0..1, dignity, stage 1|2, state, attack, phase, u, has: { crown, cape, sceptre }, up }.   boss.giveUp() when the hero is down; boss.reset() on leaving.   Events and states: brain.js. Numbers and lines: data.js
import * as THREE from 'three';
import { createEmperorBrain } from './brain.js';
import { createEmperorView } from './view.js';
import { setShade } from './material.js';
import { EMPEROR, LINES } from './data.js';
import { createMotes, K } from '../motes.js';
import { setMobLight } from '../material.js';
import { T } from '../../twin/look.js';
export { EMPEROR, LINES };
const Z = EMPEROR.scale, WHITE = ['#8f897b', '#6d675b', '#a39c8b'], BAGS = ['#1c1c22', '#34343e'], DUST = '#4c493f', MARK = '#d9502c', A = new THREE.Vector3(), { sin, cos, min, max, hypot, abs, PI, atan2, sqrt } = Math;
export function createEmperor({ scene, world = null, groundAt = () => 0, ring = { x: 0, z: 0 }, home = null, light = null, shade = null, hooks = {}, seed, things = null, always = false } = {}) {
  const brain = createEmperorBrain({ world, ring, home, seed, out: { attack: i => hooks.onAttackPlayer?.(i), entity: (...a) => hooks.onDamageEntity?.(...a), event: e => { react(e); hooks.onEvent?.(e); } } }), b = brain.b, view = createEmperorView({ groundAt, home: b.home }), motes = createMotes(scene); scene.add(view.object); if (light) setMobLight(light); if (shade) setShade(shade); if (things) brain.setThings(things);
  const y = groundAt, waves = []; let puff = 0, gone = 0;
  function bits(...a) { motes?.throw(...a); }
  const dust = (x, z, n, size = 0.5, up = 0.5, spread = 1.3) => bits(K.dust, x, y(x, z) + 0.15, z, { n, size, color: DUST, life: 0.9, v: [0, up, 0], spread, grav: -0.1, drag: 2, grow: 1.3, floor: false }), feathers = (x, h, z, n, v = [0, 1.6, 0], spread = 2, color = WHITE, size = 0.13) => bits(K.leaf, x, h, z, { n, size, color, life: 2.6, v, spread, grav: 1.1, drag: 2.4 });
  function react(e) {
    if (!view) return; const g = y(b.x, b.z), s = sin(b.yaw), c = cos(b.yaw);
    if (e.type === 'chip') { const d = e.dir || { x: s, z: c }, l = hypot(d.x, d.z) || 1, dx = d.x / l, dz = d.z / l; view.flash({ x: dx, z: dz }); feathers(b.x - dx * 0.6, g + 1.7, b.z - dz * 0.6, 3 + min(8, e.amount / 4), [dx * -0.6, 1.6, dz * -0.6], 1.9); }
    if (e.type === 'lose') { feathers(b.x, g + 2.2, b.z, 26, [0, 2.6, 0], 3, e.part === 'cape' ? [...WHITE, ...BAGS] : WHITE, 0.16); if (e.part === 'cape') waves.push({ x: b.x, z: b.z, t: 0, life: 0.8, r: 3.4 }); }
    if (e.type === 'land') { waves.push({ x: b.x, z: b.z, t: 0, life: 0.6, r: e.reach + 0.4 }); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; dust(b.x + sin(a) * 1.4, b.z + cos(a) * 1.4, 1, 0.6, 0.7, 0.8); } feathers(b.x, g + 1, b.z, 10); }
    if (e.type === 'burst') { waves.push({ x: e.x, z: e.z, t: 0, life: 0.5, r: e.r + 0.3 }); const h = y(e.x, e.z); bits(K.leaf, e.x, h + 0.5, e.z, { n: 26, size: 0.13, color: ['#6f5f38', '#5c2a2c', '#34424c', '#8a857a', '#38483a', '#5a4a30'], life: 2.0, v: [0, 3.6, 0], spread: 3.6, grav: 6, drag: 0.8 }); dust(e.x, e.z, 7, 0.7, 0.8, 1.6); bits(K.goo, e.x, h + 0.4, e.z, { n: 6, size: 0.13, color: '#4a3a1e', life: 0.9, v: [0, 2.6, 0], spread: 2.6, grav: 8, drag: 0.4 }); }
    if (e.type === 'spilled') { const h = y(e.x, e.z); if (e.chips) bits(K.thorn, e.x, h + 0.7, e.z, { n: 14, size: 0.09, color: ['#9a7a34', '#b09250'], life: 1.6, v: [0, 2.8, 0], spread: 2.2, grav: 7, drag: 0.4 }); feathers(e.x, h + 0.7, e.z, 6, [0, 1.4, 0], 1.6, WHITE, 0.09); }
    if (e.type === 'chips') { bits(K.halo, b.x, g + 2.2, b.z, { n: 9, size: 0.30, color: '#8a5a18', life: 1.4, v: [0, 1.2, 0], spread: 1.3, grav: -0.3, drag: 1.2, floor: false }); bits(K.thorn, b.x + s * 0.8, g + 2.1, b.z + c * 0.8, { n: 8, size: 0.07, color: '#9a7a34', life: 0.9, v: [0, 1.4, 0], spread: 1.6, grav: 7, drag: 0.4 }); }
    if (e.type === 'stuck') { view.mark('beak', A); dust(b.x + s * 2.6, b.z + c * 2.6, 5, 0.45, 0.6, 0.9); bits(K.leaf, b.x + s * 2.6, g + 0.2, b.z + c * 2.6, { n: 10, size: 0.08, color: ['#3c4a3a', '#4e5a42', '#3f3022'], life: 1.1, v: [0, 2.4, 0], spread: 1.4, grav: 6, drag: 0.6 }); }
    if (e.type === 'flee') { feathers(b.x, g + 1.8, b.z, 40, [0, 2.5, 0], 3.6, WHITE, 0.17); dust(b.x, b.z, 9, 0.8, 0.7, 1.8); }
  }
  const L2 = (o, d, p, r) => { const x = o.x - p.x, yy = o.y - p.y, z = o.z - p.z, B = x * d.x + yy * d.y + z * d.z, C = x * x + yy * yy + z * z - r * r, q = B * B - C; return q < 0 ? -1 : max(0, -B - sqrt(q)); }, on = () => always || T.twMix.value.x > 0.5 || T.twMix.value.y > 0.5, folk = () => b.up ? brain.court.filter(c => c.up && c.state !== 'sulk') : [];
  const boss = {
    object: view.object, view, brain, b, mob: b, motes, court: brain.court, lines: LINES, triangles: view.triangles, get state() { return b.state; }, begin: brain.begin, giveUp: brain.giveUp, reset() { brain.reset(); view.place(); gone = 0; },
    // is the hero close enough to be offered the challenge?
    near: h => b.state === 'court' && hypot(h.x - b.home.x, h.z - b.home.z) < EMPEROR.ring.near,
    hit(amount, dir, who = b) { return who !== b && who?.kind === 'courtier' ? { courtier: brain.hitCourtier(who.i), left: b.dignity, lost: null, beaten: false } : brain.hit(amount, dir); },
    balls() { const g = y(b.x, b.z) + b.y, s = sin(b.yaw), c = cos(b.yaw), f = b.state === 'stuck' || b.state === 'strike' && b.name === 'stab' ? 1 : 0; return [[0, 0.82, 0.39], [0.22 + 0.25 * f, 1.27 - 0.45 * f, 0.23], [0, 0.35, 0.25]].map(([q, h, r]) => ({ x: b.x + s * q * Z, y: g + h * Z, z: b.z + c * q * Z, r: r * Z })); },
    raycast(o, d, far = 30, r = 0) { let t = far, mob = null; if (b.up) for (const p of boss.balls()) { const q = L2(o, d, p, p.r + r); if (q >= 0 && q < t) { t = q; mob = b; } } for (const c of folk()) { const q = L2(o, d, { x: c.x, y: y(c.x, c.z) + 0.55, z: c.z }, 0.38 + r); if (q >= 0 && q < t) { t = q; mob = c; } } return mob ? { mob, distance: t, point: { x: o.x + d.x * t, y: o.y + d.y * t, z: o.z + d.z * t } } : null; },
    overlap(x, z, r, { dir = null, arc = PI } = {}) { const hits = (p, R) => { const dx = p.x - x, dz = p.z - z, d = hypot(dx, dz); return d < r + R && (!dir || d < R || abs(atan2(dx * dir.z - dz * dir.x, dx * dir.x + dz * dir.z)) < arc); }; return [...(b.up && b.y < 1.2 && hits(b, EMPEROR.radius) ? [b] : []), ...folk().filter(c => hits(c, EMPEROR.court.r))]; },
    bodies: () => [...(b.state === 'court' || b.state === 'fled' || b.y > 0.8 ? [] : [{ x: b.x, z: b.z, r: EMPEROR.radius * 0.85 }]), { x: b.home.x - sin(b.home.yaw) * 0.15, z: b.home.z - cos(b.home.yaw) * 0.15, r: 1.35, throne: true }],
    push(p, r = 0.24) { for (const q of boss.bodies()) { const dx = p.x - q.x, dz = p.z - q.z, d = hypot(dx, dz) || 1e-3, k = q.r + r - d; if (k <= 0) continue; const ox = dx / d * k, oz = dz / d * k, x0 = p.x, z0 = p.z; if (world?.move) world.move(p, ox, oz); else { p.x += ox; p.z += oz; } if (!q.throne && hypot(p.x - x0 - ox, p.z - z0 - oz) > 0.03) { b.x -= ox; b.z -= oz; } } },
    update(dt, hero, camera) { brain.update(dt, hero); boss.draw(dt, hero, camera); },
    draw(dt, hero, camera) {
      // a camera that has backed into the throne, with the hero beyond it, sees nothing else: then it is not drawn
      const cp = camera?.position, off = cp ? hypot(cp.x - b.home.x, cp.z - b.home.z) : 9, blocked = b.state === 'court' && hero && off < 2.4 && hypot(cp.x - hero.x, cp.z - hero.z) > max(0.9, off), show = on() && !blocked; view.object.visible = show; motes.begin(); if (!show) { motes.end(); return; } view.update(dt, b, hero, brain.court, brain.bins); const s = sin(b.yaw), c = cos(b.yaw), g = y(b.x, b.z) + 0.03, wind = b.state === 'wind' ? b.u : 0, in_ = min(1, wind * 4);
      if (b.state !== 'fled') { const k = 1 / (1 + b.y * 0.5); motes.put(K.shadow, b.x, g + (b.state === 'court' ? 0.0 : 0), b.z, 1.25 * k, '#000', 0.5 * k, 1, 1.15, 0, b.yaw); } motes.put(K.shadow, b.home.x, y(b.home.x, b.home.z) + 0.02, b.home.z - 0.1, 1.9, '#000', 0.5, 1, 0.9, 0, b.home.yaw); for (const q of brain.court) if (q.state !== 'gone' && q.state !== 'flee') motes.put(K.shadow, q.x, y(q.x, q.z) + 0.03, q.z, 0.38, '#000', 0.42, 0.8, 1.2, 0, q.yaw);
      // warnings on the grass: a lane, a circle, the spot a bin is coming down on
      const spot = (x, z, r, u, a = 1, sx = 1, sz = 1, yaw = 0) => motes.put(K.mark, x, y(x, z) + 0.07, z, r / 0.88, MARK, a, sx, sz, 0, yaw, u * 0.88); if (wind) { if (b.name === 'stab') spot(b.x + s * 1.9, b.z + c * 1.9, 1.5, wind, 0.9 * in_, 0.5, 1, b.yaw); if (b.name === 'sweep') spot(b.x, b.z, b.attack.reach, wind, 0.9 * in_); if (b.name === 'gust') spot(b.x + s * 3.8, b.z + c * 3.8, 3.4, wind, 0.45 * in_, 0.65, 1, b.yaw); }
      if (b.state === 'wind' && b.name === 'leap' && hero) { const d = b.dist, k = d > 1.9 ? (d - 0.9) / d : 0.4; spot(b.x + (hero.x - b.x) * k, b.z + (hero.z - b.z) * k, b.attack.reach, wind * 0.6, 0.6 * in_); } if (b.state === 'strike' && b.name === 'leap' && b.to) spot(b.to[0], b.to[1], b.attack.reach, 0.6 + 0.4 * b.u, 1); for (const q of brain.bins) spot(q.x, q.z, q.r, q.t / q.T, 1);
      for (let i = waves.length - 1; i >= 0; i--) { const w = waves[i]; w.t += dt; const u = w.t / w.life; if (u >= 1) { waves.splice(i, 1); continue; } motes.put(K.mark, w.x, y(w.x, w.z) + 0.09, w.z, w.r * (0.2 + 0.8 * sqrt(u)) / 0.88, '#8d8a78', (1 - u) * 1.2, 1, 1, 0, 0, 0); }
      puff -= dt; if (b.state === 'strike' && b.name === 'gust' && puff < 0) { puff = 0.035; const f = b.attack.reach, a = b.yaw + (Math.random() - 0.5) * 0.9, q = 0.8 + Math.random(); bits(K.leaf, b.x + s * 1.2, y(b.x, b.z) + 0.4 + 1.6 * Math.random(), b.z + c * 1.2, { n: 1, size: 0.12, color: WHITE, life: 0.9, v: [sin(a) * f * 1.4, 0.3, cos(a) * f * 1.4], spread: 0.6, grav: 0.3, drag: 0.5, floor: false }); bits(K.dust, b.x + s * 1.2 * q, y(b.x, b.z) + 0.6 + Math.random(), b.z + c * 1.2 * q, { n: 1, size: 0.34, color: '#45484a', life: 0.5, v: [sin(a) * f * 1.2, 0, cos(a) * f * 1.2], spread: 0.5, grav: 0, drag: 0.6, grow: 2.2, floor: false, alpha: 0.22 }); } if (b.state === 'flee' && puff < 0) { puff = 0.09; feathers(b.x, y(b.x, b.z) + 1.8 + b.y, b.z, 2, [0, -0.3, 0], 1.2); }
      if (b.state === 'stuck' && puff < 0) { puff = 0.7; bits(K.halo, b.x + s * 2.5, y(b.x, b.z) + 0.4, b.z + c * 2.5, { n: 2, size: 0.16, color: '#8a7a40', life: 0.6, v: [0, 1, 0], spread: 1, grav: 0, drag: 1, floor: false }); } motes.simulate(dt); motes.end(); void camera; void gone; void max;
    },
    dispose() { scene.remove(view.object, motes.mesh); motes.mesh.geometry.dispose(); motes.mesh.material.dispose(); view.dispose(); setShade(null); },
  };
  return boss;
}

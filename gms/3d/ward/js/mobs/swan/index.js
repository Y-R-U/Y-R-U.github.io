// The Night Swan, joined up: brain.js decides, view.js moves her, this file adds feathers, rings on the lawn and the marks that warn. The same handles as js/mobs/ibis/index.js.
//   const boss = createNightSwan({ scene, world, groundAt, home: { x, z, yaw }, light, shade, things, hooks: { onAttackPlayer, onDamageEntity, onEvent } })
import * as THREE from 'three';
import { createSwanBrain } from './brain.js';
import { createSwanView } from './view.js';
import { forget, swan } from './model.js';
import { SWAN, LINES, levelOf } from './data.js';
import { createMotes, K } from '../motes.js';
import { setMobLight } from '../material.js';
import { setShade } from '../ibis/material.js';
import { T } from '../../twin/look.js';
export { SWAN, LINES, levelOf, forget, swan };
const DARK = ['#17181d', '#24252b', '#0f1014'], MARK = '#7fb8c8', WET = '#2d4a55', A = new THREE.Vector3(), { sin, cos, min, max, hypot, abs, PI, atan2, sqrt, random } = Math;
export function createNightSwan({ scene, world = null, groundAt = () => 0, home = null, light = null, shade = null, hooks = {}, seed, things = null, always = false } = {}) {
  const brain = createSwanBrain({ world, home: home || undefined, seed, out: { attack: i => hooks.onAttackPlayer?.(i), entity: (...a) => hooks.onDamageEntity?.(...a), event: e => { react(e); hooks.onEvent?.(e); } } }), b = brain.b, view = createSwanView({ groundAt }), motes = createMotes(scene); scene.add(view.object); if (light) setMobLight(light); if (shade) setShade(shade); if (things) brain.setThings(things);
  const y = groundAt, waves = []; let puff = 0, wake = 0, drip = 0, beatN = 0;
  const bits = (...a) => motes?.throw(...a), feathers = (x, h, z, n, v = [0, 1.3, 0], spread = 1.8, size = 0.15) => bits(K.leaf, x, h, z, { n, size, color: DARK, life: 3.0, v, spread, grav: 0.9, drag: 2.4 }), wave = (x, z, r, life, a = 1, w = 0) => waves.push({ x, z, r, life, a, w, t: 0 });
  const drops = (x, h, z, n, v = [0, 2.0, 0], spread = 1.4) => bits(K.goo, x, h, z, { n, size: 0.050, color: WET, life: 0.8, v, spread, grav: 8, drag: 0.4 });
  function react(e) {
    if (!view) return; const g = y(b.x, b.z), s = sin(b.yaw), c = cos(b.yaw);
    if (e.type === 'chip') { const d = e.dir || { x: s, z: c }, l = hypot(d.x, d.z) || 1, dx = d.x / l, dz = d.z / l; if (e.shut) { wave(b.x + s * 1.2, b.z + c * 1.2, 0.9, 0.3, 0.5); return; } view.flash({ x: dx, z: dz }); feathers(b.x - dx * 0.5, g + 1.15, b.z - dz * 0.5, 2 + min(6, e.amount / 60), [dx * -0.6, 1.4, dz * -0.6], 1.7); }
    if (e.type === 'lose') { feathers(b.x, g + 1.6, b.z, 24, [0, 2.4, 0], 3, 0.18); for (let i = 0; i < 3; i++) wave(b.x, b.z, 3.2 + i * 1.6, 0.9 + i * 0.35); }
    if (e.type === 'begin') { wave(b.x, b.z, 3.0, 0.8); drops(b.x, g + 1.2, b.z, 14, [0, 2.4, 0], 2.4); }
    if (e.type === 'beat') { beatN = 1; for (let i = 0; i < 20; i++) { const a = b.yaw + (random() - 0.5) * 1.1; bits(K.dust, b.x + sin(a) * 1.0, g + 0.4 + random(), b.z + cos(a) * 1.0, { n: 1, size: 0.42, color: '#39464c', life: 0.6, v: [sin(a) * 8, 0, cos(a) * 8], spread: 0.6, grav: 0, drag: 0.9, grow: 2.2, floor: false, alpha: 0.22 }); if (i % 3 === 0) feathers(b.x + sin(a), g + 1.1, b.z + cos(a), 1, [sin(a) * 7, 0.6, cos(a) * 7], 0.8); } }
    if (e.type === 'splash') { const h = y(e.x, e.z); wave(e.x, e.z, e.r + 0.3, 0.6); wave(e.x, e.z, e.r + 1.1, 1.0, 0.5); drops(e.x, h + 0.2, e.z, 10, [0, 3.6, 0], 1.7); feathers(e.x, h + 0.4, e.z, 5, [0, 2.0, 0], 1.6, 0.14); bits(K.dust, e.x, h + 0.2, e.z, { n: 5, size: 0.5, color: '#33434a', life: 0.8, v: [0, 0.8, 0], spread: 1.3, grav: -0.1, drag: 2, grow: 1.3, floor: false }); }
    if (e.type === 'stuck') { feathers(b.x, g + 0.8, b.z, 8, [0, 1.2, 0], 1.5); }
    if (e.type === 'strike' && e.name === 'glide') { wave(b.x, b.z, 1.8, 0.7); drops(b.x, g + 0.3, b.z, 12, [0, 2.4, 0], 2.2); }
    if (e.type === 'bare') feathers(b.x, g + 1.5, b.z, 34, [0, 2.0, 0], 3.0, 0.19); if (e.type === 'sit') { wave(b.x, b.z, 1.5, 1.2, 0.6); feathers(b.x, g + 0.4, b.z, 6, [0, 0.6, 0], 1.0); }
  }
  const L2 = (o, d, p, r) => { const x = o.x - p.x, yy = o.y - p.y, z = o.z - p.z, B = x * d.x + yy * d.y + z * d.z, C = x * x + yy * yy + z * z - r * r, q = B * B - C; return q < 0 ? -1 : max(0, -B - sqrt(q)); }, on = () => always || T.twMix.value.x > 0.5 || T.twMix.value.y > 0.5;
  const boss = {
    object: view.object, view, brain, b, mob: b, motes, lines: LINES, triangles: view.triangles, levelOf, span: { r: 2.4, h: 2.8 }, as: { kind: 'swan', offer: 'Wake her', solo: true, guests: true, room: 4.6, back: [2.6, 1.9], apart: [5.4, 4.8], inside: 2.3, lump: SWAN.lump }, get state() { return b.state; }, begin: brain.begin, giveUp: brain.giveUp, stay: brain.stay,
    reset() { brain.reset(); view.place(); }, near: h => b.state === 'court' && hypot(h.x - b.x, h.z - b.z) < SWAN.near, hit: (amount, dir) => brain.hit(amount, dir),
    balls() { const g = y(b.x, b.z), s = sin(b.yaw), c = cos(b.yaw), low = 0.3 * (view.c.low || 0); view.mark('bill', A); return [{ x: b.x - s * 0.1, y: g + 0.80 - low, z: b.z - c * 0.1, r: 0.60 }, { x: b.x + s * 0.48, y: g + 1.10 - low, z: b.z + c * 0.48, r: 0.38 }, { x: A.x - s * 0.2, y: A.y, z: A.z - c * 0.2, r: 0.28 }]; },
    raycast(o, d, far = 30, r = 0) { if (!b.up) return null; let t = far, hit = false; for (const p of boss.balls()) { const q = L2(o, d, p, p.r + r); if (q >= 0 && q < t) { t = q; hit = true; } } return hit ? { mob: b, distance: t, point: { x: o.x + d.x * t, y: o.y + d.y * t, z: o.z + d.z * t } } : null; },
    overlap(x, z, r, { dir = null, arc = PI } = {}) { if (!b.up) return []; const dx = b.x - x, dz = b.z - z, d = hypot(dx, dz), R = SWAN.radius; return d < r + R && (!dir || d < R || abs(atan2(dx * dir.z - dz * dir.x, dx * dir.x + dz * dir.z)) < arc) ? [b] : []; },
    bodies: () => b.state === 'fled' ? [] : [{ x: b.x, z: b.z, r: SWAN.radius * (b.state === 'sit' ? 0.95 : 0.85), still: b.state === 'sit' || b.state === 'court' }],
    push(p, r = 0.24) { for (const q of boss.bodies()) { const dx = p.x - q.x, dz = p.z - q.z, d = hypot(dx, dz) || 1e-3, k = q.r + r - d; if (k <= 0) continue; const ox = dx / d * k, oz = dz / d * k, x0 = p.x, z0 = p.z; if (world?.move) world.move(p, ox, oz); else { p.x += ox; p.z += oz; } if (!q.still && hypot(p.x - x0 - ox, p.z - z0 - oz) > 0.03) { b.x -= ox; b.z -= oz; } } },
    update(dt, hero, camera) { brain.update(dt, hero); boss.draw(dt, hero, camera); },
    draw(dt, hero, camera) {
      const show = on(); view.object.visible = show; motes.begin(); if (!show) { motes.end(); return; } view.update(dt, b, hero); if (b.state === 'fled' && !waves.length && !motes.bits.length) { motes.end(); return; }
      const s = sin(b.yaw), c = cos(b.yaw), g = y(b.x, b.z) + 0.03, wind = b.state === 'wind' ? b.u : 0, in_ = min(1, wind * 4), low = view.c.low || 0, wide = view.c.open || 0; if (b.state !== 'fled') motes.put(K.shadow, b.x - s * 0.1, g, b.z - c * 0.1, 1.05, '#000', 0.55, 0.9 + 1.0 * wide, 1.25, 0, b.yaw);
      const spot = (x, z, r, u, a = 1, sx = 1, sz = 1, yaw = 0) => motes.put(K.mark, x, y(x, z) + 0.07, z, r / 0.88, MARK, a, sx, sz, 0, yaw, u * 0.88);
      if (wind) { const a = b.attack; if (b.name === 'peck') spot(b.x + s * 1.75, b.z + c * 1.75, 1.15, wind, 0.9 * in_, 0.42, 1, b.yaw); if (b.name === 'sweep') spot(b.x, b.z, a.reach, wind, 0.9 * in_); if (b.name === 'hiss') spot(b.x + s * 3.3, b.z + c * 3.3, 2.7, wind, 0.6 * in_, 0.85, 1, b.yaw);
        // the way she will come, one ring after the other, as on water
        if (b.name === 'glide') { const l = b.aim.len, q = b.u < 0.66 ? b.yaw : b.aim.yaw; for (let i = 0; i < 6; i++) { const d = l * (i + 0.7) / 6; if (wind * 1.5 > i / 6) spot(b.x + sin(q) * d, b.z + cos(q) * d, 0.95, wind * 1.6 - i * 0.12, 0.65 * in_); } } }
      for (const q of b.drops) if (q.on) { const u = max(0, q.t / q.T); spot(q.x, q.z, q.r, u, 0.95); for (let i = 0; i < 3; i++) { const a = i * 2.1 + q.x, h = (1 - u) * (6 + i) + 0.2; motes.put(K.goo, q.x + sin(a) * 0.25, y(q.x, q.z) + h, q.z + cos(a) * 0.25, 0.22, WET, 1, 0, 1, 0, 2.2, 0.3); } }
      for (let i = waves.length - 1; i >= 0; i--) { const w = waves[i]; w.t += dt; const u = w.t / w.life; if (u >= 1) { waves.splice(i, 1); continue; } motes.put(K.mark, w.x, y(w.x, w.z) + 0.09, w.z, w.r * (0.15 + 0.85 * sqrt(u)) / 0.88, '#6f98a4', (1 - u) * 0.9 * w.a, 1, 1, 0, 0, 0); }
      // wherever she goes low, the lawn behaves like a pond
      const sp = hypot(b.vx, b.vz); wake -= dt; if (low > 0.5 && sp > 1 && wake < 0) { wake = 0.11; for (const q of [-1, 1]) wave(b.x - s * 0.5 + c * q * 0.45, b.z - c * 0.5 - s * q * 0.45, 0.85, 0.75, 0.7); drops(b.x + s * 0.6, g + 0.1, b.z + c * 0.6, 3, [c * (random() - 0.5) * 3, 1.7, -s * (random() - 0.5) * 3], 1.0); }
      if ((b.state === 'court' || b.state === 'sit') && wake < 0) { wake = 2.6; wave(b.x, b.z, 1.7, 2.2, 0.30); }
      drip -= dt; if (drip < 0 && b.up) { drip = 0.28; const q = random() < 0.5 ? 1 : -1; drops(b.x + c * q * 0.35 - s * 0.4, g + 0.8, b.z - s * q * 0.35 - c * 0.4, 1, [0, 0, 0], 0.2); } if (b.state === 'stuck' && (puff -= dt) < 0) { puff = 0.35; feathers(b.x - c * 0.7, g + 0.6, b.z + s * 0.7, 1, [0, 1.0, 0], 1.0); }
      motes.simulate(dt); motes.end(); void camera; void beatN;
    },
    dispose() { scene.remove(view.object, motes.mesh); motes.mesh.geometry.dispose(); motes.mesh.material.dispose(); view.dispose(); setShade(null); },
  };
  return boss;
}

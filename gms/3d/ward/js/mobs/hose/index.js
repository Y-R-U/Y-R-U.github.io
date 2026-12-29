// The Hosemaster, joined up: brain.js decides, view.js moves it, this file adds water, sparks and the marks that warn. The same handles as js/mobs/log/index.js.
//   const boss = createHosemaster({ scene, world, groundAt, home: { x, z, yaw }, way: [[x, z], ...], light, things, hooks: { onAttackPlayer, onDamageEntity, onEvent } })
import * as THREE from 'three';
import { createHoseBrain } from './brain.js';
import { createHoseView } from './view.js';
import { HOSE, LINES, levelOf } from './data.js';
import { createMotes, K } from '../motes.js';
import { setMobLight } from '../material.js';
import { T } from '../../twin/look.js';
export { HOSE, LINES, levelOf };
const WARM = '#ff8a2a', DROP = ['#6f8a92', '#4f6f79', '#8aa3a9'], A = new THREE.Vector3(), { sin, cos, min, max, hypot, abs, PI, atan2, sqrt, random, exp } = Math;
export function createHosemaster({ scene, world = null, groundAt = () => 0, home, way, light = null, hooks = {}, seed = 1 + random() * 900 | 0, things = null, always = false } = {}) {
  const brain = createHoseBrain({ world, home, way, seed, out: { attack: i => hooks.onAttackPlayer?.(i), entity: (...a) => hooks.onDamageEntity?.(...a), event: e => { react(e); hooks.onEvent?.(e); } } }), b = brain.b, view = createHoseView({ groundAt }), motes = createMotes(scene); scene.add(view.object); if (light) setMobLight(light); if (things) brain.setThings(things);
  const D = b.def, y = groundAt, waves = [], pools = []; let puff = 0, rollT = 0, drip = 0;
  const bits = (...a) => motes?.throw(...a), wave = (x, z, r, life, a = 1) => waves.push({ x, z, r, life, a, t: 0 }), pool = (x, z, r, life = 7) => { if (pools.length > 7) pools.shift(); pools.push({ x, z, r, life, t: 0, s: random() }); };
  const drops = (x, h, z, n, v = [0, 1.6, 0], spread = 1.4, size = 0.050) => bits(K.goo, x, h, z, { n, size, color: DROP, life: 0.75, v, spread, grav: 9, drag: 0.4, alpha: 0.85 }), mist = (x, h, z, n, size = 0.4, v = [0, 0.4, 0]) => bits(K.dust, x, h, z, { n, size, color: '#6d8085', life: 0.8, v, spread: 0.7, grav: 0.4, drag: 1.8, grow: 1.5, floor: false, alpha: 0.32 }), turf = (x, z, n, v = [0, 2.0, 0], spread = 1.5) => bits(K.leaf, x, y(x, z) + 0.08, z, { n, size: 0.075, color: ['#2f3d1f', '#46542a', '#2c241a'], life: 1.4, v, spread, grav: 6, drag: 1.0 }), iron = (x, h, z, n, v) => bits(K.coal, x, h, z, { n, size: 0.022, color: '#ffc070', life: 0.45, v, spread: 1.8, grav: 7, drag: 0.6 });
  function react(e) {
    if (!view) return; const s = sin(b.yaw), c = cos(b.yaw), g = y(b.x, b.z);
    if (e.type === 'roll') { iron(b.x, g + 0.12, b.z, 10, [0, 1.6, 0]); wave(b.x, b.z, 1.1, 0.4, 0.8); }
    if (e.type === 'plant') { turf(b.x, b.z, 14, [0, 2.4, 0], 2.0); wave(b.x, b.z, D.far, 0.9); }
    if (e.type === 'strike') { if (e.name === 'bite') { turf(e.x, e.z, 8); iron(e.x, y(e.x, e.z) + 0.3, e.z, 5, [0, 1.8, 0]); wave(e.x, e.z, 1.0, 0.35, 0.8); } if (e.name === 'whip') turf(b.x + sin(b.yaw + 1.9 * e.side) * 1.9, b.z + cos(b.yaw + 1.9 * e.side) * 1.9, 8); }
    if (e.type === 'jet') { view.mark('mouth', A); mist(A.x, A.y, A.z, 4, 0.5, [s * 2, 0.6, c * 2]); }
    if (e.type === 'touched' && e.name === 'spray') { view.wet(A); }
    if (e.type === 'thing') { iron(e.x, y(e.x, e.z) + 0.4, e.z, 3, [0, 1.4, 0]); }
    if (e.type === 'chip') { const d = e.dir || { x: s, z: c }, l = hypot(d.x, d.z) || 1, dx = d.x / l, dz = d.z / l; view.flash({ x: dx, z: dz }); view.neck(34, A); drops(A.x, A.y, A.z, 4 + min(7, e.amount / 40) + (e.soft ? 4 : 0), [dx * -1.2, 1.8, dz * -1.2], 1.7); if (!e.soft) iron(A.x, A.y, A.z, 2, [dx * -1, 1.4, dz * -1]); }
    if (e.type === 'lose') { wave(b.x, b.z, 3.0, 0.8); view.mark('mouth', A); drops(A.x, A.y, A.z, 14, [0, 3.0, 0], 2.0, 0.06); }
    if (e.type === 'stuck') { view.neck(36, A); mist(A.x, A.y, A.z, 4, 0.45); drops(A.x, A.y, A.z, 10, [0, 1.6, 0], 2.0); wave(b.x + s * 0.9, b.z + c * 0.9, 1.5, 0.5); }
    if (e.type === 'bare') { view.mark('mouth', A); drops(A.x, A.y, A.z, 22, [0, 2.6, 0], 2.4, 0.06); mist(A.x, A.y, A.z, 4, 0.6); }
    if (e.type === 'lie') { turf(b.x, b.z, 8); wave(b.x, b.z, 1.6, 0.5); }
  }
  const L2 = (o, d, p, r) => { const x = o.x - p.x, yy = o.y - p.y, z = o.z - p.z, B = x * d.x + yy * d.y + z * d.z, C = x * x + yy * yy + z * z - r * r, q = B * B - C; return q < 0 ? -1 : max(0, -B - sqrt(q)); }, on = () => always || T.twMix.value.x > 0.5 || T.twMix.value.y > 0.5, away = () => b.state === 'fled';
  const front = d => [b.x + sin(b.yaw) * d, b.z + cos(b.yaw) * d], parts = () => { view.mark('head', A); const [fx, fz] = front(0.72), g = y(b.x, b.z); return [{ x: b.x, y: g + 0.55, z: b.z, r: 0.55 }, { x: fx, y: g + 0.55, z: fz, r: 0.42 }, { x: fx, y: g + 1.15, z: fz, r: 0.38 }, { x: A.x, y: A.y, z: A.z, r: 0.30 }]; };
  const end = { x: home.x - 0.86 * cos(home.yaw) - 0.10 * sin(home.yaw), z: home.z + 0.86 * sin(home.yaw) - 0.10 * cos(home.yaw) };
  const boss = {
    object: view.object, view, brain, b, mob: b, motes, end, lines: LINES, triangles: view.triangles, levelOf, span: { r: 1.5, h: 1.9 }, as: { kind: 'hose', offer: 'Step on it', solo: true, guests: true, room: 2.9, back: [1.0, 1.5], apart: [2.6, 4.0], inside: 1.9, lump: HOSE.lump }, get state() { return b.state; }, giveUp: brain.giveUp, stay: brain.stay, clear: brain.clear,
    near: p => b.state === 'court' && hypot(p.x - end.x, p.z - end.z) < D.near, begin: () => brain.begin(), reset() { brain.reset(); view.place(); }, hit: (amount, dir) => brain.hit(amount, dir), balls: () => b.up ? parts() : [],
    raycast(o, d, far = 30, r = 0) { let t = far, hit = false; for (const p of boss.balls()) { const q = L2(o, d, p, p.r + r); if (q >= 0 && q < t) { t = q; hit = true; } } return hit ? { mob: b, distance: t, point: { x: o.x + d.x * t, y: o.y + d.y * t, z: o.z + d.z * t } } : null; },
    overlap(x, z, r, { dir = null, arc = PI } = {}) { return b.up && parts().some(p => { const dx = p.x - x, dz = p.z - z, d = hypot(dx, dz); return d < r + p.r && (!dir || d < p.r || abs(atan2(dx * dir.z - dz * dir.x, dx * dir.x + dz * dir.z)) < arc); }) ? [b] : []; },
    bodies() { if (away() || b.state === 'court') return []; const g = y(b.x, b.z), [fx, fz] = front(0.72); return [{ x: b.x, y: g, z: b.z, r: 0.50 }, ...(b.up && !(b.state === 'strike' && b.name === 'whip') ? [{ x: fx, y: g, z: fz, r: 0.30 }] : [])]; },
    push(p, r = 0.24) { r = 0.24; for (const q of boss.bodies()) { const dx = p.x - q.x, dz = p.z - q.z, d = hypot(dx, dz) || 1e-3, k = q.r + r - d; if (k <= 0) continue; const ox = dx / d * k, oz = dz / d * k; if (world?.move) world.move(p, ox, oz); else { p.x += ox; p.z += oz; } } },
    update(dt, hero, camera) { brain.update(dt, hero); boss.draw(dt, hero, camera); },
    draw(dt, hero, camera) {
      const show = on(); view.object.visible = show; motes.begin(); if (!show) { motes.end(); return; } if (away()) { view.object.visible = false; if (!waves.length && !motes.bits.length && !pools.length) { motes.end(); return; } } else view.update(dt, b, hero);
      const s = sin(b.yaw), c = cos(b.yaw), g = y(b.x, b.z), wind = b.state === 'wind' ? b.u : 0, in_ = min(1, wind * 4), dark = (x, z, r, a) => motes.put(K.shadow, x, y(x, z) + 0.03, z, r, '#000', a);
      if (!away()) { if (b.hang < 0.5) dark(b.x, b.z, 0.85, 0.75); view.neck(24, A); if (A.y < 0.9) dark(A.x, A.z, 0.40, 0.45); view.mark('head', A); dark(A.x, A.z, 0.42 + 0.15 * max(0, 1 - A.y + g), 0.55 * max(0.35, 1.2 - 0.5 * (A.y - g))); if (b.state === 'lie' || b.state === 'court') for (const i of [28, 32, 36, 40]) { view.neck(i, A); if (A.y < 0.5) dark(A.x, A.z, 0.24, 0.5); } }
      const spot = (x, z, r, u, a = 1, sx = 1, sz = 1, yaw = 0) => motes.put(K.mark, x, y(x, z) + 0.07, z, r / 0.88, WARM, a, sx, sz, 0, yaw, u * 0.88);
      if (wind) { const a = b.attack; if (b.name === 'bite') spot(b.aim.x, b.aim.z, a.reach, wind, 0.95 * in_); if (b.name === 'whip') spot(b.x, b.z, a.reach, wind, 0.95 * in_); if (b.name === 'spray') { const m = 6; for (let i = 0; i < m; i++) { const d = 1.2 + (a.reach - 1.6) * i / (m - 1); if (wind * 1.8 > i / m) spot(b.x + sin(b.aim.yaw) * d, b.z + cos(b.aim.yaw) * d, a.wide + 0.08, wind * 1.5 - i * 0.09, 0.8 * in_); } } }
      puff -= dt; rollT -= dt; drip -= dt;
      const jet = view.jet.on; if (jet > 0.1 && puff < 0) { puff = 0.05; view.wet(A); if (b.state === 'bare') { drops(A.x, A.y + 0.05, A.z, 2, [0, 1.0, 0], 1.2, 0.045); if (random() < 0.10) pool(A.x, A.z, 0.6 + random() * 0.5, 12); } else { drops(A.x, A.y + 0.05, A.z, 3, [sin(b.aim.yaw) * 1.6, 2.0, cos(b.aim.yaw) * 1.6], 2.0, 0.055); mist(A.x, A.y + 0.1, A.z, 1, 0.55, [0, 0.8, 0]); if (random() < 0.10) pool(A.x, A.z, 0.6); view.mark('mouth', A); if (random() < 0.4) mist(A.x, A.y, A.z, 1, 0.16, [sin(b.aim.yaw) * 3, 0.1, cos(b.aim.yaw) * 3]); } }
      if (b.state === 'strike' && b.name === 'whip' && puff < 0) { puff = 0.02; view.mark('head', A); turf(A.x, A.z, 1, [0, 1.4, 0], 1.0); drops(A.x, A.y, A.z, 2, [0, 0.8, 0], 1.0); }
      if (b.state === 'stuck' && puff < 0) { puff = 0.16; view.neck(33 + random() * 8 | 0, A); drops(A.x, A.y, A.z, 1, [0, 1.6, 0], 1.6, 0.04); }
      if ((b.state === 'rise' && b.u > 0.32 && b.u < 0.86 || b.state === 'gloat' && b.u > 0.25 && b.u < 0.8) && rollT < 0) { rollT = 0.07; if (b.z > 2.5) turf(b.x - s * 0.4, b.z - c * 0.4, 2, [-s, 1.4, -c], 0.9); else iron(b.x, g + 0.04, b.z, 1, [-s, 1.0, -c]); }
      // it drips, wherever it is
      if (!away() && drip < 0) { drip = b.state === 'court' ? 0.9 : 0.30; view.mark(random() < 0.6 ? 'mouth' : 'head', A); if (A.y - g > 0.15) drops(A.x, A.y - 0.06, A.z, 1, [0, -0.2, 0], 0.05, 0.030); }
      for (let i = pools.length - 1; i >= 0; i--) { const q = pools[i]; q.t += dt; if (q.t > q.life) { pools.splice(i, 1); continue; } motes.put(K.puddle, q.x, y(q.x, q.z) + 0.035, q.z, q.r * (1 - exp(-q.t * 4)), '#33505a', 0.75 * min(1, (q.life - q.t) / 2), 1, 0.8, 0, q.s * 6, q.s); }
      for (let i = waves.length - 1; i >= 0; i--) { const w = waves[i]; w.t += dt; const u = w.t / w.life; if (u >= 1) { waves.splice(i, 1); continue; } motes.put(K.mark, w.x, y(w.x, w.z) + 0.09, w.z, w.r * (0.15 + 0.85 * sqrt(u)) / 0.88, '#a8d4dc', (1 - u) * 0.9 * w.a, 1, 1, 0, 0, 0); }
      motes.simulate(dt); motes.end(); void camera;
    },
    dispose() { scene.remove(view.object, motes.mesh); motes.mesh.geometry.dispose(); motes.mesh.material.dispose(); view.dispose(); },
  };
  return boss;
}

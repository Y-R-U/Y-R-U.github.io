// The Hollow Log, joined up: brain.js decides, view.js moves it, this file adds leaves, embers and the marks that warn. The same handles as js/mobs/swan/index.js.
//   const boss = createHollowLog({ scene, world, groundAt, homes: [{ x, z, yaw } x 3], rest, light, shade, things, hooks: { onAttackPlayer, onDamageEntity, onEvent } })
import * as THREE from 'three';
import { createLogBrain } from './brain.js';
import { createLogView } from './view.js';
import { LOG, LINES, levelOf } from './data.js';
import { createMotes, K } from '../motes.js';
import { setMobLight } from '../material.js';
import { setShade } from '../ibis/material.js';
import { T } from '../../twin/look.js';
export { LOG, LINES, levelOf };
const LITTER = ['#4a3a20', '#5d4622', '#39331c', '#6b4a26'], WARM = '#ff8a2a', GOLD = '#ffd45a', A = new THREE.Vector3(), { sin, cos, min, max, hypot, abs, PI, atan2, sqrt, random } = Math;
export function createHollowLog({ scene, world = null, groundAt = () => 0, homes, rest, light = null, shade = null, hooks = {}, seed = 1 + random() * 900 | 0, things = null, always = false } = {}) {
  const brain = createLogBrain({ world, homes, rest, seed, out: { attack: i => hooks.onAttackPlayer?.(i), entity: (...a) => hooks.onDamageEntity?.(...a), event: e => { react(e); hooks.onEvent?.(e); } } }), b = brain.b, view = createLogView({ groundAt }), motes = createMotes(scene); scene.add(view.object); if (light) setMobLight(light); if (shade) setShade(shade); if (things) brain.setThings(id => things(id) && !/^termite/.test(id));      // a mound is as hard as a tree
  const D = b.def, y = groundAt, waves = [], den = { x: homes.reduce((s, h) => s + h.x, 0) / 3, z: homes.reduce((s, h) => s + h.z, 0) / 3 }; let puff = 0, feetT = 0, out = 0;
  const bits = (...a) => motes?.throw(...a), leaves = (x, z, n, v = [0, 2.0, 0], spread = 1.8, h = 0.1) => bits(K.leaf, x, y(x, z) + h, z, { n, size: 0.13, color: LITTER, life: 2.4, v, spread, grav: 2.6, drag: 1.7 }), dust = (x, z, n, r = 0.4, size = 0.5, h = 0.2, v = 0.5) => { for (let i = 0; i < n; i++) { const a = random() * PI * 2; bits(K.dust, x + sin(a) * r, y(x, z) + h, z + cos(a) * r, { n: 1, size, color: '#4b4133', life: 1.0, v: [sin(a) * 0.6, v, cos(a) * 0.6], spread: 0.4, grav: -0.05, drag: 1.6, grow: 1.6, floor: false, alpha: 0.6 }); } };
  const embers = (x, h, z, n, v = [0, 1.2, 0], spread = 1.2, life = 0.9) => bits(K.coal, x, h, z, { n, size: 0.030, color: '#ff7a1e', life, v, spread, grav: 2.4, drag: 1.2 }), chips = (x, h, z, n, v, spread = 1.8) => bits(K.thorn, x, h, z, { n, size: 0.085, color: ['#6b4e33', '#a87c4a', '#3d2e21'], life: 1.0, v, spread, grav: 9, drag: 0.5 }), wave = (x, z, r, life, a = 1) => waves.push({ x, z, r, life, a, t: 0 });
  const along = (o, f) => { for (const k of [-1.2, -0.6, 0, 0.6, 1.2]) f(o.x + sin(o.yaw) * k, o.z + cos(o.yaw) * k); };
  function react(e) {
    if (!view) return; const s = sin(b.yaw), c = cos(b.yaw), g = y(b.x, b.z);
    if (e.type === 'wake' || e.type === 'sink' || e.type === 'lose') along(b, (x, z) => { leaves(x, z, 5); dust(x, z, 1); });
    if (e.type === 'begin') wave(b.x, b.z, 3.0, 0.8);
    if (e.type === 'hid') { out = 0; for (const q of b.logs) along(q, (x, z) => { leaves(x, z, 3, [0, 1.6, 0], 1.3); dust(x, z, 1, 0.3, 0.4); }); }
    if (e.type === 'burst') { along(e, (x, z) => { chips(x, y(x, z) + 0.4, z, 4, [0, 3.2, 0], 2.6); leaves(x, z, 3, [0, 2.4, 0], 2.2); }); dust(e.x, e.z, 4, 0.8, 0.7); wave(e.x, e.z, 1.8, 0.5); along(b, (x, z) => { leaves(x, z, 4); dust(x, z, 1); }); }
    if (e.type === 'wrong') along(b, (x, z) => leaves(x, z, 4));
    if (e.type === 'found') { along(e, (x, z) => { leaves(x, z, 5, [0, 2.6, 0], 2.2); embers(x, y(x, z) + 0.6, z, 2, [0, 2.0, 0]); }); wave(e.x, e.z, 2.4, 0.7); }
    if (e.type === 'knock') { chips(e.x, y(e.x, e.z) + 0.6, e.z, 3, [0, 1.4, 0], 1.2); leaves(e.x, e.z, 2); }
    if (e.type === 'chip') { const d = e.dir || { x: s, z: c }, l = hypot(d.x, d.z) || 1, dx = d.x / l, dz = d.z / l, h = g + 0.75; view.flash({ x: dx, z: dz }); chips(b.x - dx * 0.4, h, b.z - dz * 0.4, 3 + min(5, e.amount / 70), [dx * -1.2, 2.0, dz * -1.2]); embers(b.x - dx * 0.4, h, b.z - dz * 0.4, e.soft ? 6 : 2, [dx * -0.8, 1.6, dz * -0.8]); }
    if (e.type === 'doze') { along(e.boss, (x, z) => { leaves(x, z, 3, [0, 1.1, 0], 0.9, 0.7); dust(x, z, 1, 0.3, 0.4, 0.4, 0.3); }); view.heave?.(); }
    if (e.type === 'snap') { chips(e.x, y(e.x, e.z) + 0.5, e.z, 3, [0, 1.6, 0]); wave(e.x, e.z, 1.0, 0.35, 0.7); }
    if (e.type === 'spit') { view.mark('mouth', A); embers(A.x, A.y, A.z, 14, [s * 3, 2.6, c * 3], 1.6); }
    if (e.type === 'land') { const h = y(e.x, e.z); wave(e.x, e.z, e.r + 0.2, 0.6); embers(e.x, h + 0.15, e.z, 12, [0, 2.6, 0], 2.2, 1.2); chips(e.x, h + 0.2, e.z, 4, [0, 2.4, 0]); leaves(e.x, e.z, 3); dust(e.x, e.z, 2, 0.5); }
    if (e.type === 'stuck') { const h = y(e.x, e.z) + 0.8; chips(e.x, h, e.z, 16, [-s * 2, 2.6, -c * 2], 2.8); leaves(e.x, e.z, 14, [0, 0.4, 0], 1.8, 3.2); dust(e.x, e.z, 3, 0.4, 0.6, 0.7); wave(e.x, e.z, 1.6, 0.5); }
    if (e.type === 'free') { along(b, (x, z) => leaves(x, z, 2)); chips(b.x + s * 1.6, g + 0.8, b.z + c * 1.6, 5, [0, 1.8, 0]); }
    if (e.type === 'bare') { along(b, (x, z) => { leaves(x, z, 5); embers(x, y(x, z) + 0.7, z, 4, [0, 1.6, 0], 1.2, 1.6); dust(x, z, 1); }); }
    if (e.type === 'fled') along(b, (x, z) => { leaves(x, z, 5); dust(x, z, 2); });
  }
  const L2 = (o, d, p, r) => { const x = o.x - p.x, yy = o.y - p.y, z = o.z - p.z, B = x * d.x + yy * d.y + z * d.z, C = x * x + yy * yy + z * z - r * r, q = B * B - C; return q < 0 ? -1 : max(0, -B - sqrt(q)); }, on = () => always || T.twMix.value.x > 0.5 || T.twMix.value.y > 0.5;
  const line = (o, h, r) => [-1.15, -0.4, 0.4, 1.15].map(k => { const x = o.x + sin(o.yaw) * k, z = o.z + cos(o.yaw) * k; return { x, y: y(x, z) + h, z, r }; }), lying = () => b.logs.filter(q => q.on && q.up > 0.5), away = () => b.state === 'fled';
  // while they lie there one has to go round them, all three alike; as wide as the ones of js/places/bush/kinds.js
  const bars = world?.add ? b.logs.map(() => world.add({ x: 999, z: 999, hw: 1.45, hd: 0.35, s: 0, c: 1, h: 0.75, tag: 'log' })) : [], block = () => { const lie = on() && b.state === 'court'; bars.forEach((r, i) => { const q = b.logs[i], up = lie && q.on && q.up > 0.5; r.x = up ? q.x : 999; r.z = up ? q.z : 999; r.s = -cos(q.yaw); r.c = sin(q.yaw); }); };
  const boss = {
    object: view.object, view, brain, b, mob: b, motes, den, lines: LINES, triangles: view.triangles, levelOf, span: { r: 2.0, h: 1.9 }, as: { kind: 'log', offer: 'Knock on it', solo: true, guests: true, room: 4.0, back: [1.6, 1.7], apart: [4.2, 4.4], inside: 2.2, lump: LOG.lump }, get state() { return b.state; }, giveUp: brain.giveUp, stay: brain.stay, least: LOG.hero, doze: p => brain.doze(boss.at(p)),
    at(p) { let i = -1, d = LOG.near; if (b.state === 'court') for (const q of b.logs) { const a = sin(q.yaw), c = cos(q.yaw), f = max(-1.3, min(1.3, (p.x - q.x) * a + (p.z - q.z) * c)), e = hypot(p.x - q.x - a * f, p.z - q.z - c * f) + 0.7; if (e < d) { d = e; i = q.i; } } return i; }, near: p => boss.at(p) >= 0, begin: p => brain.begin(p ? max(0, boss.at(p)) : b.lies),
    reset() { brain.reset(); view.place(); }, hit(amount, dir, who) { if (who?.i !== undefined) { brain.hitLog(who.i); return { courtier: true }; } return brain.hit(amount, dir); },
    balls: () => b.up ? line(b, 0.80 + (view.c.up || 0) * 0.8, 0.55) : [],
    raycast(o, d, far = 30, r = 0) { let t = far, hit = null; const see = (l, who) => { for (const p of l) { const q = L2(o, d, p, p.r + r); if (q >= 0 && q < t) { t = q; hit = who; } } }; see(boss.balls(), b); for (const q of lying()) see(line(q, 0.35, 0.42), q); return hit ? { mob: hit, distance: t, point: { x: o.x + d.x * t, y: o.y + d.y * t, z: o.z + d.z * t } } : null; },
    overlap(x, z, r, { dir = null, arc = PI } = {}) { const test = (o, R) => [-1.1, -0.4, 0.4, 1.1].some(k => { const dx = o.x + sin(o.yaw) * k - x, dz = o.z + cos(o.yaw) * k - z, d = hypot(dx, dz); return d < r + R && (!dir || d < R || abs(atan2(dx * dir.z - dz * dir.x, dx * dir.x + dz * dir.z)) < arc); }); const l = b.up && test(b, LOG.thick + 0.12) ? [b] : []; if (b.hidden || b.state === 'court') for (const q of lying()) if (test(q, 0.42)) { l.push(q); break; } return l; },
    bodies: () => away() && !b.logs.some(q => q.on) ? [] : [...(b.state === 'court' || b.state === 'hid' || away() ? [] : line(b, 0, 0.44)), ...b.logs.filter(q => q.on && q.up > 0.2).flatMap(q => line(q, 0, 0.36).map(p => ({ ...p, still: true, h: 0.75 })))],
    push(p, r = 0.24) { if (away()) return; r = 0.24; for (const q of boss.bodies()) { const dx = p.x - q.x, dz = p.z - q.z, d = hypot(dx, dz) || 1e-3, k = q.r + r - d; if (k <= 0) continue; const ox = dx / d * k, oz = dz / d * k, x0 = p.x, z0 = p.z; if (world?.move) world.move(p, ox, oz); else { p.x += ox; p.z += oz; } if (!q.still && b.state !== 'stuck' && hypot(p.x - x0 - ox, p.z - z0 - oz) > 0.03) { b.x -= ox * 0.5; b.z -= oz * 0.5; } } },
    update(dt, hero, camera) { brain.update(dt, hero); boss.draw(dt, hero, camera); },
    draw(dt, hero, camera) {
      block(); const show = on(); view.object.visible = show; motes.begin(); if (!show) { motes.end(); return; } if (away() && !b.logs.some(q => q.on)) { view.object.visible = false; if (!waves.length && !motes.bits.length) { motes.end(); return; } } else view.update(dt, b, hero);
      const s = sin(b.yaw), c = cos(b.yaw), wind = b.state === 'wind' ? b.u : 0, in_ = min(1, wind * 4), shadow = (o, a, w) => { for (const k of [-0.8, 0.8]) { const x = o.x + sin(o.yaw) * k, z = o.z + cos(o.yaw) * k; motes.put(K.shadow, x, y(x, z) + 0.03, z, 1, '#000', a, w, 1.25, 0, o.yaw); } };
      if (b.up || ['bare', 'seat', 'lie', 'sink'].includes(b.state)) shadow({ x: b.x, z: b.z, yaw: b.yaw + (view.c.spin || 0) }, 0.62, 0.95); for (const q of b.logs) if (q.on) shadow(q, 0.62 * q.up, 0.72);
      const spot = (x, z, r, u, col = WARM, a = 1, sx = 1, sz = 1, yaw = 0) => motes.put(K.mark, x, y(x, z) + 0.07, z, r / 0.88, col, a, sx, sz, 0, yaw, u * 0.88);
      if (wind) { const a = b.attack; if (b.name === 'snap') spot(b.x + s * a.ahead, b.z + c * a.ahead, a.reach, wind, WARM, 0.95 * in_); if (b.name === 'whirl') spot(b.x, b.z, a.reach, wind, WARM, 0.9 * in_);
        // the way it will come. Gold: something is standing there that will not get out of its way
        if (b.name === 'charge') { const q = b.u < 0.70 ? b.yaw : b.aim.yaw, l = b.aim.len, m = max(2, Math.ceil((l + 1) / 1.7)); for (let i = 0; i < m; i++) { const d = 1.0 + (l + 0.6) * (i + 0.5) / m, last = b.aim.tree && i === m - 1; if (wind * 1.7 > i / m) spot(b.x + sin(q) * d, b.z + cos(q) * d, last ? 0.95 : 0.80, wind * 1.5 - i * 0.10, last ? GOLD : WARM, (last ? 1 : 0.70) * in_, 1, last ? 1 : 1.05, q); } } }
      if ((wind && b.name === 'spit' && b.u > 0.3) || b.state === 'strike' && b.name === 'spit') { view.mark('mouth', A); motes.put(K.halo, A.x, A.y, A.z, 0.35 + 0.45 * wind, '#ff8a2a', 0.5); }
      for (const q of b.sparks) if (q.on) { const u = min(1, q.t / q.T); spot(q.x, q.z, q.r, u, WARM, 0.95); const x = q.x0 + (q.x - q.x0) * u, z = q.z0 + (q.z - q.z0) * u, h = (1 - u) * (y(q.x0, q.z0) + 1.5) + u * (y(q.x, q.z) + 0.15) + 2.6 * 4 * u * (1 - u) / 2; motes.put(K.coal, x, h, z, 0.21, '#ff7a1e', 1, 0, 0, 0, q.t * 5, 0.3); if (random() < 0.5) embers(x, h, z, 1, [0, 0.2, 0], 0.4, 0.5); }
      for (let i = waves.length - 1; i >= 0; i--) { const w = waves[i]; w.t += dt; const u = w.t / w.life; if (u >= 1) { waves.splice(i, 1); continue; } motes.put(K.mark, w.x, y(w.x, w.z) + 0.09, w.z, w.r * (0.15 + 0.85 * sqrt(u)) / 0.88, '#e0a060', (1 - u) * 0.9 * w.a, 1, 1, 0, 0, 0); }
      // breath: one of the three has some
      const lie = b.logs[b.lies]; if ((b.state === 'court' || b.state === 'hid') && lie?.on && lie.up > 0.9) { const br = view.breath; if (br > 1.9 && br < 3.5 && (out -= dt) < 0) { out = 0.16; for (const k of [1.62, -1.62]) { const x = lie.x + sin(lie.yaw) * k, z = lie.z + cos(lie.yaw) * k, d = Math.sign(k); if (k > 0 || random() < 0.4) bits(K.dust, x, y(x, z) + 0.34, z, { n: 1, size: 0.20, color: '#b9a88c', life: 1.7, v: [sin(lie.yaw) * 0.55 * d, 0.10, cos(lie.yaw) * 0.55 * d], spread: 0.12, grav: -0.08, drag: 0.7, grow: 2.0, floor: false, alpha: 0.55 }); if (k > 0 && random() < 0.18) embers(x, y(x, z) + 0.36, z, 1, [sin(lie.yaw) * 0.6, 0.3, cos(lie.yaw) * 0.6], 0.2, 1.2); } } }
      const sp = hypot(b.vx, b.vz); puff -= dt; if (sp > 3 && puff < 0) { puff = 0.05; leaves(b.x - s * random() * 1.4 + c * (random() - 0.5), b.z - c * random() * 1.4 - s * (random() - 0.5), 2, [-s * 1.2, 2.0, -c * 1.2], 1.2); dust(b.x - s * 1.2, b.z - c * 1.2, 1, 0.3, 0.45); } if (b.state === 'stuck' && puff < 0) { puff = 0.12; const k = b.how === 'back' ? 0 : -1; leaves(b.x + s * k, b.z + c * k, 1, [-s, 1.6, -c], 1.5); } if (b.state === 'wind' && b.name === 'charge' && puff < 0) { puff = 0.09; leaves(b.x - s * random(), b.z - c * random(), 1, [-s * 2.4, 1.4, -c * 2.4], 1.0); }
      feetT -= dt * (0.5 + sp); if (sp > 0.4 && feetT < 0 && b.up) { feetT = 0.7; hooks.onEvent?.({ type: 'step', boss: b, fast: sp > 3 }); }
      motes.simulate(dt); motes.end(); void camera;
    },
    dispose() { for (const r of bars) world.remove?.(r); scene.remove(view.object, motes.mesh); motes.mesh.geometry.dispose(); motes.mesh.material.dispose(); view.dispose(); setShade(null); },
  };
  return boss;
}

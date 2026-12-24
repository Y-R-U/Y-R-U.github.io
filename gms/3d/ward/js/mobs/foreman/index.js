// The Foreman, joined up: brain.js decides, view.js moves him, this file adds dust, splashes and the marks on the ground that warn. Used like js/mobs/ibis/index.js:
//   const boss = createForeman({ scene, world, groundAt, home: { x, z, yaw }, candle: { x, z, top }, cones: [{ x, z, yaw }], light, shade, things: id => bool, hooks: { onAttackPlayer, onDamageEntity, onEvent } });
//   boss.stay(here, level): is he at home.   boss.candle: { on, left 0..1, here } what the wax shows.   boss.b.drag: what is left of the hero's speed.   boss.as: what js/game/rival.js has to know about him
import * as THREE from 'three';
import { createForemanBrain } from './brain.js';
import { createForemanView } from './view.js';
import { FOREMAN, LINES, levelOf } from './data.js';
import { createMotes, K } from '../motes.js';
import { setMobLight } from '../material.js';
import { T } from '../../twin/look.js';
export { FOREMAN, LINES, levelOf };
const GREY = ['#3c3a36', '#4c4943', '#2f2d2a'], PALE = ['#77736a', '#5f5c55', '#8a857b'], DUST = '#55524b', MARK = '#d9502c', GOLD = '#d9a62c', A = new THREE.Vector3(), { sin, cos, min, max, hypot, abs, PI, atan2, sqrt } = Math, NONE = [];
export function createForeman({ scene, world = null, groundAt = () => 0, home = null, candle = null, cones = [], light = null, shade = null, hooks = {}, seed, things = null, always = false } = {}) {
  const brain = createForemanBrain({ world, home, seed, out: { attack: i => hooks.onAttackPlayer?.(i), entity: (...a) => hooks.onDamageEntity?.(...a), event: e => { react(e); hooks.onEvent?.(e); } } }), b = brain.b, view = createForemanView({ groundAt, home: b.home, shade, cones, candle }), motes = createMotes(scene); scene.add(view.object); if (light) setMobLight(light); if (things) brain.setThings(things);
  const y = groundAt, waves = []; let puff = 0, smoke = 0, foot = 0, broke = 0;
  const bits = (...a) => motes?.throw(...a), dust = (x, z, n, size = 0.5, up = 0.5, spread = 1.3, color = DUST) => bits(K.dust, x, y(x, z) + 0.15, z, { n, size, color, life: 0.9, v: [0, up, 0], spread, grav: -0.1, drag: 2, grow: 1.3, floor: false }), chunks = (x, h, z, n, size = 0.11, v = [0, 2.4, 0], spread = 2.4, color = PALE) => bits(K.fluff, x, h, z, { n, size, color, life: 1.3, v, spread, grav: 9, drag: 0.5 }), splash = (x, h, z, n, size = 0.10, v = [0, 2.6, 0], spread = 2.6) => bits(K.fluff, x, h, z, { n, size, color: GREY, life: 0.8, v, spread, grav: 9, drag: 0.5 }), ring = (x, z, r, life = 0.6) => waves.push({ x, z, t: 0, life, r });
  function react(e) {
    if (!view) return; const g = y(b.x, b.z), s = sin(b.yaw), c = cos(b.yaw);
    if (e.type === 'chip') { const d = e.dir || { x: s, z: c }, l = hypot(d.x, d.z) || 1, dx = d.x / l, dz = d.z / l; view.flash({ x: dx, z: dz }); chunks(b.x - dx * 0.75, g + 1.35, b.z - dz * 0.75, 3 + min(7, e.amount / 6), 0.075, [dx * -1.0, 1.6, dz * -1.0], 1.7); dust(b.x - dx * 0.7, b.z - dz * 0.7, 1, 0.3, 0.9, 0.4); }
    if (e.type === 'slam') { ring(e.x, e.z, e.r + 0.2, 0.55); dust(e.x, e.z, 5, 0.5, 0.6, 1.6); chunks(e.x, y(e.x, e.z) + 0.1, e.z, 8, 0.08, [0, 2.8, 0], 1.9); }
    if (e.type === 'throw') { b.sent && view.mark('handR', A); splash(A.x, A.y, A.z, 5, 0.07, [s * 1.5, 1.2, c * 1.5], 1.0); }
    if (e.type === 'splat') { ring(e.x, e.z, e.r + 0.15, 0.45); splash(e.x, y(e.x, e.z) + 0.2, e.z, 16, 0.12, [0, 2.9, 0], 2.7); }
    if (e.type === 'wall') { dust(e.x, e.z, 7, 0.6, 0.8, 1.3); splash(e.x, y(e.x, e.z) + 0.3, e.z, 10, 0.10, [0, 2.6, 0], 2.0); }
    if (e.type === 'smash') { const q = y(e.x, e.z), a = cos(e.yaw), k = -sin(e.yaw); for (let i = -2; i <= 2; i++) chunks(e.x + a * i * 0.45, q + 0.45, e.z + k * i * 0.45, 5, 0.17, [0, 1.8, 0], 1.7); dust(e.x, e.z, 7, 0.8, 0.5, 1.6); }
    if (e.type === 'knock') { chunks(e.x, y(e.x, e.z) + 0.6, e.z, 6, 0.09, [0, 1.8, 0], 1.7); }
    if (e.type === 'stuck') { splash(b.x, g + 0.25, b.z, 22, 0.13, [s * 1.0, 2.6, c * 1.0], 2.4); ring(b.x, b.z, 1.7, 0.6); }
    if (e.type === 'free') { ring(b.x, b.z, e.r + 0.2, 0.5); chunks(b.x, g + 0.5, b.z, 22, 0.14, [0, 2.6, 0], 3.4); dust(b.x, b.z, 7, 0.7, 0.6, 2.0); }
    if (e.type === 'lose') { chunks(b.x, g + 1.8, b.z, 24, 0.13, [0, 2.4, 0], 3.0); dust(b.x, b.z, 8, 0.8, 0.8, 1.8); ring(b.x, b.z, 2.6, 0.7); }
    if (e.type === 'arrive') { dust(b.x, b.z, 12, 0.9, 0.9, 1.7); broke = 0; } if (e.type === 'bare') broke = 0;
  }
  const L2 = (o, d, p, r) => { const x = o.x - p.x, yy = o.y - p.y, z = o.z - p.z, B = x * d.x + yy * d.y + z * d.z, C = x * x + yy * yy + z * z - r * r, q = B * B - C; return q < 0 ? -1 : max(0, -B - sqrt(q)); }, on = () => always || T.twMix.value.x > 0.5 || T.twMix.value.y > 0.5;
  const BALLS = [[0.10, 1.45, 0.62], [0.05, 2.05, 0.46], [0, 0.65, 0.48]], own = { x: 0, z: 0, r: 0 }, hard = [own], hits = (p, R, x, z, r, dir, arc) => { const dx = p.x - x, dz = p.z - z, d = hypot(dx, dz); return d < r + R && (!dir || d < R || abs(atan2(dx * dir.z - dz * dir.x, dx * dir.x + dz * dir.z)) < arc); };
  const boss = {
    object: view.object, view, brain, b, mob: b, motes, lines: LINES, triangles: view.triangles, candle: view.candle, levelOf, span: { r: 1.9, h: 3.1 }, as: { kind: 'foreman', offer: 'Wake him', solo: true, room: 4.4, back: [2.2, 1.5], apart: [5.0, 4.4], inside: 2.5, lump: FOREMAN.lump },
    get state() { return b.state; }, begin: brain.begin, giveUp: brain.giveUp, stay: brain.stay, reset() { brain.reset(); view.place(); }, near: h => b.state === 'court' && hypot(h.x - b.home.x, h.z - b.home.z) < FOREMAN.near,
    hit(amount, dir, who = b) { return who !== b && who?.kind === 'slab' ? { courtier: brain.hitSlab(who.i), left: b.dignity, lost: null, beaten: false } : brain.hit(amount, dir); },
    raycast(o, d, far = 30, r = 0) { let t = far, mob = null; if (b.up) for (const [q, h, R] of BALLS) { own.x = b.x + sin(b.yaw) * q; own.y = y(b.x, b.z) + h; own.z = b.z + cos(b.yaw) * q; const k = L2(o, d, own, R + r); if (k >= 0 && k < t) { t = k; mob = b; } } return mob ? { mob, distance: t, point: { x: o.x + d.x * t, y: o.y + d.y * t, z: o.z + d.z * t } } : null; },
    // a wall is only met by the blade, and only if he himself is not in reach
    overlap(x, z, r, { dir = null, arc = PI } = {}) { if (!b.up) return NONE; if (hits(b, FOREMAN.radius, x, z, r, dir, arc)) return [b]; return dir ? b.slabs.filter(w => w.on && hits(w, 0.75, x, z, r, dir, arc + 0.3)) : NONE; },
    bodies() { if (b.state === 'fled' || b.state === 'bare' && b.u > 0.7) return NONE; own.x = b.x; own.z = b.z; own.r = FOREMAN.radius * 0.88; return hard; },
    push(p, r = 0.24) { for (const q of boss.bodies()) { const dx = p.x - q.x, dz = p.z - q.z, d = hypot(dx, dz) || 1e-3, k = q.r + r - d; if (k <= 0) continue; const ox = dx / d * k, oz = dz / d * k, x0 = p.x, z0 = p.z; if (world?.move) world.move(p, ox, oz); else { p.x += ox; p.z += oz; } if (b.state !== 'court' && b.state !== 'stuck' && hypot(p.x - x0 - ox, p.z - z0 - oz) > 0.03) { b.x -= ox; b.z -= oz; } } },
    update(dt, hero, camera) { brain.update(dt, hero); boss.draw(dt, hero, camera); },
    draw(dt, hero) {
      const show = on(); view.object.visible = show; motes.begin(); if (!show) { motes.end(); return; } view.update(dt, b, hero); const s = sin(b.yaw), c = cos(b.yaw), here = b.state !== 'fled', near = !hero || hypot(hero.x - b.x, hero.z - b.z) < 24;
      if (here) { motes.put(K.shadow, b.x, y(b.x, b.z) + 0.03, b.z, 1.35, '#000', 0.55, 1, 1.05, 0, b.yaw); const l = view.lamp; if (l > 0.12) { view.mark('lamp', A); motes.put(K.halo, A.x, A.y, A.z, 0.34 + 0.24 * l, '#c8701c', 0.30 * l, 0.12); } }
      for (const q of cones) motes.put(K.shadow, q.x, y(q.x, q.z) + 0.02, q.z, 0.24, '#000', 0.4); for (const w of b.slabs) if (w.on) motes.put(K.shadow, w.x, y(w.x, w.z) + 0.02, w.z, 1.35, '#000', 0.5 * min(1, w.t * 4), 1, 0.36, 0, w.yaw);
      if (candle && view.candle.on) { const v = view.candle, h = y(candle.x, candle.z) + candle.top + v.left * 0.60 + 0.10, k = 0.9 + 0.1 * sin(b.t * 9) * sin(b.t * 23); motes.put(K.halo, candle.x, h, candle.z, 0.46 * k, v.here ? '#2458c8' : '#c06a20', 0.55, 0.05); motes.put(K.shadow, candle.x, y(candle.x, candle.z) + 0.02, candle.z, 0.36, '#000', 0.45); }
      // ---- warnings on the ground
      const wind = b.state === 'wind' ? b.u : 0, in_ = min(1, wind * 4), a = b.attack, spot = (x, z, r, u, k = 1, sx = 1, sz = 1, yaw = 0, col = MARK) => motes.put(K.mark, x, y(x, z) + 0.07, z, r / 0.88, col, k, sx, sz, 0, yaw, u * 0.88);
      if (wind) { if (b.name === 'slam') spot(b.x + s * a.ahead, b.z + c * a.ahead, a.reach, wind, 0.95 * in_); if (b.name === 'swing') spot(b.x + s * 0.25, b.z + c * 0.25, a.reach, wind, 0.90 * in_); if (b.name === 'throw') { const n = a.lumps[b.half ? 1 : 0], q = atan2(b.aim.x - b.x, b.aim.z - b.z) + PI / 2; for (let i = 0; i < n; i++) { const o = n > 1 ? (i - 1) * a.apart : 0; spot(b.aim.x + sin(q) * o, b.aim.z + cos(q) * o, a.reach, wind * 0.45, 0.6 * in_); } } }
      if (b.name === 'wall' && (wind || b.state === 'strike' && !b.sent)) spot(b.aim.x, b.aim.z, 1.25, wind || 1, 0.95, 1, 0.36, b.aim.yaw);
      // the lane he is going to run; gold if something wet lies in it
      if (b.name === 'charge' && (wind || b.state === 'strike')) { const l = b.aim.len, k = b.state === 'strike' ? 1 : wind, x0 = b.state === 'strike' ? b.x : b.x + s * 0.6, z0 = b.state === 'strike' ? b.z : b.z + c * 0.6, left = b.state === 'strike' ? max(0.8, l - (b.went || 0)) : l, wet = trap(left); for (let i = 0; i < 6; i++) { const f = (i + 0.5) / 6 * left; if (k * 1.5 < i / 6) continue; const yaw = b.state === 'strike' ? b.yaw : b.aim.yaw; spot(x0 + sin(yaw) * f, z0 + cos(yaw) * f, 0.92, 1, (b.state === 'strike' ? 0.45 : 0.65) * min(1, (k * 1.5 - i / 6) * 5), 1, 0.62, yaw, wet ? GOLD : MARK); } }
      for (const q of b.lumps) if (q.on) spot(q.x, q.z, q.r, 0.45 + 0.55 * q.t / q.T, 1); if (b.state === 'stuck' && b.u > 0.78) spot(b.x, b.z, FOREMAN.stuck.burst, (b.u - 0.78) / 0.22, 0.95);
      for (let i = waves.length - 1; i >= 0; i--) { const w = waves[i]; w.t += dt; const u = w.t / w.life; if (u >= 1) { waves.splice(i, 1); continue; } motes.put(K.mark, w.x, y(w.x, w.z) + 0.09, w.z, w.r * (0.2 + 0.8 * sqrt(u)) / 0.88, '#8d8a78', (1 - u) * 1.2, 1, 1, 0, 0, 0); }
      if (dt > 0 && here && near) {
        const F = view.feet.landed; if (F && b.state !== 'court' && (foot -= dt) <= 0) { foot = 0.12; const l = view.feet.legs[F & 1 ? 0 : 1]; dust(l.x, l.z, 2, 0.30, 0.3, 0.5); hooks.onEvent?.({ type: 'step', boss: b, fast: b.state === 'strike' }); } foot -= dt;
        // fumes from the pipe, drips from the drum, dust behind him when he runs
        if ((smoke -= dt) < 0) { smoke = b.state === 'court' ? 0.55 : 0.16; view.mark('pipe', A); bits(K.dust, A.x, A.y, A.z, { n: 1, size: b.half ? 0.24 : 0.17, color: b.half ? '#2c2a28' : '#4a4844', life: 1.5, v: [0, 0.8, 0], spread: 0.15, grav: -0.4, drag: 0.6, grow: 2, floor: false, alpha: 0.7 }); }
        puff -= dt; if (puff < 0) { if (b.state === 'strike' && b.name === 'charge') { puff = 0.045; dust(b.x - s * 0.5, b.z - c * 0.5, 1, 0.55, 0.5, 0.9); } else if (b.state === 'wind' && b.name === 'throw' && b.u > 0.35) { puff = 0.10; view.mark('handR', A); splash(A.x, A.y, A.z, 1, 0.06, [0, -0.3, 0], 0.4); } else if (b.state === 'stuck') { puff = 0.30; splash(b.x + sin(b.t * 3) * 0.6, y(b.x, b.z) + 0.25, b.z + cos(b.t * 3) * 0.6, 2, 0.07, [0, 1.6, 0], 1.0); } else if (b.half && b.state === 'face') { puff = 0.35; view.mark('mouth', A); splash(A.x, A.y, A.z, 2, 0.06, [s * 0.8, 1.6, c * 0.8], 0.7); } }
        if (b.state === 'bare' && b.u > 0.66 && broke < 6) { broke++; chunks(b.x, y(b.x, b.z) + 2.0 - 0.3 * broke, b.z, 13, 0.19, [0, 0.8, 0], 1.9); dust(b.x, b.z, 4, 0.9, 0.5, 1.4); }
      } motes.simulate(dt); motes.end();
    },
    dispose() { scene.remove(view.object, motes.mesh); motes.mesh.geometry.dispose(); motes.mesh.material.dispose(); view.dispose(); brain.dispose(); },
  };
  function trap(len) { for (const q of b.spats) { if (!q.on || !q.wet || q.held) continue; const yaw = b.state === 'strike' ? b.yaw : b.aim.yaw, dx = q.x - b.x, dz = q.z - b.z, t = dx * sin(yaw) + dz * cos(yaw); if (t > 0 && t < len && abs(dx * cos(yaw) - dz * sin(yaw)) < q.r * 0.75) return true; } return false; }
  return boss;
}

// The Landlord, joined up: brain.js decides, view.js moves him, this file adds dust, wind and the marks on the ground that warn. The same handles as js/mobs/foreman/index.js.
//   const boss = createLandlord({ scene, world, home, floor, pivot: { x, y, z }, fires, light, seen: () => bool, things, hooks: { onAttackPlayer, onDamageEntity, onEvent } })
import * as THREE from 'three';
import { createLordBrain } from './brain.js';
import { createLordView } from './view.js';
import { LORD, LINES, levelOf } from './data.js';
import { createMotes, K } from '../motes.js';
import { setMobLight } from '../material.js';
import { T } from '../../twin/look.js';
export { LORD, LINES, levelOf };
const DUST = '#5d625f', PALE = '#8f988f', MARK = '#d9502c', GOLD = '#e0a92c', WIND = '#7f9098', RAGS = ['#3b4048', '#4a4640', '#2c3340'], RUST = ['#6b3c22', '#3a3d40', '#55301e'], A = new THREE.Vector3(), NONE = [], { sin, cos, min, max, hypot, abs, PI, atan2, sqrt, random, floor: fl } = Math;
export function createLandlord({ scene, world = null, groundAt = () => 0, home, floor, pivot, fires = null, light = null, hooks = {}, seed = 1 + random() * 900 | 0, things = null, seen = () => true, always = false } = {}) {
  const brain = createLordBrain({ world, home, floor, seed, out: { attack: i => hooks.onAttackPlayer?.(i), entity: (...a) => hooks.onDamageEntity?.(...a), event: e => { react(e); hooks.onEvent?.(e); } } }), b = brain.b, view = createLordView({ groundAt, pivot, fires }), motes = createMotes(scene); scene.add(view.object); if (light) setMobLight(light); if (things) brain.setThings(things);
  const y = groundAt, waves = [], streaks = Array.from({ length: 26 }, (_, i) => ({ k: (i * 0.618) % 1, q: ((i * 0.381) % 1) * 2 - 1, s: 0.7 + 0.6 * ((i * 0.7548) % 1) })); let foot = 0, puff = 0, broke = 0, last = 1 / 60;
  const bits = (...a) => motes.throw(...a), dust = (x, z, n, size = 0.5, up = 0.5, spread = 1.3) => bits(K.dust, x, y(x, z) + 0.15, z, { n, size, color: DUST, life: 0.9, v: [0, up, 0], spread, grav: -0.1, drag: 2, grow: 1.3, floor: false }), chunks = (x, h, z, n, size = 0.09, v = [0, 2.4, 0], spread = 2.2, color = PALE) => bits(K.fluff, x, h, z, { n, size, color, life: 1.2, v, spread, grav: 9, drag: 0.5 }), rags = (x, h, z, n, v = [0, 1.2, 0], spread = 1.6, size = 0.10) => bits(K.leaf, x, h, z, { n, size, color: RAGS, life: 1.6, v, spread, grav: 1.6, drag: 1.6 }), ring = (x, z, r, life = 0.6) => waves.push({ x, z, t: 0, life, r });
  function react(e) {
    const s = sin(b.yaw), c = cos(b.yaw);
    if (e.type === 'chip') { const d = e.dir || { x: s, z: c }, l = hypot(d.x, d.z) || 1, dx = d.x / l, dz = d.z / l, x = b.x - dx * 0.5, z = b.z - dz * 0.5; view.flash({ x: dx, z: dz }, e.cloth); if (e.cloth) { rags(x, 1.35 + b.y, z, 2, [-dx * 0.6, 0.8, -dz * 0.6], 0.9, 0.07); bits(K.dust, x, 1.3 + b.y, z, { n: 1, size: 0.26, color: DUST, life: 0.6, v: [-dx * 0.4, 0.3, -dz * 0.4], spread: 0.3, grav: 0, drag: 2, grow: 1.2, floor: false }); } else { chunks(x, 1.25 + b.y, z, 3 + min(6, e.amount / 7), 0.05, [-dx, 1.6, -dz], 1.8, RUST); rags(x, 1.5 + b.y, z, 2, [-dx * 0.8, 1.0, -dz * 0.8], 1.0); bits(K.halo, x, 1.3 + b.y, z, { n: 1, size: 0.28, color: '#ffb35a', life: 0.16, v: [0, 0, 0], spread: 0, grav: 0, drag: 0, floor: false }); } }
    if (e.type === 'stamp') { ring(e.x, e.z, 1.5, 0.5); dust(e.x, e.z, 5, 0.5, 0.5, 1.6); } if (e.type === 'pole') { ring(e.x, e.z, 0.85, 0.35); dust(e.x, e.z, 3, 0.4, 0.5, 1.2); chunks(e.x, 0.1, e.z, 4, 0.07); }
    if (e.type === 'blown') { rags(b.x, 1.5, b.z, 8, [b.gust.dir[0] * 4, 1.2, b.gust.dir[1] * 4], 1.6, 0.13); dust(b.x, b.z, 6, 0.7, 0.4, 1.5); }
    if (e.type === 'stuck') { chunks(e.x, 1.6, e.z, 12, 0.07, [0, 2, 0], 2.4, RUST); rags(e.x, 1.7, e.z, 9, [0, 1.5, 0], 2.0, 0.13); ring(e.x, e.z, 1.3, 0.5); } if (e.type === 'free') { ring(e.x, e.z, 1.4, 0.5); dust(e.x, e.z, 6, 0.6, 0.5, 1.6); }
    if (e.type === 'lose') { rags(b.x, 2.0, b.z, 16, [0, 2.0, 0], 2.6, 0.14); chunks(b.x, 1.5, b.z, 12, 0.07, [0, 2.4, 0], 2.8, RUST); ring(b.x, b.z, 2.4, 0.7); } if (e.type === 'arrive' || e.type === 'bare') broke = 0;
  }
  const on = () => (always || T.twMix.value.x > 0.5 || T.twMix.value.y > 0.5) && seen(), own = { x: 0, z: 0, r: 0 }, hard = [own], BALLS = [[1.0, 0.50], [1.75, 0.46], [2.5, 0.46]];
  const L2 = (o, d, p, r) => { const x = o.x - p.x, yy = o.y - p.y, z = o.z - p.z, B = x * d.x + yy * d.y + z * d.z, C = x * x + yy * yy + z * z - r * r, q = B * B - C; return q < 0 ? -1 : max(0, -B - sqrt(q)); };
  const boss = {
    object: view.object, view, brain, b, mob: b, motes, lines: LINES, triangles: view.triangles, levelOf, span: { r: 1.6, h: 3.9 }, as: { kind: 'lord', offer: 'Ask about a room', solo: true, room: 4.2, back: [2.4, 1.6], apart: [4.9, 4.4], inside: 2.2, wide: 2.0, lump: LORD.lump },
    get state() { return b.state; }, begin: brain.begin, giveUp: brain.giveUp, stay: brain.stay, reset() { brain.reset(); view.place(); }, near: h => b.state === 'court' && hypot(h.x - b.home.x, h.z - b.home.z) < LORD.near,
    hit: (amount, dir) => brain.hit(amount, dir),
    raycast(o, d, far = 30, r = 0) { let t = far, mob = null; if (b.up) for (const [h, R] of BALLS) { own.x = b.x; own.y = h + b.y; own.z = b.z; const k = L2(o, d, own, R + r); if (k >= 0 && k < t) { t = k; mob = b; } } return mob ? { mob, distance: t, point: { x: o.x + d.x * t, y: o.y + d.y * t, z: o.z + d.z * t } } : null; },
    overlap(x, z, r, { dir = null, arc = PI } = {}) { if (!b.up) return NONE; const dx = b.x - x, dz = b.z - z, d = hypot(dx, dz), R = LORD.radius; return d < r + R && (!dir || d < R || abs(atan2(dx * dir.z - dz * dir.x, dx * dir.x + dz * dir.z)) < arc) ? [b] : NONE; },
    bodies() { if (b.state === 'fled' || b.state === 'bare' && b.u > 0.6 || b.state === 'blown' || !seen()) return NONE; own.x = b.x; own.z = b.z; own.r = LORD.radius * 0.85; return hard; },
    // the wind takes whoever stands in it along a little
    push(p, r = 0.24) { if (b.gust.now > 0.25 && world?.move) world.move(p, b.gust.dir[0] * LORD.gust.drift * last, b.gust.dir[1] * LORD.gust.drift * last); for (const q of boss.bodies()) { const dx = p.x - q.x, dz = p.z - q.z, d = hypot(dx, dz) || 1e-3, k = q.r + r - d; if (k <= 0) continue; const ox = dx / d * k, oz = dz / d * k; if (world?.move) world.move(p, ox, oz); else { p.x += ox; p.z += oz; } } },
    update(dt, hero, camera) { last = dt; brain.update(dt, hero); boss.draw(dt, hero, camera); },
    draw(dt, hero) {
      const show = on(); view.object.visible = show; motes.begin(); if (!show) { motes.end(); return; } view.update(dt, b, hero); const s = sin(b.yaw), c = cos(b.yaw), here = b.state !== 'fled', G = b.gust;
      const h = b.door.hung, dx = pivot.x + sin(b.door.yaw) * b.door.s, dz = pivot.z + cos(b.door.yaw) * b.door.s; motes.put(K.shadow, dx, 0.03, dz, 0.8, '#000', 0.25 + 0.35 * h, 1, 0.45, 0, h > 0.3 ? b.door.yaw : 0.5); if (h < 0.5) motes.put(K.halo, pivot.x, pivot.y + 0.9, pivot.z, 1.1, '#c06a20', 0.12, 0.05);
      if (here) { motes.put(K.shadow, b.x, 0.03, b.z, 1.15 - 0.4 * b.y, '#000', 0.6 - 0.4 * b.y); const l = view.lamp; if (l > 0.08) { view.mark('lamp', A); motes.put(K.halo, A.x, A.y, A.z, 0.20 + 0.10 * l, '#b87a28', 0.10 * l, 0.10); } }
      // ---- warnings on the ground
      const a = b.attack, wind = b.state === 'wind' ? b.u : 0, in_ = min(1, wind * 4), spot = (x, z, r, u, k = 1, sx = 1, sz = 1, yaw = 0, col = MARK) => motes.put(K.mark, x, 0.07, z, r / 0.88, col, k, sx, sz, 0, yaw, u * 0.88);
      if (b.name === 'stamp' && (wind || b.state === 'strike')) for (const q of b.poles) if (q.on && !q.down) spot(q.x, q.z, q.r, wind ? wind * 0.75 : 0.75 + 0.25 * min(1, q.t / (q.at + a.fall)), wind ? 0.9 * in_ : 1);
      if (wind && b.name === 'sweep') spot(b.x, b.z, a.reach, wind, 0.9 * in_); if (b.name === 'sweep' && b.state === 'strike') { const f = b.yaw + (-a.arc + 2 * a.arc * min(1, max(0, (b.u - 0.12) / 0.76))) * b.side; for (let i = 0; i < 3; i++) motes.put(K.mark, b.x + sin(f) * (1.1 + 0.7 * i), 0.08, b.z + cos(f) * (1.1 + 0.7 * i), 0.42, MARK, 0.7, 1, 1, 0, f, 1); }
      if (b.name === 'door' && (wind || b.state === 'strike')) { const D = b.door, len = D.a + D.b, n = 9; for (let i = 0; i < n; i++) { const q = -D.a + (i + 0.5) / n * len, past = b.state === 'strike' && q < D.s; if (past || wind && wind * 1.8 < i / n) continue; spot(pivot.x + sin(D.yaw) * q, pivot.z + cos(D.yaw) * q, a.reach, 1, 0.62 * (wind ? min(1, (wind * 1.8 - i / n) * 5) : 1), 1, 0.62, D.yaw); } }
      const lane = (x, z, yaw, len, col, k, w = 0.85, n = 6) => { for (let i = 0; i < n; i++) { const f = (i + 0.5) / n * len; spot(x + sin(yaw) * f, z + cos(yaw) * f, w, 1, k, 1, 0.55, yaw, col); } };
      if (b.name === 'sail' && b.state === 'strike') lane(b.x, b.z, b.lane.yaw, max(0.8, b.lane.len - b.lane.went), MARK, 0.5);
      if (b.state === 'draught') { const u = G.u, k = min(1, u * 5); if (G.taken < 0) lane(b.x, b.z, b.lane.yaw, b.lane.len, MARK, (0.3 + 0.5 * u) * k); else { const q = G.bars, X = b.x - G.dir[0] * 2.6, Y = b.z - G.dir[1] * 2.6, x = q.x - X, z = q.z - Y, l = hypot(x, z), yaw = atan2(x, z), gold = G.taken > 0, n = max(3, fl(l / 0.95)); for (let i = 0; i < n; i++) { const f = ((i + (t % 0.6) / 0.6) / n) * l; motes.put(K.mark, X + sin(yaw) * f, 0.075, Y + cos(yaw) * f, gold ? 0.52 : 0.38, gold ? GOLD : WIND, (gold ? 1 : 0.75) * k * min(1, 4 * (1 - f / l)), 1.0, 0.45, 0, yaw, 1); } motes.put(K.mark, q.x, 0.08, q.z, 1.0, gold ? GOLD : WIND, (gold ? 1 : 0.6) * k * (0.8 + 0.2 * sin(t * 9)), 1, 1, 0, 0, gold ? 0.6 : 0); } }
      // ---- the wind: long pale streaks close to the floor, all one way, faster and faster
      const w = max(G.on ? 0.25 + 0.75 * G.u : 0, G.now); if (w > 0.02) { const span = 15, px = -G.dir[1], pz = G.dir[0], cx = 0, cz = pivot.z - 1.6; for (const q of streaks) { q.k = (q.k + dt * (0.22 + 0.75 * w) * q.s) % 1; const f = (q.k - 0.5) * span, g = q.q * (abs(G.dir[0]) > 0.5 ? 5.2 : 7.0), x = cx + G.dir[0] * f + px * g, z = cz + G.dir[1] * f + pz * g; if (abs(x) > 7.4 || abs(z - cz) > 5.4) continue; motes.put(K.dust, x, 0.16 + 0.5 * ((q.s * 7.3) % 1), z, 0.30 + 0.25 * w, WIND, 0.9 * w * sin(PI * q.k), 0, 0, 0, 0, q.s); motes.put(K.mark, x, 0.05, z, 0.9, WIND, 0.55 * w * sin(PI * q.k), 0.05, 1.0, 0, G.yaw, 1); } }
      for (let i = waves.length - 1; i >= 0; i--) { const q = waves[i]; q.t += dt; const u = q.t / q.life; if (u >= 1) { waves.splice(i, 1); continue; } motes.put(K.mark, q.x, 0.09, q.z, q.r * (0.2 + 0.8 * sqrt(u)) / 0.88, '#8d8a78', (1 - u) * 1.2, 1, 1, 0, 0, 0); }
      t += dt; if (dt > 0 && here) {
        const F = view.feet.landed; if (F && b.state !== 'court' && b.y < 0.05 && foot <= 0) { foot = 0.14; const l = view.feet.legs[F & 1 ? 0 : 1]; dust(l.x, l.z, 1, 0.28, 0.25, 0.4); hooks.onEvent?.({ type: 'step', boss: b }); } foot -= dt; if ((puff -= dt) < 0) { puff = 0.08; if (b.state === 'blown' || b.name === 'sail' && b.state === 'strike') dust(b.x, b.z, 1, 0.5, 0.4, 0.9); else if (G.on && G.u > 0.3 && random() < 0.6) rags(-G.dir[0] * 6 + (random() - 0.5) * 8 * abs(G.dir[1]), 0.5 + random(), pivot.z - 1.6 - G.dir[1] * 4.5 + (random() - 0.5) * 8 * abs(G.dir[0]), 1, [G.dir[0] * (4 + 5 * G.u), 0.8, G.dir[1] * (4 + 5 * G.u)], 0.6, 0.09); }
        if (b.state === 'bare' && b.u > 0.56 && broke < 4) { broke++; dust(b.x, b.z, 4, 0.8, 0.4, 1.4); rags(b.x, 1.6 - 0.3 * broke, b.z, 5, [0, 0.8, 0], 1.5, 0.13); chunks(b.x, 1.2, b.z, 5, 0.06, [0, 1, 0], 1.6, RUST); }
      } motes.simulate(dt); motes.end();
    },
    dispose() { scene.remove(view.object, motes.mesh); motes.mesh.geometry.dispose(); motes.mesh.material.dispose(); view.dispose(); brain.dispose?.(); },
  };
  let t = 0; return boss;
}

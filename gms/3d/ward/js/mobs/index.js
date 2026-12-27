// Creatures of the magical world: brain.js decides, view.js draws, this file joins them up and adds the small stuff that flies about.
//
//   const mobs = createMobs({ world, sim, scene, fx, hooks: { onAttackPlayer(info), onDamageEntity(id, amount, dir, info), onDefeat(mob) } });
//   await mobs.ready; await mobs.warm(renderer, camera, { mouse: 4, rat: 4 });       behind the loading screen
//   mobs.spawn('mouse', { twin: 'armchair1', level: 3, seed: 7 });                    x, z only when it should not start at its twin
//   mobs.update(dt, player, camera);                                                  after the player, before drawing
//   mobs.hit(mob, amount, dir, { from, stagger, push });   mobs.raycast(o, d, far)   mobs.overlap(x, z, r, { dir, arc })   mobs.trace(a, b, r)
import { land } from '../engine/land.js';
import * as THREE from 'three';
import { createBrain } from './brain.js';
import { createView } from './view.js';
import { KINDS, LOOKS, stats } from './data.js';
import { K } from './motes.js';
import { LIGHT, setMobLight } from './material.js';
import { T } from '../twin/look.js';
import { ROOM } from '../layout.js';
import * as mouse from './moves_mouse.js'; import * as rat from './moves_rat.js'; import * as thorn from './moves_thorn.js'; import * as king from './moves_king.js';
export { KINDS, LOOKS, stats, setMobLight };
const IDLES = Object.fromEntries(Object.entries({ mouse, rat, thorn, king }).map(([k, m]) => [k, Object.fromEntries(Object.entries(m.idles).map(([n, i]) => [n, i.dur]))]));
const LEAF = ['#4f8a3c', '#7da24a', '#376a34', '#a9b352'], STUFF = ['#4a4038', '#665848', '#2f2925'], DUST = '#8d8474', GOO = '#5cb81a', COAL = '#ff6a14', A = new THREE.Vector3(), B = new THREE.Vector3();
const LOOK = { x: 0, z: -1 }, leaves = m => m.vis.look.pal.slice(0, 2);

export function createMobs({ world, sim = null, scene, fx = null, hooks = {}, seed = 1, kinds = Object.keys(KINDS), light = null, followWorld = !!sim }) {
  let view = null; const waiting = [], casts = new Map(), P = { x: 0, z: 0, y: 1.5, r: 0.24, speed: 0, vx: 0, vz: 0, hidden: false, safe: false }; let known = false, drip = 0;
  const brain = createBrain({ world, sim, seed, idles: IDLES, out: { attack: i => hooks.onAttackPlayer?.(i), entity: (id, a, d, i) => { if (hooks.onDamageEntity) hooks.onDamageEntity(id, a, d, i); else sim?.hit(id, a, d, i.mob.name); }, defeat: m => hooks.onDefeat?.(m), event: e => { react(e); hooks.onEvent?.(e); } } });
  setMobLight(light || (Math.abs(brain.bounds.halfW * 2 - ROOM.w) < 0.05 ? 'ward' : 'home')); LIGHT.mbWorld.value = followWorld ? 1 : 0;
  const jolt = a => { try { fx?.jolt?.(a); } catch { /* effects are optional */ } }, bits = (k, x, y, z, o) => view?.motes.throw(k, x, y + land.at(x, z), z, o), loose = (...a) => view?.motes.throw(...a);      // bits: height above the ground, loose: anywhere
  const dress = m => { if (!view || m.vis) return; if (!view.has(m.kind)) { view.need(m.kind).then(() => { if (brain.mobs.includes(m)) dress(m); }); return; } m.vis = view.make(m.kind, { seed: m.seed, level: m.level, variant: m.variant ?? null }); m.vis.fade = m.up ? 1 : 1; };
  const undress = m => { m.vis?.remove(); m.vis = null; };

  // what a burst is made of
  function burst(m, big = 1) {
    const s = m.size, h = m.def.height * s * 0.5, k = m.def.scraps, b = (m.def.boss ? 1.7 : 1) * big;
    if (k === 'fluff' || k === 'coal') { bits(K.fluff, m.x, h, m.z, { n: 22 * b, size: 0.15 * s, color: STUFF, life: 1.5, v: [0, 2.2, 0], spread: 2.6, grav: 3.2, drag: 2.4 }); bits(K.dust, m.x, h, m.z, { n: 7 * b, size: 0.7 * s, color: DUST, life: 0.9, v: [0, 0.5, 0], spread: 1.1, grav: -0.2, drag: 2, grow: 1.2, floor: false }); }
    if (k === 'coal') bits(K.coal, m.x, h, m.z, { n: 9, size: 0.09 * s, color: COAL, life: 1.6, v: [0, 3, 0], spread: 2.6, grav: 8, drag: 0.8 });
    if (k === 'goo') { bits(K.goo, m.x, h, m.z, { n: 14 * b, size: 0.09 * s, color: GOO, life: 0.8, v: [0, 2.2, 0], spread: 2.4, grav: 8, drag: 0.8 }); bits(K.dust, m.x, h, m.z, { n: 8 * b, size: 0.55 * s, color: '#66704e', life: 0.9, v: [0, 0.5, 0], spread: 1.1, grav: -0.2, drag: 2, grow: 1.2, floor: false }); bits(K.fluff, m.x, h, m.z, { n: 8 * b, size: 0.10 * s, color: ['#4a4334', '#5f5546'], life: 1.1, v: [0, 1.8, 0], spread: 2, grav: 3.4, drag: 2.4 }); }
    if (k === 'leaf') bits(K.leaf, m.x, h * 1.2, m.z, { n: 44 * b, size: 0.12 * s, color: leaves(m), life: 2.4, v: [0, 1.6, 0], spread: 2.4, grav: 2.0, drag: 2.0 });
  }
  function react({ type, mob: m, amount, dir, shot, on }) {
    if (type === 'spawn') { if (view) dress(m); else waiting.push(m); return; } if (type === 'remove') { undress(m); return; } const s = m.size, h = m.def.height * s * 0.6; if (!m.vis) return;
    if (type === 'hit' || type === 'defeat' || type === 'phase') {
      if (dir) m.vis.flashNow(dir, 1); const q = Math.min(1, (amount || m.max * 0.2) / m.max * 4), n = 4 + q * 12, d = dir || { x: 0, z: 0 }, v = [d.x * 1.8, 1.4, d.z * 1.8];
      if (m.kind === 'thorn') bits(K.leaf, m.x - d.x * 0.2, h, m.z - d.z * 0.2, { n: n * 1.6, size: 0.11 * s, color: leaves(m), life: 2.0, v, spread: 1.6, grav: 2.2, drag: 2 }); else if (m.stage === 1) { bits(K.coal, m.x, h, m.z, { n: 3 + q * 5, size: 0.05, color: COAL, life: 0.9, v, spread: 1.8, grav: 7, drag: 0.6 }); bits(K.fluff, m.x, h * 1.4, m.z, { n: n / 2, size: 0.08 * s, color: STUFF, life: 1, v, spread: 1.2, grav: 3, drag: 2.2 }); } else bits(K.fluff, m.x - d.x * 0.2, h, m.z - d.z * 0.2, { n, size: 0.09 * s, color: m.kind === 'rat' ? ['#5a4f40', '#6d5a50'] : STUFF, life: 1.0, v, spread: 1.3, grav: 3, drag: 2.2 });
      if (type === 'defeat') { m.popped = false; if (m.kind === 'thorn') burst(m); } if (m.def.boss) jolt(0.25);
    } else if (type === 'splat') { if (shot.kind === 'goo') bits(K.goo, shot.x, 0.05 + shot.y, shot.z, { n: 7, size: 0.06, color: GOO, life: 0.5, v: [0, 1.4, 0], spread: 1.5, grav: 8, drag: 0.6 }); else if (shot.kind === 'coal') { bits(K.coal, shot.x, 0.1, shot.z, { n: 6, size: 0.05, color: COAL, life: 0.8, v: [0, 2, 0], spread: 1.7, grav: 7, drag: 0.6 }); bits(K.dust, shot.x, 0.15, shot.z, { n: 3, size: 0.4, color: '#6b625c', life: 0.8, v: [0, 0.6, 0], spread: 0.4, grav: -0.4, drag: 1.5, grow: 1.4, floor: false }); jolt(0.12); } else if (on !== 'player') bits(K.dust, shot.x, shot.y, shot.z, { n: 1, size: 0.2, color: DUST, life: 0.4, spread: 0.2, grav: 0, grow: 1, floor: false }); }
    else if (type === 'arrive') { m.popped = false; m.vis.fade = 1; bits(m.kind === 'thorn' ? K.leaf : K.dust, m.x, 0.2, m.z, m.kind === 'thorn' ? { n: 26, size: 0.11 * s, color: leaves(m), life: 1.6, v: [0, 1.8, 0], spread: 1.6, grav: 2, drag: 2 } : { n: 7, size: 0.5 * s, color: DUST, life: 0.9, v: [0, 0.8, 0], spread: 0.8, grav: -0.2, drag: 1.6, grow: 1, floor: false }); }
    else if (type === 'bump') { bits(K.dust, m.x + m.lx * m.radius, 0.3, m.z + m.lz * m.radius, { n: 6, size: 0.4 * s, color: DUST, life: 0.7, v: [0, 0.6, 0], spread: 1.2, grav: 0, drag: 2, grow: 1, floor: false }); jolt(m.def.boss ? 0.5 : 0.15); }
    else if (type === 'recover' && m.attack && (m.attack.hop || m.attack.sweep)) { bits(K.dust, m.x, 0.08, m.z, { n: 6, size: 0.35 * s, color: DUST, life: 0.6, v: [0, 0.3, 0], spread: 1.4, grav: 0, drag: 2.5, grow: 1.2, floor: false }); if (m.def.boss) jolt(0.45); }
  }
  function small(dt) {                                   // drips, smoke, dust under running feet
    drip -= dt; const now = drip < 0; if (now) drip = 0.09;
    for (const m of brain.mobs) {
      const V = m.vis; if (!V || m.state === 'gone' || V.fade > 0.5) continue; const s = m.size, F = V.actor.feet;
      if (F?.landed && m.speed > 1.9 && m.kind !== 'king' || V.actor.grill?.landed && m.speed > 1.2) bits(K.dust, m.x - Math.sin(m.yaw) * 0.25, 0.06, m.z - Math.cos(m.yaw) * 0.25, { n: 1, size: 0.22 * s, color: DUST, life: 0.45, v: [0, 0.35, 0], spread: 0.3, grav: 0, drag: 2, grow: 1.3, floor: false, alpha: 0.6 });
      if (m.dire && now && m.up && Math.random() < 0.55) { const a = Math.random() * 6.283, r = m.radius * (0.4 + 0.5 * Math.random()); bits(K.dust, m.x + Math.sin(a) * r, m.def.height * s * (0.35 + 0.5 * Math.random()), m.z + Math.cos(a) * r, { n: 1, size: 0.34 * s, color: '#140609', life: 1.5, v: [0, 0.55, 0], spread: 0.12, grav: -0.35, drag: 0.8, grow: 1.5, floor: false, alpha: 0.75 }); }
      if (m.kind === 'rat' && now && m.up) { const r = Math.random(), w = m.phase === 'wind'; if (r < (w ? 0.55 : 0.12)) { V.mark(Math.random() < 0.5 ? 'fangL' : 'fangR', A); loose(K.goo, A.x, A.y, A.z, { size: 0.032 * s, color: GOO, life: 0.55, v: [0, -0.1, 0], spread: 0.05, grav: 7, drag: 0 }); } else if (r > 0.91) { V.mark('sting', A); loose(K.goo, A.x, A.y, A.z, { size: 0.036 * s, color: GOO, life: 0.6, v: [0, 0, 0], spread: 0.05, grav: 7, drag: 0 }); } }
      if (m.kind === 'king' && now && m.stage === 1) { V.mark('smoke', A); loose(K.dust, A.x, A.y, A.z, { size: 0.20 * s, color: '#77706c', life: 1.3, v: [0, 0.8, 0], spread: 0.12, grav: -0.5, drag: 0.6, grow: 2, floor: false, alpha: 0.7 }); if (V.actor.c.glid > 0.35) { V.mark('maw', A); loose(K.flame, A.x + (Math.random() - 0.5) * 0.6 * s, A.y - 0.05, A.z, { n: 2, size: 0.32 * s, color: COAL, life: 0.42, v: [0, 1.3, 0], spread: 0.2, grav: -1, drag: 0.5, floor: false }); loose(K.coal, A.x, A.y, A.z, { n: 1, size: 0.035, color: COAL, life: 0.9, v: [0, 2, 0], spread: 0.9, grav: 4, drag: 0.5 }); } }
    }
  }
  function draw(motes) {
    const G = land.flat ? 0.017 : 0.04;
    for (const q of brain.pools) { const k = Math.min(1, q.t * 5, (q.life - q.t) * 1.5); motes.put(K.puddle, q.x, land.at(q.x, q.z) + G, q.z, q.r * (0.7 + 0.3 * Math.min(1, q.t * 4)), GOO, 0.85 * Math.max(0, k), 1, 0.85, 0, q.seed * 6, q.seed); }
    for (const b of brain.shots) { const y = b.y + land.at(b.x, b.z); if (b.land) motes.put(K.mark, b.land.x, land.at(b.land.x, b.land.z) + G, b.land.z, 0.42, '#ff7a20', 0.8 * Math.min(1, b.t * 5), 1, 1, 0, 0, Math.min(0.9, b.t / b.land.time)); if (b.kind === 'thorn') motes.put(K.thorn, b.x, y, b.z, 0.17, '#c2a96c', 1, b.vx, b.vy, b.vz, 1.7, b.seed); else if (b.kind === 'goo') motes.put(K.goo, b.x, y, b.z, b.r * 1.25, GOO, 1, b.vx, b.vy, b.vz, 1.5, b.seed); else motes.put(K.coal, b.x, y, b.z, b.r * 1.15, COAL, 1, 1, 1, 0, b.t * 6, b.seed); }
  }

  const mobs = {
    list: brain.mobs, brain, get view() { return view; }, get stats() { return { mobs: brain.mobs.filter(m => m.up).length, bits: view?.motes.count || 0, brain: mobs.brainMs, view: mobs.viewMs }; }, brainMs: 0, viewMs: 0,
    ready: createView({ scene, kinds }).then(v => { view = v; v.extra = draw; waiting.splice(0).forEach(dress); return mobs; }),
    async warm(renderer, camera, many) { await mobs.ready; await view.warm(renderer, camera, many); return mobs; },
    async warmSteps(...a) { await mobs.ready; await view.warmSteps(...a); },
    spawn(kind, o = {}) { const m = brain.spawn(kind, o); if (o.variant != null) { m.variant = o.variant; if (m.vis) { undress(m); dress(m); } } return m; },
    remove: m => brain.remove(m), clear() { brain.clear(); view?.motes.clear(); },
    hit(m, amount, dir, info) { return brain.hit(m, amount, dir, info); },
    raycast(o, d, far, fat) { const up = land.at(o.x, o.z), r = brain.raycast(up ? { x: o.x, y: o.y - up, z: o.z } : o, d, far, fat); if (r && up) r.point.y += up; return r; }, overlap: brain.overlap, bodies: brain.bodies,
    // for js/spells: hooks.trace. Null if nothing is in the way
    trace(from, to, radius = 0.1) { A.copy(to).sub(from); const l = A.length(); if (l < 1e-5) return null; A.divideScalar(l); const r = mobs.raycast(from, A, l, radius); return r && { point: new THREE.Vector3(r.point.x, r.point.y, r.point.z), normal: A.clone().negate(), info: { mob: r.mob } }; },
    // for js/spells: call from hooks.onHit(point, normal, info). Each cast counts once per creature, lingering ticks count again. Returns those touched
    spell(point, normal, info) {
      if (!info || ['light', 'shield', 'heal', 'mend', 'move'].includes(info.effect) || info.phase === 'end') return []; const got = [], key = info.cast, R = Math.max(0.15, info.radius || 0.3); if (casts.size > 40) casts.clear(); if (!casts.has(key)) casts.set(key, new Set());
      for (const { mob } of brain.overlap(point.x, point.z, R)) { const seen = casts.get(key); if (info.phase !== 'tick' && seen.has(mob)) continue; seen.add(mob); let d = { x: mob.x - point.x, z: mob.z - point.z }; if (Math.hypot(d.x, d.z) < 0.15 && info.dir) d = { x: info.dir.x, z: info.dir.z }; const cold = info.effect === 'freeze' || info.effect === 'chill'; if (info.effect === 'pull') d = { x: -d.x, z: -d.z }; const r = brain.hit(mob, info.amount * (info.feels?.(mob) ?? 1), d, { from: info.origin, push: info.effect === 'knockback' ? 1.6 : info.effect === 'pull' ? 1.2 : 0.4, stagger: info.effect === 'freeze', hold: info.effect === 'freeze' ? info.seconds || 2 : 0 }); if (r) { if (cold) mob.chill = info.effect === 'freeze' ? (info.seconds || 2) : 1; got.push(r); } } return got;
    },
    setLight: setMobLight,
    // player: the engine's player ({ pos, ... }) or { x, z, r, y, hidden, safe }. camera is needed for the shine round the eyes
    update(dt, player, camera) {
      if (!view) return; const mix = T.twMix.value, here = !followWorld || mix.x > 0.5 || mix.y > 0.5, awake = !followWorld || !sim || sim.world === 'magic'; let p = null;
      if (player) { const q = player.pos || player; if (known && dt > 0) { const vx = (q.x - P.x) / dt, vz = (q.z - P.z) / dt, k = Math.min(1, dt * 10), far = Math.hypot(vx, vz) > 12; P.vx += ((far ? 0 : vx) - P.vx) * k; P.vz += ((far ? 0 : vz) - P.vz) * k; } P.x = q.x; P.z = q.z; P.speed = Math.hypot(P.vx, P.vz); P.y = player.y ?? 1.55; P.r = player.r ?? 0.24; P.h = player.h ?? 1.75; P.hidden = !!player.hidden; P.safe = !!player.safe; P.quiet = player.quiet ?? 1; P.face = player.face || null; known = true; p = P; if (camera) { const e = camera.matrixWorld.elements, l = Math.hypot(e[8], e[10]) || 1; if (Math.hypot(e[12] - P.x, e[14] - P.z) < 0.6) { LOOK.x = -e[8] / l; LOOK.z = -e[10] / l; P.look = LOOK; } else P.look = null; } }
      const t0 = performance.now(); if (awake) brain.update(dt, p); const t1 = performance.now(), slow = awake ? dt : 0;
      for (const m of brain.mobs) {
        const V = m.vis; if (!V) continue; V.group.visible = here && m.state !== 'gone'; if (m.state === 'gone') { V.fade = 1; continue; }
        if (m.state === 'arrive') V.fade = Math.max(0, V.fade - slow * 2.2); else if (m.state === 'defeat') { if (!m.def.shed) { if (m.u > 0.93 && !m.popped) { m.popped = true; burst(m); if (m.def.boss) jolt(0.7); } V.fade = m.popped ? 1 : 0; } else V.fade = Math.max(0, (m.u - 0.90) * 10); V.dim = m.def.shed ? 1 : 1 - Math.max(0, m.u - 0.8) * 4; } else { V.fade = Math.max(0, V.fade - slow * 3); V.dim = 1; }
        m.chill = Math.max(0, (m.chill || 0) - slow); V.mat.uniforms.mbChill.value = Math.min(0.85, Math.max(m.chill * 2, m.slow > 0 ? 0.5 : 0)); if (here) V.update(m.chill > 0.3 && m.state === 'stagger' ? slow * 0.05 : slow, m);
      }
      if (here) { small(slow); if (camera) view.update(slow, camera); } else view.motes.mesh.visible = false; const t2 = performance.now(); mobs.brainMs += (t1 - t0 - mobs.brainMs) * 0.05; mobs.viewMs += (t2 - t1 - mobs.viewMs) * 0.05;
    },
    dispose() { brain.dispose(); view?.dispose(); },
  };
  return mobs;
}

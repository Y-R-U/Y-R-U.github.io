import { land } from '../engine/land.js';
import * as THREE from 'three';
import { SPELLS, SPELL } from './defs.js';
import { ART } from './art.js';
import { dress } from './look.js';
const LOOKS = { toon: ART }, BARE = {};
export { SPELLS, SPELL } from './defs.js';
const UP = new THREE.Vector3(0, 1, 0), NONE = {}, PHASES = ['cast', 'travel', 'impact', 'linger'];
const OVER = { amount: 0 };
const lerp = (v, p) => Array.isArray(v) ? v[0] + (v[1] - v[0]) * p : v ?? 0;

class Cast {
  constructor() {
    this.on = false; this.v = {}; this.h = []; this.info = {};
    for (const k of ['o', 'd', 'r', 't', 'pos', 'prev', 'n', 'feet', 'start', 'to', 'look']) this[k] = new THREE.Vector3();
  }
  // keep: things the art holds on to and must hand back; give: hand one back early
  keep(x) { this.h.push(x); return x; }
  give(x) { const i = this.h.indexOf(x); if (i >= 0) { this.h.splice(i, 1); x.release ? x.release(x.trail ? 0 : 0.1) : x.free(); } }
  drop() { for (const x of this.h) if (x.on) x.release && !x.trail ? x.release(0.2) : x.release ? x.release() : x.free(); this.h.length = 0; }
}

// style: 'toon' (the magical world, see look.js; the name is older than the look) or 'real'. Both run the same definitions, timing, reach and hits; only the drawing differs.
export function createSpells(fx, { style = 'toon' } = {}) {
  const pool = Array.from({ length: 14 }, () => new Cast()); let serial = 0, kit = null; const dressed = () => { if (fx.ready('toon')) kit ||= dress(fx); return kit; }; dressed();

  // Only place where a spell touches the game.
  function hit(c, phase, point, normal, extra, share = 1) {
    const i = c.info; i.spell = c.def.id; i.skill = c.def.skill; i.effect = c.def.effect; i.phase = phase; i.power = c.p; i.amount = c.v.amount * share; i.radius = c.v.radius; i.dir = c.d; i.origin = c.o; i.seconds = c.T.linger; i.toward = c.def.effect === 'pull' ? c.o : null; i.surface = null; i.cast = c.id;
    if (extra) Object.assign(i, extra);
    c.hooks.onHit?.(point, normal, i);
  }
  function enter(c, k) {
    while (k < 4 && !(c.T[PHASES[k]] > 0)) k++;
    c.k = k; c.age = 0; c.tick = 0; c.u = 0;
    if (k >= 4) { finish(c); return; }
    const name = PHASES[k]; c.phase = name;
    if (name === 'travel') { c.start.copy(c.o); c.pos.copy(c.o); c.far = 0; }
    if (name === 'impact') {
      if (c.def.shape === 'self') { c.pos.copy(c.feet); c.n.copy(UP); } else if (c.def.shape !== 'bolt' && c.def.shape !== 'wave') { c.pos.copy(c.t); c.n.copy(UP); }
    }
    if (name === 'cast' && c.def.ahead) { c.self = c.feet; c.feet.addScaledVector(c.d, c.def.ahead); }
    if (name === 'travel' && c.def.effect === 'move') { c.t.y = c.start.y; c.live = null; }
    if (name === 'impact') { c.struck = false; if (c.def.ground) { c.pos.copy(c.t).setY(land.at(c.t.x, c.t.z)); if (c.def.effect === 'move') c.feet.copy(c.pos); } if (c.def.shape === 'arc') c.pos.copy(c.o).addScaledVector(c.d, c.v.radius * 0.85); }
    c.art[name]?.start?.(c.kit, c);
    if (name === 'impact' && !c.def.impact.hitAfter && c.def.shape !== 'wave') { c.struck = true; hit(c, 'impact', c.pos, c.n, c.found); }
  }
  function finish(c) { c.art.end?.(c.kit, c); if (c.def.linger) hit(c, 'end', c.pos, UP, OVER); c.hooks.onEnd?.(c.def.id); c.drop(); c.guide = null; c.on = false; }

  const toward = new THREE.Vector3();
  function travel(c, dt) {
    // Update from the actual hand position after wind-up. Never turn a missed bolt around.
    if (c.guide) {
      if (!c.guide(c.t)) c.guide = null;
      else {
        toward.subVectors(c.t, c.pos).normalize();
        if (toward.dot(c.d) <= 0) c.guide = null;
        else {
          c.d.lerp(toward, c.far ? 1 - Math.exp(-24 * dt) : 1).normalize();
          c.r.crossVectors(c.d, UP).normalize();
        }
      }
    }
    const step = c.def.travel.speed * dt, range = c.range; c.prev.copy(c.pos); c.far += step;
    if (c.def.shape === 'point') { const u = Math.min(1, c.far / Math.max(0.01, range)); c.pos.lerpVectors(c.start, c.t, u); c.u = u; return u >= 1; }
    c.pos.addScaledVector(c.d, step); c.u = Math.min(1, c.far / range); c.found = null;
    if (c.def.shape === 'wave') { c.tick += dt; if (c.tick > 0.09) { c.tick = 0; hit(c, 'sweep', c.pos, UP); } return c.u >= 1; }
    const found = c.hooks.trace?.(c.prev, c.pos, c.def.travel.radius);
    if (found) { c.pos.copy(found.point); c.n.copy(found.normal || UP); c.found = found.info || null; return true; }
    const low = land.flat ? fx.floor : land.at(c.pos.x, c.pos.z); if (c.pos.y <= low + 0.02) { c.pos.y = low; c.n.copy(UP); return true; }
    if (!c.hooks.trace && c.aimed && c.far >= c.dist) { c.pos.copy(c.t); c.n.copy(c.d).negate(); return true; }
    if (c.u >= 1) { c.n.copy(c.d).negate(); return true; }
    return false;
  }

  const api = {
    defs: SPELLS, style: style === 'real' ? 'real' : 'toon',
    ready: s => !!LOOKS[s] && fx.ready(s),
    // fetches and builds a style; casts made before it is ready still hit, but show nothing
    async load(s = api.style) { await Promise.all([s === 'real' ? fx.load(s) : (fx.load(s), dressed()), s === 'real' && !LOOKS.real ? import('./real.js').then(m => { LOOKS.real = m.ART; }) : null]); },
    // load, then photograph the room and compile: { renderer, scene, camera, at, room: { min, max }, extras }
    async prepare(s = api.style, o = {}) { await api.load(s); await fx.prepare(s, o); },
    async setStyle(s) { await api.load(s); api.style = s; },
    // origin: the hand, and self: where the caster stands (defaults to below the hand); both are read again every frame, so pass live vectors. target: a point, also live. dir is worked out from them when missing.
    // look: where the caster faces, only needed when that is not where the spell goes (blink).
    // view 'first' keeps what happens in the hand small and moves what surrounds the caster to where their own eyes can see it.
    // hooks: onHit(point, normal, info) with info.phase impact | sweep | tick | end. A wave sweeps the same target many times: use info.cast to count it once.
    // `info` is reused, so copy what you keep. Optional: trace(from, to, radius) -> { point, normal, info } | null and onEnd(id)
    cast(id, { style = api.style, origin, self, look, dir, target, guide = null, power = 0.5, hooks = NONE, floor, view = 'third' } = {}) {
      const def = SPELL[id]; if (!def) throw new Error('no spell called ' + id);
      const c = pool.find(q => !q.on); if (!c) return null;
      c.on = true; c.id = ++serial; c.def = def; c.style = style === 'real' ? 'real' : 'toon'; if (!api.ready(c.style)) { console.warn(`spells: '${c.style}' is not loaded yet, casting without pictures`); api.load(c.style); c.art = BARE; c.kit = null; } else { c.art = LOOKS[c.style][id] || BARE; c.kit = c.style === 'real' ? fx.real : kit; } c.p = Math.min(1, Math.max(0, power)); c.hooks = hooks; c.live = origin; c.self = self || origin; c.eyes = view === 'first'; c.near = c.eyes ? 0.42 : 1; c.liveT = target || null; c.guide = guide; c.found = null; c.stop = false; c.u = 0; c.h.length = 0;
      c.o.copy(origin); c.feet.set(c.self.x, floor ?? (land.flat ? fx.floor : land.at(c.self.x, c.self.z)), c.self.z);
      for (const k in c.v) c.v[k] = 0; for (const k in def.power) c.v[k] = lerp(def.power[k], c.p);
      c.T = c.T || {}; for (const k of PHASES) c.T[k] = k === 'travel' ? (def.travel ? 1 : 0) : lerp(def[k]?.time, c.p);
      c.range = def.travel ? lerp(def.travel.range, c.p) : 0;
      if (dir) c.d.copy(dir); else if (target) c.d.copy(target).sub(origin); else c.d.set(0, 0, -1);
      if (def.shape === 'wave' || def.shape === 'arc' || def.shape === 'self') c.d.y = 0;
      if (c.d.lengthSq() < 1e-6) c.d.set(0, 0, -1); c.d.normalize(); c.r.crossVectors(c.d, UP).normalize(); if (c.r.lengthSq() < 0.5) c.r.set(1, 0, 0);
      if (target) c.t.copy(target); else c.t.copy(c.o).addScaledVector(c.d, def.shape === 'bolt' ? c.range : 1.6);
      c.aimed = !!target; c.dist = c.o.distanceTo(c.t); if (def.shape === 'point' && def.travel) { if (c.dist > c.range) c.t.copy(c.o).addScaledVector(c.d, c.range); c.range = c.o.distanceTo(c.t); }
      c.look.copy(look || c.d).setY(0).normalize();
      if (def.shape === 'wave') { c.o.y = c.feet.y; c.live = null; }
      enter(c, 0); return c.on ? c : null;
    },
    cancel(c) { if (c?.on) { c.drop(); c.guide = null; c.on = false; } },
    // the shield calls: a blow from direction (x,y,z) lands on it
    strike(c, x, y, z) { if (c?.on) c.art.strike?.(c.kit, c, x, y, z); },
    // ends a lingering spell early, with its proper ending
    release(c) { if (c?.on && c.phase === 'linger') c.age = Math.max(c.age, c.T.linger - 0.35); },
    active: 0,
    update(dt) {
      let n = 0;
      for (const c of pool) {
        if (!c.on) continue; n++; if (!land.flat) fx.setFloor(land.at(c.pos.x, c.pos.z)); c.dt = dt; c.age += dt;
        if (c.live) { c.o.copy(c.live); c.feet.x = c.self.x; c.feet.z = c.self.z; } if (c.liveT && c.phase !== 'travel' && c.def.shape === 'point' && !c.def.travel) c.t.copy(c.liveT);
        const name = c.phase, last = c.T[name];
        if (name === 'travel') { const done = travel(c, dt); c.art.travel?.update?.(c.kit, c, dt); if (done) { c.art.travel?.end?.(c.kit, c); enter(c, 2); } continue; }
        c.u = Math.min(1, c.age / last); if (name === 'impact') { if (c.liveT && c.def.effect === 'pull') c.pos.copy(c.liveT); const h = c.def.impact.hitAfter; if (h && !c.struck && c.age > h) { c.struck = true; if (c.def.shape === 'arc') c.n.copy(c.d).negate(); c.art.struck?.(c.kit, c); hit(c, 'impact', c.pos, c.n); } }
        c.art[name]?.update?.(c.kit, c, dt);
        const tick = c.def[name]?.tick; if (tick) { c.tick += dt; if (c.tick >= tick) { c.tick -= tick; hit(c, 'tick', c.pos, UP, null, 0.15); } }
        if (c.age >= last) { c.art[name]?.end?.(c.kit, c); enter(c, c.k + 1); }
      }
      api.active = n;
    },
    hit,
    clear() { for (const c of pool) { c.drop(); c.guide = null; c.on = false; } },
  };
  for (const c of pool) c.hit = (phase, point, normal, extra) => hit(c, phase, point, normal, extra);
  return api;
}

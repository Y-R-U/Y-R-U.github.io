// The one world behind both views. No three.js: Node can test it, and neither view can change it except through hit/repair.
import { KINDS, DEFAULT, PLACES, LIMITS } from './kinds.js';

export const VERSION = 1;
const LOG_MAX = 400, SEEN_MAX = 60, AX = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const DYN = ['x', 'z', 'rot', 'step', 'health', 'fall', 'off', 'lean', 'spill', 'drop', 'hitAt', 'due', 'state', 'back'];
const round = v => Math.round(v * 1e4) / 1e4;

export const placeRect = (r, e) => {
  const s = Math.sin(e.rot), c = Math.cos(e.rot), rot = e.rot + (r.rot || 0);
  return { x: e.x + r.x * c + r.z * s, z: e.z - r.x * s + r.z * c, hw: r.w / 2, hd: r.d / 2, s: Math.sin(rot), c: Math.cos(rot) };
};
// how deep two rectangles overlap (<= 0: apart)
export function overlap(a, b) {
  const dx = b.x - a.x, dz = b.z - a.z; let best = Infinity;
  for (const [ux, uz] of [[a.c, -a.s], [a.s, a.c], [b.c, -b.s], [b.s, b.c]]) {
    const r = q => q.hw * Math.abs(ux * q.c - uz * q.s) + q.hd * Math.abs(ux * q.s + uz * q.c);
    best = Math.min(best, r(a) + r(b) - Math.abs(dx * ux + dz * uz));
  }
  return best;
}
const circle = c => ({ x: c.x, z: c.z, hw: c.r, hd: c.r, s: 0, c: 1 });

// Footprint in local space. full = everything it covers, otherwise only what blocks the way.
export function footprint(e, full = false) {
  const k = KINDS[e.kind] || DEFAULT, base = e.base;
  if (k.mode === 'cloth') return e.step === 3 ? [] : base;
  if (k.mode === 'drop') return e.drop ? [{ x: e.drop[0], z: e.drop[1], w: k.drop[0], d: k.drop[1] }] : [];
  if (k.mode === 'bed') return e.spill ? [base[0], { x: e.spill * 0.76, z: 0.35, w: 0.5, d: 1.45 }] : base;
  if (k.mode !== 'topple' || e.fall < 0) return base;
  const r = base[0], [ax, az] = AX[e.fall], half = (ax ? r.w : r.d) / 2, mid = (half + k.h / 2) * e.off, near = mid - k.h / 2;
  const len = full ? k.h : k.solid || k.h, at = near + len / 2;
  return [{ x: r.x + ax * at, z: r.z + az * at, w: ax ? len : r.w, d: ax ? r.d : len }];
}

// How high the i-th rectangle of a thing stands, if a person can step over it, otherwise 0.
const STEP = { up: 0.56, down: 0.5, wide: 0.62 };
export function lowOf(e, r, i) {
  const k = KINDS[e.kind] || DEFAULT; if (k.low === false) return 0; if (k.mode === 'drop') return 0.12; if (k.mode === 'bed') return i ? 0.16 : 0; if (k.mode !== 'topple' || Math.min(r.w, r.d) > STEP.wide) return 0;
  if (e.fall < 0) return k.h <= STEP.up ? Math.min(k.h, 0.45) : 0; const b = e.base[0], t = Math.min(b.w, b.d); return t <= STEP.down ? t : 0;
}

// items: [{ id, kind, place, x, z, rot, rects?, facts?, animal home? }]   fixed: rects that never move   avoid(): [{ x, z, r }] = living things nothing may land on
export function createSim({ items, bounds = null, fixed = [], seed = 1, avoid = () => [], world = 'real' }) {
  const map = new Map(), mobs = new Map(), subs = [], log = []; let base = 0;
  const S = { t: 0, seed, n: 0, world, free: {} };        // free[place]: when that place's helper is available again
  const rnd = () => { let t = S.seed = (S.seed + 0x6D2B79F5) | 0; t = Math.imul(t ^ t >>> 15, 1 | t); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const emit = ev => subs.forEach(f => f(ev));
  const kindOf = e => KINDS[e.kind] || DEFAULT;

  function add(it) {
    if (map.has(it.id)) throw new Error('two things called ' + it.id);
    const k = KINDS[it.kind] || DEFAULT, base = (it.rects || k.rects(it.facts?.variant ?? 1)).map(r => ({ ...r }));
    const e = { id: it.id, kind: it.kind, place: it.place || 'ward', facts: { ...it.facts }, base, home: { x: it.x, z: it.z, rot: it.rot || 0 }, max: k.hp, footprint: null,
      x: it.x, z: it.z, rot: it.rot || 0, step: 0, health: k.hp, fall: -1, off: 0, lean: 0, spill: 0, drop: null, hitAt: -1, due: -1, state: 'here', back: -1 };
    if (k.mode === 'animal') e.den = { x: it.x, z: it.z, place: e.place, ...it.den };
    map.set(e.id, e); refit(e); return e;
  }
  const refit = e => { e.footprint = e.state === 'away' ? [] : footprint(e); };
  const rectsOf = (e, full) => (e.state === 'away' ? [] : full ? footprint(e, true) : e.footprint).map(r => placeRect(r, e));

  // A new pose is fine if it leaves the room no further, and touches nothing more, than the present one does.
  function fits(e, patch) {
    const now = rectsOf(e, true), next = footprint({ ...e, ...patch }, true).map(r => placeRect(r, { ...e, ...patch }));
    const worst = (rs, o) => rs.reduce((m, r) => Math.max(m, overlap(r, o)), 0);
    const out = rs => rs.reduce((m, r) => Math.max(m, Math.abs(r.x) + Math.abs(r.hw * r.c) + Math.abs(r.hd * r.s) - bounds.w / 2, Math.abs(r.z) + Math.abs(r.hw * r.s) + Math.abs(r.hd * r.c) - bounds.d / 2), 0);
    if (bounds && out(next) > out(now) + 0.02) return false;
    for (const f of fixed) if (worst(next, f) > worst(now, f) + 0.02) return false;
    for (const c of avoid()) if (worst(next, circle(c)) > worst(now, circle(c)) + 0.001) return false;
    for (const o of map.values()) if (o !== e) for (const r of rectsOf(o, true)) if (worst(next, r) > worst(now, r) + 0.02) return false;
    return true;
  }
  function shove(e, dir, k) {
    const turn = (rnd() * 2 - 1) * (k.turn || 0), d = k.shove || 0;
    for (const f of [1, 0.6, 0.3, 0]) {
      const p = { x: round(e.x + dir.x * d * f), z: round(e.z + dir.z * d * f), rot: round(e.rot + turn * (f || 0.4)) };
      if (fits(e, p)) { Object.assign(e, p); return; }
    }
  }
  const sides = (e, dir, k) => {
    const s = Math.sin(e.rot), c = Math.cos(e.rot), lx = dir.x * c - dir.z * s, lz = dir.x * s + dir.z * c;
    return [...(k.falls || [0, 1, 2, 3])].sort((a, b) => AX[b][0] * lx + AX[b][1] * lz - AX[a][0] * lx - AX[a][1] * lz);
  };
  function change(e, step, dir) {
    const k = kindOf(e);
    for (let s = e.step + 1; s <= step; s++) {
      if (s === 1 && k.shove) shove(e, dir, k);
      if (s === 2 && k.mode === 'topple') {
        e.lean = sides(e, dir, k)[0];
        search: for (const fall of sides(e, dir, k)) for (const off of [1, 0.6, 0.3, 0]) if (fits(e, { fall, off })) { e.fall = fall; e.off = off; break search; }
      }
      if (s === 2 && k.mode === 'bed') for (const f of sides(e, dir, k)) { const spill = f === 0 ? 1 : -1; if (fits(e, { spill })) { e.spill = spill; break; } }
      if (s === 3 && k.mode === 'drop') {
        search: for (const z of [0.02, 0.16, 0.3, 0.46]) for (const x of [0, 0.3, -0.3, 0.6, -0.6]) { const drop = [x, round(z + k.drop[1] / 2)]; if (fits(e, { drop })) { e.drop = drop; break search; } }
      }
      e.step = s;
    }
    refit(e);
  }

  // dir: world direction of the blow { x, z }. by: who or what did it.
  function hit(id, amount, dir = { x: 0, z: 1 }, by = 'player') {
    const e = map.get(id); if (!e || !(amount > 0) || e.state === 'away' || e.health <= 0) return null;
    const l = Math.hypot(dir.x, dir.z) || 1, d = { x: dir.x / l, z: dir.z / l }, k = kindOf(e), from = e.step, dealt = Math.min(amount, e.health);
    e.health = round(e.health - dealt); e.hitAt = S.t;
    const entry = { n: ++S.n, t: round(S.t), world: S.world, id, kind: e.kind, place: e.place, by, amount: round(dealt), step: from };
    log.push(entry); if (log.length > LOG_MAX) log.shift();
    if (k.mode === 'animal') {      // nerve, not health: it leaves unhurt
      entry.amount = 0; entry.scared = round(dealt);
      if (e.health <= 0) { e.state = 'away'; e.back = S.t + k.away; e.health = e.max; e.x = e.den.x; e.z = e.den.z; refit(e); entry.away = true; mobs.forEach(m => { if (m.twin === id) m.up = false; }); emit({ type: 'away', entity: e }); }
      return { entity: e, from: 0, to: 0, changed: e.state === 'away', dir: d, entry };
    }
    const f = e.health / e.max, to = Math.max(from, f <= LIMITS[2] ? 3 : f <= LIMITS[1] ? 2 : f <= LIMITS[0] ? 1 : 0);
    e.due = S.t + rule(e).after;
    if (to > from) change(e, to, d);
    entry.step = to;
    if (to === 3) mobs.forEach(m => { if (m.twin === id) m.up = false; });
    const res = { entity: e, from, to, changed: to > from, dir: d, entry };
    emit({ type: 'hit', ...res });
    if (to > from && to >= 2 && !k.light) chain(e);
    return res;
  }
  // a big thing going over takes the light things touching it along
  function chain(e) {
    const mine = rectsOf(e, true);
    for (const o of map.values()) {
      if (o === e || !kindOf(o).light || o.step >= 2 || !rectsOf(o, true).some(r => mine.some(m => overlap(r, m) > 0.03))) continue;
      hit(o.id, o.health - o.max * LIMITS[1] + 0.01, { x: o.x - e.x, z: o.z - e.z }, e.id);
    }
  }
  const rule = e => PLACES[e.place] || PLACES.ward;

  // Putting right is also respawning: whatever was tied to this thing is back with it. False if someone stands in the way; force: whoever does has to move.
  function repair(id, by = 'player', force = false) {
    const e = map.get(id); if (!e || e.state === 'away' || (e.step === 0 && e.health === e.max)) return false;
    const next = { ...e, ...e.home, step: 0, fall: -1, spill: 0, drop: null }, spot = footprint(next).map(r => placeRect(r, next)), now = rectsOf(e);
    if (!force && avoid().some(c => spot.some(r => overlap(r, circle(c)) > 0 && !now.some(n => overlap(n, circle(c)) > 0)))) return false;
    const from = e.step;
    // whatever has fallen into its place is put right in the same go
    const inWay = (a, b) => a.reduce((m, r) => Math.max(m, ...b.map(q => overlap(r, q))), 0), full = footprint(next, true).map(r => placeRect(r, next));
    const litter = [...map.values()].filter(o => o !== e && o.step && inWay(full, rectsOf(o, true)) > inWay(full, footprint({ ...o, ...o.home, step: 0, fall: -1, spill: 0, drop: null }, true).map(r => placeRect(r, { ...o, ...o.home }))) + 0.02);
    Object.assign(e, e.home, { step: 0, health: e.max, fall: -1, off: 0, lean: 0, spill: 0, drop: null, due: -1, hitAt: -1 }); refit(e);
    const entry = { n: ++S.n, t: round(S.t), world: S.world, id, kind: e.kind, place: e.place, by, repair: true };
    log.push(entry); if (log.length > LOG_MAX) log.shift();
    mobs.forEach(m => { if (m.twin === id && !m.up) { m.up = true; emit({ type: 'respawn', mob: m, entity: e }); } });
    emit({ type: 'repair', entity: e, from, to: 0, by, entry });
    litter.forEach(o => repair(o.id, by, force));
    return true;
  }

  // not here for so many seconds
  function send(id, seconds) { const e = map.get(id); e.state = 'away'; e.back = S.t + seconds; e.due = -1; refit(e); emit({ type: 'gone', entity: e, changed: true }); }
  // carried somewhere else by nobody in particular: counts as knocked, so that anybody can put it back. Nobody else does before `due` seconds are over
  function move(id, to, due = 600) { const e = map.get(id); if (!e || e.state === 'away') return false; const from = e.step; Object.assign(e, to, { step: Math.max(1, e.step), health: Math.min(e.health, round(e.max * LIMITS[0])), due: S.t + due }); refit(e); emit({ type: 'move', entity: e, from, to: e.step, changed: true }); return true; }

  // watched(e): someone is looking at it. Helpers prefer to work unseen, but do not wait for ever.
  function tick(dt, watched = () => false) {
    S.t += dt;
    for (const e of map.values()) {
      if (e.state === 'away' && S.t >= e.back) {
        Object.assign(e, { state: 'here', back: -1, x: e.home.x, z: e.home.z, rot: e.home.rot, health: e.max }); refit(e);
        emit({ type: 'back', entity: e }); mobs.forEach(m => { if (m.twin === e.id && !m.up) { m.up = true; emit({ type: 'respawn', mob: m, entity: e }); } });
      }
      if (e.due < 0 || S.t < e.due || S.t < (S.free[e.place] ?? -1) || S.t < e.due + SEEN_MAX && watched(e)) continue;
      const r = rule(e);
      if (repair(e.id, r.who)) S.free[e.place] = S.t + r.gap; else e.due = S.t + 3;
    }
  }

  const sim = {
    hit, repair, move, send, tick, fits, rectsOf, add, log, mobs,
    entities: map, get: id => map.get(id), list: () => [...map.values()],
    get t() { return S.t; }, get world() { return S.world; },
    setWorld(w) { S.world = w; emit({ type: 'world', world: w }); },
    // others may listen for a while: trim() forgets whoever came after mark()
    mark() { base = subs.length; }, trim() { subs.length = Math.min(subs.length, base); },
    on(f) { subs.push(f); return () => subs.splice(subs.indexOf(f), 1); },
    // twin: id of the thing or animal this mob is in the other view
    addMob(m) { if (!map.has(m.twin)) throw new Error('mob without a twin: ' + m.id); const o = { boss: false, up: true, ...m }; mobs.set(o.id, o); return o; },
    repairAll(by = 'player') { let n = 0; for (const e of map.values()) if (repair(e.id, by)) n++; return n; },
    toJSON: () => ({ version: VERSION, t: S.t, seed: S.seed, n: S.n, world: S.world, free: { ...S.free },
      entities: Object.fromEntries([...map.values()].filter(e => e.health !== e.max || e.step || e.state === 'away').map(e => [e.id, Object.fromEntries(DYN.map(k => [k, e[k]]))])),
      mobs: Object.fromEntries([...mobs.values()].map(m => [m.id, m.up])), log: log.map(l => ({ ...l })) }),
    // All or nothing: a save that does not make sense leaves the world as it was. Returns whether it was used.
    load(data) {
      const d = typeof data === 'string' ? parse(data) : data;
      if (!d || d.version !== VERSION || !d.entities || !Array.isArray(d.log) || ![d.t, d.seed, d.n].every(Number.isFinite)) return false;
      const ok = e => ['x', 'z', 'rot', 'step', 'health', 'fall', 'off', 'lean', 'spill', 'hitAt', 'due', 'back'].every(k => Number.isFinite(e?.[k])) && [0, 1, 2, 3].includes(e.step) && [-1, 0, 1, 2, 3].includes(e.fall)
        && (e.drop === null || Array.isArray(e.drop) && e.drop.length === 2 && e.drop.every(Number.isFinite)) && ['here', 'away'].includes(e.state);
      if (!Object.values(d.entities).every(ok)) return false;
      Object.assign(S, { t: d.t, seed: d.seed, n: d.n, world: d.world === 'magic' ? 'magic' : 'real', free: { ...d.free } });
      for (const e of map.values()) {
        const s = d.entities[e.id];
        if (s) for (const k of DYN) e[k] = Array.isArray(s[k]) ? [...s[k]] : s[k];
        else Object.assign(e, e.home, { step: 0, health: e.max, fall: -1, off: 0, lean: 0, spill: 0, drop: null, hitAt: -1, due: -1, state: 'here', back: -1 });
        refit(e);
      }
      for (const m of mobs.values()) if (m.id in (d.mobs || {})) m.up = !!d.mobs[m.id];
      log.length = 0; log.push(...d.log.map(l => ({ ...l })));
      emit({ type: 'load' }); return true;
    },
  };
  items.forEach(add);
  return sim;
}
const parse = s => { try { return JSON.parse(s); } catch { return null; } };

export const itemsFrom = (placements, place = 'ward', rectsOf = () => undefined) => placements.map(p => ({
  id: p.type + (p.bay || ''), kind: p.type, place, x: p.x, z: p.z, rot: p.rot, rects: rectsOf(p), facts: { variant: p.variant ?? 1, bay: p.bay ?? null },
}));

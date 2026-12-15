import { rng } from './rng.js';
import { touches } from './combat.js';

// Scenery that reacts: damage, collapse, fire, fuses and explosions. Lives in the sim, so it is seeded and runs in node.
// A breakable steps intact(0) -> cracked(1) -> broken(2) -> rubble(3). Rubble is never solid, so breaking only ever opens
// the map. When a piece becomes rubble everything it held up (b.above) shakes, falls and lands as rubble on the ground.
//   S.fires  [{ b, t, life, k }]   burning pieces (cap FIRE_CAP)      S.falls  [{ b, t, delay, y0, depth }]   pieces in the air
//   W.impact(shape, dmg, team)     W.ignite(b, chance)     W.hurtPiece(b, dmg, o)     W.explode(b)
export const FIRE_CAP = 60;
const G = 22, CELL = 4;
const REACH = { player: 2.1, foe: 1, boss: 7, boom: 4.5, world: 4.5, fire: 99 };
const MULT = { player: 1, foe: 0.4, boss: 2.6, boom: 1, world: 1, fire: 1 };
const VEHICLE = new Set(['car.red', 'car.blue', 'van.ice', 'bus', 'car.sunk', 'van.sunk', 'hearse', 'taxi', 'forklift', 'ambulance', 'dodgem', 'cashvan']);
const FIERY = (h) => h.el === 'burn' || h.fx === 'fire' || h.lob === 'ember' || h.lob === 'meteor' || h.status?.[0] === 'burn';

export function installBreakage(W, seed) {
  const { S, P, zone } = W, B = zone.breakables, col = zone.collider, R = rng(seed * 131 + 29);
  S.fires = []; S.falls = [];
  const GW = Math.ceil(zone.size.w / CELL) + 2, GH = Math.ceil(zone.size.d / CELL) + 2, ox = -zone.size.w / 2 - CELL, oz = -zone.size.d / 2 - CELL;
  const cells = Array.from({ length: GW * GH }, () => []), mark = new Int32Array(B.length); let qid = 0;
  for (const b of B) {
    const c = Math.abs(Math.cos(b.rot)), s = Math.abs(Math.sin(b.rot)), ex = b.shape.hx * c + b.shape.hz * s, ez = b.shape.hx * s + b.shape.hz * c;
    for (let j = Math.max(0, Math.floor((b.z - ez - oz) / CELL)); j <= Math.min(GH - 1, Math.floor((b.z + ez - oz) / CELL)); j++)
      for (let i = Math.max(0, Math.floor((b.x - ex - ox) / CELL)); i <= Math.min(GW - 1, Math.floor((b.x + ex - ox) / CELL)); i++) cells[j * GW + i].push(b.id);
    b.vehicle = VEHICLE.has(b.kind);
  }
  const query = (x, z, r, fn) => {
    qid++;
    for (let j = Math.max(0, Math.floor((z - r - oz) / CELL)); j <= Math.min(GH - 1, Math.floor((z + r - oz) / CELL)); j++)
      for (let i = Math.max(0, Math.floor((x - r - ox) / CELL)); i <= Math.min(GW - 1, Math.floor((x + r - ox) / CELL)); i++) {
        const L = cells[j * GW + i]; for (let n = 0; n < L.length; n++) { const id = L[n]; if (mark[id] === qid) continue; mark[id] = qid; if (fn(B[id]) === false) return; }
      }
  };
  const cp = { x: 0, z: 0 }, wide = { shape: 'circle', x: 0, z: 0, yaw: 0, r: 0, arc: 0, len: 0, w: 0, owner: null, el: '' };
  const closest = (b, x, z) => {
    const c = Math.cos(b.rot), s = Math.sin(b.rot), dx = x - b.x, dz = z - b.z;
    const lx = Math.max(-b.shape.hx, Math.min(b.shape.hx, dx * c - dz * s)), lz = Math.max(-b.shape.hz, Math.min(b.shape.hz, dx * s + dz * c));
    cp.x = b.x + lx * c + lz * s; cp.z = b.z - lx * s + lz * c; return cp;
  };
  const baseY = (b) => (b.fallen ? b.restY : b.y);
  const big = (b) => b.vehicle || (b.bld !== undefined && b.shape.hy > 2) || b.shape.hx * b.shape.hz > 1.2;
  let dirty = false, dx0 = 0, dz0 = 0, dx1 = 0, dz1 = 0;
  const unsolid = (b) => {
    if (!b.solid) return; col.remove(b); b.solid = false; const r = Math.max(b.shape.hx, b.shape.hz) + 1.5;
    if (!dirty) { dirty = true; dx0 = b.x - r; dz0 = b.z - r; dx1 = b.x + r; dz1 = b.z + r; } else { dx0 = Math.min(dx0, b.x - r); dz0 = Math.min(dz0, b.z - r); dx1 = Math.max(dx1, b.x + r); dz1 = Math.max(dz1, b.z + r); }
  };

  const setStage = (b, st, team) => {
    if (st <= b.stage) return; const from = b.stage; b.stage = st;
    if (st >= 3) { b.hp = 0; unsolid(b); if (b.fire && !b.flammable) douse(b); for (const id of b.above) loseSupport(B[id], 0); }
    W.emit({ t: 'break', id: b.id, stage: st, from, x: b.x, y: baseY(b), z: b.z, team, big: big(b) });
    if (team === 'player' && big(b)) W.stop(st >= 3 ? 4 : 2);
  };
  W.hurtPiece = (b, dmg, o = {}) => {
    if (b.gone || b.kind === 'anchor' || b.falling) return;
    if (b.stage >= 3) { if (o.fiery) W.ignite(b, 0.25); return; }
    const team = o.team || 'world'; b.hp -= dmg * MULT[team];
    if (team !== 'fire') W.emit({ t: 'breakHit', id: b.id, dmg, x: o.x ?? b.x, z: o.z ?? b.z, team });
    const f = b.hp / b.maxHp, cap = b.vehicle ? 2 : 3, st = Math.min(cap, f <= 0 ? 3 : f < 0.34 ? 2 : f < 0.67 ? 1 : 0);
    if (st > b.stage) setStage(b, st, team);
    if ((b.explosive && (b.stage >= 2 || o.fiery)) || (b.vehicle && b.stage >= 2 && !b.spent)) arm(b, b.explosive ? 0.45 + R() * 0.3 : 2.6 + R() * 1.2);
    if (o.fiery) W.ignite(b, team === 'player' ? 0.3 : 0.4);
  };

  // Everything a hit shape touches, ground level unless the attacker is big.
  W.impact = (h, dmg, team) => {
    const t = h.owner?.boss ? 'boss' : team === 'player' ? 'player' : 'foe', top = REACH[t], fiery = FIERY(h) || (t === 'player' && h.shape !== 'line' && embers());
    // A boss's blows carry: the shock reaches half as far again and still cracks what it does not break.
    if (t === 'boss' && h.shape !== 'line') { wide.shape = h.shape; wide.x = h.x; wide.z = h.z; wide.yaw = h.yaw; wide.arc = h.arc; wide.len = (h.len || 0) * 1.3; wide.w = (h.w || 0) * 1.5; wide.r = (h.r || 0) * 1.5; wide.owner = h.owner; wide.el = h.el; h = wide; }
    const r = h.shape === 'line' || h.shape === 'cross' ? h.len : h.r + (h.w || 0); let n = 0;
    query(h.x, h.z, r, (b) => {
      if (b.gone || b.falling || baseY(b) > top || (b.stage >= 3 && !fiery)) return;
      const p = closest(b, h.x, h.z); if (!touches(h, p.x, p.z, 0.3)) return;
      W.hurtPiece(b, dmg, { team: t, x: p.x, z: p.z, fiery: fiery && b.stage < 3 ? R.chance(t === 'player' ? 0.35 : 1) : fiery }); return ++n < (t === 'boss' ? 24 : 14);
    });
  };
  let emberAt = -1, ember = false;
  const embers = () => { if (emberAt !== S.tick) { emberAt = S.tick; ember = W.sources.some((s) => s.def.applies === 'burn'); } return ember; };

  // A house walks through street furniture. Buildings and the Anchor survive.
  // A house walks through street furniture and shopfronts alike; what the fronts held up comes down behind him.
  W.crush = (b) => { query(b.x, b.z, b.r * 0.95, (k) => { if (k.kind === 'anchor' || k.stage >= 3 || k.gone || k.falling || baseY(k) > 1.6) return; const p = closest(k, b.x, b.z); if (Math.hypot(p.x - b.x, p.z - b.z) > b.r * 0.9) return; if (k.vehicle) W.hurtPiece(k, k.maxHp, { team: 'boss' }); else setStage(k, 3, 'boss'); }); };

  // ---- collapse ----
  function loseSupport(b, depth) {
    if (!b || b.gone || b.falling || b.fallen) return;
    b.falling = true; const f = { b, t: 0, delay: 0.32 + depth * 0.14 + R() * 0.3, y0: b.y, depth }; S.falls.push(f);
    W.emit({ t: 'rumble', id: b.id, x: b.x, y: b.y, z: b.z, delay: f.delay, depth });
    for (const id of b.above) loseSupport(B[id], depth + 1);
  }
  const land = (f) => {
    const b = f.b, r = Math.max(b.shape.hx, b.shape.hz * 0.8) + 0.5, k = W.scale();
    b.falling = false; b.fallen = true; b.restY = 0; if (b.stage < 3) { b.stage = 3; b.hp = 0; unsolid(b); }
    W.emit({ t: 'crash', id: b.id, x: b.x, y: f.y0, z: b.z, r, big: big(b) });
    for (const e of W.foesIn(b.x, b.z, r)) W.hurtFoe(e, (16 + f.y0 * 4) * k.hp, { src: 'world', knock: 4, kx: e.x - b.x, kz: e.z - b.z, heavy: true });
    if (Math.hypot(P.x - b.x, P.z - b.z) < r + P.r) W.hurtPlayer(3 + Math.min(6, f.y0), { name: 'falling masonry', x: b.x, z: b.z, knock: 3 });
    query(b.x, b.z, r, (n) => { if (n !== b && !n.falling && baseY(n) < 1.6 && n.stage < 3 && Math.hypot(n.x - b.x, n.z - b.z) < r) W.hurtPiece(n, 12 + f.y0 * 3, { team: 'world', fiery: !!b.fire }); });
    if (b.fire) { const fr = S.fires.find((q) => q.b === b); if (fr) fr.life = Math.min(fr.life, fr.t + 4); }
  };

  // ---- fire ----
  const wooden = (b) => zone.buildings[b.bld]?.style === 'wood';
  const burnable = (b) => (b.flammable || b.vehicle || b.explosive) && !b.fire && !b.gone && !b.falling && !b.spent && b.burnt < 0.95;
  W.ignite = (b, chance = 1) => {
    if (!burnable(b) || S.fires.length >= FIRE_CAP || !R.chance(chance)) return false;
    if (b.vehicle || b.explosive) { arm(b, b.explosive ? 0.6 + R() * 0.5 : 3 + R() * 1.5); return true; }
    b.fire = 1; S.fires.push({ b, t: 0, life: (6 + R() * 5) * (b.stage >= 3 ? 0.6 : 1) * (b.bld === undefined ? 0.8 : 1), k: R() * 0.5 });
    W.emit({ t: 'ignite', id: b.id, x: b.x, y: baseY(b), z: b.z }); return true;
  };
  function douse(b) { const i = S.fires.findIndex((f) => f.b === b); if (i >= 0) S.fires.splice(i, 1); b.fire = 0; W.emit({ t: 'burnout', id: b.id, x: b.x, z: b.z }); }
  function arm(b, fuse) {
    if (b.fuse > 0 || b.spent) return;
    if (!b.fire && S.fires.length < FIRE_CAP) { b.fire = 1; S.fires.push({ b, t: 0, life: 1e9, k: 0 }); }
    b.fuse = fuse; W.emit({ t: 'fuse', id: b.id, x: b.x, z: b.z, fuse });
  }
  W.explode = (b) => {
    const r = b.explosive || (b.kind === 'bus' ? 5 : 3.6), k = W.scale();
    b.fuse = 0; b.spent = true; b.burnt = 1;
    if (b.vehicle) { b.stage = Math.max(b.stage, 2); b.hp = Math.min(b.hp, b.maxHp * 0.2); } else { b.stage = 3; b.hp = 0; unsolid(b); }
    W.emit({ t: 'explode', id: b.id, x: b.x, z: b.z, r, kind: b.kind });
    for (const e of W.foesIn(b.x, b.z, r)) { const d = Math.hypot(e.x - b.x, e.z - b.z); W.hurtFoe(e, (22 + r * 9) * k.hp * (1 - 0.5 * d / r), { src: 'world', el: 'burn', knock: 14, kx: e.x - b.x, kz: e.z - b.z, heavy: true }); W.afflict(e, 'burn', 4 * k.hp); }
    const pd = Math.hypot(P.x - b.x, P.z - b.z); if (pd < r + P.r) W.hurtPlayer(6 + r * 2.2 * (1 - 0.5 * pd / r), { name: 'explosion', x: b.x, z: b.z, knock: 11, status: ['burn', 3] });
    query(b.x, b.z, r, (n) => { if (n === b || n.falling || baseY(n) > 4.5) return; const p = closest(n, b.x, b.z), d = Math.hypot(p.x - b.x, p.z - b.z); if (d < r) W.hurtPiece(n, 30 + 60 * (1 - d / r), { team: 'boom', fiery: R.chance(0.7) }); });
    const fr = S.fires.find((f) => f.b === b); if (fr) fr.life = fr.t + (b.kind === 'fuel' || b.kind === 'bus' ? 14 : 7);
    if (pd < 16) W.stop(4);
  };

  // ---- the step ----
  W.stepBreakage = () => {
    const dt = W.dt;
    for (let i = 0; i < S.falls.length; i++) {
      const f = S.falls[i]; f.t += dt;
      if (f.t >= f.delay + Math.sqrt(2 * Math.max(0.05, f.y0) / G)) { land(f); S.falls.splice(i--, 1); }
    }
    for (let i = 0; i < S.fires.length; i++) {
      const f = S.fires[i], b = f.b; f.t += dt;
      if (b.fuse > 0 && (b.fuse -= dt) <= 0) W.explode(b);
      if (!b.vehicle && !b.explosive) { b.burnt = Math.min(1, Math.max(b.burnt, f.t / f.life * 1.3)); if (b.stage < 3 && !b.falling) b.hp -= b.maxHp * 0.055 * dt; }
      if ((f.k += dt) >= 0.5) {
        f.k -= 0.5; const y = baseY(b), r = 0.7 + Math.max(b.shape.hx, b.shape.hz) * 0.6;
        if (b.stage < 3 && !b.vehicle && !b.explosive) W.hurtPiece(b, 0, { team: 'fire' });
        if (y < 1.6 && !b.falling) {
          for (const e of W.foesIn(b.x, b.z, r)) { W.hurtFoe(e, 3 * W.scale().hp, { src: 'dot', el: 'burn', fire: 1 }); if (R.chance(0.3)) W.afflict(e, 'burn', 2); }
          if (Math.hypot(P.x - b.x, P.z - b.z) < r + P.r * 0.5) W.hurtPlayer(2, { dot: true, name: 'fire' });
        }
        if (b.fire && f.life < 1e8) query(b.x, b.z, 2.4, (n) => { if (n !== b && burnable(n) && Math.abs(baseY(n) - y) < 3.6) W.ignite(n, n.vehicle || n.explosive ? 0.03 : n.bld === b.bld && n.bld !== undefined ? (wooden(n) ? 0.055 : 0.025) : 0.012); });
      }
      if (f.t >= f.life) { b.fire = 0; if (!b.vehicle && !b.explosive) b.burnt = 1; S.fires.splice(i--, 1); W.emit({ t: 'burnout', id: b.id, x: b.x, z: b.z }); }
    }
    // Fire on the ground (pools, trails, embers) catches what it sits on.
    if (S.tick % 30 === 7) for (const h of S.hazards) if (h.fx === 'fire' && h.fired && !h.off) query(h.x, h.z, h.r, (b) => { if (baseY(b) < 1.6 && Math.hypot(closest(b, h.x, h.z).x - h.x, cp.z - h.z) < h.r) W.ignite(b, 0.12); });
    if (dirty) { dirty = false; W.nav.rebuild(dx0, dz0, dx1, dz1); }
  };
}

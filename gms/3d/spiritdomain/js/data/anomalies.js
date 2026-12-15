// Anomalies of Dimensions 2-10, the mutated returns of Aaron's three, and helpers they summon. Same row shape as
// js/data/foes.js (hp/dmg in Dimension 1 units; js/data/zones.js scales them). Extra fields:
//   zone, role, trick              for the bestiary, tools/bestiary.html and docs/notes/bestiary_report.md
//   keep                           brains that hold a distance
//   pack                           spawns with this many friends
//   attack.act(W, e, a)            builds the telegraphs itself (otherwise one hazard from the spec)
//   attack.after(W, e, a)          runs when the blow lands
//   spawn / death / tick(W, e)     per-species hooks
// Brains live in js/sim/brains.js.
const foe = (W, e, o) => W.hazard({ team: 'foe', owner: e, name: e.kind, ...o, dmg: (o.dmg || 0) * W.foeDmg(e), dps: (o.dps || 0) * W.zd.dmg });
const to = (W, e) => Math.atan2(W.tx - e.x, W.tz - e.z);
const around = (W, r) => { const a = W.R.range(0, 6.283), d = W.R.range(0, r); return { x: W.tx + Math.cos(a) * d, z: W.tz + Math.sin(a) * d }; };
const mine = (W, e, kind) => { let n = 0; for (const f of W.S.foes) if (f.hp > 0 && f.by === e.id && (!kind || f.kind === kind)) n++; return n; };
const volley = (W, e, kind, n, spread, speed, dmg, o = {}) => { const y = to(W, e); for (let i = 0; i < n; i++) W.shoot({ team: 'foe', kind, x: e.x, z: e.z, yaw: y + (n > 1 ? (i / (n - 1) - 0.5) * spread : 0), speed, life: o.life || 1.6, r: o.r || 0.35, dmg: dmg * W.foeDmg(e), owner: e, name: e.kind, status: o.status, knock: 3 }); };
const ahead = (e, d) => ({ x: e.x + Math.sin(e.yaw) * d, z: e.z + Math.cos(e.yaw) * d });

export const ANOMALIES = {
  // ---------------- 2  The Drowned Quarter ----------------
  drowner: { zone: 2, role: 'melee', trick: 'limbs lag; swims under the street, surfaces beside you', name: 'Drowner', brain: 'wade', body: 'drowner', hp: 40, r: 0.5, speed: 3.1, mass: 1.3, spirit: 2, xp: 6, token: 1,
    attack: { range: 3.2, shape: 'line', len: 4.6, w: 1.1, wind: 0.62, rec: 0.7, cd: 1.6, dmg: 13, knock: -11, status: ['chill', 2] } },
  washday: { zone: 2, role: 'trickster', trick: 'walks backwards; turns only to smother', name: 'Wash Day', brain: 'reverse', body: 'washday', hp: 30, r: 0.5, speed: 3.6, mass: 0.8, spirit: 1.5, xp: 5, token: 1,
    attack: { range: 2.1, shape: 'cone', r: 2.7, arc: 1.9, wind: 0.5, rec: 0.6, cd: 1.3, dmg: 12, knock: 2, status: ['chill', 2] } },
  buoy: { zone: 2, role: 'area denial', trick: 'teleport-stutter: sinks and bobs up somewhere else', name: 'Bell Buoy', brain: 'bob', body: 'buoy', hp: 55, r: 0.6, speed: 2.2, mass: 2, armour: 8, spirit: 2, xp: 8, token: 0, keep: 7.5,
    attack: { range: 11, shape: 'circle', r: 2.2, wind: 1.1, rec: 0.8, cd: 3.4, dmg: 12, knock: 3,
      act(W, e, a) { const p = around(W, 1); foe(W, e, { shape: 'circle', x: p.x, z: p.z, r: a.r, wind: a.wind, dmg: a.dmg, knock: a.knock, pool: { live: 4, dps: 4, drag: 3.2, fx: 'water' } }); } } },
  eel: { zone: 2, role: 'swarmer', trick: 'frame-skips: is here, then a metre on', name: 'Canal Eel', brain: 'skip', body: 'eel', hp: 12, r: 0.36, speed: 5.4, mass: 0.5, spirit: 0.6, xp: 2, weak: true, token: 1, pack: 3,
    attack: { range: 2.8, shape: 'line', len: 3.2, w: 0.8, wind: 0.42, rec: 0.6, cd: 1.6, dmg: 8, knock: 2, dash: true } },
  anomaly2: { zone: 2, role: 'melee', trick: 'mutated Anomaly: reaches further, dies into an undertow', mutant: 'anomaly', name: 'Waterlogged Anomaly', brain: 'lurch', body: 'anomaly2', hp: 30, r: 0.5, speed: 2.9, mass: 1.1, spirit: 1, xp: 3, weak: true, token: 1,
    attack: { range: 2.4, shape: 'cone', r: 3, arc: 1.3, wind: 0.6, rec: 0.6, cd: 1.1, dmg: 11, knock: -4 },
    death(W, e) { foe(W, e, { shape: 'circle', x: e.x, z: e.z, r: 1.5, live: 3, dps: 3, drag: 2.4, fx: 'water', quiet: true }); } },

  // ---------------- 3  Neon Mortuary ----------------
  flicker: { zone: 3, role: 'melee', trick: 'only exists while the lights flicker', name: 'Flickerman', brain: 'flicker', body: 'flicker', hp: 32, r: 0.48, speed: 4.2, mass: 1, spirit: 1.6, xp: 6, token: 1,
    attack: { range: 2.2, shape: 'cone', r: 2.6, arc: 1.7, wind: 0.42, rec: 0.5, cd: 1.1, dmg: 15, knock: 4 } },
  bouncer: { zone: 3, role: 'tank', trick: 'scale-pops between doorway size and twice that', name: 'The Bouncer', brain: 'pop', body: 'bouncer', hp: 150, r: 0.95, speed: 2.1, mass: 4, armour: 14, spirit: 4, xp: 14, token: 2,
    attack: { range: 2.8, shape: 'circle', r: 2.6, fwd: 1.4, wind: 0.85, rec: 0.9, cd: 1.7, dmg: 22, knock: 12, shake: 0.35,
      act(W, e, a) { const k = e.size || 1, p = ahead(e, a.fwd * k); foe(W, e, { shape: 'circle', ...p, r: a.r * k, wind: a.wind, dmg: a.dmg * (0.8 + 0.3 * k), knock: a.knock, shake: a.shake }); } } },
  jukebox: { zone: 3, role: 'ranged', trick: 'teleport-stutter: two steps on, one step back', name: 'Jukebox', brain: 'stutter', body: 'jukebox', hp: 48, r: 0.6, speed: 2.6, mass: 2, armour: 6, spirit: 2, xp: 8, token: 0, keep: 7,
    attack: { range: 11, shape: 'line', len: 11, w: 0.6, wind: 0.75, rec: 0.6, cd: 2.6, dmg: 11,
      act(W, e, a) { const y = to(W, e); for (const s of [-0.34, 0, 0.34]) foe(W, e, { shape: 'line', x: e.x, z: e.z, yaw: y + s, len: a.len, w: a.w, wind: a.wind, dmg: 0 }); e.aimY = y; },
      after(W, e, a) { const y = e.aimY; for (const s of [-0.34, 0, 0.34]) W.shoot({ team: 'foe', kind: 'note', x: e.x, z: e.z, yaw: y + s, speed: 10, life: 1.2, r: 0.4, dmg: a.dmg * W.foeDmg(e), owner: e, name: e.kind, knock: 3 }); } } },
  claw: { zone: 3, role: 'trickster', trick: 'z-fighting duplicates while it hangs; drops on you', name: 'The Claw', brain: 'claw', body: 'claw', hp: 44, r: 0.55, speed: 5.5, mass: 1.6, spirit: 2, xp: 8, token: 1,
    attack: { range: 0.9, shape: 'circle', r: 1.7, wind: 0.85, rec: 1.6, cd: 2, dmg: 18, knock: 7, shake: 0.25,
      act(W, e, a) { foe(W, e, { shape: 'circle', x: W.tx, z: W.tz, r: a.r, wind: a.wind, dmg: a.dmg, knock: a.knock, shake: a.shake }); e.dropX = W.tx; e.dropZ = W.tz; },
      after(W, e) { e.x = e.px = e.dropX; e.z = e.pz = e.dropZ; e.up = false; e.ghost = false; e.downT = 1.9; } } },
  swift3: { zone: 3, role: 'melee', trick: 'mutated Swift: its dash comes back for a second pass', mutant: 'swift', name: 'Neon Swift', brain: 'blink', body: 'swift3', hp: 20, r: 0.42, speed: 5.6, mass: 0.7, spirit: 1, xp: 4, weak: true, token: 1,
    attack: { range: 4.4, shape: 'line', len: 5.4, w: 0.95, wind: 0.5, rec: 0.75, cd: 1.7, dmg: 12, knock: 4, dash: true,
      after(W, e, a) { foe(W, e, { shape: 'line', x: e.x, z: e.z, yaw: e.yaw + Math.PI, len: a.len, w: a.w, wind: 0.55, dmg: a.dmg * 0.8, knock: 3, ghost: 1 }); } } },

  // ---------------- 4  The Overgrowth ----------------
  puppet: { zone: 4, role: 'swarmer', trick: 'limbs lag on strings; yanked, not walked', name: 'Spore Puppet', brain: 'yank', body: 'puppet', hp: 20, r: 0.42, speed: 3.6, mass: 0.7, spirit: 0.8, xp: 3, weak: true, token: 1, pack: 2,
    attack: { range: 1.9, shape: 'cone', r: 2.2, arc: 1.6, wind: 0.5, rec: 0.55, cd: 1.2, dmg: 10, knock: 3 },
    death(W, e) { foe(W, e, { shape: 'circle', x: e.x, z: e.z, r: 1.3, live: 2.2, dps: 4, fx: 'spore', quiet: true }); } },
  puffcap: { zone: 4, role: 'area denial', trick: 'moves only while you look away', name: 'Puffcap', brain: 'creep', body: 'puffcap', hp: 46, r: 0.6, speed: 4.8, mass: 1.8, armour: 4, spirit: 2, xp: 7, token: 0, keep: 7,
    attack: { range: 10, shape: 'circle', r: 2.1, lob: 'seed', lead: 0.3, wind: 1.1, rec: 0.7, cd: 3, dmg: 10, knock: 2, status: ['wither', 1], pool: { live: 4, dps: 6, fx: 'spore' } } },
  stag: { zone: 4, role: 'melee', trick: 'charges, then rewinds back along its own path', name: 'Hollow Stag', brain: 'stalk', body: 'stag', hp: 75, r: 0.75, speed: 3, mass: 2.6, armour: 6, spirit: 3, xp: 11, token: 2, rewind: true,
    attack: { range: 7, shape: 'line', len: 8, w: 1.6, wind: 0.8, rec: 0.4, cd: 2.4, dmg: 20, knock: 11, dash: true, shake: 0.25,
      after(W, e) { e.rw = 1.1; } } },
  sower: { zone: 4, role: 'summoner', trick: 'scale-pops as it buds; plants puppets', name: 'The Sower', brain: 'keep', body: 'sower', hp: 62, r: 0.6, speed: 2.4, mass: 1.6, spirit: 3, xp: 10, token: 0, keep: 7.5,
    attack: { range: 12, shape: 'circle', r: 1.2, wind: 0.9, rec: 0.6, cd: 4.2, dmg: 0,
      act(W, e, a) { e.seeds = []; for (let i = 0; i < 2; i++) { const p = { x: e.x + Math.sin(e.yaw + (i ? 0.8 : -0.8)) * 2.2, z: e.z + Math.cos(e.yaw + (i ? 0.8 : -0.8)) * 2.2 }; e.seeds.push(p); foe(W, e, { shape: 'circle', ...p, r: a.r, wind: a.wind, dmg: 0, fx: 'spore' }); } },
      after(W, e) { if (mine(W, e) >= 5) return; for (const p of e.seeds) { const f = W.spawnFoe('puppet', p.x, p.z, { pop: true }); if (f) f.by = e.id; } } } },
  brute4: { zone: 4, role: 'tank', trick: 'mutated Brute: every stomp leaves a spore bed', mutant: 'brute', name: 'Overgrown Brute', brain: 'stomp', body: 'brute4', hp: 140, r: 1.0, speed: 1.9, mass: 4, armour: 18, spirit: 4, xp: 14, token: 2,
    attack: { range: 2.7, shape: 'circle', r: 2.8, fwd: 1.5, wind: 0.95, rec: 0.95, cd: 1.6, dmg: 24, knock: 12, shake: 0.35, status: ['wither', 1], pool: { live: 3.5, dps: 6, fx: 'spore' } } },

  // ---------------- 5  Last Platform ----------------
  commuter: { zone: 5, scale: 1.15, role: 'melee', trick: 'moves only on the departure board\'s tick, all together', name: 'Frozen Commuter', brain: 'tick', body: 'commuter', hp: 46, r: 0.48, speed: 2.4, mass: 1.4, armour: 6, spirit: 1.4, xp: 5, token: 1, pack: 2,
    attack: { range: 2.4, shape: 'cone', r: 2.6, arc: 1.4, wind: 0.5, rec: 0.6, cd: 1.0, dmg: 16, knock: 5, status: ['chill', 1] } },
  board: { zone: 5, role: 'ranged', trick: 'frame-skips like a split-flap board; fires on the tick', name: 'Departures', brain: 'tick', body: 'board', hp: 52, r: 0.6, speed: 2.2, mass: 2, armour: 8, spirit: 2, xp: 8, token: 0, keep: 8,
    attack: { range: 12, shape: 'line', len: 13, w: 1.3, wind: 0.95, rec: 0.6, cd: 2.2, dmg: 14, knock: 4, status: ['chill', 2],
      act(W, e, a) { const y = Math.round(to(W, e) / 0.785) * 0.785; foe(W, e, { shape: 'line', x: e.x, z: e.z, yaw: y, len: a.len, w: a.w, wind: a.wind, dmg: a.dmg, knock: a.knock, status: a.status }); } } },
  luggage: { zone: 5, role: 'swarmer', trick: 'hops in frame-skips, snapping open', name: 'Lost Luggage', brain: 'hopper', body: 'luggage', hp: 15, r: 0.4, speed: 4.4, mass: 0.6, spirit: 0.6, xp: 2, weak: true, token: 1, pack: 3,
    attack: { range: 1.6, shape: 'circle', r: 1.5, fwd: 0.6, wind: 0.4, rec: 0.5, cd: 1.1, dmg: 9, knock: 3 } },
  rime: { zone: 5, role: 'area denial', trick: 'frame-skips and leaves ice where it stood', name: 'Rimewalker', brain: 'trail', body: 'rime', hp: 50, r: 0.55, speed: 3.6, mass: 1.6, armour: 5, spirit: 2, xp: 8, token: 1,
    attack: { range: 2.6, shape: 'circle', r: 2.4, wind: 0.75, rec: 0.7, cd: 1.8, dmg: 15, knock: 6, status: ['chill', 3] } },
  anomaly5: { zone: 5, role: 'melee', trick: 'mutated Anomaly: walks only on the tick, freezes what it hits', mutant: 'anomaly', name: 'Frostbitten Anomaly', brain: 'tick', body: 'anomaly5', hp: 34, r: 0.5, speed: 2.6, mass: 1.1, armour: 4, spirit: 1, xp: 3, weak: true, token: 1,
    attack: { range: 2.1, shape: 'cone', r: 2.4, arc: 1.5, wind: 0.55, rec: 0.6, cd: 1.1, dmg: 12, knock: 4, status: ['chill', 2] } },

  // ---------------- 6  Slagworks ----------------
  ladle: { zone: 6, role: 'ranged', trick: 'limbs lag: the ladle arm swings a beat late', name: 'Ladle Walker', brain: 'keep', body: 'ladle', hp: 56, r: 0.6, speed: 2.6, mass: 2, armour: 8, spirit: 2, xp: 8, token: 0, keep: 7,
    attack: { range: 10, shape: 'line', len: 6, w: 1.6, wind: 1.0, rec: 0.7, cd: 3, dmg: 13, knock: 3, status: ['burn', 5],
      act(W, e, a) { const y = to(W, e); for (let i = 0; i < 3; i++) { const d = 3 + i * 2.2; foe(W, e, { shape: 'circle', x: e.x + Math.sin(y) * d, z: e.z + Math.cos(y) * d, r: 1.3, wind: a.wind + i * 0.12, dmg: a.dmg, knock: a.knock, status: a.status, pool: { live: 3, dps: 7, fx: 'fire' }, lob: 'ember', from: { x: e.x, z: e.z } }); } } } },
  belt: { zone: 6, scale: 1.3, role: 'swarmer', trick: 'moves on a grid of conveyor lines, never diagonally', name: 'Belt Crawler', brain: 'belt', body: 'belt', hp: 18, r: 0.42, speed: 5, mass: 0.7, spirit: 0.7, xp: 2, weak: true, token: 1, pack: 3,
    attack: { range: 1.7, shape: 'circle', r: 1.5, fwd: 0.6, wind: 0.45, rec: 0.5, cd: 1.2, dmg: 10, knock: 3, status: ['burn', 2] } },
  crane: { zone: 6, role: 'trickster', trick: 'walks backwards, reels you in on a hook', name: 'Hook Crane', brain: 'backwards', body: 'crane', hp: 60, r: 0.65, speed: 2.8, mass: 2.4, armour: 8, spirit: 2.4, xp: 9, token: 1,
    attack: { range: 9.5, shape: 'line', len: 10, w: 1, wind: 0.8, rec: 0.9, cd: 2.6, dmg: 12, knock: -15,
      after(W, e) { foe(W, e, { shape: 'circle', x: e.x, z: e.z, r: 2.4, wind: 0.65, dmg: 16, knock: 10 }); } } },
  slag: { zone: 6, role: 'tank', trick: 'scale-pops: swells white-hot before it bursts', name: 'Slag Golem', brain: 'pop', body: 'slag', hp: 190, r: 1.0, speed: 1.8, mass: 4.5, armour: 18, spirit: 4.5, xp: 16, token: 2,
    attack: { range: 2.9, shape: 'circle', r: 3, wind: 1.0, rec: 1.0, cd: 1.8, dmg: 24, knock: 12, shake: 0.4,
      act(W, e, a) { const k = e.size || 1; foe(W, e, { shape: 'circle', x: e.x, z: e.z, r: a.r * k, wind: a.wind, dmg: a.dmg * (0.8 + 0.3 * k), knock: a.knock, shake: a.shake, status: ['burn', 4], pool: k > 1.2 ? { live: 3, dps: 8, fx: 'fire' } : undefined }); } } },
  swift6: { zone: 6, role: 'melee', trick: 'mutated Swift: its dash is a line of fire', mutant: 'swift', name: 'Slag Swift', brain: 'blink', body: 'swift6', hp: 22, r: 0.42, speed: 5.6, mass: 0.7, armour: 4, spirit: 1, xp: 4, weak: true, token: 1,
    attack: { range: 4.4, shape: 'line', len: 5.2, w: 0.95, wind: 0.5, rec: 0.75, cd: 1.8, dmg: 12, knock: 4, dash: true, status: ['burn', 3],
      after(W, e, a) { for (let i = 1; i < 4; i++) foe(W, e, { shape: 'circle', x: e.x - Math.sin(e.yaw) * a.len * i / 4, z: e.z - Math.cos(e.yaw) * a.len * i / 4, r: 0.9, live: 2.4, dps: 6, fx: 'fire', quiet: true }); } } },

  // ---------------- 7  Saint Vesper's ----------------
  chair: { zone: 7, role: 'melee', trick: 'rolls only while you look away', name: 'Empty Wheelchair', brain: 'unseen', body: 'chair', hp: 48, r: 0.55, speed: 7, mass: 1.6, armour: 6, spirit: 2, xp: 8, token: 1,
    attack: { range: 4.2, shape: 'line', len: 5, w: 1.2, wind: 0.45, rec: 0.9, cd: 1.6, dmg: 18, knock: 9, dash: true } },
  acolyte: { zone: 7, role: 'support', trick: 'frame-skips like candlelight; mends its congregation', name: 'Candle Acolyte', brain: 'keep', body: 'acolyte', hp: 44, r: 0.5, speed: 2.8, mass: 1.2, spirit: 2, xp: 8, token: 0, keep: 7.5,
    attack: { range: 10, shape: 'circle', r: 1.8, lob: true, lead: 0.3, wind: 1.0, rec: 0.6, cd: 2.8, dmg: 12, knock: 3, status: ['burn', 3], pool: { live: 3, dps: 6, fx: 'wax' } },
    tick(W, e) { if ((e.mend = (e.mend || 3) - W.dt) > 0) return; e.mend = 3.2; let n = 0; for (const f of W.S.foes) if (f !== e && f.hp > 0 && !f.boss && f.hp < f.maxHp && Math.hypot(f.x - e.x, f.z - e.z) < 6.5) { f.hp = Math.min(f.maxHp, f.hp + f.maxHp * 0.12); n++; } if (n) W.emit({ t: 'mend', id: e.id, x: e.x, z: e.z, r: 6.5 }); } },
  choir: { zone: 7, scale: 1.3, role: 'swarmer', trick: 'z-fighting duplicates: two children sewn into one place', name: 'Stitched Choir', brain: 'lurch', body: 'choir', hp: 22, r: 0.42, speed: 3.4, mass: 0.8, spirit: 0.8, xp: 3, weak: true, token: 1, pack: 2,
    attack: { range: 2.6, shape: 'ring', r: 0.6, w: 0.9, wind: 0.6, rec: 0.6, cd: 1.6, dmg: 11, knock: 4,
      act(W, e, a) { foe(W, e, { shape: 'circle', x: e.x, z: e.z, r: 3.2, wind: a.wind, dmg: 0 }); },
      after(W, e, a) { foe(W, e, { shape: 'ring', x: e.x, z: e.z, r: a.r, w: a.w, grow: 6, live: 0.5, dmg: a.dmg, knock: a.knock }); } } },
  glass: { zone: 7, role: 'area denial', trick: 'moves on a diagonal grid of lead lines', name: 'Stained Saint', brain: 'diag', body: 'glass', hp: 64, r: 0.62, speed: 4.4, mass: 2.2, armour: 10, spirit: 2.5, xp: 10, token: 1,
    attack: { range: 4.6, shape: 'cross', len: 5.4, w: 1.4, wind: 0.85, rec: 0.7, cd: 2.2, dmg: 18, knock: 7,
      act(W, e, a) { foe(W, e, { shape: 'cross', x: e.x, z: e.z, yaw: 0.785, len: a.len, w: a.w, wind: a.wind, dmg: a.dmg, knock: a.knock }); } } },
  brute7: { zone: 7, role: 'tank', trick: 'mutated Brute: two sewn together; stomps, then charges', mutant: 'brute', name: 'Stitched Brute', brain: 'stomp', body: 'brute7', hp: 160, r: 1.0, speed: 2.1, mass: 4.2, armour: 16, spirit: 4, xp: 15, token: 2,
    attack: { range: 6, shape: 'circle', r: 2.7, fwd: 1.5, wind: 0.9, rec: 0.9, cd: 1.6, dmg: 24, knock: 12, shake: 0.35,
      act(W, e, a) { const d = Math.hypot(W.tx - e.x, W.tz - e.z); e.rush = d > 3 && !e.rush; if (e.rush) { foe(W, e, { shape: 'line', x: e.x, z: e.z, yaw: e.yaw, len: 8, w: 2.2, wind: a.wind, dmg: a.dmg, knock: a.knock, shake: a.shake }); e.dashTo = 7.4; } else foe(W, e, { shape: 'circle', ...ahead(e, a.fwd), r: a.r, wind: a.wind, dmg: a.dmg, knock: a.knock, shake: a.shake }); },
      after(W, e) { if (e.rush) W.hop(e, e.yaw, e.dashTo, true); } } },

  // ---------------- 8  The Carnival That Stayed ----------------
  balloon: { zone: 8, role: 'swarmer', trick: 'scale-pops bigger every second until it bursts', name: 'Balloon Thing', brain: 'inflate', body: 'balloon', hp: 16, r: 0.45, speed: 3.4, mass: 0.4, spirit: 0.7, xp: 2, weak: true, token: 0, pack: 2,
    attack: { range: 1.6, shape: 'circle', r: 2.6, wind: 0.7, rec: 0.1, cd: 0.5, dmg: 20, knock: 10, shake: 0.3,
      act(W, e, a) { foe(W, e, { shape: 'circle', x: e.x, z: e.z, r: a.r * (e.size || 1), wind: a.wind, dmg: a.dmg, knock: a.knock, shake: a.shake }); },
      after(W, e) { W.killFoe(e, { el: 'pop' }); } } },
  mirror: { zone: 8, role: 'trickster', trick: 'z-fighting duplicates: two reflections fake every blow', name: 'Mirror Man', brain: 'lurch', body: 'mirror', hp: 58, r: 0.5, speed: 3.2, mass: 1.3, spirit: 2.5, xp: 9, token: 1,
    attack: { range: 2.2, shape: 'cone', r: 2.6, arc: 1.6, wind: 0.6, rec: 0.6, cd: 1.3, dmg: 17, knock: 5 },
    spawn(W, e) { for (const s of [1, -1]) { const f = W.spawnFoe('reflection', e.x, e.z, { pop: true }); if (f) { f.by = e.id; f.side = s; } } } },
  reflection: { zone: 8, role: 'decoy', trick: 'mirrors the Mirror Man across you; its blows are empty', name: 'Reflection', brain: 'reflect', body: 'mirror', hp: 6, r: 0.5, speed: 3.2, mass: 0.6, spirit: 0.2, xp: 0.5, weak: true, token: 0, helper: true,
    attack: { range: 2.2, shape: 'cone', r: 2.6, arc: 1.6, wind: 0.6, rec: 0.6, cd: 1.3, dmg: 0, knock: 0 } },
  horse: { zone: 8, role: 'melee', trick: 'circles you on its pole, bobbing; cuts in', name: 'Carousel Horse', brain: 'orbit', body: 'horse', hp: 62, r: 0.62, speed: 5.2, mass: 2, armour: 8, spirit: 2.5, xp: 10, token: 1,
    attack: { range: 6.5, shape: 'line', len: 7.5, w: 1.4, wind: 0.6, rec: 0.6, cd: 2.2, dmg: 19, knock: 9, dash: true } },
  popcorn: { zone: 8, role: 'area denial', trick: 'teleport-stutter; scatters burning kernels', name: 'Popcorn Cart', brain: 'stutter', body: 'popcorn', hp: 54, r: 0.6, speed: 2.4, mass: 2, armour: 6, spirit: 2.4, xp: 9, token: 0, keep: 7,
    attack: { range: 11, shape: 'circle', r: 1.2, wind: 1.0, rec: 0.6, cd: 3, dmg: 12, knock: 3,
      act(W, e, a) { for (let i = 0; i < 6; i++) { const p = around(W, i ? 3.6 : 0.4); foe(W, e, { shape: 'circle', ...p, r: a.r, wind: a.wind + i * 0.08, dmg: a.dmg, knock: a.knock, lob: 'ember', from: { x: e.x, z: e.z }, status: ['burn', 2] }); } } } },
  anomaly8: { zone: 8, role: 'trickster', trick: 'mutated Anomaly: grins, and when hit it is behind you', mutant: 'anomaly', name: 'Grinning Anomaly', brain: 'lurch', body: 'anomaly8', hp: 36, r: 0.5, speed: 3.1, mass: 1.1, spirit: 1.2, xp: 3, weak: true, token: 1,
    attack: { range: 2.0, shape: 'cone', r: 2.5, arc: 1.7, wind: 0.5, rec: 0.6, cd: 1.0, dmg: 13, knock: 4 },
    hurt(W, e) { if (e.hp > 0 && e.act === 'move' && W.R.chance(0.28)) W.place(e, W.P.x - Math.sin(W.P.yaw) * 1.9, W.P.z - Math.cos(W.P.yaw) * 1.9); } },

  // Ringmaster Nobody's: the clowns from his car, and his shadows (only ever placed by js/data/lieutenantsC.js).
  clown: { zone: 8, role: 'swarmer', trick: 'honks, then lunges with a cream pie', mutant: 'anomaly', name: 'Clown', brain: 'lurch', body: 'clown', hp: 30, r: 0.5, speed: 3.6, mass: 1, spirit: 1, xp: 3, weak: true, token: 1,
    attack: { range: 2.2, shape: 'cone', r: 2.4, arc: 1.4, wind: 0.55, rec: 0.6, cd: 1.2, dmg: 12, knock: 6 } },
  nshadow: { zone: 8, role: 'decoy', trick: 'a shadow on the floor; one of them is really him', name: 'Shadow of Nobody', brain: 'reflect', body: 'nshadow', hp: 10, r: 1.15, speed: 0, mass: 99, spirit: 0, xp: 0, weak: true, token: 0, helper: true,
    attack: { range: 0, shape: 'circle', r: 1, wind: 1, rec: 1, cd: 99, dmg: 0, knock: 0 } },

  // ---------------- 9  Inverted Heights ----------------
  clerk: { zone: 9, scale: 1.25, role: 'ranged', trick: 'rewinds along its own path after every throw', name: 'Audit Clerk', brain: 'keep', body: 'clerk', hp: 48, r: 0.48, speed: 3, mass: 1.2, armour: 6, spirit: 2, xp: 8, token: 0, keep: 7, rewind: true,
    attack: { range: 11, shape: 'line', len: 11, w: 0.7, wind: 0.7, rec: 0.3, cd: 2.4, dmg: 14,
      act(W, e, a) { e.aimY = to(W, e); for (const s of [-0.18, 0.18]) foe(W, e, { shape: 'line', x: e.x, z: e.z, yaw: e.aimY + s, len: a.len, w: a.w, wind: a.wind, dmg: 0 }); },
      after(W, e, a) { for (const s of [-0.18, 0.18]) W.shoot({ team: 'foe', kind: 'paper', x: e.x, z: e.z, yaw: e.aimY + s, speed: 13, life: 0.9, r: 0.35, dmg: a.dmg * W.foeDmg(e), owner: e, name: e.kind, status: ['bleed', 1], knock: 2 }); e.rw = 0.9; } } },
  slab: { zone: 9, role: 'area denial', trick: 'moves like a rook: long straight lines, then stops', name: 'Falling Slab', brain: 'rook', body: 'slab', hp: 90, r: 0.8, speed: 7, mass: 3.5, armour: 16, spirit: 3, xp: 12, token: 1,
    attack: { range: 12, shape: 'circle', r: 2.4, lob: 'slab', wind: 1.15, rec: 0.6, cd: 3, dmg: 22, knock: 10, shake: 0.4,
      act(W, e, a) { for (let i = 0; i < 2; i++) { const p = i ? around(W, 3) : { x: W.tx + W.P.vx * 0.5, z: W.tz + W.P.vz * 0.5 }; foe(W, e, { shape: 'circle', ...p, r: a.r, wind: a.wind + i * 0.35, dmg: a.dmg, knock: a.knock, shake: a.shake, lob: 'slab' }); } } } },
  paper: { zone: 9, scale: 1.25, role: 'swarmer', trick: 'frame-skips like a flipbook; cuts', name: 'Paper Storm', brain: 'skip', body: 'paper', hp: 12, r: 0.36, speed: 6, mass: 0.3, spirit: 0.5, xp: 2, weak: true, token: 1, pack: 4,
    attack: { range: 2.6, shape: 'line', len: 3, w: 0.7, wind: 0.36, rec: 0.6, cd: 1.4, dmg: 7, knock: 1, dash: true, status: ['bleed', 1] } },
  hanged: { zone: 9, role: 'melee', trick: 'walks upside down on a ceiling that is not there; falls on you', name: 'Hanging Man', brain: 'claw', body: 'hanged', hp: 58, r: 0.5, speed: 4.4, mass: 1.6, armour: 6, spirit: 2.4, xp: 9, token: 1,
    attack: { range: 1.3, shape: 'circle', r: 2.1, wind: 0.75, rec: 1.2, cd: 2, dmg: 21, knock: 9, shake: 0.3,
      act(W, e, a) { foe(W, e, { shape: 'circle', x: W.tx, z: W.tz, r: a.r, wind: a.wind, dmg: a.dmg, knock: a.knock, shake: a.shake }); e.dropX = W.tx; e.dropZ = W.tz; },
      after(W, e) { e.x = e.px = e.dropX; e.z = e.pz = e.dropZ; e.up = false; e.ghost = false; e.downT = 1.6; } } },
  swift9: { zone: 9, role: 'ranged', trick: 'mutated Swift: its blades fall from above', mutant: 'swift', name: 'Inverted Swift', brain: 'blink', body: 'swift9', hp: 24, r: 0.42, speed: 5.4, mass: 0.7, armour: 4, spirit: 1.1, xp: 4, weak: true, token: 1, keep: 5,
    attack: { range: 8, shape: 'circle', r: 1.3, wind: 0.85, rec: 0.6, cd: 2.2, dmg: 13, knock: 5,
      act(W, e, a) { for (let i = 0; i < 3; i++) { const p = i ? around(W, 2.6) : { x: W.tx, z: W.tz }; foe(W, e, { shape: 'circle', ...p, r: a.r, wind: a.wind + i * 0.15, dmg: a.dmg, knock: a.knock, lob: 'blade' }); } } } },

  // ---------------- 10  The Folded Throne ----------------
  mimic: { zone: 10, role: 'trickster', trick: 'a chest; moves only while you look away', name: 'Mimic', brain: 'chest', body: 'mimic', hp: 80, r: 0.6, speed: 6.5, mass: 2.2, armour: 12, spirit: 3, xp: 12, token: 1,
    attack: { range: 2.4, shape: 'cone', r: 2.9, arc: 1.6, wind: 0.4, rec: 0.7, cd: 1.1, dmg: 24, knock: 8, status: ['bleed', 2] } },
  folded: { zone: 10, role: 'melee', trick: 'folds flat (scale-pop, z-fighting) and cannot be cut face-on', name: 'Folded Man', brain: 'fold', body: 'folded', hp: 66, r: 0.5, speed: 4, mass: 1.4, armour: 8, spirit: 2.5, xp: 10, token: 1,
    attack: { range: 2.6, shape: 'line', len: 3.4, w: 2.6, wind: 0.55, rec: 0.6, cd: 1.3, dmg: 21, knock: 6 },
    guard(W, e) { if (!e.flat) return 1; const a = Math.atan2(W.P.x - e.x, W.P.z - e.z) - e.yaw; return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 1.2 ? 0.15 : 1; } },
  herald: { zone: 10, role: 'summoner', trick: 'rewinds when hurt; calls anomalies from the other nine', name: 'Throne Herald', brain: 'keep', body: 'herald', hp: 90, r: 0.6, speed: 2.6, mass: 2, armour: 10, spirit: 3.5, xp: 14, token: 0, keep: 8, rewind: true,
    attack: { range: 13, shape: 'circle', r: 1.3, wind: 1.0, rec: 0.8, cd: 4.6, dmg: 0,
      act(W, e, a) { e.seeds = []; for (let i = 0; i < 2; i++) { const p = { x: e.x + Math.sin(e.yaw + (i ? 1.2 : -1.2)) * 2.6, z: e.z + Math.cos(e.yaw + (i ? 1.2 : -1.2)) * 2.6 }; e.seeds.push(p); foe(W, e, { shape: 'circle', ...p, r: a.r, wind: a.wind, dmg: 0 }); } },
      after(W, e) { if (mine(W, e) >= 4) return; const L = ['anomaly2', 'washday', 'flicker', 'puppet', 'commuter', 'belt', 'chair', 'anomaly8', 'paper']; for (const p of e.seeds) { const f = W.spawnFoe(W.R.pick(L), p.x, p.z, { pop: true }); if (f) f.by = e.id; } } },
    hurt(W, e) { if (!e.rwUsed && e.hp < e.maxHp * 0.4) { e.rwUsed = true; e.rw = 2.2; e.rwHeal = true; } } },
  gilt: { zone: 10, role: 'swarmer', trick: 'frame-skips; drinks what it cuts', name: 'Gilded Wretch', brain: 'skip', body: 'gilt', hp: 26, r: 0.42, speed: 5.2, mass: 0.8, armour: 6, spirit: 0.9, xp: 3, weak: true, token: 1, pack: 2,
    attack: { range: 2.2, shape: 'cone', r: 2.3, arc: 1.5, wind: 0.42, rec: 0.5, cd: 1.0, dmg: 13, knock: 3,
      after(W, e) { if (Math.hypot(W.P.x - e.x, W.P.z - e.z) < 2.8) e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.3); } } },
  brute10: { zone: 10, role: 'tank', trick: 'mutated Brute: crowned; every stomp rolls out a ring', mutant: 'brute', name: 'Gilded Brute', brain: 'stomp', body: 'brute10', hp: 170, r: 1.05, speed: 2.1, mass: 4.6, armour: 20, spirit: 4.5, xp: 16, token: 2,
    attack: { range: 2.8, shape: 'circle', r: 2.8, fwd: 1.5, wind: 0.9, rec: 0.9, cd: 1.6, dmg: 26, knock: 12, shake: 0.4,
      after(W, e, a) { const p = ahead(e, a.fwd); foe(W, e, { shape: 'ring', ...p, r: a.r, w: 1, grow: 7.5, live: 0.9, dmg: a.dmg * 0.5, knock: 6 }); } } },

  // ---------------- helpers ----------------
  // What a Haunted elite leaves: it cannot be cut, it drifts after you, and it bursts.
  shade: { zone: 0, role: 'helper', trick: 'cannot be touched; follows, then bursts', name: 'Shade', brain: 'shade', body: 'shade', hp: 1, r: 0.35, speed: 4.6, mass: 0.2, spirit: 0, xp: 0, weak: true, token: 0, helper: true, ghost: true,
    attack: { range: 1.4, shape: 'circle', r: 1.8, wind: 0.75, rec: 0.1, cd: 0.1, dmg: 14, knock: 6,
      after(W, e) { W.killFoe(e, { silent: true }); } } },
};

// The originals return in later dimensions, recoloured and with a twist; this maps an original to its returns.
export const MUTANTS = { anomaly: ['anomaly2', 'anomaly5', 'anomaly8'], swift: ['swift3', 'swift6', 'swift9'], brute: ['brute4', 'brute7', 'brute10'] };

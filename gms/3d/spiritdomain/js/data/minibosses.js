// Mini-bosses of Dimensions 2-10 (the Bailiff is Dimension 1's) and the lieutenant stand-ins. Script shape: js/sim/boss.js.
// Every move is made of hazards with a wind-up, so it shows on the ground and can be dashed.
const T = (W, b) => Math.atan2(W.P.x - b.x, W.P.z - b.z);
const ahead = (b, d, yaw = b.yaw) => ({ x: b.x + Math.sin(yaw) * d, z: b.z + Math.cos(yaw) * d });
const H = (W, b, o) => W.hazard({ team: 'foe', owner: b, name: b.kind, knock: 7, ...o, dmg: (o.dmg || 0) * b.dmg, dps: (o.dps || 0) * W.zd.dmg });
const near = (W, r) => { const a = W.R.range(0, 6.283), d = W.R.range(0, r); return { x: W.P.x + Math.cos(a) * d, z: W.P.z + Math.sin(a) * d }; };
const call = (W, b, kind, n, r = 3) => { if (W.S.foes.length > 40) return; for (let i = 0; i < n; i++) { const a = b.yaw + (i - (n - 1) / 2) * 0.9; W.spawnFoe(kind, b.x + Math.sin(a) * r, b.z + Math.cos(a) * r, { pop: true }); } };
const walk = (k) => (W, b, t) => { if (t > 0.1 && t < 0.5) { b.wx = Math.sin(b.yaw) * k; b.wz = Math.cos(b.yaw) * k; } };

// Shared move makers. Each returns a move { dur, rest?, need?, cues, each? }.
const M = {
  slam: (r, dmg, o = {}) => ({ dur: o.dur || 1.7, need: (W, b, d) => d < r + 2.5, cues: [[0, (W, b) => { b.yaw = T(W, b); b.swing = 2; H(W, b, { shape: 'circle', ...ahead(b, o.fwd ?? 1.6), r, wind: o.wind || 0.85, dmg, knock: 13, shake: 0.45, status: o.status, pool: o.pool }); }]], each: walk(2) }),
  combo: (n, r, dmg) => ({ dur: 0.75 * n + 0.6, need: (W, b, d) => d < 7, cues: Array.from({ length: n }, (_, i) => [i * 0.75, (W, b) => { b.yaw = T(W, b); b.swing = i; H(W, b, { shape: 'circle', ...ahead(b, 1.8), r: i === n - 1 ? r * 1.35 : r, wind: 0.66, dmg: i === n - 1 ? dmg * 1.4 : dmg, knock: i === n - 1 ? 13 : 7, shake: 0.3 }); }]), each(W, b, t) { const k = t % 0.75; if (k > 0.1 && k < 0.45) { b.wx = Math.sin(b.yaw) * 2.4; b.wz = Math.cos(b.yaw) * 2.4; } } }),
  charge: (len, w, dmg, o = {}) => ({ dur: 1.9, rest: 1.3, need: (W, b, d) => d > 3.5, cues: [[0, (W, b) => { b.yaw = T(W, b); H(W, b, { shape: 'line', x: b.x, z: b.z, yaw: b.yaw, len, w, wind: 0.85, dmg, knock: 14, shake: 0.3, status: o.status }); }]],
    each(W, b, t) { if (t > 0.82 && t < 0.82 + len / 22) { b.wx = Math.sin(b.yaw) * 22; b.wz = Math.cos(b.yaw) * 22; if (o.trail && Math.floor(t * 20) % 3 === 0 && W.S.hazards.length < 120) H(W, b, { shape: 'circle', x: b.x, z: b.z, r: 1.1, live: 2.6, dps: 7, fx: o.trail, quiet: true }); } } }),
  pull: (len, dmg, after) => ({ dur: 2.2, need: (W, b, d) => d > 3, cues: [[0, (W, b) => { b.yaw = T(W, b); for (const a of [-0.35, 0, 0.35]) H(W, b, { shape: 'line', x: b.x, z: b.z, yaw: b.yaw + a, len, w: 1, wind: 0.8, dmg, knock: -12, fx: 'chain' }); }], [1.2, (W, b) => { if (after) H(W, b, { shape: 'circle', x: b.x, z: b.z, r: 3.2, wind: 0.6, dmg: after, knock: 12, shake: 0.4 }); }]] }),
  lobs: (n, r, dmg, kind, o = {}) => ({ dur: 0.6 + n * 0.25, turn: 2, cues: Array.from({ length: n }, (_, i) => [0.3 + i * 0.25, (W, b) => { const p = i % 2 ? near(W, o.spread ?? 3.5) : { x: W.P.x + W.P.vx * 0.5, z: W.P.z + W.P.vz * 0.5 }; H(W, b, { shape: 'circle', ...p, r, wind: 1.05, dmg, knock: 6, lob: kind, from: { x: b.x, z: b.z, y: 4 }, status: o.status, pool: o.pool }); }]) }),
  ring: (dmg, grow, o = {}) => ({ dur: 2.2, cues: [[0, (W, b) => { H(W, b, { shape: 'circle', x: b.x, z: b.z, r: 3, wind: 0.9, dmg: dmg * 1.2, knock: 12, shake: 0.5, status: o.status }); }], [0.9, (W, b) => H(W, b, { shape: 'ring', x: b.x, z: b.z, r: 3, w: 1.1, grow, live: 1.2, dmg, knock: 7, status: o.status })]] }),
  cone: (r, arc, dmg, o = {}) => ({ dur: 1.8, need: (W, b, d) => d < r + 1, cues: [[0, (W, b) => { b.yaw = T(W, b); H(W, b, { shape: 'cone', x: b.x, z: b.z, yaw: b.yaw, r, arc, wind: o.wind || 0.9, dmg, knock: o.knock ?? 9, status: o.status }); }]] }),
  volley: (n, spread, dmg, kind, o = {}) => ({ dur: 1.9, cues: [[0, (W, b) => { b.yaw = T(W, b); for (let i = 0; i < n; i++) H(W, b, { shape: 'line', x: b.x, z: b.z, yaw: b.yaw + (i / (n - 1) - 0.5) * spread, len: 12, w: 0.5, wind: 0.85, dmg: 0 }); }],
    [0.85, (W, b) => { for (let i = 0; i < n; i++) W.shoot({ team: 'foe', kind, x: b.x, z: b.z, yaw: b.yaw + (i / (n - 1) - 0.5) * spread, speed: 12, life: 1.3, r: 0.45, dmg: dmg * b.dmg, owner: b, name: b.kind, status: o.status, knock: 3 }); }]] }),
  cross: (n, dmg, o = {}) => ({ dur: 0.9 + n * 0.55, cues: Array.from({ length: n }, (_, i) => [i * 0.55, (W, b) => H(W, b, { shape: 'cross', x: W.P.x, z: W.P.z, yaw: i % 2 ? 0.785 : 0, len: 9, w: 1.6, wind: 0.95, dmg, knock: 7, status: o.status })]) }),
  march: (n, dmg, o = {}) => ({ dur: 0.8 + n * 0.3, cues: [[0, (W, b) => { b.yaw = T(W, b); }], ...Array.from({ length: n }, (_, i) => [0.2 + i * 0.3, (W, b) => H(W, b, { shape: o.shape || 'circle', ...ahead(b, 2.4 + i * 2.2), yaw: b.yaw, r: 1.7, len: 3, w: 3, wind: 0.8, dmg, knock: 8, status: o.status, shake: 0.2 })])] }),
  blink: (dmg) => ({ dur: 1.6, cues: [[0.2, (W, b) => { const x = W.P.x - Math.sin(W.P.yaw) * 3, z = W.P.z - Math.cos(W.P.yaw) * 3; if (W.zone.walkable(x, z, b.r * 0.6)) { W.emit({ t: 'hop', id: b.id, x0: b.x, z0: b.z, x, z }); b.x = b.px = x; b.z = b.pz = z; } b.yaw = T(W, b); H(W, b, { shape: 'cone', x: b.x, z: b.z, yaw: b.yaw, r: 4.4, arc: 1.6, wind: 0.75, dmg, knock: 10 }); }]] }),
  call: (kind, n) => ({ dur: 1.4, rest: 1.2, need: (W) => W.S.foes.length < 16, cues: [[0.6, (W, b) => call(W, b, kind, n)]] }),
  pools: (n, dmg, fx, o = {}) => ({ dur: 1.8, cues: [[0.2, (W, b) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + W.R.range(0, 0.5), d = o.self ? 3.5 : 0, p = o.self ? { x: b.x + Math.cos(a) * d, z: b.z + Math.sin(a) * d } : near(W, 4); H(W, b, { shape: 'circle', ...p, r: 1.7, wind: 0.95, dmg, knock: 4, pool: { live: 4, dps: 6, drag: o.drag, fx }, status: o.status }); } }]] }),
};
const mini = (o, P1, P2) => ({ mini: true, scale: 2.3, intro: 2, death: 2.2, solid: false, stagger: 1.4, enrage: 90, armour: 8, r: 1.4, h: 4.4, speed: 2.6, ...o,
  phases: [{ at: 0.5, rest: 1.2, speed: 1, moves: P1 }, { at: 0, rest: 0.85, speed: 1.25, moves: P2 }] });

export const MINIBOSSES = {
  lockkeeper: mini({ scale: 2.2, zone: 2, name: 'The Lock-Keeper', title: 'Keeps the water where it is', hp: 1180, speed: 2.4,
    moves: { anchor: M.lobs(2, 2.6, 20, 'anchor', { pool: { live: 4, dps: 6, drag: 3.6, fx: 'water' } }), sluice: M.march(5, 16, { shape: 'line' }), reel: M.pull(9, 12, 20), flood: M.pools(4, 10, 'water', { drag: 3.4 }) } },
    [['anchor', 2], ['sluice', 2], ['reel', 2]], [['anchor', 2], ['sluice', 2], ['reel', 2], ['flood', 2]]),
  doorman: mini({ scale: 1.5, zone: 3, name: 'The Doorman', title: 'Not on the list', hp: 1210, armour: 12, r: 1.5,
    moves: { rope: M.pull(9, 13, 0), stomp: M.slam(3.4, 24), strobe: M.blink(20), guests: M.call('flicker', 3) } },
    [['rope', 2], ['stomp', 3], ['strobe', 2]], [['rope', 2], ['stomp', 3], ['strobe', 3], ['guests', 1.5]]),
  topiary: mini({ scale: 1.8, zone: 4, name: 'The Topiary', title: 'Was a lion once, for the children', hp: 1240, r: 1.6, h: 4.8,
    moves: { burst: M.pools(6, 12, 'spore', { self: true, status: ['wither', 1] }), lunge: M.charge(10, 3, 22), seeds: M.lobs(5, 1.7, 14, 'seed', { pool: { live: 3, dps: 5, fx: 'spore' } }), bloom: M.call('puppet', 4) } },
    [['burst', 2], ['lunge', 2], ['seeds', 2]], [['burst', 2], ['lunge', 2], ['seeds', 2], ['bloom', 1.5]]),
  stationmaster: mini({ scale: 2.2, zone: 5, name: 'The Stationmaster', title: 'Your train has been cancelled', hp: 1270, armour: 12, r: 1.4, h: 4.8,
    moves: { whistle: M.cone(8.5, 1.1, 22, { status: ['chill', 3] }), timetable: M.cross(3, 18, { status: ['chill', 1] }), halt: M.ring(16, 8, { status: ['chill', 2] }), board: M.call('commuter', 4) } },
    [['whistle', 2], ['timetable', 2], ['halt', 2]], [['whistle', 2], ['timetable', 3], ['halt', 2], ['board', 1.5]]),
  pourer: mini({ scale: 2.0, zone: 6, name: 'The Pourer', title: 'Fills the moulds', hp: 1300, armour: 16, r: 1.55, h: 4.6, speed: 2.4,
    moves: { pour: M.charge(11, 2.4, 22, { trail: 'fire', status: ['burn', 5] }), hammer: M.slam(3.6, 28, { status: ['burn', 4] }), sparks: M.volley(7, 1.4, 12, 'spark2', { status: ['burn', 2] }), cast: M.pools(5, 12, 'fire', { status: ['burn', 3] }) } },
    [['pour', 2], ['hammer', 3], ['sparks', 2]], [['pour', 2], ['hammer', 3], ['sparks', 2], ['cast', 2]]),
  matron: mini({ scale: 2.1, zone: 7, name: 'The Night Matron', title: 'It is past visiting hours', hp: 1330, r: 1.35, h: 4.8, speed: 2.8,
    moves: { needles: M.volley(5, 0.9, 14, 'needle', { status: ['wither', 1] }), gurney: M.charge(13, 2.4, 24), sedate: M.ring(16, 7.5, { status: ['wither', 2] }), rounds: M.call('chair', 2) } },
    [['needles', 2], ['gurney', 2], ['sedate', 2]], [['needles', 3], ['gurney', 2], ['sedate', 2], ['rounds', 1.5]]),
  strongman: mini({ scale: 1.35, zone: 8, name: 'The Strongman', title: 'Lifts twice his weight in children', hp: 1360, armour: 14, r: 1.6, h: 4.6,
    moves: { barbell: M.combo(3, 2.6, 20), cannon: M.lobs(3, 2.8, 22, 'cannon'), flex: M.call('balloon', 4), dash: M.charge(11, 3, 24) } },
    [['barbell', 3], ['cannon', 2], ['dash', 2]], [['barbell', 3], ['cannon', 2], ['dash', 2], ['flex', 2]]),
  notary: mini({ scale: 2.2, zone: 9, name: 'The Notary', title: 'Witnessed, sealed, and folded', hp: 1390, armour: 12, r: 1.35, h: 5, speed: 2.8,
    moves: { stamp: M.march(5, 20), shred: M.cone(6, 1.4, 20, { status: ['bleed', 2] }), sign: M.cross(2, 22), copies: M.call('paper', 5) } },
    [['stamp', 3], ['shred', 2], ['sign', 2]], [['stamp', 3], ['shred', 2], ['sign', 2], ['copies', 1.5]]),
  usher: mini({ scale: 1.9, zone: 10, name: 'The Usher', title: 'Shows you to your seat', hp: 1420, armour: 16, r: 1.45, h: 5.2, speed: 2.9,
    moves: { anchor: M.lobs(3, 2.6, 22, 'anchor', { pool: { live: 4, dps: 7, drag: 3.6, fx: 'water' } }), strobe: M.blink(24), timetable: M.cross(3, 20), stamp: M.march(5, 22), cast: M.pools(5, 14, 'fire', { status: ['burn', 3] }) } },
    [['anchor', 2], ['strobe', 2], ['stamp', 2]], [['anchor', 2], ['strobe', 2], ['timetable', 2], ['stamp', 2], ['cast', 2]]),
};

// PLACEHOLDER lieutenants. The zone lanes build the real ones; until then each dimension ends with the Landlord's body and
// script under the lieutenant's name, standing in his dimension's coloured light (js/render/bestiary/view.js). Replace the entry, keep the id `lt<N>`.
export const LIEUTENANTS = { 2: ['Mother Undertow', 'The Drowned Quarter'], 3: ['DJ Flatline', 'Neon Mortuary'], 4: ['The Gardener', 'The Overgrowth'], 5: ['The 00:00', 'Last Platform'],
  6: ['Foreman Crucible', 'Slagworks'], 7: ['Sister Suture', 'Saint Vesper\'s'], 8: ['Ringmaster Nobody', 'The Carnival That Stayed'], 9: ['The Auditor', 'Inverted Heights'], 10: ['Cho\'roch', 'The Folded Throne'] };
export function standIns(landlord) {
  const out = {}; for (const z in LIEUTENANTS) { const [name, place] = LIEUTENANTS[z]; out['lt' + z] = { ...landlord, name, title: `Lieutenant of ${place} (stand-in)`, body: 'landlord', standin: +z, hpK: 0.6 }; }
  return out;
}

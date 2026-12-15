import { LT_LINE } from './story.js';
import { MINIBOSSES, standIns } from './minibosses.js';
import { LIEUTENANTS_A } from './lieutenants.js';
import { LIEUTENANTS_B } from './lieutenantsB.js';
import { LIEUTENANTS_C } from './lieutenantsC.js';
import { CHOROCH, MIMIC } from './choroch.js';
import { secretBosses } from './secretbosses.js';
// Boss scripts for js/sim/boss.js. Every attack is a hazard with a wind-up, so it shows on the ground and can be dashed.
const T = (W, b) => Math.atan2(W.P.x - b.x, W.P.z - b.z);
const ahead = (b, d, yaw = b.yaw) => ({ x: b.x + Math.sin(yaw) * d, z: b.z + Math.cos(yaw) * d });
const toss = (W, b, kind, x, z, wind, dmg, o = {}) => W.hazard({ shape: 'circle', x, z, r: 2.1, wind, dmg: dmg * b.dmg, knock: 8, owner: b, name: b.kind, lob: kind, from: { x: b.x, z: b.z, y: 5 }, shake: 0.25, ...o });

export const BOSSES = {
  bailiff: {
    name: 'The Bailiff', title: 'Here about the arrears', mini: true, hp: 1200, armour: 8, r: 1.35, h: 4.4, speed: 2.6, intro: 2, death: 2.2, solid: false, stagger: 1.4, enrage: 90,
    phases: [{ at: 0.5, rest: 1.25, speed: 1, moves: [['maul', 3], ['rush', 2], ['chain', 2]] }, { at: 0, rest: 0.85, speed: 1.25, moves: [['maul', 3], ['rush', 3], ['chain', 2], ['notice', 2]] }],
    moves: {
      maul: { dur: 2.5, need: (W, b, d) => d < 7, cues: [0, 0.75, 1.5].map((t, i) => [t, (W, b) => { b.yaw = T(W, b); b.swing = i; const p = ahead(b, i === 2 ? 2 : 1.8); W.hazard({ shape: 'circle', ...p, r: i === 2 ? 3.6 : 2.5, wind: 0.68, dmg: (i === 2 ? 24 : 17) * b.dmg, knock: i === 2 ? 14 : 7, owner: b, name: b.kind, shake: 0.35 }); }]),
        each(W, b, t) { const k = t % 0.75; if (k > 0.1 && k < 0.45) { b.wx = Math.sin(b.yaw) * 2.4; b.wz = Math.cos(b.yaw) * 2.4; } } },
      rush: { dur: 1.9, rest: 1.3, need: (W, b, d) => d > 3.5, cues: [[0, (W, b) => { b.yaw = T(W, b); W.hazard({ shape: 'line', x: b.x, z: b.z, yaw: b.yaw, len: 11, w: 3, wind: 0.85, dmg: 22 * b.dmg, knock: 14, owner: b, name: b.kind, shake: 0.3 }); }]],
        each(W, b, t) { if (t > 0.82 && t < 1.32) { b.wx = Math.sin(b.yaw) * 22; b.wz = Math.cos(b.yaw) * 22; } } },
      chain: { dur: 1.7, need: (W, b, d) => d > 3, cues: [[0, (W, b) => { b.yaw = T(W, b); for (const a of [-0.42, 0, 0.42]) W.hazard({ shape: 'line', x: b.x, z: b.z, yaw: b.yaw + a, len: 10, w: 1, wind: 0.8, dmg: 14 * b.dmg, knock: -9, owner: b, name: b.kind, fx: 'chain' }); }]] },
      notice: { dur: 1.3, cues: [[0.5, (W, b) => { for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.8; W.spawnFoe(i % 2 ? 'swift' : 'anomaly', b.x + Math.cos(a) * 2.6, b.z + Math.sin(a) * 2.6, { pop: true }); } }]] },
    },
  },

  landlord: {
    name: 'The Landlord', title: 'Lieutenant of Ashfall Row', obj: 'Serve notice on the Landlord', phaseLines: ['', 'The roof is coming off', 'Nothing left but walls'], hp: 14000, armour: 10, r: 3.1, h: 9, speed: 2.1, drop: true, arena: true, flat: true, intro: 3.6, death: 4.8, stagger: 2.2, enrage: 150,
    phases: [
      { at: 0.67, rest: 1.35, speed: 1, moves: [['stomp', 3], ['furniture', 3], ['evict', 2], ['door', 2]] },
      { at: 0.34, rest: 1.05, speed: 1.2, moves: [['stomp2', 3], ['furniture', 2], ['evict', 2], ['door', 2], ['charge', 3]] },
      { at: 0, rest: 0.75, speed: 1.4, moves: [['stomp2', 3], ['furniture2', 2], ['evict', 1.4], ['door', 2], ['charge', 3], ['chimney', 3]] }],
    moves: {
      stomp: { dur: 2.3, cues: [[0, (W, b) => { b.foot = 1 - (b.foot || 0); W.hazard({ shape: 'circle', ...ahead(b, 1.4), r: 5, wind: 1.05, dmg: 24 * b.dmg, knock: 15, owner: b, name: b.kind, shake: 0.8 }); }],
        [1.05, (W, b) => W.hazard({ shape: 'ring', ...ahead(b, 1.4), r: 5, w: 1.1, grow: 9.5, live: 1.25, dmg: 14 * b.dmg, knock: 7, name: b.kind })]] },
      stomp2: { dur: 3.3, cues: [0, 1.05].flatMap((t0) => [[t0, (W, b) => { b.yaw = T(W, b); b.foot = 1 - (b.foot || 0); W.hazard({ shape: 'circle', ...ahead(b, 1.4), r: 5, wind: 0.95, dmg: 24 * b.dmg, knock: 15, owner: b, name: b.kind, shake: 0.8 }); }],
        [t0 + 0.95, (W, b) => W.hazard({ shape: 'ring', ...ahead(b, 1.4), r: 5, w: 1.1, grow: 10.5, live: 1.25, dmg: 14 * b.dmg, knock: 7, name: b.kind })]]).sort((a, c) => a[0] - c[0]) },
      furniture: { dur: 2.7, turn: 2, cues: [0.35, 0.75, 1.15, 1.55].map((t, i) => [t, (W, b) => toss(W, b, ['sofa', 'tub', 'drawers', 'telly'][i], W.P.x + W.P.vx * 0.55 * (i % 2) + W.R.range(-1, 1), W.P.z + W.P.vz * 0.55 * (i % 2) + W.R.range(-1, 1), 1.05, 18)]) },
      furniture2: { dur: 2.9, turn: 2, cues: [0.3, 0.6, 0.9, 1.2, 1.5, 1.8, 2.1].map((t, i) => [t, (W, b) => toss(W, b, ['sofa', 'tub', 'drawers', 'telly'][i % 4], W.P.x + W.P.vx * 0.6 * (i % 2) + W.R.range(-2, 2), W.P.z + W.P.vz * 0.6 * (i % 2) + W.R.range(-2, 2), 1, 18, i % 3 === 2 ? { pool: { live: 3, dps: 8 } } : {})]) },
      evict: { dur: 1.9, rest: 1.2, need: (W) => W.S.foes.length < 14, cues: [[0.7, (W, b) => { const n = 3 + b.phase, kinds = ['anomaly', 'swift', 'anomaly', 'stoker', 'swift']; for (let i = 0; i < n; i++) { const a = b.yaw + (i - (n - 1) / 2) * 0.55, p = ahead(b, 6.5, a); W.spawnFoe(kinds[i], p.x, p.z, { pop: true, from: { x: b.x + Math.sin(b.yaw) * 2, z: b.z + Math.cos(b.yaw) * 2, y: 5.2 } }); } }]] },
      door: { dur: 4.2, rest: 0.8, cues: [[0, (W, b) => { b.yaw = T(W, b); b.open = false; W.hazard({ shape: 'cone', x: b.x, z: b.z, yaw: b.yaw, r: 9.5, arc: 1.15, wind: 1.75, dmg: 34 * b.dmg, knock: 20, owner: b, name: b.kind, shake: 0.7 }); }], [0.35, (W) => { W.emit({ t: 'inhale', on: true }); }], [1.75, (W, b) => { W.pull = null; W.emit({ t: 'inhale', on: false }); W.emit({ t: 'doorSlam', x: b.x, z: b.z, yaw: b.yaw }); b.open = true; }]],
        each(W, b, t) { if (t < 0.35 || t > 1.7) return; const dx = b.x - W.P.x, dz = b.z - W.P.z, d = Math.hypot(dx, dz) || 1, a = Math.atan2(-dx, -dz) - b.yaw; W.pull = d < 12 && Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.75 ? { x: dx / d * 4.4, z: dz / d * 4.4 } : null; } },
      charge: { dur: 2.6, rest: 1.25, cues: [[0, (W, b) => { b.yaw = T(W, b); W.hazard({ shape: 'line', x: b.x, z: b.z, yaw: b.yaw, len: 17, w: 6, wind: 1.05, dmg: 26 * b.dmg, knock: 18, owner: b, name: b.kind, shake: 0.6 }); }]],
        each(W, b, t) { if (t > 1 && t < 1.7) { b.wx = Math.sin(b.yaw) * 19; b.wz = Math.cos(b.yaw) * 19; } } },
      chimney: { dur: 3.6, rest: 0.7, turn: 1, cues: Array.from({ length: 12 }, (_, i) => [0.4 + i * 0.22, (W, b) => { const a = W.R.range(0, 6.283), d = i % 3 === 0 ? 0 : W.R.range(1.5, 7); toss(W, b, 'ember', W.P.x + Math.cos(a) * d, W.P.z + Math.sin(a) * d, 1.15, 13, { r: 1.6, knock: 3, status: ['burn', 4], pool: { live: 2.6, dps: 7 }, shake: 0.08 }); }]) },
    },
    onPhase(W, b) { for (let i = 0; i < 5; i++) { const a = i * 1.2566 + W.R.range(0, 0.6), d = 6 + W.R.range(0, 2.5); toss(W, b, 'bricks', b.x + Math.cos(a) * d, b.z + Math.sin(a) * d, 1.2, 12, { r: 1.7 }); } },
  },
};
Object.assign(BOSSES, MINIBOSSES, standIns(BOSSES.landlord), LIEUTENANTS_A, LIEUTENANTS_B, LIEUTENANTS_C, CHOROCH, MIMIC);
BOSSES.bailiff.zone = 1;
BOSSES.landlord.line ??= LT_LINE.landlord;
Object.assign(BOSSES, secretBosses(BOSSES));

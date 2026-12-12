import { ANOMALIES } from './anomalies.js';
import { ELITES2 } from './elites.js';

// Anomalies as data. `brain` names a movement function in js/sim/brains.js; `attack` is one telegraphed strike (a hazard
// spec, see js/sim/combat.js) that starts inside `range`. hp/dmg are Dimension 1 values; zones scale them.
// body/parts/look belong to the renderer (js/render/foes.js) and are looked up by `body`.
export const FOES = {
  anomaly: { name: 'Anomaly', brain: 'lurch', body: 'anomaly', hp: 25, r: 0.5, speed: 2.9, mass: 1, spirit: 1, xp: 3, weak: true, token: 1,
    attack: { range: 1.9, shape: 'cone', r: 2.3, arc: 1.5, wind: 0.62, rec: 0.6, cd: 1.1, dmg: 11, knock: 5 } },
  swift: { name: 'Swift Anomaly', brain: 'blink', body: 'swift', hp: 17, r: 0.42, speed: 5.4, mass: 0.7, spirit: 1, xp: 4, weak: true, token: 1,
    attack: { range: 4.4, shape: 'line', len: 5.2, w: 0.95, wind: 0.5, rec: 0.75, cd: 1.7, dmg: 12, knock: 4, dash: true } },
  brute: { name: 'Brute Anomaly', brain: 'stomp', body: 'brute', hp: 125, r: 1.0, speed: 1.9, mass: 4, armour: 12, spirit: 4, xp: 14, token: 2,
    attack: { range: 2.7, shape: 'circle', r: 2.7, fwd: 1.5, wind: 0.95, rec: 0.95, cd: 1.6, dmg: 24, knock: 12, shake: 0.35 } },
  lodger: { name: 'The Lodger', brain: 'unseen', body: 'lodger', hp: 46, r: 0.5, speed: 7.2, mass: 1.4, spirit: 2, xp: 8, token: 0,
    attack: { range: 1.7, shape: 'circle', r: 1.9, wind: 0.5, rec: 1.1, cd: 1.5, dmg: 18, knock: 6, status: ['wither', 1] } },
  stoker: { name: 'Stoker', brain: 'backwards', body: 'stoker', hp: 34, r: 0.55, speed: 2.7, mass: 1.3, spirit: 2, xp: 7, token: 0,
    attack: { range: 10.5, shape: 'circle', r: 1.7, lob: true, lead: 0.4, wind: 1.05, rec: 0.6, cd: 2.9, dmg: 13, knock: 3, status: ['burn', 4], pool: { live: 3.2, dps: 7 } } },
  floorplan: { name: 'Floorplan', brain: 'grid', body: 'floorplan', hp: 52, r: 0.62, speed: 4.6, mass: 2.2, armour: 6, spirit: 2, xp: 9, token: 1,
    attack: { range: 4.2, shape: 'cross', len: 4.6, w: 1.5, wind: 0.8, rec: 0.7, cd: 2.2, dmg: 17, knock: 7, snap: true } },
  // what a Splitting elite leaves behind
  scrap: { name: 'Scrap', brain: 'lurch', body: 'anomaly', scale: 0.62, hp: 9, r: 0.34, speed: 4.2, mass: 0.5, spirit: 0.3, xp: 1, weak: true, token: 1,
    attack: { range: 1.3, shape: 'cone', r: 1.6, arc: 1.5, wind: 0.5, rec: 0.5, cd: 1, dmg: 6, knock: 2 } },
};

// Elite modifiers. Hooks run inside the sim: spawn / tick / hurt / strike / death, each (W, e).
export const ELITES = {
  glitched: { name: 'Glitched', color: 'ff4fd8', hp: 2.4, dmg: 1.15, speed: 1.1,
    tick(W, e) { if ((e.eliteT -= W.dt) <= 0 && e.act === 'move') { e.eliteT = W.R.range(1.3, 2.4); W.hop(e, W.R.range(0, 6.283), W.R.range(1.5, 3.2)); } },
    hurt(W, e) { if (W.R.chance(0.3)) W.hop(e, W.R.range(0, 6.283), 2); } },
  burning: { name: 'Burning', color: 'ff8a30', hp: 2.6, dmg: 1.1, speed: 1,
    tick(W, e) { if ((e.eliteT -= W.dt) <= 0) { e.eliteT = 0.7; W.hazard({ team: 'foe', shape: 'circle', x: e.x, z: e.z, r: 0.95, wind: 0.35, live: 2.2, dps: 7, dmg: 0, fx: 'fire', quiet: true }); } },
    strike(W) { W.afflictPlayer('burn', 5); } },
  splitting: { name: 'Splitting', color: '9dff5a', hp: 2.1, dmg: 1, speed: 1.05,
    death(W, e) { for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.6; W.spawnFoe('scrap', e.x + Math.cos(a) * 0.9, e.z + Math.sin(a) * 0.9, { pop: true }); } } },
};
Object.assign(FOES, ANOMALIES);
Object.assign(ELITES, ELITES2);
for (const k in FOES) FOES[k].zone ??= 1;
// Elites the director may roll in a dimension: the first three from the start, the rest as the dimensions go on.
export const ELITE_ORDER = ['glitched', 'burning', 'splitting', 'heavy', 'mirrored', 'haunted', 'shielded', 'vampiric', 'volatile', 'phasing', 'frenzied', 'commanding', 'echoing', 'rewinding'];
export const elitesFor = (dim) => ELITE_ORDER.slice(0, Math.min(ELITE_ORDER.length, dim === 1 ? 3 : 4 + dim));
const D1 = { anomaly: ['melee', 'lurches: still, then too fast'], swift: ['melee', 'blinks, never walks'], brute: ['tank', 'limbs lag the torso'], lodger: ['trickster', 'moves only while unseen'],
  stoker: ['ranged', 'walks backwards'], floorplan: ['area denial', 'moves on a grid'], scrap: ['helper', 'what Splitting leaves'] };
for (const k in D1) [FOES[k].role, FOES[k].trick] = D1[k];
FOES.scrap.helper = true;

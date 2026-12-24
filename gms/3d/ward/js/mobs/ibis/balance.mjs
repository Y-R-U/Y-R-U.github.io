// node js/mobs/ibis/balance.mjs [runs]: scripted players of tools/game/bots.js against the Emperor and, as a yardstick, against the real brain of the Grill King. No browser.
import { createEmperorBrain } from './brain.js';
import { EMPEROR } from './data.js';
import { createBrain } from '../brain.js';
import { createWorld } from '../../engine/collide.js';
import { TUNE } from '../../game/tuning.js';
const { hypot, atan2, sin, cos, exp, max, min } = Math, DT = 1 / 60, wrap = a => atan2(sin(a), cos(a)), rng = n => () => (n = n * 16807 % 2147483647) / 2147483647;
const SKILL = { new: { react: 0.9, dodge: 0, tap: 0.85, pause: 0.6, heal: 0, spells: 0.03, hop: 0, shield: 0 }, low: { react: 0.60, dodge: 0.12, tap: 0.55, pause: 0.35, heal: 0.25, spells: 0.10, hop: 0, shield: 0 }, mid: { react: 0.38, dodge: 0.55, tap: 0.36, pause: 0.12, heal: 0.45, spells: 0.45, hop: 0.25, shield: 0.3 }, high: { react: 0.24, dodge: 0.90, tap: 0.26, pause: 0.02, heal: 0.60, spells: 0.9, hop: 0.6, shield: 0.8 } };
export function fight(who, skill, level, seed, limit = 240) {
  const S = SKILL[skill], R = rng(seed * 7919 + 13), H = TUNE.hero, T = TUNE.strike, h = { x: 0, z: who === 'king' ? 3 : 4, r: 0.24, safe: false }, most = Math.round(H.health + H.perLevel * (2 * level - 2)); let hp = most, shield = 0, hits = 0, dodged = 0, stuck = 0, chips = 0;
  const hurt = i => { if (h.safe) { dodged++; return; } if (i.push) { const q = i.push * H.pushed; h.x += i.dir.x * q; h.z += i.dir.z * q; } let n = i.amount * H.taken; const k = min(n, shield); shield -= k; n -= k; if (i.venom) n += i.venom * H.venomRate; if (i.amount) hits++; hp -= n; }, world = createWorld([], 10, 10, 0.24);
  let brain, m, hit, up;
  if (who === 'king') { brain = createBrain({ world, seed, out: { attack: hurt } }); m = brain.spawn('king', { x: 0, z: 0, level: 1, seed: seed * 31 }); hit = (n, d, heavy) => brain.hit(m, n, d, { push: heavy ? 1.3 : 0.4 }); up = () => m.up; }
  else { brain = createEmperorBrain({ ring: { x: 0, z: 0, r: 8.4 }, home: { x: 0, z: -6, yaw: 0 }, seed: seed + 3, out: { attack: hurt, event: e => { if (e.type === 'stuck') stuck++; if (e.type === 'chips') chips++; } } }); m = brain.b; brain.begin(); hit = (n, d) => brain.hit(n, d); up = () => m.up; }
  let t = 0, tapAt = 0, combo = 0, comboT = 0, react = null, seen = null, hopT = 9, side = 1, two = 0; const cd = { spark: 0, ice: 0, heal: 0, shield: 0 }, power = 6 + 0.5 * level;
  const near = () => (who === 'king' ? 0.62 : EMPEROR.radius);
  while (t < limit && hp > 0 && up()) {
    t += DT; hopT += DT; h.safe = hopT < TUNE.hop.safe; comboT -= DT; for (const k in cd) cd[k] -= DT; if (m.stage === 2 && !two) two = t; const dx = m.x - h.x, dz = m.z - h.z, d = hypot(dx, dz) || 1, fx = dx / d, fz = dz / d, a = m.attack, phase = m.phase; let mx = 0, mz = 0, busy = false;
    const key = a && phase === 'wind' ? (m.name || '') + (a.wind || '') + Math.round((t - m.t) * 5) : null; if (key && m.t < 0.06 && key !== seen) { seen = key; if (R() < S.dodge) react = { a, at: t + S.react * (0.8 + 0.5 * R()), hop: R() < S.hop }; }
    // bins in the air are seen by their ring on the grass
    let bin = null; if (who !== 'king') for (const q of brain.bins) if (hypot(q.x - h.x, q.z - h.z) < q.r + 0.4 && q.t > S.react && (q.want ??= R() < S.dodge)) bin = q;
    if (bin) { busy = true; const ex = h.x - bin.x, ez = h.z - bin.z, l = hypot(ex, ez) || 1; mx = l > 0.05 ? ex / l : side; mz = ez / l; }
    else if (react && t >= react.at) { if (!m.attack || phase === 'recover' || !phase) react = null; else { busy = true; if (react.hop && react.a !== EMPEROR.attacks.leap) { if ((phase === 'strike' || m.u > 0.8) && hopT > TUNE.hop.cool) { hopT = 0; h.x -= fx * TUNE.hop.far; h.z -= fz * TUNE.hop.far; react = null; } } else if (react.a.shots || react.a.lunge || react.a.arc < 0.7) { mx = -fz * side; mz = fx * side; } else { mx = -fx; mz = -fz; } } } else if (R() < 0.004) side = -side;
    if (!busy) { if (d > near() + 0.24 + 1.25) { mx = fx; mz = fz; } if (S.heal && hp < most * S.heal && cd.heal <= 0) { hp = min(most, hp + 24 + 1.2 * level); cd.heal = 8; } else if (R() < S.shield * DT && a && cd.shield <= 0) { shield = 20 + level; cd.shield = 9; } else if (R() < S.spells * DT * 2.2 && d < 7) { const q = cd.spark <= 0 ? 'spark' : cd.ice <= 0 ? 'ice' : null; if (q) { cd[q] = q === 'spark' ? 1.6 : 2.4; hit((q === 'spark' ? 10 : 12) + 0.6 * level, { x: fx, z: fz }, false); } }
      if (who !== 'king') { const c = brain.court.find(q => q.chips && hypot(q.x - h.x, q.z - h.z) < 1.8); if (c && R() < S.dodge * DT * 3) brain.hitCourtier(c.i); }
      if (t > tapAt && d < near() + 1.75) { const c = T.chain[comboT > 0 ? combo % 3 : 0]; combo = comboT > 0 ? combo + 1 : 1; comboT = T.combo; hit(power * c.k, { x: fx, z: fz }, !!c.heavy); tapAt = t + max(0.30, S.tap * (0.8 + 0.4 * R())) + (R() < 0.2 ? S.pause : 0) + (c.heavy ? T.breath : 0); } }
    const l = hypot(mx, mz); if (l) { h.x += mx / l * 2.9 * DT; h.z += mz / l * 2.9 * DT; } const q = hypot(h.x, h.z); if (q > 9.5) { h.x *= 9.5 / q; h.z *= 9.5 / q; } const gap = near() + 0.3; if (d < gap) { h.x -= fx * (gap - d); h.z -= fz * (gap - d); }
    brain.update(DT, h);
  }
  return { won: !up(), t, hp: 100 * max(0, hp) / most, hits, dodged, stuck, chips, two, left: m.hp };
}
export function table(runs = 60, levels = [1, 5, 8, 10, 14]) { const o = []; for (const who of ['king', 'ibis']) for (const level of levels) for (const skill of Object.keys(SKILL)) { const l = Array.from({ length: runs }, (_, i) => fight(who, skill, level, i + 1)), w = l.filter(r => r.won), mean = (k, q = l) => q.length ? q.reduce((s, r) => s + r[k], 0) / q.length : 0; o.push({ who, level, skill, win: Math.round(100 * w.length / runs), t: +mean('t').toFixed(0), hp: Math.round(mean('hp', w)), hits: +mean('hits').toFixed(1), stuck: +mean('stuck').toFixed(1), chips: +mean('chips').toFixed(1), left: Math.round(100 * mean('left', l.filter(r => !r.won))) }); } return o; }
if (process.argv[1]?.endsWith('balance.mjs')) { const T0 = Date.now(), t = table(+process.argv[2] || 60); console.log('| boss | level | player | won | seconds | health left | hits taken | stuck | chips | left when lost |\n|---|---|---|---|---|---|---|---|---|---|'); for (const r of t) console.log(`| ${r.who === 'king' ? 'Grill King' : 'Emperor'} | ${r.level} | ${r.skill} | ${r.win}% | ${r.t} | ${r.win ? r.hp + '%' : '-'} | ${r.hits} | ${r.stuck} | ${r.chips} | ${r.left}% |`); console.log((Date.now() - T0) / 1000 + ' s'); }

// Lieutenants of Dimensions 2-4: each spawns in its own city, uses every move, goes through every phase, stays finite,
// replays identically from the same seed, and can be killed. Life is cut to 40%: this bot has no boons.   node tools/lt_test.mjs [--v 1]
import { generateZone } from '../js/world/generate.js';
import { createSim } from '../js/sim/sim.js';
import { BOSSES } from '../js/data/bosses.js';
import * as M from '../js/meta/meta.js';
import { band } from './bands.mjs';
const V = process.argv.includes('--v');
let fails = 0; const ok = (c, what, info = '') => { if (!c) fails++; console.log(`${c ? 'ok  ' : 'FAIL'} ${what}${info ? '  (' + info + ')' : ''}`); };

function fight(id, zone, seed, god = true) {
  const s = createSim({ seed, zone: generateZone(zone, seed), dim: zone, stage: 6, god, level: 25, loadout: M.loadout(band(zone, 'normal', seed)) }), S = s.state, o = {}, seen = {}, moves = {}, ph = [];
  S.calm = true; S.player.x = 0; S.player.z = 9; const b = s.W.spawnBoss(id, 5, 6.5); b.hp = b.maxHp *= 0.4; let dig = 0, finite = true, t = 0;
  for (let i = 0; i < 60 * 300 && !seen.bossGone; i++) {
    s.step(s.botInput(o)); t++;
    for (const e of s.drainEvents()) { seen[e.t] = (seen[e.t] || 0) + 1; if (e.t === 'bossMove') moves[e.move] = (moves[e.move] || 0) + 1; if (e.t === 'bossPhase') ph.push(+(t / 60).toFixed(1)); }
    if (!Number.isFinite(b.x + b.z + b.hp + b.y + S.player.x + S.player.z)) finite = false;
    if (i % 30 === 0) dig = (dig * 31 + Math.round(b.x * 100) + Math.round(b.hp) + S.hazards.length) % 1e9;
  }
  return { b, seen, moves, ph, dig, finite, secs: t / 60, S };
}
for (const [id, zone] of [['lt2', 2], ['lt3', 3], ['lt4', 4]]) {
  const def = BOSSES[id], r = fight(id, zone, 4), r2 = fight(id, zone, 4), all = Object.keys(def.moves), used = { ...r.moves };
  for (let k = 5; k < 9 && all.some((m) => !used[m]); k++) for (const [m, n] of Object.entries(fight(id, zone, k).moves)) used[m] = (used[m] || 0) + n;
  const miss = all.filter((m) => !used[m]);
  ok(r.seen.bossIntro === 1 && !def.standin, `${id} ${def.name}: spawns as itself in D${zone}`);
  ok(miss.length === 0, `${id}: every move fires (seed 4 and up)`, miss.length ? 'missing ' + miss : all.map((m) => m + ' ' + used[m]).join(', '));
  ok(r.seen.bossPhase === def.phases.length - 1, `${id}: every phase`, `changes at ${r.ph.join(', ')} s`);
  ok(r.finite && Number.isFinite(r.dig), `${id}: finite`);
  ok(r.dig === r2.dig, `${id}: deterministic`, `${r.dig} / ${r2.dig}`);
  ok(r.seen.bossGone === 1 && r.S.over === 'won', `${id}: can be killed`, `${r.secs.toFixed(0)} s against the god-mode bot`);
  if (id === 'lt3') ok(r.seen.beat > 50 && r.seen.strobe >= 2 && r.seen.bassDrop >= 1, 'lt3: beats, strobes and a bass drop', `${r.seen.beat} beats`);
  if (id === 'lt2') ok(r.seen.tide >= 2 && r.seen.flood >= 1 && !r.S.safe, 'lt2: the tide comes in and goes out', `${r.seen.flood} floods`);
  if (id === 'lt4') ok((r.seen.graft || 0) + (r.seen.graftCall || 0) >= 1, 'lt4: grafts', `${r.seen.graftCall} calls, ${r.seen.graft || 0} grafted`);
  if (V) console.log('   ', JSON.stringify(r.seen));
}
console.log(fails ? `${fails} FAILED` : 'all passed'); process.exit(fails ? 1 : 0);

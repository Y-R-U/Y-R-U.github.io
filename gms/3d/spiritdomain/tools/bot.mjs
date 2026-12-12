// Headless bot batches.  node tools/bot.mjs [--n 20] [--mode player|still|swing|kite|runner|all] [--from 1] [--max 900] [--stage 0] [--level 0] [--v 1]
//   [--zone N] [--band fresh|normal|ascended]   play Dimension N as one of the characters in tools/bands.mjs (default: a fresh one in D1)
import { generateZone } from '../js/world/generate.js';
import { createSim } from '../js/sim/sim.js';
import { createBot } from '../js/sim/bot.js';
import * as M from '../js/meta/meta.js';
import { band } from './bands.mjs';
const A = {}; for (let i = 2; i < process.argv.length; i += 2) A[process.argv[i].slice(2)] = process.argv[i + 1];
const N = +(A.n || 20), MAX = +(A.max || 900), med = (a) => a.length ? a.slice().sort((x, y) => x - y)[a.length >> 1] : 0, f = (v) => (v / 60 | 0) + ':' + String(Math.round(v % 60)).padStart(2, '0');
for (const mode of (A.mode === 'all' ? ['player', 'still', 'swing', 'kite', 'runner'] : [A.mode || 'player'])) {
  const t0 = performance.now(), res = []; if (A.zone || A.band) console.log(`Dimension ${A.zone || 1}, ${A.band || 'normal'} character`);
  for (let s = +(A.from || 1), e = s + N; s < e; s++) {
    const dim = +(A.zone || 1), zone = generateZone(dim, s), L = A.band || dim > 1 ? M.loadout(band(dim, A.band || 'normal', s)) : undefined, sim = createSim({ seed: s, zone, dim, stage: +(A.stage || 0), level: +(A.level || 0), loadout: L }), bot = createBot(sim, { mode, seed: s }), o = {}, S = sim.state; let peak = 0, stops = 0, ticks = 0;
    while (S.time < MAX && !S.over) { const t = S.time; sim.step(bot(o)); sim.drainEvents(); ticks++; if (S.time === t) stops++; peak = Math.max(peak, S.foes.length); if (ticks > MAX * 80) break; }
    const P = S.player, r = { s, win: S.over === 'won', dead: S.over === 'dead', t: S.time, stage: S.stage, level: P.level, cause: S.run.cause, kills: S.kills, boons: S.run.boons.length, peak, st: S.run.stageT, boss: S.run.bossT, hp: P.hp, coins: P.coins }; res.push(r);
    if (A.v) console.log(`  #${s} ${r.win ? 'WIN ' : r.dead ? 'dead' : 'TIME'} ${f(r.t)} stage ${r.stage} boss ${Math.round(r.boss)}s lv ${r.level} kills ${r.kills} boons ${r.boons} peak ${r.peak} ${r.cause} hits:${Object.entries(S.run.by).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => k + ' ' + Math.round(v)).join(', ')}`);
  }
  const wins = res.filter((r) => r.win), dead = res.filter((r) => r.dead), stages = [];
  for (let k = 1; k <= 6; k++) { const d = res.filter((r) => r.st[k] !== undefined).map((r) => r.st[k] - r.st[k - 1]); if (d.length) stages.push(Math.round(med(d))); }
  const by = {}; for (const r of dead) { const k = `${r.cause}@${r.stage}`; by[k] = (by[k] || 0) + 1; }
  console.log(`${mode}: ${wins.length}/${N} win, ${dead.length} dead, ${N - wins.length - dead.length} timed out | win time median ${f(med(wins.map((r) => r.t)))} (${wins.length ? f(Math.min(...wins.map((r) => r.t))) + '-' + f(Math.max(...wins.map((r) => r.t))) : '-'}) | end time median ${f(med(res.map((r) => r.t)))}`);
  console.log(`  stage seconds ${stages.join(' / ')} | boss ${Math.round(med(wins.map((r) => r.boss)))} s | level ${med(res.map((r) => r.level))} | boons ${med(res.map((r) => r.boons))} | kills ${med(res.map((r) => r.kills))} | peak alive ${Math.max(...res.map((r) => r.peak))}`);
  console.log(`  deaths ${JSON.stringify(by)} | ${((performance.now() - t0) / 1000).toFixed(1)} s`);
}

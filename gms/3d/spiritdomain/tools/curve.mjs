// node tools/curve.mjs [--stage 3]   The difficulty curve as ratios, per dimension and character band (tools/bands.mjs).
//   TTK   seconds to kill the average anomaly of that dimension's mix at that stage, swinging non-stop
//   TTD   seconds to die if the average blow of that mix lands once a second (armour and life counted)
//   K/L   TTD / TTK: anomalies you can kill per life. It is the number that should fall dimension by dimension.
//   mini  seconds to kill the dimension's mini-boss
import { generateZone } from '../js/world/generate.js';
import { createSim } from '../js/sim/sim.js';
import { FOES } from '../js/data/foes.js';
import { BOSSES } from '../js/data/bosses.js';
import { ZONES } from '../js/data/zones.js';
import { WEAPONS } from '../js/data/weapons.js';
import { mitigate } from '../js/sim/stats.js';
import * as M from '../js/meta/meta.js';
import { band } from './bands.mjs';
const A = {}; for (let i = 2; i < process.argv.length; i += 2) A[process.argv[i].slice(2)] = process.argv[i + 1];
const stage = +(A.stage ?? 3), Z = generateZone(1, 1), f1 = (v) => v.toFixed(1).padStart(6), f2 = (v) => v.toFixed(2).padStart(6);

function one(dim, kind, seed) {
  const s = createSim({ seed: 1, zone: Z, dim, loadout: M.loadout(band(dim, kind, seed)) }), st = s.W.st, w = WEAPONS[s.state.player.weapon];
  const swing = (w?.combo || []).reduce((a, c) => a + c.wind + c.active + c.recover, 0) / Math.max(1, w?.combo?.length || 1) || 0.45;
  return { lv: s.state.player.level, dps: st.power * (1 + st.crit * (st.critMul - 1)) * (1 + st.domDmg * 0.6) / (swing / st.atkSpeed), hp: st.maxHp, armour: st.armour, taken: st.taken };
}
// gear is rolled, so average the band over a few seeds
function player(dim, kind, n = 8) {
  const all = Array.from({ length: n }, (_, i) => one(dim, kind, i + 1)), avg = (k) => all.reduce((a, p) => a + p[k], 0) / n;
  return { lv: all[0].lv, dps: avg('dps'), hp: avg('hp'), armour: avg('armour'), taken: avg('taken') };
}
function foes(dim) {
  const z = ZONES[dim], mix = z.mix[stage], tot = Object.values(mix).reduce((a, b) => a + b, 0); let hp = 0, hit = 0, arm = 0;
  for (const k in mix) { const d = FOES[k], w = mix[k] / tot; hp += w * d.hp * z.hp * z.grow[stage]; hit += w * (d.attack.dmg || 10) * z.dmg * z.bite[stage]; arm += w * (d.armour || 0); }
  return { hp, hit, arm, mini: BOSSES[z.mini.boss].hp * z.hp * z.grow[3], miniArm: BOSSES[z.mini.boss].armour || 0 };
}
console.log(`stage ${stage}. Each dimension should be clearly harder: K/L falls. The bot (tools/bot.mjs --zone N --band B) starts losing about where K/L drops under ~1.`);
for (const kind of ['fresh', 'normal', 'ascended']) {
  console.log(`\n${kind.padEnd(9)} dim   lv    dps    life  armour |  TTK s  TTD s    K/L | mini s`);
  for (let d = 1; d <= 10; d++) {
    const p = player(d, kind), f = foes(d), ttk = f.hp / mitigate(p.dps, f.arm), ttd = p.hp / (mitigate(f.hit * p.taken, p.armour)), mini = f.mini / mitigate(p.dps, f.miniArm);
    console.log(`          ${String(d).padStart(3)} ${String(p.lv).padStart(4)} ${f1(p.dps)} ${f1(p.hp)} ${f1(p.armour)} | ${f2(ttk)} ${f2(ttd)} ${f1(ttd / ttk)} | ${f1(mini)}`);
  }
}

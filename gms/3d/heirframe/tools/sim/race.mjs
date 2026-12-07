// Sandbox S12 lane-run economy: a race winner's credits per real minute next to hand contracts at the same level.
// node tools/sim/race.mjs [--days 50] [--seed 1]
import { run } from './bots.mjs';
import { RACE, RIVALS, raceFee } from '../../js/data/race.js';

const args = Object.fromEntries(process.argv.slice(2).map((a, i, arr) => a.startsWith('--') ? [a.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : true] : null).filter(Boolean));

// hand is a 5-day rolling mean (the board's daily luck swings it ±50%)
// cr per real minute for finishing in `place` every run (lap = that rival's record, + overhead for the walk back and countdown)
export function raceRate(lv, place) {
  const fee = raceFee(lv), lap = RACE.ref * (RIVALS[place - 1]?.k ?? 1.3), net = fee * ((RACE.purse[place - 1] || 0) - 1);
  return { fee, lap, net, perMin: net / ((lap + RACE.overhead) / 60) };
}

export function runRace({ days = +(args.days || 50), seed = args.seed || 1 } = {}) {
  const r = run('typical (hand + bots + kiosk, climbs homes)', { hand: true, bots: true, frameFirst: false, rooms: true, kiosk: true }, days, seed);
  const rows = r.rows;
  return rows.map((x, i) => ({ x, hand: rows.slice(Math.max(0, i - 2), i + 3).reduce((a, y) => a + y.handPerMin, 0) / (Math.min(rows.length, i + 3) - Math.max(0, i - 2)) }))
    .filter(({ x }) => x.lv >= RACE.level && x.day > 1).map(({ x, hand }) => {
      const w = raceRate(x.lv, 1), s = raceRate(x.lv, 2), f = raceRate(x.lv, 4);
      return { day: x.day, lv: x.lv, hand, win: w.perMin, second: s.perMin, fourth: f.perMin, ratio: w.perMin / hand };
    });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const rows = runRace();
  console.log(' day  Lv  fee  hand/min  win/min  2nd/min  4th/min  win÷hand');
  for (const x of rows) console.log(`${String(x.day).padStart(4)} ${String(x.lv).padStart(3)} ${String(raceFee(x.lv)).padStart(4)} ${x.hand.toFixed(0).padStart(9)} ${x.win.toFixed(0).padStart(8)} ${x.second.toFixed(0).padStart(8)} ${x.fourth.toFixed(0).padStart(8)} ${x.ratio.toFixed(2).padStart(9)}`);
  const r = rows.map((x) => x.ratio);
  console.log(`win÷hand: max ${Math.max(...r).toFixed(2)} · median ${r.sort((a, b) => a - b)[r.length >> 1].toFixed(2)}`);
}

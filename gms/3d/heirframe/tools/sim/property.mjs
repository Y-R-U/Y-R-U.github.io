// Sandbox property + investing harness (S10): lettings, venue shares and the Exchange next to bots + kiosk.
// node tools/sim/property.mjs [--days 40] [--seed 1] [--seeds 200] [--json]
import { run, game } from './bots.mjs';
import { GAME_MIN } from '../../js/sim/game_state.js';
import { LET, SHARE, SHARE_VENUES, TICKERS } from '../../js/data/property.js';
import { letNet } from '../../js/sim/property.js';
import { ROOM_TIER } from '../../js/data/rooms.js';

const args = Object.fromEntries(process.argv.slice(2).map((a, i, arr) => a.startsWith('--') ? [a.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : true] : null).filter(Boolean));
const propNet = (P) => P.total.rent + P.total.div - P.total.bills - P.total.lease;

// late-game investor: once the fleet is full (or day 18), let out old rooms, then buy venue steps, then park half the surplus in the Exchange
function investor({ exchange = true, cushion = 3000 } = {}) {
  return (g, led, reserve) => {
    const bs = g.botsState();
    if (!(led.day >= 18 || (bs.bots.length >= bs.slots && bs.slots >= 5))) return;
    const cr = () => g.state.credits - reserve - cushion;
    for (const r of g.propertyState().rooms) if (r.can && !r.let && cr() > r.setup) g.letRoom(r.id);
    for (let guard = 0; guard < 9; guard++) {
      const v = g.propertyState().venues.filter((v) => !v.locked && !v.max && v.price <= cr()).sort((a, b) => a.price - b.price)[0];
      if (!v || !g.buyShare(v.id).ok) break;
    }
    if (exchange && cr() > 12000) {
      const per = (cr() - 12000) * 0.5 / TICKERS.length;
      for (const t of g.exchangeState().tickers) { const q = Math.floor(per / t.price); if (q > 0) g.exchangeTrade(t.id, q); }
    }
  };
}

function propRun(name, opt, days, seed) {
  const ref = {}, daily = [];
  const setup0 = opt.setup;
  const r = run(name, { ...opt, setup: (g) => { ref.g = g; setup0?.(g); } }, days, seed);
  const g = ref.g, P = g.state.sandbox.prop, ex = g.exchangeState();
  return { ...r, prop: { lets: Object.keys(P.lets), shares: { ...P.shares }, total: P.total, net: propNet(P), exWorth: ex.worth, exCost: ex.cost, exPL: ex.worth - ex.cost + ex.realised, fees: ex.fees }, daily };
}

// per-day rows of property income for the ceiling check
function ceiling(days, seed) {
  const g = game(seed), rows = [];
  g.state.player.level = 20; g.state.credits = 400000;
  for (const id of ['studio', 'apartment', 'loft', 'penthouse']) g.moveRoom(id);
  for (const id of ['studio', 'apartment', 'loft']) g.letRoom(id);
  for (const id of Object.keys(SHARE_VENUES)) while (g.buyShare(id).ok);
  g.state.credits = 20000;
  let n0 = propNet(g.state.sandbox.prop);
  for (let d = 1; d <= days; d++) {
    for (let h = 0; h < 16; h++) g.tick(60 * GAME_MIN);
    g.sleep();
    const n = propNet(g.state.sandbox.prop); rows.push({ d, net: n - n0, perMin: (n - n0) / 16 }); n0 = n;
  }
  return rows;
}
function sleepSpam(days, seed) {
  const g = game(seed);
  g.state.player.level = 20; g.state.credits = 400000;
  for (const id of ['studio', 'apartment', 'loft', 'penthouse']) g.moveRoom(id);
  for (const id of ['studio', 'apartment', 'loft']) g.letRoom(id);
  for (const id of Object.keys(SHARE_VENUES)) while (g.buyShare(id).ok);
  for (const t of TICKERS) g.exchangeTrade(t.id, Math.floor(20000 / g.exchangeState().tickers.find((x) => x.id === t.id).price));
  const c0 = g.state.credits, w0 = g.exchangeState().worth;
  for (let d = 0; d < days; d++) g.sleep();
  return { days, credits: g.state.credits - c0, exchange: g.exchangeState().worth - w0, realMin: days * 3 / 60 };
}

// Exchange strategies over many seeds; each day = 16 h Linked + sleep. Returns are % of the 10,000 cr stake, after fees.
function strategies(days, seeds) {
  const STRATS = {
    'buy & hold (equal weight)': { open: (g) => buyEq(g), day: () => {} },
    'momentum (hold yesterday\'s best)': { day: (g, prev) => rotate(g, prev, 1) },
    'mean reversion (hold yesterday\'s worst)': { day: (g, prev) => rotate(g, prev, -1) },
    'news chaser (buy good news, sell next day)': { hour: (g, st) => newsChase(g, st) },
    'day trader (buy 07:00, sell 23:00)': { morning: (g) => buyEq(g), evening: (g) => sellAll(g) },
    'night holder (buy 23:00, sell after sleep)': { evening: (g) => buyEq(g), morning: (g) => sellAll(g) },
    'EXPLOIT sleep-spam buy & hold (no play)': { open: (g) => buyEq(g), spam: true },
  };
  const out = {};
  for (const [name, S] of Object.entries(STRATS)) {
    const res = [];
    for (let s = 1; s <= seeds; s++) {
      const g = game(`ex${s}`), st = { held: {} };
      g.state.player.level = 10; g.state.credits = 10000; g.state.sandbox.nightsPrepaid = 1e6;
      S.open?.(g);
      let prev = snap(g);
      for (let d = 0; d < days; d++) {
        if (S.spam) { g.sleep(); continue; }
        S.morning?.(g);
        S.day?.(g, prev);
        for (let h = 0; h < 16; h++) { g.tick(60 * GAME_MIN); S.hour?.(g, st); }
        S.evening?.(g);
        prev = snap(g);
        g.sleep();
      }
      sellAll(g);
      res.push((g.state.credits - 10000) / 100);
    }
    const m = res.reduce((a, b) => a + b, 0) / res.length, sd = Math.sqrt(res.reduce((a, b) => a + (b - m) ** 2, 0) / res.length);
    out[name] = { mean: +m.toFixed(2), sd: +sd.toFixed(2), se: +(sd / Math.sqrt(res.length)).toFixed(2), p10: pct(res, 0.1), p90: pct(res, 0.9) };
  }
  return out;
}
const pct = (a, q) => +[...a].sort((x, y) => x - y)[Math.floor(q * (a.length - 1))].toFixed(2);
const snap = (g) => Object.fromEntries(g.exchangeState().tickers.map((t) => [t.id, t.price]));
function buyEq(g) { const per = g.state.credits / TICKERS.length * 0.97; for (const t of g.exchangeState().tickers) { const q = Math.floor(per / t.price); if (q > 0) g.exchangeTrade(t.id, q); } }
function sellAll(g) { for (const t of g.exchangeState().tickers) if (t.qty) g.exchangeTrade(t.id, -t.qty); }
function rotate(g, prev, dir) {
  const ts = g.exchangeState().tickers, best = [...ts].sort((a, b) => dir * ((b.price / prev[b.id]) - (a.price / prev[a.id])))[0];
  if (ts.find((t) => t.qty)?.id === best.id) return;
  sellAll(g); const q = Math.floor(g.state.credits * 0.97 / best.price); if (q > 0) g.exchangeTrade(best.id, q);
}
function newsChase(g, st) {
  const ex = g.exchangeState(), n = ex.news[0];
  for (const [id, h] of Object.entries(st.held)) if (ex.tickers.find((t) => t.id === id) && g.state.sandbox.ex.hour - h >= 24) { const t = ex.tickers.find((x) => x.id === id); if (t.qty) g.exchangeTrade(id, -t.qty); delete st.held[id]; }
  if (n && n.up && n.ago === 0 && !st.held[n.id]) { const t = ex.tickers.find((x) => x.id === n.id), q = Math.floor(Math.min(g.state.credits, 5000) * 0.97 / t.price); if (q > 0 && g.exchangeTrade(n.id, q).ok) st.held[n.id] = g.state.sandbox.ex.hour; }
}

export function runProperty({ days = +(args.days || 40), seed = args.seed || 1, seeds = +(args.seeds || 200) } = {}) {
  const typical = { hand: true, bots: true, frameFirst: false, rooms: true, kiosk: true };
  return {
    runs: [
      propRun('S8 typical (hand + bots + kiosk, climbs homes), no property', typical, days, seed),
      propRun('S10 typical + investor (lets, venue shares, Exchange)', { ...typical, prop: investor() }, days, seed),
      propRun('S10 typical + investor, no Exchange', { ...typical, prop: investor({ exchange: false }) }, days, seed),
    ],
    ceiling: ceiling(days, seed),
    spam: sleepSpam(days * 3, seed),
    exchange: strategies(days, seeds),
    paper: {
      lets: Object.fromEntries(Object.entries(LET.setup).map(([id, c]) => { const net = letNet(ROOM_TIER[id].rent) * (LET.stay[0] + LET.stay[1]) / 2 / ((LET.stay[0] + LET.stay[1]) / 2 + 1 / LET.find) - ROOM_TIER[id].rent * (1 - (LET.stay[0] + LET.stay[1]) / 2 / ((LET.stay[0] + LET.stay[1]) / 2 + 1 / LET.find)) - ROOM_TIER[id].rent * LET.issue * 2; return [id, { setup: c, netPerDay: Math.round(net), payback: +(c / net).toFixed(1) }]; })),
      shares: Object.fromEntries(Object.entries(SHARE_VENUES).map(([id, V]) => { const d = V.profit * SHARE.step * (1 + SHARE.event * (SHARE.eventMul - 1)) * 22 / 24; return [id, { firstStep: V.value * SHARE.step, perDay: Math.round(d), payback: +((V.value * SHARE.step) / d).toFixed(1) }]; })),
    },
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const R = runProperty();
  if (args.json) { console.log(JSON.stringify(R)); process.exit(0); }
  console.log('== paper numbers (22 of 24 h lived)'); console.log(JSON.stringify(R.paper, null, 1));
  for (const r of R.runs) {
    console.log(`\n== ${r.name}`);
    for (const x of r.rows.filter((x) => x.day % 5 === 0)) console.log(`  d${String(x.day).padStart(2)} L${x.lv} realMin ${(x.real / 60).toFixed(0)} cr ${x.cr} · hand/min ${x.handPerMin.toFixed(0)} bot/min ${x.botPerMin.toFixed(0)} kiosk/min ${x.kPerMin.toFixed(0)} · ${x.room}`);
    console.log('  moves:', r.moves.map((m) => `${m.id} d${m.day}`).join(' · '));
    console.log('  property:', JSON.stringify(r.prop));
    console.log('  final', JSON.stringify(r.final));
  }
  console.log('\n== ceiling: 3 rooms let + 30% of all three venues, game played 16 h/day (cr per day, per real min)');
  console.log('  ' + R.ceiling.filter((x) => x.d % 4 === 0).map((x) => `d${x.d} ${x.net} (${x.perMin.toFixed(0)}/min)`).join(' · '));
  const avg = R.ceiling.reduce((a, x) => a + x.net, 0) / R.ceiling.length; console.log(`  avg ${avg.toFixed(0)} cr/day = ${(avg / 16).toFixed(0)} cr per real minute`);
  console.log('\n== EXPLOIT sleep-spam with full property + 120k in stocks:', JSON.stringify(R.spam));
  console.log(`\n== Exchange strategies, ${args.days || 40} days, 10,000 cr stake, return % after fees over ${args.seeds || 200} seeds`);
  for (const [k, v] of Object.entries(R.exchange)) console.log(`  ${k.padEnd(44)} mean ${String(v.mean).padStart(6)}%  sd ${String(v.sd).padStart(6)}  (±${v.se})  p10 ${v.p10}  p90 ${v.p90}`);
}

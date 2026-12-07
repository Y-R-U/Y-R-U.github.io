// Sandbox worker-bot + contract-kiosk economy harness (S4, S8). Plays N game days through the real sandbox sim under a few strategies.
// node tools/sim/bots.mjs [--days 10] [--seed 1] [--json]
// Hand play is modelled, not fought: one contract per CONTRACT_MIN real minutes (= game minutes: 1 s of play = 1 game min),
// paying the best street/pro card on the board ×KILL_BONUS (kill drops) and its XP ×KILL_XP (balance.mjs: kills ≈ 37% of XP).
import { createGame, GAME_MIN } from '../../js/sim/game_state.js';
import { createSaveStore, memoryStorage } from '../../js/sim/save.js';
import { BOT_MODELS, BOT_DOCK } from '../../js/data/bots.js';
import { ROOM_TIER } from '../../js/data/rooms.js';
import { adjustRep } from '../../js/sim/factions.js';

const args = Object.fromEntries(process.argv.slice(2).map((a, i, arr) => a.startsWith('--') ? [a.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : true] : null).filter(Boolean));
const CONTRACT_MIN = 390, KILL_BONUS = 1.15, KILL_XP = 1.6, FRAME = 1500, WAKE = 7 * 60, BED = 23 * 60;

export function game(seed) { const g = createGame({ seed, mode: 'sandbox', store: createSaveStore(memoryStorage()) }); g.noAutosave = true; return g; }
const minute = (g) => g.sandboxClock().minute;

function contract(g, led) {
  g.refreshBoard();
  const c = g.board().cards.filter((c) => c.grade === 'street' || c.grade === 'pro').sort((a, b) => b.payout.credits - a.payout.credits)[0];
  g.tick(CONTRACT_MIN * GAME_MIN);
  const cr = Math.round(c.payout.credits * KILL_BONUS);
  g.addCredits(cr, 'contract'); g.giveXp(Math.round(c.payout.xp * KILL_XP), 'contract');
  for (const [f, d] of Object.entries(c.payout.rep || {})) adjustRep(g.state.factions, f, d);
  led.hand += cr;
}

// buy policy: frameFirst = the 1,500 cr frame licence at L5 before any bot
function shop(g, { frameFirst, reserve = 150 }) {
  const S = g.state, bs = () => g.botsState();
  if (!S.flagsFrame && S.player.level >= 5 && (frameFirst || bs().bots.length >= 2) && S.credits >= FRAME + reserve) { g.addCredits(-FRAME, 'frame'); S.flagsFrame = true; }
  if (frameFirst && !S.flagsFrame && S.player.level >= 5) return;
  for (let guard = 0; guard < 20; guard++) {
    const st = bs(), cr = S.credits - reserve;
    const best = [...st.models].reverse().find((m) => !m.locked && m.price <= cr);
    if (best && st.bots.length < st.slots) { g.buyBot(best.id); continue; }
    const worst = [...st.bots].sort((a, b) => a.perDay - b.perDay)[0];
    if (best && worst && st.bots.length >= st.slots && BOT_MODELS.findIndex((m) => m.id === best.id) > BOT_MODELS.findIndex((m) => m.id === worst.model) && best.price <= cr + worst.resale) { g.sellBot(worst.uid); g.buyBot(best.id); continue; }
    if (st.nextDock && !st.nextDock.locked && st.nextDock.cost <= cr && st.bots.length >= st.slots) { g.upgradeDock(); continue; }
    const up = st.bots.flatMap((b) => ['spd', 'rel'].map((k) => ({ b, k, c: b.up[k].cost }))).filter((u) => u.c != null && u.c <= cr).sort((a, b) => a.c - b.c)[0];
    if (up) { g.upgradeBot(up.b.uid, up.k); continue; }
    for (const b of st.bots) if (b.unpaid) g.repairBot(b.uid);
    break;
  }
}

// home climber (S7): moves up a tier once the level allows and the deposit + two nights are saved;
// while within 2 levels of the next gate the bot shop keeps that much in reserve
function climb(g, led) {
  const st = g.roomState(), next = st.tiers.find((t) => t.tier === ROOM_TIER[st.tier].tier + 1);
  if (!next || next.storyLock) return 0;
  const need = next.depositDue + next.rent * 2;
  if (g.state.player.level >= next.level && g.state.credits >= need && g.moveRoom(next.id).ok) { led.moves.push({ id: next.id, day: led.day, lv: g.state.player.level, realMin: Math.round(led.real / 60) }); return climb(g, led); }
  return g.state.player.level >= next.level - 2 ? need : 0;
}

// kiosk policy (S8): lease once Trusted, upgrade when affordable, fill every slot with the best postable lead
// (sourced when the fee leaves the reserve intact, else commission); repeats keep slots busy between leads
export function kiosk(g, reserve) {
  for (let guard = 0; guard < 20; guard++) {
    const st = g.kioskState(), cr = g.state.credits - reserve;
    if (st.gate.ok && st.next && !st.next.locked && st.next.cost <= cr) { if (g.leaseKiosk().ok) continue; }
    if (st.owed) g.payKiosk();
    if (!st.leased || st.posted.length >= st.slots) return;
    const o = st.offers.filter((o) => st.tiers.includes(o.tier)).sort((a, b) => b.value - a.value)[0];
    if (!o) return;
    const src = o.modes.find((m) => m.id === 'sourced');
    if (!g.postKiosk(o.uid, src.fee <= cr ? 'sourced' : 'commission').ok) return;
  }
}

function playDay(g, opt, led) {
  const buy = () => {
    const save = opt.rooms ? climb(g, led) : 0, reserve = Math.max(opt.reserve ?? 150, save);
    if (opt.kiosk) kiosk(g, reserve);
    // once Trusted the bot shop leaves the stall lease (then the Contract kiosk upgrade) in the bank
    const k = opt.kiosk && g.kioskState(), kSave = k && k.gate.ok && k.lv < 1 && k.next && !k.next.locked ? k.next.cost : 0;
    if (opt.prop) opt.prop(g, led, reserve + kSave);
    if (opt.bots) shop(g, { ...opt, reserve: reserve + kSave + (opt.propReserve ? opt.propReserve(g) : 0) });
  };
  while (minute(g) + (opt.hand ? CONTRACT_MIN : 60) <= BED || minute(g) < WAKE) {
    if (opt.hand) { contract(g, led); led.real += CONTRACT_MIN; } else { g.tick(60 * GAME_MIN); led.real += 60; }
    buy();
  }
  g.sleep();
  buy();
}

export function run(name, opt, days, seed) {
  const g = game(seed), rows = [];
  if (opt.setup) opt.setup(g);
  const led = { hand: 0, real: 0, moves: [], day: 0 };
  let botCr0 = 0, kCr0 = 0, hand0 = 0, real0 = 0;
  for (let d = 1; d <= days; d++) {
    led.day = d;
    if (opt.spam) opt.spam(g, led); else playDay(g, opt, led);
    const st = g.botsState(), botCr = st.total.cr, K = g.state.sandbox.kiosk, kCr = K.total.cr - K.total.fees - K.total.upkeep;
    rows.push({ day: d, real: led.real, lv: g.state.player.level, cr: g.state.credits, bots: st.bots.map((b) => b.model[0] + (b.spd + b.rel)).join(''), room: g.state.sandbox.room.tier, rep: Math.max(...Object.values(g.state.factions.rep)),
      kiosk: K.lv < 0 ? '' : `K${K.lv}:${K.slots.map((x) => x.job.tier[0] + (x.job.mode === 'sourced' ? 's' : 'c')).join('')} st${Math.round(K.standing)}`, kNet: kCr - kCr0, kPerMin: (kCr - kCr0) / Math.max(1, (led.real - real0) / 60),
      hand: led.hand - hand0, botNet: botCr - botCr0, handPerMin: (led.hand - hand0) / Math.max(1, (led.real - real0) / 60), botPerMin: (botCr - botCr0) / Math.max(1, (led.real - real0) / 60) });
    if (K.lv >= 0 && led.kioskDay == null) led.kioskDay = d;
    botCr0 = botCr; kCr0 = kCr; hand0 = led.hand; real0 = led.real;
  }
  return { name, rows, moves: led.moves, kioskDay: led.kioskDay ?? null, final: { cr: g.state.credits, lv: g.state.player.level, kiosk: { lv: g.state.sandbox.kiosk.lv, net: g.state.sandbox.kiosk.total.cr - g.state.sandbox.kiosk.total.fees - g.state.sandbox.kiosk.total.upkeep, standing: Math.round(g.state.sandbox.kiosk.standing) }, realMin: Math.round(led.real / 60), bots: g.botsState().bots.length, botTotal: g.botsState().total, dock: g.state.sandbox.bots.dock } };
}

export function runBots({ days = +(args.days || 10), seed = args.seed || 1 } = {}) {
  const maxFleet = (g) => {
    g.state.player.level = 12; g.state.credits = 200000;
    while (g.upgradeDock().ok);
    for (let i = 0; i < 5; i++) { const b = g.buyBot('mule').bot; for (let k = 0; k < 3; k++) { g.upgradeBot(b.uid, 'spd'); g.upgradeBot(b.uid, 'rel'); } }
    g.state.credits = 1000;
  };
  const maxKiosk = (g) => {
    g.state.player.level = 20; g.state.credits = 200000; g.state.factions.rep.nexus = 60; g.state.sandbox.kiosk.standing = 80;
    while (g.leaseKiosk().ok);
    kiosk(g, 0);
    g.state.credits = 3000;
  };
  return [
    run('hand only', { hand: true }, days, seed),
    run('hand + bots, frame first', { hand: true, bots: true, frameFirst: true }, days, seed),
    run('hand + bots, bots first', { hand: true, bots: true, frameFirst: false }, days, seed),
    run('hand only, climbs homes', { hand: true, rooms: true }, days, seed),
    run('hand + bots, climbs homes (typical)', { hand: true, bots: true, frameFirst: false, rooms: true }, days, seed),
    run('hand + bots + kiosk, climbs homes (S8 typical)', { hand: true, bots: true, frameFirst: false, rooms: true, kiosk: true }, days, seed),
    run('hand + kiosk, no bots, climbs homes', { hand: true, rooms: true, kiosk: true }, days, seed),
    run('hand + bots + kiosk, climbs homes, Story finished', { hand: true, bots: true, frameFirst: false, rooms: true, kiosk: true, setup: (g) => g.setStoryClear(true) }, days, seed),
    run('idle at home (L5, 3000 cr, game left open)', { hand: false, bots: true, setup: (g) => { g.state.player.level = 5; g.state.credits = 3000; } }, days, seed),
    run('EXPLOIT sleep-spam, 5 maxed Mules', { setup: maxFleet, spam: (g, led) => { g.sleep(); led.real += 3; } }, days * 3, seed),
    run('EXPLOIT unlink-spam 30m ×32 then sleep, 5 maxed Mules', { setup: maxFleet, spam: (g, led) => { for (let i = 0; i < 32; i++) g.advanceMinutes(30); g.sleep(); led.real += 32 * 8 + 3; } }, days, seed),
    run('idle 5 maxed Mules, game left open', { setup: maxFleet, hand: false, bots: false }, days, seed),
    run('EXPLOIT sleep-spam, Rider hub 6 elite sourced', { setup: maxKiosk, spam: (g, led) => { g.sleep(); led.real += 3; } }, days * 3, seed),
    run('idle Rider hub, game left open (ceiling)', { setup: maxKiosk, hand: false, kiosk: true }, days, seed),
  ];
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const res = runBots();
  if (args.json) console.log(JSON.stringify(res));
  else for (const r of res) {
    console.log(`\n== ${r.name}`);
    console.log('  day  realMin  Lv rep   credits  hand/day  bots/day kiosk/day  hand/min  bot/min kiosk/min  home       fleet            kiosk');
    for (const x of r.rows) console.log(`  ${String(x.day).padStart(3)} ${(x.real / 60).toFixed(0).padStart(8)} ${String(x.lv).padStart(3)} ${String(Math.round(x.rep)).padStart(3)} ${String(x.cr).padStart(9)} ${String(x.hand).padStart(9)} ${String(x.botNet).padStart(9)} ${String(x.kNet).padStart(9)} ${x.handPerMin.toFixed(1).padStart(9)} ${x.botPerMin.toFixed(1).padStart(8)} ${x.kPerMin.toFixed(1).padStart(9)}  ${x.room.padEnd(10)} ${x.bots.padEnd(16)} ${x.kiosk}`);
    if (r.kioskDay) console.log('  kiosk leased on day', r.kioskDay);
    if (r.moves.length || r.name.includes('climbs')) {
      console.log('  moves:', r.moves.map((m) => `${m.id} day ${m.day} (L${m.lv}, ${m.realMin} real min)`).join(' · ') || 'none');
      const rentRows = r.rows.filter((x) => x.day > 1).map((x) => ({ d: x.day, share: ROOM_TIER[x.room].rent / Math.max(1, x.hand + x.botNet) }));
      console.log('  rent / day income:', rentRows.filter((x) => x.d % 5 === 0).map((x) => `d${x.d} ${(x.share * 100).toFixed(0)}%`).join(' · '));
    }
    console.log('  final', JSON.stringify(r.final));
  }
}

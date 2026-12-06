import { BOT_MODEL, BOT_UPGRADES, BOT_DOCK, BOT_AWAY_CAP, BOT_NAMES } from '../data/bots.js';
import { rngFor } from './rng.js';

export const newBots = () => ({ dock: 0, list: [], seq: 0, budget: 0, today: { day: 0, jobs: 0, cr: 0, breaks: 0 }, total: { jobs: 0, cr: 0, breaks: 0, fixes: 0 }, away: null });
export const botJobMin = (b) => BOT_MODEL[b.model].job * (1 - BOT_UPGRADES.spd.per * b.spd);
export const botBreak = (b) => BOT_MODEL[b.model].brk * (1 - BOT_UPGRADES.rel.per * b.rel);
// expected net cr per game hour while working (pay less the average repair bill, downtime counted)
export function botRate(b) {
  const m = BOT_MODEL[b.model], p = botBreak(b), cycle = botJobMin(b) + p * m.fix[1];
  return (m.pay - p * m.fix[0]) / cycle * 60;
}
// where a bot is right now, for the room dock and the street (S6): the first fifth of each job is charging on the dock
export const BOT_CHARGE_FRAC = 0.2;
export const botWhere = (b) => (b.unpaid || b.down > 0 ? 'broken' : b.prog < botJobMin(b) * BOT_CHARGE_FRAC ? 'dock' : 'out');
export const botUpgradeCost = (b, key) => (b[key] >= 3 ? null : Math.round(BOT_MODEL[b.model].price * BOT_UPGRADES[key].steps[b[key]] / 5) * 5);
export const botSlots = (B) => BOT_DOCK[B.dock].slots;

export function makeBot(B, model) {
  const uid = ++B.seq;
  return { uid, model, name: `${BOT_NAMES[(uid - 1) % BOT_NAMES.length]}${uid > BOT_NAMES.length ? ' ' + Math.ceil(uid / BOT_NAMES.length) : ''}`, spd: 0, rel: 0, prog: 0, down: 0, unpaid: false, jobs: 0, earned: 0 };
}

// run every bot for `minutes` of game time. credits() reads the wallet, pay(n, why) moves credits.
export function runBots(B, minutes, { seed, day, credits, pay, brkMult = 1 }) {
  const out = { jobs: 0, cr: 0, breaks: 0, fixCr: 0, stuck: 0 };
  if (!(minutes > 0) || !B.list.length) return out;
  if (B.today.day !== day) B.today = { day, jobs: 0, cr: 0, breaks: 0 };
  for (const b of B.list) {
    const m0 = BOT_MODEL[b.model];
    let m = minutes;
    while (m > 1e-9) {
      if (b.unpaid) break;
      if (b.down > 0) { const d = Math.min(m, b.down); b.down -= d; m -= d; continue; }
      const need = botJobMin(b) - b.prog;
      if (m < need) { b.prog += m; break; }
      m -= need; b.prog = 0; b.jobs++; b.earned += m0.pay;
      pay(m0.pay, 'bot');
      out.jobs++; out.cr += m0.pay;
      if (rngFor(seed, 'bot', b.uid, b.jobs).next() < botBreak(b) * brkMult) {
        out.breaks++;
        b.down = m0.fix[1];
        if (credits() >= m0.fix[0]) { pay(-m0.fix[0], 'bot_fix'); out.fixCr += m0.fix[0]; B.total.fixes++; }
        else { b.unpaid = true; out.stuck++; }
      }
    }
  }
  Object.assign(B.today, { jobs: B.today.jobs + out.jobs, cr: B.today.cr + out.cr - out.fixCr, breaks: B.today.breaks + out.breaks });
  Object.assign(B.total, { jobs: B.total.jobs + out.jobs, cr: B.total.cr + out.cr - out.fixCr, breaks: B.total.breaks + out.breaks });
  return out;
}

// Linked play refills the away queue minute for minute; a jump in time (Unlink, sleep) spends it
export function botsOnline(B, minutes, ctx) {
  B.budget = Math.min(BOT_AWAY_CAP, B.budget + minutes);
  return runBots(B, minutes, ctx);
}
export function botsAway(B, minutes, ctx) {
  if (!(minutes > 0) || !B.list.length) return null;
  const work = Math.min(minutes, B.budget);
  B.budget -= work;
  const r = runBots(B, work, ctx);
  const a = B.away ||= { min: 0, worked: 0, jobs: 0, cr: 0, breaks: 0, fixCr: 0, stuck: 0 };
  a.min += minutes; a.worked += work;
  for (const k of ['jobs', 'cr', 'breaks', 'fixCr', 'stuck']) a[k] += r[k];
  return r;
}

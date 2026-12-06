import { LET, LET_TENANTS, LET_ISSUES, SHARE, SHARE_VENUES, EX, TICKERS, TICKER, PROP_AWAY_CAP } from '../data/property.js';
import { rngFor } from './rng.js';

export const newProp = () => ({ lets: {}, shares: {}, budget: 0, acc: 0, today: { day: 0, rent: 0, div: 0, bills: 0, lease: 0 },
  total: { rent: 0, div: 0, bills: 0, lease: 0, setup: 0 }, away: null, last: null });
export function newEx() {
  return { hour: 0, carry: 0, epoch: 0, px: Object.fromEntries(TICKERS.map((t) => [t.id, t.p0])), open: Object.fromEntries(TICKERS.map((t) => [t.id, t.p0])),
    hist: Object.fromEntries(TICKERS.map((t) => [t.id, [t.p0]])), hold: {}, news: [], total: { fees: 0, realised: 0 } };
}

const normal = (r) => Math.sqrt(-2 * Math.log(1 - r.next())) * Math.cos(2 * Math.PI * r.next());
const r2 = (v) => Math.round(v * 100) / 100;

// one game hour of the market. Drift only on lived hours, so sleep-spam can't farm it.
function exHour(X, seed, live) {
  X.hour++;
  for (const t of TICKERS) {
    const r = rngFor(seed, 'ex', X.epoch, t.id, X.hour);
    let p = X.px[t.id] * Math.exp((live ? EX.driftDay / 24 : 0) + t.vol * normal(r) - t.vol * t.vol / 2);
    if (r.next() < EX.news) {
      const up = r.next() < 0.5, j = EX.jump[0] + r.next() * (EX.jump[1] - EX.jump[0]);
      p *= up ? 1 + j : 1 - j;
      X.news.unshift({ hour: X.hour, id: t.id, up, pct: Math.round(j * 100), text: t.news[up ? 0 : 1] });
      X.news.length = Math.min(X.news.length, 8);
    }
    X.px[t.id] = r2(Math.min(t.p0 * EX.ceil, Math.max(t.p0 * EX.floor, p)));
    const h = X.hist[t.id];
    h.push(X.px[t.id]);
    if (h.length > EX.hist) h.splice(0, h.length - EX.hist);
  }
}
// minutes of game time pass; the first `live` of them were lived (online or within the away budget)
export function exAdvance(X, minutes, live, seed) {
  if (!(minutes > 0)) return 0;
  X.carry += minutes;
  let left = live, n = 0;
  while (X.carry >= 60) {
    X.carry -= 60;
    if (n >= EX.maxSteps) { X.hour++; continue; }
    exHour(X, seed, left > 0); left -= 60; n++;
  }
  return n;
}
export const exFee = (v) => Math.max(EX.feeMin, Math.round(v * EX.fee));
export function exTrade(X, id, qty, ctx) {
  const t = TICKER[id], p = X.px[id];
  if (!t || !qty) return { ok: false, reason: 'bad' };
  const h = X.hold[id] || { qty: 0, cost: 0 };
  if (qty > 0) {
    const v = Math.round(p * qty), fee = exFee(v);
    if (ctx.credits() < v + fee) return { ok: false, reason: 'credits', need: v + fee };
    ctx.pay(-(v + fee), 'exchange');
    h.qty += qty; h.cost += v + fee;
    X.hold[id] = h; X.total.fees += fee;
    return { ok: true, qty, price: p, value: v, fee };
  }
  const n = Math.min(-qty, h.qty);
  if (!n) return { ok: false, reason: 'none' };
  const v = Math.round(p * n), fee = Math.min(v, exFee(v)), basis = h.cost * n / h.qty;
  ctx.pay(v - fee, 'exchange');
  h.qty -= n; h.cost -= basis;
  X.total.fees += fee; X.total.realised += Math.round(v - fee - basis);
  if (!h.qty) delete X.hold[id];
  return { ok: true, qty: -n, price: p, value: v, fee, pl: Math.round(v - fee - basis) };
}
export const exWorth = (X) => Object.entries(X.hold).reduce((a, [id, h]) => a + h.qty * X.px[id], 0);

// lived minutes: online play counts in full and refills the away budget; time away spends it
export function propLive(P, X, minutes, seed) {
  P.budget = Math.min(PROP_AWAY_CAP, P.budget + minutes);
  P.acc += minutes;
  exAdvance(X, minutes, minutes, seed);
}
export function propAway(P, X, minutes, seed) {
  const w = Math.min(Math.max(0, minutes), P.budget);
  P.budget -= w; P.acc += w;
  const w0 = exWorth(X);
  exAdvance(X, minutes, w, seed);
  if (Object.keys(X.hold).length) { const a = awayOf(P); a.ex += exWorth(X) - w0; }
  return w;
}
const awayOf = (P) => (P.away ||= { rent: 0, div: 0, bills: 0, lease: 0, issues: [], events: [], lapsed: [], moved: [], ex: 0 });

export const shareStep = (V, own) => Math.round(V.value * SHARE.step * (1 + SHARE.prem * Math.round(own / SHARE.step)) / 10) * 10;
export const shareResale = (V, own) => Math.round(shareStep(V, own - SHARE.step) * SHARE.sell / 10) * 10;
export function tradeDay(seed, id, day) {
  const V = SHARE_VENUES[id], r = rngFor(seed, 'vtrade', id, day), f = Math.min(2, Math.max(0.4, 1 + SHARE.sd * normal(r)));
  const ev = r.next() < SHARE.event ? V.events[Math.floor(r.next() * V.events.length) % V.events.length] : null;
  const k = r2(f * (ev ? SHARE.eventMul : 1));
  return { k, event: ev, mood: ev ? `Event night: ${ev}` : k >= 1.25 ? 'Busy evening' : k <= 0.8 ? 'Quiet day' : 'Steady trade' };
}
export const letNet = (rent) => rent * (LET.rate * (1 - LET.fee) - 1);

// the 06:00 roll: settle yesterday's lettings and dividends by how much of it was lived, then roll tenants for the next night
export function propDay(P, ctx, rents) {
  const frac = Math.min(1, P.acc / 1440), day = ctx.day, out = { rent: 0, div: 0, bills: 0, lease: 0, lines: [], frac };
  P.acc = 0;
  if (P.today.day !== day) P.today = { day, rent: 0, div: 0, bills: 0, lease: 0 };
  const a = Object.keys(P.lets).length || Object.keys(P.shares).length ? awayOf(P) : null;
  for (const [id, L] of Object.entries(P.lets)) {
    const rent = rents[id], r = rngFor(ctx.seed, 'let', id, day);
    if (ctx.credits() < rent) { delete P.lets[id]; a.lapsed.push(id); out.lines.push({ id, lapsed: true }); continue; }
    ctx.pay(-rent, 'lease'); out.lease += rent; P.total.lease += rent;
    if (L.tenant) {
      if (r.next() < LET.skip) { out.lines.push({ id, skipped: L.tenant }); a.moved.push(`${L.tenant} left without paying`); L.tenant = null; }
      else {
        const inc = Math.round(rent * LET.rate * (1 - LET.fee) * frac);
        ctx.pay(inc, 'let'); out.rent += inc; L.earned += inc;
        if (r.next() < LET.issue) {
          const bill = Math.round(rent * (LET.bill[0] + r.next() * (LET.bill[1] - LET.bill[0])) / 5) * 5, why = LET_ISSUES[Math.floor(r.next() * LET_ISSUES.length) % LET_ISSUES.length];
          ctx.pay(-Math.min(bill, Math.max(0, ctx.credits())), 'let_repair'); out.bills += bill; a.issues.push(`${why} (−${bill} cr)`);
        }
        if (--L.left <= 0) { a.moved.push(`${L.tenant} moved out`); L.tenant = null; }
      }
    } else if (r.next() < LET.find) {
      L.tenant = LET_TENANTS[Math.floor(r.next() * LET_TENANTS.length) % LET_TENANTS.length];
      L.left = LET.stay[0] + Math.floor(r.next() * (LET.stay[1] - LET.stay[0] + 1));
      a.moved.push(`${L.tenant} moved in`);
    }
  }
  for (const [id, pct] of Object.entries(P.shares)) {
    const V = SHARE_VENUES[id], t = tradeDay(ctx.seed, id, day - 1), d = Math.round(V.profit * pct * t.k * frac);
    if (d) { ctx.pay(d, 'dividend'); out.div += d; }
    out.lines.push({ id, div: d, mood: t.mood });
    if (t.event) a.events.push(`${V.name}: ${t.event}`);
  }
  P.total.rent += out.rent; P.total.div += out.div; P.total.bills += out.bills;
  Object.assign(P.today, { rent: P.today.rent + out.rent, div: P.today.div + out.div, bills: P.today.bills + out.bills, lease: (P.today.lease || 0) + out.lease });
  if (a) { a.rent += out.rent; a.div += out.div; a.bills += out.bills; a.lease += out.lease; }
  P.last = { day: day - 1, ...out };
  return out;
}

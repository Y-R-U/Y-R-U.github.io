import { KIOSK_LEVELS, KIOSK_TIERS, KIOSK_MODES, KIOSK_STANDING0, KIOSK_POOL, KIOSK_AWAY_CAP, KIOSK_JOBS, KIOSK_CLIENTS, KIOSK_RIDERS } from '../data/kiosk.js';
import { rngFor } from './rng.js';

export const newKiosk = () => ({ lv: -1, standing: KIOSK_STANDING0, slots: [], pool: { day: 0, offers: [] }, seq: 0, budget: 0, owed: 0,
  today: { day: 0, jobs: 0, cr: 0, fails: 0, fees: 0 }, total: { jobs: 0, cr: 0, fails: 0, fees: 0, upkeep: 0 }, away: null });
export const kioskLevel = (K) => KIOSK_LEVELS[K.lv] || null;
const sf = (K) => Math.min(100, Math.max(0, K.standing)) / 100;
export const kioskPull = (K) => (kioskLevel(K)?.pull || 1) * (0.7 + sf(K) * 0.6);
export const kioskFail = (K, tier) => KIOSK_TIERS[tier].fail * (1.3 - sf(K) * 0.6);
export const kioskWait = (K, tier) => KIOSK_TIERS[tier].wait / kioskPull(K);
export const jobFee = (job) => Math.round(job.value * KIOSK_MODES[job.mode].fee);
export const jobKeep = (job) => Math.round(job.value * KIOSK_MODES[job.mode].keep);
// expected net cr per game hour for one slot running this job on repeat
export function jobRate(K, job) {
  const p = kioskFail(K, job.tier), cyc = kioskWait(K, job.tier) + KIOSK_TIERS[job.tier].run;
  return (jobKeep(job) * (1 - p) - jobFee(job)) / cyc * 60;
}

function rollJob(K, seed, key, tier, type) {
  const r = rngFor(seed, 'kjob', key), T = KIOSK_TIERS[tier], pick = (a) => a[Math.floor(r.next() * a.length) % a.length];
  const [name, faction] = type ? KIOSK_JOBS.find((j) => j[0] === type) || pick(KIOSK_JOBS) : pick(KIOSK_JOBS);
  return { uid: ++K.seq, tier, type: name, faction, client: pick(KIOSK_CLIENTS), value: Math.round((T.value[0] + r.next() * (T.value[1] - T.value[0])) / 5) * 5 };
}
// the day's sourced leads: refreshed at the 06:00 roll, weighted to the best tier the kiosk can post
export function kioskPool(K, seed, day) {
  if (K.pool.day === day || !kioskLevel(K)) return K.pool.offers;
  const tiers = kioskLevel(K).tiers, r = rngFor(seed, 'kpool', day);
  K.pool = { day, offers: Array.from({ length: KIOSK_POOL }, (_, i) => rollJob(K, seed, `${day}:${i}`, tiers[Math.min(tiers.length - 1, Math.floor(r.next() * (tiers.length + 0.6)))])) };
  return K.pool.offers;
}

const rollToday = (K, day) => { if (K.today.day !== day) K.today = { day, jobs: 0, cr: 0, fails: 0, fees: 0 }; };
// today.cr and away.cr are net of sourcing fees
function start(K, s, ctx, out) {
  const fee = jobFee(s.job);
  if (fee) {
    if (ctx.credits() < fee) { s.phase = 'funds'; s.t = 0; return false; }
    ctx.pay(-fee, 'kiosk_fee'); K.total.fees += fee;
    rollToday(K, ctx.day); K.today.fees += fee; K.today.cr -= fee;
    if (out) out.fees += fee;
  }
  s.phase = 'wait'; s.t = 0; s.job.rider = null;
  return true;
}
export function postJob(K, job, mode, ctx) {
  const s = { job: { ...job, mode }, phase: 'wait', t: 0, repeat: true };
  if (!start(K, s, ctx)) return null;
  K.slots.push(s);
  return s;
}

export function runKiosk(K, minutes, ctx) {
  const out = { jobs: 0, cr: 0, fails: 0, lost: 0, fees: 0 };
  if (!(minutes > 0) || !kioskLevel(K) || !K.slots.length) return out;
  rollToday(K, ctx.day);
  for (const s of K.slots) {
    let m = minutes;
    while (m > 1e-9) {
      if (s.phase === 'idle') break;
      if (s.phase === 'funds') { if (!start(K, s, ctx, out)) break; continue; }
      if (s.phase === 'wait') {
        if (K.owed > 0) break;
        const need = kioskWait(K, s.job.tier) - s.t;
        if (m < need) { s.t += m; break; }
        m -= need; s.phase = 'run'; s.t = 0;
        s.job.rider = KIOSK_RIDERS[Math.floor(rngFor(ctx.seed, 'krider', s.job.uid).next() * KIOSK_RIDERS.length)];
        continue;
      }
      const need = KIOSK_TIERS[s.job.tier].run - s.t;
      if (m < need) { s.t += m; break; }
      m -= need;
      const T = KIOSK_TIERS[s.job.tier];
      if (rngFor(ctx.seed, 'kfail', s.job.uid).next() < kioskFail(K, s.job.tier)) {
        out.fails++; out.lost += jobFee(s.job);
        K.standing = Math.max(0, K.standing + T.rep[1]);
      } else {
        const keep = jobKeep(s.job);
        ctx.pay(keep, 'kiosk');
        out.jobs++; out.cr += keep;
        K.standing = Math.min(100, K.standing + T.rep[0]);
      }
      if (!s.repeat) { s.phase = 'idle'; break; }
      const nj = rollJob(K, ctx.seed, `r${s.job.uid}`, s.job.tier, s.job.type);
      s.job = { ...nj, mode: s.job.mode };
      start(K, s, ctx, out);
    }
  }
  K.slots = K.slots.filter((s) => s.phase !== 'idle');
  Object.assign(K.today, { jobs: K.today.jobs + out.jobs, cr: K.today.cr + out.cr, fails: K.today.fails + out.fails });
  out.net = out.cr - out.fees;
  Object.assign(K.total, { jobs: K.total.jobs + out.jobs, cr: K.total.cr + out.cr, fails: K.total.fails + out.fails });
  return out;
}

export function kioskOnline(K, minutes, ctx) {
  if (!kioskLevel(K)) return null;
  K.budget = Math.min(KIOSK_AWAY_CAP, K.budget + minutes);
  return runKiosk(K, minutes, ctx);
}
export function kioskAway(K, minutes, ctx) {
  if (!(minutes > 0) || !kioskLevel(K) || !K.slots.length) return null;
  const work = Math.min(minutes, K.budget);
  K.budget -= work;
  const r = runKiosk(K, work, ctx);
  const a = K.away ||= { min: 0, worked: 0, jobs: 0, cr: 0, fails: 0, lost: 0, fees: 0, upkeep: 0 };
  a.min += minutes; a.worked += work;
  for (const k of ['jobs', 'fails', 'lost', 'fees']) a[k] += r[k];
  a.cr += r.net;
  return r;
}
// 06:00 roll: upkeep (and anything owed); a kiosk that can't pay stops taking pickups until it's paid
export function kioskDay(K, ctx) {
  const L = kioskLevel(K);
  if (!L) return null;
  const due = L.upkeep + K.owed, paid = Math.min(Math.max(0, ctx.credits()), due);
  if (paid) ctx.pay(-paid, 'kiosk_upkeep');
  K.owed = due - paid; K.total.upkeep += paid;
  if (K.away) K.away.upkeep += paid;
  return { upkeep: L.upkeep, paid, owed: K.owed };
}

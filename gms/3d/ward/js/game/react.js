// How much the people of a place have had to put up with lately, place by place and person by person. Kept in the save and never shown. Pure functions: tools/game/sim_react.mjs plays hours of them in Node.
//   p: { heat, at, n, who: { id: value }, calls, last, open }     heat, who: fade with time     open: what may still be taken off for the last episode
import { TUNE } from './tuning.js';
const round = v => Math.round(v * 100) / 100, fresh = now => ({ heat: 0, at: now, n: 0, who: {}, calls: 0, last: -1e9, open: null });
export const placeOf = (R, id, now) => R[id] ||= fresh(now);
export function cool(p, now, T = TUNE.react) { const k = 0.5 ** (Math.max(0, now - p.at) / T.half); p.at = now; p.heat = round(p.heat * k); for (const id in p.who) p.who[id] = round(p.who[id] * k); return p; }
// an episode is over. wreck: points of js/game/harm.js before it is weighed by place; saw: { id: 1 seen | 0..1 only heard }
export function note(p, { wreck, saw }, now, T = TUNE.react) {
  cool(p, now, T); const most = Math.max(0, ...Object.values(saw)), often = 1 + Math.min(T.often.most, T.often.each * Math.max(0, p.recent || 0)), mess = Math.min(T.mess.most, wreck / T.mess.per), bump = (T.base + mess) * often;
  p.heat = round(p.heat + bump * (most || T.nobody)); for (const id in saw) p.who[id] = round((p.who[id] || 0) + bump * saw[id] * (T.temper[id] || 1));
  p.recent = now - p.last < T.often.within ? (p.recent || 0) + 1 : 0; p.last = now; if (most) p.n++; p.open = { wreck: Math.max(0.01, wreck), off: mess * often * T.relief * (most || T.nobody), saw: { ...saw } }; return p;
}
// something of it was put right again, in the same points: takes off a part of what the mess had added, never what was seen
export function mended(p, points, T = TUNE.react) { const o = p.open; if (!o || points <= 0) return; const k = Math.min(1, points / o.wreck), d = o.off * k; o.wreck -= points; o.off -= d; if (o.wreck <= 0) p.open = null; p.heat = round(Math.max(0, p.heat - d)); for (const id in o.saw) p.who[id] = round(Math.max(0, (p.who[id] || 0) - d * o.saw[id])); }
// 1 startled, 2 worried, 3 upset or angry; 0: has seen nothing lately
export function stage(p, id, T = TUNE.react) { const v = id ? Math.max(p.who[id] || 0, p.heat * T.share) : p.heat; return v < 0.05 ? 0 : v < T.worried ? 1 : v < T.angry ? 2 : 3; }
export const due = (p, place, T = TUNE.react) => p.heat >= (T.call[place] ?? 1e9);
// after a call: it is out of the system, for a while
export function relieve(p, k = TUNE.react.paid) { p.heat = round(p.heat * k); for (const id in p.who) p.who[id] = round(p.who[id] * k); p.open = null; p.recent = 0; }

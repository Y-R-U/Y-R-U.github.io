// A few days in the unit, as numbers. Nothing of it is ever shown. Pure functions; js/game/after.js keeps the state in the save, tools/game/test_after.mjs tries them.
//   s: { day, good, load, calm, broke, done { breakfast, art, garden, talk }, paint }
// A day is over after breakfast and one or two other things, or by itself after a while of plain peace. A day with much broken in it goes by like any other,
// it only does not count; and after enough days the door opens whatever happened.
import { TUNE } from './tuning.js';
const U = TUNE.after.unit;
export const newStay = load => ({ day: 1, good: 0, load: Math.round(load), calm: 0, broke: 0, done: {}, did: {}, paint: 0, fresh: true });
export const enough = (s, T = U) => { const n = Object.keys(s.done).length; return n >= T.things && !!s.done.breakfast && s.calm >= T.least || s.calm >= T.slow; };
export const wanted = (s, T = U) => T.days + (s.load >= T.heavy ? 1 : 0);
export function night(s, T = U) { if (s.broke < T.broke) s.good++; s.day++; s.calm = 0; s.broke = 0; s.done = {}; return s; }
export const ready = (s, T = U) => s.good >= wanted(s, T) || s.day > T.most;
// Everything else has been tried lately: journeys [{ to, at }] to the ward and to the station, one after the other
export const tried = (trips, now, T = U) => { const l = (trips || []).filter(t => now - t.at < T.lately); return l.length >= T.trips && ['ward', 'station'].every(p => l.some(t => t.to === p)); };

import { CHIP_RATE, CHIP_WEEK_CAP, CHIP_ENDINGS, CHIP_REPORT_DAYS, CHIP_OFFER, PAY_NOTES, PAY_NOTE_END } from '../data/chip.js';

// sb.chip: offered (day|null), on, fitDay, logged (linked minutes this week), beat (0..6), ending, track, paid, weeks, rueWeek
export function newChip() {
  return { offered: null, on: false, fitDay: null, logged: 0, beat: 0, ending: null, track: false, paid: 0, weeks: 0, rueWeek: -1, seen: 0 };
}
export const chipRate = (level) => CHIP_RATE * Math.pow(1.09, Math.max(0, level - 1));
export const chipMult = (C) => (C.ending ? CHIP_ENDINGS[C.ending].mult : 1);
export const chipEstimate = (C, level) => Math.round(Math.min(C.logged, CHIP_WEEK_CAP) * chipRate(level) * chipMult(C));
export const offerDue = (C, day, level) => C.offered == null && day >= CHIP_OFFER.day && level >= CHIP_OFFER.level;

// only minutes you are actually linked count: Unlink and sleep log nothing
export function chipLive(C, minutes) { if (C.on) C.logged = Math.min(CHIP_WEEK_CAP, C.logged + minutes); }

// the 06:00 roll: the first odd morning report, and the weekly stipend on every 7th morning since fitting
export function chipMorning(C, day, level) {
  const out = { pay: 0, report: false, week: 0, note: '' };
  if (!C.on || C.fitDay == null) return out;
  const since = day - C.fitDay;
  if (C.beat === 0 && since >= CHIP_REPORT_DAYS && !C.ending) { C.beat = 1; out.report = true; }
  if (since > 0 && since % 7 === 0) {
    out.week = ++C.weeks;
    out.logged = C.logged;
    out.pay = chipEstimate(C, level);
    out.note = C.ending ? PAY_NOTE_END[C.ending] || '' : PAY_NOTES[Math.min(PAY_NOTES.length - 1, C.weeks - 1)];
    C.paid += out.pay;
    C.logged = 0;
  }
  return out;
}

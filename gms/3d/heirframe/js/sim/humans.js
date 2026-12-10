// H3 the human side (pure, Sandbox only): human activities that undo body drift, the Glasshouse note, ties with
// the Livers. Drift scale for reference: a game day fully linked adds 0.04; an 8 h sleep takes 0.04 off.
export const ACTIVITIES = {
  meal: { min: 45, cut: 0.05, label: 'A real meal', where: 'garden' },
  dance: { min: 30, cut: 0.04, label: 'Dancing', where: 'garden' },
  garden: { min: 40, cut: 0.03, label: 'Working the beds', where: 'garden' },
  stretch: { min: 15, cut: 0.015, label: 'A long stretch', where: 'any' },
  // H4
  scan: { min: 10, cut: 0, label: 'A body scan', where: 'clinic' },
  physio: { min: 25, cut: 0.02, label: 'The walking bars', where: 'clinic' },
  treadmill: { min: 30, cut: 0.045, label: 'The old treadmill', where: 'gym' },
  lift: { min: 20, cut: 0.03, label: 'The bar with Tam', where: 'gym' },
};
export const TIE_MAX = 5;
export const NOTE_DAY = 4;

// the same activity again on the same day helps less (½, then ¼)
export function activityCut(kind, timesToday = 0) {
  const a = ACTIVITIES[kind];
  return a ? a.cut / Math.pow(2, Math.min(2, Math.max(0, timesToday))) : 0;
}
export function activityStep(drift, kind, timesToday = 0) {
  return Math.max(0, (+drift || 0) - activityCut(kind, timesToday));
}

export function newHumanSide() {
  return { note: 0, read: false, found: false, visits: 0, ties: {}, talkDay: {}, acts: { day: 0, n: {} }, neighbour: 0, arc: 0, gym: false, clinic: 0, scans: [] };
}

// H4 opening hours (minute of the day); a span may wrap past midnight
export const HOURS = { clinic: [[8 * 60, 18 * 60]], gym: [[6 * 60, 9 * 60], [18 * 60, 2 * 60]] };
export function openAt(place, minute) {
  const m = ((minute % 1440) + 1440) % 1440;
  return (HOURS[place] || [[0, 1440]]).some(([a, b]) => (a <= b ? m >= a && m < b : m >= a || m < b));
}
export const hoursText = (place) => (HOURS[place] || []).map(([a, b]) => `${String(a / 60 | 0).padStart(2, '0')}:00–${String(b / 60 | 0).padStart(2, '0')}:00`).join(' and ');

// the Boiler Room door opens once Bram or Kesh trusts you (tie 2), and stays open
export const GYM_TIE = 2;
export const gymUnlocked = (h) => !!h.gym || (h.ties.bram || 0) >= GYM_TIE || (h.ties.kesh || 0) >= GYM_TIE;

// the clinic's honest readout; toWasting = game days fully linked until the body reads 'wasting' (0.55)
export function scanReport(drift) {
  const d = Math.max(0, Math.min(1, +drift || 0));
  return { drift: d, muscle: Math.round(100 - d * 55), bone: Math.round(100 - d * 22), colour: Math.round(100 - d * 60), toWasting: Math.max(0, Math.ceil((0.55 - d) / 0.04 - 1e-9)) };
}

// "Pell stands up": an optional four-beat arc across the corridor, the Glasshouse and the clinic.
// stage 0 → 1 Pell asks what walking is like (third look, after you have found the roof)
//       1 → 2 Mari gives you her spare coat for him
//       2 → 3 the clinic tech says, off the record, that his legs can still take him
//       3 → 4 you bring the coat; he stands in his doorway for a minute
export const ARC_END = 4;
export function arcNext(h, who) {
  const s = h.arc || 0;
  if (s === 0 && who === 'pell' && h.found && h.neighbour >= 3) return 1;
  if (s === 1 && who === 'mari') return 2;
  if (s === 2 && who === 'sena') return 3;
  if (s === 3 && who === 'pell') return 4;
  return null;
}

// the note shows up from NOTE_DAY, or the morning after the chip thread closes, whichever comes first
export function noteDue(h, day, chipEnded) {
  return !h.note && (day >= NOTE_DAY || !!chipEnded);
}

// a talk raises the tie once per game day; returns the tier to speak from (before the raise)
export function tieTalk(h, id, day) {
  const t = h.ties[id] || 0;
  if (h.talkDay[id] === day) return { tier: Math.max(0, t - 1), tie: t, raised: false };
  h.talkDay[id] = day;
  h.ties[id] = Math.min(TIE_MAX, t + 1);
  return { tier: t, tie: h.ties[id], raised: h.ties[id] > t };
}

export function actsToday(h, day) {
  if (h.acts.day !== day) h.acts = { day, n: {} };
  return h.acts.n;
}

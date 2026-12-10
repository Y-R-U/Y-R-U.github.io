// H3 the human side (pure, Sandbox only): human activities that undo body drift, the Glasshouse note, ties with
// the Livers. Drift scale for reference: a game day fully linked adds 0.04; an 8 h sleep takes 0.04 off.
export const ACTIVITIES = {
  meal: { min: 45, cut: 0.05, label: 'A real meal', where: 'garden' },
  dance: { min: 30, cut: 0.04, label: 'Dancing', where: 'garden' },
  garden: { min: 40, cut: 0.03, label: 'Working the beds', where: 'garden' },
  stretch: { min: 15, cut: 0.015, label: 'A long stretch', where: 'any' },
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
  return { note: 0, read: false, found: false, visits: 0, ties: {}, talkDay: {}, acts: { day: 0, n: {} }, neighbour: 0 };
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

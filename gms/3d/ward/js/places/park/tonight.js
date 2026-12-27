// Whose evening it is over there, by what the save says. No three.js, no page: Node can test it.
export const LANTERNS = 5;
export const complaint = data => data.happen?.beside?.complaint || {};
export const swanHere = data => (complaint(data).dark || 0) >= LANTERNS && !((data.lairs?.swan?.back || 0) > data.clock);
export const tonight = data => swanHere(data) ? 'swan' : 'emperor';
// 0 the far side of the pond .. 1 beside the bandstand; null: there is no swan
export const nearer = data => { const c = complaint(data), l = data.lairs?.swan, m = 20 * 60; if (!(c.dark > 0)) return null; if (!l?.won) return Math.min(1, (c.dark - 1) / (LANTERNS - 1)); return Math.min(1, Math.max(0, 1 - (l.back - data.clock) / m)); };
// has she ever been here
export const known = data => swanHere(data) || data.lairs?.swan?.won > 0;

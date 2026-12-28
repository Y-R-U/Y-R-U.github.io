// Small results that take long to work out and always come out the same, kept between visits. A copy is only used if everything it was made from is unchanged;
// storage that is missing, full or damaged only means that the work is done again.
const KEY = 'ward.light', MOST = 90; let all = null, late = 0;
export const hash = s => { let a = 2166136261, b = 5381; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = Math.imul(b, 33) ^ c; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };
export const pack = a => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
export const unpack = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Uint16Array(u.buffer); };
function read() { if (all) return all; try { all = JSON.parse(localStorage.getItem(KEY)); } catch { /* start afresh */ } if (!all || typeof all !== 'object' || Array.isArray(all)) all = {}; return all; }
function write() { clearTimeout(late); late = setTimeout(() => { const l = Object.entries(all).sort((a, b) => b[1].t - a[1].t).slice(0, MOST); all = Object.fromEntries(l); try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* full or shut: next time then */ } }, 3000); }
// from: text of everything the result depends on, code included. length: how many numbers there must be. make(): { data: Uint16Array, more }
export function kept(from, length, make) {
  const k = hash(from), had = read()[k];
  try { if (had) { const data = unpack(had.d); if (data.length === length && hash(had.d + JSON.stringify(had.m ?? null)) === had.h) return { data, more: had.m }; } } catch { /* damaged */ }
  const { data, more } = make(); try { const d = pack(data); all[k] = { d, m: more, h: hash(d + JSON.stringify(more ?? null)), t: Date.now() }; write(); } catch { /* not kept */ } return { data, more };
}
// is there already a copy of what these make?
export const has = (from, length) => { try { const h = read()[hash(from)]; return !!h && unpack(h.d).length === length && hash(h.d + JSON.stringify(h.m ?? null)) === h.h; } catch { return false; } };

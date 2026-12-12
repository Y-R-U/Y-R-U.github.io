import { ECHO } from '../data/progress.js';
import { ZONES } from '../data/zones.js';
import { starterSword, slotOf } from './items.js';

// Ascension: reset level, coins and dimension; keep bound gear, relics, secrets, titles; earn Echoes for the tree.
export const ASCEND_AT = 3;          // clear Dimension 3 in this cycle to be allowed
export const nodeRank = (m, id) => m.asc.nodes[id] || 0;
export const canAscend = (m) => m.asc.cycleBest >= ASCEND_AT;
export const echoesFor = (m) => (canAscend(m) ? m.asc.cycleBest * 4 + Math.floor(m.level / 4) + m.asc.rank * 2 : 0);

export function echoFlag(m, key, d) {
  let out = d; for (const id in m.asc.nodes) { const n = ECHO[id], r = m.asc.nodes[id]; if (r > 0 && n?.[key]) out = (out === d ? 0 : out) + n[key](r); }
  return out;
}
export const echoSources = (m) => Object.entries(m.asc.nodes).filter(([id, r]) => r > 0 && ECHO[id]).map(([id, r]) => ({ id: 'echo.' + id, kind: 'echo', def: ECHO[id], v: r }));
const reqMet = (m, n) => !n.req.length || n.req.some((q) => nodeRank(m, q) > 0);
export function nodeState(m, id) { const n = ECHO[id], r = nodeRank(m, id); return r >= n.max ? 'max' : !reqMet(m, n) ? 'locked' : m.asc.echoes >= n.cost ? 'buy' : 'poor'; }
export function buyNode(m, id) { if (nodeState(m, id) !== 'buy') return false; const n = ECHO[id]; m.asc.echoes -= n.cost; m.asc.nodes[id] = nodeRank(m, id) + 1; return true; }
export function refundEchoes(m) { let back = 0; for (const id in m.asc.nodes) back += ECHO[id].cost * m.asc.nodes[id]; m.asc.nodes = {}; m.asc.echoes += back; return back; }

export function ascend(m) {
  if (!canAscend(m)) return 0;
  const got = echoesFor(m); m.asc.echoes += got; m.asc.total += got; m.asc.rank++; m.asc.cycleBest = 0;
  m.level = 1; m.xp = 0; m.coins = 0; m.zone = 1; m.entryBoons = []; m.start = 1; for (const k in m.attrs) m.attrs[k] = 0;
  m.inv = m.inv.filter((it) => it.bound); for (const s in m.eq) if (!m.inv.some((it) => it.uid === m.eq[s])) delete m.eq[s];
  if (!m.eq.weapon) { const w = m.inv.find((it) => slotOf(it) === 'weapon'); if (w) m.eq.weapon = w.uid; else { const s = starterSword(); s.uid = m.nextUid++; m.inv.push(s); m.eq.weapon = s.uid; } }
  return got;
}
// Deep Roots: begin at dimension d when d-1 has been cleared (ever) and d is within reach of its rank.
export function allowedStarts(m, dims = Object.keys(ZONES).length) {
  const r = echoFlag(m, 'roots', 0), max = Math.min(dims, 1 + 3 * r), out = [1];
  for (let d = 2; d <= max; d++) if (m.cleared[d - 1]) out.push(d);
  return out;
}
export function chooseStart(m, d, dims) { if (!allowedStarts(m, dims).includes(d)) return false; m.start = d; m.zone = d; m.entryBoons = []; return true; }

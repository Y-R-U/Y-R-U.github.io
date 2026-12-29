// Prepare unattached props only. Mounting another live world here would overwrite
// the active world's lighting, terrain, player and simulation registries.
import { detail, setDetail } from '../props/geo.js';
import { early, placeIds } from './index.js';

const pending = new Map();
const idle = () => new Promise(resolve => {
  if (globalThis.requestIdleCallback) requestIdleCallback(resolve);
  else requestAnimationFrame(() => setTimeout(resolve, 0));
});

export function takeProps(place, quality) {
  const entry = pending.get(place.id);
  pending.delete(place.id);
  if (entry?.quality === quality && entry.placements === place.placements) return entry.items;
  return new Map();
}

function entryOf({ id, placements }, quality) { const e = pending.get(id) || { quality, placements, items: new Map(), bytes: 0 }; pending.set(id, e); return e; }
function make(place, p, quality) { const old = detail(); try { return place.buildProp(p.type, { quality, variant: p.variant }); } finally { setDetail(old); } }
function weigh({ object }) { let n = 0; object.traverse(o => { if (o.geometry) n += [o.geometry.index, ...Object.values(o.geometry.attributes)].reduce((s, a) => s + (a?.array.byteLength || 0), 0); }); return n; }
const keep = (e, p, made) => { e.items.set(p, made); return weigh(made); };
const budget = quality => (navigator.deviceMemory <= 2 || quality === 'low') ? 0 : (navigator.deviceMemory <= 4 ? 6 : 12) * 1048576;
const off = new URLSearchParams(location.search).get('ahead') === 'off';
// Too long for a frame, so they are made while the bar is still up: pictures that props of a place need and that are painted in one go, and the first of these props.
const PAINTED = { bush: ['bleaf', 'bsign'], park: ['pleaf', 'psign', 'phedge'], road: ['rsign'], home: ['wood', 'art'] };
const LONG = { ward: ['bed', 'sink'], park: ['topiary'] };
export async function paintExits(doors, quality, turn, skip = () => false) {
  if (off || !budget(quality)) return;
  for (const to of new Set(doors.map(d => d.to))) {
    if (!PAINTED[to] && !LONG[to] || !placeIds.includes(to) || skip(to)) continue;
    try {
      const place = await early(to, turn), { mat } = await import('./kit.js'); for (const name of PAINTED[to] || []) { mat(name); await turn(true); }
      if (LONG[to]) { await place.prepare?.().things; const e = entryOf(place, quality); for (const type of LONG[to]) { const p = place.placements.find(q => q.type === type); if (p && !e.items.has(p)) { e.bytes += keep(e, p, make(place, p, quality)); await turn(true); } } }
    } catch (e) { if (typeof e === 'symbol') throw e; console.warn('Exit pictures', to, e); }
  }
}

export async function prepareExits(exits, quality, active) {
  const limit = budget(quality);
  for (const id of pending.keys()) if (!exits.has(id)) pending.delete(id);
  if (!limit || off) return;
  let total = 0;
  for (const e of pending.values()) total += e.bytes;
  for (const place of exits.values()) {
    if (!active() || total >= limit) return;
    const { id, placements, buildProp } = place;
    if (!buildProp) continue;
    const e = entryOf(place, quality);
    try {
      await place.prepare?.().things;
      let start = -Infinity;
      for (const p of placements) {
        if (e.items.has(p)) continue;
        while (performance.now() - start >= 2) {
          const slot = await idle();
          if (!active() || pending.get(id) !== e || document.hidden) return;
          if (slot && slot.timeRemaining() < 2) continue;
          start = performance.now();
        }
        const result = make(place, p, quality), bytes = weigh(result);
        if (total + bytes > limit) return;
        e.items.set(p, result);
        total += bytes;
        e.bytes += bytes;
      }
    } catch (error) { console.warn('Deferred prop preparation', id, error); }
  }
}

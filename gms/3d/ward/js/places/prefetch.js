// Prepare unattached props only. Mounting another live world here would overwrite
// the active world's lighting, terrain, player and simulation registries.
import { detail, setDetail } from '../props/geo.js';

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

export async function prepareExits(exits, quality, active) {
  const limit = (navigator.deviceMemory <= 2 || quality === 'low') ? 0 :
    (navigator.deviceMemory <= 4 ? 6 : 12) * 1048576;
  for (const id of pending.keys()) if (!exits.has(id)) pending.delete(id);
  if (!limit || new URLSearchParams(location.search).get('ahead') === 'off') return;
  let total = 0;
  for (const e of pending.values()) total += e.bytes;
  for (const place of exits.values()) {
    if (!active() || total >= limit) return;
    const { id, placements, buildProp } = place;
    if (!buildProp) continue;
    const e = pending.get(id) || { quality, placements, items: new Map(), bytes: 0 };
    pending.set(id, e);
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
        const old = detail();
        let result;
        try { result = buildProp(p.type, { quality, variant: p.variant }); }
        finally { setDetail(old); }
        let bytes = 0;
        result.object.traverse(o => {
          if (!o.geometry) return;
          bytes += o.geometry.index?.array.byteLength || 0;
          for (const a of Object.values(o.geometry.attributes)) bytes += a.array.byteLength;
        });
        if (total + bytes > limit) return;
        e.items.set(p, result);
        total += bytes;
        e.bytes += bytes;
      }
    } catch (error) { console.warn('Deferred prop preparation', id, error); }
  }
}

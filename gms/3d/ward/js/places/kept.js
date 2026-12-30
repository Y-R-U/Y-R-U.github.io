// The places that were left last, standing as they are, so that going back takes no time. Prefer exits, then recent and frequent visits.
// All of them and the place on the screen together stay under a limit of graphics memory (MB), less on small phones; js/places/free.js weighs them.
const MB = 1048576, SHARED = 50, SIZE = { ward: 95, home: 100, bush: 50, park: 62, road: 48, station: 85, unit: 118, drive: 95, town: 85, site: 85, docks: 60 }, LESS = { low: 0.6, medium: 0.8, high: 1, ultra: 1.4 };      // SIZE: one place alone, measured; SHARED: what every place uses
export function limitFor(quality, memory = navigator.deviceMemory) { const most = { low: 120, medium: 210, high: 300, ultra: 380 }[quality] || 300; return memory === undefined ? Math.min(most, 240) : memory <= 2 ? 0 : memory <= 4 ? Math.min(most, 200) : most; }
// Optional LAN experiment. Keep the small-device safeguards and the usual default.
export function cacheBudget(quality, requested, memory = navigator.deviceMemory) {
  const normal = limitFor(quality, memory);
  if (memory <= 4 || !/^\d+$/.test(requested)) return normal;
  return Math.min(1024,Number(requested));
}
// free(h): lets go of everything of one place
export function createKept({ limit, quality, free }) {
  const list = [], size = id => (SIZE[id] || 100) * (LESS[quality] || 1); let most = limit;
  const sum = () => { const all = new Map(); for (const h of list) for (const [k, b] of h.weight) all.set(k, b); let n = 0; for (const b of all.values()) n += b; return n / MB; };
  const over = next => list.length && Math.max(sum(), SHARED) + size(next) > most;
  const visits = new Map();
  let exits = new Set();
  // List order encodes recency. Bounded frequency lets older favourites age out.
  function victim() {
    let index = 0, best = Infinity;
    list.forEach(({id}, i) => {
      const score = (exits.has(id) ? list.length + 3 : 0) + i + Math.min(3, (visits.get(id) || 1) - 1);
      if (score < best) { best = score; index = i; }
    });
    return index;
  }
  const api = {
    arriving(place) {
      exits = new Set(place.doors.map(d => d.to).filter(Boolean));
      for (const [id,n] of visits) visits.set(id, n * .85);
      visits.set(place.id, (visits.get(place.id) || 0) + 1);
    },
    get ids() { return list.map(h => h.id); }, get mb() { return sum(); }, get limit() { return most; }, set limit(v) { most = v; if (v <= 0) api.clear(); },
    has: id => list.some(h => h.id === id),
    // is it worth keeping while the hero is in `next`?
    // Reserve street memory on entry. Street singletons must still dispose on exit.
    fits: (id, next) => id !== 'town' && id !== 'drive' && size(id) + size(next) + SHARED <= most,
    put(h, weight) { h.weight = weight; list.push(h); },
    // room for the place that comes next, before anything of it is made
    room(next) { while (over(next)) free(list.splice(victim(), 1)[0]); },
    take(id) { const i = list.findIndex(h => h.id === id); return i < 0 ? null : list.splice(i, 1)[0]; },
    // lost: the graphics card has forgotten everything already
    clear(lost = false) { const l = list.splice(0); if (!lost) l.forEach(free); },
  };
  return api;
}

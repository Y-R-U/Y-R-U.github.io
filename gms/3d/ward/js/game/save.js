// One save for the whole game: { version, place, at, world, clock, places: { id: { left, sim } }, skills, harm, hero }.
// Every part looks after its own data; this file only keeps it together, brings old saves up to date and writes.
const KEY = 'ward.world', VERSION = 2;
const parse = t => { try { return JSON.parse(t); } catch { return null; } };
const blank = () => ({ version: VERSION, place: null, at: null, world: 'real', clock: 0, places: {}, skills: null, harm: null, hero: null });
export function upgrade(d) {
  if (!d || typeof d !== 'object') return blank();
  if (d.version === 1 && d.entities) return { ...blank(), world: d.world === 'magic' ? 'magic' : 'real', place: 'ward', places: { ward: { left: 0, sim: d } } };
  return d.version === VERSION && d.places && typeof d.places === 'object' ? { ...blank(), ...d } : blank();
}
export function createSave({ fresh = false, storage = null } = {}) {
  const S = () => { try { return storage || localStorage; } catch { return null; } }, read = () => { try { return S().getItem(KEY); } catch { return null; } };
  let off = false, watch = null; const parts = [], data = fresh ? blank() : upgrade(parse(read()));
  const api = {
    data, isNew: !data.place,
    // f(data) is called before every write
    part(f) { parts.push(f); },
    write() { if (off) return; for (const f of parts) f(data); try { const raw = JSON.stringify(data); S().setItem(KEY, raw); watch?.(raw); } catch { /* storage blocked: the game lasts for this visit */ } },
    watch(fn) { watch = fn; },
    // Prevent pagehide and the departing room from undoing a restored save.
    replace(raw) {
      if (off) return false;
      try { S().setItem(KEY, raw); } catch { return false; }
      off = true;
      return true;
    },
    clear() { try { S().removeItem(KEY); } catch { /* nothing kept */ } },
    // wipes everything and never writes again; reload afterwards
    reset() { off = true; api.clear(); try { watch?.(null); } catch { /* storage blocked */ } },
    store: id => ({ read: () => data.places[id]?.sim || null, write(sim) { data.places[id] = { left: data.clock, sim: sim.toJSON() }; api.write(); }, clear: api.clear }),
    away: id => data.places[id] ? Math.max(0, data.clock - data.places[id].left) : 0,
  };
  return api;
}

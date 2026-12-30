// What the hero has cost other people, place by place. It is for the story code only: nothing here may ever be shown, logged or hinted at in text.
//   harm.of('home')  -> { total, owed, done, last, episodes, minds: { mum: 12.4, ... } }     total ever, owed = not put right by the hero, minds = how much each person has reason to
//   harm.minding(3)  -> [{ who, place, much }] everybody with more than that much reason, worst first
// Values are points: about 1 for a kicked-over chair, 5 for a wrecked bed.
const WHERE = { ward: { weight: 1, who: { nurse: 1, cleaner: 0.6 } }, home: { weight: 1.2, who: { mum: 1, dad: 1 } }, yard: { weight: 0.15, who: { dad: 0.5 } }, park: { weight: 0.2, who: { gardener: 0.5 } }, bush: { weight: 0.15, who: {} }, station: { weight: 0.8, who: { sergeant: 1, constable: 1 } }, unit: { weight: 0.6, who: { desmond: 1, wren: 0.5 } }, unitgarden: { weight: 0.12, who: { walter: 1 } }, docks: { weight: 0.35, who: { nell: 1, gus: 0.65 } }, site: { weight: 0.3, who: { nev: 1 } }, unitquiet: { weight: 0.1, who: { desmond: 0.3 } } }, OTHER = { weight: 0.5, who: {} };
const blank = () => ({ total: 0, owed: 0, done: 0, last: -1, episodes: 0, minds: {}, things: {} });
export function createHarm(saved = null) {
  const all = {}; for (const k in saved || {}) all[k] = { ...blank(), ...structuredClone(saved[k]) };
  const at = p => all[p] ||= blank(), rule = p => WHERE[p] || OTHER, r = v => Math.round(v * 100) / 100;
  const add = (o, place, n) => { for (const [who, k] of Object.entries(rule(place).who)) o.minds[who] = Math.max(0, r((o.minds[who] || 0) + n * k)); };
  return {
    // ev: from the simulation. Story damage and what helpers do are nobody's fault.
    note(ev, clock = 0) {
      const e = ev.entity; if (!e || ev.entry?.by === 'story') return; const o = at(e.place), w = rule(e.place).weight;
      if (ev.type === 'hit' && ev.changed) { const n = r((ev.to - ev.from) * e.max / 100 * w); o.total = r(o.total + n); o.owed = r(o.owed + n); o.last = clock; o.things[e.id] = r((o.things[e.id] || 0) + n); add(o, e.place, n); }
      if (ev.type === 'repair') { const n = o.things[e.id]; delete o.things[e.id]; if (n && ev.by === 'player') { o.owed = r(Math.max(0, o.owed - n)); o.done = r(o.done + n); add(o, e.place, -n * 0.7); } }
    },
    episode(place) { at(place).episodes++; },
    of(place) { const { things, ...o } = structuredClone(all[place] || blank()); void things; return o; },
    minding(least = 0) { return Object.entries(all).flatMap(([place, o]) => Object.entries(o.minds).map(([who, much]) => ({ who, place, much }))).filter(m => m.much > least).sort((a, b) => b.much - a.much); },
    toJSON: () => structuredClone(all),
  };
}

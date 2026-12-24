// Which small thing Mum or Dad says next. No three.js and no clock of its own: tools/story/life.mjs plays years of it in Node.
//   lines: [{ id, who, on, if }]   on: any | in | yard | kitchen | hedge | line, or something that happened: broke:in | broke:yard | tidied | tidied:<room or thing> | mended | episode | street (home from the park, see ../walks)
// AGAIN: seconds until a line may come back; by then the person has also said everything else there is for that occasion, and half of all he has. Otherwise he keeps quiet
const AGAIN = 2400, FRESH = 45, PAUSE = 55, THANKS = 150;      // PAUSE: between two remarks about nothing in particular; THANKS: between two about the same kind of event
export function createLife(lines, said = {}) {
  const news = [], root = l => l.on.split(':')[0];
  return {
    said, news,
    // what: as in `on`, most telling first
    happened(what, clock) { news.push({ what: [].concat(what), clock, heard: {} }); if (news.length > 12) news.shift(); },
    // tags: where they are, holds(name): conditions, tapped: the player asked, so say something even if it is not new. Null: nothing to say
    pick({ who, clock, tags = [], holds = () => true, tapped = false }) {
      const mine = lines.filter(l => l.who === who && (!l.if || holds(l.if))), when = l => said[l.id] ?? -1e9, old = l => clock - when(l), by = (a, b) => old(b) - old(a) || (a.id < b.id ? -1 : 1), event = l => /^(broke|tidied|mended|episode|street|today|over)/.test(l.on);
      const fresh = l => said[l.id] === undefined || old(l) > AGAIN && mine.filter(q => q !== l && when(q) > when(l)).length >= mine.length >> 1 && mine.every(q => q === l || q.on !== l.on || when(q) > when(l)), since = f => Math.min(1e9, ...mine.filter(f).map(old));
      for (const n of [...news].reverse()) { if (clock - n.clock > FRESH || n.heard[who]) continue; for (const w of n.what) { const l = mine.filter(q => q.on === w && fresh(q)).sort(by)[0]; if (!l || !w.startsWith('broke') && since(q => root(q) === root(l)) < THANKS) continue; n.heard[who] = true; said[l.id] = clock; return l.id; } }
      if (!tapped && since(l => !event(l)) < PAUSE) return null;
      const here = mine.filter(l => l.on === 'any' || tags.includes(l.on)), can = here.filter(fresh).sort((a, b) => !!b.if - !!a.if || (tags.indexOf(b.on) - tags.indexOf(a.on)) * 0.5 || by(a, b)), l = can[0] || (tapped ? here.filter(q => old(q) > 60).sort(by)[0] : null); if (!l) return null; said[l.id] = clock; return l.id;
    },
  };
}

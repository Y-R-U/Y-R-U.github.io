// Which small thing Mum or Dad says next. No three.js and no clock of its own: tools/story/life.mjs plays years of it in Node.
//   lines: [{ id, who, on, if }]   on: any | in | yard | kitchen | hedge | line, or something that happened: broke:in | broke:yard | tidied | tidied:<room or thing> | mended | episode | street (home from the park, see ../walks)
const AGAIN = 420, FRESH = 45;
export function createLife(lines, said = {}) {
  const news = [];
  return {
    said, news,
    // what: as in `on`, most telling first
    happened(what, clock) { news.push({ what: [].concat(what), clock, heard: {} }); if (news.length > 12) news.shift(); },
    // tags: where they are, holds(name): conditions, tapped: the player asked, so say something even if it is not new. Null: nothing to say
    pick({ who, clock, tags = [], holds = () => true, tapped = false }) {
      const mine = lines.filter(l => l.who === who && (!l.if || holds(l.if))), old = l => clock - (said[l.id] ?? -1e9), fresh = l => old(l) > AGAIN, by = (a, b) => old(b) - old(a) || (a.id < b.id ? -1 : 1);
      for (const n of [...news].reverse()) { if (clock - n.clock > FRESH || n.heard[who]) continue; for (const w of n.what) { const l = mine.filter(q => q.on === w && fresh(q)).sort(by)[0]; if (l) { n.heard[who] = true; said[l.id] = clock; return l.id; } } }
      const here = mine.filter(l => l.on === 'any' || tags.includes(l.on)), can = here.filter(fresh).sort((a, b) => !!b.if - !!a.if || (tags.indexOf(b.on) - tags.indexOf(a.on)) * 0.5 || by(a, b)), l = can[0] || (tapped ? here.sort(by)[0] : null); if (!l) return null; said[l.id] = clock; return l.id;
    },
  };
}

// Characters to test the curve with, built through the real meta (js/meta). band(dim, kind):
//   fresh     level 1, the worn sword, nothing else
//   normal    what a player who levels normally carries into Dimension `dim`: level, uncommon gear (a rare weapon) of
//             the last dimension's item level, a few smith levels, the shop upgrades its coins buy, the relics of the dimensions behind it
//   ascended  normal, plus the Echo tree of about two ascensions (ASC_NODES) and the rank aura
// LEVEL is measured by tools/campaign.mjs (the level a campaign bot actually has when it first walks into each dimension).
import * as M from '../js/meta/meta.js';
import { rollItem } from '../js/meta/items.js';
import { rng } from '../js/sim/rng.js';
import { RELICS } from '../js/data/relics.js';

export const LEVEL = { 1: 1, 2: 15, 3: 21, 4: 26, 5: 30, 6: 34, 7: 38, 8: 41, 9: 44, 10: 47 };
// About 75 Echoes: two ascensions taken around Dimensions 5-6.
export const ASC_NODES = { b1: 5, w1: 5, b2: 3, b3: 3, w2: 3, w3: 3, b4: 2, w4: 1, b6: 1, w6: 1, w5: 1, b5: 1, w7: 1, r1: 4, r2: 3 };
const KIT = { weapon: 'broadsword', helm: 'ironHelm', chest: 'brigandine', gloves: 'gauntlets', boots: 'boots', cloak: null, ring: null, amulet: null };

export function band(dim, kind = 'normal', seed = 1) {
  const m = M.createMeta(); m.zone = dim; for (let d = 1; d < dim; d++) m.cleared[d] = 600;
  if (kind === 'fresh') return m;
  const R = rng(seed * 31 + dim), il = Math.max(1, (dim - 1) * 10 - 3);
  m.level = LEVEL[dim];
  for (const slot of Object.keys(KIT)) { const it = rollItem(R, KIT[slot] ? { ilvl: il, r: 1 + (slot === 'weapon' ? 1 : 0), base: KIT[slot] } : { ilvl: il, r: 1, slot }); it.plus = Math.min(4, (dim - 1) >> 1); M.give(m, it, true); }
  m.upgrades = { whetstone: Math.min(5, (dim - 1) >> 1), thickSkin: Math.min(5, (dim - 1) >> 1) };
  m.relics = Object.keys(RELICS).filter((id) => RELICS[id].zone < dim);
  m.potions = dim > 2 ? 2 : 0;
  if (kind === 'ascended') { m.asc.nodes = { ...ASC_NODES }; m.asc.rank = 2; }
  return m;
}

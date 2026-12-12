import { SLOTS, RARITY, BASES, BASE_IDS, AFFIXES, ilvlFactor, zoneIlvl, STAT_NAME, PCT, SET_COLOR } from '../data/items.js';
import { UNIQUES, UNIQUE_IDS, SETS, SET_IDS, BOSS_LOOT } from '../data/items_unique.js';

// Items are small records; every number on them is recomputed from (base, rarity, ilvl, rolls, plus), so a balance change
// or a smith upgrade never needs a migration.
//   { uid, base, r: rarity index, ilvl, plus, aff: [{ id, q }], u?: unique id, set?: set id, lock?, bound? }
export const MAX_PLUS = 10;
export const plusK = (p) => 1 + 0.1 * (p || 0);
const R6 = (v) => Math.round(v * 1e4) / 1e4;

// Rarity odds per source, Common..Mythic. Luck shifts weight from the first two to the rest.
export const ODDS = { normal: [62, 27, 9, 1.6, 0.4, 0], elite: [26, 36, 27, 8.5, 2.5, 0], mini: [0, 38, 42, 15, 5, 0], boss: [0, 0, 40, 36, 20, 4], shop: [0, 34, 40, 20, 6, 0] };
export const DROP = { normal: 0.0016, elite: 0.06 };

export function pickRarity(R, src = 'normal', luck = 0) {
  const w = ODDS[src].map((v, i) => (i < 2 ? v * Math.max(0.2, 1 - luck * 2) : v * (1 + luck * 3))), t = w.reduce((a, b) => a + b, 0);
  let x = R() * t; for (let i = 0; i < 6; i++) { x -= w[i]; if (x < 0) return i; } return 5;
}
function rollAffixes(R, slot, n, have = []) {
  const pool = Object.values(AFFIXES).filter((a) => a.slots.includes(slot)), out = [];
  for (let k = 0; k < n; k++) {
    const opts = pool.filter((a) => !have.includes(a.id) && !out.some((o) => o.id === a.id)); if (!opts.length) break;
    let t = opts.reduce((s, a) => s + a.w, 0), x = R() * t, pick = opts[0]; for (const a of opts) { x -= a.w; if (x < 0) { pick = a; break; } }
    out.push({ id: pick.id, q: R6(0.55 + R() * 0.45) });
  }
  return out;
}
// rollItem(R, { ilvl, r, slot, base, u, set }) — any field left out is rolled.
export function rollItem(R, o = {}) {
  let r = o.r ?? pickRarity(R, 'normal'), u = o.u, set = o.set, base = o.base;
  if (u) { base = UNIQUES[u].base; r = Math.max(4, r); }
  else if (set) { const ids = Object.keys(SETS[set].pieces); base = base && SETS[set].pieces[base] ? base : ids[Math.floor(R() * ids.length)]; r = 3; }
  else if (r >= 4 && !base) { if (R() < 0.6) { u = UNIQUE_IDS[Math.floor(R() * UNIQUE_IDS.length)]; base = UNIQUES[u].base; } else { set = SET_IDS[Math.floor(R() * SET_IDS.length)]; const ids = Object.keys(SETS[set].pieces); base = ids[Math.floor(R() * ids.length)]; r = 3; } }
  if (!base) { const ids = o.slot ? BASE_IDS.filter((k) => BASES[k].slot === o.slot) : BASE_IDS; base = ids[Math.floor(R() * ids.length)]; }
  const b = BASES[base], it = { uid: 0, base, r, ilvl: Math.max(1, Math.round(o.ilvl || 1)), plus: 0, aff: rollAffixes(R, b.slot, RARITY[r].affixes) };
  if (u) it.u = u; if (set) it.set = set; return it;
}
export const starterSword = () => ({ uid: 0, base: 'wornSword', r: 0, ilvl: 1, plus: 0, aff: [], bound: true });

export const slotOf = (it) => BASES[it.base].slot;
export const classOf = (it) => BASES[it.base].cls || null;
export const itemName = (it) => (it.u ? UNIQUES[it.u].name : it.set ? SETS[it.set].pieces[it.base] : (it.aff.length && it.r >= 1 && it.r <= 2 ? AFFIXES[it.aff[0].id].name + ' ' : '') + BASES[it.base].name) + (it.plus ? ` +${it.plus}` : '');
export const itemColor = (it) => (it.set ? SET_COLOR : RARITY[it.r].color);
export const rarityName = (it) => (it.set ? 'Set' : it.u && it.r === 5 ? 'Mythic' : it.u ? 'Unique' : RARITY[it.r].name);
// Palette for the voxel model and the icon: [main, shade, glow].
export const itemPal = (it) => (it.u ? UNIQUES[it.u].pal : it.set ? SETS[it.set].pal : BASES[it.base].pal || null);
export const effectV = (it) => R6((it.r === 5 ? 1.15 : 1) * (1 + 0.06 * (it.plus || 0)));

export function affixValue(a, it) { const d = AFFIXES[a.id]; return R6(d.v(ilvlFactor(it.ilvl)) * RARITY[it.r].mult * a.q * plusK(it.plus)); }
export function itemMods(it) {
  const f = ilvlFactor(it.ilvl), k = RARITY[it.r].mult * plusK(it.plus), out = [];
  for (const m of BASES[it.base].implicit(f)) out.push(m.add !== undefined ? { s: m.s, add: R6(m.add * k) } : { s: m.s, inc: R6(m.inc * (m.inc < 0 ? 1 : k)) });
  for (const a of it.aff) { const d = AFFIXES[a.id], v = affixValue(a, it); out.push(d.kind === 'add' ? { s: d.s, add: v } : { s: d.s, inc: v }); }
  return out;
}
// -> one entry of the sim's loadout.gear
export function itemSource(it) {
  const effects = []; if (it.u) effects.push({ ...UNIQUES[it.u].eff, v: effectV(it) });
  return { id: 'g' + it.uid, mods: itemMods(it), effects };
}
// Set bonuses for what is worn -> loadout.sources
export function setSources(items) {
  const n = {}; for (const it of items) if (it?.set) n[it.set] = (n[it.set] || 0) + 1;
  const out = []; for (const id in n) { const s = SETS[id]; if (n[id] >= 2) out.push({ id: id + '2', kind: 'set', def: s.two }); if (n[id] >= 4) out.push({ id: id + '4', kind: 'set', def: s.four }); }
  return out;
}
export const setCount = (items, id) => items.filter((it) => it?.set === id).length;

// What drops. kind: normal | elite | mini | boss. Returns a list of items (usually empty).
export function rollDrop(R, { kind = 'normal', zone = 1, stage = 0, luck = 0, murk = false, boss = '', first = false } = {}) {
  const ilvl = kind === 'boss' ? zone * 10 : zone * 10 - 9 + Math.min(6, stage) + (kind === 'mini' ? 2 : 0) + (murk ? 1 : 0);
  if (kind === 'normal' || kind === 'elite') { if (R() >= DROP[kind] * (1 + luck * 2) * (murk ? 1.5 : 1)) return []; return [rollItem(R, { ilvl, r: pickRarity(R, kind, luck) })]; }
  if (kind === 'mini') { const L = BOSS_LOOT[boss], r = pickRarity(R, 'mini', luck); if (r >= 4 && L?.uniques.length && R() < 0.5) return [rollItem(R, { ilvl, u: L.uniques[Math.floor(R() * L.uniques.length)] })]; return [rollItem(R, { ilvl, r })]; }
  // A lieutenant: one good piece, usually from its own table, and a second ordinary-to-good one. The first kill is always Legendary.
  const L = BOSS_LOOT[boss] || { uniques: [], sets: [] }, out = []; let r = first ? 4 : pickRarity(R, 'boss', luck);
  if (r >= 4) { const own = R() < 0.7, useSet = R() < 0.4; if (useSet) out.push(rollItem(R, { ilvl, set: own && L.sets.length ? L.sets[Math.floor(R() * L.sets.length)] : SET_IDS[Math.floor(R() * SET_IDS.length)] })); else out.push(rollItem(R, { ilvl, r, u: own && L.uniques.length ? L.uniques[Math.floor(R() * L.uniques.length)] : UNIQUE_IDS[Math.floor(R() * UNIQUE_IDS.length)] })); }
  else out.push(rollItem(R, { ilvl, r }));
  out.push(rollItem(R, { ilvl: ilvl - 2, r: Math.min(3, pickRarity(R, 'elite', luck) + 1) }));
  return out;
}

export const SALVAGE = [{ ash: 2 }, { ash: 4 }, { ash: 6, ember: 1 }, { ash: 4, ember: 3 }, { ember: 5, glass: 1 }, { ember: 6, glass: 3 }];
export function salvageYield(it) { const y = { ...SALVAGE[it.r] }; if (it.set) y.glass = (y.glass || 0) + 1; for (let p = 1; p <= (it.plus || 0); p++) { y.ash = (y.ash || 0) + 2; if (p >= 4) y.ember = (y.ember || 0) + 1; } y.coins = Math.round(3 * RARITY[it.r].price * (1 + it.ilvl * 0.05)); return y; }

// ---- words for the UI ----
export function fmtMod(m) {
  const n = STAT_NAME[m.s] || m.s;
  if (m.more !== undefined) return `${m.more >= 1 ? '+' : '-'}${Math.round(Math.abs(m.more - 1) * 100)}% ${n} (multiplied)`;
  if (m.inc !== undefined) return `${m.inc >= 0 ? '+' : '-'}${Math.round(Math.abs(m.inc) * 1000) / 10}% ${n}`;
  if (PCT.has(m.s)) return `+${Math.round(m.add * 1000) / 10}% ${n}`;
  return `+${m.add < 10 ? Math.round(m.add * 10) / 10 : Math.round(m.add)} ${n}`;
}
export function describe(it) {
  const b = BASES[it.base], u = it.u && UNIQUES[it.u], st = it.set && SETS[it.set], mods = itemMods(it), nImp = b.implicit(1).length;
  return { name: itemName(it), color: itemColor(it), rarity: rarityName(it), type: b.cls ? `${b.name} · ${b.cls}` : b.name, slot: b.slot, ilvl: it.ilvl, plus: it.plus || 0,
    implicit: mods.slice(0, nImp).map(fmtMod), affixes: mods.slice(nImp).map(fmtMod), effect: u ? u.text : '', set: st ? { name: st.name, two: st.two.text, four: st.four.text, pieces: Object.values(st.pieces) } : null };
}
export const sortItems = (L, by = 'rarity') => L.sort(by === 'slot' ? (a, b) => SLOTS.indexOf(slotOf(a)) - SLOTS.indexOf(slotOf(b)) || b.r - a.r || b.ilvl - a.ilvl : by === 'level' ? (a, b) => b.ilvl - a.ilvl || b.r - a.r : (a, b) => b.r - a.r || !!b.set - !!a.set || b.ilvl - a.ilvl);
export { zoneIlvl };

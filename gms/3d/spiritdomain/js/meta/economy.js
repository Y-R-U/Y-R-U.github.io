import { SUPPLIES, UPGRADES, upgradeCost as upCost } from '../data/progress.js';
import { RARITY, zoneIlvl } from '../data/items.js';
import { RELICS } from '../data/relics.js';
import { rng, hash } from '../sim/rng.js';
import { rollItem, pickRarity, salvageYield, MAX_PLUS, slotOf } from './items.js';
import { byUid, isWorn, give, addMats, bagCount, bagSize } from './meta.js';
import { echoFlag } from './ascend.js';
import { AFFIXES } from '../data/items.js';

// The Shop and the Smith. Every function returns false when it refuses, so the UI can say why.
export const today = () => new Date().toISOString().slice(0, 10);     // UTC, so two devices agree on the day
export const discount = (m) => Math.min(0.4, echoFlag(m, 'discount', 0) + m.relics.reduce((a, id) => a + (RELICS[id]?.discount || 0), 0));
export const priced = (m, p) => Math.max(1, Math.round(p * (1 - discount(m))));
const pay = (m, c) => { if (m.coins < c) return false; m.coins -= c; return true; };

export function buySupply(m, id) { const s = SUPPLIES[id]; if ((m[s.key] || 0) >= s.cap) return false; if (!pay(m, priced(m, s.price))) return false; m[s.key] = (m[s.key] || 0) + 1; return true; }
export const upgradePrice = (m, id) => priced(m, upCost(id, m.upgrades[id] || 0));
export function buyUpgrade(m, id) { const r = m.upgrades[id] || 0; if (r >= UPGRADES[id].max) return false; if (!pay(m, upgradePrice(m, id))) return false; m.upgrades[id] = r + 1; return true; }

// Daily gear: six pieces, the same for everyone on the same UTC day and ascension. Rerolled when the stored day is older.
export const stockPrice = (m, it) => priced(m, Math.round(35 * RARITY[it.r].price * (1 + it.ilvl * 0.07) / 5) * 5);
export function refreshStock(m, day = today()) {
  if (m.shop.day && m.shop.day >= day) return false;
  const R = rng(hash(day + ':' + m.asc.rank)), ilvl = zoneIlvl(Math.max(1, m.best), 4), slots = ['weapon', 'helm', 'chest', 'cloak', null, null];
  m.shop = { day, sold: [], stock: slots.map((slot, i) => { const r = Math.max(1, pickRarity(R, 'shop')); return rollItem(R, { ilvl: ilvl + (i % 3), r: Math.min(r, 4), slot: slot || undefined }); }) };
  return true;
}
export function buyStock(m, i) {
  const it = m.shop.stock[i]; if (!it || m.shop.sold.includes(i) || bagCount(m) >= bagSize(m)) return false;
  if (!pay(m, stockPrice(m, it))) return false; m.shop.sold.push(i); give(m, JSON.parse(JSON.stringify(it))); return true;
}

// ---- Smith ----
const favour = (m) => 1 - 0.1 * (m.upgrades.favour || 0);
export function upgradeCost(m, it) {
  const p = it.plus || 0; if (p >= MAX_PLUS) return null;
  const k = RARITY[it.r].price ** 0.5 * (1 + it.ilvl * 0.04) * favour(m);
  return { coins: Math.round(18 * (p + 1) ** 1.55 * k), ash: 2 + p * 2, ember: p >= 4 ? p - 2 : 0, glass: p >= 8 ? p - 6 : 0 };
}
const afford = (m, c) => m.coins >= c.coins && m.mats.ash >= (c.ash || 0) && m.mats.ember >= (c.ember || 0) && m.mats.glass >= (c.glass || 0);
const spend = (m, c) => { m.coins -= c.coins; for (const k of ['ash', 'ember', 'glass']) m.mats[k] -= c[k] || 0; };
export function upgrade(m, uid) { const it = byUid(m, uid), c = it && upgradeCost(m, it); if (!c || !afford(m, c)) return false; spend(m, c); it.plus = (it.plus || 0) + 1; return true; }
export function rerollCost(m, it) { return { coins: Math.round(30 * RARITY[it.r].price ** 0.6 * (1 + it.ilvl * 0.05) * favour(m)), ash: 0, ember: 2 + it.r, glass: 0 }; }
// Rerolls affix i into a different affix (and roll) for that slot.
export function reroll(m, uid, i, R = Math.random) {
  const it = byUid(m, uid); if (!it || !it.aff[i]) return false; const c = rerollCost(m, it), free = m.chalk > 0;
  if (!free && !afford(m, c)) return false;
  const pool = Object.values(AFFIXES).filter((a) => a.slots.includes(slotOf(it)) && !it.aff.some((x) => x.id === a.id)); if (!pool.length) return false;
  if (free) m.chalk--; else spend(m, c);
  const a = pool[Math.floor(R() * pool.length)]; it.aff[i] = { id: a.id, q: Math.round((0.55 + R() * 0.45) * 1e4) / 1e4 }; return true;
}
export function salvage(m, uid) {
  const it = byUid(m, uid); if (!it || it.lock || isWorn(m, it) || it.base === 'wornSword') return false;
  m.inv = m.inv.filter((x) => x !== it); const y = salvageYield(it); addMats(m, y); return y;
}
// Salvage every unlocked, unworn, unbound item at or below rarity r.
export function salvageBelow(m, r) { const out = { ash: 0, ember: 0, glass: 0, coins: 0, n: 0 }; for (const it of m.inv.slice()) if (it.r <= r && !it.bound && !it.set) { const y = salvage(m, it.uid); if (y) { out.n++; for (const k in y) out[k] += y[k]; } } return out; }

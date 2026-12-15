import { ZONES, zoneData } from '../data/zones.js';
import { RELICS, RELIC_IDS } from '../data/relics.js';
import { BOONS, BOON_IDS } from '../data/boons.js';
import { SUPPLIES, UPGRADES, BAG } from '../data/progress.js';
import { SLOTS } from '../data/items.js';
import { POINTS } from '../sim/stats.js';
import { starterSword, slotOf, classOf, itemSource, setSources, salvageYield } from './items.js';
import { echoSources, echoFlag, allowedStarts } from './ascend.js';
import { FINAL } from '../data/choroch.js';
import { rollItem } from './items.js';
import { SECRET, SECRETS } from '../data/secrets.js';
import { TITLES } from '../data/titles.js';
import { PETS } from '../data/pets.js';
import { zoneIlvl } from '../data/items.js';

// Everything that outlives a run. Pure: storage is js/meta/save.js, screens are js/ui. A run is started from
// beginRun(meta) and hands itself back through onDeath / onComplete; loot and potions arrive as sim events.
export const SCHEMA = 2;
export const DIMENSIONS = Object.keys(ZONES).length;
export function createMeta() {
  const m = {
    schema: SCHEMA, level: 1, xp: 0, coins: 0, anchors: 1, potions: 0, tonicMight: 0, tonicVigor: 0, dice: 0, chalk: 0,
    mats: { ash: 0, ember: 0, glass: 0 }, inv: [], eq: {}, nextUid: 1, attrs: { might: 0, vigor: 0, spirit: 0, swift: 0 },
    relics: [], titles: [], secrets: [], skills: ['pulse', 'swallows'], zone: 1, start: 1, entryBoons: [], cleared: {}, best: 0, runs: 0, deaths: 0,
    upgrades: {}, asc: { rank: 0, echoes: 0, nodes: {}, cycleBest: 0, total: 0 }, shop: { day: '', stock: [], sold: [] },
    pendingRelic: null, stats: { coins: 0, kills: 0, bosses: 0, items: 0, wins: 0 }, seenIntro: false,
    final: { cleared: false, clears: 0, best: 0, at: 0 }, endless: false, title: '', pets: [], pet: '', secretSkills: [],
    survivors: [], quests: { prog: {}, done: [] }, endlessBest: 0, endlessRun: null, endlessPaid: [], endlessRuns: 0,
  };
  give(m, starterSword(), true); return m;
}
export function give(m, it, wear = false) { it.uid = m.nextUid++; m.inv.push(it); if (wear) m.eq[slotOf(it)] = it.uid; return it; }
export const byUid = (m, uid) => m.inv.find((it) => it.uid === uid) || null;
export const equipped = (m) => SLOTS.map((s) => byUid(m, m.eq[s])).filter(Boolean);
export const isWorn = (m, it) => m.eq[slotOf(it)] === it.uid;
export const bagSize = (m) => BAG + 8 * (m.upgrades.satchel || 0);
export const bagCount = (m) => m.inv.filter((it) => !isWorn(m, it)).length;
export const bindCap = (m) => 2 + echoFlag(m, 'binds', 0);
export function equip(m, uid) { const it = byUid(m, uid); if (!it) return false; m.eq[slotOf(it)] = uid; return true; }
export function unequip(m, slot) { if (slot === 'weapon' || !m.eq[slot]) return false; delete m.eq[slot]; return bagCount(m) <= bagSize(m) + 1 || true; }
export function toggleLock(m, uid) { const it = byUid(m, uid); if (it) it.lock = !it.lock; return !!it?.lock; }
export function toggleBind(m, uid) { const it = byUid(m, uid); if (!it) return false; if (it.bound) { if (it.base !== 'wornSword') it.bound = false; return true; } if (m.inv.filter((x) => x.bound && x.base !== 'wornSword').length >= bindCap(m)) return false; it.bound = true; return true; }

// ---- stat points: what you spent by hand stays; anything unspent is auto-assigned so it is never wasted ----
const ORDER = ['might', 'vigor', 'swift', 'might', 'vigor', 'spirit'];
export const totalPoints = (level) => Math.max(0, level - 1) * POINTS;
export const spentPoints = (m) => Object.values(m.attrs).reduce((a, b) => a + b, 0);
export const freePoints = (m, level = m.level) => Math.max(0, totalPoints(level) - spentPoints(m));
export function attributesAt(m, level) { const o = { ...m.attrs }; for (let i = 0, n = Math.max(0, totalPoints(level) - spentPoints(m)); i < n; i++) o[ORDER[i % 6]]++; return o; }
export function spendPoint(m, k) { if (!(k in m.attrs) || freePoints(m) <= 0) return false; m.attrs[k]++; return true; }
export function respec(m) { for (const k in m.attrs) m.attrs[k] = 0; }

// ---- the run ----
// Only the worn title counts (js/data/titles.js).
const titleSources = (m) => (TITLES[m.title] && m.titles.includes(m.title) ? [{ id: 'title.' + m.title, kind: 'title', def: TITLES[m.title] }] : []);
const upgradeSources = (m) => Object.entries(m.upgrades).filter(([id, r]) => r > 0 && UPGRADES[id].mods).map(([id, r]) => ({ id: 'up.' + id, kind: 'upgrade', def: { mods: () => UPGRADES[id].mods(r) } }));
const potionDef = { on: { tick(W, c, v, m) { m.used ??= 0; if (m.used < v && W.P.hp > 0 && W.P.hp < W.st.maxHp / 3 && !W.S.over) { m.used++; W.heal(W.st.maxHp * 0.5); W.emit({ t: 'potion', left: v - m.used }); } } } };
export function loadout(m, extra = []) {
  const eq = equipped(m), w = eq.find((it) => slotOf(it) === 'weapon');
  const sources = [...setSources(eq), ...upgradeSources(m), ...echoSources(m), ...titleSources(m), ...extra];
  if (m.potions > 0) sources.push({ id: 'potion', kind: 'potion', def: potionDef, v: m.potions });
  return {
    weapon: (w && classOf(w)) || 'sword', skills: m.skills, gear: eq.map(itemSource), sources, relics: m.relics, attributes: (lvl) => attributesAt(m, lvl), boons: m.entryBoons,
    level: m.level, xp: m.xp, coins: m.coins, carry: bagCount(m), rerolls: m.upgrades.steady || 0, loot: { gilded: echoFlag(m, 'gilded', 0), treasure: echoFlag(m, 'treasure', 1), first: !m.cleared[m.zone] }, aura: m.asc.rank,
    pet: PETS[m.pet] && m.pets.includes(m.pet) ? m.pet : null, secrets: { found: m.secrets, cleared: !!m.cleared[m.zone], final: !!m.final.cleared, count: m.secrets.length, relics: m.relics }, survivors: m.survivors,
  };
}
// Consumes the one-run buffs (tonics, dice) and returns the loadout for the coming run.
export function beginRun(m) {
  const extra = [];
  if (m.tonicMight > 0) { m.tonicMight--; extra.push({ id: 'tonicMight', kind: 'tonic', def: { mods: () => [{ s: 'dmg', inc: 0.15 }] } }); }
  if (m.tonicVigor > 0) { m.tonicVigor--; extra.push({ id: 'tonicVigor', kind: 'tonic', def: { mods: () => [{ s: 'maxHp', inc: 0.2 }] } }); }
  const L = loadout(m, extra); if (m.dice > 0) { m.dice--; L.rerolls += 2; }
  if (!m.entryBoons.length && echoFlag(m, 'oldBoon', 0)) { const ids = BOON_IDS.filter((id) => !BOONS[id].need && !BOONS[id].wants); L.boons = [{ id: ids[m.runs % ids.length], tier: 0 }]; }
  return L;
}
export function onLoot(m, item) {
  m.stats.items++;
  if (bagCount(m) >= bagSize(m)) { const y = salvageYield(item); addMats(m, y); return { item, salvaged: y }; }
  give(m, item); return { item };
}
export const onPotion = (m) => { m.potions = Math.max(0, m.potions - 1); };
export function addMats(m, y) { for (const k of ['ash', 'ember', 'glass']) if (y[k]) m.mats[k] += y[k]; if (y.coins) m.coins += y.coins; }
export const keep = (m, S) => { const p = S.player; m.level = p.level; m.xp = p.xp; m.coins = p.coins; m.runs++; m.stats.coins += S.run.coins; m.stats.kills += S.kills; checkTitles(m); };
// Death keeps level, gear, coins, relics and secrets. A Soul Anchor keeps the dimension and the boons you entered it with.
export function onDeath(m, S, useAnchor, rand = Math.random, dims = DIMENSIONS) {
  keep(m, S); m.deaths++;
  if (useAnchor && m.anchors > 0) { if (rand() >= echoFlag(m, 'anchorKeep', 0)) m.anchors--; return { zone: m.zone, anchored: true }; }
  m.entryBoons = []; m.zone = startZone(m, dims); return { zone: m.zone, anchored: false };
}
export function startZone(m, dims = DIMENSIONS) { const ok = allowedStarts(m, dims); return ok.includes(m.start) ? m.start : 1; }
export function onComplete(m, S) {
  keep(m, S); const z = m.zone, zd = zoneData(z), first = !m.cleared[z]; m.cleared[z] = Math.min(m.cleared[z] || 1e9, Math.round(S.time)); m.best = Math.max(m.best, z); m.asc.cycleBest = Math.max(m.asc.cycleBest, z); m.stats.wins++; m.stats.bosses++;
  const offer = first ? relicOffer(m, z) : [];
  m.pendingRelic = offer.length ? offer : null;
  if (z < DIMENSIONS) { m.zone = z + 1; m.entryBoons = S.run.boons.map((b) => ({ id: b.id, tier: b.tier })); } else m.entryBoons = [];   // nothing further yet: the next walk is a fresh run
  const fin = z === DIMENSIONS ? finalClear(m, S) : null; checkTitles(m);
  return { zone: z, name: zd.name, first, relics: offer, coins: S.run.coins, loot: S.run.loot || [], time: S.time, final: fin };
}
// Cho'roch and his Mimic are down: the full clear. The title and the Grin come once; endless opens (lane 9 builds it).
export function finalClear(m, S, rand = Math.random) {
  const f = m.final, first = !f.cleared; f.cleared = true; f.clears++; f.best = f.best ? Math.min(f.best, Math.round(S.time)) : Math.round(S.time); f.at = Date.now(); m.endless = true;
  let item = null; if (first) { gainTitle(m, FINAL.title.id); m.title = FINAL.title.id; item = give(m, rollItem(rand, { ilvl: 100, u: FINAL.reward })); }
  return { first, title: FINAL.title.name, item, clears: f.clears };
}
// The dimension's own relic, plus two others you do not have, chosen by the dimension so it is the same offer every time.
export function relicOffer(m, zone) {
  const own = RELIC_IDS.find((id) => RELICS[id].zone === zone), rest = RELIC_IDS.filter((id) => id !== own && !m.relics.includes(id)), out = own && !m.relics.includes(own) ? [own] : [];
  for (let i = 0; out.length < 3 && rest.length; i++) out.push(rest.splice((zone * 7 + i * 3 + m.asc.rank) % rest.length, 1)[0]);
  return out;
}
export function chooseRelic(m, id) { if (!m.pendingRelic?.includes(id)) return false; if (!m.relics.includes(id)) m.relics.push(id); m.pendingRelic = null; return true; }
export const supplyCount = (m, id) => m[SUPPLIES[id].key] || 0;

// ---- titles, companions, secrets ----
export function gainTitle(m, id) { if (!TITLES[id] || m.titles.includes(id)) return false; m.titles.push(id); if (!m.title) m.title = id; return true; }
// Achievement titles earned so far; returns the new ones.
export function checkTitles(m) { const n = SECRETS.length, out = []; for (const id in TITLES) { const t = TITLES[id]; if (t.how && !m.titles.includes(id) && t.how(m, n) && gainTitle(m, id)) out.push(id); } return out; }
export function wearTitle(m, id) { if (id && !m.titles.includes(id)) return false; m.title = id || ''; return true; }
export function wearPet(m, id) { if (id && !m.pets.includes(id)) return false; m.pet = id || ''; return true; }
// Pays a secret once. A boss secret is paid when its boss dies (the sim's secretWon). -> { id, kind, what, item?, titles[] } | null
export function claimSecret(m, id, rand = Math.random) {
  const s = SECRET[id]; if (!s || m.secrets.includes(id)) return null;
  checkTitles(m); m.secrets.push(id); const r = s.reward, out = { id, name: s.name, line: s.line, dim: s.dim, titles: [] };
  if (r.item) { out.kind = 'item'; out.item = give(m, rollItem(rand, { u: r.item, r: 4, ilvl: zoneIlvl(Math.max(1, s.dim || m.best || 1), 6) })); }
  if (r.title) { out.kind = r.boss ? 'boss' : 'title'; gainTitle(m, r.title); out.title = r.title; }
  if (r.skill) { out.kind = 'skill'; out.skill = r.skill; if (!m.secretSkills.includes(r.skill)) m.secretSkills.push(r.skill); }
  if (r.pet) { out.kind = 'pet'; out.pet = r.pet; if (!m.pets.includes(r.pet)) m.pets.push(r.pet); if (!m.pet) m.pet = r.pet; }
  out.titles = checkTitles(m); return out;
}

// RPG layer: items, drops, stat math, sets, uniques in the sim, Smith, Shop, save, Soul Anchor, death, ascension.
// Run alone (node tools/rpg_test.mjs) or from tools/test.mjs. SABOTAGE=<name> breaks one thing on purpose.
import { generateZone } from '../js/world/generate.js';
import { createSim } from '../js/sim/sim.js';
import { rng } from '../js/sim/rng.js';
import { computeStats, mitigate } from '../js/sim/stats.js';
import { SLOTS, RARITY, BASES, BASE_IDS, AFFIXES } from '../js/data/items.js';
import { UNIQUES, UNIQUE_IDS, SETS, SET_IDS } from '../js/data/items_unique.js';
import { RELICS, RELIC_IDS } from '../js/data/relics.js';
import { ECHO, SUPPLIES } from '../js/data/progress.js';
import * as I from '../js/meta/items.js';
import * as M from '../js/meta/meta.js';
import * as E from '../js/meta/economy.js';
import * as A from '../js/meta/ascend.js';
import * as SV from '../js/meta/save.js';

export async function rpgTests(ok) {
  const SAB = process.env.SABOTAGE || '';
  // ---- tables ----
  ok(BASE_IDS.length >= 60, 'at least 60 base items', BASE_IDS.length);
  ok(SLOTS.every((s) => BASE_IDS.some((k) => BASES[k].slot === s)), 'every slot has bases');
  ok(new Set(BASE_IDS.filter((k) => BASES[k].slot === 'weapon').map((k) => BASES[k].cls)).size === 7, 'seven weapon classes have bases');
  ok(new Set(BASE_IDS.filter((k) => BASES[k].slot === 'weapon').map((k) => BASES[k].model)).size >= 12, 'at least 12 distinct weapon models', new Set(BASE_IDS.filter((k) => BASES[k].slot === 'weapon').map((k) => BASES[k].model)).size);
  ok(UNIQUE_IDS.length >= 30 && UNIQUE_IDS.every((u) => BASES[UNIQUES[u].base] && UNIQUES[u].eff && UNIQUES[u].text), 'at least 30 uniques, each on a real base with an effect', UNIQUE_IDS.length);
  ok(SET_IDS.length >= 6 && SET_IDS.every((s) => Object.keys(SETS[s].pieces).length >= 4 && Object.keys(SETS[s].pieces).every((b) => BASES[b]) && new Set(Object.keys(SETS[s].pieces).map((b) => BASES[b].slot)).size === Object.keys(SETS[s].pieces).length), 'at least 6 sets of 4+ pieces in different slots', SET_IDS.length);
  ok(RELIC_IDS.length === 10 && RELIC_IDS.every((id) => RELICS[id].text && (RELICS[id].on || RELICS[id].mul || RELICS[id].orbStart || RELICS[id].mods || RELICS[id].lastStand)), 'ten relics written as data');
  ok(Object.keys(ECHO).length >= 24 && Object.values(ECHO).every((n) => n.req.every((q) => ECHO[q])), 'Echo tree has 24+ nodes with valid links', Object.keys(ECHO).length);

  // ---- rolling ----
  { const R = rng(11); let bad = 0, n = 0; const seenR = [0, 0, 0, 0, 0, 0];
    for (let i = 0; i < 3000; i++) { const it = I.rollItem(R, { ilvl: 1 + (i % 100), r: i % 6 }); n++; seenR[it.r]++; const mods = I.itemMods(it); if (!BASES[it.base] || mods.some((m) => !Number.isFinite(m.add ?? m.inc)) || new Set(it.aff.map((a) => a.id)).size !== it.aff.length || it.aff.some((a) => !AFFIXES[a.id].slots.includes(I.slotOf(it))) || (!it.u && !it.set && it.aff.length !== RARITY[it.r].affixes)) bad++; }
    ok(!bad, 'rolled items are well formed (affixes fit the slot, no repeats, right count)', `${bad} bad of ${n}`); }
  { const lo = I.itemMods({ base: 'armingSword', r: 2, ilvl: 1, plus: 0, aff: [] })[0].add, hi = I.itemMods({ base: 'armingSword', r: 2, ilvl: 50, plus: 0, aff: [] })[0].add, up = I.itemMods({ base: 'armingSword', r: 2, ilvl: 50, plus: 5, aff: [] })[0].add;
    ok(hi > lo * 4 && Math.abs(up / hi - 1.5) < 1e-3, 'item level scales stats, +5 adds exactly 50%', `${lo.toFixed(2)} / ${hi.toFixed(2)} / ${up.toFixed(2)}`);
    ok(I.zoneIlvl(1) < I.zoneIlvl(2) && I.zoneIlvl(10, 6) <= 100, 'item level follows the dimension', `${I.zoneIlvl(1)} ${I.zoneIlvl(2)} ${I.zoneIlvl(10, 6)}`); }

  // ---- drops ----
  { const R = rng(5), N = 200000; let n = 0, e = 0; for (let i = 0; i < N; i++) { n += I.rollDrop(R, { kind: 'normal' }).length; e += i < 20000 ? I.rollDrop(R, { kind: 'elite' }).length : 0; }
    ok(n / N > 0.001 && n / N < 0.0025, 'normal anomalies very rarely drop gear', (n / N * 100).toFixed(2) + '%');
    ok(e / 20000 > 0.04 && e / 20000 < 0.09, 'elites sometimes do', (e / 200).toFixed(1) + '%');
    const B = []; for (let i = 0; i < 2000; i++) B.push(...I.rollDrop(R, { kind: 'boss', boss: 'landlord', zone: 1 }));
    const good = B.filter((it, i) => i % 2 === 0); ok(good.every((it) => it.r >= 2 || it.set) && good.filter((it) => it.u || it.set).length > 300, 'lieutenants always drop good gear, often unique or set', `${good.filter((it) => it.u).length} uniques, ${good.filter((it) => it.set).length} set of ${good.length}`);
    const first = I.rollDrop(rng(9), { kind: 'boss', boss: 'landlord', first: true })[0]; ok(first.u || first.set, 'the first kill of a lieutenant always gives a Legendary or set piece', I.itemName(first));
    const own = good.filter((it) => ['masterKey', 'eviction', 'rentCollector', 'helmOfHours'].includes(it.u) || ['ashwalker', 'tenant'].includes(it.set)).length / good.filter((it) => it.u || it.set).length; ok(own > 0.5, 'lieutenants favour their own loot table', (own * 100).toFixed(0) + '%');
    ok(B.every((it) => it.ilvl >= 8), 'Dimension 1 boss gear is item level 8+', Math.min(...B.map((it) => it.ilvl))); }

  // ---- stat math ----
  { const sw = { uid: 1, base: 'armingSword', r: 0, ilvl: 1, plus: 0, aff: [] }, s0 = computeStats({ attributes: {}, sources: [] }), s1 = computeStats({ attributes: {}, sources: [{ mods: I.itemMods(sw) }] });
    ok(Math.abs(s1.dmg - (12 + 1.6)) < 1e-9, 'a weapon adds its flat damage', s1.dmg.toFixed(2));
    const ch = { uid: 2, base: 'plate', r: 2, ilvl: 10, plus: 2, aff: [{ id: 'hale', q: 1 }] }, s2 = computeStats({ attributes: {}, sources: [{ mods: I.itemMods(ch) }] }), f = 1 + 9 * 0.09, k = 1.18 * 1.2;
    ok(Math.abs(s2.maxHp - (100 + 5 * f * k + 7 * f * 1.18 * 1 * 1.2)) < 1e-3 && Math.abs(s2.armour - 6 * f * k) < 1e-3, 'implicit + affix x rarity x upgrade add up exactly', `${s2.maxHp.toFixed(2)} hp ${s2.armour.toFixed(2)} ar`);
    ok(mitigate(100, s2.armour) < 100 && mitigate(100, 1e6) > 0, 'armour mitigates as a ratio, never to zero');
    const m = M.createMeta(); m.level = 11; ok(M.freePoints(m) === 30 && M.spendPoint(m, 'might') && M.freePoints(m) === 29 && M.attributesAt(m, 11).might === 1 + Math.ceil(29 / 3), 'stat points: 3 a level; unspent ones are auto-assigned', JSON.stringify(M.attributesAt(m, 11)));
    M.respec(m); ok(M.freePoints(m) === 30 && M.spentPoints(m) === 0, 'respec gives every point back'); ok(s0.dmg === 12, 'base damage unchanged'); }

  // ---- set bonuses ----
  { const piece = (b) => ({ uid: 0, base: b, r: 3, ilvl: 5, plus: 0, aff: [], set: 'tenant' }), p = Object.keys(SETS.tenant.pieces);
    ok(I.setSources([piece(p[0])]).length === 0 && I.setSources(p.slice(0, 2).map(piece)).length === 1 && I.setSources(p.slice(0, 4).map(piece)).length === 2, 'set bonuses switch on at 2 and 4 pieces');
    const m = M.createMeta(); for (const b of p.slice(0, 2)) M.give(m, piece(b), true); const sim = mk(M.loadout(m)), m0 = M.createMeta(); for (const b of p.slice(0, 2)) M.give(m0, { ...piece(b), set: undefined }, true);
    ok(sim.state.stats.maxHp - mk(M.loadout(m0)).state.stats.maxHp > 24, 'a worn 2-piece set really changes stats in the sim', (sim.state.stats.maxHp - mk(M.loadout(m0)).state.stats.maxHp).toFixed(1));
    const w = SETS.nightShift, digest = (n) => { const mm = M.createMeta(); Object.keys(w.pieces).slice(0, n).forEach((b) => M.give(mm, { uid: 0, base: b, r: 3, ilvl: 5, plus: 0, aff: [], set: 'nightShift' }, true)); return brawl(M.loadout(mm)).dig; };
    ok(digest(4) !== digest(3), 'a 4-piece bonus changes the fight beyond the 2-piece'); }

  // ---- every unique does something in the sim that its plain base does not ----
  { const dead = []; for (const u of UNIQUE_IDS) { const b = UNIQUES[u].base, mk2 = (uq, murk) => { const m = M.createMeta(); M.give(m, { uid: 0, base: b, r: 4, ilvl: 5, plus: 0, aff: [], u: uq && SAB !== 'unique:' + u ? u : undefined }, true); return brawl(M.loadout(m), 14, murk).dig; }; if (mk2(true) === mk2(false) && mk2(true, true) === mk2(false, true)) dead.push(u); }
    ok(!dead.length, 'every unique changes the fight', dead.join(' ') || UNIQUE_IDS.length + ' checked'); }
  { const dead = []; for (const id of RELIC_IDS) { const m = M.createMeta(); const a = brawl(M.loadout(m)).dig, a2 = brawl(M.loadout(m), 14, true).dig; m.relics = [id]; if (brawl(M.loadout(m)).dig === a && brawl(M.loadout(m), 14, true).dig === a2) dead.push(id); } ok(!dead.length, 'every relic changes the fight', dead.join(' ') || 'all 10'); }

  // ---- loot in a real run ----
  { const zone = generateZone(1, 4), m = M.createMeta(), sim = createSim({ seed: 4, zone, stage: 6, god: true, loadout: M.loadout(m) }), S = sim.state; S.calm = true; S.player.x = 0; S.player.z = 9; sim.W.spawnBoss('landlord', 5, 6.5); const seen = {}, o = {};
    for (let i = 0; i < 60 * 300 && !(S.over && S.overT > 8); i++) { sim.step(sim.botInput(o)); for (const e of sim.drainEvents()) { (seen[e.t] ||= []).push(e); if (e.t === 'loot') M.onLoot(m, e.item); } }
    ok(seen.itemDrop?.filter((e) => e.big).length >= 2 && seen.loot?.length >= 2 && m.inv.length >= 3, 'the Landlord drops gear that flies to you and lands in the bag', `${seen.itemDrop?.length} dropped, ${seen.loot?.length} picked, bag ${m.inv.length}`);
    ok(S.pickups.every((p) => p.kind !== 'item'), 'no gear is left lying on the ground after the win'); }

  // ---- Smith and Shop ----
  { const m = M.createMeta(); m.coins = 1e6; m.mats = { ash: 1e4, ember: 1e4, glass: 1e4 }; const it = M.give(m, I.rollItem(rng(3), { ilvl: 10, r: 3, slot: 'chest' }));
    const costs = []; while (I.MAX_PLUS > (it.plus || 0)) { costs.push(E.upgradeCost(m, it).coins); E.upgrade(m, it.uid); }
    ok(it.plus === 10 && E.upgradeCost(m, it) === null && !E.upgrade(m, it.uid), 'Smith upgrades stop at +10');
    ok(costs.every((c, i) => !i || c > costs[i - 1]) && costs[9] > costs[0] * 20, 'Smith costs rise with every step', costs.join(' '));
    const before = it.aff.map((a) => a.id).join(); E.reroll(m, it.uid, 0, rng(8)); ok(it.aff.map((a) => a.id).join() !== before && new Set(it.aff.map((a) => a.id)).size === it.aff.length, 'reroll swaps one affix for a different one', before + ' -> ' + it.aff.map((a) => a.id).join());
    const poor = M.createMeta(); const pi = M.give(poor, I.rollItem(rng(3), { ilvl: 10, r: 3, slot: 'chest' })); ok(!E.upgrade(poor, pi.uid) && pi.plus === 0, 'no upgrade without the coins');
    M.toggleLock(m, it.uid); ok(!E.salvage(m, it.uid), 'locked gear cannot be salvaged'); M.toggleLock(m, it.uid); const a0 = m.mats.ash; ok(E.salvage(m, it.uid) && m.mats.ash > a0 && !M.byUid(m, it.uid), 'salvage turns gear into materials');
    ok(!E.salvage(m, m.eq.weapon), 'worn gear cannot be salvaged');
    const s = M.createMeta(); s.coins = 1e5; let n = 0; while (E.buySupply(s, 'anchor')) n++; ok(s.anchors === 3 && n === 2, 'Soul Anchors cap at 3 (one free + two bought)', s.anchors);
    E.refreshStock(s, '2026-12-12'); const st = JSON.stringify(s.shop.stock); ok(s.shop.stock.length === 6 && !E.refreshStock(s, '2026-12-12') && !E.refreshStock(s, '2026-12-11'), 'daily stock: six pieces, rolled once a (UTC) day, never rolled back by a clock behind');
    const t = M.createMeta(); E.refreshStock(t, '2026-12-12'); ok(JSON.stringify(t.shop.stock) === st, 'everyone sees the same stock on the same day'); E.refreshStock(t, '2026-12-13'); ok(JSON.stringify(t.shop.stock) !== st, 'the next day it changes');
    const c0 = s.coins; ok(E.buyStock(s, 0) && s.coins < c0 && !E.buyStock(s, 0), 'a stock piece sells once'); }

  // ---- Soul Anchor and death ----
  { const zone = generateZone(1, 2), fake = (m) => ({ player: { level: m.level + 3, xp: 5, coins: m.coins + 40 }, run: { coins: 40, boons: [{ id: 'keen', tier: 1 }] }, kills: 9, time: 300 });
    const m = M.createMeta(); m.zone = 4; m.entryBoons = [{ id: 'quick', tier: 2 }]; ok(m.anchors === 1, 'one free Soul Anchor at the start');
    let r = M.onDeath(m, fake(m), true, () => 0.9); ok(r.anchored && r.zone === 4 && m.anchors === 0 && m.entryBoons[0].id === 'quick', 'with an Anchor: same dimension, the boons you entered with', JSON.stringify(r));
    r = M.onDeath(m, fake(m), true, () => 0.9); ok(!r.anchored && r.zone === 1 && m.entryBoons.length === 0, 'without one: back to Dimension 1 with no boons');
    ok(m.level === 7 && m.coins === 80 && m.inv.length === 1 && m.deaths === 2, 'death keeps level, coins and gear', `lv ${m.level} coins ${m.coins}`);
    const L = M.beginRun(m); ok(createSim({ seed: 1, zone, loadout: L }).state.player.level === 7, 'the next run starts at the kept level');
    const w = M.createMeta(); const c = M.onComplete(w, { player: { level: 9, xp: 0, coins: 200 }, run: { coins: 200, boons: [{ id: 'keen', tier: 0 }], loot: [] }, kills: 300, time: 400 });
    ok(c.first && c.relics.length === 3 && c.relics[0] === 'spareKey' && w.pendingRelic && M.chooseRelic(w, c.relics[1]) && w.relics.length === 1 && !w.pendingRelic, 'first clear offers three relics, its own first; one is kept');
    ok(w.zone === 2, 'clearing Dimension 1 moves you on to Dimension 2', w.zone); w.zone = 1;
    ok(M.onComplete(w, { player: { level: 9, xp: 0, coins: 200 }, run: { coins: 0, boons: [], loot: [] }, kills: 1, time: 300 }).relics.length === 0, 'a repeat clear offers no relic'); }

  // ---- ascension and Deep Roots ----
  { const m = M.createMeta(); m.level = 40; m.coins = 900; ok(!A.canAscend(m) && A.ascend(m) === 0, 'no ascension before Dimension 3');
    m.cleared = { 1: 300, 2: 400, 3: 500 }; m.best = 3; m.asc.cycleBest = 3; m.relics = ['spareKey'];
    const keep = M.give(m, I.rollItem(rng(2), { ilvl: 20, r: 3, slot: 'helm' }), true), lose = M.give(m, I.rollItem(rng(4), { ilvl: 20, r: 3, slot: 'chest' }), true); M.toggleBind(m, keep.uid);
    const got = A.ascend(m); ok(got === 3 * 4 + 10 && m.asc.rank === 1 && m.level === 1 && m.coins === 0 && m.zone === 1, 'ascending resets level, coins, dimension and pays Echoes', `${got} echoes`);
    ok(M.byUid(m, keep.uid) && !M.byUid(m, lose.uid) && m.eq.helm === keep.uid && m.eq.weapon && m.relics.length === 1, 'bound gear and relics survive; the rest does not');
    ok(!A.canAscend(m), 'the next ascension needs Dimension 3 again');
    for (const id of ['r1', 'r2', 'r4', 'r5']) { m.asc.echoes += 10; ok(A.buyNode(m, id), 'buy ' + ECHO[id].name); }
    ok(!A.buyNode(m, 'b7'), 'a node needs its parent first');
    ok(JSON.stringify(A.allowedStarts(m, 10)) === '[1,2,3,4]' && A.chooseStart(m, 4, 10) && m.zone === 4, 'Deep Roots I: start at any dimension up to 4 whose previous one is cleared', A.allowedStarts(m, 10).join());
    ok(!A.chooseStart(m, 5, 10), 'not past what has been cleared');
    const r = M.onDeath(m, { player: { level: 3, xp: 0, coins: 5 }, run: { coins: 5, boons: [] }, kills: 1, time: 9 }, false, Math.random, 10); ok(r.zone === 4 && m.zone === 4, 'and death without an Anchor sends you back there, not to Dimension 1', r.zone);
    const plain = M.createMeta(); plain.cleared = m.cleared; ok(JSON.stringify(A.allowedStarts(plain, 10)) === '[1]', 'without Deep Roots it is always Dimension 1');
    const sim = mk(M.loadout(m)), bare = mk(M.loadout(M.createMeta())); ok(sim.state.stats.aura > bare.state.stats.aura && sim.state.aura === 1, 'Echo nodes reach the sim; aura rank is visible to the renderer', `${bare.state.stats.aura} -> ${sim.state.stats.aura}`); }

  // ---- save ----
  { const store = memStore(), m = M.createMeta(); m.level = 17; m.coins = 321; M.give(m, I.rollItem(rng(1), { ilvl: 5, r: 2 })); SV.writeSave(m, store);
    let L = SV.loadSave(store); ok(L.from === 'save' && L.meta.level === 17 && L.meta.inv.length === 2 && L.meta.coins === 321, 'save round-trips');
    m.level = 18; SV.writeSave(m, store); ok(JSON.parse(store.getItem(SV.BAK_KEY)).meta.level === 17, 'the previous good save becomes the backup');
    store.setItem(SV.SAVE_KEY, '{"schema":2,"meta":{"lev'); L = SV.loadSave(store); ok(L.from === 'backup' && L.meta.level === 17, 'a corrupt save falls back to the last good copy', L.from);
    store.setItem(SV.SAVE_KEY, JSON.stringify({ schema: 2, meta: { level: 'x' } })); L = SV.loadSave(store); ok(L.from === 'backup', 'a save that parses but fails its checks also falls back');
    store.setItem(SV.SAVE_KEY, '%%'); store.setItem(SV.BAK_KEY, 'nope'); L = SV.loadSave(store); ok(L.from === 'new' && L.meta.level === 1 && L.error, 'both broken: a fresh game, never a crash');
    store.setItem(SV.SAVE_KEY, '{"bad'); SV.writeSave(m, store); ok(store.getItem(SV.BAK_KEY) === 'nope', 'a corrupt save is never promoted to backup');
    const old = { level: 12, xp: 30, coins: 77, anchors: 5, relics: ['spareKey'], titles: [], gear: [], sources: [], attributes: null, weapon: 'sword', skills: ['pulse', 'sever'], zone: 1, entryBoons: [], cleared: { 1: 410 }, runs: 6, deaths: 2 };
    store.setItem(SV.SAVE_KEY, JSON.stringify(old)); L = SV.loadSave(store); const g = L.meta;
    ok(L.from === 'save' && g.schema === M.SCHEMA && g.level === 12 && g.coins === 77 && g.anchors === 3 && g.skills[1] === 'sever' && g.cleared[1] === 410 && g.best === 1 && g.eq.weapon && g.inv.length === 1, 'migrates a schema-1 (lane 2) save, capping Anchors at 3', JSON.stringify({ lv: g.level, a: g.anchors, best: g.best }));
    store.setItem(SV.SAVE_KEY, JSON.stringify({ schema: 99, meta: {} })); ok(SV.loadSave(store).from !== 'save', 'a save from a newer build is not trusted');
    const partial = JSON.parse(JSON.stringify(M.createMeta())); delete partial.asc; delete partial.mats; partial.inv.push({ base: 'nope', aff: [] }); store.setItem(SV.SAVE_KEY, JSON.stringify({ schema: 2, meta: partial })); L = SV.loadSave(store);
    ok(L.from === 'save' && L.meta.asc.rank === 0 && L.meta.mats.ash === 0 && L.meta.inv.length === 1, 'missing fields are filled and unknown items dropped');
    ok(SV.describeSave(JSON.stringify({ schema: 2, meta: { ...M.createMeta(), level: 23, zone: 1 } })).join(' | ') === 'Level 23 | Dimension 1', 'describe() shows level and dimension'); }
}

function memStore() { const d = new Map(); return { getItem: (k) => (d.has(k) ? d.get(k) : null), setItem: (k, v) => d.set(k, String(v)), removeItem: (k) => d.delete(k) }; }
const BZ = generateZone(1, 3), still = { mx: 0, mz: 0, aimX: 0, aimZ: 0 };
function mk(loadout) { const s = createSim({ seed: 9, zone: BZ, stage: 2, loadout }); s.state.calm = true; return s; }
// The same scripted brawl as tools/test.mjs: swings, dashes, skills, an expansion, damage taken, spirit picked up.
export function brawl(loadout, secs = 14, murk = false) {
  let pre = ''; const s = mk(loadout), S = s.state, P = S.player, W = s.W; P.x = P.px = murk ? 22 : 2; P.z = P.pz = murk ? 12.6 : 8;
  for (let i = 0; i < secs * 60; i++) {
    if (P.hp < 30) P.hp = 60; if (i % 100 === 0) for (let k = 0; k < 5; k++) W.spawnFoe(['anomaly', 'swift', 'anomaly', 'stoker', 'brute'][k], P.x + Math.cos(k * 1.26) * 4, P.z + Math.sin(k * 1.26) * 3, {});
    if (i % 170 === 80 && !P.inv) W.hurtPlayer(22, { name: 'test', by: S.foes.find((e) => e.hp > 0 && !e.boss) }); if (i === 300) { S.orb.v = S.orb.need; S.orb.full = true; } if (i % 120 === 60) W.put('mote', P.x + 1, P.z, 1);
    if (i === 400) P.hp = S.stats.maxHp; if (murk) P.dread = Math.min(P.dread, 60); if (i === 790) { P.inv = 0; W.hurtPlayer(400, { name: 'test' }); }
    s.step({ ...still, mx: Math.sin(i / 50) * 0.6, mz: Math.cos(i / 37) * 0.4, attack: true, dash: i % 90 === 10, skill1: i % 200 === 20, skill2: i % 260 === 130, expand: i === 301 }); if (S.choice) s.act({ t: 'pick', i: 0 }); s.drainEvents();
    if (i === 785) pre = dig();
  }
  return { s, dig: pre + '|' + dig() };
  function dig() { return [P.hp, P.x, P.z, P.shield, P.dread, S.kills, S.foes.reduce((a, e) => a + e.hp + e.x, 0), S.stats.maxHp, S.orb.v, P.coins, S.pickups.length, P.rerolls, S.run.boons.reduce((a, b) => a + b.tier, 0), S.over ? 1 : 0].map((v) => v.toFixed(4)).join(); }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  let bad = 0; await rpgTests((c, m, d = '') => { if (!c) bad++; console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${d !== '' ? '  [' + d + ']' : ''}`); });
  console.log(bad ? `\n${bad} FAILED` : '\nall passed'); process.exit(bad ? 1 : 0);
}

// Converters from sim objects to the shapes js/ui/README.md expects.
import { RARITIES, RARITY_INDEX, SLOTS, SLOT_NAMES, POWERS, HEIRLOOM_SETS } from '../data/loot.js';
import { MODIFIERS, THREATS, SITE_NAMES } from '../data/missions.js';
import { FRAMES, OWNABLE_FRAMES, MK_TIERS, SYNC_MODS, SYNC_NEXT, SKILLS } from '../data/frames.js';
import { CONSUMABLES, LEGACY_NODES } from '../data/economy.js';
import { VOICES } from '../data/voices.js';
import { DISTRICTS } from '../data/districts.js';
import { itemFR, affixLabel, tuneCost, salvageYield, recalibrateCost } from './loot.js';
import { FACTIONS } from '../data/factions.js';
import { itemStats } from './stats.js';
import { xpNext, rerollCost, mkUpgrade, repairCost, consumableCost, legacyValue, LEGACY_XP } from './economy.js';
import { createRng } from './rng.js';
import { sitesFor } from './missions.js';
import { frameDef, tierName } from './frames.js';

export function uiConfig() {
  return {
    rarities: RARITIES.map(r => ({ id: r.id, name: r.name, color: r.color })),
    slots: SLOTS.slice(),
    statLabels: {
      hp: 'HP', shield: 'Shield', armor: 'Armor', energy: 'Energy', weaponDamage: 'Weapon Damage', critChance: 'Crit Chance', movePct: 'Move Speed',
      dmgPct: 'Damage', atkSpdPct: 'Attack Speed', critDmg: 'Crit Damage', cdr: 'Cooldowns', lootLuck: 'Loot Luck', creditsPct: 'Credits', power: 'FR',
    },
  };
}

export function toUiItem(item, { compareTo } = {}) {
  if (!item) return null;
  const stats = { power: itemFR(item) };
  for (const [k, v] of Object.entries(item.primary || {})) stats[k] = v;
  const tc = tuneCost(item);
  const flavor = item.lore || (item.powers?.length ? POWERS.find(p => p.id === item.powers[0])?.desc : undefined);
  return {
    id: item.uid, name: item.tune ? `${item.name} +${item.tune}` : item.name, rarity: RARITY_INDEX[item.rarity], rarityId: item.rarity,
    slot: item.slot, slotName: SLOT_NAMES[item.slot], level: item.ilvl, reqLevel: item.reqLevel, icon: item.slot, element: item.element || null,
    stats, allStats: itemStats(item), affixes: (item.affixes || []).map(affixLabel),
    power: item.powers?.length ? POWERS.find(p => p.id === item.powers[0]) : null,
    set: item.set ? { id: item.set, name: HEIRLOOM_SETS[item.set].name, bonuses: HEIRLOOM_SETS[item.set].bonuses } : null,
    value: stats.power, upgrade: { level: item.tune || 0, max: 10 + (item.maxTuneBonus || 0), cost: tc ? tc.credits : null, chance: tc?.chance ?? null, mats: tc?.mats },
    flavor, isUpgrade: !!item.upgrade, equippedOn: item.equippedOn || null, new: !!item.new, locked: !!item.locked,
    delta: compareTo ? stats.power - itemFR(compareTo) : undefined,
    // js/ui/README item fields
    fr: stats.power, tune: item.tune || 0, tuneMax: 10 + (item.maxTuneBonus || 0), tuneChance: tc?.chance ?? null,
    tuneCost: tc ? uiMats({ credits: tc.credits, ...tc.mats }) : null, salvage: uiMats(salvageYield(item, createRng(item.uid))),
    isNew: !!item.new, better: !!item.upgrade,
    recal: item.affixes?.length ? { locked: item.recal ?? null, cost: uiMats({ credits: recalibrateCost(item).credits, ...recalibrateCost(item).mats }) } : null,
  };
}

// sim material ids → the UI's short keys (both kept)
export function uiMats(m = {}) {
  const out = { ...m };
  if (m.scrapAlloy != null) out.scrap = m.scrapAlloy;
  if (m.heirShard != null) out.shards = m.heirShard;
  for (const k of Object.keys(out)) if (!out[k] && k !== 'credits') delete out[k];
  return out;
}

const siteName = (m, id) => {
  const s = sitesFor(m.district).find(x => x.id === id);
  return s?.name || (s ? SITE_NAMES[s.tag] || s.tag : id || '');
};

const MOD_KIND = { bad: 'bad', good: 'good', neutral: 'neutral' };

export function toUiContract(m) {
  return {
    id: m.id, title: m.title, type: m.story ? 'story' : m.type, archetype: m.archetype, grade: m.grade,
    client: { name: m.client.name, org: m.client.org, portrait: m.client.portrait },
    location: siteName(m, m.steps.find(s => s.site)?.site), district: m.districtName || m.district, difficulty: m.difficulty, level: m.level,
    payout: m.payout.credits, xp: m.payout.xp, bonus: null, badge: m.badge || null, suits: /^Suits your /.test(m.badge || '') ? m.badge.slice(11) : null, tag: m.badge && !/^Suits your /.test(m.badge) ? m.badge : null, timeLimit: m.timeLimit,
    modifiers: m.modifiers.map(id => ({ label: MODIFIERS[id].label, kind: MOD_KIND[MODIFIERS[id].kind] || 'neutral', desc: MODIFIERS[id].desc })),
    desc: m.blurb, story: !!m.story, target: m.target ? `${m.target.name}${m.target.epithet ? ' ' + m.target.epithet : ''}` : null,
  };
}

export function toUiBoard(game) {
  const b = game.board();
  const cards = b.cards.map(toUiContract);
  if (b.story && !game.state.contract) cards.unshift(toUiContract(b.story));
  const open = new Set(game.threatsUnlocked());
  const threats = Object.values(THREATS).map(t => ({ id: t.id, name: t.name, locked: !open.has(t.id), unlock: t.unlock }));
  const oc = game.state.overclock || {};
  const overclock = game.state.player.level >= 60 ? { unlocked: Math.max(1, oc.unlocked || 0), active: oc.active || null } : null;
  return { contracts: cards, rerollCost: rerollCost(game.state.player.level), threat: game.currentThreat(), threats, threatIds: [...open], overclock };
}

export function toUiWarehouse(game) {
  const S = game.state;
  const frames = S.frames.map(f => {
    const st = game.frameStats(f);
    const d = frameDef(f);
    const slots = {};
    for (const s of SLOTS) slots[s] = d.slots.includes(s) ? toUiItem(f.equipped[s] ? game.itemByUid(f.equipped[s]) : null) : undefined;
    return {
      id: f.uid, frameId: f.frameId, name: f.name, model: f.base ? f.model : d.model, kind: f.archetype, tier: f.tier, tierName: tierName(f), level: S.player.level, sync: f.sync,
      rental: !!f.rental, base: !!f.base, blurb: f.base ? 'Your Linkday frame. Plain, sturdy, no hourly rate, and all yours.' : undefined, fr: game.frameFR(f), hpFrac: f.hpFrac, paint: f.paint, look: game.frameLook?.(f.uid) || null,
      mk: (f.tier || 0) + 1, mkMax: MK_TIERS.length, mkCost: f.rental ? null : mkUpgrade(f, S.player.level)?.cost ?? null, slotsAllowed: d.slots.slice(),
      stats: { hp: st.hp, shield: st.shield, armor: st.armor, energy: st.energy, weaponDamage: st.weaponDamage, critChance: st.critChance, critDmg: st.critDmg, moveSpeed: st.moveSpeed, dodgeCd: st.dodgeCd },
      slots, skills: skillsView(game, f), syncXp: f.syncXp || 0, syncNext: SYNC_NEXT(f.sync), maxSync: d.maxSync,
      repair: f.rental || (f.hpFrac ?? 1) >= 0.999 ? null : Math.round(repairCost(1 - (f.hpFrac ?? 1), S.player.level, st.repairCostPct) * (game.repairMul?.() ?? 1)),
    };
  });
  return {
    credits: S.credits, active: S.activeFrame, bays: 3, framePrice: game.framePrice(), frames, level: S.player.level, recalLevel: 8,
    inventory: S.stash.filter(i => !i.equippedOn).map(i => toUiItem(i)), materials: uiMats(S.materials), stashSize: S.stashSize, invMax: S.stashSize,
    shop: OWNABLE_FRAMES.filter(id => !S.frames.some(f => f.frameId === id)).map(id => ({ kind: FRAMES[id].archetype, frameId: id, name: FRAMES[id].name, model: FRAMES[id].model, price: game.framePrice() })),
    owned: frames.filter(f => !f.rental).map(f => f.kind),
    market: marketView(game),
    legacy: legacyView(game),
  };
}

// P6 Legacy tab: the board, the Heir Core rank, Succession and the five Voices
const LEGACY_FMT = { dmgPct: 'pct', hpPct: 'pct', shieldPct: 'pct', critChance: 'pct', critDmg: 'pct', cdr: 'pct', creditsPct: 'pct', lootLuck: 'pct', xpPct: 'pct', movePct: 'pct', repairCostPct: 'pct', heirPct: 'pct' };
function legacyView(game) {
  const S = game.state, P = S.player, sb = S.mode === 'sandbox';
  const show = P.level >= 50 || P.generation > 1 || !!S.voices?.open || (P.legacyEver || 0) > 0;
  if (!show) return null;
  const pct = (v) => `${v > 0 ? '+' : ''}${Math.round(v * 1000) / 10}%`;
  const nodes = LEGACY_NODES.map((n) => {
    const r = P.legacyBoard[n.id] || 0;
    return { id: n.id, name: n.name, ranks: r, value: r ? pct(legacyValue(n.id, r)) : '—', next: pct(legacyValue(n.id, r + 1) - (r ? legacyValue(n.id, r) : 0)), capped: n.cap != null && legacyValue(n.id, r + 1) === legacyValue(n.id, r) };
  });
  const rank = game.heirRank();
  const V = S.voices || {};
  const voices = VOICES.map((v) => ({ id: v.id, name: v.name, epithet: v.epithet, caught: (V.caught || []).includes(v.id), relicOwned: (V.relics || []).includes(v.relic),
    relic: POWERS.find((p) => p.id === v.relic)?.name, hunting: V.hunt?.id === v.id, district: V.hunt?.id === v.id ? DISTRICTS[V.hunt.district]?.name : null }));
  return {
    level: P.level, points: P.legacyPoints || 0, ever: P.legacyEver || 0, gen: P.legacyGen || 0, xp: P.level >= 60 ? P.legacyXp || 0 : 0, xpNext: LEGACY_XP,
    heirRank: rank, heirNext: (rank + 1) * 10, nodes, succession: sb ? null : { ...game.successionState(), credits: S.credits, name: P.name },
    generation: P.generation, heirs: P.heirs.slice(), voices: sb ? null : { open: !!V.open, cycle: V.cycle || 0, list: voices }, overclock: S.overclock.unlocked || 0,
  };
}

const SKILL_DESC = {
  r_baton: 'Melee shock baton. Shock chains to a second target.', r_zap: '16 m hitscan pistol shot.', r_overclock: '+35% move and attack speed for 4 s. Costs 5% HP.',
  r_sponsored: 'A holo advert: enemies within 6 m stand and stare for 2.5 s.',
  b_fists: '3-hit combo; the third punch knocks back hard.', b_slam: '4 m shockwave, 45 damage, staggers.', b_charge: 'Dash 8 m through enemies, knocking them aside.',
  b_bulwark: 'Frontal energy wall for 5 s: -60% damage from the front, taunts within 10 m.',
  g_carbines: 'Auto-fire, 4 shots a second out to 16 m.', g_scatter: '60° shotgun volley that knocks back.', g_rail: 'Charge, then a piercing ion beam out to 30 m.',
  g_turret: 'A turret that fires 3 shots a second for 10 s and draws aggro.',
  h_blade: 'Fast 2-hit combo. Backstabs (behind, or unaware targets) deal x3.', h_veil: 'Cloak for 6 s; enemies lose you. First strike always crits.',
  h_blink: 'Teleport behind your target (or 7 m ahead), leaving a decoy that draws fire.', h_pulse: 'Disables drones and turrets; hacks one robot to fight for you for 8 s.',
};

function skillsView(game, f) {
  const d = frameDef(f);
  const sk = game.frameSkills(f);
  const list = ['attack', 's1', 's2', 's3'].filter(k => sk[k]).map(k => ({ slot: k, id: sk[k].id, name: sk[k].name, icon: sk[k].icon, desc: SKILL_DESC[sk[k].id] || '', mod: sk[k].modId || null,
    cd: sk[k].cooldown || null, energy: sk[k].energy || null }));
  const mods = (SYNC_MODS[f.frameId] || []).map(r => ({ rank: r.rank, unlocked: f.sync >= r.rank, chosen: f.mods?.[r.rank] || null,
    options: r.options.map(o => ({ id: o.id, name: o.name, desc: o.desc, skill: SKILLS[o.skill]?.name || o.skill })) }));
  return { list, mods, passive: d.passive ? { name: d.passive.name, desc: d.passive.desc } : null };
}

function marketView(game) {
  const S = game.state;
  if (!S.market || S.market.shift !== S.shiftIndex) game.refreshMarket();
  const lvl = S.player.level;
  const f = game.activeFrame();
  return {
    stock: S.market.stock.map((e, i) => ({ index: i, price: game.nexusPrice ? game.nexusPrice(e.price) : e.price, sold: !!e.sold, special: !!e.special, item: toUiItem(e.item, { compareTo: f.equipped[e.item.slot] ? game.itemByUid(f.equipped[e.item.slot]) : null }) })),
    consumables: Object.values(CONSUMABLES).map(c => ({ id: c.id, name: c.name, price: game.nexusPrice ? game.nexusPrice(consumableCost(c.id, lvl)) : consumableCost(c.id, lvl), count: S.consumables[c.id] || 0,
      cap: c.id === 'repairKit' ? (lvl >= 20 ? c.carryAt20 : c.carry) : 5,
      desc: c.id === 'repairKit' ? `Field repair: heal ${Math.round(c.healPct * 100)}% HP (R / the green button).` : c.id === 'signalJammer' ? 'Drops Heat by one star, right now.' : 'A holo double that draws fire for 6 s.' })),
    refreshIn: null,
    // faction standing (DESIGN §9) and what it does to Sal's prices / repairs
    standing: (game.standing?.() || []).map(r => ({ id: r.id, name: FACTIONS[r.id]?.short || FACTIONS[r.id]?.name || r.id, color: FACTIONS[r.id]?.color, value: Math.round(r.value), tier: r.tier.name })),
    priceNote: game.vendorMul ? `${Math.round((1 - game.vendorMul('nexus')) * 100)}` : '0',
    repairNote: game.repairMul && game.repairMul() < 1 ? 'Concord Friendly: repairs −25%' : '',
  };
}

export function toUiComplete(out, game) {
  const S = game.state;
  const bonusPct = out.bonuses.reduce((a, b) => a + b.pct, 0);
  return {
    title: out.mission.title, grade: out.grade, credits: out.credits, bonus: Math.round(bonusPct * 100), xp: out.xp,
    xpMax: xpNext(S.player.level), xpFrom: S.player.xp, level: out.levelTo, levelUp: out.levelTo > out.levelFrom,
    items: out.items.map(i => toUiItem(i)), surcharge: out.surcharge || 0,
    stats: [...out.bonuses.map(b => ({ label: b.id[0].toUpperCase() + b.id.slice(1), value: `+${Math.round(b.pct * 100)}%` })), ...(out.surcharge ? [{ label: 'HireFrame surcharge', value: `-${out.surcharge} cr` }] : []),
      ...(out.rep || []).filter(r => r.delta).map(r => ({ label: `${FACTIONS[r.faction]?.short || FACTIONS[r.faction]?.name || r.faction} rep`, value: `${r.delta > 0 ? '+' : ''}${r.delta}${r.tierChanged ? ` · now ${r.tier}` : ''}` }))],
  };
}

// ui.panel.open('codex', toUiCodex(game))
export function toUiCodex(game) {
  const v = game.codex();
  const kindOf = p => (typeof p === 'string' ? { kind: p } : p);
  return {
    ...v,
    people: v.people.map(p => ({ ...p, portrait: p.revealed || p.state === 'rumoured' ? kindOf(p.portrait) : undefined })),
    clues: v.clues.filter(c => c.found || !c.echo).map(c => (c.found ? c : { id: c.id, found: false })),
    places: v.places.map(p => ({ ...p, text: p.blurb, found: true, new: false })),
  };
}

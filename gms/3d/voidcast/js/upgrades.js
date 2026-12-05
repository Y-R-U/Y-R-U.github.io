// upgrades.js — two economies.
//   PERM  : bought on the home screen with SUBS, kept forever.
//   BOONS : drafted mid-run when the audience crosses a viewer milestone,
//           gone the moment the broadcast ends.

import { S } from './save.js';

// ── permanent ───────────────────────────────────────────────────────────────

// `vals[l]` is the effect at level l. Levels 1–5 keep their v1 values so old
// saves feel unchanged; later levels add less per step. `act` gates an upgrade
// behind story progress (0-based act index reached). Costs: see permCost.
export const PERM = [
  { id: 'rig', name: 'Rig Capacity', icon: '⬛', base: 28,
    vals: [0, 6, 16, 34, 70, 130, 150, 170, 190],
    desc: 'The Guild issues you a wider aperture. Start each broadcast bigger.',
    fmt: (v) => `+${v} starting mass` },
  { id: 'retention', name: 'Retention Algorithm', icon: '📈', base: 38,
    vals: [0, 9, 18, 27, 36, 45, 49, 53, 57],
    desc: 'Viewers stick around longer between highlights.',
    fmt: (v) => `−${v}% hype decay` },
  { id: 'tidal', name: 'Tidal Lensing', icon: '🌀', base: 33,
    vals: [0, 8, 16, 24, 32, 40, 45, 50, 55],
    desc: 'Widens the gravity well so loose matter drifts in on its own.',
    fmt: (v) => `+${v}% pull range` },
  { id: 'sponsor', name: 'Sponsor Cut', icon: '💠', base: 43,
    vals: [0, 13, 26, 39, 52, 65, 75, 85, 95],
    desc: 'Negotiate a better share of the ad revenue.',
    fmt: (v) => `+${v}% SUBS earned` },
  { id: 'thruster', name: 'Thruster Tuning', icon: '🚀', base: 30,
    vals: [0, 5, 10, 15, 20, 25, 28, 31, 34],
    desc: 'The satellite slews faster across the surface.',
    fmt: (v) => `+${v}% move speed` },
  { id: 'warm', name: 'Warm Open', icon: '🔥', base: 48,
    vals: [0, 0.3, 0.6, 0.9, 1.2, 1.4, 1.6],
    desc: 'Open the show with an audience already hyped.',
    fmt: (v) => `+${v.toFixed(1)} starting hype` },
  { id: 'casing', name: 'Hardened Casing', icon: '🛡', base: 50,
    vals: [0, 18, 36, 54, 72, 80],
    desc: 'Planetary defences knock less of your audience loose.',
    fmt: (v) => `−${v}% hazard damage` },
  { id: 'trending', name: 'Trending Tab', icon: '🔮', base: 75,
    vals: [1, 1.4, 1.8, 2.2, 2.6],
    desc: 'Big sponsor deals turn up more often, and at level 3 they offer a fourth choice.',
    fmt: (v, l) => `Big deals ×${v.toFixed(1)}${l >= 3 ? ', +1 choice' : ''}` },
  { id: 'airtime', name: 'Extra Airtime', icon: '⏱', base: 40,
    vals: [0, 8, 16, 24, 32, 40, 45, 50, 55],
    desc: 'The Guild books you a longer slot on every contract.',
    fmt: (v) => `+${v}s on timed jobs` },
  { id: 'backup', name: 'Backup Feed', icon: '📡', base: 105,
    vals: [0, 1, 2, 3],
    desc: 'If a rival takes a bite, a mirror feed shrugs it off.',
    fmt: (v) => `${v} bite${v === 1 ? '' : 's'} shrugged off per run` },

  { id: 'lounge', name: 'Sponsor Lounge', icon: '🛋', base: 95, act: 1,
    vals: [0, 1, 2],
    desc: 'More room to hold big sponsor deals for when you want them.',
    fmt: (v) => `Hold ${3 + v} big deals` },
  { id: 'producer', name: 'Showrunner', icon: '🎬', base: 75, act: 1,
    vals: [0, 6, 12, 18, 24, 30],
    desc: 'A producer keeps the chain on air a little longer.',
    fmt: (v) => `+${v}% combo window` },
  { id: 'compress', name: 'Mass Compression', icon: '🧊', base: 105, act: 2,
    vals: [0, 3, 6, 9, 12, 15],
    desc: 'Packs swallowed matter tighter. Everything is worth a little more.',
    fmt: (v) => `+${v}% mass` },
  { id: 'signal', name: 'Signal Boost', icon: '📶', base: 120, act: 3,
    vals: [0, 5, 10, 15, 20, 25],
    desc: 'A cleaner feed. Every highlight lands harder with the crowd.',
    fmt: (v) => `+${v}% hype gain` },
  { id: 'horizon', name: 'Event Horizon', icon: '🕳', base: 155, act: 4,
    vals: [0, 1.5, 3, 4.5, 6],
    desc: 'Guild-grade aperture lensing. The rim itself runs wider.',
    fmt: (v) => `+${v}% radius` },
];

for (const d of PERM) {
  d.max = d.vals.length - 1;
  d.detail = (l) => d.fmt(d.vals[Math.min(l, d.max)], l);
}

export const PERM_BY_ID = Object.fromEntries(PERM.map((p) => [p.id, p]));
export const ACT_NAMES = ['Act I', 'Act II', 'Act III', 'Act IV', 'Act V'];

export function permLevel(id) { return (S().perm[id] | 0) || 0; }
export function permMax(def) { return def.max; }
export function permAvailable(def) {
  if (!def.act) return true;
  const s = S();
  return s.story.done || (s.story.unlocked || 1) >= def.act * 10 + 1 || permLevel(def.id) > 0;
}
// base · (l+1)²: the 8th level of a line costs 64× its first, so the cheap
// early pips go fast in act I and the top of every line is still worth saving
// for in act V. Tuned against a full autopilot campaign (docs/BALANCE_V2_REPORT.md).
export function permCost(def, level) {
  return Math.max(10, Math.round(def.base * Math.pow(level + 1, 2) / 10) * 10);
}
export function canBuy(def) {
  const l = permLevel(def.id);
  return permAvailable(def) && l < def.max && S().subs >= permCost(def, l);
}
export function buy(def) {
  const l = permLevel(def.id);
  if (l >= def.max || !permAvailable(def)) return false;
  const c = permCost(def, l);
  const s = S();
  if (s.subs < c) return false;
  s.subs -= c;
  s.perm[def.id] = l + 1;
  return true;
}

/** Collapse the permanent tree into the numbers the run actually reads. */
export function permMods() {
  const V = (id) => { const d = PERM_BY_ID[id]; return d.vals[Math.min(permLevel(id), d.max)]; };
  return {
    startMass: V('rig'),
    hypeDecayMul: 1 - V('retention') / 100,
    pullMul: 1 + V('tidal') / 100,
    subsMul: 1 + V('sponsor') / 100,
    speedMul: 1 + V('thruster') / 100,
    startHype: V('warm'),
    hazardMul: 1 - V('casing') / 100,
    rareMul: V('trending'),
    boonChoices: permLevel('trending') >= 3 ? 4 : 3,
    extraTime: V('airtime'),
    revives: V('backup'),
    stackCap: 3 + V('lounge'),
    comboMul: 1 + V('producer') / 100,
    massMul: 1 + V('compress') / 100,
    hypeGainMul: 1 + V('signal') / 100,
    radiusMul: 1 + V('horizon') / 100,
  };
}

// ── in-run boons ────────────────────────────────────────────────────────────
// rarity: 0 common, 1 uncommon, 2 rare
// mods are multiplied/added into run.mods; hooks fire from the run loop.

export const BOONS = [
  { id: 'devour', short: '+22% mass', name: 'Devourer', icon: '🍽', rarity: 0, stack: 4,
    desc: 'Everything you swallow is worth +22% mass.',
    mods: (m) => { m.massMul *= 1.22; } },
  { id: 'widen', short: '+7% radius', name: 'Void Widening', icon: '⭕', rarity: 0, stack: 4,
    desc: 'The event horizon runs 7% wider.',
    mods: (m) => { m.radiusMul *= 1.07; } },
  { id: 'thrust', short: '+16% speed', name: 'Overclock', icon: '⚡', rarity: 0, stack: 4,
    desc: '+16% slew speed.',
    mods: (m) => { m.speedMul *= 1.16; } },
  { id: 'reach', short: '+18% pull', name: 'Long Reach', icon: '🧲', rarity: 0, stack: 3,
    desc: 'Pull range +18%.',
    mods: (m) => { m.pullMul *= 1.18; } },
  { id: 'cascade', short: '+55% combo window', name: 'Cascade Editing', icon: '✂️', rarity: 0, stack: 3,
    desc: 'Combo window +55%.',
    mods: (m) => { m.comboWindow *= 1.55; } },
  { id: 'sticky', short: '−30% hype drain', name: 'Sticky Audience', icon: '🍯', rarity: 0, stack: 3,
    desc: 'Hype drains 30% slower.',
    mods: (m) => { m.hypeDecayMul *= 0.7; } },
  { id: 'loud', short: '+40% hype per swallow', name: 'Loud Reactions', icon: '📢', rarity: 0, stack: 3,
    desc: 'Every swallow gives +40% hype.',
    mods: (m) => { m.hypeGainMul *= 1.4; } },

  { id: 'chain', short: 'chain pulls', name: 'Chain Reaction', icon: '💥', rarity: 1, stack: 2,
    desc: 'Swallowing something tier 3+ yanks everything nearby toward you.',
    hook: 'chain' },
  { id: 'collector', short: 'auto-collector', name: 'Auto-Collector', icon: '🧹', rarity: 1, stack: 2,
    desc: 'Debris two tiers below you gets hoovered from 2× the distance.',
    mods: (m) => { m.collector += 1; } },
  { id: 'adbreak', short: 'ad break every 16s', name: 'Ad Break', icon: '📺', rarity: 1, stack: 3,
    desc: 'Every 16s, a sponsor spot dumps a burst of hype into the feed.',
    hook: 'adbreak' },
  { id: 'frenzy', short: 'feeding frenzy', name: 'Feeding Frenzy', icon: '🩸', rarity: 1, stack: 2,
    desc: 'Each swallow adds +3% speed for 4s, stacking up to +45%.',
    hook: 'frenzy' },
  { id: 'starpower', short: '×2 landmarks', name: 'Star Power', icon: '⭐', rarity: 1, stack: 2,
    desc: 'Landmarks and megaliths pay double mass and double hype.',
    mods: (m) => { m.bigMul *= 2; } },
  { id: 'shielding', short: '½ defence damage', name: 'Signal Shielding', icon: '🛰', rarity: 1, stack: 2,
    desc: 'Defence hits cost you half as much, and stun you half as long.',
    mods: (m) => { m.hazardMul *= 0.5; } },
  { id: 'scavenger', short: '30% of rival eats', name: 'Scavenger Feed', icon: '♻️', rarity: 1, stack: 3,
    desc: 'Anything a rival eats also pays you 30% of its mass.',
    mods: (m) => { m.scavenge += 0.3; } },
  { id: 'panic', short: '×3 chase hype', name: 'Panic Broadcast', icon: '😱', rarity: 1, stack: 2,
    desc: 'Fleeing traffic and critters are worth triple hype — chase them.',
    mods: (m) => { m.moverHypeMul *= 3; } },

  { id: 'tierskip', short: 'eat one tier up', name: 'Overdraft', icon: '⏫', rarity: 2, stack: 1,
    desc: 'You can swallow one tier above your size. The Guild will bill you later.',
    mods: (m) => { m.tierSkip += 1; } },
  { id: 'nova', short: 'collapse pulse', name: 'Collapse Pulse', icon: '🌟', rarity: 2, stack: 2,
    desc: 'Every 12s a shockwave flattens and drags in everything within 3× your radius.',
    hook: 'nova' },
  { id: 'viral', short: 'hype ceiling 4.0', name: 'Gone Viral', icon: '🔥', rarity: 2, stack: 1,
    desc: 'Hype ceiling raised to 4.0 — a truly enormous audience is now possible.',
    mods: (m) => { m.hypeMax = 4.0; } },
  { id: 'parasite', short: 'drain smaller rivals', name: 'Parasite Feed', icon: '🦠', rarity: 2, stack: 1,
    desc: 'Touching a rival smaller than you drains a third of their mass into yours.',
    mods: (m) => { m.parasite = 1; } },
  { id: 'eternal', short: 'hype floor 1.0', name: 'Evergreen Content', icon: '🌲', rarity: 2, stack: 1,
    desc: 'Hype never falls below 1.0 once you have earned it.',
    mods: (m) => { m.hypeFloor = 1.0; } },
];

export const BOON_BY_ID = Object.fromEntries(BOONS.map((b) => [b.id, b]));

export function defaultMods(pm) {
  return {
    massMul: pm.massMul || 1, radiusMul: pm.radiusMul || 1, speedMul: pm.speedMul, pullMul: pm.pullMul,
    comboWindow: pm.comboMul || 1, hypeDecayMul: pm.hypeDecayMul, hypeGainMul: pm.hypeGainMul || 1,
    bigMul: 1, hazardMul: pm.hazardMul, moverHypeMul: 1,
    collector: 0, tierSkip: 0, scavenge: 0, parasite: 0,
    hypeMax: null, hypeFloor: 0,
  };
}

export const SPONSORS = ['NovaCola', 'Glorp Energy', 'VoidVPN', 'Krill Snax', 'Orbitax', 'Mantle Mints',
  'Hyperlane Insurance', 'Spore & Co', 'ZeroG Gum', 'Quasar Pay', 'Drift Noodles', 'Guild Credit Union'];

/** A boon "small" enough to hand out automatically with a toast. */
export const isBigOffer = (b) => b.rarity >= 1;

/** Draw `n` offers, respecting stack caps and the Trending Tab rare boost.
 *  minRarity 1 draws from the big deals only (falls back to anything). */
export function drawBoons(rng, taken, n, rareMul, minRarity) {
  const pool = [];
  for (const b of BOONS) {
    const have = taken[b.id] || 0;
    if (have >= b.stack) continue;
    if (minRarity && b.rarity < minRarity) continue;
    let w = b.rarity === 0 ? 10 : b.rarity === 1 ? 4.5 : 1.4 * (rareMul || 1);
    if (have > 0) w *= 0.55;
    pool.push([b, w]);
  }
  const out = [];
  for (let i = 0; i < n && pool.length; i++) {
    const pick = rng.weighted(pool);
    out.push(pick);
    const idx = pool.findIndex((p) => p[0] === pick);
    pool.splice(idx, 1);
  }
  if (!out.length && minRarity) return drawBoons(rng, taken, n, rareMul, 0);
  return out;
}

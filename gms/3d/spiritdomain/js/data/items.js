// Gear tables. Pure data: bases, rarities, affixes. Uniques and sets live in items_unique.js.
// f = item level factor (1 at ilvl 1, ~10 at ilvl 100). Values grow with f; a +N upgrade multiplies them again.
//   implicit(f) -> stat mods every copy of that base has      model = the voxel look (js/render/gearmodels.js)
export const SLOTS = ['weapon', 'helm', 'chest', 'gloves', 'boots', 'cloak', 'ring', 'amulet'];
export const SLOT_NAME = { weapon: 'Weapon', helm: 'Helm', chest: 'Chest', gloves: 'Gloves', boots: 'Boots', cloak: 'Cloak', ring: 'Ring', amulet: 'Amulet' };
export const RARITY = [
  { id: 'common', name: 'Common', color: 'c8c0d8', affixes: 0, mult: 1, price: 1 },
  { id: 'uncommon', name: 'Uncommon', color: '7ce07c', affixes: 1, mult: 1.08, price: 1.8 },
  { id: 'rare', name: 'Rare', color: '5cb8ff', affixes: 2, mult: 1.18, price: 3.4 },
  { id: 'epic', name: 'Epic', color: 'c884ff', affixes: 3, mult: 1.3, price: 6.5 },
  { id: 'legendary', name: 'Legendary', color: 'ffb83c', affixes: 2, mult: 1.42, price: 12 },
  { id: 'mythic', name: 'Mythic', color: 'ff5c7c', affixes: 3, mult: 1.6, price: 22 },
];
export const SET_COLOR = '7cf0a8';
export const ilvlFactor = (ilvl) => 1 + (Math.max(1, ilvl) - 1) * 0.09;
// Dimension N's ordinary drops are item level 10N-9 .. 10N-3; its lieutenant drops 10N.
export const zoneIlvl = (zone, stage = 0) => Math.max(1, zone * 10 - 9 + Math.min(6, stage));

const B = {}, base = (id, slot, name, model, implicit, o = {}) => { B[id] = { id, slot, name, model, implicit, ...o }; };
const W = (id, cls, name, model, k, o) => base(id, 'weapon', name, model, (f) => [{ s: 'dmg', add: k * f }], { cls, ...o });
// ---- weapons: seven classes, each swings the way js/data/weapons.js says ----
W('wornSword', 'sword', 'Worn Sword', 'sword', 0, { starter: true });
W('armingSword', 'sword', 'Arming Sword', 'sword', 1.6);
W('sabre', 'sword', 'Shop-Shutter Sabre', 'sabre', 1.8);
W('boneSword', 'sword', 'Bone Sword', 'bone', 2);
W('broadsword', 'sword', 'Broadsword', 'broad', 2.2);
W('zweihander', 'greatsword', 'Zweihander', 'great', 2.4);
W('cleaver', 'greatsword', 'Butcher’s Cleaver', 'cleaver', 2.7);
W('dirks', 'daggers', 'Twin Dirks', 'dagger', 1.1);
W('kris', 'daggers', 'Kris', 'kris', 1.3);
W('pike', 'spear', 'Pike', 'spear', 1.7);
W('halberd', 'spear', 'Halberd', 'halberd', 2);
W('trident', 'spear', 'Gutter Trident', 'trident', 1.9);
W('mallet', 'hammer', 'Mallet', 'mallet', 2.6);
W('maul', 'hammer', 'Maul', 'maul', 3);
W('reaper', 'scythe', 'Reaper', 'scythe', 1.9);
W('sickle', 'scythe', 'Long Sickle', 'sickle', 1.7);
W('oakStaff', 'staff', 'Oak Staff', 'staff', 1.4);
W('lanternStaff', 'staff', 'Lantern Staff', 'lantern', 1.6);
W('crook', 'staff', 'Shepherd’s Crook', 'crook', 1.5);
// ---- armour ----
const H = (id, name, model, hp, ar) => base(id, 'helm', name, model, (f) => [{ s: 'maxHp', add: hp * f }, { s: 'armour', add: ar * f }]);
H('cap', 'Leather Cap', 'cap', 5, 1); H('ironHelm', 'Iron Helm', 'iron', 4, 2.2); H('hornHelm', 'Horned Helm', 'horn', 6, 1.6); H('circlet', 'Circlet', 'crown', 3, 0.8);
H('mask', 'Porcelain Mask', 'mask', 4, 1.2); H('greatHelm', 'Great Helm', 'visor', 5, 2.8); H('antlers', 'Antler Crown', 'antler', 7, 0.8);
const C = (id, name, model, hp, ar) => base(id, 'chest', name, model, (f) => [{ s: 'maxHp', add: hp * f }, { s: 'armour', add: ar * f }]);
C('jerkin', 'Leather Jerkin', 'jerkin', 8, 2.5); C('mail', 'Chain Mail', 'mail', 6, 4.5); C('plate', 'Breastplate', 'plate', 5, 6); C('robe', 'Lamplighter Robe', 'robe', 10, 1.2);
C('brigandine', 'Brigandine', 'brig', 8, 4); C('wardCoat', 'Ward Coat', 'ward', 9, 3); C('apron', 'Smith’s Apron', 'apron', 12, 2);
const G = (id, name, pal, mods) => base(id, 'gloves', name, 'glove', mods, { pal });
G('wraps', 'Hand Wraps', ['d8c8a8', '8c7458'], (f) => [{ s: 'atkSpeed', inc: 0.03 }, { s: 'armour', add: 0.8 * f }]);
G('gauntlets', 'Gauntlets', ['b8c4d8', '5c6888'], (f) => [{ s: 'armour', add: 2 * f }, { s: 'dmg', add: 0.3 * f }]);
G('ovenGloves', 'Oven Gloves', ['f08a5c', '8c3c40'], (f) => [{ s: 'maxHp', add: 5 * f }, { s: 'dmg', add: 0.2 * f }]);
G('silkGloves', 'Silk Gloves', ['e8d8ff', '7c64a8'], (f) => [{ s: 'crit', add: 0.02 }, { s: 'skill', inc: 0.04 }]);
G('grips', 'Climbing Grips', ['a8885c', '5c4030'], (f) => [{ s: 'dmg', add: 0.5 * f }]);
G('clawGloves', 'Claw Gloves', ['585870', '28283c'], (f) => [{ s: 'critMul', add: 0.08 }, { s: 'dmg', add: 0.25 * f }]);
const T = (id, name, pal, mods) => base(id, 'boots', name, 'boot', mods, { pal });
T('shoes', 'Worn Shoes', ['8c6448', '4c3028'], (f) => [{ s: 'speed', inc: 0.03 }, { s: 'armour', add: 0.6 * f }]);
T('boots', 'Hob Boots', ['6c4c3c', '30201c'], (f) => [{ s: 'armour', add: 1.6 * f }, { s: 'speed', inc: 0.02 }]);
T('greaves', 'Greaves', ['b8c4d8', '5c6888'], (f) => [{ s: 'armour', add: 2.6 * f }]);
T('runners', 'Night Runners', ['3c3c5c', '18182c'], (f) => [{ s: 'speed', inc: 0.06 }, { s: 'dashCd', inc: -0.04 }]);
T('wellies', 'Wellingtons', ['5ca86c', '285040'], (f) => [{ s: 'maxHp', add: 4 * f }, { s: 'dreadIn', inc: -0.05 }]);
T('slippers', 'Velvet Slippers', ['c86c9c', '602c58'], (f) => [{ s: 'speed', inc: 0.04 }, { s: 'domRegen', add: 0.15 * f }]);
const K = (id, name, model, pal, mods) => base(id, 'cloak', name, model, mods, { pal });
K('blackCloak', 'Black Hooded Cloak', 'hooded', ['23243a', '3e4058', '17172a'], (f) => [{ s: 'maxHp', add: 3 * f }, { s: 'aura', add: 0.15 }]);
K('tattered', 'Tattered Cloak', 'tattered', ['4c3c34', '6c5848', '2c2020'], (f) => [{ s: 'maxHp', add: 4 * f }, { s: 'speed', inc: 0.02 }]);
K('mantle', 'Fur Mantle', 'mantle', ['5c2c3c', '8c4458', '3a1828'], (f) => [{ s: 'maxHp', add: 6 * f }, { s: 'armour', add: 1 * f }]);
K('longCoat', 'Long Coat', 'long', ['2c3c5c', '46608c', '1a2438'], (f) => [{ s: 'armour', add: 1.5 * f }, { s: 'aura', add: 0.2 }]);
K('feather', 'Feather Cloak', 'feather', ['3c4c40', '6c8870', '1c2820'], (f) => [{ s: 'speed', inc: 0.03 }, { s: 'dashCd', inc: -0.04 }]);
K('starCloak', 'Starcloth Cloak', 'starry', ['1c1c40', '343c70', '10102a'], (f) => [{ s: 'aura', add: 0.35 }, { s: 'spirit', inc: 0.04 }]);
K('oilskin', 'Oilskin', 'hooded', ['5c5428', '8c844c', '2c2814'], (f) => [{ s: 'maxHp', add: 5 * f }, { s: 'dreadIn', inc: -0.06 }]);
const R = (id, name, pal, mods) => base(id, 'ring', name, 'ring', mods, { pal });
R('brassRing', 'Brass Ring', ['ffc850', 'a86c30'], (f) => [{ s: 'dmg', add: 0.4 * f }]);
R('silverRing', 'Silver Ring', ['e8ecf8', '8890b0'], (f) => [{ s: 'crit', add: 0.025 }]);
R('jetRing', 'Jet Ring', ['585478', '201c34'], (f) => [{ s: 'critMul', add: 0.1 }]);
R('ringPull', 'Ring Pull', ['c8ccd8', '6c7088'], (f) => [{ s: 'luck', add: 0.03 }]);
R('signet', 'Signet', ['ffb860', '9c4c28'], (f) => [{ s: 'maxHp', add: 4 * f }]);
R('moonstone', 'Moonstone Ring', ['bcd8ff', '5c78c0'], (f) => [{ s: 'skill', inc: 0.05 }]);
const A = (id, name, pal, mods) => base(id, 'amulet', name, 'amulet', mods, { pal });
A('locket', 'Locket', ['ffd890', 'a8743c'], (f) => [{ s: 'maxHp', add: 5 * f }]);
A('charm', 'Lucky Charm', ['8ce87c', '3c8c44'], (f) => [{ s: 'luck', add: 0.04 }]);
A('ward', 'Ward Stone', ['9ce8ff', '3c84b0'], (f) => [{ s: 'domRegen', add: 0.25 * f }]);
A('tooth', 'Tooth on a String', ['f4ecd8', '9c8c70'], (f) => [{ s: 'dmg', add: 0.4 * f }]);
A('keyChain', 'Key on a Chain', ['e0c070', '8c6c30'], (f) => [{ s: 'coin', inc: 0.06 }]);
A('candle', 'Votive Pendant', ['ffe9a0', 'c8843c'], (f) => [{ s: 'spirit', inc: 0.05 }]);
export const BASES = B;
export const BASE_IDS = Object.keys(B).filter((k) => !B[k].starter);

// ---- affixes: one stat each. v(f) is the value of a perfect roll on a Common-multiplier item. ----
const X = {}, ax = (id, name, s, kind, v, slots, w = 1) => { X[id] = { id, name, s, kind, v, slots: slots === '*' ? SLOTS : slots.split(' '), w }; };
ax('sharp', 'Sharp', 'dmg', 'add', (f) => 1.1 * f, 'weapon ring gloves amulet', 1.4);
ax('brutal', 'Brutal', 'dmg', 'inc', (f) => 0.06 + 0.0012 * f * 10, 'weapon ring amulet gloves helm');
ax('swift', 'Swift', 'atkSpeed', 'inc', () => 0.06, 'weapon gloves ring amulet');
ax('keen', 'Keen', 'crit', 'add', () => 0.035, 'weapon gloves ring helm amulet');
ax('deadly', 'Deadly', 'critMul', 'add', () => 0.14, 'weapon ring amulet gloves');
ax('hale', 'Hale', 'maxHp', 'add', (f) => 7 * f, '*', 1.4);
ax('stout', 'Stout', 'armour', 'add', (f) => 2.6 * f, 'helm chest gloves boots cloak', 1.3);
ax('fleet', 'Fleet', 'speed', 'inc', () => 0.045, 'boots cloak amulet');
ax('mending', 'Mending', 'regen', 'add', (f) => 0.22 * f, 'chest helm amulet ring');
ax('homely', 'Homely', 'domRegen', 'add', (f) => 0.3 * f, 'chest cloak amulet boots');
ax('spirited', 'Spirited', 'spirit', 'inc', () => 0.07, 'amulet cloak ring helm');
ax('arcane', 'Arcane', 'skill', 'inc', () => 0.09, 'amulet ring helm gloves weapon');
ax('hasty', 'Hasty', 'cdr', 'add', () => 0.04, 'amulet ring helm');
ax('lucky', 'Lucky', 'luck', 'add', () => 0.03, 'ring amulet gloves boots');
ax('greedy', 'Greedy', 'coin', 'inc', () => 0.08, 'ring amulet gloves cloak');
ax('wise', 'Wise', 'xp', 'inc', () => 0.06, 'helm amulet ring');
ax('long', 'Long', 'reach', 'inc', () => 0.06, 'weapon gloves');
ax('dashing', 'Dashing', 'dashCd', 'inc', () => -0.07, 'boots cloak');
ax('bright', 'Bright', 'aura', 'add', () => 0.45, 'cloak helm amulet');
ax('vampiric', 'Vampiric', 'killHeal', 'add', (f) => 0.45 * f, 'weapon ring amulet chest');
ax('calm', 'Calm', 'dreadIn', 'inc', () => -0.08, 'cloak boots helm chest');
ax('heavy', 'Heavy', 'knock', 'inc', () => 0.12, 'weapon gloves');
export const AFFIXES = X;
export const STAT_NAME = {
  dmg: 'Damage', atkSpeed: 'Attack speed', crit: 'Critical chance', critMul: 'Critical damage', maxHp: 'Life', armour: 'Armour', speed: 'Move speed',
  regen: 'Regeneration', domRegen: 'Regen in your light', spirit: 'Spirit gain', skill: 'Skill power', cdr: 'Cooldowns', luck: 'Luck', coin: 'Coins found',
  xp: 'Experience', reach: 'Reach', dashCd: 'Dash recovery', aura: 'Aura radius', killHeal: 'Life per kill', dreadIn: 'Dread build-up', knock: 'Knockback', taken: 'Damage taken', domDmg: 'Damage in your light',
};
// Which stats read as percentages.
export const PCT = new Set(['crit', 'critMul', 'cdr', 'luck']);

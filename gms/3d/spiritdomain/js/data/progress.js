// Shop stock, permanent upgrades, the Echo tree (ascension) and the intro. Pure data; prices tuned in docs/notes/rpg_report.md.

// Consumables. `key` is where meta keeps the count; cap is the most you can carry.
export const SUPPLIES = {
  anchor: { name: 'Soul Anchor', icon: 'lamp', color: 'ffe27a', price: 300, cap: 3, key: 'anchors', text: 'Die, and wake at the start of this dimension with the boons you brought into it.' },
  potion: { name: 'Mending Draught', icon: 'heart', color: 'ff8c98', price: 60, cap: 3, key: 'potions', text: 'Drunk by itself when your life falls under a third: heals half of it back.' },
  might: { name: 'Ember Tonic', icon: 'flame', color: 'ffa040', price: 90, cap: 1, key: 'tonicMight', text: 'Next run only: +15% damage.' },
  vigor: { name: 'Iron Tonic', icon: 'shield', color: 'b8c8e8', price: 90, cap: 1, key: 'tonicVigor', text: 'Next run only: +20% life.' },
  dice: { name: 'Loaded Dice', icon: 'dice', color: 'ffe9c0', price: 60, cap: 3, key: 'dice', text: 'Next run only: two more boon rerolls.' },
  chalk: { name: 'Smith’s Chalk', icon: 'crack', color: 'e8e0f0', price: 80, cap: 5, key: 'chalk', text: 'One free affix reroll at the Smith.' },
};
// Permanent. cost(rank) for the next rank.
export const UPGRADES = {
  whetstone: { name: 'Whetstone', icon: 'sword', max: 5, base: 200, text: (r) => `+${4 * r}% damage`, mods: (r) => [{ s: 'dmg', inc: 0.04 * r }] },
  thickSkin: { name: 'Thick Skin', icon: 'shield', max: 5, base: 200, text: (r) => `+${8 * r} life`, mods: (r) => [{ s: 'maxHp', add: 8 * r }] },
  pockets: { name: 'Deeper Pockets', icon: 'coin', max: 5, base: 200, text: (r) => `+${8 * r}% coins found`, mods: (r) => [{ s: 'coin', inc: 0.08 * r }] },
  wick: { name: 'Trimmed Wick', icon: 'sun', max: 3, base: 240, text: (r) => `+${(0.4 * r).toFixed(1)} m aura`, mods: (r) => [{ s: 'aura', add: 0.4 * r }] },
  satchel: { name: 'Bigger Satchel', icon: 'cube', max: 3, base: 150, text: (r) => `+${8 * r} bag slots` },
  steady: { name: 'Steady Hands', icon: 'dice', max: 2, base: 300, text: (r) => `+${r} boon reroll every run` },
  favour: { name: 'Smith’s Favour', icon: 'wall', max: 3, base: 260, text: (r) => `Smith work costs ${10 * r}% less` },
};
export const upgradeCost = (id, rank) => Math.round(UPGRADES[id].base * 1.75 ** rank / 5) * 5;
export const BAG = 36;

// ---- Echo tree. Four branches, seven deep. A node needs one of `req` (or nothing). mods(rank) like any source. ----
const N = {}, node = (id, br, row, name, icon, max, cost, req, text, o = {}) => { N[id] = { id, br, row, name, icon, max, cost, req, text, ...o }; };
node('b1', 'blade', 0, 'Whetted Echo', 'sword', 5, 1, [], (r) => `+${4 * r}% damage`, { mods: (r) => [{ s: 'dmg', inc: 0.04 * r }] });
node('b2', 'blade', 1, 'Quick Echo', 'hand', 3, 2, ['b1'], (r) => `+${3 * r}% attack speed`, { mods: (r) => [{ s: 'atkSpeed', inc: 0.03 * r }] });
node('b3', 'blade', 1, 'Cold Eye', 'eye', 3, 2, ['b1'], (r) => `+${2 * r}% critical chance`, { mods: (r) => [{ s: 'crit', add: 0.02 * r }] });
node('b4', 'blade', 2, 'Heavy Hand', 'bomb', 2, 3, ['b2', 'b3'], (r) => `+${15 * r}% knockback, +${10 * r}% critical damage`, { mods: (r) => [{ s: 'knock', inc: 0.15 * r }, { s: 'critMul', add: 0.1 * r }] });
node('b5', 'blade', 3, 'Echoing Edge', 'three', 1, 5, ['b4'], () => 'Every eighth hit lands twice', { on: { hit(W, c, v, m) { if (c.src !== 'hit') return; m.n = (m.n || 0) + 1; if (m.n >= 8) { m.n = 0; W.hurtFoe(c.e, c.dmg, { src: 'boon' }); } } } });
node('b6', 'blade', 3, 'Executioner', 'skull', 1, 5, ['b4'], () => '+25% damage to anything under a third of its life', { mul: (W, c) => (c.e.hp < c.e.maxHp / 3 ? 1.25 : 1) });
node('b7', 'blade', 4, 'Twin Steps', 'dash', 1, 8, ['b5', 'b6'], () => 'One more dash', { mods: () => [{ s: 'dashes', add: 1 }] });
node('w1', 'ward', 0, 'Thick Echo', 'heart', 5, 1, [], (r) => `+${6 * r} life`, { mods: (r) => [{ s: 'maxHp', add: 6 * r }] });
node('w2', 'ward', 1, 'Iron Echo', 'shield', 3, 2, ['w1'], (r) => `+${3 * r} armour`, { mods: (r) => [{ s: 'armour', add: 3 * r }] });
node('w3', 'ward', 1, 'Hearth', 'fountain', 3, 2, ['w1'], (r) => `+${(0.3 * r).toFixed(1)} regen in your light`, { mods: (r) => [{ s: 'domRegen', add: 0.3 * r }] });
node('w4', 'ward', 2, 'Spare Anchor', 'lamp', 2, 3, ['w2', 'w3'], (r) => `${25 * r}% chance a Soul Anchor is not used up`, { anchorKeep: (r) => 0.25 * r });
node('w5', 'ward', 3, 'Second Wind', 'ghost', 1, 5, ['w4'], () => 'Once a run, stand back up at a quarter life', { lastStand: () => 0.25 });
node('w6', 'ward', 3, 'Rooted', 'wall', 1, 5, ['w4'], () => 'Take 8% less damage', { mods: () => [{ s: 'taken', more: 0.92 }] });
node('w7', 'ward', 4, 'Bulwark', 'plate', 1, 8, ['w5', 'w6'], () => '+15% life', { mods: () => [{ s: 'maxHp', inc: 0.15 }] });
node('f1', 'fortune', 0, 'Deep Pockets', 'coin', 5, 1, [], (r) => `+${8 * r}% coins found`, { mods: (r) => [{ s: 'coin', inc: 0.08 * r }] });
node('f2', 'fortune', 1, 'Lucky Echo', 'dice', 3, 2, ['f1'], (r) => `+${2 * r}% luck`, { mods: (r) => [{ s: 'luck', add: 0.02 * r }] });
node('f3', 'fortune', 1, 'Scholar', 'eye', 3, 2, ['f1'], (r) => `+${8 * r}% experience`, { mods: (r) => [{ s: 'xp', inc: 0.08 * r }] });
node('f4', 'fortune', 2, 'Haggler', 'cup', 2, 3, ['f2', 'f3'], (r) => `Shop prices ${5 * r}% lower`, { discount: (r) => 0.05 * r });
node('f5', 'fortune', 3, 'Keepsakes', 'key', 3, 3, ['f4'], (r) => `${r} more piece${r > 1 ? 's' : ''} of gear can be bound`, { binds: (r) => r });
node('f6', 'fortune', 3, 'Gilded', 'crown', 1, 6, ['f4'], () => 'Lieutenants drop one more item', { gilded: () => 1 });
node('f7', 'fortune', 4, 'Treasure Sense', 'magnet', 1, 8, ['f5', 'f6'], () => 'Gear drops half again as often', { mods: () => [{ s: 'luck', add: 0.06 }], treasure: () => 1.5 });
node('r1', 'roots', 0, 'Kindling', 'flame', 4, 1, [], (r) => `+${5 * r}% spirit from kills`, { mods: (r) => [{ s: 'spirit', inc: 0.05 * r }] });
node('r2', 'roots', 1, 'Wide Light', 'sun', 3, 2, ['r1'], (r) => `+${(0.3 * r).toFixed(1)} m aura`, { mods: (r) => [{ s: 'aura', add: 0.3 * r }] });
node('r3', 'roots', 1, 'Cooler Head', 'flake', 3, 2, ['r1'], (r) => `Dread builds ${10 * r}% slower`, { mods: (r) => [{ s: 'dreadIn', inc: -0.1 * r }] });
node('r4', 'roots', 2, 'Quick Study', 'spin', 3, 3, ['r2', 'r3'], (r) => `Skills recover ${3 * r}% faster`, { mods: (r) => [{ s: 'cdr', add: 0.03 * r }] });
node('r5', 'roots', 3, 'Deep Roots', 'logs', 3, 4, ['r4'], (r) => `Begin at any dimension up to ${1 + 3 * r} whose previous one you have cleared`, { roots: (r) => r });
node('r6', 'roots', 3, 'Old Habits', 'wave', 1, 5, ['r4'], () => 'Every fresh run starts with a Common boon', { oldBoon: () => 1 });
node('r7', 'roots', 4, 'World Tree', 'crown', 1, 8, ['r5', 'r6'], () => '+5% damage, life and speed', { mods: () => [{ s: 'dmg', inc: 0.05 }, { s: 'maxHp', inc: 0.05 }, { s: 'speed', inc: 0.05 }] });
export const ECHO = N;
export const BRANCHES = { blade: { name: 'Blade', color: 'e8f4ff' }, ward: { name: 'Ward', color: 'ffe08a' }, fortune: { name: 'Fortune', color: 'ffc850' }, roots: { name: 'Roots', color: '8ce87c' } };
// Aura rank colours on the hero, one per ascension (the last repeats).
export const AURA = ['', 'a8d8ff', '8ce8a8', 'ffd060', 'ff8cc8', 'c8a0ff', 'ffffff'];

export const STORY = [
  'The city was pulled out of the world in one night, and folded into a pocket with no outside.',
  'Whatever Cho’roch touches forgets its own shape. Those are the anomalies.',
  'You woke holding a wardlight: a scrap of domain that pushes the dark back.',
  'Expand it, or be forgotten.',
];

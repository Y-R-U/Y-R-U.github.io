// Every number about every creature. No three.js here: the brain and Node read it too. Metres, seconds, radians.
// attacks: wind = warning, strike = the blow, recover = open to a reply. range = where it starts from, reach / arc = what it hits.
//   lunge = metres jumped, hop = how high; shots = things thrown; sweep = all round; from = level at which it is learnt; weight = how often
export const LEVEL = {
  max: 20,
  hp: l => 1 + 0.20 * (l - 1) + 0.008 * (l - 1) ** 2, dmg: l => 1 + 0.12 * (l - 1), size: l => 0.88 + 0.30 * ((l - 1) / 19) ** 0.8,
  speed: l => 1 + 0.18 * (l - 1) / 19, wind: l => 1 - 0.22 * (l - 1) / 19, glow: l => 0.85 + 0.5 * (l - 1) / 19,
  attackers: l => l < 6 ? 1 : l < 14 ? 2 : 3,
};
export const KINDS = {
  mouse: {
    name: 'Giant Mouse', body: 'mouse', twins: ['chair', 'stool', 'footstool', 'bins', 'kitchenbin', 'armchair', 'easychair', 'deskchair', 'gardenchair', 'cabinet', 'overbed', 'sidetable', 'obs_trolley', 'wheelchair'],
    hp: 105, radius: 0.34, height: 1.05, walk: 0.75, run: 3.1, turn: 5.5, accel: 9, keep: 1.75, sight: 7, hearing: 2.6, cone: 1.15, leash: 9, poise: 0.34, flinch: 0.45, stagger: 1.7, notice: 1.5, defeat: 2.7, bolt: 0.22,
    attacks: {
      swipe: { wind: 0.62, strike: 0.20, recover: 0.75, range: [0, 1.25], reach: 1.35, arc: 1.1, dmg: 9, push: 0.5, cool: 0.9, weight: 3 },
      pounce: { wind: 0.85, strike: 0.42, recover: 0.95, range: [1.6, 3.4], reach: 1.05, arc: 1.2, dmg: 13, push: 1.0, lunge: 2.6, hop: 0.55, cool: 4.5, weight: 2 },
      whip: { wind: 0.70, strike: 0.32, recover: 0.8, range: [0, 1.5], reach: 1.55, arc: 3.2, sweep: true, dmg: 7, push: 0.7, cool: 5, weight: 1.4, from: 6 },
    },
    scraps: 'fluff',
  },
  rat: {
    name: 'Venom Rat', body: 'rat', twins: ['pot', 'plant', 'houseplant'],
    hp: 66, radius: 0.27, height: 0.55, walk: 1.0, run: 4.3, turn: 8, accel: 15, keep: 2.9, sight: 7.5, hearing: 3.4, cone: 1.3, leash: 10, poise: 0.28, flinch: 0.32, stagger: 1.4, notice: 0.95, defeat: 2.3, bolt: 0.45,
    attacks: {
      bite: { wind: 0.42, strike: 0.20, recover: 0.55, range: [0, 1.7], reach: 1.0, arc: 1.0, dmg: 8, push: 0.3, stop: 0.5, lunge: 0.95, hop: 0.10, cool: 0.9, weight: 3, venom: 2 },
      spit: { wind: 0.80, strike: 0.16, recover: 0.6, range: [2.0, 6.0], reach: 0.35, arc: 0.3, dmg: 6, push: 0.1, shots: { n: 1, kind: 'goo', speed: 6.8, spread: 0, up: 1.5, r: 0.16, puddle: 3.5 }, cool: 3.0, weight: 2.4, venom: 3 },
      spray: { wind: 0.9, strike: 0.35, recover: 0.8, range: [1.2, 4.5], reach: 0.35, arc: 0.6, dmg: 4, push: 0.1, shots: { n: 5, kind: 'goo', speed: 5.6, spread: 0.85, up: 1.9, r: 0.12, puddle: 2.5 }, cool: 7, weight: 1.2, from: 8, venom: 2 },
    },
    scraps: 'goo',
  },
  thorn: {
    name: 'Thornling', body: 'thorn', twins: ['bush'],
    hp: 112, radius: 0.36, height: 1.15, walk: 0.55, run: 1.9, turn: 4.2, accel: 7, keep: 2.6, sight: 6, hearing: 3, cone: 1.6, leash: 7, poise: 0.4, flinch: 0.4, stagger: 1.6, notice: 1.6, defeat: 4.6, bolt: 0, shed: true,
    attacks: {
      jab: { wind: 0.60, strike: 0.20, recover: 0.7, range: [0, 1.25], reach: 1.35, arc: 0.9, dmg: 10, push: 0.6, cool: 1.0, weight: 3 },
      volley: { wind: 0.95, strike: 0.25, recover: 0.8, range: [1.7, 6.0], reach: 0.3, arc: 0.4, dmg: 4, push: 0.15, shots: { n: 3, kind: 'thorn', speed: 9.5, spread: 0.30, up: 0.35, r: 0.10 }, cool: 3.2, weight: 2.4 },
      twirl: { wind: 0.80, strike: 0.75, recover: 1.1, range: [0, 2.4], reach: 1.2, arc: 3.2, sweep: true, dmg: 9, push: 1.0, lunge: 1.5, hop: 0, cool: 6, weight: 1.3, from: 5 },
    },
    scraps: 'leaf',
  },
  king: {
    name: 'The Grill King', body: 'king', twins: ['bbq'], boss: true,
    hp: 880, radius: 0.46, height: 2.2, walk: 0.8, run: 3.0, turn: 2.8, accel: 6, keep: 2.6, sight: 11, hearing: 6, cone: 2.4, leash: 14, poise: 0.13, flinch: 0.35, stagger: 2.2, notice: 2.8, defeat: 4.4, bolt: 0, tier: 1,
    // below half health the grill gives up and he fights on foot
    phase2: { at: 0.5, time: 2.8, radius: 0.40, height: 1.35, walk: 1.0, run: 3.4, turn: 5, keep: 2.0 },
    attacks: {
      charge: { phase: 1, wind: 1.0, strike: 0.85, recover: 1.2, range: [2.2, 6.5], reach: 1.35, arc: 1.0, stop: 0.75, dmg: 28, push: 1.8, lunge: 4.6, hop: 0, cool: 5, weight: 2 },
      chomp: { phase: 1, wind: 0.75, strike: 0.25, recover: 0.95, range: [0, 1.9], reach: 1.95, arc: 0.8, dmg: 27, push: 0.9, cool: 0.9, weight: 3 },
      coals: { phase: 1, wind: 1.1, strike: 0.5, recover: 0.9, range: [2.0, 8.0], reach: 0.5, arc: 0.6, dmg: 14, push: 0.3, shots: { n: 5, kind: 'coal', speed: 5.0, spread: 1.0, up: 4.2, r: 0.2, lob: true }, cool: 5.5, weight: 2.2 },
      tongs: { phase: 2, wind: 0.60, strike: 0.20, recover: 0.6, range: [0, 1.6], reach: 1.7, arc: 1.0, dmg: 25, push: 0.7, cool: 0.7, weight: 3 },
      header: { phase: 2, wind: 0.90, strike: 0.45, recover: 1.5, range: [1.4, 4.0], reach: 1.2, arc: 1.2, stop: 0.75, dmg: 28, push: 1.6, lunge: 3.0, hop: 0.7, cool: 5, weight: 2 },
      tantrum: { phase: 2, wind: 0.85, strike: 1.0, recover: 1.0, range: [0, 2.6], reach: 1.9, arc: 3.2, sweep: true, dmg: 24, push: 1.1, cool: 6, weight: 1.4 },
    },
    scraps: 'coal',
  },
};
export const BRAIN = { cell: 0.2, think: 0.12, forget: 5, search: 1400, circle: 0.55, settle: 2.2, respawn: 1.4, alert: 3.6, furniture: 2.2, notWatching: 1.0,
  rest: 0.9, again: [0.8, 0.35],          // a breath between two creatures' turns; and before the same one, or the boss, goes again
  stop: 0.62, elbow: 0.56, elbowBoss: 0.8,   // how far from you a jump lands, how close anybody stands
  commit: 0.3, firm: 2.2,                // share of a wind-up after which a light blow no longer stops it; seconds before the same creature can be made to flinch again
  // from level `from` on no two of a kind are alike: `sly` ones keep to the hero's back and, for up to `wait` seconds, hold off while he looks at them; `bold` ones stand closer and may go twice in a row;
  // from level `feint` on a warning may be broken off half-way (share `trick`), and the real one follows after `after` seconds
  temper: { from: 5, feint: 8, trick: 0.2, after: 0.3, twice: 0.5, wait: 2.6, sneak: 0.6, near: 0.82 },
  steady: [3.5, 7],                      // seconds on its feet before it can be knocked silly once more; the boss longer
};
export function stats(kind, level = 1) {
  const k = KINDS[kind]; if (!k) throw new Error('no such mob: ' + kind); const l = Math.min(LEVEL.max, Math.max(1, Math.round(level)));
  return { level: l, hp: Math.round(k.hp * LEVEL.hp(l)), dmg: LEVEL.dmg(l), size: LEVEL.size(l) * (k.boss ? 0.96 : 1), speed: LEVEL.speed(l), wind: LEVEL.wind(l), glow: LEVEL.glow(l) };
}

// Looks. pal: four colours for the creature's zones; parts: what it wears besides 'body'; eye: [inner, outer], pupil [across, up, size]
export const LOOKS = {
  mouse: { zones: ['fur', 'belly', 'skin', 'spare'], eye: ['#ff6a30', '#d80a04'], pupil: [2.4, 0.8, 0.30], variants: [
    { name: 'Soot', pal: ['#5a534c', '#6b6052', '#74504a', '#333'], parts: ['earL0', 'earR1', 'ribs'] },
    { name: 'Ditch', pal: ['#5a4430', '#6b5a44', '#704a40', '#333'], parts: ['earL2', 'earR0', 'snare'] },
    { name: 'Midnight', pal: ['#44444d', '#5a565a', '#664950', '#333'], parts: ['earL1', 'earR2', 'ribs'] },
    { name: 'Mildew', pal: ['#50523f', '#646250', '#69504a', '#333'], parts: ['earL2', 'earR1', 'snare', 'ribs'] },
    { name: 'Ash', pal: ['#6a635a', '#756b5e', '#74504a', '#333'], parts: ['earL1', 'earR1', 'snare'] },
  ] },
  rat: { eye: ['#d2ff5a', '#35b80e'], pupil: [3.0, 0.55, 0.30], variants: [
    { name: 'Drain', pal: ['#45412f', '#5c573f', '#6b4d44', '#35502a'], parts: [] },
    { name: 'Bruise', pal: ['#3c3540', '#544b55', '#67454c', '#35502a'], parts: ['bandage'] },
    { name: 'Rust', pal: ['#533a29', '#6a5240', '#704a42', '#3a4d22'], parts: ['peg'] },
    { name: 'Compost', pal: ['#3a4230', '#545a40', '#604a42', '#4a5a20'], parts: [] },
    { name: 'Collector', pal: ['#a39c8c', '#b9b09c', '#8a6158', '#6d6a3a'], parts: ['bandage'], rare: true },      // only when asked for: js/game/happen/thief.js
  ] },
  thorn: { eye: ['#ffb84a', '#d8480a'], pupil: [1.3, 1.3, 0.24], variants: [
    { name: 'Privet', pal: ['#52603c', '#857b50', '#66503c', '#7a2428'], parts: ['berries'] },
    { name: 'Rose', pal: ['#4a5a48', '#777052', '#5f4b40', '#85323e'], parts: ['berries'] },
    { name: 'Autumn', pal: ['#7d5030', '#967046', '#624a38', '#6e221c'], parts: [] },
    { name: 'Ash', pal: ['#6a6656', '#8a7f62', '#6a5c4c', '#5c2a24'], parts: ['berries'] },
  ] },
  king: { eye: ['#ff6a30', '#d80a04'], pupil: [2.2, 0.8, 0.30], variants: [
    { name: 'The Grill King', pal: ['#4c4138', '#66574a', '#754a42', '#261e1c'], parts: [] },
  ] },
};

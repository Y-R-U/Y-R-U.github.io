// The Hosemaster. Every number and every word; no three.js here, so Node can play against it too. Metres, seconds, radians.
// It has strength, not health. It never lets go of its wheel: nothing but water gets further than `far` from it.
export const HOSE = {
  name: 'The Hosemaster', radius: 0.62, height: 1.7, size: 1, seed: 3,
  level: { from: 4, step: 2, most: 6, health: 0.085, dmg: 0.045 },      // the first time, more for each time it was beaten, no further than; how much each level above the first adds
  strength: 840, turn: 2.0, near: 1.75, far: 3.1,                        // near: how close to its end on the patio one has to stand
  half: 0.5, pause: 2.4, armour: 0.35, breath: [1.5, 1.05], first: 1.4,
  attacks: {                                    // wind = warning, strike = the blow, recover = open to a reply. dmg is before what the game takes off
    bite: { wind: 1.20, strike: 0.30, recover: 1.10, range: [0, 3.0], reach: 0.78, dmg: 20, push: 1.0, weight: 3, cool: 0.8, again: [0, 1], next: 0.75, aside: true },
    whip: { wind: 1.35, strike: 0.85, recover: 1.10, range: [0, 2.6], reach: 2.55, dmg: 18, push: 1.9, weight: 2, cool: 4.2 },
    spray: { wind: 1.30, strike: 1.10, recover: 0.95, range: [0, 8.5], reach: 7.0, wide: 0.55, dmg: 8, push: 1.7, weight: 1.6, cool: 4.4, beats: [0.12, 0.55], shots: true },
  },
  phase2: { hurry: 0.88, breath: 0.78, sweep: 0.55 },                    // sweep: how fast the water follows the hero then
  knot: { after: 2, time: 4.6, soft: 1.5 },                              // dodged so often, and it has tied itself up; soft: what a blow counts for
  times: { rise: 3.2, gloat: 3.4, bare: 4.4 }, furniture: 11, leash: 8.8, gone: 6, lump: 330,      // lump: experience on top for beating it
};
export const LINES = { wake: ["Who's standing on me?"], half: ['Right. Full pressure.'], knot: ["Don't. Don't laugh. Give me a minute."], beaten: ['Turn me off at the wall, would you.'] };
export const levelOf = won => Math.min(HOSE.level.most, HOSE.level.from + HOSE.level.step * (won || 0));

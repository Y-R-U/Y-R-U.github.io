// The Foreman. Every number and every word of his; no three.js here, so Node can play against him too. Metres, seconds, radians.
// He has strength, not health: at half of it he takes his break, and with the last of it he sets where he stands.
export const FOREMAN = {
  name: 'The Foreman', radius: 0.92, height: 2.65, size: 1, seed: 5,
  level: { from: 16, step: 2, most: 24, health: 0.085, dmg: 0.045 },     // the first time, more for each time he was beaten, no further than; how much each level above the first adds
  strength: 2350, walk: 1.30, turn: 2.3, keep: 2.7, near: 3.4,          // near: how close one has to stand to wake him
  pen: [7.5, 2.7, 15.9, 14.9],                                          // where he may go: x0, z0, x1, z1
  half: 0.5, pause: 2.3, armour: 0.35, breath: [1.25, 0.85], first: 1.0,
  attacks: {                                    // wind = warning, strike = the blow, recover = open to a reply. dmg is before what the game takes off
    slam: { wind: 1.15, strike: 0.24, recover: 1.05, range: [0, 3.1], ahead: 1.55, reach: 1.45, dmg: 21, push: 1.7, weight: 3, cool: 0.8, again: [0, 1] },
    swing: { wind: 1.12, strike: 0.40, recover: 0.95, range: [0, 2.9], reach: 2.75, arc: 1.75, dmg: 18, push: 2.4, weight: 2, cool: 3.4 },
    throw: { wind: 1.00, strike: 0.36, recover: 0.75, range: [0, 14], reach: 1.30, dmg: 14, push: 0.8, weight: 3.0, cool: 4.6, fly: 1.05, shots: true, lumps: [1, 3], apart: 2.7 },
    wall: { wind: 1.05, strike: 0.34, recover: 0.60, range: [0, 11], reach: 1.2, dmg: 8, push: 1.2, weight: 1.5, cool: 11, shots: true, behind: 1.9 },
    charge: { wind: 1.15, strike: 1.45, recover: 1.15, range: [0, 14], reach: 1.00, dmg: 23, push: 2.8, weight: 1.5, rash: 4.5, cool: 6, speed: 6.2, lunge: true, back: 1.7 },     // back: he takes a run-up. rash: how much rather he does it with something wet in between
  },
  phase2: { hurry: 0.87, breath: 0.72, walk: 1.65 },
  wet: { r: 1.45, slow: 0.48, time: 7.5, set: 3.5, most: 6 },             // a puddle: how much of their speed feet keep, how long it stays wet, how long it lies there set
  slab: { hw: 1.15, hd: 0.24, h: 0.82, time: 8, blows: 2, most: 2 },      // a wall: half its length and depth, height, how long it stands, blows until it breaks
  stuck: { time: 5.0, soft: 1.45, shake: 1.0, burst: 2.2, dmg: 11, push: 2.2 },   // his own puddle holds him: soft = what a blow counts for; at the end he breaks out, and pieces fly
  times: { rise: 2.6, gloat: 3.2, bare: 3.6 }, furniture: 40, gone: 6, lump: 900,      // lump: experience on top for beating him, half to the skill of the last blow, half to Warding
};
export const LINES = {
  wake: ['Have you got a hat? No hat, no entry.'], throw: ['Mind the wet!'], half: ["That's my break. That's my break, that was."], stuck: ['Nobody touch me for twenty-four hours.'], beaten: ["I'll put it in the report. I'll say it was the weather."],
};
export const levelOf = won => Math.min(FOREMAN.level.most, FOREMAN.level.from + FOREMAN.level.step * (won || 0));

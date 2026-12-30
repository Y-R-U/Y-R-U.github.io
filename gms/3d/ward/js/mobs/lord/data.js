// The Landlord. Every number and every word of his; no three.js here, so Node can play against him too. Metres, seconds, radians.
// He has strength, not health. From in front one mostly hits empty cloth.
export const LORD = {
  name: 'The Landlord', radius: 0.62, height: 2.75, size: 1, seed: 7,
  level: { from: 20, step: 2, most: 26, health: 0.070, dmg: 0.036 },     // the first time, more for each time he was beaten, no further than; how much each level above the first adds
  strength: 1420, walk: 1.35, turn: 1.75, keep: 2.5, near: 2.5,          // near: how close to his seat one has to stand
  half: 0.5, pause: 2.4, armour: 0.35, breath: [1.25, 0.9], first: 1.1,
  front: { arc: 0.95, k: 0.42 },                                         // a blow from within this angle of his nose, and what is left of it
  attacks: {                                    // wind = warning, strike = the blow, recover = open to a reply. dmg is before what the game takes off
    stamp: { wind: 1.30, strike: 1.05, recover: 0.95, range: [0, 12], reach: 0.80, apart: 1.42, row: 5, gap: 0.11, fall: 0.34, dmg: 32, push: 0.7, weight: 2.4, cool: 4.4, shots: true },
    sweep: { wind: 1.35, strike: 0.80, recover: 1.25, range: [0, 2.9], reach: 2.85, arc: 1.95, dmg: 45, push: 2.0, weight: 3, cool: 1.6 },
    door: { wind: 1.55, strike: 1.30, recover: 0.90, range: [0, 14], reach: 0.70, dmg: 52, push: 2.2, weight: 2.2, cool: 6.5, shots: true },
    sail: { wind: 0, strike: 1.6, recover: 1.35, range: [99, 99], reach: 1.05, dmg: 49, push: 2.4, weight: 0, cool: 0, speed: 6.4, lunge: true },
  },
  phase2: { hurry: 0.88, breath: 0.76, walk: 1.7 },
  // the wind on this floor. first, every: seconds until it comes; warn: how long it announces itself; take: how squarely he has to face it, ride: how squarely he needs it in his back; lock: from when on that is settled
  gust: { first: 7.5, every: [13, 10.5], warn: 3.6, lock: 0.86, take: 0.95, ride: 1.0, speed: 7.5, lift: 0.55, drift: 1.0, blow: 1.1 },
  hang: { time: 5.6, soft: 1.8 },               // caught on the bars; soft: what a blow counts for then
  times: { rise: 3.0, gloat: 3.4, bare: 4.0 }, furniture: 40, gone: 6, lump: 1100,      // lump: experience on top for beating him, half to the skill of the last blow, half to Warding
};
export const LINES = {
  wake: ["You're behind with the rent.", 'You again. Same rent. More behind.', "I've put the rent up. I was up here anyway."],
  gust: ["Shut that. There's a draught."],
  stuck: ['Not the coat.', "This isn't a viewing."],
  half: ["Right. That's your deposit gone."],
  gloat: ["Nothing personal. It's all in writing."],
  beaten: ['Fine. One month free. Mind the stairs.', 'Two months. And you can keep the draught.'],
};
export const levelOf = won => Math.min(LORD.level.most, LORD.level.from + LORD.level.step * (won || 0));

// The Hollow Log. Every number and every word; no three.js here, so Node can play against it too. Metres, seconds, radians.
// It has strength, not health. At half and at a quarter of it, it lies down among other logs again.
export const LOG = {
  name: 'The Hollow Log', radius: 0.95, height: 1.35, size: 1, seed: 11,
  hero: 10,                                                              // for anybody whose overall level is lower it does not get up
  level: { from: 12, step: 2, most: 16, health: 0.065, dmg: 0.015 },      // the first time, more for each time it was beaten, no further than; how much each level above the first adds
  strength: 2080, walk: 1.55, turn: 2.5, keep: 3.0, near: 2.3,           // near: how close to one of the three one has to stand to knock
  pen: [1.0, -14.0, 14.2, -4.9],                                         // where it may go: x0, z0, x1, z1
  hides: [0.5, 0.25], armour: 0.5, breath: [1.25, 0.8], first: 1.3, half: 1.7, thick: 0.46,      // half: from its middle to its mouth
  attacks: {                                    // wind = warning, strike = the blow, recover = open to a reply. dmg is before what the game takes off
    snap: { wind: 0.95, strike: 0.26, recover: 1.0, range: [0, 3.7], ahead: 2.0, reach: 1.15, dmg: 19, push: 1.4, weight: 3, cool: 0.9, again: [0, 1] },
    whirl: { wind: 1.10, strike: 0.62, recover: 1.0, range: [0, 3.0], reach: 2.55, dmg: 17, push: 2.6, weight: 2, cool: 4.0 },
    charge: { wind: 1.15, strike: 1.60, recover: 1.1, range: [2.4, 16], reach: 0.86, dmg: 24, push: 2.8, weight: 2.4, rash: 2.2, cool: 4.6, speed: 7.2, lunge: true, back: 1.0 },   // rash: how much rather it does so with a tree behind the hero
    spit: { wind: 1.05, strike: 0.45, recover: 0.8, range: [2.6, 16], reach: 1.15, dmg: 13.5, push: 0.6, weight: 1.6, cool: 7, fly: 1.1, shots: true, sparks: [2, 3], apart: 3.0 },
  },
  phase2: { hurry: 0.88, breath: 0.74, walk: 2.0 },
  first_blow: 0.80,                                                      // the wrong one was touched: so much of the warning is left
  stuck: { time: 4.4, soft: 1.45 }, over: { time: 4.0, soft: 1.45 },     // its mouth is in a tree; it was found and lies on its back. soft: what a blow counts for
  hide: { sink: 1.15, up: 0.75, wait: 7.5, sure: 0.5, at: [2.9, 5.6], apart: 3.0 },      // wait: then it comes by itself; at: how far from the hero the three come up
  times: { rise: 2.5, wrong: 1.7, gloat: 3.0, bare: 2.6, lie: 2.4 }, furniture: 40, gone: 6, lump: 900,     // lump: experience on top for beating it
};
export const LINES = { doze: ["Was that a knock? I took it for weather. Come back when there's more of you.", "Still you. Still asleep. We could both work on that.", "I've had heavier leaves. Good night."], wake: ['You sat on me. On Tuesday.'], stuck: ['This is not how I pictured it.'], beaten: ["I'm going to lie down. I was lying down."] };
export const levelOf = won => Math.min(LOG.level.most, LOG.level.from + LOG.level.step * (won || 0));

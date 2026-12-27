// The Night Swan. Every number and every word of hers; no three.js here, so Node can play against her too. Metres, seconds, radians.
// She has patience, not health: at half of it she calls, and with the last of it she sits down with everybody else.
export const SWAN = {
  name: 'The Night Swan', radius: 0.76, height: 2.7, size: 1.14, seed: 7,
  level: { least: 10, most: 40, step: 2, dmg: 0.045 },                   // the first time as good as the hero; more for each time she was beaten; how much harder each level above 16 hits
  strength: 112, walk: 1.05, turn: 2.2, keep: 2.35, near: 3.7,           // strength: for each point of what a plain blow of her level does.   near: how close one has to stand to speak to her
  pen: [-7.2, -13.7, 8.2, 3.6], seat: { x: 0.5, z: -12.2 },              // where she may go: x0, z0, x1, z1; where she sits down afterwards
  half: 0.5, pause: 3.0, armour: 0.35, breath: [1.25, 0.8], first: 1.2,
  attacks: {                                    // wind = warning, strike = the blow, recover = open to a reply. dmg is before what the game takes off
    peck: { wind: 0.86, strike: 0.20, recover: 0.85, range: [0, 3.0], reach: 2.75, wide: 0.44, dmg: 13, push: 0.9, weight: 3, cool: 0.6, again: [2, 2], next: 0.66, aside: true },
    sweep: { wind: 0.95, strike: 0.42, recover: 0.95, range: [0, 2.6], reach: 2.40, arc: 1.65, dmg: 17, push: 2.3, weight: 2.2, cool: 3.4 },
    glide: { wind: 1.00, strike: 1.60, recover: 0.95, range: [2.6, 15], reach: 0.95, dmg: 20, push: 2.6, weight: 2.4, cool: 5.0, speed: 6.6, lunge: true },
    hiss: { wind: 1.00, strike: 2.50, recover: 1.05, range: [3.0, 8.5], reach: 5.6, arc: 0.66, dmg: 11, push: 2.4, weight: 3.2, cool: 9, shots: true, beats: [0.26, 0.76], front: 1.25, soft: 0.15, back: 1.5 },     // nothing gets through from the front; whoever stands behind her long enough has turned her round
    call: { wind: 1.05, strike: 0.90, recover: 0.70, range: [0, 15], reach: 1.25, dmg: 14, push: 0.6, weight: 1.3, cool: 9, shots: true, drops: [3, 5], fall: 1.25, apart: 3.3 },
  },
  phase2: { hurry: 0.88, breath: 0.74, walk: 1.35 },
  open: 3.0,                                                             // she spreads both wings from this distance on, and draws them in when somebody comes closer
  stuck: { time: 2.4, soft: 1.25 },                                      // caught in her own torn wing, or turned round
  times: { rise: 2.8, gloat: 3.4, bare: 3.6 }, furniture: 34, gone: 6, lump: 1000,
};
export const LINES = {
  wake: ['Eleven bars of that. I counted. I have not slept since the comb.', 'You again. I had just found the comfortable leg.', 'I heard you breathe. From the pond.'],
  hiss: ['Go on. Everybody does.', 'Count them. That is both wings.'], stuck: ['That wing was a gift.', 'You saw nothing.'], half: ["You didn't bring bread. That's what this is about."],
  gloat: ['Quiet. There. Was that so hard?'], beaten: ['Fine. One waltz. I shall sit at the front, and I shall be seen not to enjoy it.', 'Tell them it was a dog.', 'Again, then. Slower this time. I have feet like dinner plates.'],
};
export const levelOf = (won = 0, from = SWAN.level.least) => Math.min(SWAN.level.most, Math.max(SWAN.level.least, from) + SWAN.level.step * won);
export const strengthOf = level => Math.round(SWAN.strength * (6 + 0.5 * level));

// The Bin Chicken Emperor. Every number and every word of his; no three.js here, so Node can play against him too. Metres, seconds, radians.
// He is never hurt: what he has is dignity. At every mark in `regalia` he loses a piece of it, and with the last of it he remembers an appointment.
export const EMPEROR = {
  name: 'The Bin Chicken Emperor', title: 'Lord of the Lids', scale: 1.72, radius: 0.92, height: 2.75, size: 1, seed: 11,
  dignity: 920, walk: 1.35, turn: 2.5, keep: 3.0, ring: { r: 8.4, near: 4.6 },       // near: how close one has to stand to be able to challenge him
  regalia: [{ at: 0.76, part: 'crown' }, { at: 0.50, part: 'cape', phase2: true }, { at: 0.24, part: 'sceptre' }],
  lose: 2.1, breath: [1.30, 0.85], first: 1.2, stuck: 1.7, soft: 1.3, armour: 0.35,   // soft: how much more a blow counts while he is stuck or winded; armour: how much of it counts while he mourns a lost piece
  attacks: {                                    // wind = warning, strike = the blow, recover = open to a reply. dmg is before what the game takes off
    stab: { wind: 0.78, strike: 0.26, recover: 0.75, range: [0, 3.5], reach: 3.05, arc: 0.36, dmg: 15, push: 1.2, weight: 3, cool: 0.6, again: [0, 2] },     // again: more of them in one go, in the first and second half
    sweep: { wind: 0.86, strike: 0.36, recover: 0.95, range: [0, 3.3], reach: 3.1, arc: 1.65, dmg: 18, push: 1.9, weight: 2.2, cool: 3.2, needs: 'sceptre' },
    gust: { wind: 0.95, strike: 1.25, recover: 0.65, range: [0, 7.5], reach: 7.4, arc: 0.62, dmg: 0, push: 5.2, weight: 1.2, cool: 9, shots: false },
    bin: { wind: 1.05, strike: 0.30, recover: 0.65, range: [1.9, 12], reach: 1.75, arc: 9, dmg: 18, push: 1.8, weight: 2.4, cool: 5.0, fly: 1.05, shots: true, again: [0, 1] },
    leap: { wind: 0.85, strike: 0.95, recover: 1.25, range: [1.5, 9], reach: 2.35, arc: 9, dmg: 20, push: 2.3, weight: 2.0, cool: 6.5, lunge: true, again: [0, 1] },
    call: { wind: 0.70, strike: 0.50, recover: 0.40, range: [0, 14], dmg: 0, weight: 1.6, cool: 15, below: 0.93 },                       // below: only once this much dignity is gone
  },
  phase2: { hurry: 0.80, breath: 0.72, walk: 1.75, scatter: 0.95 },      // shorter warnings, shorter pauses; how far the second bin lands from the first
  court: { n: 3, speed: 2.05, chips: 36, reach: 1.7, drop: 1.0, sulk: 7, r: 0.34, bow: 6.4 },     // courtiers: what a portion of chips gives back; seconds of picking up what they dropped
  times: { rise: 3.0, gloat: 4.2, bare: 2.6, flee: 3.4 }, furniture: 40, gone: 6,
};
// For recording later. who = when it is said; one is picked at random, never the same twice running. `court` = a courtier says it.
export const LINES = {
  court: ['Next petitioner. Is it about the lids again?', 'We did not steal that sandwich. We annexed it.', 'Somebody has recycled. In MY park.', 'Bring me the crusts. The good crusts.'],
  rise: ['You stand before Bartholomew the Unrinsed. Sit before him. No. Stand.', 'A challenge? On a Tuesday? But it is collection day.', 'Kneel! Or crouch. Or whatever knees do.'],
  begin: ['Guards! ...Guard? ...Anybody with chips?', 'I shall be brief. I am never brief.'],
  stab: ['En garde! And en lunch!', 'Tax!', 'Is that a pocket?'],
  sweep: ['Feel the reach of government!', 'Litter! I see LITTER!'],
  gust: ['The winds of state!', 'Mind your hat. Oh. No hat.'],
  bin: ['Bin day!', 'A gift from the people!', 'Have it back! It was only general waste!'],
  leap: ['Majesty from above!', 'I am light as a feather! Several feathers!'],
  call: ['Chips! The Emperor is wilting!', 'Fetch! The crinkly ones!'],
  chips: ['Ahh. Salt. The state recovers.', 'Vinegar. How brave.'],
  spilled: ['Not the chips! Anything but the... pick them up, pick them UP!'],
  stuck: ['This is a ceremonial pause.', 'I meant to aerate the lawn.'],
  chip: ['Those were feathers of office!', 'Ow. Constitutionally, ow.'],
  crown: ['My crown! That was eleven bottles of lemonade!', 'It is not lost. It is touring.'],
  cape: ['The cape! It was triple ply! Now you will meet the bird underneath.', 'Avert your eyes! This is a draught!'],
  sceptre: ['The Grabber of Justice! Bent! Do you know what the council charges for these?'],
  touched: ['Consider yourself pecked. Officially.', 'You may write a complaint. In the bin.'],
  gloat: ['Victory! Strike a coin! Or a lid. A lid will do.', 'Come back when you have a sandwich.'],
  bare: ['Nobody move. Is it... is it very noticeable?'],
  flee: ['The Emperor has left the building! There was never a building!', 'I abdicate! I abdicate upwards!'],
  courtier: ['Long may he rummage!', 'Your Lidship!', 'He is never like this on Mondays.'],
};

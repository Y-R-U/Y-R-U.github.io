// The old one of the wood. Every number about him; no three.js here, so Node can play against him too. Metres, seconds, radians.
// He is never wounded. `respect` is what the hero earns; `guard` is how firmly he stands; `patience` is how many blows of his the hero may take before being shown out.
export const BEAR = {
  name: 'Old Grumblewood', title: 'Keeper of the ring', scale: 2.3, radius: 1.1, height: 2.3, walk: 0.85, run: 5.6, turn: 1.7, turnRun: 0.75, keep: 3.4, seed: 5,
  ring: { r: 6.9, leash: 9.4, wake: 5.2 },              // the ring he keeps; how far a charge may carry him; how near one has to come to be noticed
  respect: { need: 130, second: 0.8, dodge: 8, near: 4, chip: 0.10, guard: 24, bonk: 16, fade: 2.5 },   // per second in the ring, per attack avoided (more if it was close), per point of a blow, for a broken guard, for a tree; lost per second outside
  guard: { max: 100, back: 9, wait: 2.5, stagger: 3.2, after: 0.55, front: 0.55 },   // comes back at `back` a second after `wait`; blows from the front count for less
  patience: 5, gone: 5, breath: [1.15, 0.7], think: 0.15,          // breath: pause between two attacks, at no respect and at nearly enough
  attacks: {                                        // wind = warning, strike = the blow, recover = open to a reply; from = share of respect at which he starts using it
    swipe: { wind: 0.80, strike: 0.34, recover: 0.85, range: [0, 3.4], reach: 2.95, arc: 1.05, dmg: 12, push: 1.4, weight: 3, cool: 1.2, twice: 0.55 },
    stamp: { wind: 1.30, strike: 0.26, recover: 1.05, range: [0, 3.9], reach: 3.2, arc: 3.2, dmg: 14, push: 1.9, weight: 2, cool: 5 },
    roar: { wind: 0.95, strike: 1.25, recover: 0.6, range: [2.2, 8], reach: 7.5, arc: 0.62, dmg: 0, push: 5.5, weight: 1.3, cool: 9, from: 0.12 },
    charge: { wind: 1.30, strike: 1.7, recover: 1.3, range: [3.4, 12], reach: 2.35, arc: 0.6, dmg: 18, push: 2.6, weight: 2.4, cool: 6 },
  },
  hurry: 0.22,                                      // so much shorter are his warnings when nearly satisfied
  times: { wake: 2.6, bonk: 3.4, putout: 2.6, sulk: 3.5, sit: 1.6, pass: 5.2, doze: 2.2 },
  furniture: 45,                                    // what a thing in the ring takes when he walks through it
};
export const EYES = ['#ffc24a', '#ff8412'];

// Things he might grumble, for recording later. who = when it is said; one is picked at random, none twice in a row.
export const LINES = {
  wake: ['Hmf. Visitors. And it is only Tuesday.', 'Five more centuries. Was that too much to ask?', 'If you are the moss inspector, I am out.'],
  begin: ['Fine. Show me. I shall be over here, being a mountain.', 'Rules: no biting, no crying, mind the saplings.', 'Impress me. The last one brought a trumpet.'],
  swipe: ['Shoo.', 'Mind the paw.', 'That was a wave. A friendly one.'],
  stamp: ['Down goes the foot.', 'I felt that in my roots.', 'Sorry. Cramp.'],
  roar: ['HRRRAAAH! ...Pardon.', 'RAAAUGH! That one was mostly pollen.'],
  charge: ['Coming through! Slowly, then not!', 'I do not have brakes. I have trees.'],
  bonk: ['Who put that there? ...I did. In the spring of nine hundred.', 'Good evening, birch.', 'That tree started it.'],
  chip: ['That tickles.', 'Mind the bark, it is an original.', 'Careful, somebody lives there.', 'Left a bit. Ahh.'],
  guard: ['Oof. Who taught you that?', 'Now I have to sit. Look what you did.', 'I meant to do that.'],
  dodge: ['Fidget.', 'Stand still, I am old.', 'Quick little acorn.'],
  touched: ['Ha. Got your hat. Metaphorically.', 'You bounce nicely.', 'And that was the soft paw.'],
  putout: ['Out you go. Come back when you are heavier.', 'There. Outside. It suits you.', 'Nothing broken? Good. Next!'],
  sulk: ['Now where was I. Ah yes. Nothing.', 'Quiet at last.'],
  respect: ['Hrmpf. All right. You will do.', 'Enough. My knees say you win.', 'Well. That was almost exercise.'],
  gift: ['Take this. It fell off me in the spring.', 'Here. An acorn. Do not plant it indoors.'],
  pass: ['Go on through. Wipe your feet.', 'The path is yours. The mushrooms are mine.'],
  left: ['Running away counts as exercise, too.', 'They always remember something in the oven.'],
};

// Every number of the game that somebody may want to turn, in one place. Seconds, metres, points.
export const TUNE = {
  episode: {
    first: 70, calm: [170, 260],      // quiet time in reality before the first one, and between later ones, should the hero not go by himself
    lull: 25,                         // it does not come while somebody tidies or talks, nor this long afterwards
    warn: 14, strength: 0.8, curve: 1.2,   // how long the feeling builds, how far, and how evenly (1) or late
    longest: 240,                     // the other world lets go by itself after this, once nothing is after you
    after: 5, afterWarn: 2.8,         // peace needed after the last creature is gone before going back, then the short feeling on the way out
    linger: 26, empty: 14,            // the same with creatures left that nobody is fighting; and where there are none at all
    fallen: 1.5,                      // on the ground before waking up, in the few scenes that go on where the hero fell; everywhere else js/game/faint.js
    seconds: 2.1, turn: 1.5,          // the switch itself; turning to face what happened
  },
  // a say in it (js/game/will.js), by level of Will, but the first two by how often the world has changed: near: from the change after so many on it can be felt coming; haze: thin places show after so many (3 to 5), and until then changes come by themselves after `early` seconds of quiet.
  // read.far: the little moon shows from so many seconds before a change, here and over there; stay: over there it lasts `base` seconds longer, `per` more for each level, at most `most`; whoever walks on `on` metres after `calm` seconds of peace finds others
  // hold: offered from `from` seconds before it comes, lasts `most`, buys `least` and `give` for each second held, then comes back with less notice (`warn`) and stronger, and is spent for `cool`; press: seconds on the button; call.cool: rest after coming back; leave.calm: seconds without a blow
  // sense: an arrow towards what is worth knowing, `far` metres off at least, after `idle` seconds with nothing else to do; map: metres it shows, indoors and out; firm: hold lasts `most` times as long, rest before going over `cool`
  daySpells: {
    heal_swirl: { glimpse: 27, level: 30, fraction: .5 },
    bubble_shield: { glimpse: 37, level: 40 },
  },
  // page: closed until that page of the book is open (D.pages, js/ui/guide.js). Nothing opens it yet
  dayMend: { page: 'mending', level: 20, range: 4, cooldown: 6 },
  dayBook: { glimpse: 10, level: 13 },
  ladder: { glimpse: { leave: 3, call: 4 }, near: 2, haze: 4, early: [75, 110], read: { level: 3, far: [100, 45] }, stay: { level: 4, base: 90, per: 12, most: 480, on: 6, calm: 6 }, hold: { level: 8, from: 40, most: 16, least: 8, give: 4, warn: 9, strength: 0.95, cool: 240 }, call: { level: 6, press: 0.9, cool: 20 }, leave: { press: 0.9, calm: 2.5 },
    sense: { level: 15, far: 5, idle: 2.5, known: 9 }, map: { level: 20, far: [8, 15] }, who: { level: 25 }, firm: { level: 30, most: 2, cool: 10 } },
  // what a skill brings at certain levels, beside what grows all the time: [level, value], the last one reached counts (js/game/figures.js works them out, the book reads them from there)
  steps: {
    shaping: { reach: [[5, 0.1], [20, 0.2]], edge: [[12, 0.04], [30, 0.08], [55, 0.12], [80, 0.16]] },
    striking: { wait: [[5, 1.3]], third: [[10, 0.1], [20, 0.2], [30, 0.3]], daze: [[15, 0.6]], breath: [[25, 0.2]] },
    warding: { pushed: [[5, 0.4]], venom: [[15, 0.5]], hop: [[20, 0.75]], bubble: [[25, 7]], taken: [[30, 0.9]] },
    embercraft: { burn: [[10, 1.5], [25, 2]], ready: [[20, 0.85]], more: [[30, 0.08]] },
    frostcraft: { slow: [[5, 0.25]], ready: [[15, 0.85]], long: [[20, 1.5]], brittle: [[25, 0.1]], more: [[30, 0.08]] },
    mending: { hands: [[5, 0.85], [30, 0.7]], clean: [[10, 1]], after: [[15, 4.5]], heart: [[20, 6.5]], regen: [[25, 6]] },
    gathering: { second: 5, chance: 0.015, most: 0.6, finds: [[10, 1.25], [20, 1.5]], good: [[15, 4], [25, 8]], crown: [[30, 1]] },
    beastlore: { vague: 3, figures: 10, strangers: 15, notice: [[20, 0.8]], weak: [[25, 0.05], [30, 0.1]] },
  },
  chill: { shard: 1.6, ring: 2.2, ring_slow: 0.3 },      // seconds the cold stays in somebody's legs, and how much the ring takes off their speed
  // a lost fight (js/game/faint.js), seconds: sink until it is dark, lie in bed and rise from it the first time and every other time within `again`; dark at least `words` when somebody is heard, longer than `patience` shows the picture of the hospital
  faint: { sink: 1.5, lie: [2.4, 0.9], rise: [1.5, 1.1], again: 600, patience: 4.5, words: 2.2 },
  // too strong for the hero (js/game/dire.js): so many levels above what suits him (cast.js, fit) for one alone, for each of two, three, four that keep together within `near` metres. Measured with bots.js: there he mostly loses.
  // boss: below this hero level he does as well. see: from how far the hero remarks on it, metres; every: seconds before the same camp is worth another remark
  dire: { over: [7.5, 4.8, 2.8, 2.2], near: 8, boss: { king: 10, emperor: 4, foreman: 13, swan: 12, log: 9 }, see: 13, every: 900 },
  hero: { health: 100, perLevel: 1.2, regenAfter: 6, regen: 4, wake: 0.6, venomRate: 1.6, taken: 0.85, pushed: 0.55, radius: 0.24 },
  pace: 1.2,                          // how much quicker feet are in the other world
  strike: {
    base: 6, perLevel: 0.5, reach: 1.5, arc: 1.0, combo: 0.9,                    // combo: seconds in which the next blow continues the last
    chain: [{ swing: 'slash', k: 1, push: 0.35 }, { swing: 'slash', k: 1.05, push: 0.4 }, { swing: 'chop', k: 1.7, push: 1.3, heavy: true }],
    breath: 0.34,                                                                // after the third, heavy one: time to look, and for them to answer
    step: 0.95, room: 0.86, roomBoss: 1.1, things: 1.5,                          // longest step towards a target; arm's length kept to a creature's skin; how much harder furniture is hit
  },
  // time holds still when a blow lands, longer for heavy ones; after a defeat it creeps for a moment
  stop: { light: 0.055, heavy: 0.11, spell: 0.035, hurt: 0.05, defeat: 0.13, slow: 0.42, creep: 0.35 },
  hop: { far: 1.3, cool: 1.0, safe: 0.28 },                                      // flick down: a jump back, untouchable for a moment
  flick: { ms: 210, px: 52 },
  lock: { far: 8, keep: 10, first: 1.0, third: 1.5, tap: 64, aside: 0.45, start: 0.8, swing: 1.05, beside: 0.3 },      // tap: how near on screen, in pixels, a finger may be. from outside, radians: aside: how far the view may stand off the line to it, start: when it begins to come round, swing: how fast at most, per second, beside: nearer the line than this the hero would cover it
  spells: { slots: ['spark_bolt', 'ice_shard', 'bubble_shield', 'heal_swirl'], things: 0.8, cool: { heal_swirl: 8, bubble_shield: 9 } },     // cool: seconds, where the spell book is too generous
  // Where reality is thin (js/game/thin.js): the first spot of each place is there from the start, later ones open near what was put right.
  // radius, metres; stand: seconds on it before the world changes; back: the same on the way home, after `calm` seconds without a blow; need: things put right, or all within `round` metres; quiet: seconds until one opens by itself; tidy: the same when nothing lies broken anywhere near; turns: after so many visits begun outside the next one begins in the house, and the one after that outside again
  thin: {
    radius: 0.95, stand: 3, back: 1.6, calm: 2.5, need: 3, round: 4.5, quiet: 75, tidy: 22, turns: 2,
    at: {
      home: [[-0.7, 6.6], [2.0, 4.6], [4.1, 7.2], [-2.1, 8.0], [-4.9, 7.0], [-4.6, 2.6], [5.2, -4.8], [-1.7, -2.3], [-3.7, -8.4]],
      bush: [[-9.9, -9.6], [-3.9, -4.8], [-25.4, 18.6], [-8.2, 18.6], [4.8, -16.0], [14.5, -14.4], [25.3, -18.4], [22.6, 14.0], [-20.9, -14.0], [0.2, 9.6]],
      road: [[-26.4, -6.0], [-14.6, -11.4], [-3.6, -10.8], [13.4, -5.6], [11.0, 8.6], [27.0, -8.6], [-23.4, -0.6]],
      park: [[2.6, 3.2], [-6.0, 1.5], [1.5, 20.0], [-17.2, -7.8], [-27.5, 14.0], [18.5, 8.5], [26.0, -3.0], [8.0, -18.0], [-10.0, 14.0]],
      ward: [[0.4, -2.2], [0.9, 1.0]], station: [[1.4, -4.6], [4.2, 3.6]], unit: [[2.2, 5.2], [-3.0, 3.8], [4.8, 7.8], [-6.4, -9.2]],
    },
  },
  // when a button comes by itself: seconds between two of them; share of health that counts as wounded; wounds after the heart until the shield; levels of Embercraft and Shaping
  unlock: { gap: 30, wound: 0.6, shield: 3, ice: 4, tool: 8 },
  // who is about. The first time `order`, the first `start` of it; afterwards whoever is near, one more for every `each` beaten there, never more than `most`. Sleepers never come by themselves.
  // near: how far creatures come from, metres; level = 1 + (hero - 1) * rise, give or take one, from a hero of later[0] on only later[1] for each level; big: how often one of them is two levels up
  // experience for each point of damage: plenty for the first levels, so that they come quickly, `to` of it from level `by` on
  // brave: more or less of it for each level a creature stands above or below what suits the hero, within least and best, once the camps have begun to grow
  learn: { from: 0.8, to: 0.26, by: 8, brave: 0.09, least: 0.75, best: 1.5 },
  foes: { near: 11, far: 18, rise: 0.36, later: [8, 0.27], big: 0.3, kinds: 0.6 },
  // fires that belong to somebody (positions: CAMPS in js/skins/magic/bush/scenery.js). Near one, those who come are its owners: how many, and between which levels, though never more than the hero is ready for
  // from the hero's overall level `grow` on they keep up with him: around the level that suits him plus `lean` (below nought: many and easy, well above: few and hard), `late` of them; `lean` comes on over the first four levels
  // a company far too strong, in the same corner for good (js/game/strong.js). show, near: from how far their fire is seen and they are there; again: minutes they stay away once beaten; lump: experience on top for each; dmg, hp: times what others of their level have, so that there is time to walk away
  strong: { show: 42, near: 19, leash: 4.5, dmg: 0.72, hp: 1.3, sight: 5.5, hearing: 2.4, again: 20, lump: 260, bush: { x: -29, z: -1.5, who: [['thorn', 18], ['rat', 17], ['rat', 16]] }, park: { x: 32.5, z: 17, who: [['thorn', 18], ['rat', 17], ['thorn', 17]] }, road: { x: 28, z: 0.5, who: [['thorn', 20], ['rat', 18], ['thorn', 18]] } },
  camps: { grow: 6, near: 15, round: 7.5, bush: [{ id: 'gully', x: 1.5, z: 7.8, n: [2, 3], level: [2, 3], lean: -2, late: [3, 4] }, { id: 'ford', x: 15.9, z: -0.1, n: [2, 3], level: [2, 3], lean: -0.5, late: [2, 3] }, { id: 'grove', x: -19.1, z: -12.5, n: [2, 3], level: [3, 5], lean: 0.6, late: [2, 3] }, { id: 'upper', x: 6.2, z: -18.7, n: [2, 3], level: [3, 5], lean: 2.5, late: [2, 2] }],
    // two small fires in the yard at home, once there is a choice to make: `reach`: only from so near; anywhere else whoever likes comes. mix: not all of one kind
    home: [{ id: 'hedge', x: -5.7, z: 8.3, round: 9, reach: 3.4, mix: true, level: [1, 3], lean: -2, late: [3, 4] }, { id: 'shed', x: 5.7, z: 8.0, round: 9, reach: 3.4, mix: true, level: [2, 5], lean: 2.2, late: [2, 2] }],
    // the park has little to live in near its fires: `round` per fire, and whoever comes from further than `gather` waits beside the fire
    gather: 5, road: [{ id: 'lane', x: -13.4, z: -11.6, round: 9.5, n: [2, 2], level: [2, 4], lean: -1, late: [3, 3] }, { id: 'pit', x: 15.4, z: -4.9, round: 9.5, n: [2, 3], level: [3, 5], lean: 0.5, late: [2, 3] }, { id: 'yard', x: 11.4, z: 10.4, round: 9, n: [2, 3], level: [3, 5], lean: 0.8, late: [2, 3] }, { id: 'end', x: 26.6, z: -7.6, round: 9, n: [2, 2], level: [4, 6], lean: 2.2, late: [2, 2] }],
    park: [{ id: 'nook', x: -17.5, z: -20.5, round: 12.6, n: [2, 3], level: [2, 4], lean: -2, late: [3, 4] }, { id: 'pines', x: -28.5, z: 9.6, round: 10, n: [2, 2], level: [2, 4], lean: 0, late: [2, 3] }, { id: 'play', x: 23.5, z: 22.0, round: 10, n: [2, 2], level: [3, 5], lean: 2.2, late: [2, 2] }, { id: 'hedge', x: 22.5, z: -4.4, round: 8.5, n: [2, 3], level: [3, 5], lean: 0.6, late: [2, 3] }] },
  meet: {
    ward: { start: 1, each: 2, most: 2, order: ['armchair4', 'plant', 'bins'] },
    home: { start: 2, each: 9, most: 3, order: ['pot4', 'bush15', 'pot9', 'gardenchair3', 'bush12', 'chair4', 'pot11', 'bush18', 'deskchair1'] },
    bush: { start: 2, each: 7, most: 4, order: ['bottlebrush2', 'parkbin2', 'teatree4', 'logbench3', 'bottlebrush4', 'rotlog1'] },
    road: { start: 2, each: 7, most: 4, order: [] },
    park: { start: 2, each: 7, most: 4, order: ['litterbin1', 'rose4', 'parkbench2', 'litterbin5', 'rose14', 'litterbin4'] },
    station: { start: 2, each: 7, most: 4, order: [] }, unit: { start: 2, each: 7, most: 4, order: [] },
  },
  wake: { reach: 2.0, hold: 1.2 },
  // Old Grumblewood is for later: below this level of the best fighting skill (Striking, Embercraft or Frostcraft) nobody can wake him; he only talks, see game.on('keeper')
  keeper: { challenge: 30, near: 4.2, room: 6.2, blow: 13, learn: 6 },     // how close one has to be to wake him, metres; room: how far back one is pushed when he gets up, or there would be nothing but chest; what a blow of the tool counts for
  // somebody who is away for a while after he was beaten (js/game/lair.js): minutes of play until he is back; `soon`: the last of them, when the candle says so; close: from how near one can read it
  lair: { minutes: 20, soon: 3, close: 2.7 },
  tidy: { reach: 1.5, hold: [0, 0.28, 0.42, 0.55], heavy: [45, 90], next: 0.14, door: 0.8, long: 2.9, behind: ['oaksofa2', 'oakchair2', 'houseplant1', 'pianostool1', 'feeder1'] },      // seconds of work by how broken it is, less for small things (up to heavy[0] points), more for big ones; until the next; until a door may take the button; behind: things nobody can walk up to, done from further off
  bag: { stack: 5, again: 1500, pack: [[1, 15], [5, 20], [15, 25], [25, 30], [45, 35], [70, 40]] },
  lore: { perLevel: 0.004, numbers: 5 }, will: 0.8,                               // extra damage per level of Beastlore, from when health shows as a number; experience a second for being there
  tiers: [1, 12, 30, 55, 80],         // Shaping level at which the tool gets better
  door: 1.25,
  // what follows an episode, in points of js/game/harm.js. from: the load at which it begins; never: what a place cannot lead to
  after: {
    wait: 16, busy: 9, longest: 75,                // time to look round, longer while the hero is putting things right
    from: { help: 2.5, ward: 8, station: 17 }, never: { ward: ['ward'], station: ['ward', 'station'], park: ['ward', 'station'], road: ['ward', 'station'], bush: ['ward', 'station'], unit: ['ward', 'station'] },
    tidied: 0.25, unseen: 0.6, sight: 18,          // what still counts of things put right; of what nobody saw; how far somebody sees
    again: 0.9, little: 0.8, half: 900, paid: 0.4, // earlier episodes: share that counts, from what harm on, seconds until half forgotten, what is left after being taken away
    trust: 0.35, known: 6,                         // off for somebody who has always tidied up; needs this much history
    apart: 240, come: 8,                           // seconds between two journeys; until help arrives
    out: { need: 3, more: 1.5, per: 25, calm: { each: 35, most: 1.5, slow: 150 }, talk: { each: 1, most: 3, gap: 4 }, help: { each: 1, most: 2 }, broke: 0.75, worst: 3 },
    // instead of the station: after a wrecked ward, or when `trips` journeys within `lately` seconds went both to the ward and the station. days: good ones, one more from `heavy` on, never past `most`
    unit: { trips: 3, lately: 5400, days: 3, heavy: 30, most: 7, things: 3, least: 45, slow: 330, broke: 4, pause: 14, hurry: 40 },
  },
  // people who have seen or heard an episode (js/game/react.js, crowd.js). base: for being there at all; mess: more by what was wrecked; often: more when it comes again within so many seconds; nobody: what counts when no one was about; relief: of the mess that is put right
  // half: seconds of play until half forgotten; share: how much of the feeling in a place everybody has; worried, angry, call: from when on; paid: what is left after a call; apart: seconds between two journeys
  // fair: seconds between the words and the journey, longer by `tidy` for each thing put right, up to `most`; hard: the same after a night that would have led there at once; mercy: seconds until somebody can be talked round again; heard: metres
  react: {
    half: 1500, base: 0.62, mess: { per: 16, most: 0.7 }, often: { each: 0.06, most: 0.3, within: 600 }, nobody: 0.12, relief: 0.3, share: 0.7,
    worried: 1.7, angry: 5.2, call: { home: 9, ward: 10.2, park: 9.6, road: 9.6 }, paid: 0.35, apart: 900,
    temper: { mum: 1.1, dad: 0.95, nurse: 0.95, doctor: 0.8, frank: 1.15, visitor: 1.05, priya: 1.1, gardener: 0.9, kel: 1, jo: 1 },
    fair: 34, tidy: 4, most: 70, hard: 12, mercy: 2700, see: 13, heard: 26, hold: [0, 11, 22, 34],
    // who comes then (js/game/party.js). from: metres of path away when first seen outdoors; wait, short: seconds until they offer an arm, at home and elsewhere; led: seconds on the way to the door; step: how near to it is near
    walkers: { bush: 0.65, two: 0.5, away: 13, apart: 5.5 },      // how often somebody walks in the bush, how often two; where they are when he comes, and how far off they stay
    party: { from: [15, 26], wait: 45, short: 7, led: 16, step: 1.5 },
  },
  // what is on once the story is told (js/game/happen.js), seconds of play: before the very first; pause: between the end of one and the next; wait: until one that nobody has touched gives way to another; keep: how long a moved thing is left alone at a time; miss: until one that is on somewhere else, and that nobody knows of, gives way to one where the hero is; heard: the same when somebody at home has only spoken of it
  happen: { first: 240, pause: [360, 540], wait: 1500, keep: 600, miss: 240, heard: 600 },
  // from which overall level on the first page of the book sends the hero to somebody (js/game/next.js)
  next: { hose: 4, swan: 6, station: 8, log: 10, unit: 11, foreman: 13, lord: 17 },
  // small things to find after a fight (js/game/happenings/lost.js), seconds of play: before the first; from one to the next; until one left lying turns up somewhere else
  lost: { first: 20, pause: [120, 180], gone: 240 },
  // the band: seconds from the last one who joins to the evening itself
  band: { ready: 60 },
  // the complaint after the concert (js/game/happenings/complaint.js), seconds of play: until the first lantern may go out, from one to the next, and until one goes without being looked at
  complaint: { first: 90, every: 150, grace: 50 },
  zoom: 0.36,                        // how near the third-person view comes for a fight (0 near, 1 far)
  tilt: -0.10,                       // and how much lower it looks from, in radians
};
// The unfinished flats (js/places/site), z from the middle of each floor: ground -16.6, first 0, top 16.6
TUNE.thin.at.site = [[-4.4, -13.4], [1.2, -15.0], [5.4, -18.9], [-5.6, -1.4], [0.4, 2.6], [5.0, 0.2], [2.4, 18.4], [-4.0, 13.6], [-3.6, 19.0]];
TUNE.camps.site = [
  { id: 'gate', x: -4.6, z: -14.6, round: 6.5, n: [2, 3], level: [6, 8], lean: 0.2, late: [3, 4] }, { id: 'store', x: 5.9, z: -14.6, round: 6, n: [2, 2], level: [6, 9], lean: 1.6, late: [2, 3] },
  { id: 'drums', x: -4.6, z: -2.2, round: 6.5, n: [2, 3], level: [7, 9], lean: 1.2, late: [2, 3] }, { id: 'doors', x: 0.9, z: 3.0, round: 6, n: [2, 2], level: [7, 10], lean: 2.4, late: [2, 2] },
  { id: 'bars', x: 2.6, z: 19.4, round: 8, n: [2, 3], level: [8, 11], lean: 2.2, late: [2, 3] }, { id: 'rim', x: 5.4, z: 14.4, round: 7, n: [2, 2], level: [8, 12], lean: 3.2, late: [2, 2] }];
TUNE.meet.site = { start: 2, each: 7, most: 3, order: [] };
TUNE.react.call.site = 9.6;
TUNE.react.temper.nev = 0.8;
TUNE.after.never.site = ['ward', 'station'];
TUNE.dire.boss.lord = 17;
TUNE.dire.boss.harbour = 23;
// Merv's crate (js/game/shop.js). every: seconds of play until there are other finds in it; finds: how many; times: what one costs, in sale values at Gathering 2 (99 levels bring at most 2.94, so nobody can buy cheaper than he sells);
// tiers: from which overall level on how rare they may be (js/game/bag.js, RARITY). goods: price, and how many one can have. cordial: share of full health; dock: seconds without venom; posy: what is left of the crossness at home
TUNE.shop = {
  every: 1200, finds: 4, times: 4, tiers: [[1, 0], [4, 1], [8, 2], [13, 3], [18, 4]],
  goods: { cordial: { price: 30, most: 5, heal: 0.6 }, dock: { price: 20, most: 3, time: 180 }, posy: { price: 50, most: 1, left: 0.45 }, flask: { price: 450, most: 1 }, hook: { price: 1100, most: 1 } },
};
// What three skills learn by doing, beside what a spell teaches by itself (js/game/fight.js, index.js). Experience.
// hop, shield: Warding, for each point of a blow that was hopped away from in time, or that the bubble took; step: for a blow stepped away from; most: no creature teaches more of it than this share of its strength, or one could stand there for ever
// cold: Frostcraft, share of the strength of somebody beaten within `still` seconds of being struck by frost. tidy: Mending, for a thing of 40 points put right by hand; heal: for each point given back, `hurt`: the same when it began below `low` of full health, once for every creature beaten
TUNE.teach = { hop: 3, shield: 3.5, step: 8, most: 0.45, cold: 0.2, still: 6, tidy: 13, heal: 1.1, hurt: 2.6, low: 0.4 };

// Berth Nine. The pier mouth eases the hero in, the outer moorings are harder.
TUNE.thin.at.docks = [[0,6],[-9,1.5],[10,-3],[0,-5.8]];
TUNE.meet.docks = {start:2,each:7,most:4,order:[]};
TUNE.camps.docks = [
  {id:'gate',x:0,z:6,reach:5,round:8,n:[2,2],level:[9,11],late:[2,2],lean:1},
  {id:'west',x:-10,z:1,reach:7,round:8,n:[2,3],level:[10,12],late:[2,3],lean:2},
  {id:'east',x:10,z:1,reach:7,round:8,n:[2,3],level:[11,13],late:[2,3],lean:3},
  {id:'apron',x:0,z:-7,reach:8,round:11,n:[2,3],level:[12,14],late:[3,4],lean:4},
];
TUNE.react.call.docks=9.6;
TUNE.after.never.docks=['ward','station'];

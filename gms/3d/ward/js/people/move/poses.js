// Arm and hand shapes. A hand is [out, up, forward] in metres from its own shoulder on a body 1.61 m tall; dir = where the fingers go, face = where the palm looks,
// clav = shoulder [up, forward], pole = where the elbow goes, hand = name of a finger shape. "out" is away from the body, so one entry serves both arms.
export const HANDS = {        // per finger: knuckle, middle, tip (radians), index to little; thumb: across the palm, middle, tip; at: where the thumb goes instead (along the fingers, to the index side, into the palm); close: 1 = fingers side by side
  relaxed: { f: [[-0.24, 0.12, 0.07], [-0.20, 0.17, 0.10], [-0.15, 0.22, 0.12], [-0.09, 0.26, 0.14]], t: [0, 0.06, 0.10], at: [0.88, 0.42, 0.22], close: 0.9 },
  // standing and walking: long loose fingers, each a little more bent than the one before, or a fist that is not quite closed
  loose:   { f: [[-0.46, 0.08, 0.06], [-0.43, 0.13, 0.09], [-0.38, 0.17, 0.11], [-0.32, 0.20, 0.13]], t: [0, 0.06, 0.10], at: [0.93, 0.32, 0.16], close: 1 },
  fist:    { f: [[1.00, 1.45, 0.85], [1.06, 1.50, 0.85], [1.10, 1.50, 0.85], [1.12, 1.50, 0.85]], t: [0, 0.10, 0.10], at: [0.82, 0.08, 0.40], over: [0.75, 0.70], close: 1 },
  open:    { f: [[-0.30, 0.06, 0.04], [-0.27, 0.09, 0.05], [-0.22, 0.13, 0.07], [-0.16, 0.17, 0.09]], t: [0, 0.04, 0.05], at: [0.82, 0.55, 0.12], close: 0.8 },
  flat:    { f: [[-0.36, 0.06, 0.04], [-0.35, 0.07, 0.04], [-0.33, 0.09, 0.05], [-0.30, 0.11, 0.06]], t: [0, 0.05, 0.05], at: [0.93, 0.34, 0.12], close: 1 },
  point:   { f: [[0.02, 0.16, 0.10], [0.34, 0.52, 0.30], [0.50, 0.66, 0.36], [0.58, 0.72, 0.38]], t: [0.16, 0.12, 0.15] },
  // knuckles count from the hand as it was made, half bent: a flat hand needs less than nothing
  lying:   { f: [[-0.52, -0.08, 0.00], [-0.52, -0.06, 0.00], [-0.50, -0.04, 0.02], [-0.46, -0.02, 0.03]], t: [0, 0.02, 0.08], at: [0.93, 0.35, 0.08], close: 1 },
  cupped:  { f: [[-0.38, 0.03, 0.05], [-0.36, 0.05, 0.06], [-0.33, 0.08, 0.08], [-0.29, 0.11, 0.10]], t: [0, 0.06, 0.10], at: [0.92, 0.34, 0.18], close: 1 },
  clasp:   { f: [[0.02, 0.42, 0.22], [0.05, 0.44, 0.24], [0.08, 0.46, 0.25], [0.12, 0.48, 0.26]], t: [0, 0.10, 0.10], at: [0.86, 0.30, 0.42], close: 1 },
};
const DOWN = [0.30, -1, -0.45];
// rests. l and r may differ: two hands never do the same thing
export const RESTS = {
  sides: null,
  folded: {
    l: { at: [-0.075, -0.415, 0.150], dir: [-0.92, -0.42, 0.10], face: [-0.15, 0.1, -1], hand: 'clasp', pole: [0.75, -0.55, -0.55], clav: [0, 0.03] },
    r: { at: [-0.055, -0.390, 0.185], dir: [-0.93, -0.36, 0.02], face: [-0.10, -0.1, -1], hand: 'clasp', pole: [0.75, -0.55, -0.55], clav: [0, 0.03] } },
};
// hands of somebody who sits. on: which thigh; t: how far from hip to knee; at = [out, up, forward] from the top of the thigh there; out, dir, face and pole as above
const LOW = [0.75, -0.55, -0.6];
export const SEATED = {
  // women: a hand on each thigh, near the knee, knees a little apart. The others are for men
  even:   { l: { on: 'l', t: 0.66, at: [-0.012, 0, -0.045], dir: [-0.22, -0.14, 0.96], face: [0.12, -1, -0.10], hand: 'lying', pole: LOW }, r: { on: 'r', t: 0.58, at: [-0.012, 0, -0.045], dir: [-0.22, -0.14, 0.96], face: [0.12, -1, -0.10], hand: 'lying', pole: LOW } },
  thighs: { l: { on: 'l', t: 0.60, at: [-0.008, -0.014, -0.045], dir: [-0.16, -0.07, 0.98], face: [0.10, -1, -0.05], hand: 'lying', pole: LOW }, r: { on: 'r', t: 0.50, at: [-0.014, -0.012, -0.045], dir: [-0.30, -0.06, 0.95], face: [0.10, -1, -0.05], hand: 'cupped', pole: LOW } },
  lap:    { l: { on: 'l', t: 0.52, at: [-0.050, -0.018, -0.030], dir: [-0.80, -0.06, 0.60], face: [0.04, -1, -0.04], hand: 'lying', pole: LOW }, r: { on: 'r', t: 0.55, at: [-0.052, 0.008, -0.020], dir: [-0.84, -0.05, 0.54], face: [0.04, -1, -0.04], hand: 'cupped', over: true, pole: LOW } },
  wrist:  { l: { on: 'l', t: 0.58, at: [-0.018, -0.014, -0.045], dir: [-0.42, -0.07, 0.90], face: [0.08, -1, -0.05], hand: 'cupped', pole: LOW }, r: { on: 'r', t: 0.50, at: [-0.066, 0.002, -0.020], dir: [-0.90, -0.02, 0.44], face: [0.04, -1, -0.04], hand: 'cupped', over: true, pole: LOW } },
  apart:  { l: { on: 'l', t: 0.48, at: [0.004, -0.012, -0.045], dir: [-0.24, -0.06, 0.97], face: [-0.10, -1, -0.05], hand: 'cupped', pole: LOW }, r: { on: 'r', t: 0.64, at: [-0.002, -0.014, -0.045], dir: [-0.12, -0.08, 0.98], face: [0.10, -1, -0.05], hand: 'lying', pole: LOW } },
};
// arms: on the arm rests; push: hands near the knees, to get up; knees, clasp: on the ground, forearms on the knees; prop: one hand on the ground behind; lift: both, to get up from there
{ const T = SEATED.thighs, W = SEATED.wrist, REST = { on: 'arms', at: [0, 0, 0], dir: [-0.06, -0.10, 1], face: [0.06, -1, -0.05], hand: 'cupped', pole: [0.8, -0.4, -0.8] };
  SEATED.arms = { l: REST, r: { ...REST, at: [0.004, 0, -0.05], dir: [-0.12, -0.12, 1] } }; SEATED.arm = { l: REST, r: W.r };
  SEATED.push = { l: { ...T.l, t: 0.82, dir: [-0.10, -0.25, 0.96], hand: 'cupped', pole: [0.9, -0.2, -0.6] }, r: { ...T.r, t: 0.78, dir: [-0.16, -0.25, 0.95], pole: [0.9, -0.2, -0.6] } };
  const K = { on: 'knee', at: [-0.10, 0.02, 0.10], dir: [-0.45, -0.75, 0.55], face: [-0.5, -0.5, -0.6], hand: 'relaxed', pole: [0.8, -0.5, -0.4] };
  SEATED.knees = { l: K, r: { ...K, at: [-0.085, 0.035, 0.075], dir: [-0.55, -0.70, 0.45] } };
  SEATED.clasp = { l: { ...K, at: [-0.165, 0.00, 0.085], dir: [-0.85, -0.35, 0.40], face: [-0.2, -0.3, -1], hand: 'clasp' }, r: { ...K, at: [-0.150, 0.025, 0.110], dir: [-0.88, -0.30, 0.30], face: [-0.2, -0.3, -1], hand: 'clasp' } };
  SEATED.prop = { l: { ...K, at: [0.01, -0.07, 0.075], dir: [-0.40, -0.90, 0.10], face: [-0.1, -0.1, -1], hand: 'cupped', pole: [0.9, -0.3, -0.2] }, r: { on: 'ground', at: [0.34, 0.045, -0.44], dir: [0.70, -0.10, -0.40], face: [0, -1, 0], hand: 'lying', pole: [0.8, 0, -0.9] } };
  SEATED.lift = { l: { ...SEATED.prop.r, at: [0.33, 0.045, -0.30], dir: [0.55, -0.10, 0.50] }, r: SEATED.prop.r }; }
// hands of somebody who lies on the back, feet forward. on: bed (beside the hip) or belly; at = [out, up, toward the feet]
const WIDE = [0.55, -1, 0], FLAT = [1, -0.42, 0];      // the elbow goes down to the mattress
export const LYING = {
  belly: { l: { on: 'bed', at: [0, 0, 0], dir: [0.10, -0.10, 1], face: [-0.25, -1, 0], hand: 'lying', pole: FLAT }, r: { on: 'belly', at: [0.085, 0, -0.20], dir: [-0.93, -0.10, 0.32], face: [0, -1, 0.05], hand: 'cupped', pole: WIDE } },
  both:  { l: { on: 'belly', at: [0.095, 0, -0.17], dir: [-0.92, -0.06, 0.34], face: [0, -1, 0.05], hand: 'lying', pole: WIDE }, r: { on: 'belly', at: [0.080, 0.020, -0.215], dir: [-0.95, -0.08, 0.26], face: [0, -1, 0.05], hand: 'cupped', pole: WIDE } },
  sides: { l: { on: 'bed', at: [0.010, 0, 0.01], dir: [0.10, -0.10, 1], face: [-0.40, -0.9, 0], hand: 'cupped', pole: FLAT }, r: { on: 'bed', at: [0, 0, -0.03], dir: [0.14, -0.10, 1], face: [-0.25, -1, 0], hand: 'lying', pole: FLAT } },
  low:   { l: { on: 'belly', at: [0.100, -0.004, -0.13], dir: [-0.86, -0.08, 0.48], face: [0, -1, 0.05], hand: 'cupped', pole: WIDE }, r: { on: 'bed', at: [0.004, 0, 0], dir: [0.08, -0.10, 1], face: [-0.30, -1, 0], hand: 'cupped', pole: FLAT } },
};
// a gesture is made ready (prep), falls on the word (stroke), is held a little lower and looser (hold), and goes back to the rest
// time: seconds of prep and of stroke; keep: seconds held; body: [chest pitch, yaw, roll, head pitch, yaw, roll], yaw and roll toward the hand that moves
export const GESTURES = {
  palm: { hands: 1, time: [0.46, 0.34], keep: 0.75, body: [0.02, -0.03, 0, 0.02, 0, 0.05],
    prep:   { at: [-0.035, -0.255, 0.205], dir: [-0.30, 0.16, 1], face: [-1, -0.15, 0.1], hand: 'relaxed', clav: [0.015, 0.02], pole: DOWN },
    stroke: { at: [0.050, -0.290, 0.300], dir: [0.18, -0.02, 1], face: [-0.62, 0.78, 0.05], hand: 'open', clav: [0.01, 0.07], pole: DOWN },
    hold:   { at: [0.055, -0.310, 0.285], dir: [0.24, -0.10, 1], face: [-0.66, 0.72, 0.05], hand: 'open', clav: [0, 0.06], pole: DOWN } },
  offer: { hands: 2, time: [0.50, 0.38], keep: 1.3, body: [0.05, 0, 0, 0.04, 0, 0.03],
    prep:   { at: [-0.03, -0.29, 0.19], dir: [-0.25, 0.05, 1], face: [-1, 0.05, 0.1], hand: 'relaxed', clav: [0.01, 0.02], pole: DOWN },
    stroke: { at: [0.005, -0.300, 0.300], dir: [0.02, -0.08, 1], face: [-0.40, 0.90, 0.05], hand: 'open', clav: [0, 0.08], pole: DOWN },
    hold:   { at: [0.010, -0.320, 0.285], dir: [0.06, -0.14, 1], face: [-0.44, 0.88, 0.05], hand: 'open', clav: [0, 0.07], pole: DOWN } },
  shrug: { hands: 2, time: [0.34, 0.30], keep: 0.42, body: [-0.015, 0, 0.01, -0.02, 0, 0.12],
    prep:   { at: [0.00, -0.375, 0.135], dir: [-0.10, -0.45, 1], face: [-1, 0.1, 0], hand: 'relaxed', clav: [0.03, 0], pole: DOWN },
    stroke: { at: [0.055, -0.350, 0.195], dir: [0.36, -0.30, 1], face: [-0.50, 0.85, 0.2], hand: 'open', clav: [0.17, 0.03], pole: [0.5, -1, -0.5] },
    hold:   { at: [0.048, -0.365, 0.190], dir: [0.32, -0.36, 1], face: [-0.55, 0.80, 0.2], hand: 'open', clav: [0.10, 0.02], pole: [0.5, -1, -0.5] } },
  chest: { hands: 1, time: [0.42, 0.36], keep: 0.85, body: [0.015, 0.02, 0, 0.05, 0, 0.05],
    prep:   { at: [-0.010, -0.245, 0.215], dir: [-0.75, 0.40, 0.45], face: [-0.5, -0.1, -1], hand: 'relaxed', clav: [0.02, 0.04], pole: [0.75, -0.8, -0.2] },
    stroke: { at: [-0.045, -0.135, 0.192], dir: [-0.90, 0.38, -0.10], face: [-0.15, 0.02, -1], hand: 'flat', clav: [0.02, 0.06], pole: [0.8, -0.75, -0.1] },
    hold:   { at: [-0.042, -0.143, 0.190], dir: [-0.90, 0.35, -0.10], face: [-0.15, 0.02, -1], hand: 'flat', clav: [0.01, 0.06], pole: [0.8, -0.78, -0.1] } },
  calm: { hands: 1, time: [0.44, 0.40], keep: 0.60, body: [0.03, 0, 0, 0.05, 0, 0.03],
    prep:   { at: [-0.010, -0.170, 0.255], dir: [-0.12, 0.30, 1], face: [-0.15, -1, 0.35], hand: 'relaxed', clav: [0.03, 0.05], pole: [0.55, -1, -0.3] },
    stroke: { at: [0.005, -0.275, 0.285], dir: [-0.06, 0.12, 1], face: [-0.12, -1, 0.12], hand: 'open', clav: [0, 0.06], pole: [0.5, -1, -0.35] },
    hold:   { at: [0.005, -0.285, 0.280], dir: [-0.04, 0.04, 1], face: [-0.15, -1, 0.05], hand: 'open', clav: [0, 0.05], pole: [0.5, -1, -0.35] } },
  // not for words: a fright, a hand that will not come away from the mouth, a telephone. keep comes from whoever asks (js/game/crowd.js)
  start: { hands: 2, time: [0.10, 0.14], keep: 0.95, body: [-0.10, 0, 0, -0.08, 0, 0],
    prep:   { at: [-0.02, -0.20, 0.20], dir: [-0.15, 0.75, 0.7], face: [-0.5, -0.2, 0.9], hand: 'relaxed', clav: [0.06, 0.02], pole: DOWN },
    stroke: { at: [0.010, -0.055, 0.265], dir: [-0.10, 1, 0.12], face: [-0.20, 0.05, 1], hand: 'open', clav: [0.15, 0.03], pole: [0.45, -1, -0.2] },
    hold:   { at: [0.000, -0.100, 0.250], dir: [-0.12, 1, 0.15], face: [-0.25, 0.05, 1], hand: 'open', clav: [0.10, 0.03], pole: [0.40, -1, -0.2] } },
  mouth: { hands: 1, time: [0.40, 0.42], keep: 90, body: [0.05, 0, 0, 0.12, 0, 0.06],
    prep:   { at: [-0.05, -0.16, 0.21], dir: [-0.55, 0.75, 0.2], face: [-0.5, -0.1, -1], hand: 'relaxed', clav: [0.03, 0.04], pole: [0.5, -1, -0.1] },
    stroke: { at: [-0.118, 0.052, 0.165], dir: [-0.55, 0.85, -0.10], face: [-0.35, 0.05, -1], hand: 'flat', clav: [0.05, 0.06], pole: [0.45, -1, 0] },
    hold:   { at: [-0.118, 0.046, 0.162], dir: [-0.55, 0.85, -0.10], face: [-0.35, 0.05, -1], hand: 'flat', clav: [0.04, 0.06], pole: [0.45, -1, 0] } },
  ear: { hands: 1, time: [0.40, 0.42], keep: 90, body: [0.01, 0, 0, 0.03, 0, 0.07],
    prep:   { at: [0.02, -0.14, 0.19], dir: [-0.15, 0.9, 0.4], face: [-1, 0, 0], hand: 'cupped', clav: [0.03, 0.02], pole: [0.5, -1, -0.1] },
    stroke: { at: [-0.050, 0.070, 0.022], dir: [-0.22, 1, -0.02], face: [-1, 0, -0.1], hand: 'cupped', clav: [0.05, 0.02], pole: [0.55, -1, 0.1] },
    hold:   { at: [-0.050, 0.065, 0.022], dir: [-0.22, 1, -0.02], face: [-1, 0, -0.1], hand: 'cupped', clav: [0.04, 0.02], pole: [0.55, -1, 0.1] } },
  // to the side, for something or somebody over there; the finger is not quite straight and the elbow stays low
  point: { hands: 1, time: [0.44, 0.34], keep: 0.55, body: [0, 0.10, 0, 0, 0.30, 0], glance: true,
    prep:   { at: [0.020, -0.225, 0.200], dir: [0.10, 0.55, 0.9], face: [-0.8, -0.3, 0.2], hand: 'relaxed', clav: [0.02, 0.02], pole: DOWN },
    stroke: { at: [0.165, -0.195, 0.235], dir: [0.90, 0.20, 0.50], face: [-0.35, -0.75, 0.6], hand: 'point', clav: [0.04, 0.02], pole: [0.3, -1, -0.5] },
    hold:   { at: [0.150, -0.215, 0.230], dir: [0.90, 0.10, 0.55], face: [-0.30, -0.80, 0.6], hand: 'point', clav: [0.03, 0.02], pole: [0.3, -1, -0.5] } },
};

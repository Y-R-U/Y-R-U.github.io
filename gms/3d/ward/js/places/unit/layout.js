// What stands where. Same style as js/places/home/layout.js. `on` = wall it hangs on (hides with it). place: whose floor it is, for js/game/harm.js.
import { GLASS, RUN, TREE, roomAt } from './plan.js';
const P = Math.PI, E = P / 2, count = {}, list = [], AREA = { garden: 'unitgarden', quiet: 'unitquiet' };
const put = (type, x, z, rot = 0, variant = 1, more = {}) => { count[type] = (count[type] || 0) + 1; list.push({ type, bay: count[type], x, z, rot, variant, place: AREA[roomAt(x, z)] || 'unit', ...more }); };

// lounge: sofas round a low table by the big window, the piano, the shelf of games
put('oaksofa', -2.78, -4.78, 0, 1); put('oaksofa', -4.68, -3.15, E, 2); put('oakchair', -2.0, -2.35, P + 0.55, 1); put('oakchair', -3.35, -1.75, P, 2); put('roundtable', -3.05, -3.4); put('jigsaw', -3.05, -3.4, 0.35);
put('gameshelf', -2.55, -6.0, 0); put('paperlamp', -4.88, -2.1); put('houseplant', -4.76, -1.52, 0, 1); put('houseplant', -1.72, -1.5, 1, 2);
put('oldpiano', -4.82, -5.4, E); put('pianostool', -4.18, -5.4); put('guitarstand', -1.42, -4.72, -0.5);
put('linen', -3.3, -1.2, P, 1, { on: 's' }); put('linen', 2.35, -1.2, P, 2, { on: 's' }); put('canvas', -4.3, -6.2, 0, 1, { on: 'm' }); put('canvas', -5.14, -3.1, E, 2, { on: 'i1' }); put('canvas', 3.9, -4.35, -E, 3, { on: 'i2' });
// the kitchen corner and the breakfast table
put('birchunit', 1.55, -5.9, 0, 1); put('birchunit', 2.6, -5.9, 0, 3); put('birchunit', 3.6, -4.95, -E, 2); put('fridge', 3.55, -5.8, -E * 0); put('kettle', 1.4, -5.86, 0.3); put('toaster', 1.82, -5.88); put('mugrail', 2.2, -6.2, 0, 1, { on: 'm' }); put('kitchenbin', 0.88, -5.98);
put('longtable', 2.25, -2.85); put('breakfast', 2.25, -2.85); put('fruitbowl', 1.55, -2.85); put('plychair', 1.7, -3.55, 0, 1); put('plychair', 2.75, -3.55, 0.08, 2); put('plychair', 1.72, -2.12, P, 3); put('plychair', 2.76, -2.12, P - 0.1, 1); put('plychair', 3.5, -2.85, -E, 2);
// the hero's room
put('pinebed', -8.4, -5.05, 0); put('bedside', -7.55, -5.9); put('readinglamp', -7.55, -5.92); put('writingdesk', -6.0, -1.6 + 0.02, P); put('plychair', -6.05, -2.22, 0, 3); put('openwardrobe', -5.58, -3.6, -E); put('houseplant', -8.65, -1.6, 2, 2); put('linen', -7.15, -1.2, P, 3, { on: 's' }); put('canvas', -9, -3.0, E, 4, { on: 'w' });
// art room
put('arttable', 6.3, -3.55); put('paintjars', 5.75, -3.7); put('paintjars', 6.95, -3.4, 0.8, 2); put('claypots', 6.35, -3.75, 0.2); [[5.6, -2.8, 0], [6.4, -2.82, 1], [7.2, -2.8, 2], [5.9, -4.35, 1], [6.9, -4.35, 2]].forEach(([x, z, v]) => put('workstool', x, z, v, 1 + v));
put('easel', 8.2, -2.2, -2.3, 1); put('easel', 4.75, -1.95, 2.5, 2); put('easel', 8.35, -4.75, -1.4, 3); put('clayshelf', 7.75, -5.98); put('pottersbench', 4.62, -5.55); put('paperroll', 6.4, -6.0); put('dryingline', 4.06, -4.6, E, 1, { on: 'i2' }); put('houseplant', 8.7, -1.55, 0, 1);
put('canvas', 6.65, -6.2, 0, 5, { on: 'm' }); put('canvas', 8.55, -6.2, 0, 6, { on: 'm' }); put('canvas', 9, -1.85, -E, 7, { on: 'e' }); put('canvas', 9, -5.55, -E, 8, { on: 'e' });
// corridor
put('dayboard', -2.6, -6.36, P, 1, { on: 'm' }); put('canvas', 2.0, -6.36, P, 9, { on: 'm' }); put('canvas', 3.7, -6.36, P, 10, { on: 'm' }); put('canvas', -4.0, -8.0, 0, 11, { on: 'k' }); put('canvas', 5.1, -8.0, 0, 12, { on: 'k' }); put('windowseat', -8.72, -7.18, E); put('bootrack', 7.4, -6.56, P); put('houseplant', 8.68, -6.62, 1, 1); put('roundclock', -1.36, -8.0, 0, 1, { on: 'k' });
// the nurses' corner: a counter without glass
put('welcomedesk', 1.0, -8.72, 0); put('laptop', 0.45, -8.75, P + 0.2); put('teatray', 1.6, -8.72, 0.1); put('wheelychair', 0.6, -9.45, 0.2); put('oakchair', -0.75, -10.75, 0.7, 3); put('oakchair', 2.3, -10.8, -0.7, 1); put('roundtable', 0.8, -10.85, 0, 2); put('draughts', 0.8, -10.85, 0.1, 1); put('pigeonholes', -1.14, -9.35, E); put('houseplant', 2.55, -8.55, 0, 2); put('canvas', 2.9, -9.7, -E, 13, { on: 'q3' });
// the quiet room
put('daybed', -7.7, -11.02); put('weightblanket', -7.7, -11.02); put('beanbag', -5.4, -10.75, 0, 1); put('beanbag', -7.7, -9.35, 1, 2); put('beanbag', -5.15, -9.55, 2, 3); put('glowlamp', -6.3, -11.1); put('softblock', -8.6, -8.55, 0.1, 1); put('softblock', -7.9, -8.5, -0.1, 2); put('softblock', -8.62, -9.15, E, 3);
// terrace
put('pergola', -3.2, 0.62); put('pergola', 2.5, 0.62); put('gardentable', -3.2, 0.7); [[-3.2, -0.12, 0], [-2.35, 0.7, -E], [-3.2, 1.52, P], [-4.05, 0.7, E]].forEach(([x, z, a]) => put('gardenchair', x, z, a + 0.08)); put('draughts', -3.44, 0.86, 0.5, 2);
put('tennistable', 6.85, 0.95); put('pot', -1.65, -0.68, 0, 1); put('pot', 0.9, -0.66, 1, 2); put('pot', 4.55, -0.62, 2, 3); put('pot', -1.2, 1.85, 3, 4); put('pot', 0.5, 1.8, 3, 5); put('pot', 4.4, 1.75, 1, 1); put('bench', 2.55, -0.52); put('hosereel', 8.3, -0.96, 0);
// borders
[[-8.4, 0.2, 5], [-7.3, 0.35, 3], [-2.6, 11.02, 5], [-0.9, 11.05, 1], [0.2, 11.0, 3], [3.1, 11.02, 5], [4.4, 11.05, 4]].forEach(([x, z, v]) => put('bush', x, z, x * 2, v));
// the vegetables, in rows, on time
[[-7.75, 3.9, 1], [-5.0, 3.9, 2], [-7.75, 6.0, 3], [-5.0, 6.0, 4], [-7.75, 8.1, 5], [-5.0, 8.1, 6]].forEach(([x, z, v]) => put('vegbed', x, z, 0, v)); put('waterbutt', -8.6, 10.95); put('compost', -7.4, 10.85); put('gardentools', -5.9, 11.3, P); put('barrow', -4.35, 10.0, 0.5); put('wateringcan', -6.3, 5.0, 0.6);
// the lawn, the tree, the birds
put('tree', TREE[0], TREE[1]); put('oaklog', -2.2, 8.9, 0, 1); put('oaklog', -1.1, 9.6, 1, 2); put('oaklog', -2.5, 5.0, 2, 1); put('boulder', 3.7, 4.2, 0.4); put('birdtable', -1.9, 3.1); put('birdbath', 0.9, 9.9); put('bench', 3.85, 9.6, -E - 0.5);
// hens, tomatoes
put('henhouse', 8.05, 3.45, -E * 0); [[6.4, RUN[1], 0], [5.6, 3.6, E], [5.6, 5.8, E], [6.45, 6.62, P], [8.12, 6.62, P]].forEach(([x, z, a]) => put('henfence', x, z, a)); put('feeder', 6.9, 5.2);
put('glasshouse', GLASS.x, GLASS.z, P); put('staging', 8.32, 9.65, 0, 1); put('pot', 6.35, 8.75, 0, 4); put('pot', 6.4, 10.75, 0, 1);

export const PLACEMENTS = list;
export const WALL_MOUNTED = new Set(['linen', 'canvas', 'mugrail', 'dryingline', 'dayboard', 'roundclock', 'hosereel']);
// After somebody's bad morning in the lounge: [id, step, direction x, z]
export const AFTERMATH = [
  ['oaksofa1', 2, 0, 1], ['oakchair1', 2, 1, 0], ['roundtable1', 2, 1, 0], ['gameshelf1', 2, 0, 1], ['paperlamp1', 3, 1, 0], ['houseplant2', 3, -1, 0], ['oldpiano1', 1, 1, 0], ['guitarstand1', 1, 0, 1], ['linen1', 2, 1, 0], ['canvas1', 2, 1, 0], ['canvas3', 3, -1, 0],
  ['longtable1', 1, 0, 1], ['breakfast1', 3, 0, 1], ['plychair1', 2, 0, -1], ['plychair2', 3, 1, -1], ['plychair4', 2, 1, 1], ['fridge1', 1, 0, 1], ['kettle1', 2, 1, 0], ['mugrail1', 2, 1, 0], ['kitchenbin1', 2, -1, 0],
  ['easel2', 3, 1, 1], ['paintjars1', 3, 0, 1], ['workstool1', 2, 1, 0], ['claypots1', 2, 0, 1], ['clayshelf1', 1, 0, 1], ['dryingline1', 2, 1, 0], ['dayboard1', 1, 1, 0], ['bootrack1', 2, 0, -1], ['laptop1', 1, 1, 0], ['teatray1', 3, 0, 1], ['beanbag2', 1, 1, 0],
  ['tennistable1', 1, 1, 0], ['gardenchair3', 2, 0, 1], ['pot1', 3, 0, 1], ['bush4', 2, 0, -1], ['vegbed2', 2, 1, 0], ['wateringcan1', 2, 1, 0], ['henfence2', 2, -1, 0],
];

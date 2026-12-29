// What stands where. Same style as js/layout.js: origin on the floor, front +z, back -z, wall things have their wall plane at z = 0.
// `bay` only numbers things of one type, because the simulation names a thing type + bay. `on` = wall it hangs on (hides with it).
import { PATCH } from './plan.js';
const P = Math.PI, E = P / 2, count = {};
const list = [];
const put = (type, x, z, rot = 0, variant = 1, more = {}) => { count[type] = (count[type] || 0) + 1; list.push({ type, bay: count[type], x, z, rot, variant, place: z > -0.97 ? 'yard' : 'home', ...more }); };
const S = -1.2, N = -11.4, WW = -7.2, MID = -6.2, MIDN = -6.36;

// living room
put('sofa', -4.5, -2.75, P); put('coffeetable', -4.5, -4.2); put('tvunit', -4.5, -5.96); put('telly', -4.5, -5.92);
put('easychair', -6.38, -4.5, E - 0.3); put('lamptable', -6.2, -2.62); put('tablelamp', -6.2, -2.62, P);
put('bookcase', -2.42, -6.02); put('floorlamp', -6.86, -5.82); put('footstool', -2.35, -4.0, 0.25); put('houseplant', -0.55, -1.68);
put('drapes', -4.3, S, P, 1, { on: 's' }); put('drapes', WW, -3.8, E, 2, { on: 'w' });
put('picture', -6.15, MID, 0, 1, { on: 'mid' }); put('picture', -0.1, -5.6, -E, 2, { on: 'i1' }); put('picture', -0.1, -1.85, -E, 3, { on: 'i1' }); put('wallclock', -1.7, S, P, 1, { on: 's' });
// kitchen and dining
put('kitchenunit', 2.85, -1.5, P, 1); put('sinkunit', 4.3, -1.5, P); put('kitchenunit', 5.95, -1.5, P, 2); put('kitchenunit', 6.9, -1.5, P, 3);
put('kitchenunit', 6.9, -2.25, -E, 4); put('cooker', 6.9, -3.0, -E); put('kitchenunit', 6.9, -3.6, -E, 5); put('fridge', 6.85, -4.3, -E);
put('wallcab', 2.8, S, P, 1, { on: 's' }); put('wallcab', 5.9, S, P, 2, { on: 's' }); put('wallcab', 7.2, -2.25, -E, 1, { on: 'e' }); put('wallcab', 7.2, -3.6, -E, 3, { on: 'e' });
put('kettle', 2.75, -1.62, P); put('toaster', 6.05, -1.62, P);
put('diningtable', 3.05, -4.0); put('teaset', 2.75, -3.72); put('fruitbowl', 3.42, -4.05);
put('chair', 2.62, -4.68, 0, 1); put('chair', 3.48, -4.7, 0.1, 2); put('chair', 2.62, -3.32, P, 3); put('chair', 3.5, -3.3, P - 0.12, 4); put('chair', 1.95, -4.0, E, 5);
put('dresser', 4.6, -5.98); put('kitchenbin', 6.95, -5.0, -E); put('broom', 7.05, -5.6, -E);
put('corkboard', 0.06, -1.8, E, 1, { on: 'i1' }); put('picture', 2.6, MID, 0, 4, { on: 'mid' }); put('picture', 0.06, -5.6, E, 5, { on: 'i1' });
// hall
put('coats', 1.2, -8.85, -E, 1, { on: 'i3' }); put('shoerack', 1.03, -8.85, -E); put('console', -1.67, -9.5, E); put('hallmirror', -1.84, -9.5, E, 1, { on: 'i2' });
put('umbrellas', -1.6, -11.12); put('laundry', 0.85, -6.7, P); put('houseplant', 0.92, -11.1, 0, 2);
put('picture', -1.84, -8.35, E, 6, { on: 'i2' }); put('picture', -1.84, -10.6, E, 7, { on: 'i2' }); put('picture', 0.4, MIDN, P, 8, { on: 'mid' });
// bedroom
put('singlebed', -6.58, -10.34); put('lamptable', -5.72, -11.12, 0, 2); put('tablelamp', -5.72, -11.12, 0, 2); put('desk', -3.85, -11.07); put('deskchair', -3.8, -10.42, P + 0.4);
put('wardrobe', -6.55, -6.66, P); put('drawers', -5.3, -6.61, P); put('guitar', -2.4, -11.0, -0.5); put('bookcase', -2.18, -9.35, -E, 2);
put('drapes', WW, -8.6, E, 3, { on: 'w' }); put('poster', -4.75, N, 0, 1, { on: 'n' }); put('poster', -3.3, N, 0, 2, { on: 'n' }); put('poster', -2.0, -8.45, -E, 3, { on: 'i2' }); put('poster', -4.1, MIDN, P, 4, { on: 'mid' });
put('slipper', -5.72, -9.75, 0.15, 1); put('slipper', -5.55, -9.7, -0.2, 2); put('ball', -3.6, -7.0, 0, 2);
// patio
put('bbq', 6.72, 0.85, -E); put('gardentable', 3.9, 0.95, 0.2);
put('gardenchair', 3.05, 0.55, E - 0.4); put('gardenchair', 4.8, 1.25, -E - 0.2); put('gardenchair', 3.65, 1.85, P - 0.1); put('gardenchair', 4.2, 0.05, 0.25);
put('hosereel', 2.35, -0.96, 0, 1); put('gardentap', 2.86, -0.96); put('hosemess', 3.5, 4.5); put('wateringcan', -0.9, 1.35, 0.7);
[[0.1, -0.62, 1], [-0.42, -0.58, 4], [-0.95, -0.6, 2], [5.55, -0.6, 3], [6.05, -0.62, 1], [-1.25, 2.12, 5], [-0.5, 2.2, 1], [0.15, 2.22, 4], [2.6, 2.2, 2], [3.3, 2.24, 4], [5.5, 2.15, 3], [6.75, 2.1, 5], [-1.28, 0.55, 3], [-1.3, -0.2, 1]]
  .forEach(([x, z, v], i) => put('pot', x, z, i * 1.7, v));
// lawn, beds, shed
put('tree', -3.6, 5.4, 0.4); put('washing', 2.35, 7.1, 0.5); put('birdbath', 0.35, 5.35, 0.3); put('shed', 5.8, 10.0, P);
put('gardentools', 4.38, 9.6, -E); put('barrow', 3.55, 9.05, 0.5); put('bench', -4.6, 9.9, P); put('gnome', -5.95, 3.25, 1.2); put('ball', 1.0, 9.4, 0, 1);
[[-6.72, 0.9, 1], [-6.7, 2.05, 2], [-6.74, 3.95, 4], [-6.7, 5.05, 1], [-6.72, 6.25, 5], [-6.7, 7.4, 2], [-6.72, 8.65, 4], [-6.6, 10.5, 1], [-3.2, 10.92, 5], [-2.05, 10.95, 2], [-0.85, 10.92, 1], [0.4, 10.95, 4], [1.65, 10.92, 5], [2.85, 10.95, 1],
  [6.8, 3.55, 2], [6.78, 4.75, 5], [6.8, 5.95, 1], [6.78, 7.2, 4], [-5.4, -0.62, 3], [-4.3, -0.62, 3], [-3.2, -0.62, 3], [-1.0, 4.1, 2]]
  .forEach(([x, z, v], i) => put('bush', x, z, i * 2.1, v));
put('lawnpatch', PATCH[0], PATCH[1]);

export const PLACEMENTS = list;
export const WALL_MOUNTED = new Set(['drapes', 'picture', 'wallclock', 'wallcab', 'corkboard', 'coats', 'hallmirror', 'poster', 'hosereel', 'gardentap']);

// After the first episode, as a list of blows: [id, step, direction x, z, { x, z, rot } if it was carried off]. The fight went from the armchair
// through the kitchen, out of the back door, along the house and down the garden to the patch of lawn.
export const AFTERMATH = [
  ['slipper1', 1, 1, 0, { x: -3.0, z: -3.55, rot: 2.1 }], ['easychair1', 2, -0.4, -1], ['floorlamp1', 3, 1, 0.3], ['picture1', 3, 0, 1], ['coffeetable1', 3, 0.2, -1], ['telly1', 3, 0, 1], ['tvunit1', 2, 0, -1],
  ['sofa1', 2, 0, 1], ['lamptable1', 1, 1, 0], ['bookcase1', 2, 0, -1], ['footstool1', 2, 1, -0.2], ['picture2', 2, 0, 1], ['drapes1', 2, 1, 0],
  ['chair5', 3, 1, 0.3], ['teaset1', 3, 0, 1], ['chair3', 2, 0.6, 1], ['chair1', 1, 1, 0], ['fruitbowl1', 3, 0, 1], ['diningtable1', 1, 1, 0], ['kitchenbin1', 2, 0, 1], ['kitchenunit1', 2, 0, 1], ['kettle1', 3, 0, -1], ['sinkunit1', 1, 0, 1], ['corkboard1', 2, 1, 0],
  ['pot1', 3, -1, 0.4], ['pot2', 3, -1, 0.3], ['pot3', 2, -1, 1], ['wateringcan1', 2, -1, 0], ['gardenchair1', 2, 0.1, -1], ['pot14', 3, 0.3, 1], ['pot13', 2, 0, 1], ['pot6', 3, 0, 1], ['pot7', 1, 1, 0],
  ['bush22', 3, -0.4, 1], ['bush4', 2, -1, 0.2], ['bush5', 3, -1, 0.3], ['bush6', 3, -0.6, 1], ['bush7', 2, 0, 1], ['bush3', 1, -1, 0], ['bench1', 2, 0, 1], ['gnome1', 2, 0, 1], ['bush9', 2, 0.4, 1], ['bush10', 3, 0, 1],
  ['slipper2', 1, 0, 1, { x: -1.35, z: 6.55, rot: 0.7 }], ['broom1', 3, 0, 1, { x: -1.75, z: 7.75, rot: 0.9 }], ['lawnpatch1', 3, 0, 1],
];

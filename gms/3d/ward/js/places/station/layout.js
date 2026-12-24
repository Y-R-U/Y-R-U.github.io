// What stands where. Same style as js/places/home/layout.js. `on` = wall it hangs on (hides with it).
import { HOOP } from './plan.js';
const P = Math.PI, E = P / 2, count = {}, list = [];
const put = (type, x, z, rot = 0, variant = 1, more = {}) => { count[type] = (count[type] || 0) + 1; list.push({ type, bay: count[type], x, z, rot, variant, place: 'station', ...more }); };
export const DESK = 1.04, COUNTER = [-2.9, 5.42];       // top of the front counter and its middle

// waiting area
[[-5.9, 6.35], [-5.9, 6.9], [-5.9, 7.45]].forEach(([x, z], i) => put('plasticchair', x, z, E, 1 + i % 2)); [[-4.9, 10.2], [-4.34, 10.2], [-3.4, 10.2], [-2.84, 10.2]].forEach(([x, z], i) => put('plasticchair', x, z, P, 1 + i % 2));
put('lowtable', -4.4, 8.75, 0.05); put('papers', -4.55, 8.75, 0.3, 3); put('drinksmachine', -5.78, 9.1, E); put('watercooler', 0.95, 5.74); put('leafletrack', -5.75, 5.78); put('houseplant', 2.15, 10.1, 0, 2); put('houseplant', -1.72, 10.15, 1, 1); put('umbrellas', 0.85, 10.25);
put('noticeboard', 2.5, 7.2, -E, 1, { on: 'c2' }); put('framed', 2.5, 8.9, -E, 2, { on: 'c2' }); put('framed', -6.2, 6.9, E, 1, { on: 'w' }); put('framed', -5.45, 10.5, P, 3, { on: 's' }); put('stationclock', -0.35, 5.5, 0, 1, { on: 'm1' }); put('extinguisher', 2.3, 5.72);
// on the counter
put('bell', -2.2, 5.5, 0); put('biscuits', -3.55, 5.44, 0.2); put('papers', -4.25, 5.44, 0.1, 2); put('pot', 0.2, 5.76, 0, 4);
// office
put('officedesk', -2.9, 4.72, 0, 1); put('deskchair', -2.8, 4.02, 0.1); put('desklamp', -3.42, 4.62, 0, 1); put('computer', -2.3, 4.72, P + 0.15); put('mugs', -2.86, 4.9, 0.4); put('papers', -2.92, 4.6, P, 4);
put('officedesk', -5.75, 1.75, E, 2); put('deskchair', -5.05, 1.75, -E + 0.2); put('desklamp', -5.8, 1.25, E, 2); put('computer', -5.82, 2.0, E); put('deskphone', -5.55, 1.55, E); put('mugs', -5.5, 2.32, 1);
put('officedesk', -2.1, 0.98, 0, 3); put('deskchair', -2.2, 1.72, P + 0.3, 2); put('desklamp', -1.55, 0.92, 0, 3); put('computer', -2.35, 0.92); put('biscuits', -1.8, 1.1, 0, 2); put('deskphone', -2.72, 1.05);
put('filing', -3.75, 0.92); put('filing', -3.27, 0.92, 0, 2); put('filing', 0.28, 2.1, -E); put('filing', 0.28, 2.6, -E, 2); put('filing', 0.28, 3.1, -E, 3);
put('cupboard', -5.96, 4.6, E); put('printer', -5.96, 4.85, E); put('cupboard', -0.6, 0.84, 0, 2); put('radioset', -0.85, 0.82); put('mugs', -0.35, 0.84, 2, 3);
put('lockers', -0.05, 5.1, P); put('coatstand', -5.9, 3.55, 0.3); put('officebin', -1.98, 4.6); put('officebin', -5.9, 2.7); put('officebin', -1.18, 1.72); put('houseplant', -4.4, 0.95, 2, 1);
put('archivebox', -4.95, 5.12, 0.1); put('archivebox', -4.5, 5.1, 1.5, 2); put('archivebox', -1.35, 5.05, -0.15, 3); put('archivebox', 0.32, 1.45, -E, 2);
put('noticeboard', -4.05, 0.6, 0, 2, { on: 'm2' }); put('framed', -2.1, 0.6, 0, 6, { on: 'm2' }); put('noticeboard', 0.6, 2.6, -E, 3, { on: 'c1' }); put('stationclock', -0.85, 0.6, 0, 1, { on: 'm2' }); put('slats', -6.2, 3.1, E, 1, { on: 'w' }); put('slats', -3.9, 10.5, P, 2, { on: 's' });
// corridor
put('corridorbench', 1.0, 1.2, E); put('extinguisher', 0.92, 0.12); put('wallphone', 0.76, 2.3, E, 1, { on: 'c1' }); put('framed', 0.76, 0.85, E, 4, { on: 'c1' }); put('framed', 0.76, 1.55, E, 5, { on: 'c1' }); put('bucket', 2.24, -0.72, 0.2); put('archivebox', 1.0, -2.35, 0.1, 3); put('framed', 0.76, -1.85, E, 3, { on: 'c1' });
// interview room
put('talktable', -1.4, -1.15); put('plasticchair', -1.7, -0.42, P, 3); put('plasticchair', -1.0, -0.5, P - 0.06, 3); put('plasticchair', -1.4, -1.86, 0.1, 3); put('recorder', -0.98, -1.22, 0.1); put('mugs', -1.62, -1.05, 0.5, 2); put('papers', -1.4, -1.3, 0, 5); put('houseplant', -2.98, -2.28, 0, 2); put('officebin', -3.05, 0.15); put('framed', -3.3, -1.1, E, 5, { on: 'i1' }); put('plasticchair', -2.95, -0.75, E, 3); put('stationclock', -0.4, 0.44, P, 1, { on: 'm2' });
// cells
put('cellbench', 5.12, 4.95, P); put('cellblanket', 5.12, 4.95, P, 1); put('cellbench', 5.12, 0.09, 0); put('cellblanket', 5.12, 0.09, 0, 2);
// yard
put('hoop', HOOP[0], -10.5); put('ball', 1.25, -8.9, 0, 2); put('ball', 5.6, -4.1, 0, 2); put('yardbench', -5.8, -6.2, E); put('yardbench', -3.2, -10.12);
put('wheeliebin', -5.8, -3.35, 0.1, 1); put('wheeliebin', -5.1, -3.32, -0.05, 2); put('wheeliebin', -4.4, -3.35, 0.05, 1); [[-0.8, -5.6], [-0.8, -7.0], [-0.75, -8.4], [-0.8, -9.8], [5.8, -9.9], [5.85, -9.3]].forEach(([x, z], i) => put('cone', x, z, i));
put('pallet', 5.4, -7.2, E); put('pallet', 5.4, -5.95, E + 0.1, 2); [[0.6, -3.15, 1], [2.75, -3.12, 2], [3.3, -3.15, 4], [3.85, -3.1, 3]].forEach(([x, z, v], i) => put('pot', x, z, i * 1.7, v)); put('bucket', 4.8, -3.2, 1.2);

export const PLACEMENTS = list;
export const WALL_MOUNTED = new Set(['noticeboard', 'framed', 'stationclock', 'wallphone', 'slats', 'hoop']);
// After somebody has had a bad quarter of an hour in the office: [id, step, direction x, z]
export const AFTERMATH = [
  ['drinksmachine1', 2, 1, 0], ['lowtable1', 2, 0, 1], ['plasticchair1', 2, 1, 0], ['plasticchair2', 1, 1, 0], ['plasticchair5', 3, 0, -1], ['watercooler1', 3, 0, 1], ['leafletrack1', 3, 1, 0.4], ['noticeboard1', 2, -1, 0], ['framed1', 3, 1, 0], ['houseplant2', 2, 0, -1],
  ['officedesk1', 1, 0, -1], ['deskchair1', 2, 0, -1], ['desklamp1', 2, 1, 0], ['computer1', 3, 0, 1], ['papers3', 3, 0, 1], ['officedesk3', 1, 0, 1], ['filing1', 1, 0, 1], ['filing4', 1, -1, 0], ['archivebox1', 3, 1, 0], ['archivebox3', 2, -1, 0], ['printer1', 3, 1, 0], ['coatstand1', 2, 1, 0], ['noticeboard2', 3, 0, 1], ['officebin1', 2, 1, 0],
  ['corridorbench1', 1, 1, 0], ['extinguisher2', 2, 1, 0], ['wallphone1', 2, 1, 0], ['bucket1', 1, -1, 0], ['talktable1', 1, 0, 1], ['recorder1', 2, 0, 1], ['cellblanket1', 2, -1, 0], ['wheeliebin2', 3, 0, -1], ['cone2', 2, 1, 0], ['pot4', 3, 0, -1], ['yardbench1', 2, 1, 0], ['hoop1', 1, 0, 1],
];

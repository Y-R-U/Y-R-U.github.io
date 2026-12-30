// What stands where, floor by floor; z is counted from the middle of a floor. Same style as js/places/station/layout.js. `on` = wall it hangs on (hides with it).
import { C, SEAT } from './plan.js';
const P = Math.PI, E = P / 2, count = {}, list = []; let floor = 0;
const put = (type, x, v, rot = 0, variant = 1, more = {}) => { count[type] = (count[type] || 0) + 1; list.push({ type, bay: count[type], x, z: C[floor] + v, rot, variant, place: 'site', ...more }); };

// ground floor: lunch corner, bags and machines, office, store
put('trestle', -5.5, -4.45, 0.04); put('plasticchair', -6.9, -4.35, E - 0.1, 1); put('plasticchair', -4.9, -3.55, P + 0.25, 2); put('esky', -6.85, -5.25, 0.1); put('worklight', -3.6, -5.15, 0.5); put('bucket', -4.0, -4.05, 0.6);
put('cementbags', -0.5, -4.95, 0.03); put('cementbags', -1.95, -5.0, -0.05); put('mixer', -2.7, 4.75, 2.6); put('barrow', 0.4, -2.2, 0.5); put('brickstack', -7.15, 0.75, E + 0.03, 1); put('cablereel', -0.9, 5.05, 0.05); put('drum', 3.0, 5.0, 0, 1); put('drum', 2.3, 5.12, 1, 2); put('drum', 3.05, 4.3, 2, 1);
put('propjack', -2.95, -2.0); put('propjack', -1.5, -0.55, 0.4); put('cone', -7.2, 2.15, 0.2); put('cone', -6.5, 4.75, 1); put('ladder', 3.0, -0.1, 0.05); put('extinguisher', -7.55, 5.2, E); put('wallpanel', -7.8, 1.2 + 0.45, E, 1, { on: 'w0' }); put('pallet', 1.1, 4.95, 0.06);
put('officedesk', 5.9, -5.12, 0, 1); put('plasticchair', 5.85, -4.25, P - 0.2, 3); put('filing', 7.48, -2.0, -E, 1); put('filing', 7.48, -2.5, -E, 3); put('filing', 4.1, -5.25, 0, 2); put('officebin', 6.95, -5.25); put('houseplant', 4.05, -1.75, 1, 2);
put('cementbags', 7.2, -0.35, E); put('plasterboard', 7.35, 3.5, E); put('pipebundle', 4.1, 4.2, E, 1); put('generator', 7.2, 1.35, E + 0.1); put('drum', 7.4, 5.15, 0, 2); put('bucket', 4.05, -0.75, 1); put('toolbox', 6.0, 5.3, 0.2); put('propjack', 5.4, 5.25, 0.5);

// first floor: pipes, drums, doors; and the show flat, where everything is just so
floor = 1;
put('pipebundle', -6.0, -5.15, 0.02, 1); put('pipebundle', -3.0, -5.1, -0.03, 2); put('cablereel', -7.15, -3.2, E); put('cablereel', -7.1, -4.35, E + 0.2); put('doorstack', 3.18, -1.55, -E); put('doorstack', 3.18, 3.0, -E, 1); put('bathtub', -6.2, 2.9, 0.25); put('plasterboard', -0.5, -5.05, 0.04);
put('brickstack', -7.1, 4.9, 0.1, 2); put('brickstack', -2.75, 4.95, -0.03, 3); put('trestle', 0.2, 4.9, 0.05); put('toolbox', -1.5, 5.15, 0.3); put('ladder', -2.9, 1.2, 0.8); put('barrow', -4.9, -3.2, 2.2); put('bucket', -5.0, 2.0, 0.4); put('drum', 1.7, 5.05, 0, 2); put('worklight', 2.85, 4.75, P + 0.4);
put('propjack', -2.9, -2.1, 0.2); put('propjack', -1.45, -0.7, 0.9); put('cementbags', -7.0, -0.95, E); put('barrier', -7.15, 1.4, E); put('cone', -0.4, -3.3, 1); put('pallet', -1.4, 3.7, 1.3); put('warnlight', -7.3, 3.9);
put('sofa', 7.2, 2.35, -E); put('coffeetable', 5.95, 2.35, E); put('diningtable', 5.6, 4.75, 0); put('fruitbowl', 5.6, 4.75, 0); put('chair', 5.15, 3.98, 0); put('chair', 6.05, 3.98, 0); put('floorlamp', 7.45, 0.75); put('houseplant', 7.45, -0.85, 0, 1); put('footstool', 6.35, -0.5, 0.1); put('lamptable', 4.0, 5.25, 0);
put('singlebed', 7.1, -4.45, 0); put('lamptable', 6.2, -5.3, 0, 2); put('drawers', 3.95, -3.3, E); put('houseplant', 4.05, -5.2, 2, 1);

// top: open to the weather. The middle stays free
floor = 2;
put('starters', -7.35, -5.1); put('starters', -2.2, -5.1); put('starters', 7.3, -5.1); put('starters', 7.3, 0.1); put('starters', -7.35, 5.1); put('starters', -1.6, 5.1); put('starters', 7.3, 5.1);
put('formwork', 5.4, -4.95, 0, 1); put('formwork', 4.7, 5.0, P, 1); put('formwork', 7.2, -2.5, -E); put('rebar', 6.0, 2.6, E + 0.05); put('rebar', 1.6, 5.05, 0.03); put('rebar', -4.8, -5.05, 0.04); put('propjack', 4.3, -3.5); put('propjack', 4.8, -3.9, 0.5); put('propjack', 7.3, 1.2, 0.8);
put('cementbags', 7.05, 3.7, E); put('mixer', -0.6, -4.6, 0.4); put('bucket', 0.05, -3.4, 0.7); put('drum', -3.2, 5.0, 1, 2); put('plasticchair', -7.1, 2.6, -E + 0.1, 1); put('esky', -7.2, 3.3, E); put('barrier', -7.35, 1.2, E); put('cone', -6.4, 5.0, 0); put('cone', 4.0, 0.9, 1); put('warnlight', -7.35, -3.3); put('worklight', 4.15, -1.6, -E); put('barrow', 5.9, -2.0, 0.9); put('pallet', 0.0, 4.1, 0.1); put('toolbox', 7.2, -0.75, E); put('ladder', -1.3, -3.5, 1.4);
put('tarp', SEAT.x - 0.5, -1.2, E); for (const v of [1, 2, 3, 4]) put('tarpfold', SEAT.x - 0.5, -1.2, E, v); put('tarpmess', -5.0, -5.4);

export const PLACEMENTS = list;
export const WALL_MOUNTED = new Set(['wallpanel']);
// After a bad quarter of an hour: [id, step, direction x, z]
export const AFTERMATH = [['trestle1', 2, 0, 1], ['plasticchair1', 2, 1, 0], ['plasticchair2', 3, 0, 1], ['esky1', 2, 1, 0], ['cementbags1', 3, 0, 1], ['mixer1', 2, -1, 0], ['drum1', 2, -1, 0], ['wallpanel1', 2, 1, 0], ['officedesk1', 1, 0, 1], ['filing1', 2, -1, 0], ['plasterboard1', 3, -1, 0], ['doorstack1', 3, -1, 0], ['bathtub1', 2, 0, 1], ['cablereel2', 2, 1, 0], ['pipebundle2', 3, 0, 1], ['sofa1', 1, -1, 0], ['fruitbowl1', 3, 0, 1], ['singlebed1', 2, -1, 0], ['starters2', 3, 0, 1], ['formwork1', 2, 0, 1], ['rebar1', 2, 1, 0], ['propjack6', 3, 1, 0], ['drum6', 2, 0, -1], ['worklight3', 3, 1, 0]];

// Everything that can be hit in the unit: its own things and those borrowed from the house and its garden.
import { INDOOR } from '../home/props_in.js';
import { KITCHEN } from '../home/props_kitchen.js';
import { YARD } from '../home/props_yard.js';
import { BORROWED } from './kinds.js';
import { INSIDE } from './props_in.js';
import { OUTSIDE } from './props_out.js';
const all = { ...INDOOR, ...KITCHEN, ...YARD };
// seen from a few steps away, or small: fewer corners on High
export const COARSE = new Set([...Object.keys(OUTSIDE), 'pot', 'gardentable', 'gardenchair', 'bench', 'barrow', 'wateringcan', 'gardentools', 'birdbath', 'hosereel', 'tree', 'mugrail', 'breakfast', 'clayshelf', 'pigeonholes', 'paintjars', 'claypots', 'bootrack', 'workstool', 'oldpiano']);
export const PROPS = { ...Object.fromEntries(BORROWED.map(k => [k, all[k]])), ...INSIDE, ...OUTSIDE };

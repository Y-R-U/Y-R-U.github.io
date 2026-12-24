// Everything in the house and yard that can be hit: how it is built and what each blow does to it. How the simulation sees it: kinds.js.
import { INDOOR } from './props_in.js';
import { KITCHEN } from './props_kitchen.js';
import { YARD } from './props_yard.js';
export const PROPS = { ...INDOOR, ...KITCHEN, ...YARD };

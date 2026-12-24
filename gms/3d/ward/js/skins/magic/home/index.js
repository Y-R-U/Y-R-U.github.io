// The parents' house and garden in the magical world. `skin` goes into the place description: skin: async () =>
// (await import('../../skins/magic/home/index.js')).skin. Forms by kind, as in ../index.js. setFeet(() => [{ x, z, r }]): others who tread down the grass.
import { UNIFORMS, air, enter, setFeet } from './dress.js';
import { HOME_GLSL } from './world.js';
import { FIXED_HOME } from './light.js';
import { YARD } from './yard.js';
import { LIVING } from './living.js';
import { KITCHEN } from './kitchen.js';
import { REST } from './rest.js';

export const FORMS_HOME = { ...YARD, ...LIVING, ...KITCHEN, ...REST };
// what js/places/index.js asks a place's skin() for
export const skin = { key: 'home', glsl: HOME_GLSL, uniforms: UNIFORMS, forms: FORMS_HOME, air: air(FIXED_HOME), enter, setFeet };
export { setFeet };

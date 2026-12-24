// The street in the magical world, for js/places/index.js: skin: async () => (await import('../../skins/magic/road/index.js')).skin
import { ROAD_GLSL, UNIFORMS } from './world.js';
import { enter, leave, air, state } from './dress.js';
import { SUN } from '../../../places/road/plan.js';
import { CAMPS } from '../../../places/road/camps.js';
import { MOON as SHADE } from './moon.js';
import { FORMS_ROAD } from './forms.js';
export { FORMS_ROAD, SHADE, CAMPS, state };
export const skin = { key: 'road', glsl: ROAD_GLSL, uniforms: UNIFORMS, forms: FORMS_ROAD, air, enter, leave, camps: CAMPS,
  // for setMobLight() in js/mobs: what creatures are lit by here. Brighter than the street, so that what bites can be read
  mobLight: { use: 0, sky: [0.25, 0.32, 0.38], ground: [0.12, 0.125, 0.125], key: [0.66, 0.77, 0.86], dir: SUN.dir } };

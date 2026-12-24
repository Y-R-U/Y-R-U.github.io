// The street in the magical world, for js/places/index.js: skin: async () => (await import('../../skins/magic/road/index.js')).skin
import { ROAD_GLSL, UNIFORMS } from './world.js';
import { enter, leave, air, state } from './dress.js';
import { SUN } from '../../../places/road/plan.js';
import { CAMPS } from '../../../places/road/camps.js';
import { MOON as SHADE } from './moon.js';
import { FORMS_ROAD } from './forms.js';
export { FORMS_ROAD, SHADE, CAMPS, state };
// where one stands waiting for company: js/mobs/foreman (`cones`), and what his candle stands on
export const FOREMAN = { cones: [{ x: 8.5, z: 12.4, yaw: 1.4 }, { x: 13.4, z: 13.6, yaw: 3.6 }, { x: 15.6, z: 11.6, yaw: 4.4 }, { x: 8.3, z: 9.4, yaw: 1.7 }, { x: 14.6, z: 4.2, yaw: 5.2 }], top: 0.30 };
export const skin = { key: 'road', glsl: ROAD_GLSL, uniforms: UNIFORMS, forms: FORMS_ROAD, air, enter, leave, camps: CAMPS,
  // for setMobLight() in js/mobs: what creatures are lit by here. Brighter than the street, so that what bites can be read
  mobLight: { use: 0, sky: [0.25, 0.32, 0.38], ground: [0.12, 0.125, 0.125], key: [0.66, 0.77, 0.86], dir: SUN.dir } };

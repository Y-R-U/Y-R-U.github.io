// The park in the magical world, for js/places/index.js: skin: async () => (await import('../../skins/magic/park/index.js')).skin
import { PARK_GLSL, UNIFORMS } from './world.js';
import { enter, leave, air, court, state } from './dress.js';
import { LAWN } from '../../../places/park/plan.js';
import { MOON as SHADE } from './moon.js';
import { CAMPS } from './scenery.js';
import { FORMS_PARK } from './forms.js';
export { FORMS_PARK, SHADE, CAMPS, court, state };
export const skin = { key: 'park', glsl: PARK_GLSL, uniforms: UNIFORMS, forms: FORMS_PARK, air, enter, leave, court, camps: CAMPS,
  // for setMobLight() in js/mobs: what creatures are lit by here. Brighter than the park, so that what bites can be read
  mobLight: { use: 0, sky: [0.25, 0.32, 0.38], ground: [0.11, 0.125, 0.13], key: [0.66, 0.77, 0.86], dir: [-0.80, 0.50, -0.42] },
  // where the Bin Chicken Emperor holds court: options for createEmperor in js/mobs/ibis (add light: mobLight, shade: SHADE)
  emperor: { ring: { x: LAWN.x, z: LAWN.z, r: 8.4 }, home: { x: 0, z: -9.0, yaw: 0 } } };

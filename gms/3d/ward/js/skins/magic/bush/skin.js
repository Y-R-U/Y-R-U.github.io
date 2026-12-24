import { BUSH_GLSL, UNIFORMS } from './world.js';
import { enter, leave, air, wake, state } from './dress.js';
import { CLEARING } from '../../../places/bush/plan.js';
import { MOON } from './moon.js';
import { FORMS_BUSH } from './forms.js';
export { FORMS_BUSH, MOON, wake, state };
export const skin = { key: 'bush', glsl: BUSH_GLSL, uniforms: UNIFORMS, forms: FORMS_BUSH, air, enter, leave, wake,
  // for setMobLight() in js/mobs: what creatures are lit by here. Brighter than the wood, so that what bites can be read
  mobLight: { use: 0, sky: [0.25, 0.32, 0.38], ground: [0.11, 0.125, 0.13], key: [0.66, 0.77, 0.86], dir: [0.70, 0.60, -0.42] },
  // where the old bear of js/mobs/bear lives: options for createGuardian (add light: mobLight, shade: MOON)
  keeper: { ring: { x: CLEARING.x, z: CLEARING.z }, home: { x: CLEARING.x + 2.6, z: CLEARING.z - 1.6, yaw: -0.7 } } };

// The station in the magical world, for js/places/index.js: skin: async () => (await import('../../skins/magic/station/index.js')).skin
import { STATION_GLSL } from './world.js';
import { UNIFORMS, air, enter, leave } from './dress.js';
import { FORMS_STATION } from './forms.js';
export { FORMS_STATION };
export const skin = { key: 'station', glsl: STATION_GLSL, uniforms: UNIFORMS, forms: FORMS_STATION, air, enter, leave,
  mobLight: { use: 0, sky: [0.42, 0.48, 0.72], ground: [0.30, 0.24, 0.24], key: [1.15, 0.84, 0.55], dir: [0.83, 0.42, 0.37] } };

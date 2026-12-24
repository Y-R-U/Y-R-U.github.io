// The unit in the magical world, for js/places/unit/index.js: skin: async () => (await import('../../skins/magic/unit/index.js')).skin
import { UNIT_GLSL } from './world.js';
import { UNIFORMS, air, enter, leave } from './dress.js';
import { FORMS_UNIT } from './forms.js';
export { FORMS_UNIT };
export const skin = { key: 'unit', glsl: UNIT_GLSL, uniforms: UNIFORMS, forms: FORMS_UNIT, air, enter, leave,
  mobLight: { use: 0, sky: [0.42, 0.78, 0.78], ground: [0.40, 0.38, 0.28], key: [1.30, 0.98, 0.58], dir: [0.60, 0.50, 0.62] } };

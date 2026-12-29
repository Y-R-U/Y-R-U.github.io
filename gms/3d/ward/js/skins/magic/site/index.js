// The unfinished flats in the magical world, for js/places/index.js: a keep that nobody finished.
import { SITE_GLSL } from './world.js';
import { UNIFORMS, air, enter, leave } from './dress.js';
import { FORMS_SITE } from './forms.js';
import { SUN } from '../../../places/site/plan.js';
export { FORMS_SITE };
export const skin = { key: 'site', glsl: SITE_GLSL, uniforms: UNIFORMS, forms: FORMS_SITE, air, enter, leave,
  mobLight: { use: 0, sky: [0.34, 0.40, 0.48], ground: [0.20, 0.17, 0.15], key: [0.80, 0.92, 1.05], dir: SUN.dir } };

// What the things on the site are in the keep. Shapes: masons.js (yard and store), chamber.js (the finished room).
import { MASONS } from './masons.js';
import { CHAMBER } from './chamber.js';
export const FORMS_SITE = { ...MASONS, ...CHAMBER };

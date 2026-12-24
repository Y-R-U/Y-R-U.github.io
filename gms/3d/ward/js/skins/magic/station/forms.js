// Every breakable kind of the station (js/places/station/kinds.js) and what it is over here.
import { FRONT } from './front.js';
import { OFFICE } from './office.js';
import { REST } from './rest.js';
export const FORMS_STATION = { ...FRONT, ...OFFICE, ...REST };

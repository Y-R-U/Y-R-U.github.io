import { Z2_4 } from './z2_4.js';
import { Z5_7 } from './z5_7.js';
import { Z8_10 } from './z8_10.js';
import { Z8_EXTRA } from './z8_extra.js';
import { variant, grown } from './variants.js';

// Bodies for Dimensions 2-10. Merged into BODIES by js/render/foes.js.
export function bestiaryBodies(BODIES) {
  const B = { ...Z2_4, ...Z5_7, ...Z8_10, ...Z8_EXTRA };
  const mut = (id, base, o) => { B[id] = variant(BODIES[base], id, o); };
  mut('anomaly2', 'anomaly', { hue: -95, sat: 0.8, lum: 0.95, glow: 'b8ffd0', goo: ['3c7c6c', 'b8ffd0'] });
  mut('swift3', 'swift', { hue: 120, sat: 1.3, lum: 1.05, glow: 'ff4fd8', goo: ['a03890', 'ff7cc8'] });
  mut('brute4', 'brute', { hue: 100, sat: 0.9, lum: 0.95, glow: 'd8ff6c', goo: ['587c3c', 'd8ff6c'] });
  mut('anomaly5', 'anomaly', { hue: -30, sat: 0.45, lum: 1.25, glow: 'c8f4ff', goo: ['8cb8d8', 'e8fcff'] });
  mut('swift6', 'swift', { hue: 180, sat: 1.2, lum: 0.9, glow: 'ffa040', goo: ['8c4c20', 'ffa040'] });
  mut('brute7', 'brute', { hue: 20, sat: 0.35, lum: 1.6, glow: 'ff4a3c', goo: ['d8d0c0', 'ff4a3c'] });
  mut('anomaly8', 'anomaly', { hue: 110, sat: 1.3, lum: 1.05, glow: 'ffe27a', goo: ['c83848', 'ffe27a'] });
  mut('swift9', 'swift', { hue: 210, sat: 0.2, lum: 1.5, glow: 'c890ff', goo: ['c0b498', 'c890ff'] });
  mut('brute10', 'brute', { hue: 62, sat: 3, lum: 1.4, glow: 'ffd870', goo: ['a07820', 'ffd870'] });
  const big = (id, base, o) => { B[id] = grown(B[base] || BODIES[base], id, o); };
  big('lockkeeper', 'drowner', { hue: 160, sat: 0.7, lum: 0.9, glow: 'ffe27a' });
  big('doorman', 'bouncer', { hue: 0, sat: 1.3, lum: 0.7, glow: 'ff4fd8' });
  big('topiary', 'stag', { hue: 70, sat: 1.6, lum: 1.1, glow: 'ffe27a' });
  big('stationmaster', 'commuter', { hue: 0, sat: 1.4, lum: 0.8, glow: 'ffb030', fps: 3 });
  big('pourer', 'ladle', { hue: 10, sat: 1.4, lum: 1.15, glow: 'ffe27a' });
  big('matron', 'acolyte', { hue: 180, sat: 0.4, lum: 1.4, glow: 'ff4a3c' });
  big('strongman', 'brute', { hue: 15, sat: 3, lum: 1.25, glow: 'ffe27a' });
  big('notary', 'clerk', { hue: 300, sat: 1.3, lum: 0.75, glow: 'ff4a3c' });
  big('usher', 'herald', { hue: 140, sat: 0.6, lum: 0.6, glow: 'ffd870' });
  // Secret mini-bosses (js/data/secretbosses.js): the same bodies in the wrong colours.
  const odd = (id, base, o) => { B[id] = variant(B[base] || BODIES[base], id, o); };
  odd('sbDebt', 'bailiff', { hue: 150, sat: 0.5, lum: 0.8, glow: '8cffb0' });
  odd('sbPlusOne', 'doorman', { hue: 170, sat: 1.2, lum: 1.1, glow: '7cf0ff' });
  odd('sbGuard', 'stationmaster', { hue: 190, sat: 0.3, lum: 1.5, glow: 'c8f4ff' });
  odd('sbMatron', 'matron', { hue: 250, sat: 1.4, lum: 0.55, glow: 'c890ff' });
  odd('sbTwin', 'strongman', { hue: 200, sat: 1.2, lum: 0.9, glow: '8ce8ff' });
  odd('sbCounter', 'notary', { hue: 120, sat: 1.1, lum: 1.0, glow: '9cff8c' });
  return B;
}

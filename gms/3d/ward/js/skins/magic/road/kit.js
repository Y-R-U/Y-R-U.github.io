// Shapes of the street over there (as js/skins/magic/park/kit.js). A thing is drawn once per kind and variant and used wherever that kind stands.
import * as THREE from 'three';
import { Form, lathe, spline, noise, rng, shade, xf, plate, roundPoly, rock, flame, candle, rune } from '../form.js';
import { ball, rbox } from '../form.js';
import { leaves, lay, join, cane, spiral, mixc, tube } from '../bush/kit.js';
import { hash } from '../../../twin/rig.js';
import { landAt, groundAt } from '../../../places/road/plan.js';
export { THREE, Form, lathe, spline, noise, rng, shade, xf, plate, roundPoly, rock, flame, candle, rune, ball, rbox, leaves, lay, join, cane, spiral, mixc, tube, hash, landAt, groundAt };
export const { sin, cos, PI, abs, min, max, sqrt, hypot, atan2, floor } = Math, X90 = [PI / 2, 0, 0], TAU = PI * 2;
export const WOOD = '#4d443a', WOODD = '#332d27', IRON = '#2c2f31', RUST = '#4a2f20', BONE = '#857c69', INK = '#0d0d0c', COLD = '#8fd6bd';
// what `grain` says about a surface: see world.js
export const CRACK = 6.85, MOSSY = 2.8;
const cache = new Map();
// draw(k, v) is run once per variant
export function form(kind, { variants = v => v, draw, poses, light = null }) {
  return { light: light || undefined, poses,
    build(k, e) { k.rig.object.position.y = groundAt(e.x, e.z);
      const v = variants(e.facts.variant || 1, e), key = kind + v; let c = cache.get(key);
      if (!c) { const f = new Form({ body: new THREE.Group() }); draw(f, v); c = { opts: f.opts, lists: [...f.lists].map(([n, l]) => [n, l.length > 1 ? join(l) : l[0]]) }; cache.set(key, c); }
      for (const [n, o] of c.opts) k.opts.set(n, { ...o }); for (const [n, g] of c.lists) k.lists.set(n, [g]);
    } };
}
export const forget = () => cache.clear();

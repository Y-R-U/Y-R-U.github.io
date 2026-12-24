// The front door: a thing of the building, so nobody can break it. join(world) makes it solid; set(open, now) moves it. Somebody opens it for you.
import { EXIT } from './plan.js';
const SHUT = -Math.PI / 2, WIDE = 0.12;
export function createFrontDoor(leaf) {
  let world = null, rect = null, k = 0, to = 0, open = false;
  const fit = () => { if (!world) return; if (rect) world.remove(rect); rect = open ? null : world.add({ x: EXIT.x, z: EXIT.z, hw: 0.05, hd: EXIT.w / 2, s: 0, c: 1, tag: 'frontdoor' }); }, place = () => { const e = k * k * (3 - 2 * k); leaf.rotation.y = SHUT + (WIDE - SHUT) * e; };
  return { get open() { return open; }, get moving() { return k !== to; }, join(w) { world = w; fit(); }, set(v, now = false) { if (open !== v) { open = v; fit(); } to = v ? 1 : 0; if (now) { k = to; place(); } }, update(dt) { if (k === to) return; k = to > k ? Math.min(to, k + dt / 1.5) : Math.max(to, k - dt / 1.5); place(); } };
}

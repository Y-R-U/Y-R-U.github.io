// The cell door: a thing of the building, not of the simulation, so nobody can break it. join(world) makes it solid; set(open, now) moves it.
import { DOOR1 } from './plan.js';
const SHUT = -Math.PI / 2, WIDE = Math.PI / 2 - 0.06;
export function createCellDoor(leaf) {
  let world = null, rect = null, k = 0, to = 0, open = false;
  const fit = () => { if (!world) return; if (rect) world.remove(rect); rect = world.add(open ? { x: 2.46, z: DOOR1.z - DOOR1.w / 2, hw: 0.03, hd: DOOR1.w / 2 - 0.02, s: 0, c: 1, tag: 'celldoor' } : { x: DOOR1.x, z: DOOR1.z + DOOR1.w / 2, hw: 0.05, hd: DOOR1.w / 2, s: 0, c: 1, tag: 'celldoor' }); };
  const place = () => { const e = k * k * (3 - 2 * k); leaf.rotation.y = SHUT + (WIDE - SHUT) * e * -1; leaf.position.x = DOOR1.x - 0.10 * e; };
  return {
    get open() { return open; }, get moving() { return k !== to; }, join(w) { world = w; fit(); }, set(v, now = false) { if (open !== v) { open = v; fit(); } to = v ? 1 : 0; if (now) { k = to; place(); } }, update(dt) { if (k === to) return; k = to > k ? Math.min(to, k + dt / 1.3) : Math.max(to, k - dt / 1.3); place(); },
  };
}

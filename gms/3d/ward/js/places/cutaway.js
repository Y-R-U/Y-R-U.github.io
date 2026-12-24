// Third-person dollhouse view for a plan with inner walls, on top of js/engine/cutaway.js: a wall dissolves when it stands between the camera and the player.
import { createCutaway } from '../engine/cutaway.js';
// walls: [{ group, axis: 'x' | 'z', at }]   ceiling: group   dims: { w, d, h }
export function createPlaceCutaway({ walls, ceiling, dims, free }) {
  const focus = { x: 0, z: 0 }, [n, s, e, w, ...rest] = walls, cut = createCutaway({ room: { walls: { n: n.group, s: s.group, e: e.group, w: w.group }, ceiling }, dims });
  const test = q => (c, m) => { const side = c[q.axis] < q.at ? -1 : 1; return Math.min(Math.abs(c[q.axis] - q.at) - 0.12 + m * 0.3, side * (q.at - focus[q.axis]) - 0.02); };
  const floor = -0.02; [n, s, e, w].forEach((q, i) => { cut.parts[i].test = test(q); });
  for (const q of rest) { const p = cut.addTrack(q.group); p.test = test(q); p.floor = floor; }
  cut.setFree(free); const update = cut.update; cut.update = (cam, f, ...r) => { focus.x = f.x; focus.z = f.z; update(cam, f, ...r); };
  return cut;
}

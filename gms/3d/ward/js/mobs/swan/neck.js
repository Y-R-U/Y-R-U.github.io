// A long neck of equal pieces, resting straight up. a: how far each piece leans forward from upright, in radians, from the shoulders to the head; head: how far the beak points down
export function bendNeck(b, ids, head, a, down, yaw = 0, roll = 0) {
  let was = 0; const n = ids.length, y = yaw / n, r = roll / n; for (let i = 0; i < n; i++) { b.turn(ids[i], a[i] - was, y, r); was = a[i]; } b.turn(head, down - was, y * 0.6, r);
}
// between two such lists
export const mixNeck = (o, p, q, k) => { for (let i = 0; i < o.length; i++) o[i] = p[i] + (q[i] - p[i]) * k; return o; };

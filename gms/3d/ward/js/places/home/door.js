// The front door of the house. Nobody breaks it and the hero does not walk through it; set(true) opens it for whoever comes in.
const WIDE = -1.5, SECONDS = 1.1;
export function createFrontDoor(leaf) {
  let k = 0, to = 0; const place = () => { leaf.rotation.y = WIDE * k * k * (3 - 2 * k); };
  return { get ajar() { return k > 0; }, get open() { return to === 1 && k === 1; }, set(v, now = false) { to = v ? 1 : 0; if (now) { k = to; place(); } }, update(dt) { if (k === to) return; k = to > k ? Math.min(to, k + dt / SECONDS) : Math.max(to, k - dt / SECONDS); place(); } };
}

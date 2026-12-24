// Lines of people who are not in a story: whichever of a kind was heard longest ago comes next, and none comes back within `rest` seconds unless somebody asked. Shared by all places for as long as the game is open.
const heard = new Map();
export function turnOf(key, n, { force = false, rest = 1200, now = performance.now() / 1000, random = Math.random } = {}) {
  let i = -1, t0 = Infinity; const from = random() * n | 0; for (let k = 0; k < n; k++) { const j = (from + k) % n, t = heard.get(key + j) ?? -Infinity; if (t < t0 || i < 0) { i = j; t0 = t; } }
  if (i < 0 || !force && now - t0 < rest) return -1; heard.set(key + i, now); return i;
}

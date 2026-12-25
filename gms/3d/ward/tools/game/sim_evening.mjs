// node tools/game/sim_evening.mjs [evenings] [before]: what is new for a player from the end of the story (minute 41) to minute 120, in ten-minute blocks, and the longest wait for it.
// Which happening, where and when is the game's own choice (js/game/happen.js, tuning.js, happenings/things.js). How long somebody stays in a place, fights and waits is taken from docs/PLAYTEST_3.md, and so are the levels.
// before: the evening as it was until 25 Dec 2026: longer pauses, no lost things, no band, and a second time was the same as the first.
import { choose } from '../../js/game/happen.js';
import { TUNE } from '../../js/game/tuning.js';
import { THINGS, fresh, due, BAND, players, complete } from '../../js/game/happenings/things.js';
const N = +process.argv[2] || 400, OLD = process.argv.includes('before'), H = OLD ? { ...TUNE.happen, pause: [600, 900], miss: 1e9 } : TUNE.happen, L = TUNE.lost;
let seed = 11; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647, U = (a, b) => a + (b - a) * R(), START = 41 * 60, END = 120 * 60;
const ALL = [{ id: 'queue', places: ['home'] }, { id: 'grout', places: ['park'], next: ['park', 'bush', 'road'] }, { id: 'lamps', places: ['park'] }, { id: 'thief', places: ['park', 'bush', 'road'] }, { id: 'brawl', places: ['road', 'bush'], level: 6 }], STAY = { home: [5, 8], park: [9, 13], bush: [10, 14], road: [9, 13] };
// minutes at which a level brought something that had not been there, as in the playtest; the Foreman falls once Striking is about 18
const LEVELS = [[48, 'spell: Put Your Foot Down'], [55, 'spell: Come Here, You'], [63, 'spell: Not Here Any More'], [76, 'button: Not yet'], [111, 'spell: Spicy Breeze']];
function evening() {
  const log = LEVELS.map(([m, w]) => [(m + U(-3, 3)) * 60, w]), told = {}, say = (t, w) => { if (!told[w]) { told[w] = 1; log.push([t, w]); } }, seen = {}, times = {}, s = fresh(); let t = START, last = null, now = null, next = START + H.first, ready = null, played = false, fell = false, place = 'road', order = ['road', 'park', 'bush', 'home']; s.next = START + L.first;
  while (t < END) {
    const stop = t + U(...STAY[place]) * 60; if (place === 'road') { say(t + 60, 'the street works, somebody asleep in a mixer'); if (t > 100 * 60) say(t + 300, 'the Foreman beaten'); } if (place === 'bush') say(t + 240, 'the bear remembers');
    if (!OLD) { if (s.at && s.at.place !== place && t - s.at.t > L.gone) s.at = null; if (place === 'park') { const l = [...s.pocket]; for (const id of l) { const to = THINGS.find(q => q.id === id).to; s.pocket.splice(s.pocket.indexOf(id), 1); if (to === 'box') s.in.push(id); say(t + U(60, 150), 'put back: ' + id); } } }
    while (t < stop && t < END) {
      const real = U(60, 100), over = U(100, 170);
      if (!now && t >= next) { const list = ALL.map(h => ({ ...h, places: !OLD && h.next ? [h.next[(times[h.id] || 0) % 3]] : h.places })), p = choose({ list, seen, last, at: place, level: 9, random: R }); if (p) now = { ...p, at: t, known: 0 }; }
      if (now && !now.known && now.place === place && R() < 0.75) { now.known = t + U(15, 60); const n = times[now.id] || 0; say(now.known, `${now.id}${n && !OLD ? ', and it remembers (' + n + ')' : ''}`); now.over = t + real + over * U(0.9, 2); }
      if (now && !now.known && (t - now.at > H.wait || now.place !== place && t - now.at > H.miss && ALL.some(h => h.id !== now.id && h.places.includes(place)))) { const w = t - now.at > H.wait ? [60, 180] : [20, 40]; seen[now.id] = t; times[now.id] = (times[now.id] || 0); last = now.id; now = null; next = t + U(...w); }
      if (now?.known && t >= now.over) { say(now.over, 'how it ends: ' + now.id + (times[now.id] && !OLD ? ' (' + times[now.id] + ')' : '')); seen[now.id] = t; times[now.id] = (times[now.id] || 0) + 1; last = now.id; now = null; next = t + U(...H.pause); }
      t += real; if (!OLD && place === 'park') { const n = players(s).length; say(t + 25, n ? 'the band with ' + n : 'a mouse with nothing to play'); if (complete(s) && ready === null) ready = t + TUNE.band.ready; if (ready !== null && t >= ready && !played) { played = true; say(t + 40, 'the evening at the bandstand'); } }
      t += over; if (!OLD) { const d = due(s, place, t); if (d && R() < 0.9) { s.at = { id: d.id, place, t }; } if (s.at?.place === place && R() < 0.8) { say(t + 15, 'found: ' + s.at.id); s.pocket.push(s.at.id); s.got++; s.at = null; s.next = t + U(...L.pause); if (place === 'park') { const id = s.pocket.pop(), to = THINGS.find(q => q.id === id).to; if (to === 'box') s.in.push(id); say(t + 60, 'put back: ' + id); } } }
    }
    order = order.filter(q => q !== place); order.push(place); place = order[R() < 0.6 ? 0 : 1]; if (!OLD && s.pocket.length && R() < 0.5) place = 'park';      // half the players take it there as soon as they have something in the pocket
  }
  return log.filter(q => q[0] < END && q[0] >= START).sort((a, b) => a[0] - b[0]);
}
const nights = []; const blocks = Array.from({ length: 8 }, () => ({ n: 0, none: 0, what: {} })), gaps = [], late = [], show = [];
for (let i = 0; i < N; i++) { const l = evening(), e = l.find(q => /^the evening/.test(q[1])); if (e) nights.push(e[0] / 60); if (!i) show.push(...l); let a = START, g = 0, at = 0; for (const [t] of [...l, [END]]) { if (t - a > g) { g = t - a; at = a; } a = t; } gaps.push(g / 60); late.push(at / 60); blocks.forEach((b, k) => { const q = l.filter(e => Math.floor(e[0] / 600) - 4 === k); b.n += q.length; if (!q.length) b.none++; for (const [, w] of q) { const c = w.replace(/:.*|,.*| with .*| \(.*/, ''); b.what[c] = (b.what[c] || 0) + 1; } }); }
gaps.sort((a, b) => a - b); console.log(OLD ? 'before' : 'now', N, 'evenings\n| minutes | new things | evenings with nothing | mostly |\n|---|---|---|---|'); blocks.forEach((b, k) => console.log(`| ${k ? 40 + k * 10 : 41}-${50 + k * 10} | ${(b.n / N).toFixed(1)} | ${Math.round(100 * b.none / N)} % | ${Object.entries(b.what).sort((a, b) => b[1] - a[1]).slice(0, 5).map(q => q[0]).join('; ')} |`));
console.log(`longest wait for something new: usual ${gaps[N >> 1].toFixed(1)} min, one evening in ten ${gaps[Math.floor(N * 0.9)].toFixed(1)} min, worst ${gaps.at(-1).toFixed(1)} min`); nights.sort((a, b) => a - b); if (!OLD) console.log(`the evening at the bandstand: ${Math.round(100 * nights.length / N)} % by minute 120, usually about minute ${nights[nights.length >> 1]?.toFixed(0)}`); console.log('one of them: ' + show.map(([t, w]) => `${Math.floor(t / 60)} ${w}`).join(' | ')); void BAND;

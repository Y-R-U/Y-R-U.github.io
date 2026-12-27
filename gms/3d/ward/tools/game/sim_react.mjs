// node tools/game/sim_react.mjs [hours]: how soon people worry, get upset and call somebody, for players who tidy up all, half or nothing, and who stay in one place or go round. Numbers only: js/game/react.js and judge()
import { placeOf, cool, note, mended, stage, due, relieve } from '../../js/game/react.js';
import { judge } from '../../js/game/after.js';
import { TUNE } from '../../js/game/tuning.js';
const HOURS = +process.argv[2] || 200, T = TUNE.react, fails = []; let seed = 7; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647, W = { in: 1.2, yard: 0.15, ward: 1, park: 0.2 };
// wreck in raw points, from tools/game/harm_rooms.mjs; round: seconds from one episode to the next by how much is put right
const wreckOf = (place, i) => place === 'ward' ? 3 + R() * 6 : place === 'park' ? 4 + R() * 8 : i % 3 === 2 ? 3 + R() * 6 : 4 + R() * 8, room = (place, i) => place === 'home' ? i % 3 === 2 ? 'in' : 'yard' : place, SEC = { none: 130, half: 160, all: 190 }, SHARE = { none: 0, half: 0.5, all: 1 };
const PEOPLE = { home: ['mum', 'dad'], ward: ['nurse', 'doctor', 'frank', 'visitor', 'priya'], park: ['gardener'] };
export function play(places, tidy, hours = HOURS) {
  const S = {}, A = { moved: -1e9, total: 0, done: 0 }; let now = 0, i = 0, calls = 0, judged = 0, worried = null, angry = null, first = null, max = 0, lastCall = 0; const gaps = [];
  while (now < hours * 3600) {
    const place = places[Math.floor(i / 2) % places.length], p = placeOf(S, place, now), wreck = wreckOf(place, i), w = W[room(place, i)], indoors = room(place, i) !== 'yard', saw = {}; for (const id of PEOPLE[place]) saw[id] = place === 'park' ? R() < 0.5 ? 1 : 0.5 : indoors ? 1 : 0.75;
    now += SEC[tidy] * (0.8 + R() * 0.4) + (places.length > 1 && i % 2 === 0 ? 50 : 0); note(p, { wreck, saw }, now); const st = Math.max(...PEOPLE[place].map(id => stage(p, id))); max = Math.max(max, p.heat); if (st >= 2) worried ??= i + 1; if (st >= 3) angry ??= i + 1; mended(p, wreck * SHARE[tidy]);
    const n = wreck * w; A.total += n; A.done += n * SHARE[tidy]; const r = judge({ place, left: n * (1 - SHARE[tidy]), tidied: n * SHARE[tidy], seen: true, carried: 0, total: A.total, done: A.done }); 
    const hard = ['ward', 'station', 'unit'].includes(r.what), soft = due(p, place); if ((hard || soft) && now - A.moved > T.apart) { calls++; if (!soft) judged++; gaps.push((now - lastCall) / 60); lastCall = now; first ??= [i + 1, now / 60]; relieve(p); A.moved = now; now += 300; } i++;
  }
  return { worried, angry, first, calls, judged, every: calls ? hours * 60 / calls : null, gaps: gaps.sort((a, b) => a - b), max };
}
console.log('| stays | tidies | worried at episode | upset at | first call, episode | minutes | later one every, minutes | of them for one wild night |\n|---|---|---|---|---|---|---|---|');
for (const [name, places] of [['at home', ['home']], ['in the ward', ['ward']], ['in the park', ['park']], ['home and park in turn', ['home', 'park']], ['home, park, ward', ['home', 'park', 'ward']]]) for (const tidy of ['none', 'half', 'all']) {
  const l = Array.from({ length: 24 }, () => play(places, tidy, 6)), mean = f => { const v = l.map(f).filter(x => x !== null && x !== undefined); return v.length ? (v.reduce((a, b) => a + b, 0) / v.length).toFixed(0) : 'never'; }, z = play(places, tidy); console.log(`| ${name} | ${tidy} | ${mean(r => r.worried)} | ${mean(r => r.angry)} | ${mean(r => r.first?.[0])} | ${mean(r => r.first?.[1])} | ${z.every?.toFixed(0) ?? 'never'} | ${z.calls ? Math.round(z.judged / z.calls * 100) + ' %' : '-'} |`);
  if (places.length < 2 && places[0] !== 'park' && tidy !== 'none' && !(z.every > 33 && z.every < 56)) fails.push(`${name}, ${tidy}: ${z.every}`); if (places.length > 2 && z.every && z.every < 55) fails.push(`${name}, ${tidy}: ${z.every}`);
}
{ const p = placeOf({}, 'x', 0); for (let i = 1; i < 8; i++) note(p, { wreck: 6, saw: { mum: 1 } }, i * 160); const h = p.heat; cool(p, 8 * 160 + 3600); if (!(p.heat < h * 0.25)) fails.push('an hour of peace heals'); }
console.log(fails.length ? 'FAIL ' + fails.join('; ') : 'ok   as often as meant'); process.exit(fails.length ? 1 : 0);

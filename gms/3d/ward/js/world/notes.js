// Things in the streets worth stopping for: where they are, what they look like, and what the hero says to himself (subtitles only, the list is in docs/WORLD.md).
import { S, signUV } from './surfaces.js';
import { ROADS, POLES, TILES, BLOCKS, LOTS, frameOf, heightAt } from './map.js';
const { cos, sin, atan2, PI, hypot } = Math, off = (f, lx, lz) => ({ x: f.x + cos(f.yaw) * lx + sin(f.yaw) * lz, z: f.z - sin(f.yaw) * lx + cos(f.yaw) * lz, yaw: f.yaw }), sheet = (k, name, w, h, y, z, glow = 0) => k.mat(S.sign, '#fff', glow).quad([-w / 2, y, z], [w / 2, y, z], [w / 2, y + h, z], [-w / 2, y + h, z], signUV(name));
const jl = ROADS.jubilee.line, shops = BLOCKS.find(b => b.kind === 'shops'), pole = (road, x, z) => POLES.filter(p => p.road === road).sort((a, b) => hypot(a.x - x, a.z - z) - hypot(b.x - x, b.z - z))[0];
// the side of a pole that looks at the path behind it
const onPole = p => { const q = ROADS[p.road].line.at(p.s), a = atan2(p.x - q.x, p.z - q.z); return { x: p.x, z: p.z, yaw: a }; };
const lost = onPole(pole('banksia', 20, -26)), piano = onPole(pole('jubilee', 150, -170)), bus = (p => ({ x: p.x, z: p.z, yaw: atan2(-p.tz, p.tx) }))(jl.at(330, 5.6 + 2.0)), gnomes = LOTS.filter(l => l.road === 'banksia' && l.side === -1 && ['low', 'picket', 'wire', 'iron'].includes(l.fence) && frameOf(l.road, l.side, l.s).x > 20).sort((a, b) => hypot(frameOf(a.road, a.side, a.s).x - 60, 0) - hypot(frameOf(b.road, b.side, b.s).x - 60, 0))[0], gf = frameOf(gnomes.road, gnomes.side, gnomes.s), bench = off(frameOf('jubilee', 1, shops.s0 + 3 + (shops.s1 - shops.s0 - 6) / 10 * 4.5), 0, 0);
const at = (o, d = 0.75) => ({ sx: o.x + sin(o.yaw) * d, sz: o.z + cos(o.yaw) * d });
const bird = frameOf('wattle', 1, 170);
export const NOTES = [
  { id: 'brassBird', text: 'Touch the brass bird', ...bird, ...at(bird, 1.05),
    say: ['Warm little feet. Must be the sun.', 'Cold beak. Cold wings. Just the bit under my thumb, then.'],
    make(k, { ball }) {
      k.mat(S.metal, '#704425').box(-.14, .95, -.08, .14, 1.02, .08);
      for (const x of [-.06, .06]) k.tube([[x, 1, 0], [x, 1.15, 0]], .018, 5);
      k.mat(S.metal, '#e1ab49');
      ball(k, 0, 1.21, 0, .21, .145, .13);
      ball(k, .14, 1.35, 0, .115);
      k.mat(S.metal, '#94602a').tube([[-.1, 1.21, 0], [-.39, 1.32, 0]], u => .08 - u * .055, 6, true);
      k.tube([[.22, 1.35, 0], [.34, 1.33, 0]], u => .05 - u * .048, 5);
      for (const side of [-1, 1]) {
        k.mat(S.metal, '#b57b31');
        ball(k, -.045, 1.22, side * .1, .16, .085, .055, 7, 4);
        k.mat(S.plain, '#281e16');
        ball(k, .176, 1.38, side * .105, .018, .018, .012, 5, 3);
      }
    } },
  { id: 'lost', text: 'Read the notice', ...lost, ...at(lost, 0.9), say: ['Lost: one tortoise. Not fast. Look near.', 'I looked near. He has got further than they think.'], make: k => sheet(k, 'lost', 0.3, 0.42, 1.35, 0.16) },
  { id: 'piano', text: 'Read the notice', ...piano, ...at(piano, 0.9), say: ['Piano lessons. Beginners welcome, neighbours warned.', 'Every tab at the bottom is still there.'], make: (k, { R }) => { sheet(k, 'piano', 0.3, 0.42, 1.3, 0.16); for (let i = 0; i < 7; i++) k.mat(S.plain, '#f0e3b8').at(-0.13 + i * 0.043, 0, 0.158, 0, () => k.quad([-0.018, 1.21, 0.012 * R()], [0.018, 1.21, 0.01], [0.018, 1.3, 0], [-0.018, 1.3, 0])); } },
  { id: 'times', text: 'Read the timetable', ...off(bus, 2.6, 0.62), sx: off(bus, 2.6, 1.5).x, sz: off(bus, 2.6, 1.5).z, say: ['The last bus is at twenty to six. It says "perhaps".', 'Bus 12. Nobody has ever seen buses 1 to 11.'], make: k => { k.mat(S.metal, '#dfe3e0').box(-0.17, 1.28, 0.03, 0.17, 1.7, 0.045, 'z'); sheet(k, 'times', 0.3, 0.38, 1.3, 0.047); } },
  { id: 'plaque', text: 'Read the plaque', ...off(bench, 0, -0.55), sx: off(bench, 0, 0.5).x, sz: off(bench, 0, 0.5).z, say: ['"On this spot in 1911, nothing happened."', 'They had it cast in bronze. Somebody checked the spelling.'], make: k => { k.mat(S.slabs, '#a9a196').box(-0.34, -0.1, -0.24, 0.34, 0.72, 0.1, 'y'); k.mat(S.sign, '#fff').quad([-0.29, 0.725, 0.08], [0.29, 0.725, 0.08], [0.29, 0.86, -0.2], [-0.29, 0.86, -0.2], signUV('plaque')); k.mat(S.slabs, '#a9a196').quad([-0.34, 0.72, 0.1], [0.34, 0.72, 0.1], [0.34, 0.86, -0.24], [-0.34, 0.86, -0.24]); } },
  { id: 'gnomes', text: 'Count the gnomes', ...off(gf, gnomes.drive * -2.2, -1.7), sx: off(gf, gnomes.drive * -2.2, 0.8).x, sz: off(gf, gnomes.drive * -2.2, 0.8).z, reach: 1.5, say: ['Eleven gnomes. All of them facing the house.', 'There were eleven yesterday as well. I think.'], make: (k, { ball }) => { for (let i = 0; i < 11; i++) { const x = -1.5 + (i % 6) * 0.6 + (i > 5 ? 0.3 : 0), z = i > 5 ? -0.75 : 0; k.at(x, 0.02, z, PI + (i === 7 ? 2.6 : 0.1 * Math.sin(i * 5)), () => { k.mat(S.plain, ['#b5382c', '#2f5a86', '#4f7a3a', '#c08a2c'][i % 4]).tube([[0, 0, 0], [0, 0.24, 0]], u => 0.12 - 0.03 * u, 8); k.mat(S.plain, '#d9a98a'); ball(k, 0, 0.3, 0, 0.07, 0.075, 0.07, 8, 5); k.mat(S.plain, '#efece2').tube([[0, 0.29, 0.035], [0, 0.15, 0.11]], u => 0.07 - 0.05 * u, 6); k.mat(S.plain, '#b3261e').tube([[0, 0.34, 0], [0.01, 0.52, -0.02]], u => 0.08 * (1 - u) + 0.004, 8); }); } } },
  { id: 'works', text: 'Read the notice', x: 193.9, z: -10.4, yaw: -PI / 2, sx: 192.9, sz: -10.4, say: ['The council regrets the hole. It regrets the other hole more.', 'Works will finish when they are finished. Fair enough.'], make: k => { k.mat(S.timber, '#a58d6a').box(-0.4, -0.1, -0.06, -0.33, 1.6, 0, 'y').box(0.33, -0.1, -0.06, 0.4, 1.6, 0, 'y'); k.mat(S.plain, '#e9efe9').box(-0.42, 0.98, 0, 0.42, 1.56, 0.02, 'z'); sheet(k, 'council2', 0.8, 0.5, 1.02, 0.022); } },
];
{ const sale = LOTS.filter(l => l.road === 'banksia' && l.side === 1 && l.drive && l.s < 200)[1], f = frameOf(sale.road, sale.side, sale.s), o = off(f, sale.dx - sale.drive * (sale.dw / 2 + 1.0), 3.3); NOTES.push({ id: 'garage', text: 'Look at the sign', ...o, ...at(o, -1.0), say: ['Garage sale on Saturday. Garage included, if nobody stops him.', 'The sign is better than anything he will have in there.'], make: k => { k.mat(S.timber, '#a58d6a').box(-0.03, -0.1, -0.02, 0.03, 0.75, 0.01, 'y'); for (const e of [0, PI]) k.at(0, 0, 0, e, () => sheet(k, 'garage', 0.95, 0.37, 0.7, 0.025)); } }); }
for (const [i, n] of [[0, 'bakery'], [1, 'books'], [7, 'vet'], [3, 'fruit']]) { const w = (shops.s1 - shops.s0 - 6) / 10, f = frameOf('jubilee', 1, shops.s0 + 3 + w * ((i > 3 ? i + 1 : i) + 0.5)); const T = { bakery: ['Four cakes and one cherry each. Closed. It is a kind of cruelty.', 'Lamingtons, tomorrow. A reason to get better.'], books: ['"Boats of the World, volume 2." There is no volume 1 anywhere.', 'All second-hand. The dust is original.'], vet: ['The cat in the window is asleep. It might be for sale. It might be the vet.', 'Please hold your animal. Or let it hold you.'], fruit: ['The ugly ones are cheaper. The very ugly ones are looking at me.', 'A pumpkin with a price on it. We have all been there.'] }[n]; NOTES.push({ id: n, text: 'Look in the window', ...f, sx: f.x + sin(f.yaw) * 1.1, sz: f.z + cos(f.yaw) * 1.1, reach: 1.5, say: T }); }
for (const n of NOTES) { let best = 1e9; for (const t of TILES) { const d = hypot(t.x - n.x, t.z - n.z); if (d < best) { best = d; n.tile = t.id; } } n.y = heightAt(n.x, n.z); }
// at a door that is not for him yet (js/game/reach.js)
export const SHUT = {
  home: { text: 'Try the door', say: ['Locked. Dad is fetching me home, and Dad likes to do things in order.', 'The hospital first. They still have my name on a whiteboard.'] },
  hospital: { text: 'Try the door', say: ['I only got out this morning. They would think I had left something.', 'Not on my first day home. Mum would hear about it before I sat down.'] },
  station: { text: 'Try the door', say: ['No reason to go in. Nothing lost, nothing found, nothing to own up to.', 'Ring for attention, it says. I have had plenty of attention.'] },
  unit: { text: 'Try the gate', say: ['Visitors by arrangement. Nobody has arranged me.', 'There are hens in there. They look at me as if I should have rung first.'] },
  road: { text: 'Try the gate', say: ['Chained. "Try the park, mate, it has grass." Somebody took the time to write that.', 'Diggers only, for now. The park first, then the hole.'] },
  park: { text: 'Try the gate', say: ['Not yet. Mum has somewhere in mind for me, and she likes to say it herself.', 'Shut. The roses are having a lie-in, says the sign.'] },
  bush: { text: 'Try the gate', say: ['Dad wants a word in the garden before I go bush. He has been rehearsing.', 'Not today. Dad says the trees will still be there. He has checked.'] },
};
// said where the way ends
export const ENDSAY = { limit: ['Nothing that way but the highway. Not on foot.', 'No footpath from here on. The road has other plans.'], works: ['Road closed. They mean it, there are cones.', 'Round by the footpath, if I want to see the hole.'] };

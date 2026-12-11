// node tools/test.mjs   World generation + domain + the walkable sim. No browser.
import { generateZone } from '../js/world/generate.js';
import { createDomain, MOMENT } from '../js/sim/domain.js';
import { createSim } from '../js/sim/sim.js';
import { STEP, PLAYER } from '../js/config.js';
let bad = 0; const ok = (c, m, d = '') => { if (!c) bad++; console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${d !== '' ? '  [' + d + ']' : ''}`); };
const bare = (z) => JSON.stringify([z.breakables, z.lights, z.fires, z.ground, z.spawn]);

ok(bare(generateZone(1, 7)) === bare(generateZone(1, 7)), 'same seed gives the same zone');
ok(bare(generateZone(1, 7)) !== bare(generateZone(1, 8)), 'another seed gives another zone');

for (const seed of [1, 2, 3, 11, 99]) {
  const z = generateZone(1, seed), B = z.breakables, t = `seed ${seed}: `;
  ok(B.length > 1200 && B.length < 2600, t + 'breakable count', B.length);
  ok(B.every((b, i) => b.id === i && Number.isFinite(b.x + b.y + b.z + b.rot) && b.maxHp > 0 && b.shape?.hx > 0 && b.shape.hz > 0), t + 'every record is complete');
  ok(B.every((b) => b.above.every((a) => B[a] && a !== b.id && B[a].y >= b.y - 0.01)), t + 'support links point up at real pieces');
  ok([0, 1, 2].every((s) => B.some((b) => b.stage === s)), t + 'city starts in mixed damage stages', [0, 1, 2, 3].map((s) => B.filter((b) => b.stage === s).length).join('/'));
  ok(z.walkable(z.spawn.x, z.spawn.z), t + 'spawn is free');
  // Flood fill from the spawn: the district has to be one connected place, not courtyards behind walls.
  const G = 0.8, seen = new Set(), key = (i, j) => i * 1000 + j, q = [[0, 0]]; let open = 0; seen.add(0);
  while (q.length) { const [i, j] = q.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = key(i + a, j + b); if (seen.has(k)) continue; if (z.walkable(z.spawn.x + (i + a) * G, z.spawn.z + (j + b) * G)) { seen.add(k); q.push([i + a, j + b]); } } }
  let reach = 0; for (let i = -100; i <= 100; i++) for (let j = -100; j <= 100; j++) if (z.walkable(z.spawn.x + i * G, z.spawn.z + j * G)) { open++; if (seen.has(key(i, j))) reach++; }
  ok(reach / open > 0.85, t + 'most open ground is reachable on foot', (reach / open * 100).toFixed(1) + '% of ' + open);
}

const z = generateZone(1, 1), ev = [], d = createDomain({ cx: z.anchor.x, cz: z.anchor.z, radii: z.radii, seed: 32, edge: z.edge, emit: (e) => ev.push(e) });
ok(z.radii[0] === 9 && z.radii.length === 7, 'starts at 9 m with six expansions', z.radii.join());
let grows = true, capped = true, agree = true;
for (let s = 0; s < z.radii.length; s++) for (let k = 0; k < 64; k++) {
  const th = k / 64 * 6.2832; if (s && d.radiusAtStage(th, s) < d.radiusAtStage(th, s - 1) - 1e-6) grows = false;
  if (d.radiusAtStage(th, s) > z.edge(th) + 1e-6) capped = false;
  d.setStage(s); const a = d.borderPoint(th, -0.1), i = d.contains(a.x, a.z), b = d.borderPoint(th, 0.1), o = d.contains(b.x, b.z); if (!i || o) agree = false;
}
ok(grows, 'no direction ever shrinks between stages'); ok(capped, 'never passes the world edge'); ok(agree, 'contains() agrees with the drawn border');
ok(Array.from({ length: 64 }, (_, k) => k / 64 * 6.2832).every((th) => d.radiusAtStage(th, 6) > z.edge(th) - 1e-6), 'last stage covers the whole district');
d.setStage(0); ok(d.expand() && !d.expand(), 'expand() refuses while one is running');
let t = 0, r1 = 0; while (d.phase !== 'idle' && t < 10) { d.step(STEP); t += STEP; if (t < MOMENT.charge * 0.9) r1 = Math.max(r1, d.radius); }
ok(ev.map((e) => e.t).join() === 'domainCharge,domainWave,domainSettled', 'events fire once and in order', ev.map((e) => e.t).join());
ok(r1 <= 9, 'it draws breath before it pushes'); ok(d.stage === 1 && d.radius === z.radii[1], 'lands exactly on the next stage'); ok(Math.abs(t - MOMENT.charge - MOMENT.wave - MOMENT.settle) < 0.1, 'takes as long as MOMENT says', t.toFixed(2));
d.setStage(6); ok(!d.expand(), 'cannot expand past the last stage');

// Measured against the raw boxes, not against the collider's own answer.
const inBox = (b, x, zz, r) => { const c = Math.cos(b.rot), sn = Math.sin(b.rot), dx = x - b.x, dz = zz - b.z, lx = Math.abs(dx * c - dz * sn), lz = Math.abs(dx * sn + dz * c); return Math.hypot(Math.max(0, lx - b.shape.hx), Math.max(0, lz - b.shape.hz)) < r; };
const solids = z.breakables.filter((b) => b.solid && b.stage < 3 && b.y <= 1.5);
ok(solids.length > 300 && solids.every((b) => !z.walkable(b.x, b.z)), 'nobody can stand inside a solid', solids.length + ' solids');
{ const s = createSim({ seed: 1, zone: z, stage: 6 }), p = s.state.player; let through = 0;
  for (let k = 0; k < 48; k++) { p.x = z.spawn.x; p.z = z.spawn.z; p.vx = p.vz = 0; const a = k / 48 * 6.2832; for (let i = 0; i < 500; i++) { s.step({ mx: Math.cos(a), mz: Math.sin(a), dash: i % 50 === 0, aimX: 0, aimZ: 0 }); if (solids.some((b) => inBox(b, p.x, p.z, PLAYER.r * 0.5))) through++; } s.drainEvents(); }
  ok(through < 24, 'running and dashing outwards in 48 directions stops at walls', through + ' of 24000 steps inside'); }

const run = (n) => { const s = createSim({ seed: 5, zone: generateZone(1, 5), stage: 2 }), o = {}; let stuck = 0, worst = 0; for (let i = 0; i < n; i++) { s.step(s.botInput(o)); s.drainEvents(); const p = s.state.player; worst = Math.max(worst, Math.hypot(p.x - p.px, p.z - p.pz)); if (!s.zone.walkable(p.x, p.z, PLAYER.r * 0.8)) stuck++; } return { p: s.state.player, stuck, worst }; };
const a = run(7200), b = run(7200);
ok(a.p.x === b.p.x && a.p.z === b.p.z, 'two minutes of bot play is deterministic'); ok(a.stuck < 72, 'player does not end up inside things', a.stuck + ' of 7200 steps'); ok(a.worst < 0.8, 'collision never teleports', a.worst.toFixed(2) + ' m');
console.log(bad ? `\n${bad} FAILED` : '\nall passed'); process.exit(bad ? 1 : 0);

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
{ const s = createSim({ seed: 1, zone: z, stage: 6, god: true }), p = s.state.player; s.state.calm = true; let through = 0;
  for (let k = 0; k < 48; k++) { p.x = z.spawn.x; p.z = z.spawn.z; p.vx = p.vz = 0; const a = k / 48 * 6.2832; for (let i = 0; i < 500; i++) { s.step({ mx: Math.cos(a), mz: Math.sin(a), dash: i % 50 === 0, aimX: 0, aimZ: 0 }); if (solids.some((b) => b.solid && inBox(b, p.x, p.z, PLAYER.r * 0.5))) through++; } s.drainEvents(); }
  ok(through < 24, 'running and dashing outwards in 48 directions stops at walls', through + ' of 24000 steps inside'); }

const run = (n) => { const s = createSim({ seed: 5, zone: generateZone(1, 5), stage: 2 }), o = {}; let stuck = 0, worst = 0; for (let i = 0; i < n; i++) { s.step(s.botInput(o)); s.drainEvents(); const p = s.state.player; worst = Math.max(worst, Math.hypot(p.x - p.px, p.z - p.pz)); if (!s.zone.walkable(p.x, p.z, PLAYER.r * 0.8)) stuck++; } return { p: s.state.player, stuck, worst }; };
const a = run(7200), b = run(7200);
ok(a.p.x === b.p.x && a.p.z === b.p.z, 'two minutes of bot play is deterministic'); ok(a.stuck < 72, 'player does not end up inside things', a.stuck + ' of 7200 steps'); ok(a.worst < 0.8, 'collision never teleports', a.worst.toFixed(2) + ' m');

// ---- combat ----
const { BOONS, BOON_IDS, FUSIONS } = await import('../js/data/boons.js'), { WEAPONS } = await import('../js/data/weapons.js'), { FOES, ELITES } = await import('../js/data/foes.js'), { BOSSES } = await import('../js/data/bosses.js'), { LIEUTENANTS_A } = await import('../js/data/lieutenants.js'), { LIEUTENANTS_B } = await import('../js/data/lieutenantsB.js');   // lieutenants are checked in tools/lt_test.mjs
const still = { mx: 0, mz: 0, aimX: 0, aimZ: 0 }, bz = generateZone(1, 3);
// A fixed brawl: same seed, same scripted input, so any difference in the digest is the boon's doing.
const brawl = (setup, secs = 14, loadout, harsh) => {
  const s = createSim({ seed: 9, zone: bz, stage: 2, loadout }), S = s.state, P = S.player, W = s.W; S.calm = true; P.x = P.px = harsh ? 22 : 2; P.z = P.pz = harsh ? 12.6 : 8; if (harsh) { s.W.takeBoon('cinder', 3); s.W.takeBoon('rime', 2); } setup?.(s); const seen = {};
  for (let i = 0; i < secs * 60; i++) {
    if (P.hp < 30 && !harsh) P.hp = 60; if (harsh) { P.dread = Math.min(P.dread, 60); if (i === 500) s.W.hurtPlayer(400, {}); } if (i % 100 === 0) for (let k = 0; k < 5; k++) W.spawnFoe(['anomaly', 'swift', 'anomaly', 'stoker', 'brute'][k], P.x + Math.cos(k * 1.26) * 4, P.z + Math.sin(k * 1.26) * 3, {});
    if (i % 170 === 80 && !P.inv) s.W.hurtPlayer(22, { name: 'test', by: S.foes.find((e) => e.hp > 0 && !e.boss) }); if (i === 300) { S.orb.v = S.orb.need; S.orb.full = true; } if (i % 120 === 60) W.put('mote', P.x + 1, P.z, 1);
    s.step({ ...still, mx: Math.sin(i / 50) * 0.6, mz: Math.cos(i / 37) * 0.4, attack: true, dash: i % (harsh ? 15 : 90) === 10, skill1: i % 200 === 20, skill2: i % 260 === 130, expand: i === 301 }); if (S.choice) s.act({ t: 'pick', i: 0 });
    for (const e of s.drainEvents()) seen[e.t] = (seen[e.t] || 0) + 1;
  }
  return { s, seen, dig: [P.hp, P.x, P.z, P.shield, P.dread, S.kills, S.foes.reduce((a, e) => a + e.hp + e.x, 0), S.stats.maxHp, S.orb.v].map((v) => v.toFixed(4)).join() };
};
const base = brawl(); ok(brawl().dig === base.dig, 'the brawl is deterministic'); ok(base.seen.hit > 20 && base.seen.kill > 5, 'the brawl really fights', `${base.seen.hit} hits ${base.seen.kill} kills`);
ok(BOON_IDS.length - FUSIONS.length >= 45 && FUSIONS.length >= 10, 'boon and fusion counts', `${BOON_IDS.length - FUSIONS.length} + ${FUSIONS.length}`);
// Fusions are compared with their two parents held, so the parents cannot pass for them.
const HR = brawl(null, 14, null, true).dig, dead = [], T = (id) => (BOONS[id].need ? BOONS[id].need : []);
for (const id of BOON_IDS) { const pre = (s) => T(id).forEach((n) => s.W.takeBoon(n, 1)); const ref = T(id).length ? brawl(pre).dig : base.dig, got = brawl((s) => { pre(s); if (process.env.SABOTAGE !== id) s.W.takeBoon(id, 2); }).dig; const add = (s) => { pre(s); if (process.env.SABOTAGE !== id) s.W.takeBoon(id, 3); }; if (got === ref && brawl(add, 14, null, true).dig === (T(id).length ? brawl(pre, 14, null, true).dig : HR)) dead.push(id); }
ok(!dead.length, 'every boon and fusion changes the fight', dead.join(' ') || 'all');
{ let badOffer = 0, n = 0; const ap = { burn: 0, chill: 0 }; for (let k = 1; k <= 60; k++) { const s = createSim({ seed: k, zone: bz, stage: 1 }); s.state.calm = true; for (let i = 0; i < 8; i++) for (const o of s.W.makeOffer()) { n++; const w = BOONS[o.id].wants; if (w) badOffer++; } s.W.takeBoon('cinder', 0); for (let i = 0; i < 8; i++) for (const o of s.W.makeOffer()) if (BOONS[o.id].wants) ap[BOONS[o.id].wants]++; }
  ok(!badOffer && ap.burn > 0 && !ap.chill, 'amplifiers are only offered once something applies the status', `${badOffer} of ${n} early; after Cinder Touch burn ${ap.burn}, chill ${ap.chill}`); }
ok(Object.keys(WEAPONS).length === 7, 'seven weapon classes'); for (const w in WEAPONS) { const r = brawl(null, 10, { weapon: w }); ok(r.seen.kill > 3, `weapon ${w} kills things`, r.seen.kill); }
for (const k in ELITES) { const r = brawl((s) => { for (let i = 0; i < 3; i++) s.W.spawnFoe('anomaly', 4, 8 + i, { elite: k }); }, 10); ok(r.dig !== base.dig && Number.isFinite(+r.dig.split(',')[0]), `elite ${k} runs`); }
for (const k in FOES) { const r = brawl((s) => { s.W.god = true; s.W.spawnFoe(k, 5, 8, {}); }, 6); ok(!/NaN/.test(r.dig), `${k} stays finite`); }
for (const id in BOSSES) { if (BOSSES[id].standin || BOSSES[id].final || (BOSSES[id].mini && id !== 'bailiff') || LIEUTENANTS_A[id] || LIEUTENANTS_B[id]) continue; const s = createSim({ seed: 4, zone: generateZone(1, 4), stage: id === 'landlord' ? 6 : 3, god: true }), S = s.state, seen = {}, o = {}; S.calm = true; S.player.x = 0; S.player.z = 9; const b = s.W.spawnBoss(id, 5, 6.5); for (let i = 0; i < 60 * 240 && !seen.bossGone; i++) { s.step(s.botInput(o)); for (const e of s.drainEvents()) seen[e.t] = (seen[e.t] || 0) + 1; } ok(seen.bossIntro === 1 && seen.bossPhase === b.def.phases.length - 1 && seen.bossGone === 1, `${id}: intro, every phase, dies`, `${seen.bossPhase} phase changes, ${Object.keys(b.def.moves).length} moves`); }
{ const s = createSim({ seed: 2, zone: bz, stage: 5, god: true }); s.state.calm = true; for (let i = 0; i < 120; i++) s.W.spawnFoe(Object.keys(FOES)[i % 6], Math.cos(i) * (4 + i / 12), 6 + Math.sin(i) * (3 + i / 16), {}); const n = s.state.foes.length, t0 = performance.now(); for (let i = 0; i < 600; i++) { s.step(s.botInput({})); s.drainEvents(); } ok(n >= 110, '120 alive, sim cost per step', `${n} alive, ${((performance.now() - t0) / 600).toFixed(3)} ms`); }

// ---- breakage ----
{
  const Z = generateZone(1, 6), B = Z.breakables, mk = (stage = 3) => { const s = createSim({ seed: 3, zone: Z, stage, god: true }); s.state.calm = true; return s; };
  const run = (s, secs, f) => { const seen = {}; for (let i = 0; i < secs * 60; i++) { f?.(i); s.step(still); for (const e of s.drainEvents()) (seen[e.t] ||= []).push(e); } return seen; };
  const closure = (b, out = new Set()) => { for (const id of b.above) if (!out.has(id)) { out.add(id); closure(B[id], out); } return out; };
  // A ground-floor front wall with a tall stack on it.
  const wall = B.filter((b) => b.solid && b.y === 0 && b.bld !== undefined && b.kind.includes('.window') === false && b.shape.hz < 0.2).map((b) => [b, closure(b).size]).sort((a, c) => c[1] - a[1])[0][0];
  let s = mk(); const up = [...closure(wall)], foe = s.W.spawnFoe('brute', wall.x, wall.z + 0.9, {}); foe.stun = 99; const hp0 = foe.hp;
  s.W.hurtPiece(wall, 1e4, { team: 'player' }); let seen = run(s, 4);
  ok(wall.stage === 3 && !wall.solid && Z.walkable(wall.x, wall.z, 0.1), 'a smashed wall becomes rubble you can walk over');
  ok(up.length > 4 && up.every((id) => B[id].fallen && B[id].stage === 3 && B[id].restY === 0), 'everything it held up falls and lands as rubble', up.length + ' pieces');
  ok((seen.rumble?.length || 0) >= up.length && (seen.crash?.length || 0) === up.length, 'each falling piece rumbles first, then crashes once', `${seen.rumble?.length} / ${seen.crash?.length}`);
  ok(foe.hp < hp0, 'falling masonry hurts what stands under it', `${hp0.toFixed(0)} -> ${foe.hp.toFixed(0)}`);
  const before = Z.reset(); ok(before.length > up.length && wall.solid && wall.stage === 0 + (wall.stage) && !Z.walkable(wall.x, wall.z, 0.1), 'zone.reset() puts it all back', before.length + ' restored');

  // Heavy destruction never closes the map: flood from the Anchor before and after.
  const flood = (s) => { s.W.nav.flood(Z.anchor.x, Z.anchor.z + 2.6, 400); const a = Z.size; let n = 0; for (let x = -a.w / 2; x < a.w / 2; x++) for (let z = -a.d / 2; z < a.d / 2; z++) if (s.W.nav.reachable(x + 0.5, z + 0.5)) n++; return n; };
  s = mk(6); const r0 = flood(s); let t0 = performance.now();
  seen = run(s, 12, (i) => { if (i % 6 === 0 && i < 400) { const a = i * 0.37, d = 3 + (i % 60) * 0.7; s.W.impact({ shape: 'circle', x: Math.cos(a) * d * 1.6, z: 2.5 + Math.sin(a) * d, r: 4, el: i % 12 ? '' : 'burn', owner: { boss: true } }, 400, 'foe'); } });
  const ms = performance.now() - t0, gone = B.filter((b) => b.stage === 3).length, r1 = flood(s), A = s.state.zone.arena;
  ok(gone > 250 && (seen.crash?.length || 0) > 20, 'the heavy-destruction run really wrecks the square', `${gone} rubble, ${seen.crash?.length} collapses, ${seen.explode?.length || 0} explosions, ${seen.ignite?.length || 0} fires`);
  ok(r1 >= r0, 'destruction only ever opens ground', `${r0} -> ${r1} reachable cells`);
  ok([[A.x0 + 2, A.z0 + 2], [A.x1 - 2, A.z1 - 2], [0, 6], [A.x0 + 2, A.z1 - 2], [A.x1 - 2, A.z0 + 2]].every(([x, z]) => s.W.nav.reachable(x, z)) && Z.walkable(Z.spawn.x, Z.spawn.z), 'the Anchor and the whole boss arena stay reachable');
  ok(!s.state.falls.length && s.state.fires.length <= 60, 'nothing left hanging, fires within the cap', `${s.state.falls.length} falling, ${s.state.fires.length} fires`);
  ok(ms < 1500, 'a 12 s wrecking run is cheap', ms.toFixed(0) + ' ms');
  const dig = () => B.map((b) => b.stage + (b.burnt > 0.5 ? 4 : 0)).join('');
  const d1 = dig(); Z.reset(); s = mk(6); run(s, 12, (i) => { if (i % 6 === 0 && i < 400) { const a = i * 0.37, d = 3 + (i % 60) * 0.7; s.W.impact({ shape: 'circle', x: Math.cos(a) * d * 1.6, z: 2.5 + Math.sin(a) * d, r: 4, el: i % 12 ? '' : 'burn', owner: { boss: true } }, 400, 'foe'); } });
  ok(dig() === d1, 'destruction and fire are deterministic');

  // Fire: catches, spreads, chars, goes out, never passes the cap.
  s = mk(); const cafe = Z.buildings.find((b) => b.name === 'Cafe Cinder'), seed = cafe.segs.map((id) => B[id]).find((b) => b.flammable && b.y === 0 && b.burnt < 0.5);
  s.W.ignite(seed, 1); let peak = 0; seen = run(s, 40, () => { peak = Math.max(peak, s.state.fires.length); });
  const burnt = cafe.segs.filter((id) => B[id].burnt >= 1).length;
  ok((seen.ignite?.length || 0) > 4 && burnt > 4, 'a fire spreads through a wooden building and chars it', `${seen.ignite?.length} ignitions, ${burnt} charred`);
  Z.reset(); s = mk(); for (const b of B) if (b.flammable) s.W.ignite(b, 1); peak = 0; run(s, 3, () => { peak = Math.max(peak, s.state.fires.length); });
  ok(peak === 60, 'simultaneous fires are capped at 60', peak);
  run(s, 60); ok(s.state.fires.length < 60, 'fires burn out', s.state.fires.length + ' still burning after 63 s');

  // Cars and gas bottles go off after a fuse; the blast hurts anomalies and the player (lightly) and spreads.
  Z.reset(); s = mk(); const car = B.find((b) => b.kind === 'car.red' && Math.abs(b.x) < 40), cf = s.W.spawnFoe('anomaly', car.x, car.z + 2.4, {}); cf.stun = 99; const chp = cf.hp;
  s.W.hurtPiece(car, 80, { team: 'player' }); seen = run(s, 0.8);
  ok(car.fuse > 0 && !seen.explode, 'a wrecked car catches and waits on a fuse', car.fuse?.toFixed(2));
  seen = run(s, 5); ok(seen.explode?.some((e) => e.id === car.id) && car.spent && car.stage === 2 && car.solid, 'then explodes and stays as a burnt shell');
  ok(cf.hp < chp, 'the blast hurts anomalies near it');
  Z.reset(); s = mk(); s.W.god = false; const can = B.find((b) => b.kind === 'canister'), P = s.state.player; P.x = P.px = can.x + 1.4; P.z = P.pz = can.z + 0.6; const php = P.hp;
  s.W.ignite(can, 1); seen = run(s, 2); ok(seen.explode?.length >= 1 && P.hp < php && P.hp > php - 20, 'a gas bottle goes off quickly and hurts the player only a little', `${php.toFixed(0)} -> ${P.hp.toFixed(0)}`);

  // The Landlord trashes the square.
  Z.reset(); s = mk(6); s.state.player.x = 0; s.state.player.z = 9; const LL = s.W.spawnBoss('landlord', 5, 6.5); let br = 0; for (let i = 0; i < 60 * 70; i++) { s.step(s.botInput({})); for (const e of s.drainEvents()) if (e.t === 'break' && e.team === 'boss') br++; }
  ok(br > 15, 'the Landlord breaks the square while he fights', br + ' pieces'); void LL; Z.reset();
}

// ---- bestiary (lane 5): every anomaly, elite and mini-boss of Dimensions 1-10 ----
{ const { bestiaryTests } = await import('./bestiary_test.mjs'); await bestiaryTests(ok); }

// ---- rpg (lane 4) ----
{ const { rpgTests } = await import('./rpg_test.mjs'); await rpgTests(ok); }

// ---- the master boss (lane 8b): its own harness, run as a child so its gates stay in one place ----
{ const { spawnSync } = await import('node:child_process'); const r = spawnSync(process.execPath, [new URL('./choroch_test.mjs', import.meta.url).pathname], { encoding: 'utf8' }); ok(r.status === 0, 'choroch_test.mjs: Cho’roch, the reveal and the Mimic', r.status === 0 ? '' : r.stdout.split('\n').filter((l) => l.startsWith('FAIL')).join(' | ')); }

// ---- secrets, companions, titles (lane 9a) ----
{ const { secretsTests } = await import('./secrets_test.mjs'); await secretsTests(ok); }
{ const { storyTests } = await import('./story_test.mjs'); await storyTests(ok); }

console.log(bad ? `\n${bad} FAILED` : '\nall passed'); process.exit(bad ? 1 : 0);

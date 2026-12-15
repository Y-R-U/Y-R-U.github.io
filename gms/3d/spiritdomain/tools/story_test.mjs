// Story, survivors, quests, endless and the Sanctum layout (lane 9b). Run alone (node tools/story_test.mjs) or from tools/test.mjs.
import { generateZone } from '../js/world/generate.js';
import { createSim } from '../js/sim/sim.js';
import { OPENING, ARRIVAL, EXPAND, CLEAR, SURVIVOR as LINES, ENDLESS_LINES, LT_LINE, fill } from '../js/data/story.js';
import { SURVIVORS, SURVIVOR, survivorsOf, ROLE, LEGACY, REACH_TALK } from '../js/data/survivors.js';
import { QUESTS, questsOf } from '../js/data/quests.js';
import { ENDLESS, MILESTONES, endlessZone, endlessCity, isEcho } from '../js/data/endless.js';
import { COURT, PROPS, SPOTS, HERO } from '../js/data/sanctum.js';
import { ZONES, CURVE } from '../js/data/zones.js';
import { BOSSES } from '../js/data/bosses.js';
import { TITLES } from '../js/data/titles.js';
import * as M from '../js/meta/meta.js';
import * as SV from '../js/meta/save.js';
import * as QM from '../js/meta/quests.js';
import * as EM from '../js/meta/endless.js';

const still = { mx: 0, mz: 0, aimX: 0, aimZ: 0 };
const store = () => { const d = {}; return { getItem: (k) => d[k] ?? null, setItem: (k, v) => { d[k] = String(v); }, removeItem: (k) => { delete d[k]; } }; };
const roundTrip = (m) => { const s = store(); SV.writeSave(m, s); return SV.loadSave(s).meta; };
const dims = Array.from({ length: 10 }, (_, i) => i + 1);
const short = (t) => typeof t === 'string' && t.length > 0 && t.length <= 110;

export async function storyTests(ok) {
  // ---- story data ----
  const op = OPENING.lines;
  ok(op.length >= 4 && OPENING.end <= 30 && op.every((l) => l.at + l.dur <= OPENING.end + 0.5 && short(l.text)) && OPENING.light < OPENING.wake && OPENING.wake < OPENING.end, 'opening: under 30 s, every line short and inside it', `${OPENING.end} s, ${op.length} lines`);
  ok(dims.every((d) => ARRIVAL[d]?.length >= 1 && ARRIVAL[d].every(([w, t]) => typeof w === 'string' && short(t))), 'an arrival line for every dimension');
  ok(dims.every((d) => EXPAND[d] && Object.keys(EXPAND[d]).length >= 1 && Object.keys(EXPAND[d]).length <= 2 && Object.values(EXPAND[d]).every(([, t]) => short(t))), '1-2 expansion lines for every dimension');
  ok(dims.every((d) => CLEAR[d]?.length >= 1) && dims.filter((d) => CLEAR[d].some(([w]) => /Cho.roch/.test(w))).length >= 8, 'a clear beat per dimension, most tie back to Cho\'roch');
  const lts = [...new Set(Object.values(ZONES).map((z) => z.boss))];
  ok(lts.every((id) => BOSSES[id] && short(BOSSES[id].line || '')) && BOSSES.landlord.line === LT_LINE.landlord, 'every lieutenant has an intro line', lts.join(' '));
  ok(SURVIVORS.every((s) => LINES[s.id] && short(LINES[s.id].seen) && short(LINES[s.id].rescue) && short(LINES[s.id].home)), 'every survivor has seen / rescue / home lines');
  ok(['arrive', 'echo', 'clear'].every((k) => ENDLESS_LINES[k]?.length && ENDLESS_LINES[k].every(([, t]) => short(t) && !fill(t, 7).includes('{n}'))), 'endless lines exist and fill in the depth');

  // ---- survivors: tables and placement ----
  ok(SURVIVORS.length === 12 && new Set(SURVIVORS.map((s) => s.id)).size === 12 && dims.every((d) => survivorsOf(d).length >= 1), '12 survivors, at least one in every dimension');
  ok(Object.values(ROLE).every((id) => SURVIVOR[id]) && LEGACY.every((id) => SURVIVOR[id]) && Object.entries(ROLE).every(([r, id]) => SURVIVOR[id].role === r), 'shopkeeper, smith, seer and archivist are rescued people');
  let placedAll = true, ring = true, info = [];
  const zones = {};
  for (const d of dims) {
    const z = zones[d] = generateZone(d, 1);
    for (const s of z.survivors) {
      const r = Math.hypot(s.x - z.anchor.x, s.z - z.anchor.z);
      if (!s.placed) placedAll = false;
      if (!(r > z.radii[s.stage - 1] && r < z.radii[s.stage])) { ring = false; info.push(`${s.id} r=${r.toFixed(1)}`); }
    }
  }
  ok(placedAll && dims.every((d) => zones[d].survivors.length === survivorsOf(d).length), 'every survivor placed on reachable, walkable ground');
  ok(ring, 'each survivor stands inside the domain at its stage and outside it one stage before', info.join(', '));
  ok(JSON.stringify(generateZone(2, 1).survivors) === JSON.stringify(zones[2].survivors), 'placement is deterministic');

  // ---- sim: rescue flow ----
  function walk(dim, id, kill) {
    const z = generateZone(dim, 1), sv = SURVIVOR[id], spot = z.survivors.find((s) => s.id === id);
    const s = createSim({ seed: 1, zone: z, stage: sv.stage, dim, loadout: { survivors: [] }, god: true }), S = s.state, P = S.player, seen = {};
    S.calm = false; const at = (x, zz, n) => { for (let i = 0; i < n; i++) { P.x = P.px = x; P.z = P.pz = zz; s.step(still); for (const e of s.drainEvents()) (seen[e.t] ||= []).push(e); } };
    at(spot.x + 7, spot.z, 30); at(spot.x + 1.2, spot.z, 30);
    if (kill) { for (const f of S.foes) if (f.guard === id) f.hp = 0; at(spot.x + 1.2, spot.z, 30); }
    return { seen, S, st: S.survivors.find((x) => x.id === id) };
  }
  const plain = walk(1, 'okafor', false);
  ok(plain.seen.survivorSeen?.[0]?.id === 'okafor' && plain.seen.rescue?.length === 1 && plain.st.state === 'done', 'walk up to a survivor: seen, then rescued once');
  const guarded = walk(1, 'pip', false);
  ok(guarded.seen.survivorPack?.[0]?.n === 3 && guarded.seen.survivorGuarded?.length >= 1 && !guarded.seen.rescue, 'a guarded survivor calls a pack and cannot be reached while it lives', `${guarded.S.foes.filter((f) => f.guard === 'pip').length} guards`);
  const freed = walk(1, 'pip', true);
  ok(freed.seen.rescue?.[0]?.id === 'pip', 'clear the pack and the survivor can be reached');
  { const z = generateZone(1, 1), s = createSim({ seed: 1, zone: z, stage: 6, dim: 1, loadout: { survivors: ['okafor', 'pip'] } }); ok(s.state.survivors.length === 0, 'people already home never appear again'); }
  { const z = generateZone(1, 1), s = createSim({ seed: 1, zone: z, stage: 6, dim: 1, loadout: {} }); ok(s.state.survivors.length === 0, 'no survivor list (endless, staged scenes) means nobody on the street'); }

  // ---- meta: rescue, services, saves ----
  const fresh = M.createMeta();
  ok(fresh.survivors.length === 0 && !QM.hasService(fresh, 'shop') && !QM.hasService(fresh, 'smith'), 'a new save starts with nobody and no services');
  QM.rescue(fresh, 'okafor'); QM.rescue(fresh, 'okafor');
  ok(fresh.survivors.join() === 'okafor' && QM.hasService(fresh, 'shop') && !QM.hasService(fresh, 'seer'), 'rescuing Mrs Okafor opens the shop, once');
  ok(roundTrip(fresh).survivors.join() === 'okafor', 'rescued people survive save and load');
  const old = M.createMeta(); delete old.survivors; delete old.quests; old.runs = 4; old.level = 9;
  const oldL = roundTrip(old);
  ok(LEGACY.every((id) => oldL.survivors.includes(id)) && ['shop', 'smith', 'seer', 'archivist'].every((r) => QM.hasService(oldL, r)) && oldL.quests && Array.isArray(oldL.quests.done), 'an old save keeps all four services');
  const blank = M.createMeta(); delete blank.survivors;
  ok(roundTrip(blank).survivors.length === 0, 'an untouched old-format save does not get people for free');

  // ---- quests ----
  ok(QUESTS.length === 30 && dims.every((d) => questsOf(d).length === 3) && new Set(QUESTS.map((q) => q.id)).size === 30, 'three quests per dimension');
  ok(QUESTS.every((q) => SURVIVOR[q.giver] && SURVIVOR[q.giver].dim <= q.dim && q.reward && QM.rewardText(q.reward)), 'every quest has a real giver (rescued by then) and a reward');
  ok(QUESTS.every((q) => q.type !== 'kill' || (ZONES[q.dim].mix.some((m) => m[q.kind]))), 'every kill quest names an anomaly that lives in its dimension');
  const qm = M.createMeta(); QM.rescue(qm, 'okafor'); QM.rescue(qm, 'pip');
  const q1a = questsOf(1)[0], c0 = qm.coins; let paid = [];
  for (let i = 0; i < q1a.n + 5; i++) paid.push(...QM.questEvent(qm, { t: 'kill', kind: q1a.kind }, { zone: 1 }));
  ok(paid.length === 1 && qm.quests.done.includes(q1a.id) && qm.coins === c0 + q1a.reward.coins, 'kill quest counts kills and pays exactly once', `${qm.coins - c0} coins`);
  ok(QM.questEvent(qm, { t: 'kill', kind: q1a.kind }, { zone: 1, endless: true }).length === 0 && !QM.questEvent(qm, { t: 'kill', kind: 'eel' }, { zone: 2 }).length, 'endless and other dimensions do not count');
  const rush = questsOf(1).find((q) => q.type === 'rush');
  ok(!QM.questEvent(qm, { t: 'domainSettled', stage: rush.stage }, { zone: 1, time: rush.secs + 1 }).length && QM.questEvent(qm, { t: 'domainSettled', stage: rush.stage }, { zone: 1, time: rush.secs - 1 }).length === 1, 'rush quest: too slow fails, in time pays');
  const sec = questsOf(1).find((q) => q.type === 'secret'); qm.secrets.push('d1sword');
  const secDone = QM.questCheck(qm, 1);
  ok(secDone.length === 1 && secDone[0].id === sec.id, 'secret quest: a secret found earlier pays when checked');
  const cl = M.createMeta(); QM.rescue(cl, 'dev'); const clean = questsOf(2).find((q) => q.type === 'clean');
  ok(!QM.questEvent(cl, { t: 'complete' }, { zone: 2, anchored: true }).length && QM.questEvent(cl, { t: 'complete' }, { zone: 2, anchored: false })[0]?.id === clean.id, 'clean quest: an Anchor run does not count, a clean one does');
  ok(questsOf(2).filter((q) => q.giver === 'hollis').every((q) => QM.questState(cl, q).locked), 'quests from someone not yet rescued are locked');
  const qBack = roundTrip(qm);
  ok(qBack.quests.done.length === qm.quests.done.length && QM.questEvent(qBack, { t: 'kill', kind: q1a.kind }, { zone: 1 }).length === 0, 'quest progress survives save and load, never pays twice');

  // ---- endless: data ----
  const curve0 = JSON.stringify(CURVE), zones0 = JSON.stringify(ZONES);
  const Z = dims.concat(Array.from({ length: 40 }, (_, i) => i + 11)).map((d) => endlessZone(d));
  const finite = (o) => Object.values(o).every((v) => typeof v !== 'number' || Number.isFinite(v));
  ok(Z.every((z, i) => z.id === endlessCity(i + 1) && z.depth === i + 1 && finite(z) && z.quota.every(Number.isFinite) && BOSSES[z.boss] && BOSSES[z.mini.boss]), 'depths 1-50: finite, a real lieutenant and mini every time');
  ok(Z.every((z, i) => !i || (z.hp > Z[i - 1].hp && z.dmg > Z[i - 1].dmg && z.bossHp > Z[i - 1].bossHp)), 'life and damage rise every depth', `hp ${Z[0].hp.toFixed(0)} -> ${Z[49].hp.toFixed(0)}`);
  ok(JSON.stringify(endlessZone(37)) === JSON.stringify(Z[36]) && Z.filter((z) => z.echo).length === 10 && Z.every((z) => z.echo === isEcho(z.depth) && (!z.echo || z.mini.boss === 'usher')), 'deterministic; a Cho\'roch echo every 5th depth');
  ok(new Set(Z.map((z) => z.boss)).size >= 6 && Z.every((z) => z.guests.length === 2 && !z.guests.includes(z.id)), 'mixed rosters and a spread of lieutenants');

  // ---- endless: sim smoke 1-50 ----
  const runs = {}; let allFinite = true, allBoss = true;
  function depthRun(d) {
    const zd = endlessZone(d), zone = generateZone(zd.id, 1);
    const s = createSim({ seed: 7, zone, stage: 0, dim: zd.id, zd, level: 30, god: true }), S = s.state, o = {};
    let dig = 0;
    for (let i = 0; i < 240; i++) { s.step(s.botInput(o)); s.drainEvents(); if (!Number.isFinite(S.player.x + S.player.z + S.orb.v)) allFinite = false; dig = (dig * 31 + S.foes.length + Math.round(S.player.x * 10)) % 1e9; }
    S.calm = true; const b = s.W.spawnBoss(zd.boss, S.player.x + 5, S.player.z);
    if (!b || Math.abs(b.maxHp - zd.bossHp) > 1e-6 * zd.bossHp) allBoss = false;
    for (let i = 0; i < 120; i++) { s.step(s.botInput(o)); s.drainEvents(); }
    if (!Number.isFinite(b.x + b.z + b.hp)) allFinite = false;
    return (dig * 31 + Math.round(b.hp)) % 1e9;
  }
  const t0 = Date.now();
  for (let d = 1; d <= 50; d++) runs[d] = depthRun(d);
  ok(allFinite, 'endless sim depths 1-50: finite', `${((Date.now() - t0) / 1000).toFixed(1)} s`);
  ok(allBoss, 'every depth spawns its lieutenant at the endless life, not the campaign one');
  ok([1, 12, 50].every((d) => depthRun(d) === runs[d]), 'endless replays identically from the same seed (depths 1, 12, 50)');

  // ---- endless: meta loop to 50 ----
  const em = M.createMeta(); em.endless = true; EM.beginEndless(em); let rnd = 1; const rand = () => ((rnd = (rnd * 16807) % 2147483647) / 2147483647);
  const allPaid = [];
  for (let d = 1; d <= 50; d++) {
    const zd = endlessZone(em.endlessRun.depth), s = createSim({ seed: d, zone: generateZone(zd.id, 1), stage: 0, dim: zd.id, zd, loadout: EM.endlessLoadout(em) });
    allPaid.push(...EM.onEndlessClear(em, s.state, rand).paid.map((p) => p.depth));
  }
  ok(em.endlessBest === 50 && em.endlessRun.depth === 51, 'cleared 50 depths: best depth 50, next is 51');
  ok(allPaid.join() === Object.keys(MILESTONES).join() && em.titles.includes('deepWalker'), 'each milestone paid once, Deep Walker at 25', allPaid.join(' '));
  const eBack = roundTrip(em);
  ok(eBack.endlessBest === 50 && eBack.endlessRun?.depth === 51 && eBack.endlessPaid.length === Object.keys(MILESTONES).length, 'best depth, the run and paid milestones survive save and load');
  const died = EM.onEndlessDeath(eBack, { player: { level: eBack.level, xp: eBack.xp, coins: eBack.coins }, run: { coins: 0 }, kills: 0 });
  ok(died.depth === 51 && eBack.endlessRun === null && eBack.endlessBest === 50, 'death ends the run and keeps the record');
  ok(JSON.stringify(CURVE) === curve0 && JSON.stringify(ZONES) === zones0, 'fifty endless depths leave the campaign curve and zones untouched');
  ok(TITLES.deepWalker && TITLES.goodCompany, 'Deep Walker and Good Company titles exist');

  // ---- Sanctum layout: can you walk to everything? ----
  const g = 0.2, rad = 0.35, W = Math.round((COURT.x1 - COURT.x0) / g) + 1, H = Math.round((COURT.z1 + 1.2 - COURT.z0) / g) + 1;
  const cx = (i) => COURT.x0 + i * g, cz = (j) => COURT.z0 + j * g;
  const solid = PROPS.filter((p) => p.hx > 0 && p.hz > 0).map((p) => { const turn = Math.abs(Math.sin(p.ry || 0)) > 0.7; return { x: p.x, z: p.z, hx: turn ? p.hz : p.hx, hz: turn ? p.hx : p.hz, id: p.id }; });
  const people = SURVIVORS.map((s) => ({ x: s.station[0], z: s.station[1], hx: 0.25, hz: 0.25, id: s.id }));
  const free = (x, z) => x > COURT.x0 + rad && x < COURT.x1 - rad && z > COURT.z0 + rad && z < COURT.z1 + 1.2 && ![...solid, ...people].some((b) => Math.abs(x - b.x) < b.hx + rad && Math.abs(z - b.z) < b.hz + rad);
  const seen = new Uint8Array(W * H), start = [Math.round((HERO[0] - COURT.x0) / g), Math.round((HERO[1] - COURT.z0) / g)], q = [start];
  ok(free(HERO[0], HERO[1]), 'the hero stands on open floor');
  seen[start[1] * W + start[0]] = 1;
  while (q.length) { const [i, j] = q.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, y = j + b; if (x < 0 || y < 0 || x >= W || y >= H || seen[y * W + x] || !free(cx(x), cz(y))) continue; seen[y * W + x] = 1; q.push([x, y]); } }
  const near = (x, z, r) => { for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (seen[j * W + i] && Math.hypot(cx(i) - x, cz(j) - z) <= r) return true; return false; };
  const missSpot = Object.entries(SPOTS).filter(([, [x, z]]) => !near(x, z, 1.9)).map(([k]) => k);
  const missPerson = SURVIVORS.filter((s) => !near(s.station[0], s.station[1], 1.0)).map((s) => s.id);
  ok(!missSpot.length, 'every Sanctum station (shop, smith, seer, archive, companions, quests, endless door, anchor) can be walked to', missSpot.join(' '));
  ok(!missPerson.length, 'every rescued survivor can be walked up to', missPerson.join(' '));
  ok(near(0, COURT.z1 + 0.9, 0.3), 'the gate is open: the courtyard reaches the street');
  ok(SURVIVORS.every((s) => s.station[0] > COURT.x0 && s.station[0] < COURT.x1 && s.station[1] > COURT.z0 && s.station[1] < COURT.z1), 'every station is inside the walls');
}

if (import.meta.url === `file://${process.argv[1]}`) {
  let bad = 0; const ok = (c, m, d = '') => { if (!c) bad++; console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${d !== '' ? '  [' + d + ']' : ''}`); };
  await storyTests(ok); console.log(bad ? `${bad} FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
}

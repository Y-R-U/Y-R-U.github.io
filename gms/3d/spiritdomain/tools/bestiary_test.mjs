// node tools/bestiary_test.mjs   Every anomaly, elite and mini-boss of every dimension: spawns, acts, stays finite, dies, repeats.
import { generateZone } from '../js/world/generate.js';
import { createSim } from '../js/sim/sim.js';
import { FOES, ELITES } from '../js/data/foes.js';
import { BOSSES } from '../js/data/bosses.js';
import { ZONES } from '../js/data/zones.js';
import { BOONS } from '../js/data/boons.js';
import * as M from '../js/meta/meta.js';

let Z = generateZone(1, 3);
export async function bestiaryTests(ok) {
  const still = { mx: 0, mz: 0, aimX: 0, aimZ: 0 };
  // One anomaly against a god-mode player that walks in circles: what does it do, and is it the same twice?
  // fresh: a new district; reset() can re-add broken props to the collider in a different order.
  const trial = (kind, dim, elite, fresh) => {
    if (fresh) Z = generateZone(1, 3); else Z.reset(); const s = createSim({ seed: 11, zone: Z, stage: 3, dim, god: true }), S = s.state, P = S.player, W = s.W; S.calm = true; P.x = P.px = 2; P.z = P.pz = 8;
    const e = W.spawnFoe(kind, 7, 8, { elite }); const seen = {}; let finite = true, acts = new Set();
    for (let i = 0; i < 60 * 9; i++) { s.step({ ...still, mx: Math.sin(i / 70), mz: Math.cos(i / 70) * 0.6 }); for (const v of s.drainEvents()) seen[v.t] = (seen[v.t] || 0) + 1; acts.add(e.act); for (const f of S.foes) if (!Number.isFinite(f.x + f.z + f.hp + f.yaw)) finite = false; if (!Number.isFinite(P.x + P.z + P.hp)) finite = false; }
    let dead = e.dead; for (let i = 0; i < 60 * 8 && !dead; i++) { if (!e.ghost) W.hurtFoe(e, 1e5, { src: 'skill' }); s.step({ ...still, mx: e.x - P.x, mz: e.z - P.z }); s.drainEvents(); dead = e.dead; }
    return { e, seen, finite, acts, dead, dig: [P.x, P.z, ...S.foes.map((f) => f.x + f.z * 3 + f.hp)].map((v) => v.toFixed(3)).join() };
  };
  const bad = { act: [], finite: [], dead: [], det: [] };
  for (const k in FOES) {
    const d = FOES[k].zone || 1, r = trial(k, Math.max(1, d), undefined, true), helper = FOES[k].helper;
    if (!helper && !r.acts.has('wind')) bad.act.push(k); if (!r.finite) bad.finite.push(k); if (!r.dead) bad.dead.push(k);
    if (trial(k, Math.max(1, d), undefined, true).dig !== r.dig) bad.det.push(k);
  }
  const n = Object.keys(FOES).length;
  ok(!bad.act.length, `every anomaly winds up an attack within 9 s (${n})`, bad.act.join(' ') || 'all');
  ok(!bad.finite.length, 'every anomaly stays finite', bad.finite.join(' ') || 'all');
  ok(!bad.dead.length, 'every anomaly can be killed', bad.dead.join(' ') || 'all');
  ok(!bad.det.length, 'every anomaly is deterministic', bad.det.join(' ') || 'all');
  const per = {}; for (const k in FOES) if (FOES[k].zone >= 2 && !FOES[k].helper && !FOES[k].mutant) per[FOES[k].zone] = (per[FOES[k].zone] || 0) + 1;
  ok([2, 3, 4, 5, 6, 7, 8, 9, 10].every((z) => per[z] >= 4), 'at least four unique anomalies in each of Dimensions 2-10', JSON.stringify(per));
  { const el = []; for (const k in ELITES) { const r = trial('anomaly', 6, k); if (!r.finite || !r.dead) el.push(k); } ok(Object.keys(ELITES).length >= 14 && !el.length, `every elite runs and dies (${Object.keys(ELITES).length})`, el.join(' ') || 'all'); }
  // Mini-bosses: intro, every phase, death, against the bot in god mode.
  const minis = Object.keys(BOSSES).filter((id) => BOSSES[id].mini), fail = [];
  for (const id of minis) { Z.reset(); const s = createSim({ seed: 4, zone: Z, stage: 3, dim: 1, god: true }), S = s.state, seen = {}, o = {}; S.calm = true; S.player.x = 0; S.player.z = 9; const b = s.W.spawnBoss(id, 5, 6.5); let fin = true;
    for (let i = 0; i < 60 * 240 && !seen.bossGone; i++) { s.step(s.botInput(o)); for (const v of s.drainEvents()) seen[v.t] = (seen[v.t] || 0) + 1; if (!Number.isFinite(b.x + b.z + b.hp)) fin = false; }
    if (!(seen.bossIntro === 1 && seen.bossPhase === b.def.phases.length - 1 && seen.bossGone === 1 && fin && Object.keys(b.def.moves).length >= 2)) fail.push(id); }
  ok(minis.length >= 10 && !fail.length, `every mini-boss: intro, both phases, 2+ attacks, dies (${minis.length})`, fail.join(' ') || 'all');
  ok([2, 3, 4, 5, 6, 7, 8, 9, 10].every((z) => BOSSES[ZONES[z].mini.boss]?.zone === z && BOSSES[ZONES[z].boss]), 'each dimension has its own mini-boss and a lieutenant entry');
  // Each dimension plays: a minute of bot play spawns its own roster and nothing goes NaN.
  const play = []; for (let z = 2; z <= 10; z++) { Z.reset(); const s = createSim({ seed: z, zone: Z, stage: 3, dim: z, god: true }), o = {}, kinds = new Set(); for (let i = 0; i < 60 * 50; i++) { s.step(s.botInput(o)); s.drainEvents(); for (const f of s.state.foes) kinds.add(f.kind); } const P = s.state.player; if (!Number.isFinite(P.x + P.hp) || ![...kinds].some((k) => FOES[k].zone === z)) play.push(z); }
  ok(!play.length, 'Dimensions 2-10 each play their own anomalies', play.join(' ') || 'all');
  { Z.reset(); const s = createSim({ seed: 2, zone: Z, stage: 5, dim: 7, god: true }); s.state.calm = true; const K = Object.keys(FOES).filter((k) => !FOES[k].helper); for (let i = 0; i < 120; i++) s.W.spawnFoe(K[i % K.length], Math.cos(i) * (4 + i / 12), 6 + Math.sin(i) * (3 + i / 16), {}); const t0 = performance.now(); for (let i = 0; i < 600; i++) { s.step(still); s.drainEvents(); } ok(s.state.foes.length >= 110, '120 mixed anomalies, sim cost per step', `${s.state.foes.length} alive, ${((performance.now() - t0) / 600).toFixed(3)} ms`); }
  // Late careers carry every boon in: a level-up with nothing left to offer must not open an empty picker (it waited for ever).
  { Z.reset(); const L = M.loadout(M.createMeta()); L.boons = Object.keys(BOONS).map((id) => ({ id, tier: 4 })); const s = createSim({ seed: 3, zone: Z, dim: 6, loadout: L, god: true }), S = s.state;
    S.picksDue = 2; const t0 = S.time; for (let i = 0; i < 240; i++) s.step(still); ok(!S.choice?.opts?.length === !S.choice && S.time > t0 + 3, 'no empty boon picker when every boon is maxed', `${S.run.boons.length} boons, ${S.choice ? S.choice.opts.length + ' options open' : 'no picker'}`); }
  Z.reset();
}
if (import.meta.url === `file://${process.argv[1]}`) { let bad = 0; await bestiaryTests((c, m, d = '') => { if (!c) bad++; console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${d !== '' ? '  [' + d + ']' : ''}`); }); process.exit(bad ? 1 : 0); }

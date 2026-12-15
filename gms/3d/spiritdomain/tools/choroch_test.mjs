// Cho'roch, the reveal, the Mimic and the full clear (Dimension 10).   node tools/choroch_test.mjs [--v] [--tune] [--break phase|reveal]
//   default   the gates: intro, all 4 phases, every move, the reveal (and its skip), the Mimic copying your weapon, the end
//             flags in meta and through a save, finite, deterministic, killable
//   --tune    fight lengths with a mortal bot at the D10 normal band (lives lost are refilled and counted)
//   --break   deletes a phase (or the reveal) first; the gates must then fail
import { generateZone } from '../js/world/generate.js';
import { createSim } from '../js/sim/sim.js';
import { BOSSES } from '../js/data/bosses.js';
import { REVEAL } from '../js/data/choroch.js';
import * as M from '../js/meta/meta.js';
import { writeSave, loadSave } from '../js/meta/save.js';
import { band } from './bands.mjs';
const A = process.argv, V = A.includes('--v'), BRK = A.includes('--break') ? A[A.indexOf('--break') + 1] : '';
let fails = 0; const ok = (c, what, info = '') => { if (!c) fails++; console.log(`${c ? 'ok  ' : 'FAIL'} ${what}${info ? '  (' + info + ')' : ''}`); };
const def = BOSSES.lt10;
if (BRK === 'phase') { def.phases.splice(2, 1); def.phases[1].at = 0.25; }
if (BRK === 'reveal') delete def.onDown;
const ZONE = generateZone(10, 4);

function fight(seed, o = {}) {
  const meta = band(10, o.band || 'normal', seed), s = createSim({ seed, zone: ZONE, dim: 10, stage: 6, god: o.god ?? true, level: 47, loadout: M.loadout(meta) }), S = s.state, P = S.player, W = s.W;
  if (o.weapon) P.weapon = o.weapon;
  S.calm = true; P.x = P.px = 0; P.z = P.pz = 8; const b = W.spawnBoss('lt10', 0, 6.5); const r = { seen: {}, moves: {}, mm: {}, ph: [], mph: [], lines: [], copies: {}, b, s, S, meta, dig: 0, finite: true, z0: b.z, seated: !!(b.y > 0), lives: 0, hurtInReveal: 0, revealOn: -1, revealOff: -1, mimicAt: -1, introZ: 0, chT: 0 };
  let t = 0, maxH = 0;
  for (let i = 0; i < 60 * (o.secs || 420) && !(r.seen.complete && S.overT > 0.5); i++) {
    if (o.skipAt !== undefined && S.reveal && S.reveal.t > o.skipAt) s.act({ t: 'skip' });
    s.step(s.botInput({})); t++; maxH = Math.max(maxH, S.hazards.length);
    if (!o.god && S.over === 'dead') { r.lives++; S.over = null; S.overT = 0; P.hp = W.st.maxHp; P.action = 'idle'; P.t = P.dur = 0; P.inv = 1.5; }
    for (const e of s.drainEvents()) {
      r.seen[e.t] = (r.seen[e.t] || 0) + 1; const sec = +(t / 60).toFixed(1);
      if (e.t === 'bossMove') (e.id === 'lt10' ? r.moves : r.mm)[e.move] = ((e.id === 'lt10' ? r.moves : r.mm)[e.move] || 0) + 1;
      if (e.t === 'bossPhase') (e.id === 'lt10' ? r.ph : r.mph).push(sec);
      if (e.t === 'line') r.lines.push(e.text);
      if (e.t === 'mimicCopy') r.copies[e.shape] = (r.copies[e.shape] || 0) + 1;
      if (e.t === 'reveal') { if (e.on) { r.revealOn = sec; r.chT = sec; } else r.revealOff = sec; }
      if (e.t === 'hurt' && S.reveal) r.hurtInReveal++;
      if (e.t === 'bossIntro' && e.id === 'mimic10') r.mimicAt = sec;
    }
    if (t === Math.round(60 * (def.intro - 0.05))) r.introZ = b.z;
    if (!Number.isFinite(b.x + b.z + b.hp + P.x + P.z + P.hp)) r.finite = false;
    if (i % 30 === 0) r.dig = (r.dig * 31 + Math.round(b.x * 100) + Math.round(S.boss?.hp || 0) + S.hazards.length + Math.round(P.x * 10)) % 1e9;
  }
  r.secs = t / 60; r.maxH = maxH; r.leftover = !!(S.safe || S.tether || S.strobe || S.fold || S.walls?.length || S.reveal); return r;
}

if (A.includes('--tune')) {
  for (const kind of ['normal', 'ascended']) for (const seed of [4, 5, 6, 7]) {
    const r = fight(seed, { god: false, band: kind, secs: 600 }), mins = r.secs / 60, ch = r.revealOn, mi = r.revealOff >= 0 ? r.secs - r.revealOff : -1;
    console.log(`${kind} seed ${seed}: ${r.S.over || 'timeout'} in ${r.secs.toFixed(0)} s (Cho'roch ${ch.toFixed(0)} s, reveal ${(r.revealOff - r.revealOn).toFixed(1)} s, Mimic ${mi.toFixed(0)} s), lives lost ${r.lives} (${(r.lives / mins).toFixed(2)}/min), phases at ${r.ph.join(', ')}`);
  }
  process.exit(0);
}

const r = fight(4), r2 = fight(4), all = Object.keys(def.moves), used = { ...r.moves }, mAll = Object.keys(BOSSES.mimic10.moves), mUsed = { ...r.mm }, U = { ...r.seen };
for (let k = 5; k < 9 && (all.some((m) => !used[m]) || mAll.some((m) => !mUsed[m])); k++) { const f = fight(k); for (const [m, n] of Object.entries(f.moves)) used[m] = (used[m] || 0) + n; for (const [m, n] of Object.entries(f.mm)) mUsed[m] = (mUsed[m] || 0) + n; for (const [e, n] of Object.entries(f.seen)) U[e] = (U[e] || 0) + n; if (f.leftover) U.stuck = 1; }
const miss = all.filter((m) => !used[m]), mMiss = mAll.filter((m) => !mUsed[m]);
ok(r.seen.bossIntro >= 1 && !def.standin && def.phases.length >= 4, 'Cho’roch spawns as himself with 4 phases', `${def.phases.length} phases`);
ok(r.seated && r.z0 < -5 && r.introZ > -3, 'he sits on the throne for the intro, then steps down off the dais', `z ${r.z0.toFixed(1)} -> ${r.introZ.toFixed(1)}`);
ok(r.lines.length >= 1 && /candle|purified/.test(r.lines[0] || ''), 'the intro taunts about the domain you grew', r.lines[0]);
ok(miss.length === 0 && all.length >= 13, `every Cho’roch move fires (${all.length} moves, seeds 4 and up)`, miss.length ? 'missing ' + miss : all.map((m) => m + ' ' + used[m]).join(', '));
ok(r.ph.length === def.phases.length - 1, 'every phase', `changes at ${r.ph.join(', ')} s`);
ok(U.tide >= 2 && U.strobe >= 2 && U.beat >= 8 && U.rail >= 1 && U.pour >= 1 && U.tether >= 2 && U.court >= 1, 'the lieutenants’ signatures: tide, blackout on the beat, roots, train, pour, stitches', `${U.tide} tides, ${U.beat} beats, ${U.rail} rails, ${U.tether} tethers`);
ok(U.fold >= 2 && U.foldWall >= 2 && U.mirror >= 2, 'his own folds: the edge moves in, walls fold up, he mirrors you', `${U.fold} folds, ${U.foldWall} walls, ${U.mirror} mirrors`);
ok(!U.stuck, 'no tide, tether, strobe, fold, wall or reveal is left over after a fight');
ok(r.revealOn > 0 && r.seen.glitch >= 3 && r.seen.peel === 1 && r.seen.mimicRise === 1 && r.revealOff > r.revealOn, 'at zero life he freezes, glitches and peels open; the Mimic climbs out', `${r.seen.glitch} glitches`);
const rev = r.revealOff - r.revealOn;
ok(rev >= 15 && rev <= 25 && r.lines.length >= 1 + REVEAL.lines.length && r.hurtInReveal === 0, 'the reveal is a 15-25 s scene with its lines, and nothing hurts you in it', `${rev.toFixed(1)} s, ${r.lines.length} lines`);
const sk = fight(4, { skipAt: 2 });
ok(sk.seen.revealSkip === 1 && sk.revealOff - sk.revealOn < 4 && sk.seen.mimicRise === 1 && sk.mimicAt > 0 && sk.S.over === 'won', 'the reveal can be skipped and the fight still goes on to the end', `skipped after ${(sk.revealOff - sk.revealOn).toFixed(1)} s`);
ok(r.mimicAt > r.revealOff - 0.1 && r.mph.length === BOSSES.mimic10.phases.length - 1 && mMiss.length === 0, 'the Mimic gets a name card, both its phases and every move', mMiss.length ? 'missing ' + mMiss : mAll.map((m) => m + ' ' + mUsed[m]).join(', '));
const sp = fight(5, { weapon: 'spear' }), ha = fight(5, { weapon: 'hammer' });
ok((sp.copies.thrust || 0) > 0 && !sp.copies.slam && (ha.copies.slam || 0) > 0 && !ha.copies.thrust, 'the Mimic copies your own weapon: a spear thrusts back, a hammer slams back', `spear ${JSON.stringify(sp.copies)}, hammer ${JSON.stringify(ha.copies)}`);
ok(r.seen.unfold === 1 && r.S.over === 'won' && r.seen.complete === 1, 'the Mimic’s death unfolds the throne and completes the dimension');
ok(r.finite && r.maxH < 400 && Number.isFinite(r.dig), 'finite', `${r.maxH} hazards at most`);
ok(r.dig === r2.dig, 'deterministic', `${r.dig} / ${r2.dig}`);
ok(r.S.over === 'won' && r.secs < 400, 'can be killed', `${r.secs.toFixed(0)} s against the god-mode bot`);
// The end state: meta flags, the title, the reward, endless opened; and they survive a save.
{ const m = r.meta; m.zone = 10; const res = M.onComplete(m, r.S), mem = {}, store = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; }, removeItem: (k) => { delete mem[k]; } };
  writeSave(m, store); const back = loadSave(store).meta, src = M.loadout(back).sources.some((q) => q.id === 'title.mimicBreaker');
  ok(res.final?.first && back.final.cleared && back.final.clears === 1 && back.titles.includes('mimicBreaker') && back.endless === true && back.inv.some((it) => it.u === 'mimicsGrin') && src, 'the full clear is saved: cleared, Mimic-Breaker, the Grin, endless unlocked', JSON.stringify(back.final));
  const again = M.onComplete(back, r.S); ok(!again.final.first && back.final.clears === 2 && back.inv.filter((it) => it.u === 'mimicsGrin').length === 1, 'a second clear counts but gives the title and the Grin only once'); }
if (V) console.log('   ', JSON.stringify(r.seen));
console.log(fails ? `${fails} FAILED` : 'all passed'); process.exit(fails ? 1 : 0);

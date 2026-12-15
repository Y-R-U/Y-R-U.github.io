import { STEP } from '../config.js';
import { zoneData } from '../data/zones.js';
import { SKILLS } from '../data/skills.js';
import { createDomain } from './domain.js';
import { rng } from './rng.js';
import { createNav } from './nav.js';
import { xpFor } from './stats.js';
import { freshPlayer, installPlayer } from './player.js';
import { installCombat } from './combat.js';
import { installEffects } from './effects.js';
import { installFoes } from './foes.js';
import { installBoss } from './boss.js';
import { installDirector } from './director.js';
import { createBot } from './bot.js';
import { installBreakage } from './breakage.js';
import { installSecrets } from './secrets.js';
import { installPets } from './pets.js';
import { installSurvivors } from './survivors.js';

// createSim({ seed, zone, stage, loadout, god, level, dim, zd })   dim: which dimension's anomalies and curve (default zone.id); zd: zone data given whole (endless) -> { state, step(input), act(action), drainEvents(), botInput(out), W }
//   input  { mx, mz, aimX, aimZ, attack, dash, skill1, skill2, expand, interact }   aim 0,0 = auto-aim
//   act    { t:'pick', i } | { t:'reroll' } | { t:'skills', ids:[a, b] } | { t:'gear', gear, weapon, sources } | { t:'secret', id } | { t:'pet', id }            (UI actions; legal while a choice is open)
// While state.choice is set the world waits. Loadout shape and hooks: docs/HOOKS.md.
export function createSim({ seed = 1, zone, stage = 0, loadout = {}, god = false, level = 0, dim = 0, zd: zdIn = null }) {
  loadout ||= {};
  zone.reset?.();
  const events = [], zd = zdIn || zoneData(dim || zone.id), R = rng(seed * 977 + 5);
  const S = {
    time: 0, tick: 0, player: freshPlayer(zone.spawn), domain: null, stage, foes: [], shots: [], hazards: [], pickups: [], orb: { v: 0, need: zd.quota[stage] || 1, full: false }, stats: null,
    boss: null, mini: null, cine: null, choice: null, picksDue: 0, bonus: 0, decoy: null, over: null, overT: 0, kills: 0, stageT: 0, lean: 0, surge: 0, fightT: 0, called: false, slowmo: 1, frozen: 0, zone: zd,
    run: { kills: {}, by: {}, dealt: 0, taken: 0, coins: 0, skills: 0, stageT: [0], boons: [], cause: '', bossT: 0, reward: null, loot: [] },
  };
  const P = S.player, W = { S, P, R, zone, zd, dt: STEP, st: null, god, pull: null, pid: 0, tx: P.x, tz: P.z, decoy: false, seed, lootOpts: loadout.loot || {}, inv: { gear: (loadout.gear || []).length, bag: loadout.carry || 0 } };
  W.emit = (e) => { events.push(e); if (e.t === 'domainWave' || e.t === 'domainSettled') W.onDomain(e); };
  S.domain = W.domain = createDomain({ cx: zone.anchor.x, cz: zone.anchor.z, radii: zone.radii, seed: seed * 31 + zone.id, edge: zone.edge, emit: W.emit });
  W.domain.setStage(stage); W.nav = createNav(zone);
  let stopAt = -1; W.stop = (n, force) => { if (!force && S.time - stopAt < 0.1) return; stopAt = S.time; S.frozen = Math.max(S.frozen, n); };
  P.level = Math.max(1, level || loadout.level || 1); P.xp = loadout.xp || 0; P.xpNeed = xpFor(P.level); P.coins = loadout.coins || 0; P.weapon = loadout.weapon || 'sword';
  installCombat(W); installPlayer(W); installEffects(W, loadout); installFoes(W); installBoss(W); installDirector(W); installBreakage(W, seed); installSecrets(W, loadout.secrets); installPets(W, loadout.pet); installSurvivors(W, loadout.survivors || null);
  const wear = (ids) => { P.skills = ids.filter((k) => SKILLS[k]).slice(0, 2).map((id) => ({ id, cd: SKILLS[id].cd, left: 0 })); }; wear(loadout.skills || ['pulse', 'swallows']);
  P.rerolls += (loadout.rerolls || 0) + W.flag('rerolls', 0); S.aura = loadout.aura || 0;
  if (W.flag('orbStart', 0)) S.orb.v = S.orb.need * W.flag('orbStart', 0);
  if (stage >= 1 && level === 0 && !loadout.level) { P.level = 1 + stage * 2; P.runLevel = P.level; W.refresh(); P.hp = W.st.maxHp; P.xpNeed = xpFor(P.level); }
  if (W.domain.full) W.onDomain({ t: 'domainSettled', full: true });

  const latch = { attack: false, dash: false, skill1: false, skill2: false, expand: false, interact: false }, cur = { mx: 0, mz: 0, aimX: 0, aimZ: 0 };
  function step(inp) {
    if (S.choice) return;
    // Hit-stop holds the world but never eats a press.
    for (const k in latch) latch[k] = latch[k] || !!inp[k];
    if (S.frozen > 0) { S.frozen--; return; }
    cur.mx = inp.mx || 0; cur.mz = inp.mz || 0; if (S.invert > 0) { S.invert -= STEP; cur.mx = -cur.mx; cur.mz = -cur.mz; } cur.aimX = inp.aimX || 0; cur.aimZ = inp.aimZ || 0; for (const k in latch) { cur[k] = latch[k]; latch[k] = false; }
    S.time += STEP; S.tick++; if (S.over) S.overT += STEP;
    if (S.decoy && (S.decoy.t += STEP) > S.decoy.life) S.decoy = null;
    W.decoy = !!S.decoy; W.tx = S.decoy ? S.decoy.x : P.x; W.tz = S.decoy ? S.decoy.z : P.z;
    if (S.tick % 14 === 1) W.nav.flood(P.x, P.z);
    if (cur.expand) W.expand();
    if (cur.interact) W.interact();
    W.stepPlayer(cur); W.stepPet(); W.stepFoes(); W.stepShots(); W.stepHazards(); W.stepBreakage(); W.stepPickups(); W.stepSurvivors(); W.domain.step(STEP); if (!S.over) W.fire('tick', null); W.stepDirector();
    const d = W.domain; S.slowmo = S.over === 'dead' && S.overT < 1 ? 0.35 : S.boss?.act === 'dying' && S.boss.t < 1.2 ? 0.4 : d.phase === 'charge' ? 0.7 : d.phase === 'wave' && d.t < 0.7 ? 0.5 : 1;
    if (S.picksDue > 0 && !S.over && !S.cine && d.phase === 'idle' && !(S.boss?.act === 'dying')) { S.picksDue--; const opts = W.makeOffer(S.bonus ? 2 : 0); if (opts.length) { S.choice = { opts, rerolls: P.rerolls, level: P.level, bonus: S.bonus > 0 }; W.emit({ t: 'offer' }); } else W.heal(W.st.maxHp * 0.2); S.bonus = 0; }   // every boon maxed: no empty picker (it soft-locked late careers), a heal instead
  }
  function act(a) {
    if (a.t === 'pick' && S.choice?.opts[a.i]) { const o = S.choice.opts[a.i]; S.choice = null; W.takeBoon(o.id, o.tier); P.inv = Math.max(P.inv, 0.8); return true; }
    if (a.t === 'reroll' && S.choice && P.rerolls > 0) { P.rerolls--; S.choice.opts = W.makeOffer(S.choice.bonus ? 2 : 0); S.choice.rerolls = P.rerolls; W.emit({ t: 'reroll' }); return true; }
    if (a.t === 'skip') { if (!S.reveal || S.reveal.t < 1) return false; S.reveal.skip = true; return true; }
    if (a.t === 'skills') { wear(a.ids); return true; }
    if (a.t === 'secret') return W.interact(a.id);
    if (a.t === 'pet') { W.setPet(a.id); return true; }
    if (a.t === 'gear') { W.setGear(a.gear, a.weapon, a.sources); return true; }
    return false;
  }
  const sim = { state: S, step, act, zone, W, emit: W.emit, drainEvents() { const e = events.slice(); events.length = 0; return e; } };
  let bot = null; sim.botInput = (out) => (bot ??= createBot(sim, { mode: 'player' }))(out);
  return sim;
}

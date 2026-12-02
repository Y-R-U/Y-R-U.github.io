// node tools/wild_balance.mjs [--me=100] [--ratios=0.5,0.8,1,1.25,1.5,2] [--trials=24] [--gap=6] [--abil=dash,ink,lure]
//                             [--persona=opportunist] [--enemy=bot|push] [--peds] [--sweep=N] [--set=ink.bite:1.2,lure.trickle:0.1] [--json=FILE]
// Wild ability balance (G11), two parts.
// (a) Timing duels, real sim on the real map (map 1), the other six crowds removed; pedestrians and pickups are off
//     unless --peds, so the numbers are crowd against crowd only. You (crowd 0, scripted) and one enemy bot (real bot
//     AI, its own ability never fires) at ratio × your size are held still for 3 s, you parked in another plaza; then
//     you are placed `gap` m from it and both are released. You drive at the enemy; after contact you keep pushing while
//     you are bigger or your Ink is running, otherwise you run straight away. --enemy=push: the enemy is scripted to
//     drive at you the whole time (a player who never lets go: the worst case for being eaten after Ink).
//     Three variants on the same seed:
//       off   = no ability;  early = it fires 3 s before the contact time of the `off` run;  timed = it fires the tick
//       you first touch.  Scored 6 s after contact (off-run contact time + 6 s after release).
//     Columns: you = your count, Δ = you − enemy, alive = you never got absorbed, safe = the enemy can no longer take
//     from you (it is under 1.06 × your size, the steal dead zone), or it was knocked out.
//     Well-timed must beat both early and off at every ratio where contact happens.
// (b) --sweep=N: whole Wild matches through tools/mode_sweep.mjs (abilities rotated over crowds, leagues 0,2,7),
//     pooled mean place / win / top 3 per ability. Same as `node tools/mode_sweep.mjs --modes=wild --abil=rot`.
// Classic is not covered here: tools/sim_test.mjs pins its hashes.
import { createSim } from '../js/sim/sim.js';
import { createBots } from '../js/sim/bots.js';
import { makePlayers } from '../js/sim/match.js';
import { generateMap } from '../js/world/map.js';
import { CONFIG } from '../js/config.js';

const ARGS = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v ?? true]; }));
const ME = +(ARGS.me || 100), GAP = +(ARGS.gap || 6), TRIALS = +(ARGS.trials || 24);
const RATIOS = String(ARGS.ratios || '0.5,0.8,1,1.25,1.5,2').split(',').map(Number);
const ABILS = String(ARGS.abil || 'dash,ink,lure').split(',');
const PERSONA = ARGS.persona || 'opportunist';
const HOLD = 3, AFTER = 6, LIMIT = 9;
const AB = CONFIG.MODES.wild.abilities;
for (const kv of String(ARGS.set || '').split(',').filter(Boolean)) {
  const [path, v] = kv.split(':'), keys = path.split('.');
  let o = AB;
  while (keys.length > 1) o = o[keys.shift()];
  o[keys[0]] = +v;
}
const map = generateMap(1);
const plazas = map.plazas.filter((p) => p.r >= 13);

function duel({ ratio, abil, variant, trial, fireAt = 0, endAt = 0 }) {
  const seed = 5000 + trial * 97;
  const { players } = makePlayers({ seed, mode: 'wild', allBots: true });
  players[0].ability = abil; players[1].ability = abil;
  const sim = createSim({ seed, map, players, mode: 'wild', countdown: 0, config: ARGS.peds ? null : { neutralStart: 0, neutralRespawn: 0, pickupCount: 0 } });
  const bots = createBots({ sim, indices: [1], specs: [{ persona: PERSONA, skill: 0.8 }], seed });
  const S = sim.state, me = S.crowds[0], en = S.crowds[1];
  for (const c of S.crowds.slice(2)) { c.alive = false; c.out = true; c.count = 0; }
  const p = plazas[trial % plazas.length], a = (trial * 2.399) % (Math.PI * 2);
  me.count = me.best = ME; en.count = en.best = Math.round(ME * ratio);
  me.radius = sim.radiusOf(me.count); en.radius = sim.radiusOf(en.count);
  const sep = me.radius + en.radius + GAP;
  const sx = p.x - Math.cos(a) * sep / 2, sz = p.z - Math.sin(a) * sep / 2;
  const park = plazas[(trial + 3) % plazas.length];
  me.x = me.px = park.x; me.z = me.pz = park.z;
  en.x = en.px = p.x + Math.cos(a) * sep / 2; en.z = en.pz = p.z + Math.sin(a) * sep / 2;
  for (const c of [me, en]) { c.protect = 0; c.abT = 1e9; c.abOn = 0; c.abN = 0; }
  const dt = 1 / 30;
  let released = false, t = 0, contact = -1, fired = -1, abEnd = -1, atEnd = null, meAtAbEnd = 0, enAtAbEnd = 0;
  const end = endAt || HOLD + LIMIT;
  while (t < end) {
    const play = t >= HOLD;
    if (play && !released) { released = true; me.x = me.px = sx; me.z = me.pz = sz; }
    if (variant === 'early' && fired < 0 && t >= fireAt) me.abT = 0;
    if (!play) sim.setInput(1, 0, 0);
    else if (ARGS.enemy !== 'push') bots.update();
    else if (en.alive && me.alive) { const dx = me.x - en.x, dz = me.z - en.z, d = Math.hypot(dx, dz) || 1; sim.setInput(1, dx / d, dz / d); }
    if (me.alive && en.alive && play) {
      const dx = en.x - me.x, dz = en.z - me.z, d = Math.hypot(dx, dz) || 1;
      const push = contact < 0 || me.count > en.count || (me.abOn > 0 && abil === 'ink');
      sim.setInput(0, (push ? dx : -dx) / d, (push ? dz : -dz) / d);
    } else sim.setInput(0, 0, 0);
    sim.step();
    for (const e of sim.drainEvents()) if (e.type === 'ability' && e.crowd === 0 && fired < 0) fired = t;
    t += dt;
    if (fired >= 0 && abEnd < 0 && me.abOn <= 0) { abEnd = t; meAtAbEnd = me.count; enAtAbEnd = en.count; }
    if (contact < 0 && me.alive && en.alive && Math.hypot(en.x - me.x, en.z - me.z) < me.radius + en.radius) {
      contact = t;
      if (variant === 'timed') me.abT = 0;
      if (!endAt) break;
    }
  }
  atEnd = { me: me.alive ? me.count : 0, en: en.alive ? en.count : 0, meAlive: me.deaths === 0, enDead: en.deaths > 0 };
  return { contact, fired, ...atEnd, meAtAbEnd, enAtAbEnd };
}

const mean = (a) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
const P = (v, n) => String(v).padStart(n);
const pc = (a) => `${Math.round(100 * mean(a.map((x) => (x ? 1 : 0))))}%`;

const results = [];
console.log(`wild_balance: you=${ME}, gap ${GAP} m, ${TRIALS} trials per cell, enemy ${ARGS.enemy === 'push' ? 'push' : 'bot ' + PERSONA}${ARGS.peds ? ', pedestrians on' : ''}; ${ABILS.map((k) => `${k} ${JSON.stringify(AB[k]).replace(/"/g, '')}`).join(' ')}`);
for (const abil of ABILS) {
  console.log(`\n== ${abil}   (you / Δ = you − enemy / alive / safe; at contact + ${AFTER} s)`);
  console.log('ratio  enemy  contact    off: you    Δ  alive safe   early: you    Δ  alive safe   timed: you    Δ  alive safe   timed−off  timed−early');
  for (const ratio of RATIOS) {
    const row = { off: [], early: [], timed: [] };
    const cts = [];
    for (let trial = 0; trial < TRIALS; trial++) {
      const probe = duel({ ratio, abil, variant: 'off', trial });
      const ct = probe.contact >= 0 ? probe.contact : HOLD;
      cts.push(probe.contact >= 0 ? probe.contact - HOLD : NaN);
      const endAt = ct + AFTER;
      row.off.push(duel({ ratio, abil, variant: 'off', trial, endAt }));
      row.early.push(duel({ ratio, abil, variant: 'early', trial, endAt, fireAt: Math.max(0, ct - 3) }));
      row.timed.push(duel({ ratio, abil, variant: 'timed', trial, endAt }));
    }
    const cell = (r) => `${P(mean(r.map((x) => x.me)).toFixed(0), 9)}${P(mean(r.map((x) => x.me - x.en)).toFixed(0), 6)}${P(pc(r.map((x) => x.meAlive)), 6)}${P(pc(r.map((x) => x.en < x.me * 1.06)), 5)}`;
    const okc = cts.filter((x) => !Number.isNaN(x));
    const dOff = mean(row.timed.map((x, i) => (x.me - x.en) - (row.off[i].me - row.off[i].en)));
    const dEarly = mean(row.timed.map((x, i) => (x.me - x.en) - (row.early[i].me - row.early[i].en)));
    console.log(`${P(ratio.toFixed(2), 5)}${P(Math.round(ME * ratio), 7)}${P(`${okc.length}/${TRIALS}`, 9)}  ${cell(row.off)}   ${cell(row.early)}   ${cell(row.timed)}${P(dOff.toFixed(0), 12)}${P(dEarly.toFixed(0), 13)}`);
    const ink = row.timed.filter((x) => x.fired >= 0);
    if (abil === 'ink' && ink.length) console.log(`       timed Ink: at ink end you ${mean(ink.map((x) => x.meAtAbEnd)).toFixed(0)} vs ${mean(ink.map((x) => x.enAtAbEnd)).toFixed(0)}; then ${AFTER - AB.ink.dur} s later you ${mean(ink.map((x) => x.me)).toFixed(0)} vs ${mean(ink.map((x) => x.en)).toFixed(0)}`);
    results.push({ abil, ratio, contact: mean(okc), off: row.off, early: row.early, timed: row.timed });
  }
}

if (ARGS.sweep) {
  const { sweep } = await import('./mode_sweep.mjs');
  const N = +ARGS.sweep, jobs = [];
  for (const li of [0, 2, 7]) for (let m = 0; m < N; m++) jobs.push({ mode: 'wild', li, seed: 90000 + m * 7919 + li * 131, variant: 'base' });
  const rs = await sweep(jobs, +(ARGS.workers || 8), { abil: 'rot' });
  console.log(`\n== whole Wild matches: ${rs.length} (leagues 0,2,7, abilities rotated)`);
  console.log('ability     n  mean place  win   top3  final count  kills');
  for (const k of ['dash', 'ink', 'lure']) {
    const pl = [], fc = [], kl = [];
    for (const r of rs) r.abil.forEach((ab, i) => { if (ab === k) { pl.push(r.ranks[i]); fc.push(r.counts[i]); kl.push(r.kills[i]); } });
    console.log(`${k.padEnd(7)}${P(pl.length, 6)}${P(mean(pl).toFixed(2), 12)}${P(pc(pl.map((x) => x === 1)), 6)}${P(pc(pl.map((x) => x <= 3)), 6)}${P(mean(fc).toFixed(0), 13)}${P(mean(kl).toFixed(2), 7)}`);
  }
}
if (ARGS.json) (await import('node:fs')).writeFileSync(ARGS.json, JSON.stringify(results));

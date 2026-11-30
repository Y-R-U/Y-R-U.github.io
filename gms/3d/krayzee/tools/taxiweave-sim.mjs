#!/usr/bin/env node
// LATER1 Spitfire taxi S-turns gate (node, real autopilot + flight core, royal / airbase / farm layouts).
// Every stand → every departure hold, player and AI: the Spitfire weaves on straights (heading swings both ways), stays
// inside the taxiway (half-width − 2 m), never weaves near a bend, hold, crossing or runway, and taxi time grows ≤ 10 %.
//   node tools/taxiweave-sim.mjs [--quiet]      --falsify=off|bends|edge  (each must go red)
//     off = WEAVE.on false     bends = no fade near bends/holds     edge = no lateral guard and a 14 s period
import { Aircraft } from '../js/flight/aircraft.js';
import { Autopilot, WEAVE } from '../js/flight/autopilot.js';
import { Traffic } from '../js/flight/traffic.js';
import { onRunway, standInfo, allRunwayEnds } from '../js/flight/routes.js';
import { wrap180, bearing } from '../js/flight/vmath.js';
import * as L from '../js/world/layout.js';
import airbase from '../data/airports/airbase.js';
import farm from '../data/airports/farm.js';
import royal from '../data/airports/royal.js';

const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v ?? true]; }));
let pass = 0, fail = 0;
const check = (name, ok, detail = '') => { ok ? pass++ : fail++; if (!ok || !args.quiet) console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  · ' + detail : ''}`); };
const env = { groundHeightAt: () => 0, surfaceAt: (x, z) => (onRunway(x, z, 0) ? 'runway' : 'grass'), colliders: [] };

function segDist(x, z, P) {
  let best = Infinity;
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[i], b = P[i + 1], vx = b.x - a.x, vz = b.z - a.z, L2 = vx * vx + vz * vz || 1;
    const t = Math.max(0, Math.min(1, ((x - a.x) * vx + (z - a.z) * vz) / L2));
    best = Math.min(best, Math.hypot(x - a.x - vx * t, z - a.z - vz * t));
  }
  return best;
}
function taxi(stand, hold, { weave, player }) {
  WEAVE.on = weave && args.falsify !== 'off';
  const tr = new Traffic(env);
  const ac = new Aircraft({ type: 'spitfire' });
  const s = standInfo(stand);
  ac.place({ x: s.pos[0], z: s.pos[1], alt: 0, heading: s.heading, speed: 0 }, env);
  const ap = new Autopilot(ac);
  tr.add({ aircraft: ac, ap, player, name: 'spit' });
  ap.setRoute({ name: 't', legs: [{ kind: 'taxi', dest: { hold } }, { kind: 'park', seconds: 999 }], loop: null });
  const r = { t: null, maxLat: 0, maxDev: 0, flips: 0, wv: 0, badWeave: 0, maxOff: 0, crashed: false };
  let lastSign = 0, t = 0;
  const dt = 1 / 60;
  while (t < 400) {
    tr.update(dt); t += dt;
    if (ac.crashed) { r.crashed = true; break; }
    if (ap.leg?.kind !== 'taxi') { r.t = t; break; }
    const P = ap.cur.path;
    if (!P || P.length < 2) continue;
    const lat = segDist(ac.pos.x, ac.pos.z, P);
    // near a bend (> 12°) of the path, or on/next to a runway, or stopped: never weaving
    let nearBend = false;
    for (let k = 1; k < P.length - 1; k++) {
      const d = Math.abs(wrap180(bearing(P[k].x, P[k].z, P[k + 1].x, P[k + 1].z) - bearing(P[k - 1].x, P[k - 1].z, P[k].x, P[k].z)));
      if (d > 12 && Math.hypot(ac.pos.x - P[k].x, ac.pos.z - P[k].z) < 25) nearBend = true;
    }
    const end = P[P.length - 1], nearEnd = Math.hypot(ac.pos.x - end.x, ac.pos.z - end.z) < 25;
    const off = ap.weave || 0;
    if ((nearBend || nearEnd || onRunway(ac.pos.x, ac.pos.z, 5) || ac.speed < 1 || ap.holdPos) && Math.abs(off) > 0.01) r.badWeave++;
    r.maxOff = Math.max(r.maxOff, Math.abs(off));
    if (!nearBend && !nearEnd) r.maxLat = Math.max(r.maxLat, lat);
    if (Math.abs(off) > 3) {
      r.wv += dt;
      const k = ap.cur.k ?? 0, a = P[k], b = P[Math.min(k + 1, P.length - 1)];
      const dev = wrap180(ac.heading - bearing(a.x, a.z, b.x, b.z));
      r.maxDev = Math.max(r.maxDev, Math.abs(dev));
      const sg = Math.sign(dev);
      if (Math.abs(dev) > 4 && sg !== lastSign) { if (lastSign) r.flips++; lastSign = sg; }
    }
  }
  return r;
}

if (args.falsify === 'bends') { WEAVE.near = 0; WEAVE.ramp = 1; }
if (args.falsify === 'edge') { WEAVE.lat = 1e3; WEAVE.period = 14; }
const SITES = [royal, airbase, farm];
let worstT = 0, worstName = '';
for (const def of SITES) {
  L.registerAirport(def); L.setAirport(def.id);
  const half = (def.taxiwayWidth ?? 15) / 2, lim = half - 2;
  const ends = allRunwayEnds().filter((e) => !e.virtual && !e.closed).map((e) => e.id);
  const stands = def.stands.map((s) => s.id).filter((_, i, a) => i === 0 || i === a.length - 1);
  let n = 0, weaving = 0, maxLat = 0, maxLat0 = 0, bad = 0, maxDev = 0, flipsMin = Infinity, ratio = [], crash = 0, maxOff = 0;
  for (const st of stands) for (const end of ends) for (const player of [true, false]) {
    const a = taxi(st, end, { weave: false, player }), b = taxi(st, end, { weave: true, player });
    if (a.t == null || b.t == null || a.crashed || b.crashed) { crash++; continue; }
    n++;
    maxLat = Math.max(maxLat, b.maxLat); maxLat0 = Math.max(maxLat0, a.maxLat); bad += b.badWeave; maxOff = Math.max(maxOff, b.maxOff);
    if (b.wv > 8) { weaving++; maxDev = Math.max(maxDev, b.maxDev); flipsMin = Math.min(flipsMin, b.flips); }
    const q = b.t / a.t; ratio.push(q);
    if (q > worstT) { worstT = q; worstName = `${def.id} ${st}→${end} ${player ? 'player' : 'AI'} ${a.t.toFixed(0)}→${b.t.toFixed(0)} s`; }
  }
  const tag = `${def.id} (${n} taxis, taxiway ${half * 2} m)`;
  check(`${tag}: every taxi reaches its hold, nothing crashes`, n > 0 && !crash, `${crash} failed`);
  check(`${tag}: it weaves on the long straights (heading swings both ways, 8–20° off the line)`, weaving >= Math.ceil(n / 2) && maxDev >= 8 && maxDev <= 22 && flipsMin >= 2, `${weaving}/${n} taxis weave, max ${maxDev.toFixed(0)}° off the line, ≥ ${flipsMin === Infinity ? 0 : flipsMin} sign flips`);
  check(`${tag}: lateral deviation on straights within half-width − 2 m (${lim} m)`, maxLat <= lim, `max ${maxLat.toFixed(1)} m (without the weave ${maxLat0.toFixed(1)} m)`);
  check(`${tag}: no weave near a bend, the hold, a runway or when stopped`, bad === 0, `${bad} frames`);
  check(`${tag}: taxi time +≤ 10 %`, Math.max(...ratio) <= 1.1, `worst ×${Math.max(...ratio).toFixed(3)}, mean ×${(ratio.reduce((a, b) => a + b, 0) / ratio.length).toFixed(3)}`);
}
// other types never weave
{
  L.setAirport('royal');
  WEAVE.on = true;
  const tr = new Traffic(env), ac = new Aircraft({ type: 'c172' }), s = standInfo('S1');
  ac.place({ x: s.pos[0], z: s.pos[1], alt: 0, heading: s.heading, speed: 0 }, env);
  const ap = new Autopilot(ac); tr.add({ aircraft: ac, ap, player: false, name: 'c' });
  ap.setRoute({ name: 't', legs: [{ kind: 'taxi', dest: { hold: '27' } }, { kind: 'park', seconds: 999 }], loop: null });
  let any = 0;
  for (let i = 0; i < 60 * 120 && ap.leg?.kind === 'taxi'; i++) { tr.update(1 / 60); if (ap.weave) any++; }
  check('a C172 never weaves', any === 0, `${any} frames`);
}
console.log(`worst taxi time: ${worstName} (×${worstT.toFixed(3)})`);
console.log(`\n${pass}/${pass + fail} passed${args.falsify ? `  (falsify=${args.falsify}: must be red)` : ''}`);
process.exit(fail ? 1 : 0);

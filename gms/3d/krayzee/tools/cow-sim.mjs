#!/usr/bin/env node
// LATER1 cows-stare gate (node, js/world/herd.js on Muckle Bottom's real cow fields).
//   node tools/cow-sim.mjs [--quiet]
//   node tools/cow-sim.mjs --falsify=deaf|fence|awake|nohome   breaks the herd on purpose: the run must go red
//     deaf  = planes never reach a cow     fence = the field clamp is gone     awake = far herds update every frame
//     nohome = startled cows never amble back (POLISH3: repeated startles piled them on the hedge)
import FARM from '../data/airports/farm.js';
import { createHerd } from '../js/world/herd.js';
import { headingToVec } from '../js/world/layout.js';

const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v ?? true]; }));
let pass = 0, fail = 0;
const check = (name, ok, detail = '') => { ok ? pass++ : fail++; if (!ok || !args.quiet) console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  · ' + detail : ''}`); };

const axes = (h = 0) => [headingToVec(90 + h), headingToVec(180 + h)];
const fields = FARM.props.filter((p) => p.kind === 'flock' && p.type === 'cow').map((r) => {
  const [u, v] = axes(r.heading);
  return { cx: r.center[0], cz: r.center[2], u, v, a: r.size[0] / 2, b: r.size[1] / 2, count: r.count };
});
const cfg = {};
if (args.falsify === 'deaf') cfg.reach = 0;
if (args.falsify === 'fence') cfg.fence = false;
if (args.falsify === 'awake') cfg.track = 1e6;
if (args.falsify === 'nohome') cfg.noHome = true;
const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const make = (seed = 7) => { const H = createHerd(fields, { rnd: rng(seed), cfg }); H.mooLog = []; H.onMoo = (m) => H.mooLog.push(m); return H; };
const dt = 1 / 30, D = Math.PI / 180;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// gaze error: the angle between where the cow's head points and the plane
const gaze = (c, p) => Math.abs(wrap(c.ang + c.hy - Math.atan2(-(p.z - c.z), p.x - c.x)));

// fly straight over (x, z) at agl / kt; onFrame(F, p, d) each step; returns the plane's last position
function fly(F, { x, z, agl, h = 0, kt = 80, len = 1200, onGround = false }, onFrame) {
  const [dx, dz] = headingToVec(h), sp = kt * 0.5144;
  let p = null;
  for (let d = -len / 2; d <= len / 2; d += sp * dt) {
    p = { x: x + dx * d, z: z + dz * d, agl, gs: sp, onGround };
    F.update(dt, [p], { x: p.x, z: p.z });
    onFrame?.(F, p, d);
  }
  return p;
}
const quiet = (F, s) => { for (let i = 0; i < s / dt; i++) F.update(dt, [], null); };
const [west, east] = fields;
const mine = (F, k) => F.cows.filter((c) => c.f.k === k);

// 1. low close pass over the west field: its cows turn to track the plane, the east herd never updates
{
  const F = make();
  let atPass = null;
  fly(F, { x: west.cx, z: west.cz, agl: 15, h: 0, kt: 80, len: 500 }, (F, p, d) => {
    if (!atPass && d > 0) atPass = { staring: mine(F, 0).filter((c) => c.mode === 1 || c.mode === 2).length };
    if (d > 0 && d < 1.6 * 41 && !atPass.err) {
      const t = mine(F, 0).filter((c) => c.mode);
      if (d > 1.5 * 41) atPass.err = t.map((c) => gaze(c, p) / D).sort((a, b) => a - b);
    }
  });
  const n = mine(F, 0).length;
  check('low pass (15 m AGL) over the west field: most cows stare by the time it is overhead', atPass.staring >= n * 0.7, `${atPass.staring}/${n}`);
  const e = atPass.err || [], med = e[Math.floor(e.length / 2)] ?? 999;
  check('  … heads track the plane (median gaze error 1.5 s after overhead < 25°)', e.length && med < 25, `median ${med.toFixed(0)}°, worst ${(e.at(-1) ?? 0).toFixed(0)}°`);
  check('  … a very low loud pass startles a few into steps', F.state.startles >= 1, `${F.state.startles} startled`);
  check('  … the east herd (≈740 m away) does no work at all', F.herds[1].work === 0, `${F.herds[1].work} cow-updates`);
  const still = mine(F, 0).filter((c) => c.mode === 1 || c.mode === 2).length;
  quiet(F, 3);
  const held = mine(F, 0).filter((c) => c.mode).length;
  check('  … the stare holds after the plane has gone (6 s past, 250 m away), then eases off slowly', still >= n * 0.6 && held >= 1, `${still} still busy 6 s after overhead, ${held} not yet grazing 3 s later`);
  quiet(F, 12);
  check('  … then all go back to grazing within 15 s', F.cows.every((c) => c.mode === 0) && mine(F, 0).every((c) => Math.abs(c.hy) < 1e-6), `${F.state.active} still busy`);
  const w = F.herds[0].work;
  quiet(F, 5);
  check('  … and a settled herd with nobody near stops updating', F.herds[0].work === w, `${F.herds[0].work - w} cow-updates in 5 s quiet`);
}
// 2. louder/closer = more cows: offset and higher passes reach fewer; 70 m and 300 m reach none
{
  const count = (o) => { const F = make(); let m = 0; fly(F, { x: west.cx + 0, z: west.cz, h: 0, ...o }, (F) => { m = Math.max(m, mine(F, 0).filter((c) => c.mode).length); }); return { m, F }; };
  const lo = count({ agl: 15 }).m, mid = count({ agl: 35, x: west.cx + 60 }).m, far = count({ agl: 45, x: west.cx + 130 }).m;
  check('closer/louder reaches more cows: 15 m overhead > 35 m at 60 m off > 45 m at 130 m off', lo > mid && mid > far, `${lo} > ${mid} > ${far}`);
  for (const agl of [70, 300]) { const r = count({ agl }); check(`pass at ${agl} m AGL: no cow looks up`, r.m === 0 && r.F.state.stares === 0, `${r.F.state.stares} stares`); }
  const g = count({ agl: 0, onGround: true, kt: 4 });
  check('a plane crawling 2 m/s on the ground: no cow looks up', g.F.state.stares === 0, `${g.F.state.stares}`);
}
// 3. a plane circling 2 km away, the listener with it: nobody updates
{
  const F = make();
  for (let i = 0; i < 30 * 60; i++) { const a = i * 0.01, p = { x: 2000 * Math.cos(a), z: 2000 + 300 * Math.sin(a), agl: 10, gs: 40, onGround: false }; F.update(dt, [p], p); }
  check('a plane low over somewhere 2 km away for 60 s: zero cow-updates', F.state.work === 0, `${F.state.work}`);
}
// 4. moo: one on a close pass, rate-limited across quick repeats
{
  const F = make();
  for (let k = 0; k < 3; k++) fly(F, { x: west.cx, z: west.cz, agl: 12, h: k * 60, kt: 100, len: 500 });
  check('three close passes inside ~15 s: exactly one moo', F.state.moos === 1, `${F.state.moos} moos`);
}
// 5. soak: 80 random low passes; no cow leaves its field, crosses a hedge, nears the strip or a taxiway
{
  const F = make(11);
  const rnd = rng(99), rw = FARM.runways[0], [hx, hz] = headingToVec(rw.heading);
  const strip = (x, z) => { const dx = x - rw.center[0], dz = z - rw.center[2]; return Math.abs(dx * hx + dz * hz) < rw.length / 2 + 30 && Math.abs(-dx * hz + dz * hx) < rw.width / 2 + 25; };
  const segs = (pts) => pts.slice(1).map((b, i) => [pts[i], b]);
  const taxi = FARM.taxiways.flatMap((t) => segs(t.points));
  const hedges = FARM.props.filter((p) => p.kind === 'hedge').flatMap((h) => segs(h.pts));
  const segD = (x, z, [a, b]) => { const vx = b[0] - a[0], vz = b[1] - a[1], L2 = vx * vx + vz * vz; const t = Math.max(0, Math.min(1, ((x - a[0]) * vx + (z - a[1]) * vz) / L2)); return Math.hypot(x - a[0] - vx * t, z - a[1] - vz * t); };
  const cross = (p, q, [a, b]) => { const o = (u, v, w) => Math.sign((v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0])); return o(p, q, a) !== o(p, q, b) && o(a, b, p) !== o(a, b, q); };
  let out = 0, onStrip = 0, crossed = 0, minTaxi = Infinity, moved = 0;
  const start = F.cows.map((c) => [c.x, c.z]);
  for (let k = 0; k < 80; k++) {
    const f = fields[Math.floor(rnd() * fields.length)];
    let prev = F.cows.map((c) => [c.x, c.z]);
    fly(F, { x: f.cx + (rnd() - 0.5) * 2 * f.a, z: f.cz + (rnd() - 0.5) * 2 * f.b, agl: rnd() * 12, h: rnd() * 360, kt: 60 + rnd() * 60, len: 600 }, (F) => {
      F.cows.forEach((c, i) => { const q = [c.x, c.z]; if (q[0] !== prev[i][0] || q[1] !== prev[i][1]) for (const s of hedges) if (cross(prev[i], q, s)) crossed++; prev[i] = q; moved = Math.max(moved, Math.hypot(c.x - start[i][0], c.z - start[i][1])); });
    });
    quiet(F, 10);
    for (const c of F.cows) {
      if (!F.inField(c)) out++;
      if (strip(c.x, c.z)) onStrip++;
      minTaxi = Math.min(minTaxi, ...taxi.map((s) => segD(c.x, c.z, s)));
    }
  }
  check('soak (80 random low passes): startled steps happened', F.state.startles >= 20 && moved > 3, `${F.state.startles} startles, furthest a cow wandered ${moved.toFixed(0)} m`);
  // POLISH3: repeated startles must not walk a herd onto its hedge: once calm, every cow is back near where it grazed
  const edge = (c) => !F.inField(c, F.cfg.margin + 0.75);
  const edge0 = start.filter(([x, z], i) => edge({ f: F.cows[i].f, x, z })).length;
  quiet(F, 30);
  const drift = Math.max(...F.cows.map((c, i) => Math.hypot(c.x - start[i][0], c.z - start[i][1]))), edge1 = F.cows.filter(edge).length;
  check('  … 30 s after the soak every cow is back by its grazing spot (< 1.5 m), none newly pinned on the edge', drift < 1.5 && edge1 <= edge0, `furthest ${drift.toFixed(1)} m from its spot, ${edge1} at the edge (${edge0} at the start)`);
  check('  … every cow stays in its field', !out, `${out} out-of-field samples`);
  check('  … no step ever crosses a hedge', !crossed, `${crossed} crossings`);
  check('  … never on the strip (runway + 25 m)', !onStrip, `${onStrip}`);
  check('  … never within 30 m of a taxiway', minTaxi > 30, `closest ${minTaxi.toFixed(0)} m`);
}
// 6. cost: all 15 cows, 6 planes over the west field
{
  const F = make();
  const planes = Array.from({ length: 6 }, (_, i) => ({ x: west.cx + i * 30, z: west.cz, agl: 20, gs: 40, onGround: false }));
  const t0 = performance.now(), N = 3000;
  for (let i = 0; i < N; i++) { planes.forEach((p) => { p.x += 0.7; }); F.update(1 / 60, planes, null); }
  const us = (performance.now() - t0) / N * 1000;
  check(`update cost (${F.cows.length} cows, 6 planes) < 30 µs/frame`, us < 30, `${us.toFixed(1)} µs`);
}
console.log(`\n${pass}/${pass + fail} passed${args.falsify ? `  (falsify=${args.falsify}: must be red)` : ''}`);
process.exit(fail ? 1 : 0);

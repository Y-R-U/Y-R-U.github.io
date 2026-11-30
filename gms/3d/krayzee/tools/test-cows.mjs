// LATER1 cows stare, in the REAL game at Muckle Bottom (?airport=farm): a low pass over the west cow field turns the
// cows' heads to the plane (the head instances really move), they recover to grazing; a 220 m pass does nothing.
//   node tools/test-cows.mjs [--port=9721] [--only=portrait,landscape] [--falsify=nocows] [--closeup]
//   --falsify=nocows turns world.cows.update into a no-op: the run must go red. --closeup → docs/shots/cows/.
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { connect } from './story/cdp.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const SHOTS = join(HERE, '..', 'docs', 'shots', 'cows');
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=')[1] || d;
const ONLY = arg('only', 'portrait').split(',');
const FALSIFY = arg('falsify', '');
const BASE = 'http://localhost:8888/gms/3d/krayzee/';
const PROFILE = { name: 'Moo', gender: 'm', company: 'Moo Air', primary: '#2f6b3a', secondary: '#f6f1e6', accent: '#c8102e', voice: 'toff', registration: 'K-MOOO' };
const VIEWS = { portrait: [390, 844, true], landscape: [844, 390, true] };

const C = await connect(+arg('port', 9721));
const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok: !!ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' — ' + detail : ''}`); };

const FIELD = `(() => { const W = window.__game.world.cows, H = W.herd, f = H.herds[0];
  return { cx: f.cx, cz: f.cz, u: f.u, a: f.a, b: f.b, cows: H.cows.filter((c) => c.f === f).map((c) => [c.x, c.z]) }; })()`;
const HEADS = `(() => { const m = window.__game.world.root.children.find((o) => o.name === 'flock-cow-head'); return m ? Array.from(m.instanceMatrix.array) : []; })()`;
const ST = `(() => { const H = window.__game.world.cows.herd; return { ...H.state, west: H.cows.filter((c) => c.f.k === 0 && (c.mode === 1 || c.mode === 2)).length }; })()`;

async function boot(v) {
  const [w, h, mobile] = VIEWS[v];
  await C.viewport(w, h, mobile);
  await C.send('Page.navigate', { url: 'about:blank' });
  await C.sleep(200);
  await C.load(BASE + '?intro=0');
  await C.ev(`localStorage.setItem('krayzee.profile', ${JSON.stringify(JSON.stringify(PROFILE))}); localStorage.setItem('krayzee.coach', '{"goal":1,"stick":1,"release":1,"radio":1,"bank":1}'); localStorage.setItem('krayzee.coachTakeoff', '1'); true`);
  const ok = await C.load(BASE + '?intro=0&noaccount=1&airport=farm&plane=c172') && await C.ev("window.__game.world.airport === 'farm' && !!window.__game.world.cows");
  C.errors.length = 0;
  await C.ev(`window.__game.start('free')`);
  const t0 = Date.now();
  while (Date.now() - t0 < 20000 && !(await C.ev('!!window.__game.S.player'))) await C.sleep(300);
  await C.sleep(1500);
  if (FALSIFY === 'nocows') await C.ev('window.__game.world.cows.update = () => {}; true');
  return ok;
}
const headOf = (f) => ((Math.atan2(-f.u[0], f.u[1]) * 180) / Math.PI + 360) % 360;
async function pass(f, alt, secs) {
  await C.ev(`window.__game.teleport({ x: ${f.cx + f.u[0] * 300}, z: ${f.cz + f.u[1] * 300}, alt: ${alt}, heading: ${headOf(f)}, speedKt: 85, throttle: 0.75 })`);
  let peak = 0, minAgl = 1e9;
  const t0 = Date.now();
  while (Date.now() - t0 < secs * 1000) {
    const s = await C.ev(ST), a = await C.ev('window.__game.S.player?.ac.agl ?? 0');
    peak = Math.max(peak, s.west); minAgl = Math.min(minAgl, a);
    await C.sleep(150);
  }
  return { peak, minAgl };
}

for (const v of ONLY.filter((x) => VIEWS[x])) {
  check(`${v}: boots at the farm with cows`, await boot(v));
  check(`${v}: 15 cows, body + head instanced meshes`, await C.ev(`window.__game.world.cows.herd.cows.length === 15 && ['flock-cow', 'flock-cow-head'].every((n) => window.__game.world.root.children.filter((m) => m.name === n && m.isInstancedMesh).length === 1)`));
  await C.ev(`window.__game.setView?.('chase')`);
  const f = await C.ev(FIELD), n = f.cows.length;
  const s0 = await C.ev(ST);
  const hi = await pass(f, 220, 7);
  check(`${v}: pass at ~${Math.round(hi.minAgl)} m AGL: no cow looks up`, hi.peak === 0 && (await C.ev(ST)).stares === s0.stares, `peak ${hi.peak}`);
  const h0 = await C.ev(HEADS);
  const lo = await pass(f, 18, 9);
  const h1 = await C.ev(HEADS);
  let diff = 0;
  for (let i = 0; i < h0.length; i++) diff = Math.max(diff, Math.abs(h0[i] - h1[i]));
  check(`${v}: low pass (${Math.round(lo.minAgl)} m AGL min): the west herd stares`, lo.peak >= Math.ceil(n * 0.6), `${lo.peak}/${n} staring at peak`);
  check(`${v}:   … the head instances really turned`, diff > 0.2, `max matrix change ${diff.toFixed(2)}`);
  await C.ev(`window.__game.teleport({ x: ${f.cx + 1500}, z: ${f.cz + 1500}, alt: 300, heading: 90, speedKt: 100, throttle: 0.7 })`);
  await C.sleep(14000);
  const s2 = await C.ev(ST);
  check(`${v}:   … then they go back to grazing`, s2.active === 0, `${s2.active} still busy`);
  check(`${v}: no console errors`, C.errors.length === 0, C.errors.slice(0, 3).join(' / '));
}
if (process.argv.includes('--closeup')) {
  await C.viewport(1280, 720, false);
  await boot('portrait');
  await C.viewport(1280, 720, false);
  const f = await C.ev(FIELD);
  const g = f.cows.map(([x, z]) => ({ x, z, n: f.cows.filter(([a, b]) => Math.hypot(a - x, b - z) < 30).length })).sort((a, b) => b.n - a.n)[0];
  const v = [-f.u[1], f.u[0]];
  await C.ev(`(() => { const R = window.__game.renderer.renderer, cam = window.__game.camera, render = R.render.bind(R), H = window.__game.world.groundHeightAt;
    const cx = ${g.x} + ${v[0]} * 16 + ${f.u[0]} * 26, cz = ${g.z} + ${v[1]} * 16 + ${f.u[1]} * 26;
    const gy = H(${g.x}, ${g.z});
    R.render = (s, c) => { cam.position.set(cx, H(cx, cz) + 1.6, cz); cam.lookAt(${g.x} - ${f.u[0]} * 40, gy + 5, ${g.z} - ${f.u[1]} * 40); cam.fov = 62; cam.updateProjectionMatrix(); render(s, cam); };
    for (const e of document.querySelectorAll('body *')) e.style.visibility = e.tagName === 'CANVAS' ? 'visible' : 'hidden';
    return true; })()`);
  await C.sleep(800);
  await C.shot(SHOTS, 'closeup_0_grazing');
  await C.ev(`window.__game.teleport({ x: ${g.x + f.u[0] * 90}, z: ${g.z + f.u[1] * 90}, alt: 7, heading: ${headOf(f)}, speedKt: 75, throttle: 0.6 })`);
  await C.sleep(3000);
  await C.shot(SHOTS, 'closeup_stare');
  console.log('closeup shots in', SHOTS, JSON.stringify(g));
}
const bad = results.filter((r) => !r.ok);
console.log(`\n${results.length - bad.length}/${results.length} passed${FALSIFY ? ` (falsify=${FALSIFY}: must be red)` : ''}`);
process.exit(bad.length ? 1 : 0);

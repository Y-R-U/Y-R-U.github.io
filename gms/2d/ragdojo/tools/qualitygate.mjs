#!/usr/bin/env node
/**
 * The Auto graphics governor: down under load, back up after recovery, never flip-flopping.
 *   node tools/qualitygate.mjs             # node checks on a virtual clock + a real GPU Chrome run
 *   node tools/qualitygate.mjs --node      # node checks only
 *   node tools/qualitygate.mjs --falsify   # every mutant must turn something red
 * The browser run uses the DEV hook `__ragdojo.perf.load(ms)`, which burns CPU every frame.
 */
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { setTimeout as sleep } from 'node:timers/promises';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const QSRC = readFileSync(join(ROOT, 'js/quality.js'), 'utf8');
const MAIN = readFileSync(join(ROOT, 'js/main.js'), 'utf8');
const argv = process.argv.slice(2);

/** A machine whose frame time depends on the tier it is drawing at. */
function run(G, profile, secs, start = 0) {
  const g = new G.Governor({ level: start });
  const levels = []; let t = 0, prev = g.level; const changes = [];
  while (t < secs * 1000) {
    const [gap, work] = profile(g.level, t);
    t += gap;
    const lv = g.sample(gap, work, t);
    if (lv !== null) { changes.push({ t: Math.round(t / 100) / 10, from: prev, to: lv }); prev = lv; }
    levels.push([t, g.level]);
  }
  const share = (lv) => {
    let on = 0, last = 0;
    for (const [tt, l] of levels) { if (l === lv) on += tt - last; last = tt; }
    return on / t;
  };
  return { g, changes, share, end: g.level };
}

async function nodeChecks(G) {
  const res = [];
  const ok = (name, v, x = '') => res.push({ name, v: !!v, x });
  const jit = (base, t, amp = 0.6) => base + Math.sin(t * 0.37) * amp;

  // A machine that is fine at 60 fps.
  let r = run(G, (lv, t) => [jit(16.7, t), 3], 60);
  ok('steady 60 fps never drops', r.changes.length === 0, JSON.stringify(r.changes));

  // Under load from the start: 20 fps, heavy JS.
  r = run(G, (lv, t) => [jit(50, t), 44], 30);
  const firstDown = r.changes[0];
  ok('under load it steps down', r.end === 2, `end=${r.end} ${JSON.stringify(r.changes)}`);
  ok('first step within 6 s, not on one bad second', firstDown && firstDown.t >= 2.5 && firstDown.t <= 6, JSON.stringify(firstDown));
  ok('never below the floor', r.changes.every((c) => c.to <= 2));

  // Load, then the load goes away (another app quits): back to the top.
  r = run(G, (lv, t) => (t < 20000 ? [jit(48, t), 40] : [jit(16.7, t), 3]), 60);
  ok('recovers to HIGH once the machine is fine again', r.end === 0, JSON.stringify(r.changes));
  const ups = r.changes.filter((c) => c.to < c.from);
  ok('steps up only after a comfortable stretch (>= 8 s)', ups.length && ups[0].t >= 28, JSON.stringify(ups));

  // The hard case: HIGH is too slow, MEDIUM is fine. It must settle, not bounce.
  const knife = (lv, t) => (lv === 0 ? [jit(31, t, 3), 12] : [jit(16.7, t), 4]);
  r = run(G, knife, 1200);
  const ups2 = r.changes.filter((c) => c.to < c.from).map((c) => c.t);
  const waits = ups2.slice(1).map((t, i) => t - ups2[i]);
  ok('a knife-edge machine settles (<= 12 changes in 20 min)', r.changes.length <= 12, `${r.changes.length} changes`);
  ok('each retry waits longer (backoff)', waits.every((w, i) => i === 0 || w > waits[i - 1] - 2), JSON.stringify(waits));
  ok('it spends most of its time on the tier that works', r.share(1) > 0.85, `medium ${(r.share(1) * 100).toFixed(1)}%`);

  // A display capped at 30 Hz (iOS Low Power Mode) with light JS is not struggling.
  r = run(G, (lv, t) => [jit(33.3, t, 0.3), 3], 60);
  ok('steady 30 fps with idle JS is left alone', r.changes.length === 0, JSON.stringify(r.changes));

  // One hitch every two seconds is not a slow machine.
  r = run(G, (lv, t) => [(Math.floor(t / 2000) !== Math.floor((t + 16.7) / 2000)) ? 200 : jit(16.7, t), 3], 60);
  ok('isolated hitches never drop a tier', r.changes.length === 0, JSON.stringify(r.changes));

  // Uneven pacing (GPU-bound, light JS) at ~40 fps counts as slow.
  let k = 0;
  r = run(G, (lv) => [lv < 2 ? (k++ % 2 ? 33.4 : 16.7) * 1.05 : 16.7, 3], 30);
  ok('janky 16/33 ms pacing steps down', r.end > 0, JSON.stringify(r.changes));

  // A long pause (tab hidden) is not evidence either way.
  const g = new G.Governor({ level: 1 });
  let t = 0;
  for (let i = 0; i < 300; i++) { t += 16.7; g.sample(16.7, 2, t); }
  g.sample(5000, 0, t += 5000);
  ok('a pause resets the comfortable streak', g.good === 0);

  // Quality knobs: Low must actually ease off.
  G.setTier('low');
  const low = { ...G.Q };
  G.setTier('high');
  ok('LOW caps dpr, pixels, passes, particles, glow', low.dpr < G.Q.dpr && low.px < G.Q.px && low.passes < 2 && low.fx < 1 && !low.glow && low.flair < 1, JSON.stringify(low));
  let n = 0; G.setTier('low'); for (let i = 0; i < 4000; i++) n += G.fxCount(3); G.setTier('high');
  ok('LOW halves particle counts', Math.abs(n / 4000 - 1.5) < 0.1, (n / 4000).toFixed(2));
  ok('HIGH spawns exactly what was asked', G.fxCount(7) === 7);
  return res;
}

/** A copy of the game served with main.js swapped, for the browser mutant. */
async function serveGame(mainText) {
  const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.mp3': 'audio/mpeg' };
  const srv = createServer(async (req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]);
    if (p.endsWith('/')) p += 'index.html';
    if (mainText && p === '/js/main.js') { res.writeHead(200, { 'content-type': 'text/javascript', 'cache-control': 'no-store' }); res.end(mainText); return; }
    const f = join(ROOT, p);
    const st = await stat(f).catch(() => null);
    if (!f.startsWith(ROOT) || !st || !st.isFile()) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'content-type': MIME[f.slice(f.lastIndexOf('.'))] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(await readFile(f));
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  return { base: `http://127.0.0.1:${srv.address().port}`, close: () => srv.close() };
}

async function browserChecks(mainText = null, quick = false) {
  const { CDP } = await import('./cdp.mjs');
  const res = [];
  const ok = (name, v, x = '') => res.push({ name, v: !!v, x });
  const srv = await serveGame(mainText);
  const c = await CDP.launch({ gpu: true });
  try {
    await c.viewport(844, 390, 3, true);
    await c.goto(`${srv.base}/index.html?autoplay=1&auto=1`);
    await c.waitFor(`window.__state && window.__state.mode === 'hub'`, 20000);
    await c.eval(`window.__ragdojo.startFight(3)`);
    await sleep(2500);
    const s0 = await c.eval(`({ q: window.__state.quality, w: document.getElementById('game').width, pref: window.__ragdojo.perf.pref })`);
    ok('a fresh device starts on AUTO at HIGH', s0.q === 'high' && s0.pref.mode === 'auto', JSON.stringify(s0));

    await c.eval(`window.__ragdojo.perf.load(45)`);
    const t0 = Date.now();
    const seen = new Set(), toasts = [];
    let down = false;
    while (Date.now() - t0 < 25000) {
      const s = await c.eval(`({ q: window.__state.quality, toast: document.getElementById('qtoast').classList.contains('show') ? document.getElementById('qtoast').textContent : '' })`);
      seen.add(s.q); if (s.toast && !toasts.includes(s.toast)) toasts.push(s.toast);
      if (s.q === 'low') { down = true; break; }
      await sleep(250);
    }
    const tDown = (Date.now() - t0) / 1000;
    ok('forced slow frames take it down to LOW', down, `${tDown.toFixed(1)} s via ${[...seen].join('>')}`);
    if (!down) return res;
    const sLow = await c.eval(`({ w: document.getElementById('game').width, pref: window.__ragdojo.perf.pref })`);
    ok('LOW shrinks the canvas backing store', sLow.w < s0.w, `${s0.w} -> ${sLow.w}`);
    ok('Auto remembers where it settled on this device', sLow.pref.tier === 'low', JSON.stringify(sLow.pref));
    ok('a small toast says so (and only a toast)', toasts.some((t) => /LOW|MEDIUM/.test(t)) && !(await c.eval(`!!document.querySelector('.panel-screen.show')`)), JSON.stringify(toasts));
    if (quick) return res;

    await c.eval(`window.__ragdojo.perf.load(0)`);
    const t1 = Date.now(); let up = false;
    while (Date.now() - t1 < 45000) {
      if ((await c.eval(`window.__state.quality`)) === 'high') { up = true; break; }
      await sleep(400);
    }
    ok('with the load gone it climbs back to HIGH', up, `${((Date.now() - t1) / 1000).toFixed(1)} s`);
    const hist = await c.eval(`window.__ragdojo.perf.governor.history.map((h) => h.level)`);
    ok('it went down and came back without bouncing', JSON.stringify(hist) === '[1,2,1,0]', JSON.stringify(hist));

    // The setting: AUTO -> HIGH -> LOW, stored per device, and a manual tier is never overridden.
    await c.eval(`document.getElementById('btnPause').click()`);
    await sleep(300);
    const label0 = await c.eval(`document.getElementById('btnQuality') && document.getElementById('btnQuality').textContent`);
    await c.eval(`document.getElementById('btnQuality').click()`); await sleep(100);
    await c.eval(`document.getElementById('btnQuality').click()`); await sleep(100);
    const lowSet = await c.eval(`({ label: document.getElementById('btnQuality').textContent, q: window.__state.quality, ls: localStorage.getItem('ragdojo.quality.v1') })`);
    ok('the cog cycles AUTO -> HIGH -> LOW and stores it', label0 === 'AUTO' && lowSet.label === 'LOW' && lowSet.q === 'low' && /"mode":"low"/.test(lowSet.ls), JSON.stringify({ label0, ...lowSet }));
    await c.eval(`document.getElementById('btnQuality').click()`); await sleep(100);
    ok('and back to AUTO', (await c.eval(`document.getElementById('btnQuality').textContent`)) === 'AUTO');
    ok('no console errors', c.errors.length === 0, c.errors.slice(0, 3).join(' | '));
  } finally { c.close(); srv.close(); }
  return res;
}

function report(title, res) {
  console.log(`-- ${title}`);
  for (const r of res) console.log(`${r.v ? 'PASS' : 'FAIL'}  ${r.name}${r.x ? '  ' + r.x : ''}`);
  return res.filter((r) => !r.v).length;
}

async function loadQuality(src) {
  const dir = mkdtempSync(join(tmpdir(), 'qgate-'));
  const f = join(dir, 'quality.mjs');
  writeFileSync(f, src);
  try { return await import(pathToFileURL(f).href); } finally { rmSync(dir, { recursive: true, force: true }); }
}

if (argv.includes('--falsify')) {
  const MUT = [
    ['no step up', ["if (this.level > 0 && this.good", "if (false && this.good"]],
    ['no backoff', ["this.wait = Math.min(this.upMax, this.wait * 3)", "this.wait = this.wait"]],
    ['one slow second drops', ["length >= 3 && this.level", "length >= 1 && this.level"]],
    ['up after one good second', ["const verdict = judge", "this.wait = 1; const verdict = judge"]],
    ['30 Hz cap counts as slow', ["if (g > 36 ||", "if (g > 30 ||"]],
    ['jank ignored', ["(w > 8 || uneven)", "(w > 8)"]],
    ['pause counts', ["if (!(gap > 0) || gap > 250) { this.reset(now); return null; }", "if (!(gap > 0)) return null;"]],
    ['low eases nothing', ["low:    { dpr: 1,    px: 1.3e6, passes: 1, fx: 0.5,  glow: false, flair: 0.5 }", "low:    { dpr: 2,    px: 3.5e6, passes: 9, fx: 1,  glow: true, flair: 1 }"]],
  ];
  let survived = 0;
  for (const [name, [a, b]] of MUT) {
    if (!QSRC.includes(a)) { console.log(`MUTANT ${name}: pattern not found`); survived++; continue; }
    const fails = (await nodeChecks(await loadQuality(QSRC.replace(a, b)))).filter((r) => !r.v);
    console.log(`${fails.length ? 'RED ' : 'SURVIVED'}  ${name}${fails.length ? '  (' + fails[0].name + ')' : ''}`);
    if (!fails.length) survived++;
  }
  // The real game, with the governor never consulted.
  const dead = MAIN.replace("const lv = governor.sample(gap, work, now);", "const lv = null;");
  if (dead === MAIN) { console.log('MUTANT main never governs: pattern not found'); survived++; }
  else {
    const fails = (await browserChecks(dead, true)).filter((r) => !r.v);
    console.log(`${fails.length ? 'RED ' : 'SURVIVED'}  main.js never governs${fails.length ? '  (' + fails[0].name + ')' : ''}`);
    if (!fails.length) survived++;
  }
  console.log(survived ? `${survived} mutant(s) SURVIVED` : 'all mutants red');
  process.exit(survived ? 1 : 0);
}

let fail = report('governor (node, virtual clock)', await nodeChecks(await import('../js/quality.js')));
if (!argv.includes('--node')) fail += report('real game (GPU Chrome, perf.load)', await browserChecks());
console.log(fail ? `${fail} FAILED` : 'all passed');
process.exit(fail ? 1 : 0);

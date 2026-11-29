// RELEASE-G1 soak: the real game for N minutes of WALL time at timescale 1, portrait 390×844 touch, real taps.
// Sorties cycle C172 / F-35 / Jumbo / Herc / Bathtub across airports: aircraft chip, map START HERE, a FLY THERE ferry hop
// mid-flight, stick / throttle / view / LAND / DEMAND IT / DEMAND TAKEOFF, then Quit to menu. Every 30 s: heap (CDP, before
// and after a forced GC), renderer.info, DOM nodes, AI count, audio nodes, rAF fps, errors. After every airport arrival and
// at every menu stop the AI is sent home (__kingdom.quietTraffic) and geometries/textures are read against the first
// reading with the same key (menu:<airport> or <airport>:<plane>).
//   ~/.claude/bin/cdp start --port 9721 --idle 7200 --max 21600 -- --use-angle=metal
//   node tools/soak.mjs [--minutes=30] [--port=9721] [--falsify=leak|listener] [--tag=name]
//   --snaps=1,3,5 --snapdir=<dir>: heap snapshots at those menu stops, all in this one CDP session (node ids match)
//   node tools/soak.mjs --rejudge=docs/review/soak/soak-<stamp>.json      (re-apply the GPU rule to a finished run)
// falsify: leak = every ferry leaves its world undisposed; listener = the career's rankUp unsubscribe becomes a no-op;
//   audiocache = the decoded radio-line cache is unbounded again (POLISH2)
// Output: docs/review/soak/soak-<stamp>[-tag].csv, .json, .md
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { connect, sleep, SNAP } from './loop/driver.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, '..', 'docs', 'review', 'soak');
mkdirSync(OUT, { recursive: true });
const argv = process.argv.slice(2);
const arg = (k, d) => { const a = argv.find((x) => x === `--${k}` || x.startsWith(`--${k}=`)); if (!a) return d; const v = a.split('=')[1]; return v === undefined ? true : v; };
const PORT = +arg('port', 9721), BASE = arg('url', 'http://127.0.0.1:8888/gms/3d/krayzee/');
const MINUTES = +arg('minutes', 30), FALSIFY = arg('falsify', ''), TAG = arg('tag', FALSIFY ? `falsify-${FALSIFY}` : '');
const WARM = +arg('warm', 3) * 60, SAMPLE = 30;
const SORTIE = +arg('sortie', 5.2) * 60;
const SNAPS = String(arg('snaps', '')).split(',').filter(Boolean).map(Number), SNAPDIR = arg('snapdir', '');
let menuStops = 0;
// plane, START HERE airport, FLY THERE destination
const PLAN = [['c172', 'royal', 'farm'], ['f35', 'airbase', 'royal'], ['jumbo', 'royal', 'airbase'], ['herc', 'airbase', 'royal'], ['bathtub', 'farm', 'royal']];
const PROFILE = { name: 'Soak', gender: 'm', company: 'Soak Air', primary: '#b3122e', secondary: '#f4efe6', accent: '#d4a017', voice: 'toff', registration: 'K-SOAK' };
const SEEN = { 'krayzee.coach': { goal: 1, stick: 1, release: 1, radio: 1, bank: 1 }, 'krayzee.coachTakeoff': 1, 'krayzee.hints': { ctx: 'seen', map: 'seen', auto: 'seen', mouse: 'seen' } };
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
const r1 = (v) => (typeof v === 'number' ? Math.round(v * 10) / 10 : v);

// before any page script: rAF frame times, long gaps, audio node creation / collection
const INIT = `(() => {
  const F = window.__soak = { dt: [], last: 0, gaps: [], aCreated: 0, aLive: 0 };
  const raf = window.requestAnimationFrame.bind(window);
  (function tick(t) { if (F.last) { const d = t - F.last; F.dt.push(d); if (d > 2000) F.gaps.push([Math.round(performance.now()), Math.round(d)]); } F.last = t; raf(tick); })(0);
  const reg = new FinalizationRegistry(() => { F.aLive--; });
  const C = window.BaseAudioContext && BaseAudioContext.prototype;
  if (C) for (const k of Object.getOwnPropertyNames(C)) if (/^create(?!PeriodicWave|Buffer$)/.test(k) && typeof C[k] === 'function') {
    const f = C[k]; C[k] = function (...a) { const n = f.apply(this, a); F.aCreated++; F.aLive++; try { reg.register(n, 0); } catch (e) {} return n; };
  }
  for (const N of ['GainNode', 'OscillatorNode', 'AudioBufferSourceNode', 'BiquadFilterNode', 'StereoPannerNode', 'PannerNode', 'DelayNode', 'ConvolverNode', 'DynamicsCompressorNode', 'WaveShaperNode'])
    if (window[N]) { const B = window[N]; window[N] = new Proxy(B, { construct(t, a) { const n = Reflect.construct(t, a); F.aCreated++; F.aLive++; try { reg.register(n, 0); } catch (e) {} return n; } }); }
})()`;

// renderer + scene-graph counts; scene = the root any rig hangs from
const GPU = `(() => { const g = __game, R = g.renderer?.renderer; if (!R) return null; const m = R.info.memory;
  let sc = window.__soakScene; if (!sc) for (const e of g.traffic?.list || []) { let o = e.rig?.root; while (o?.parent) o = o.parent; if (o?.isScene) { sc = window.__soakScene = o; break; } }
  let sg = 0, st = 0, objs = 0; if (sc) { const G = new Set(), T = new Set();
    sc.traverse((o) => { objs++; if (o.geometry) G.add(o.geometry); for (const mt of [].concat(o.material || [])) { if (!mt) continue; for (const k in mt) { const v = mt[k]; if (v && v.isTexture) T.add(v); } if (mt.uniforms) for (const k in mt.uniforms) { const v = mt.uniforms[k]?.value; if (v && v.isTexture) T.add(v); } } });
    sg = G.size; st = T.size; }
  return { geo: m.geometries, tex: m.textures, prog: R.info.programs?.length ?? 0, calls: R.info.render.calls, tris: R.info.render.triangles, sceneGeo: sg, sceneTex: st, objs,
    ai: (g.traffic?.list || []).filter((e) => !e.player).length, q: R.quality ?? g.state().quality, airport: window.__kingdom?.state().airport, mode: g.S.mode, type: g.S.player ? g.S.type : null }; })()`;
const FRAMES = `(() => { const F = window.__soak; const d = F.dt; F.dt = []; const gaps = F.gaps.splice(0); return { d, gaps, aCreated: F.aCreated, aLive: F.aLive }; })()`;

let D, stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const rows = [], hops = [], quiet = [], acts = {}, notes = [];
let allFrames = [];   // [tWall, dt]
let t0 = 0, lastSample = -1e9, errSeen = 0;
const tNow = () => (Date.now() - t0) / 1000;
const bump = (k) => { acts[k] = (acts[k] || 0) + 1; };
const snap = () => D.evSafe(SNAP);
const waitReal = async (fn, ms, every = 200) => { const s = Date.now(); while (Date.now() - s < ms) { const v = await fn(); if (v) return v; await sleep(every); } return null; };
const K = () => D.evSafe('window.__kingdom?.state()');

async function metrics() {
  const r = await D.send('Performance.getMetrics');
  const o = {}; for (const m of r.metrics) o[m.name] = m.value; return o;
}
async function gc() { try { await D.send('HeapProfiler.collectGarbage'); } catch (e) { /* */ } }

async function sample(force = false) {
  const t = tNow();
  if (!force && t - lastSample < SAMPLE) return;
  lastSample = t;
  const fr = await D.evSafe(FRAMES, { d: [], gaps: [] });
  for (const d of fr.d) allFrames.push([t, d]);
  const sorted = [...fr.d].sort((a, b) => a - b), q = (p) => sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))] : null;
  const m0 = await metrics();
  await gc();
  const m1 = await metrics();
  let hu = null; try { hu = await D.send('Runtime.getHeapUsage'); } catch (e) { /* older Chrome */ }
  const gpu = await D.evSafe(GPU, {}) || {};
  const aCache = await D.evSafe(`import('./js/audio/index.js').then((m) => { const a = m.getAudio(); if (a && ${FALSIFY === 'audiocache'}) a.cacheMax = 1e9; return a?.cacheSize?.() ?? null; })`, null);
  const s = await snap();
  const row = { t: Math.round(t), mode: gpu.mode, plane: gpu.type, airport: gpu.airport, phase: s?.p?.phase || '', agl: s?.p ? Math.round(s.p.agl) : '', view: s?.view,
    heapMB: r1(m0.JSHeapUsedSize / 1048576), heapGcMB: r1(m1.JSHeapUsedSize / 1048576), heapTotMB: r1(m1.JSHeapTotalSize / 1048576), bufMB: hu?.backingStorageSize != null ? r1(hu.backingStorageSize / 1048576) : '',
    geo: gpu.geo, tex: gpu.tex, prog: gpu.prog, calls: gpu.calls, ktris: gpu.tris != null ? Math.round(gpu.tris / 1000) : '', sceneGeo: gpu.sceneGeo, sceneTex: gpu.sceneTex, objs: gpu.objs,
    dom: m1.Nodes, listeners: m1.JSEventListeners, docs: m1.Documents, ai: gpu.ai, aCreated: fr.aCreated, aLive: fr.aLive, aCache,
    frames: fr.d.length, fpsMed: q(0.5) ? r1(1000 / q(0.5)) : '', fpsP10: q(0.9) ? r1(1000 / q(0.9)) : '', maxMs: sorted.length ? Math.round(sorted.at(-1)) : '',
    gaps: fr.gaps.length, errors: D.errors.length, q: gpu.q };
  for (const g of fr.gaps) notes.push(`t=${Math.round(t)} frozen frame ${g[1]} ms`);
  rows.push(row);
  if (D.errors.length > errSeen) { for (const e of D.errors.slice(errSeen)) log('  ERROR', e); errSeen = D.errors.length; }
  log(`t=${row.t}s ${row.mode} ${row.plane || '-'}@${row.airport} ${row.phase} agl ${row.agl} | heap ${row.heapMB}→${row.heapGcMB} MB buf ${row.bufMB} | geo ${row.geo} tex ${row.tex} prog ${row.prog} calls ${row.calls} | dom ${row.dom} ai ${row.ai} audio ${row.aLive}/${row.aCreated} cache ${row.aCache} | fps ${row.fpsMed}/${row.fpsP10} max ${row.maxMs}ms`);
}

// AI sent home, a GC, then the world + player (or world only at the menu) counted
async function quietRead(key, why) {
  await D.evSafe('window.__kingdom?.quietTraffic()');
  await sleep(700);
  await gc();
  const g = await D.evSafe(GPU, {});
  const m = await metrics();
  const base = quiet.find((x) => x.key === key);
  let hu = null; try { hu = await D.send('Runtime.getHeapUsage'); } catch (e) { /* */ }
  const r = { t: Math.round(tNow()), key, why, geo: g.geo, tex: g.tex, prog: g.prog, ai: g.ai, heapGcMB: r1(m.JSHeapUsedSize / 1048576), bufMB: hu?.backingStorageSize != null ? r1(hu.backingStorageSize / 1048576) : null };
  if (base) { r.dGeo = r1((g.geo - base.geo) / base.geo * 100); r.dTex = r1((g.tex - base.tex) / base.tex * 100); }
  quiet.push(r);
  log(`  quiet[${key}] ${why}: geo ${g.geo} tex ${g.tex} prog ${g.prog} (ai left ${g.ai}) heap ${r.heapGcMB} MB buf ${r.bufMB}${base ? ` vs base ${base.geo}/${base.tex}: ${r.dGeo}% / ${r.dTex}%` : ' (baseline)'}`);
}

async function heapSnap(name) {
  mkdirSync(SNAPDIR, { recursive: true });
  const f = join(SNAPDIR, name + '.heapsnapshot'), parts = [];
  D.onEvent = (d) => { if (d.method === 'HeapProfiler.addHeapSnapshotChunk') parts.push(d.params.chunk); };
  await gc(); await gc();
  await D.send('HeapProfiler.takeHeapSnapshot', { reportProgress: false, captureNumericValue: false }, 300000);
  D.onEvent = null;
  writeFileSync(f, parts.join(''));
  log(`  heap snapshot ${f}`);
}

async function tapUntil(sel, effect, { tries = 3, ms = 2000 } = {}) {
  if (!(await waitReal(() => D.rect(sel), 2500))) return false;
  await sleep(250);
  for (let i = 0; i < tries; i++) {
    if (i && await effect()) return true;
    const r = await D.tap(sel);
    if (!r) return false;
    if (r.covered) { await sleep(800); continue; }
    if (await waitReal(effect, ms)) return true;
  }
  return false;
}
async function skipReel() { for (let i = 0; i < 8 && (await D.rect('.krz-reel')); i++) { if (!(await D.tap('.krz-reel-all'))) await D.tap('.krz-reel-next'); bump('reel'); await sleep(450); } }

async function startFree() {
  if (!(await tapUntil('.kz-btn[data-a="free"]', async () => (await snap())?.mode === 'play'))) { notes.push(`t=${Math.round(tNow())} Free Flight tap failed`); return false; }
  bump('freeFlight'); await sleep(600); return true;
}
async function pickPlane(type) {
  if ((await snap())?.type === type) return true;
  const sel = `.krz-plane:not([hidden]) [data-a="${type}"]`;
  if (!(await waitReal(() => D.rect(sel), 3000))) { notes.push(`t=${Math.round(tNow())} aircraft chip ${type} not offered`); return false; }
  await D.ev(`document.querySelector('${sel}').scrollIntoView({ inline: 'center', block: 'nearest' })`);
  await sleep(300);
  const ok = await tapUntil(sel, async () => (await snap())?.type === type, { ms: 4000 });
  if (ok) bump('planeChip'); else notes.push(`t=${Math.round(tNow())} aircraft chip ${type} had no effect`);
  return ok;
}
async function mapTo(id, kind) {
  if (!(await tapUntil('.krz-map-chip', async () => !!(await D.rect('.krz-map'))))) { notes.push(`t=${Math.round(tNow())} map chip failed`); return false; }
  if (!(await tapUntil(`.krz-map [data-pin="${id}"]`, async () => (await K())?.pick === id))) { notes.push(`t=${Math.round(tNow())} pin ${id} failed`); await D.tap('.krz-map-x'); return false; }
  const btn = (await D.rect('.krz-map-go'))?.txt || '';
  const ok = await tapUntil('.krz-map-go', async () => { const k = await K(); return k?.dest === id || k?.airport === id || !!k?.phase; }, { ms: 3000 });
  if (await D.rect('.krz-map')) await D.tap('.krz-map-x');
  if (!ok) { notes.push(`t=${Math.round(tNow())} ${kind} ${id} ("${btn}") refused`); return false; }
  bump(kind === 'start' ? 'startHere' : 'flyThere');
  return true;
}
async function quitToMenu() {
  await D.tap('.krz-map-x');
  if (!(await tapUntil('[data-act="pause"]', () => D.evSafe('!!document.querySelector(".kz-pop.on")')))) { notes.push(`t=${Math.round(tNow())} pause failed`); return false; }
  await sleep(400);
  await tapUntil('.kz-pop.on .kz-btn.danger', async () => (await D.evSafe('!!document.querySelector(".krz-quitc") && !document.querySelector(".krz-quitc").hidden')) || (await snap())?.mode === 'attract');
  if ((await snap())?.mode !== 'attract') await tapUntil('.krz-quitc-go', async () => (await snap())?.mode === 'attract', { ms: 3000 });
  const ok = (await snap())?.mode === 'attract';
  if (ok) bump('quit'); else notes.push(`t=${Math.round(tNow())} quit failed`);
  await sleep(800);
  return ok;
}

// one sortie: plane chip, START HERE, fly with periodic thumbs, ferry hop, LAND/DEMAND loop
async function sortie([plane, from, to], endAt) {
  log(`== sortie ${plane} from ${from} → ${to}`);
  if ((await snap())?.mode !== 'play' && !(await startFree())) return;
  // the real leak this lane fixed (career.on('rankUp') never unsubscribed, so every play kept its world): put it back
  if (FALSIFY === 'listener') await D.evSafe(`(() => { const c = __game.wiring.game?.career; if (!c || c.__soakF) return 0; const on = c.on; c.on = (t, fn) => { on(t, fn); return () => {}; }; c.__soakF = 1; return 1; })()`);
  // the farm refuses the jets: pick the plane where both it and the plane before it may stand
  const JET = ['f35', 'jumbo', 'herc'];
  const pickFirst = !((await K())?.airport === 'farm' && JET.includes(plane));
  if (pickFirst) await pickPlane(plane);
  let moved = false;
  if ((await K())?.airport !== from && await mapTo(from, 'start')) {
    await waitReal(async () => { const k = await K(); return k?.airport === from && !k.phase; }, 40000, 400);
    hops.push({ t: Math.round(tNow()), kind: 'start', to: from, plane });
    moved = true;
    await sleep(1500);
  }
  if (!pickFirst) await pickPlane(plane);
  await sleep(800);
  await quietRead(`${from}:${plane}`, moved ? 'after START HERE' : 'on the ground');
  let nextView = tNow() + 20, nextStick = tNow() + 60, nextThr = tNow() + 95, ferryAt = tNow() + 70, ferried = false, ferryT = 0, stoppedSince = null, landAt = null;
  while (tNow() < endAt) {
    await sample();
    const s = await snap();
    if (!s?.p) { await sleep(500); continue; }
    const p = s.p, now = tNow(), k = await K();
    await skipReel();
    if (now > nextView) { nextView = now + 40; if (await D.tap('[data-act="view"]')) bump('view'); }
    if (!p.gnd && p.agl > 100 && now > nextStick && !k?.phase) {
      nextStick = now + 75;
      const b = await D.rect('.krz-stick-base');
      if (b) { await D.hold(b.cx, b.cy, (acts.stick || 0) % 2 ? -26 : 26, 8, 2000); bump('stick'); }
    }
    if (!p.gnd && p.agl > 100 && now > nextThr && !k?.phase) {
      nextThr = now + 110;
      const t = await D.rect('.krz-thr');
      if (t) {
        const yOf = (v) => t.y + 14 + (1 - v) * (t.h - 28), id = 90 + (acts.thr || 0) % 9;
        await D.touchStart(t.cx, yOf(0.6), id);
        for (let i = 0; i < 4; i++) { await sleep(40); await D.touchMove(t.cx, yOf(0.56 - i * 0.02), id); }
        await D.touchEnd(); bump('thr');
        await sleep(4000);
        if (await D.tap('.krz-thr-auto')) bump('thrAuto');
      }
    }
    // the ferry hop: FLY THERE once airborne; after arrival the AI-free reading, then LAND when the tower lets us
    if (!ferried && !p.gnd && p.agl > 60 && now > ferryAt) {
      ferried = true;
      if (FALSIFY === 'leak') { await D.ev(`(() => { const w = __game.world; (window.__soakLeak ||= []).push(w); w.dispose = () => {}; return 1; })()`); log('  !! falsify leak: this world will never be disposed (kept in the scene and in window.__soakLeak)'); }
      if (await mapTo(to, 'fly')) ferryT = now;
    }
    if (ferryT && k && k.airport === to && !k.phase) {
      hops.push({ t: Math.round(now), kind: 'ferry', to, plane, secs: Math.round(now - ferryT) });
      log(`  ferry to ${to} arrived after ${Math.round(now - ferryT)} s`);
      ferryT = 0; landAt = now + 45;
      await sleep(1500);
      await quietRead(`${to}:${plane}`, 'after FLY THERE');
    }
    if (ferryT && now - ferryT > 300) { notes.push(`t=${Math.round(now)} ferry to ${to} not arrived in 300 s (airport ${k?.airport}, phase ${k?.phase})`); ferryT = 0; landAt = now; }
    if (landAt && now > landAt && !p.gnd && s.land && !s.land.hidden && s.land.state === 'idle') { landAt = null; if (await D.tap('.krz-land')) bump('land'); }
    if (!ferried && !ferryT && !landAt && now > endAt - 120 && !p.gnd && s.land && !s.land.hidden && s.land.state === 'idle') { landAt = null; if (await D.tap('.krz-land')) bump('land'); }
    if (p.gnd && p.kt < 1 && !k?.phase) {
      stoppedSince ??= now;
      if (now - stoppedSince > 6) {
        if (s.finish?.state === 'ready') { if (await D.tap('.krz-finish')) bump('demandIt'); }
        else if (s.ground?.takeoff) { if (await D.tap('.krz-gbtn-to')) bump('demandTakeoff'); }
        stoppedSince = now;
      }
    } else stoppedSince = null;
    await sleep(700);
  }
  await quitToMenu();
  const k = await K();
  await quietRead(`menu:${k?.airport}`, `menu after ${plane}`);
  menuStops++;
  if (SNAPDIR && SNAPS.includes(menuStops)) await heapSnap(`stop${menuStops}`);
}

function fitSlope(pts) {
  const n = pts.length; if (n < 3) return { slope: 0, r2: 0 };
  const mx = pts.reduce((a, p) => a + p[0], 0) / n, my = pts.reduce((a, p) => a + p[1], 0) / n;
  let sxy = 0, sxx = 0, syy = 0; for (const [x, y] of pts) { sxy += (x - mx) * (y - my); sxx += (x - mx) ** 2; syy += (y - my) ** 2; }
  const slope = sxx ? sxy / sxx : 0; return { slope, r2: sxx && syy ? (sxy * sxy) / (sxx * syy) : 0, mean: my };
}
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null; };
function p10fps(frames) { const s = frames.map((f) => f[1]).sort((a, b) => a - b); return s.length ? r1(1000 / s[Math.floor(0.9 * s.length)]) : null; }

// a leak only grows: a repeat reading may sit at most max(10 %, 3 objects) above the first reading with its key. The floor:
// the menu holds ~13 textures, and effects make their textures on first use (a boot reading is taken before any has run)
function gpuRule(quiet) {
  const first = (q) => quiet.find((x) => x.key === q.key);
  const over = (q, k) => q[k] - first(q)[k] > Math.max(3, first(q)[k] * 0.1);
  const comps = quiet.filter((q) => first(q) !== q), bad = comps.filter((q) => over(q, 'geo') || over(q, 'tex'));
  const d = (q, k) => q[k] - first(q)[k];
  return { pass: comps.length > 0 && !bad.length, detail: `${comps.length} repeat readings vs their first; ${bad.length ? 'GREW past +max(10 %, 3): ' + bad.map((q) => `${q.key} geo ${d(q, 'geo') >= 0 ? '+' : ''}${d(q, 'geo')} tex ${d(q, 'tex') >= 0 ? '+' : ''}${d(q, 'tex')}`).join('; ') : 'none grew past +max(10 %, 3)'}` +
    (comps.length ? ` (largest change geo ${Math.max(...comps.map((q) => d(q, 'geo')))}/${Math.min(...comps.map((q) => d(q, 'geo')))}, tex ${Math.max(...comps.map((q) => d(q, 'tex')))}/${Math.min(...comps.map((q) => d(q, 'tex')))})` : ' — no repeat key, rule not tested') };
}

// POLISH2: ArrayBuffer backing stores (decoded audio, geometry arrays) are outside JSHeapUsedSize: each menu reading after
// the warm-up vs the first at that menu, after a GC; > 5 MB and > 15 % fails (the unbounded radio cache: +12.8 MB, +22 % in 13 min)
function bufRule(quiet) {
  const mq = quiet.filter((q) => q.key.startsWith('menu:') && q.bufMB != null && q.t >= WARM);
  const grow = mq.map((q) => { const f = mq.find((x) => x.key === q.key); return { q, d: q.bufMB - f.bufMB, pc: f.bufMB ? (q.bufMB - f.bufMB) / f.bufMB * 100 : 0 }; }).filter((x) => x.q !== mq.find((y) => y.key === x.q.key));
  if (!grow.length) return null;
  const w = grow.reduce((a, b) => (b.d > a.d ? b : a));
  return { pass: !(w.d > 5 && w.pc > 15), detail: `${grow.length} repeat menu readings; largest growth ${w.q.key} ${r1(w.d)} MB (${r1(w.pc)} %) at t=${w.q.t}` };
}

function judge() {
  const R = {};
  R.errors = { pass: D.errors.length === 0, detail: D.errors.length ? [...new Set(D.errors)].slice(0, 8) : 'none' };
  const post = rows.filter((r) => r.t >= WARM && r.heapGcMB);
  const h0 = med(post.slice(0, 3).map((r) => r.heapGcMB)), h1 = med(post.slice(-3).map((r) => r.heapGcMB));
  const fit = fitSlope(post.map((r) => [r.t / 60, r.heapGcMB]));
  const growth = h0 ? (h1 - h0) / h0 * 100 : 0, proj = h0 ? fit.slope * (post.length ? (post.at(-1).t - post[0].t) / 60 : 0) / h0 * 100 : 0;
  const climbing = fit.r2 > 0.5 && proj > 10;
  R.heap = { pass: growth <= 25 && !climbing, detail: `post-GC heap after ${WARM / 60} min warm-up ${h0} → ${h1} MB (${r1(growth)} %), slope ${r1(fit.slope * 100) / 100} MB/min, R² ${r1(fit.r2 * 100) / 100}, fitted growth ${r1(proj)} %${climbing ? ' — CLIMBING' : ''}` };
  const br = bufRule(quiet); if (br) R.buffers = br;
  R.gpu = gpuRule(quiet);
  const end = rows.at(-1)?.t || 0;
  const a = p10fps(allFrames.filter((f) => f[0] <= 300)), b = p10fps(allFrames.filter((f) => f[0] >= end - 300));
  R.fps = { pass: a != null && b != null && b >= a * 0.8, detail: `fps p10 first 5 min ${a}, last 5 min ${b} (${a ? r1((b - a) / a * 100) : '?'} %)` };
  const gaps = notes.filter((n) => /frozen frame/.test(n));
  R.frozen = { pass: gaps.length === 0, detail: gaps.length ? gaps.join('; ') : `none; longest frame ${Math.round(Math.max(0, ...allFrames.map((f) => f[1])))} ms` };
  return R;
}

function writeMd(base, { ok, res, sorties: i, minutes = MINUTES }) {
  const md = [`# Soak ${stamp}${TAG ? ' (' + TAG + ')' : ''}: ${ok ? 'PASS' : 'FAIL'}`, '',
  `${minutes} min wall, timescale 1, portrait 390×844 DPR 3 touch, ANGLE-Metal headless. ${i} sorties (${PLAN.map((p) => p[0]).join(' / ')}), ${hops.length} airport hops. CSV: \`${base.split('/').pop()}.csv\`.`, '',
  '| rule | result | detail |', '|---|---|---|',
  ...Object.entries(res).map(([k, v]) => `| ${k} | ${v.pass ? 'PASS' : '**FAIL**'} | ${String(Array.isArray(v.detail) ? v.detail.join('; ') : v.detail).replace(/\|/g, '/')} |`), '',
  `Thumb actions: ${Object.entries(acts).map(([k, v]) => `${k} ${v}`).join(', ')}.`, '',
  `Hops: ${hops.map((h) => `${h.t}s ${h.kind}→${h.to} (${h.plane}${h.secs ? `, ${h.secs} s` : ''})`).join('; ') || 'none'}.`, '',
  '## Quiet readings (AI sent home, after GC)', '', '| t s | key | why | geometries | textures | programs | Δgeo % | Δtex % | heap MB |', '|---|---|---|---|---|---|---|---|---|',
  ...quiet.map((q) => `| ${q.t} | ${q.key} | ${q.why} | ${q.geo} | ${q.tex} | ${q.prog} | ${q.dGeo ?? '—'} | ${q.dTex ?? '—'} | ${q.heapGcMB} |`), '',
  notes.length ? '## Notes\n\n' + notes.map((n) => '- ' + n).join('\n') : ''].join('\n');
  writeFileSync(base + '.md', md + '\n');
}

// --rejudge=<run>.json: re-apply the GPU rule to a finished run (the other rules need its raw frames, so they are kept)
if (arg('rejudge', '')) {
  const f = String(arg('rejudge')), J = JSON.parse(readFileSync(f, 'utf8'));
  rows.push(...J.rows); hops.push(...J.hops); quiet.push(...J.quiet); notes.push(...J.notes); Object.assign(acts, J.acts);
  J.rules.gpu = gpuRule(quiet); { const br = bufRule(quiet); if (br) J.rules.buffers = br; } J.ok = Object.values(J.rules).every((r) => r.pass);
  stamp = f.match(/soak-(.+?)\.json$/)[1];
  writeFileSync(f, JSON.stringify(J, null, 1));
  writeMd(f.replace(/\.json$/, ''), { ok: J.ok, res: J.rules, sorties: J.sorties ?? '?', minutes: J.minutes });
  log(`rejudged ${f}: ${J.ok ? 'PASS' : 'FAIL'}; gpu ${J.rules.gpu.pass ? 'PASS' : 'FAIL'} ${J.rules.gpu.detail}`);
  process.exit(J.ok ? 0 : 1);
}

// ---------------------------------------------------------------- main
// a fresh tab: a reused one still holds the last run's document until its renderer lets go, and that reads as heap
{ const old = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).filter((t) => t.type === 'page');
  await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' });
  for (const t of old) await fetch(`http://127.0.0.1:${PORT}/json/close/${t.id}`); await sleep(500); }
D = await connect(PORT);
await D.send('Performance.enable');
await D.send('HeapProfiler.enable');
await D.send('Network.enable'); await D.send('Network.setCacheDisabled', { cacheDisabled: true });
await D.send('Page.addScriptToEvaluateOnNewDocument', { source: INIT });
await D.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 3, mobile: true, screenOrientation: { type: 'portraitPrimary', angle: 0 } });
await D.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
await D.send('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (Linux; Android 14; SM-S908B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Mobile Safari/537.36' });
await D.send('Page.navigate', { url: BASE + 'docs/' }); await sleep(400);
await D.ev(`(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('krayzee.')) localStorage.removeItem(k);
  localStorage.setItem('krayzee.profile', ${JSON.stringify(JSON.stringify(PROFILE))});
  const x = ${JSON.stringify(SEEN)}; for (const k in x) localStorage.setItem(k, JSON.stringify(x[k]));
  localStorage.setItem('krayzee.settings', JSON.stringify({ v: 3, difficulty: 'easy' })); return 1; })()`);
D.errors.length = 0;
await D.send('Page.navigate', { url: `${BASE}?noaccount=1&intro=0&allplanes=1` });
if (!(await waitReal(() => D.evSafe('!!window.__krayzeeReady'), 60000, 300))) { log('not ready'); process.exit(2); }
await waitReal(() => D.rect('.kz-btn[data-a="free"]'), 10000);
t0 = Date.now();
log(`soak ${MINUTES} min wall, timescale 1, 390×844 DPR 3${FALSIFY ? `, FALSIFY ${FALSIFY}` : ''}`);
await sleep(2000);
await sample(true);
await quietRead('menu:royal', 'boot menu');
let i = 0, frontT = 0;
while (tNow() < MINUTES * 60 - 20) {
  if (Date.now() - frontT > 20000) { frontT = Date.now(); await D.front(); }
  const end = Math.min(MINUTES * 60 - 10, tNow() + SORTIE);
  try { await sortie(PLAN[i % PLAN.length], end); } catch (e) { notes.push(`t=${Math.round(tNow())} sortie ${PLAN[i % PLAN.length][0]} threw: ${e.message}`); log('  sortie threw', e.message); if (!(await D.alive())) { notes.push('Chrome gone'); break; } }
  i++;
}
await sample(true);
const res = judge();
const ok = Object.values(res).every((r) => r.pass);
const base = join(OUT, `soak-${stamp}${TAG ? '-' + TAG : ''}`);
const cols = Object.keys(rows[0] || {});
writeFileSync(base + '.csv', [cols.join(','), ...rows.map((r) => cols.map((c) => r[c] ?? '').join(','))].join('\n') + '\n');
writeFileSync(base + '.json', JSON.stringify({ minutes: MINUTES, sorties: i, falsify: FALSIFY || null, ok, rules: res, acts, hops, quiet, notes, rows }, null, 1));
writeMd(base, { ok, res, sorties: i });
log(`SOAK ${ok ? 'PASS' : 'FAIL'}`); for (const [k, v] of Object.entries(res)) log(`  ${k}: ${v.pass ? 'PASS' : 'FAIL'} ${Array.isArray(v.detail) ? v.detail.join('; ') : v.detail}`);
log('wrote', base + '.{csv,json,md}');
D.close();
process.exit(ok ? 0 : 1);

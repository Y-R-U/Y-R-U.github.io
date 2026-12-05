#!/usr/bin/env node
/**
 * Diagnostic, not a gate: per-frame JS cost of real fights in GPU Chrome.
 *   node tools/perfprobe.mjs [--throttle=6] [--secs=8] [--only=god40] [--flush] [--profile] [--quality=high|low]
 * Times every rAF callback in the page (work), plus main.js's own update/render split
 * (__ragdojo.perf, DEV). --flush reads one pixel back after each frame so GPU raster is
 * counted too. --profile prints the hottest functions by self time.
 */
import { harness } from './cdp.mjs';
import { setTimeout as sleep } from 'node:timers/promises';

const arg = (k, d) => { const a = process.argv.find((x) => x.startsWith(`--${k}`)); return a ? (a.includes('=') ? a.split('=')[1] : true) : d; };
const THROTTLE = +arg('throttle', 1), SECS = +arg('secs', 8), ONLY = arg('only', ''), FLUSH = !!arg('flush', false);
const PROFILE = !!arg('profile', false), QUALITY = arg('quality', 'high');

const VIEWS = { desk: [1280, 720, 1], phone: [844, 390, 3] };
const SCEN = [
  { id: 'light5', view: 'desk', setup: `R.startFight(5)` },
  { id: 'light5', view: 'phone', setup: `R.startFight(5)` },
  { id: 'cyber40', view: 'desk', theme: 'cyborg', setup: `R.startFight(40)` },
  { id: 'god40', view: 'desk', theme: 'god', setup: `R.startFight(40)` },
  { id: 'god40', view: 'phone', theme: 'god', setup: `R.startFight(40)` },
  { id: 'god-lms8', view: 'phone', theme: 'god', setup: `R.arena.practise('lms', 7)` },
  { id: 'demo', view: 'phone', setup: `` },
  // Worst case on purpose: DEITIES slams, strikes and casts on a loop, plus the tear-apart.
  { id: 'god-storm', view: 'phone', theme: 'god', setup: `R.startFight(40); const m = R.match; setInterval(() => { if (R.match !== m) return; m.flair.slam(700 + Math.random() * 300); m.flair.impact(900, 600); m.flair.cast(m.player, m.player.x, 600); m.fx.burst(800, 600, 60); m.fx.spawn(800, 600, 0, -200, 'ink', 10); m.fx.spawn(800, 600, 0, -200, 'scrap', 8); }, 300); setTimeout(() => { if (R.match === m) for (const e of m.enemies) m.tearApart(e); }, 2500)` },
];

const INJECT = `(() => {
  const raf = window.requestAnimationFrame.bind(window);
  const W = window.__probe = { work: [], gaps: [], last: 0, flush: ${FLUSH} };
  window.requestAnimationFrame = (cb) => raf((t) => {
    const a = performance.now();
    cb(t);
    if (W.flush) { const c = document.getElementById('game'); if (c) c.getContext('2d').getImageData(0, 0, 1, 1); }
    const b = performance.now();
    if (W.on) { W.work.push(b - a); if (W.last) W.gaps.push(a - W.last); }
    W.last = a;
  });
})();`;

const pct = (a, p) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
const f1 = (v) => v.toFixed(2);

const UNCAP = !!arg('uncap', false);
const { cdp, base, close } = await harness({ gpu: !arg('swift', false), args: UNCAP ? ['--disable-frame-rate-limit'] : [] });
await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: INJECT });
const rows = [];
try {
  for (const s of SCEN) {
    if (ONLY && !(`${s.id}/${s.view}`).includes(ONLY)) continue;
    const [w, h, dpr] = VIEWS[s.view];
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    await cdp.viewport(w, h, dpr, s.view === 'phone');
    const q = `quality=${QUALITY}`;
    await cdp.goto(`${base}/index.html?autoplay=1&unlock=1&auto=1&${q}`);
    await cdp.waitFor(`window.__ragdojo && window.__state && window.__state.mode === 'hub'`, 20000);
    if (s.theme) await cdp.eval(`(() => { const R = window.__ragdojo; Object.assign(R.S, { everWon: true, completed: true, darkUnlocked: true, thugWon: true, simulantWon: true }); R.setTheme(${JSON.stringify(s.theme)}); })()`);
    if (s.setup) await cdp.eval(`(() => { const R = window.__ragdojo; ${s.setup}; })()`);
    await sleep(1500);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: THROTTLE });
    if (PROFILE) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 }); await cdp.send('Profiler.start'); }
    await cdp.eval(`(window.__probe.work = [], window.__probe.gaps = [], window.__probe.on = true, window.__ragdojo.perf && window.__ragdojo.perf.reset(), 1)`);
    await sleep(SECS * 1000);
    const r = await cdp.eval(`(() => { const W = window.__probe; W.on = false; const P = window.__ragdojo.perf; return { work: W.work, gaps: W.gaps, upd: P ? P.upd : [], rnd: P ? P.rnd : [], tier: P ? P.tier : '', st: window.__state, n: window.__ragdojo.match ? window.__ragdojo.match.all.length : 0 }; })()`);
    let prof = null;
    if (PROFILE) prof = (await cdp.send('Profiler.stop')).profile;
    const mean = (a) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
    const row = {
      scen: `${s.id}/${s.view}${s.view === 'phone' ? '@' + dpr : ''}`, frames: r.work.length,
      fps: f1(1000 / Math.max(1e-3, mean(r.gaps))), work: f1(mean(r.work)), p95: f1(pct(r.work, 0.95)),
      upd: f1(mean(r.upd)), rnd: f1(mean(r.rnd)), rndP95: f1(pct(r.rnd, 0.95)), fighters: r.n, tier: r.tier,
    };
    if (arg('bench', false)) {
      // Synchronous render batches with a readback at the end, so GPU raster is inside the number.
      const variant = async (prep) => {
        const out = [];
        for (let k = 0; k < 11; k++) {
          out.push(await cdp.eval(`(() => { const R = window.__ragdojo, m = R.match; if (!m) return 0; const keep = {fd: m.fx.draw, fl: m.flair.draw, fs: m.flair.drawScreen, mk: m.fx.marks};
            ${prep}; const v = R.bench(30); Object.assign(m.fx, {draw: keep.fd, marks: keep.mk}); m.flair.draw = keep.fl; m.flair.drawScreen = keep.fs; delete m.fx.draw; delete m.flair.draw; delete m.flair.drawScreen; return v; })()`));
          await sleep(120);
        }
        return out.sort((a, b) => a - b)[5];
      };
      row.bench = f1(await variant(''));
      row.noFx = f1(await variant('m.fx.draw = () => {}'));
      row.noFlair = f1(await variant('m.flair.draw = () => {}; m.flair.drawScreen = () => {}'));
      row.noMarks = f1(await variant('const c = document.createElement("canvas"); c.width = c.height = 1; m.fx.marks = c'));
      row.update = f1(await cdp.eval(`window.__ragdojo.benchUpdate(120)`));
    }
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    rows.push(row);
    console.log(JSON.stringify(row));
    if (prof) {
      const self = new Map();
      const byId = new Map(prof.nodes.map((n) => [n.id, n]));
      const dt = prof.timeDeltas; let total = 0;
      prof.samples.forEach((id, i) => {
        const n = byId.get(id); const cf = n.callFrame;
        const key = `${cf.functionName || '(anon)'} ${cf.url.split('/').pop().split('?')[0]}:${cf.lineNumber + 1}`;
        self.set(key, (self.get(key) || 0) + (dt[i] || 0)); total += dt[i] || 0;
      });
      const top = [...self.entries()].sort((a, b) => b[1] - a[1]).slice(0, 22);
      for (const [k, v] of top) console.log(`   ${(100 * v / total).toFixed(1).padStart(5)}%  ${k}`);
    }
  }
  if (cdp.errors.length) console.log('console errors:', cdp.errors.slice(0, 5));
} finally { close(); }
console.table(rows);

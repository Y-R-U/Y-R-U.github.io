// RELEASE-G1 phone perf: default quality (D6 auto governor), 390×844 DPR 3 Android touch, C-Tower 1 with its full AI
// traffic, CPU throttled 4× and 6× (CDP Emulation.setCPUThrottlingRate). Per throttle: take-off in chase and in cockpit
// (a fresh Free Flight each), then a busy circuit (downwind, 300 m, AI around) in chase and cockpit. Then the governor:
// 60 s at the throttle, 30 s back at 1×. rAF frame times are measured in the page.
//   ~/.claude/bin/cdp start --port 9721 --idle 7200 --max 21600 -- --use-angle=metal
//   node tools/phone-perf.mjs [--rates=4,6] [--secs=20] [--port=9721] [--tag=x]
// Output: docs/review/soak/phone-perf-<stamp>[-tag].json + a markdown table on stdout.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { connect, sleep } from './loop/driver.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, '..', 'docs', 'review', 'soak');
mkdirSync(OUT, { recursive: true });
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=')[1] ?? d;
const PORT = +arg('port', 9721), BASE = arg('url', 'http://127.0.0.1:8888/gms/3d/krayzee/');
const RATES = arg('rates', '4,6').split(',').map(Number), SECS = +arg('secs', 20), TAG = arg('tag', ''), EXTRA = arg('q', '');
const log = (...a) => console.log(...a);
const r1 = (v) => Math.round(v * 10) / 10;
const DOWNWIND = { x: -600, z: 600, alt: 300, heading: 20, speedKt: 95 };

const INIT = `(() => { const F = window.__pp = { dt: [], last: 0, cpu: [] }; const raf = requestAnimationFrame.bind(window);
  (function tick(t) { if (F.last) F.dt.push(t - F.last); F.last = t; raf(tick); })(0); })()`;
const STATE = `(() => { const g = __game, R = g.renderer.renderer; return { tier: g.quality.tier, auto: g.quality.auto, gfps: g.quality.fps, hist: g.quality.history.slice(),
  dpr: R.getPixelRatio(), calls: R.info.render.calls, ktris: Math.round(R.info.render.triangles / 1000), ai: g.traffic.list.filter((e) => !e.player).length,
  aiNear: g.S.player ? g.traffic.list.filter((e) => !e.player && Math.hypot(e.ac.pos?.x - g.S.player.ac.pos?.x, e.ac.pos?.z - g.S.player.ac.pos?.z) < 3000).length : null,
  cpuMs: +(g.S.cpuMs || 0).toFixed(2), view: g.S.view, agl: g.S.player ? Math.round(g.state().player.agl) : null, kt: g.S.player ? Math.round(g.state().player.speedKt) : null }; })()`;

let D;
async function measure(label, secs) {
  await D.ev('(window.__pp.dt = [], 1)');
  const a = await D.ev(STATE);
  const cpu = [];
  const t0 = Date.now();
  while (Date.now() - t0 < secs * 1000) { await sleep(1000); cpu.push((await D.evSafe(STATE))?.cpuMs ?? 0); }
  const dt = await D.ev('window.__pp.dt.splice(0)');
  const b = await D.ev(STATE);
  const s = [...dt].sort((x, y) => x - y), q = (p) => s[Math.min(s.length - 1, Math.floor(p * s.length))];
  const row = { label, frames: s.length, fpsMed: r1(1000 / q(0.5)), fpsP10: r1(1000 / q(0.9)), fpsP1: r1(1000 / q(0.99)), maxMs: Math.round(s.at(-1)),
    over50: s.filter((x) => x > 50).length, over100: s.filter((x) => x > 100).length, cpuMs: r1(cpu.sort((x, y) => x - y)[cpu.length >> 1] || 0),
    tier: a.tier === b.tier ? b.tier : `${a.tier}→${b.tier}`, dpr: b.dpr, calls: b.calls, ktris: b.ktris, ai: b.ai, aiNear: b.aiNear, view: b.view, agl: b.agl, kt: b.kt, hist: b.hist };
  log(`  ${label}: fps ${row.fpsMed} med / ${row.fpsP10} p10 / ${row.fpsP1} p1, max ${row.maxMs} ms, >50ms ${row.over50}, cpu ${row.cpuMs} ms, tier ${row.tier} dpr ${row.dpr}, calls ${row.calls}, ai ${row.ai} (${row.aiNear} near), agl ${row.agl}`);
  return row;
}
async function boot() {
  await D.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  await D.send('Page.navigate', { url: `${BASE}?noaccount=1&intro=0${EXTRA ? '&' + EXTRA : ''}` });
  for (let i = 0; i < 200 && !(await D.evSafe('!!window.__krayzeeReady')); i++) await sleep(300);
  await sleep(1500);
  await D.tapAt(195, 120);   // the first touch lets the AudioContext run, as a player's does
  await sleep(500);
}
async function play(view) {
  await D.ev(`(async () => { if (__game.S.player) __game.quit(); await __game.start('free'); __game.setView('${view}'); return 1; })()`);
  await sleep(300);
}

D = await connect(PORT);
await D.send('Page.addScriptToEvaluateOnNewDocument', { source: INIT });
await D.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 3, mobile: true, screenOrientation: { type: 'portraitPrimary', angle: 0 } });
await D.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
await D.send('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (Linux; Android 14; SM-S908B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Mobile Safari/537.36' });
await D.send('Page.navigate', { url: BASE + 'docs/' }); await sleep(300);
await D.ev(`(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('krayzee.')) localStorage.removeItem(k);
  localStorage.setItem('krayzee.profile', JSON.stringify({ name: 'Perf', gender: 'm', company: 'Perf Air', primary: '#b3122e', secondary: '#f4efe6', accent: '#d4a017', voice: 'toff', registration: 'K-PERF' }));
  localStorage.setItem('krayzee.coach', JSON.stringify({ goal: 1, stick: 1, release: 1, radio: 1, bank: 1 })); localStorage.setItem('krayzee.coachTakeoff', '1');
  localStorage.setItem('krayzee.hints', JSON.stringify({ ctx: 'seen', map: 'seen', auto: 'seen', mouse: 'seen' })); return 1; })()`);
const rows = [], gov = [];
for (const rate of RATES) {
  log(`\n== CPU ×${rate}`);
  await boot();
  await D.send('Emulation.setCPUThrottlingRate', { rate });
  await sleep(8000);   // the menu's attract traffic and the governor settle under the throttle
  for (const view of ['chase', 'cockpit']) {
    await play(view);
    rows.push({ rate, moment: 'takeoff', ...(await measure(`×${rate} takeoff ${view}`, SECS)) });
  }
  await D.ev(`(() => { __game.teleport(${JSON.stringify(DOWNWIND)}); return 1; })()`);
  await sleep(3000);
  for (const view of ['chase', 'cockpit']) {
    await D.ev(`(__game.setView('${view}'), 1)`); await sleep(1500);
    rows.push({ rate, moment: 'circuit', ...(await measure(`×${rate} circuit ${view}`, SECS)) });
  }
  // governor: a long stretch at the throttle, then 1×: did it step down, and does the frame rate come back?
  await D.ev(`(__game.setView('chase'), 1)`);
  const g1 = await measure(`×${rate} governor 60 s`, 60);
  await D.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  const g2 = await measure(`×${rate} → ×1 recovery 30 s`, 30);
  gov.push({ rate, during: g1, after: g2 });
}
await D.send('Emulation.setCPUThrottlingRate', { rate: 1 });
const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const file = join(OUT, `phone-perf-${stamp}${TAG ? '-' + TAG : ''}.json`);
writeFileSync(file, JSON.stringify({ rates: RATES, secs: SECS, extra: EXTRA || null, rows, gov, errors: D.errors.slice(0, 10) }, null, 1));
log('\n| CPU | moment | view | fps med | p10 | p1 | max ms | >50 ms | frame CPU ms | tier | DPR | calls | AI (near) |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const r of rows) log(`| ×${r.rate} | ${r.moment} | ${r.view} | ${r.fpsMed} | ${r.fpsP10} | ${r.fpsP1} | ${r.maxMs} | ${r.over50} | ${r.cpuMs} | ${r.tier} | ${r.dpr} | ${r.calls} | ${r.ai} (${r.aiNear}) |`);
for (const g of gov) log(`governor ×${g.rate}: during fps ${g.during.fpsMed}/${g.during.fpsP10} tier ${g.during.tier}; after ×1 fps ${g.after.fpsMed}/${g.after.fpsP10} tier ${g.after.tier}; history ${JSON.stringify(g.after.hist)}`);
log('errors:', D.errors.length ? D.errors.slice(0, 5) : 'none');
log('wrote', file);
D.close();

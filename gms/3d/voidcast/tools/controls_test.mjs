#!/usr/bin/env node
// Drives VOIDCAST in headless Chrome over raw CDP and checks that every input
// moves the hole the way the hand moves on screen.
//
//   ~/.claude/bin/cdp start --port 9286 -- --use-angle=metal
//   (cd ~/cc/yru/site && python3 -m http.server 8766 --bind 127.0.0.1)
//   node tools/controls_test.mjs [--port 9286] [--base http://127.0.0.1:8766]
//                                [--break] [--only keys,mouse,touch,wheel] [--shots DIR]
//
// Each case records the hole's world position before and after the input and
// projects both through the SAME camera, so camera follow lag cannot fake a
// direction. Pass = on-screen direction within TOL degrees of the intended one.
// --break flips the screen-x axis inside Controls.toWorld; the run must FAIL.

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const PORT = +opt('port', 9286);
const BASE = opt('base', 'http://127.0.0.1:8766');
const BREAK = args.includes('--break');
const ONLY = (opt('only', 'keys,mouse,wheel,touch')).split(',');
const SHOTS = opt('shots', '');
const TOL = 15;
const URL_ = `${BASE}/gms/3d/voidcast/?nosave&nocs&lite&mode=oneoff`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function openTab() {
  const r = await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' });
  const t = await r.json();
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0;
  const pending = new Map();
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id && pending.has(d.id)) {
      const { res, rej } = pending.get(d.id); pending.delete(d.id);
      d.error ? rej(new Error(JSON.stringify(d.error))) : res(d.result);
    }
  };
  const send = (method, params = {}) => new Promise((res, rej) => {
    const i = ++id; pending.set(i, { res, rej });
    ws.send(JSON.stringify({ id: i, method, params }));
  });
  const close = async () => {
    try { ws.close(); } catch (e) { /* gone */ }
    await fetch(`http://127.0.0.1:${PORT}/json/close/${t.id}`).catch(() => {});
  };
  return { send, close };
}

async function evaluate(cdp, expr) {
  const r = await cdp.send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.text + ' ' + (r.exceptionDetails.exception?.description || ''));
  return r.result.value;
}

// world (x,z) -> CSS px, through the camera as it is right now
const PROJECT = `(function(){
  const g = window.__game, run = g.run, cam = g.camera;
  window.__proj = (x, z) => {
    const v = cam.position.clone().set(x, run.player.group.position.y, z).project(cam);
    return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight];
  };
  window.__hole = () => ({ x: run.player.x, z: run.player.z });
  window.__home = () => { run.player.x = 0; run.player.z = 0; };
  return true;
})()`;

async function load(cdp, mobile) {
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  if (mobile) {
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  } else {
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: false });
  }
  await cdp.send('Page.navigate', { url: URL_ });
  for (let i = 0; i < 120; i++) {
    await sleep(250);
    const ok = await evaluate(cdp, `!!(window.__state && window.__state.run && window.__state.mode === 'play' && window.__game.run.player)`).catch(() => false);
    if (ok) break;
    if (i === 119) throw new Error('game never reached play mode');
  }
  await sleep(600);
  await evaluate(cdp, PROJECT);
  await evaluate(cdp, `__home()`);
  await sleep(1800);
  // keep the run quiet: no rival bites (they now knock you back), no stun, no boon drafts pausing it
  await evaluate(cdp, `(function(){ const r = __game.run; r.player.stun = 0; r.boonIndex = 1e9; r._checkBoon = () => {}; r.timeLimit = 1e6; r._rivalContact = () => {}; return 1; })()`);
  if (BREAK) {
    const ok = await evaluate(cdp, `(function(){ const c = __game.controls; if (!c || !c.toWorld) return false;
      const o = c.toWorld.bind(c); c.toWorld = (sx, sy) => o(-sx, sy); return true; })()`);
    if (!ok) throw new Error('--break: __game.controls.toWorld not found');
  }
  return { mobile };
}

function angleOf(dx, dy) { return Math.atan2(dy, dx) * 180 / Math.PI; }
function angDiff(a, b) { let d = a - b; while (d > 180) d -= 360; while (d < -180) d += 360; return Math.abs(d); }

async function measure(cdp, act) {
  await evaluate(cdp, `__home()`);
  await sleep(120);
  const p0 = await evaluate(cdp, `__hole()`);
  await act();
  const p1 = await evaluate(cdp, `__hole()`);
  const [a, b] = await evaluate(cdp, `[__proj(${p0.x}, ${p0.z}), __proj(${p1.x}, ${p1.z})]`);
  const dx = b[0] - a[0], dy = b[1] - a[1];
  return { dx, dy, len: Math.hypot(dx, dy) };
}

const results = [];
function record(name, want, m) {
  if (want === null) {
    const ok = m.len < 6;
    results.push({ name, ok, detail: `moved ${m.len.toFixed(1)}px (want ~0)` });
    return;
  }
  const got = angleOf(m.dx, m.dy);
  const err = angDiff(got, want);
  const ok = m.len > 8 && err <= TOL;
  results.push({ name, ok, detail: `want ${want.toFixed(0)}°, got ${m.len > 8 ? got.toFixed(1) + '°' : '(no move)'} err ${err.toFixed(1)}° len ${m.len.toFixed(0)}px` });
}

// screen angles: 0 = right, 90 = down, -90 = up, 180 = left
const DIRS = {
  right: 0, down: 90, left: 180, up: -90,
  'up+right': -45, 'down+right': 45, 'down+left': 135, 'up+left': -135,
};
const KEYS = {
  ArrowUp: [38, 'ArrowUp'], ArrowDown: [40, 'ArrowDown'], ArrowLeft: [37, 'ArrowLeft'], ArrowRight: [39, 'ArrowRight'],
  w: [87, 'KeyW'], a: [65, 'KeyA'], s: [83, 'KeyS'], d: [68, 'KeyD'],
};
const key = (cdp, type, k) => cdp.send('Input.dispatchKeyEvent', { type, key: k, code: KEYS[k][1], windowsVirtualKeyCode: KEYS[k][0], nativeVirtualKeyCode: KEYS[k][0] });

async function keyCase(cdp, name, keys, want) {
  const m = await measure(cdp, async () => {
    for (const k of keys) await key(cdp, 'keyDown', k);
    await sleep(500);
    for (const k of keys) await key(cdp, 'keyUp', k);
  });
  record(`key ${keys.join('+')} → ${name}`, want, m);
}

async function testKeys(cdp) {
  const arrows = { up: ['ArrowUp'], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'],
    'up+right': ['ArrowUp', 'ArrowRight'], 'down+right': ['ArrowDown', 'ArrowRight'],
    'down+left': ['ArrowDown', 'ArrowLeft'], 'up+left': ['ArrowUp', 'ArrowLeft'] };
  for (const [n, ks] of Object.entries(arrows)) await keyCase(cdp, n, ks, DIRS[n]);
  const wasd = { up: ['w'], down: ['s'], left: ['a'], right: ['d'], 'up+right': ['w', 'd'], 'down+left': ['s', 'a'] };
  for (const [n, ks] of Object.entries(wasd)) await keyCase(cdp, n, ks, DIRS[n]);
  // diagonal speed must be normalised: compare one-key vs two-key distance
  const one = await measure(cdp, async () => { await key(cdp, 'keyDown', 'ArrowRight'); await sleep(500); await key(cdp, 'keyUp', 'ArrowRight'); });
  const two = await measure(cdp, async () => { await key(cdp, 'keyDown', 'ArrowRight'); await key(cdp, 'keyDown', 'ArrowUp'); await sleep(500); await key(cdp, 'keyUp', 'ArrowRight'); await key(cdp, 'keyUp', 'ArrowUp'); });
  const w1 = await evaluate(cdp, `__game.run.player.speed`);
  const ratio = two.len / (one.len || 1);
  results.push({ name: 'key diagonal speed normalised', ok: ratio > 0.8 && ratio < 1.15, detail: `2-key/1-key screen distance ${ratio.toFixed(2)} (unnormalised ≈ 1.4; speed ${w1.toFixed(1)})` });
}

const mouse = (cdp, type, x, y, extra = {}) => cdp.send('Input.dispatchMouseEvent', Object.assign({ type, x, y, button: 'none', buttons: 0, pointerType: 'mouse' }, extra));

async function holeScreen(cdp) {
  return evaluate(cdp, `(function(){ const h = __hole(); return __proj(h.x, h.z); })()`);
}

async function testMouse(cdp) {
  const OFF = 220;
  for (const [n, a] of Object.entries(DIRS)) {
    const m = await measure(cdp, async () => {
      const [hx, hy] = await holeScreen(cdp);
      const r = a * Math.PI / 180;
      await mouse(cdp, 'mouseMoved', hx + Math.cos(r) * OFF, hy + Math.sin(r) * OFF);
      await sleep(450);
      const [cx, cy] = await holeScreen(cdp);
      await mouse(cdp, 'mouseMoved', cx, cy);
      await sleep(60);
    });
    record(`mouse hover → ${n}`, a, m);
  }
  // pointer parked on the hole: it must settle, not orbit
  {
    const [hx, hy] = await holeScreen(cdp);
    await mouse(cdp, 'mouseMoved', hx, hy);
    await sleep(200);
    const m = await measure(cdp, async () => {
      const [cx, cy] = await holeScreen(cdp);
      await mouse(cdp, 'mouseMoved', cx, cy);
      await sleep(400);
    });
    record('mouse resting on hole → stays', null, m);
  }
  for (const n of ['right', 'down', 'left', 'up']) {
    const a = DIRS[n];
    const m = await measure(cdp, async () => {
      const [hx, hy] = await holeScreen(cdp);
      await mouse(cdp, 'mouseMoved', hx, hy);
      await mouse(cdp, 'mousePressed', hx, hy, { button: 'left', buttons: 1, clickCount: 1 });
      const r = a * Math.PI / 180;
      for (let i = 1; i <= 6; i++) { await mouse(cdp, 'mouseMoved', hx + Math.cos(r) * 30 * i, hy + Math.sin(r) * 30 * i, { button: 'left', buttons: 1 }); await sleep(16); }
      await sleep(400);
      const [cx, cy] = await holeScreen(cdp);
      await mouse(cdp, 'mouseReleased', hx + Math.cos(r) * 180, hy + Math.sin(r) * 180, { button: 'left', buttons: 0, clickCount: 1 });
      await mouse(cdp, 'mouseMoved', cx, cy);
      await sleep(60);
    });
    record(`mouse drag → ${n}`, a, m);
  }
  // keys win over a parked pointer
  {
    const [hx, hy] = await holeScreen(cdp);
    await mouse(cdp, 'mouseMoved', hx - 250, hy);
    await sleep(60);
    await keyCase(cdp, 'up (pointer parked left)', ['ArrowUp'], DIRS.up);
  }
}

async function testWheel(cdp) {
  const [hx, hy] = await holeScreen(cdp);
  await mouse(cdp, 'mouseMoved', hx, hy);
  await sleep(150);
  const before = await evaluate(cdp, `({ sy: scrollY, sx: scrollX, d: __game.run._camDist })`);
  const m = await measure(cdp, async () => {
    const [cx, cy] = await holeScreen(cdp);
    await mouse(cdp, 'mouseMoved', cx, cy);
    for (let i = 0; i < 8; i++) { await cdp.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: cx, y: cy, deltaX: 0, deltaY: 120 }); await sleep(30); }
    await sleep(300);
  });
  const after = await evaluate(cdp, `({ sy: scrollY, sx: scrollX, sc: document.scrollingElement.scrollTop })`);
  record('wheel → hole does not move', null, m);
  results.push({ name: 'wheel → page does not scroll', ok: after.sy === 0 && after.sx === 0 && after.sc === 0, detail: `scrollY ${after.sy}` });
}

async function testTouch(cdp) {
  const tp = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
  for (const [n, a] of Object.entries(DIRS)) {
    const m = await measure(cdp, async () => {
      const x0 = 195, y0 = 600;
      const r = a * Math.PI / 180;
      await tp('touchStart', [{ x: x0, y: y0, id: 1 }]);
      for (let i = 1; i <= 6; i++) { await tp('touchMove', [{ x: x0 + Math.cos(r) * 12 * i, y: y0 + Math.sin(r) * 12 * i, id: 1 }]); await sleep(16); }
      await sleep(450);
      await tp('touchEnd', []);
      await sleep(40);
    });
    record(`touch drag → ${n}`, a, m);
  }
}

async function shot(cdp, name) {
  if (!SHOTS) return;
  const fs = await import('node:fs');
  fs.mkdirSync(SHOTS, { recursive: true });
  const r = await cdp.send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${SHOTS}/${name}.png`, Buffer.from(r.data, 'base64'));
}

(async () => {
  console.log(`VOIDCAST controls test${BREAK ? '  [--break: screen-x inverted]' : ''}`);
  if (ONLY.some((o) => o !== 'touch')) {
    const cdp = await openTab();
    try {
      await load(cdp, false);
      const hint = await evaluate(cdp, `document.documentElement.dataset.input || ''`);
      results.push({ name: 'desktop hint mode', ok: hint === 'desktop', detail: `html[data-input]=${hint}` });
      if (ONLY.includes('keys')) await testKeys(cdp);
      if (ONLY.includes('mouse')) await testMouse(cdp);
      if (ONLY.includes('wheel')) await testWheel(cdp);
      await shot(cdp, 'desktop_1440x900');
    } finally { await cdp.close(); }
  }
  if (ONLY.includes('touch')) {
    const cdp = await openTab();
    try {
      await load(cdp, true);
      const hint = await evaluate(cdp, `document.documentElement.dataset.input || ''`);
      results.push({ name: 'phone hint mode', ok: hint === 'touch', detail: `html[data-input]=${hint}` });
      await testTouch(cdp);
      await shot(cdp, 'phone_390x844');
    } finally { await cdp.close(); }
  }
  let fail = 0;
  for (const r of results) { if (!r.ok) fail++; console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name.padEnd(40)} ${r.detail}`); }
  console.log(`\n${results.length - fail}/${results.length} passed${fail ? `, ${fail} FAILED` : ''}`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });

// node tools/audio_cdp.mjs levels|game   (http 8826, Chrome on cdp 9326)
//   levels: tools/audio.html?levels — offline renders of every sound and palette; fails on clipping, silence or NaN.
//   game:   index.html?play=1 — boots, presses a key (the unlock path), checks the context runs, the analyser hears sound,
//           and there are no console errors.
const HTTP = 'http://127.0.0.1:8826/gms/3d/spiritdomain/', CDP = 'http://127.0.0.1:9326';
const mode = process.argv[2] || 'game';
const tab = await (await fetch(`${CDP}/json/new?about:blank`, { method: 'PUT' })).json();
const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const wait = new Map(), errors = [];
ws.onmessage = (m) => {
  const d = JSON.parse(m.data);
  if (d.id && wait.has(d.id)) { wait.get(d.id)(d); wait.delete(d.id); }
  if (d.method === 'Runtime.exceptionThrown') errors.push('exception: ' + (d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text));
  if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errors.push('console.error: ' + d.params.args.map((a) => a.value ?? a.description).join(' '));
  if (d.method === 'Log.entryAdded' && d.params.entry.level === 'error') errors.push('log: ' + d.params.entry.text + ' ' + (d.params.entry.url || ''));
};
const send = (method, params = {}) => new Promise((r) => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); return r.result?.result?.value; };
const until = async (expr, ms) => { const t = Date.now() + ms; while (Date.now() < t) { if (await ev(expr)) return true; await new Promise((r) => setTimeout(r, 250)); } return false; };
await send('Network.enable'); await send('Network.setCacheDisabled', { cacheDisabled: true }); await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
let fail = 0;
const done = async () => { await fetch(`${CDP}/json/close/${tab.id}`).catch(() => {}); ws.close(); process.exit(fail ? 1 : 0); };

if (mode === 'levels') {
  await send('Page.navigate', { url: HTTP + 'tools/audio.html?levels=1' });
  const ok = await until('!!window.__levels', 120000), L = ok ? await ev('window.__levels') : { rows: [], clipping: ['never finished'], silent: [] };
  for (const r of L.rows) console.log(`${r.what.padEnd(30)} peak ${(r.peak ?? NaN).toFixed(1).padStart(6)}  rms ${(r.rms ?? NaN).toFixed(1).padStart(6)}`);
  console.log('clipping:', L.clipping.join(', ') || 'none'); console.log('silent:', L.silent.join(', ') || 'none'); console.log('max peak dBFS', L.maxPeak);
  if (L.clipping.length || L.silent.length) fail = 1;
} else if (mode === 'touch') {
  // Phone path: a touch (touchend) unlocks; the settings Mute toggle silences the master; screenshot of the panel at 844x390.
  await send('Emulation.setDeviceMetricsOverride', { width: 844, height: 390, deviceScaleFactor: 2, mobile: true }); await send('Emulation.setTouchEmulationEnabled', { enabled: true });
  await send('Page.navigate', { url: HTTP + 'index.html?test=1' });
  if (!(await until('window.__game && window.__game.ready', 30000))) { console.log('game never booted'); fail = 1; }
  for (const type of ['touchStart', 'touchEnd']) await send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: 420, y: 300 }] });
  await until('window.__game.audio.ctx && window.__game.audio.ctx.state === "running"', 5000);
  console.log('after touch: ctx', await ev('String(__game.audio.ctx?.state)'), 'music', await ev('String(__game.audio.music?.key)'), 'mode', await ev('__game.mode'));
  await ev('__game.api.set("mute", false); __game.screens.settings(() => __game.screens.close()); true'); await new Promise((r) => setTimeout(r, 400));
  await ev('document.querySelector(\'[data-k="mute"]\').click(); true'); await new Promise((r) => setTimeout(r, 800));
  const g = await ev('__game.audio.engine.master.gain.value'); console.log('mute on -> master gain', g, 'settings.mute', await ev('__game.settings.mute'));
  if (!(g < 0.01)) fail = 1;
  const shot = await send('Page.captureScreenshot', { format: 'png' }); (await import('node:fs')).writeFileSync(new URL('../docs/notes/shots/audio_settings_844x390.png', import.meta.url), Buffer.from(shot.result.data, 'base64'));
  await new Promise((r) => setTimeout(r, 400)); await ev('document.querySelector(\'[data-k="mute"]\').click(); true');
  await ev('__game.toSanctum(); true'); await new Promise((r) => setTimeout(r, 600)); console.log('sanctum music', await ev('String(__game.audio.music?.key)'));
} else {
  await send('Page.navigate', { url: HTTP + (process.argv[3] || 'index.html?play=1&test=1') });
  if (!(await until('window.__game && window.__game.ready', 30000))) { console.log('game never booted'); fail = 1; }
  console.log('before unlock: ctx', await ev('String(window.__game?.audio?.ctx?.state)'));
  for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key: 'w', code: 'KeyW', windowsVirtualKeyCode: 87 });
  await until('window.__game.audio.ctx && window.__game.audio.ctx.state === "running"', 5000);
  console.log('after keydown: unlocks', await ev('__game.audio.unlocks'), 'ctx', await ev('String(__game.audio.ctx?.state)'), 'music key', await ev('String(__game.audio.music?.key)'));
  // Tap an analyser onto the master and listen for a few seconds of real play (bot drives).
  await ev(`(() => { const A = __game.audio, c = A.ctx; const an = c.createAnalyser(); an.fftSize = 2048; A.engine.master.connect(an); const b = new Float32Array(2048); window.__pk = { peak: 0, frames: 0, loud: 0 }; window.__pkI = setInterval(() => { an.getFloatTimeDomainData(b); let p = 0; for (const v of b) p = Math.max(p, Math.abs(v)); __pk.peak = Math.max(__pk.peak, p); __pk.frames++; if (p > 0.003) __pk.loud++; }, 50); })()`);
  for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key: ' ', code: 'Space', windowsVirtualKeyCode: 32 });
  await ev('__game.audio.play("domainWave"); __game.audio.play("hit", {}); true');
  await new Promise((r) => setTimeout(r, +(process.env.LISTEN || 6000)));
  const pk = await ev('window.__pk');
  console.log('master tap (pre-limiter) peak', pk.peak.toFixed(3), `(${(20 * Math.log10(pk.peak || 1e-9)).toFixed(1)} dB), audible frames ${pk.loud}/${pk.frames}`);
  console.log('voices now', await ev('__game.audio.engine.voices.length'), 'fire weight', await ev('__game.audio.fireW.toFixed(2)'), 'foes', await ev('__game.sim.state.foes.length'), 'stage', await ev('__game.sim.state.domain.stage'));
  if (!(pk.loud > 0)) fail = 1;
  if ((await ev('String(__game.audio.ctx?.state)')) !== 'running') fail = 1;
}
console.log('errors:', errors.length ? '\n  ' + errors.join('\n  ') : 'none'); if (errors.length) fail = 1;
console.log(fail ? 'FAIL' : 'PASS');
await done();

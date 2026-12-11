// Contact sheet of the hero's poses: node tools/anim.mjs OUT.png  (needs the server and cdp from shot.mjs; uses ffmpeg)
import fs from 'node:fs'; import { execSync } from 'node:child_process'; import os from 'node:os'; import path from 'node:path';
const out = process.argv[2] || 'anim.png', dir = fs.mkdtempSync(path.join(os.tmpdir(), 'anim-'));
const list = await (await fetch('http://127.0.0.1:9320/json/list')).json(), ws = new WebSocket(list.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r, { once: true })); let id = 0; const pend = new Map();
ws.addEventListener('message', (m) => { const d = JSON.parse(m.data); if (d.id) { pend.get(d.id)?.(d); pend.delete(d.id); } });
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (e) => (await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true })).result?.result?.value, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await send('Network.enable'); await send('Network.setCacheDisabled', { cacheDisabled: true });
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: 'http://127.0.0.1:8820/gms/3d/spiritdomain/?shot=anchor' });
for (let i = 0; i < 60; i++) { await sleep(250); if (await ev('!!window.__game?.ready')) break; }
await ev('__game.paused=true');
const F = []; for (let k = 0; k < 8; k++) F.push({ yaw: k * Math.PI / 4, speed: 0, phase: 0, action: 'idle', t: 0, dur: 0 });
for (const yaw of [0, Math.PI / 2, Math.PI]) for (let k = 0; k < 4; k++) F.push({ yaw, speed: 6, phase: k * Math.PI / 2 + 0.4, action: 'idle', t: 0, dur: 0 });
for (const combo of [0, 1]) for (const t of [0.04, 0.1, 0.16, 0.22, 0.3]) F.push({ yaw: 0.6, speed: 0, phase: 0, action: 'slash', t, dur: 0.34, combo, arc: 1 });
for (const s of [['dash', 0.1, 0.2], ['hurt', 0.05, 0.3], ['cast', 0.4, 0.6], ['dead', 0.2, 1], ['dead', 0.8, 1]]) F.push({ yaw: 0.5, speed: 0, phase: 0, action: s[0], t: s[1], dur: s[2] });
let n = 0;
for (const f of F) {
  await ev(`(()=>{const f=${JSON.stringify(f)},p=__game.sim.state.player;Object.assign(p,f);const a=__game.renderer;if(f.arc){a.fx.slash(p.x,p.z,f.yaw,f.combo);a.fx.update(f.t*0.8,p.x,p.z,__game.sim.state.domain);const u=a.fx;}return 1})()`);
  await sleep(f.arc ? 30 : 90); const s = await send('Page.captureScreenshot', { format: 'png', clip: { x: 570, y: 270, width: 150, height: 140, scale: 1 } }); fs.writeFileSync(`${dir}/f${String(n++).padStart(2, '0')}.png`, Buffer.from(s.result.data, 'base64'));
}
execSync(`ffmpeg -y -loglevel error -framerate 1 -i ${dir}/f%02d.png -vf "scale=iw*1.4:ih*1.4:flags=neighbor,tile=8x5" -frames:v 1 ${out}`); fs.rmSync(dir, { recursive: true }); ws.close(); process.exit(0);

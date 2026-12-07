// node tools/humans/shot.mjs <outdir> [port]   (needs `cdp start --port 9377 -- --use-angle=metal` and :8841 server)
const out = process.argv[2] || '.', port = process.argv[3] || 9377;
const URL0 = 'http://localhost:8841/gms/3d/heirframe/tools/character_creator.html';
import fs from 'fs';
const tabs = await (await fetch(`http://localhost:${port}/json/list`)).json();
const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl);
let id = 0; const pend = new Map(); const logs = [];
ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } if (d.method === 'Runtime.consoleAPICalled' || d.method === 'Runtime.exceptionThrown') logs.push(JSON.stringify(d.params).slice(0, 400)); };
await new Promise(r => ws.onopen = r);
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ev = async e => (await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true })).result?.result?.value;
await send('Network.enable'); await send('Network.setCacheDisabled', { cacheDisabled: true }); await send('Page.enable'); await send('Runtime.enable');
async function shot(name, w, h, q = '', prep = '') {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: true });
  await send('Page.navigate', { url: URL0 + '?shot' + q });
  for (let i = 0; i < 120 && !(await ev('!!window.__ready')); i++) await sleep(250);
  if (prep) await ev(prep);
  await sleep(1500);
  const r = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`${out}/${name}.png`, Buffer.from(r.result.data, 'base64'));
  console.log(name, 'ready=', await ev('!!window.__ready'));
}
const mode = process.argv[4] || 'basic';
if (mode === 'basic') {
  await shot('portrait', 412, 915);
  await shot('landscape', 915, 412);
} else if (mode === 'face') {
  await shot('face', 412, 915, '&seed=3', "document.querySelector('[data-v=face]').click()");
} else if (mode === 'sheet') {
  const ty = process.argv[5] || 'any', n0 = +(process.argv[6] || 1);
  for (let s = n0; s < n0 + 6; s++) await shot(ty + s, 412, 915, '&seed=' + s + '&type=' + ty);
} else if (mode === 'prep') {
  await shot(process.argv[5], +process.argv[6] || 412, +process.argv[7] || 915, '', process.argv[8]);
} else {
  await shot(mode, 412, 915, '&' + mode);
}
console.log(logs.join('\n'));
ws.close();

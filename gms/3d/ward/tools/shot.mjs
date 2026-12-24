// node tools/shot.mjs <page-with-query> <out.png> [WxH] [cdpPort] ["js expression"]
// Waits for window.__ready === true, runs the expression (awaited, result printed), screenshots, prints console errors.
// Start Chrome first: ~/.claude/bin/cdp start --port 9240 -- --use-angle=metal
import fs from 'node:fs';
const [page, out, size = '844x390', port = '9240', expr] = process.argv.slice(2);
const [w, h] = size.split('x').map(Number);
const url = page.startsWith('http') ? page : `http://127.0.0.1:${process.env.PORT || 8815}/gms/3d/ward/${page}`;
const t = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const wait = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data);
  if (m.id) { wait.get(m.id)?.(m); wait.delete(m.id); }
  else if (m.method === 'Runtime.exceptionThrown') console.log('EXCEPTION', m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
  else if (m.method === 'Runtime.consoleAPICalled' && ['error','warning'].includes(m.params.type)) console.log(m.params.type, ...m.params.args.map(a => a.value ?? a.description));
  else if (m.method === 'Network.loadingFailed') console.log('LOAD FAILED', m.params.errorText); };
const send = (method, params = {}) => new Promise(r => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const ev = async e => { const r = (await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true })).result; return r.exceptionDetails ? 'ERR ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text) : r.result.value; };
await send('Runtime.enable'); await send('Network.enable'); await send('Page.enable'); await send('Network.setCacheDisabled', { cacheDisabled: true });
await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: true });
await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
await send('Page.navigate', { url });
const t0 = Date.now(); let ready = false;
while (Date.now() - t0 < 45000 && !(ready = await ev('window.__ready===true'))) await new Promise(r => setTimeout(r, 250));
if (!ready) console.log('NOT READY after 45 s');
if (expr) console.log('=>', JSON.stringify(await ev(expr)));
await new Promise(r => setTimeout(r, 700));
const s = await send('Page.captureScreenshot', { format: 'png' });
fs.writeFileSync(out, Buffer.from(s.result.data, 'base64')); console.log('wrote', out);
await fetch(`http://127.0.0.1:${port}/json/close/${t.id}`); process.exit(ready ? 0 : 1);

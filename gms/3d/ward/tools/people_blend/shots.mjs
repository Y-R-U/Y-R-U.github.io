// node tools/people_blend/shots.mjs <outDir> <cdpPort> name="query" ...   (no names = the eight contest pictures) — 384x692 at 2x
import fs from 'node:fs';
const [dir, port, ...list] = process.argv.slice(2);
export const SET = {
  face: 'height=1.60&dist=0.70&fov=40&yaw=14&look=1', threequarter: 'yaw=32&height=0.90&dist=3.6', back: 'yaw=205&height=0.90&dist=3.6', 'mid-walk': 'pose=walk&yaw=90&height=0.90&dist=3.6&px=-0.4&pz=-0.62&t=2.02',
  sit: 'pose=sit&yaw=38&height=0.72&dist=3.0', lie: 'pose=lie&yaw=-62&pitch=26&height=0.72&dist=3.4&along=-0.25', topdown: 'view=third&dist=7&yaw=45&px=0.3&pz=-0.6&t=1.4', lineup: 'lineup=1&height=0.88&dist=4.6&fov=51&pitch=7&px=0&pz=-0.9' };
const jobs = list.length ? list.map(a => { const i = a.indexOf('='); return i < 0 ? [a, SET[a]] : [a.slice(0, i), SET[a.slice(i + 1)] ?? a.slice(i + 1)]; }) : Object.entries(SET);
const t = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json(), ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0, bad = false; const wait = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { wait.get(m.id)?.(m); wait.delete(m.id); } else if (m.method === 'Runtime.exceptionThrown') { bad = true; console.log('EXCEPTION', m.params.exceptionDetails.exception?.description?.slice(0, 600)); } else if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) console.log(m.params.type, ...m.params.args.map(a => String(a.value ?? a.description).slice(0, 700))); };
const send = (method, params = {}) => new Promise(r => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); }), ev = async x => { const r = (await send('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true })).result; return r.exceptionDetails ? 'ERR ' + r.exceptionDetails.exception?.description : r.result.value; };
for (const m of ['Runtime', 'Page', 'Network']) await send(m + '.enable'); await send('Network.setCacheDisabled', { cacheDisabled: true }); await send('Emulation.setDeviceMetricsOverride', { width: 384, height: 692, deviceScaleFactor: 2, mobile: true });
for (const [name, q] of jobs) {
  bad = false; await send('Page.navigate', { url: `http://127.0.0.1:${process.env.PORT || 8815}/gms/3d/ward/dev_people_blend.html?${/(^|&)t=/.test(q) ? '' : 't=2&'}${q}` }); await new Promise(r => setTimeout(r, 150));
  const t0 = Date.now(); while (!bad && Date.now() - t0 < 40000 && await ev('window.__ready===true') !== true) await new Promise(r => setTimeout(r, 120));
  if (process.env.EXPR) console.log(name, JSON.stringify(await ev(process.env.EXPR)));
  const s = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(`${dir}/${name}.png`, Buffer.from(s.result.data, 'base64')); console.log(name, Date.now() - t0, 'ms');
}
await fetch(`http://127.0.0.1:${port}/json/close/${t.id}`); process.exit(0);

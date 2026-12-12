// Screenshots of tools/kitview.html through CDP (http 8828, cdp 9328 by default).
//   node tools/kitshot.mjs --kit drowned [--set domain,wide,broken] [--q "stage=2&x=1&z=6" --name x] [--size 1920x1080x1] [--wait 1.2]
// Sets: domain (stage 2 at the anchor), wide (stage 6, zoomed out), broken (stage 4, fronts smashed), street (stage 3 on the high street).
import fs from 'node:fs';
const A = {}; for (let i = 2; i < process.argv.length; i += 2) A[process.argv[i].slice(2)] = process.argv[i + 1];
const port = A.port || 9328, base = A.base || 'http://127.0.0.1:8828/gms/3d/spiritdomain/tools/kitview.html', out = A.out || new URL('../docs/notes/shots/', import.meta.url).pathname;
const kit = A.kit || 'drowned', size = (A.size || '1920x1080x1').split('x').map(Number);
const SETS = {
  domain: 'stage=2&x=1.8&z=6.2', wide: 'stage=6&cx=0&cz=1&zoom=1.75', broken: 'stage=4&x=18&z=7&wreck=1&wr=6', street: 'stage=3&x=-20&z=8',
  north: 'stage=5&x=-10&z=-22', south: 'stage=5&x=0&z=26', east: 'stage=5&x=44&z=7', west: 'stage=5&x=-46&z=7', murk: 'stage=0&x=-21&z=12.8',
};
const jobs = A.q !== undefined ? [[A.name || 'x', A.q]] : (A.set || 'domain,wide,broken').split(',').map((k) => [`${A.prefix || 'kitsA'}_${kit}_${k}`, SETS[k]]);
const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const ws = new WebSocket(list.find((t) => t.type === 'page').webSocketDebuggerUrl); await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let id = 0; const pend = new Map(), logs = [];
ws.addEventListener('message', (m) => { const d = JSON.parse(m.data); if (d.id) { pend.get(d.id)?.(d); pend.delete(d.id); } else if (d.method === 'Runtime.consoleAPICalled' && /error|warn/.test(d.params.type)) logs.push(d.params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 600)); else if (d.method === 'Runtime.exceptionThrown') logs.push('EXC ' + (d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text).slice(0, 900) + ' @' + (d.params.exceptionDetails.url || '') + ':' + d.params.exceptionDetails.lineNumber); });
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (e) => (await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true })).result?.result?.value;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (const m of ['Network', 'Runtime', 'Page']) await send(m + '.enable');
await send('Network.setCacheDisabled', { cacheDisabled: true });
await send('Emulation.setDeviceMetricsOverride', { width: size[0], height: size[1], deviceScaleFactor: size[2], mobile: false });
for (const [name, qs] of jobs) {
  logs.length = 0;
  await send('Page.navigate', { url: `${base}?kit=${kit}&info=0&${qs}` });
  let ok = false; for (let i = 0; i < 80 && !ok; i++) { await sleep(250); ok = await ev('!!(window.__kv&&window.__kv.ready)'); }
  await sleep(+(A.wait || 1.2) * 1000);
  const st = await ev('window.__kv?JSON.stringify(window.__kv.stats()):"no kv"');
  console.log(name, ok ? 'ok' : 'FAILED', st, logs.length ? '\n  ' + [...new Set(logs)].slice(0, 6).join('\n  ') : '');
  const s = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(`${out}/${name}.png`, Buffer.from(s.result.data, 'base64'));
}
await send('Page.navigate', { url: 'about:blank' }); ws.close(); process.exit(0);

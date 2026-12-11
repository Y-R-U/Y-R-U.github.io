// Screenshots through CDP. One page per call, all pictures from it.
//   python3 -m http.server 8820 -d <site root>      ~/.claude/bin/cdp start --port 9320 -- --use-angle=metal
//   node tools/shot.mjs --out DIR [--only a,b] [--q "shot=anchor" --name x] [--size 1920x1080x1] [--wait 1.5] [--eval js]
//   node tools/shot.mjs --perf 1     fps / draw calls / triangles with ?auto=1
import fs from 'node:fs';
const A = {}; for (let i = 2; i < process.argv.length; i += 2) A[process.argv[i].slice(2)] = process.argv[i + 1];
const port = A.port || 9320, base = A.base || 'http://127.0.0.1:8820/gms/3d/spiritdomain/', out = A.out || new URL('../docs/notes/shots/', import.meta.url).pathname;
const D = [1920, 1080, 1], PL = [844, 390, 3], PP = [390, 844, 3];
const SET = [
  ['anchor', 'shot=anchor', D], ['expand', 'shot=expand&at=1.35', D], ['street', 'shot=street', D], ['border', 'shot=border', D], ['murk', 'shot=murk', D],
  ['phone_portrait', 'shot=anchor', PP], ['phone_landscape', 'shot=street', PL], ['super', 'shot=super', D], ['flats', 'shot=flats', D], ['lane', 'shot=lane', D], ['west', 'shot=west', D], ['garden', 'shot=garden', D], ['edge', 'shot=edge', D], ['all', 'shot=all', D], ['murk2', 'shot=murk2', D],
];
let jobs = A.q !== undefined ? [[A.name || 'x', A.q, A.size ? A.size.split('x').map(Number) : D]] : SET.filter((s) => !A.only || A.only.split(',').includes(s[0]));
if (A.perf) jobs = [['perf_desktop', 'auto=1&q=high&stage=3', D], ['perf_full', 'auto=1&q=high&stage=6', D], ['perf_phone', 'auto=1&q=med&stage=3', PP]];
const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const ws = new WebSocket(list.find((t) => t.type === 'page').webSocketDebuggerUrl); await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let id = 0; const pend = new Map(), logs = [];
ws.addEventListener('message', (m) => { const d = JSON.parse(m.data); if (d.id) { pend.get(d.id)?.(d); pend.delete(d.id); } else if (d.method === 'Runtime.consoleAPICalled' && /error|warn/.test(d.params.type)) logs.push(d.params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 1500)); else if (d.method === 'Runtime.exceptionThrown') logs.push('EXC ' + (d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text)); });
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (e) => (await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true })).result?.result?.value;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (const m of ['Network', 'Runtime', 'Page']) await send(m + '.enable');
await send('Network.setCacheDisabled', { cacheDisabled: true });
fs.mkdirSync(out, { recursive: true });
for (const [name, qs, [w, h, dsf]] of jobs) {
  logs.length = 0;
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dsf, mobile: dsf > 1 }); await send('Emulation.setTouchEmulationEnabled', { enabled: dsf > 1 });
  await send('Page.navigate', { url: base + '?' + qs });
  let ok = false; for (let i = 0; i < 80 && !ok; i++) { await sleep(250); ok = await ev('!!(window.__game&&window.__game.ready)'); }
  if (A.eval) await ev(A.eval);
  await sleep((A.perf ? 6 : +(A.wait || 1.2)) * 1000);
  const st = await ev('window.__game?JSON.stringify({...window.__game.stats(),fps:+window.__game.fps.toFixed(1),cpu:+window.__game.cpu.toFixed(2)}):(window.__bootErrors||[]).join("|")');
  console.log(name, ok ? 'ok' : 'FAILED', st, logs.length ? '\n  ' + [...new Set(logs)].slice(0, 4).join('\n  ') : '');
  if (A.eval2) console.log("eval:", await ev(A.eval2));
  const s = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(`${out}/${name}.png`, Buffer.from(s.result.data, 'base64'));
}
await send('Page.navigate', { url: 'about:blank' }); ws.close(); process.exit(0);

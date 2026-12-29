// A page in the test Chrome, driven over its debugging port. const p = await openPage(9244); await p.go('index.html?fresh=1'); await p.ev('1 + 1')
import fs from 'node:fs';
const BASE = `http://127.0.0.1:${process.env.PORT || 8815}/gms/3d/${process.env.DIR || 'ward'}/`, sleep = ms => new Promise(r => setTimeout(r, ms));
export { sleep, BASE };
export async function openPage(port, { w = 384, h = 692, dpr = 2, context = false } = {}) {
  const B = `http://127.0.0.1:${port}`, wait = new Map(), log = [], net = [], url = {}, on = {}; let id = 0;
  const t = await (await fetch(B + '/json/new?about:blank', { method: 'PUT' })).json(), ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => { ws.onopen = r; });
  ws.onclose = () => { if (wait.size) { console.log('FAIL the browser went away'); process.exit(1); } };
  ws.onmessage = e => { const m = JSON.parse(e.data), q = m.params; if (m.id) { wait.get(m.id)?.(m.result ?? { error: m.error }); wait.delete(m.id); return; } on[m.method]?.(q);
    if (m.method === 'Runtime.exceptionThrown') log.push('EXCEPTION ' + (q.exceptionDetails.exception?.description || q.exceptionDetails.text)); else if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(q.type)) log.push(q.type + ' ' + q.args.map(a => a.value ?? a.description).join(' '));
    else if (m.method === 'Network.requestWillBeSent') { url[q.requestId] = { url: q.request.url.replace(/^.*\/gms\//, '').replace(/^3d\/ward\//, ''), t: q.timestamp, bytes: 0 }; net.push(url[q.requestId]); } else if (m.method === 'Network.loadingFinished' && url[q.requestId]) url[q.requestId].bytes = q.encodedDataLength; };
  const send = (method, params = {}) => new Promise(r => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  for (const d of ['Runtime', 'Network', 'Page']) await send(d + '.enable');
  const page = {
    send, log, net, on, sleep,
    size: (w, h, dpr = 2) => send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dpr, mobile: true }), slow: rate => send('Emulation.setCPUThrottlingRate', { rate }), cache: on => send('Network.setCacheDisabled', { cacheDisabled: !on }),
    before: source => send('Page.addScriptToEvaluateOnNewDocument', { source }),
    async go(q) { if (process.env.MORE && q.includes('.html')) q += (q.includes('?') ? '' : '?') + process.env.MORE; net.length = 0; log.length = 0; await send('Page.navigate', { url: q.startsWith('http') || q === 'about:blank' ? q : BASE + q }); },
    async ev(e) { const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); return r.exceptionDetails ? 'ERR ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text) : r.result?.value; },
    async until(e, ms = 45000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await page.ev(`(() => { try { return !!(${e}); } catch { return false; } })()`); if (v === true) return true; await sleep(100); } return false; },
    async shot(file, format = file.endsWith('jpg') ? 'jpeg' : 'png') { const s = await send('Page.captureScreenshot', { format }); fs.writeFileSync(file, Buffer.from(s.data, 'base64')); return file; },
    // forget everything the browser keeps for the game
    wipe: () => send('Storage.clearDataForOrigin', { origin: new URL(BASE).origin, storageTypes: 'all' }).then(() => send('Network.clearBrowserCache')),
    close: async () => { await fetch(`${B}/json/close/${t.id}`).catch(() => {}); ws.close(); },
  };
  await page.size(w, h, dpr); await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }); return page;
}

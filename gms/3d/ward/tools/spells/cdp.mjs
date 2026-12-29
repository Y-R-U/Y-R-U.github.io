export async function open(port, page, [w, h] = [844, 390], dpr = 2) {
  const t = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json(), ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => { ws.onopen = r; });
  let id = 0; const wait = new Map(), errors = [];
  ws.onclose = () => { if (wait.size) { console.log('FAIL the browser went away'); process.exit(1); } };
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { wait.get(m.id)?.(m); wait.delete(m.id); } else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); else if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) errors.push(m.params.args.map(a => a.value ?? a.description).join(' ')); };
  const send = (method, params = {}) => new Promise(r => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  const ev = async e => { const r = (await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true, userGesture: true })).result; if (r.exceptionDetails) { errors.push(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return null; } return r.result.value; };
  await send('Runtime.enable'); await send('Page.enable'); await send('Network.enable'); await send('Network.setCacheDisabled', { cacheDisabled: true });
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dpr, mobile: true }); await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await send('Page.navigate', { url: page.startsWith('http') ? page : `http://127.0.0.1:${process.env.PORT || 8815}/gms/3d/ward/${page}${process.env.MORE || ''}` });
  const t0 = Date.now(); while (Date.now() - t0 < 40000 && !(await ev('window.__ready===true')) && !errors.length) await new Promise(r => setTimeout(r, 150));
  return { send, ev, errors, shot: async () => Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).result.data, 'base64'), close: () => fetch(`http://127.0.0.1:${port}/json/close/${t.id}`) };
}

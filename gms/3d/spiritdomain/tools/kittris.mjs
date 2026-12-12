// Triangle cost per kind in a kitsA layout (intact models x instances). node tools/kittris.mjs --kit overgrowth [--top 25]
const A = {}; for (let i = 2; i < process.argv.length; i += 2) A[process.argv[i].slice(2)] = process.argv[i + 1];
const port = A.port || 9328, kit = A.kit || 'overgrowth';
const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const ws = new WebSocket(list.find((t) => t.type === 'page').webSocketDebuggerUrl); await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let id = 0; const pend = new Map();
ws.addEventListener('message', (m) => { const d = JSON.parse(m.data); if (d.id) { pend.get(d.id)?.(d); pend.delete(d.id); } });
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (e) => (await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true })).result?.result?.value;
await send('Network.enable'); await send('Network.setCacheDisabled', { cacheDisabled: true });
await send('Page.navigate', { url: `http://127.0.0.1:8828/gms/3d/spiritdomain/tools/kitview.html?kit=${kit}&info=0&stage=0` });
for (let i = 0; i < 80; i++) { await new Promise((r) => setTimeout(r, 250)); if (await ev('!!(window.__kv&&window.__kv.ready)')) break; }
const out = await ev(`(async () => { const { buildGeometry } = await import('../js/render/model.js'); const { R, zone } = window.__kv, w = R.world, n = {}, t = {};
  for (const b of zone.breakables) n[b.kind] = (n[b.kind] || 0) + 1;
  for (const k in n) { const d = w.defs[k]; if (!d) continue; let s = 0; const a = d.useVariant ? 2 : d.alts || 1; for (let v = 0; v < a; v++) s += buildGeometry(d.make(v), w.atlas).index.count / 3; t[k] = [Math.round(s / a), n[k], Math.round(s / a * n[k])]; }
  return JSON.stringify(Object.entries(t).sort((a, b) => b[1][2] - a[1][2])); })()`);
const rows = JSON.parse(out); let tot = 0; for (const r of rows) tot += r[1][2];
console.log(kit, 'total intact tris', tot); for (const [k, [per, n, all]] of rows.slice(0, +(A.top || 20))) console.log(k.padEnd(22), String(per).padStart(6), 'x', String(n).padStart(4), '=', all);
ws.close(); process.exit(0);

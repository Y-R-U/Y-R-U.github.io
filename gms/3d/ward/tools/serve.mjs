// Dev server for phones on the LAN. Serves ONLY this game and the shared three.js and account folders.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
const GAME = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const GMS = path.resolve(GAME, '../..');
// Optional remote debugging for the phone; lives outside this repo and is never deployed.
const link = await import(path.join(os.homedir(), 'cc/phonelink/link.mjs')).then(m => m.createLink({ name: 'ward' }), () => null);
const PORT = +(process.env.PORT || 8815);
const TYPES = { '.html':'text/html; charset=utf-8', '.js':'text/javascript', '.mjs':'text/javascript', '.css':'text/css', '.json':'application/json', '.webmanifest':'application/manifest+json', '.png':'image/png', '.jpg':'image/jpeg', '.webp':'image/webp', '.svg':'image/svg+xml', '.wasm':'application/wasm' };
const ROOTS = [[ '/lib/auth/', path.resolve(GMS, '../lib/auth') ], [ '/gms/3d/ward/', GAME ], [ '/gms/lib/', path.join(GMS, 'lib') ]];
const packed = new Map();
http.createServer((req, res) => {
  if (link?.handle(req, res)) return;
  let p; try { p = path.posix.normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)); } catch { res.writeHead(400).end(); return; }
  if (p === '/' || p === '/gms/3d/ward') { res.writeHead(302, { location: '/gms/3d/ward/' }).end(); return; }
  if (p.endsWith('/')) p += 'index.html';
  const root = ROOTS.find(([u]) => p.startsWith(u));
  const file = root && path.join(root[1], p.slice(root[0].length));
  if (!file || p.split('/').some(s => s.startsWith('.')) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404).end('not found'); return; }
  if (link && file.endsWith('.html')) { res.writeHead(200, { 'content-type': TYPES['.html'], 'cache-control': 'no-store' }).end(link.inject(fs.readFileSync(file, 'utf8'), req)); return; }
  const st = fs.statSync(file), type = TYPES[path.extname(file)] || 'application/octet-stream', pack = /^text|json|svg/.test(type) && /\bgzip\b/.test(req.headers['accept-encoding'] || '');
  const etag = `W/"${st.size.toString(36)}-${st.mtimeMs.toString(36)}"`;
  // no-cache = the phone keeps its copy but asks each time, so an edit is always picked up.
  const head = { 'content-type': type, 'cache-control': 'no-cache', etag, vary: 'accept-encoding' };
  if (req.headers['if-none-match'] === etag) { res.writeHead(304, head).end(); return; }
  if (pack) {
    let z = packed.get(file); if (z?.etag !== etag) packed.set(file, z = { etag, body: zlib.gzipSync(fs.readFileSync(file)) });
    res.writeHead(200, { ...head, 'content-encoding': 'gzip', 'content-length': z.body.length }).end(req.method === 'HEAD' ? undefined : z.body); return;
  }
  res.writeHead(200, { ...head, 'content-length': st.size });
  if (req.method === 'HEAD') res.end(); else fs.createReadStream(file).pipe(res);
}).listen(PORT, '0.0.0.0', () => {
  for (const a of Object.values(os.networkInterfaces()).flat()) if (a.family === 'IPv4' && !a.internal) console.log(`http://${a.address}:${PORT}/`);
});

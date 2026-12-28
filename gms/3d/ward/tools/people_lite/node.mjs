// The people of the game in node, without pictures: import this first, then js/people as in the browser.
import { registerHooks } from 'node:module'; import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
const LIB = new URL('../../../../lib/three/0.160.0/', import.meta.url).href;
registerHooks({ resolve: (s, c, next) => s === 'three' ? { url: LIB + 'three.module.js', format: 'module', shortCircuit: true } : s.startsWith('three/addons/') ? { url: LIB + 'addons/' + s.slice(13), format: 'module', shortCircuit: true } : next(s, c), load: (u, c, next) => next(u, u.endsWith('.js') ? { ...c, format: 'module' } : c) });
const web = globalThis.fetch; globalThis.fetch = async (u, o) => { u = String(u); if (!u.startsWith('file:')) return web(u, o); const f = fileURLToPath(u); return fs.existsSync(f) ? new Response(fs.readFileSync(f)) : new Response('', { status: 404 }); };
const image = (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4).fill(128) }), grad = { addColorStop() {} };
const context = c => new Proxy({ canvas: c }, { get: (t, k) => k in t ? t[k] : k === 'getImageData' ? (x, y, w, h) => image(Math.round(w), Math.round(h)) : k === 'measureText' ? () => ({ width: 10 }) : /Gradient$/.test(k) ? () => grad : () => {}, set: (t, k, v) => { t[k] = v; return true; } });
globalThis.document = { createElement: () => { const c = { width: 300, height: 150, style: {}, append() {} }; c.getContext = () => c.g ||= context(c); return c; }, createElementNS: () => ({ style: {} }) };
globalThis.createImageBitmap = async () => ({ width: 512, height: 512 }); globalThis.location = { search: '' };

import { versions } from '../versions.js';
// Reads the gzip packs written by tools/people_blend/bake.py; every file is fetched once and shared.
const BASE = new URL('../../../assets/people/', import.meta.url), cache = new Map();
export const stats = { bytes: 0, files: 0 };
const once = (k, f) => { if (!cache.has(k)) cache.set(k, f().catch(e => { cache.delete(k); throw e; })); return cache.get(k); };
async function get(name) {
  const url = new URL(name, BASE);
  const version = url.protocol !== 'file:' && versions[name];
  if (version) url.searchParams.set('v',version);
  const r = await fetch(url, version ? { cache: 'force-cache' } : undefined);
  if (!r.ok) throw new Error(`people: ${name} HTTP ${r.status}`);
  const b = await r.blob(); stats.bytes += b.size; stats.files++; return b;
}
const TYPES = { int16: Int16Array, uint16: Uint16Array, uint8: Uint8Array, int8: Int8Array };
// what tools/people_lite/pack.mjs folds up to be smaller: low bytes, then high bytes, of the step from the value `code` places before; 'near' counts back from the highest corner so far
function unfold(b, out, code) { const n = out.length, wide = out.BYTES_PER_ELEMENT === 2, at = i => wide ? b[i] | b[n + i] << 8 : b[i]; if (code === 'near') { let top = 0; for (let i = 0; i < n; i++) { const d = at(i); out[i] = top - d; if (!d) top++; } } else for (let i = 0; i < n; i++) out[i] = at(i) + (i < code ? 0 : out[i - code]); return out; }
export const pack = name => once(name, async () => {
  const buf = await new Response((await get(name + '.bin')).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const n = new Uint32Array(buf, 0, 1)[0], h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), a = {};
  for (const [k, [t, off, len, comp, scale, code]] of Object.entries(h.arrays)) {
    const src = code ? unfold(new Uint8Array(buf, 4 + n + off, len * TYPES[t].BYTES_PER_ELEMENT), new TYPES[t](len), code) : new TYPES[t](buf, 4 + n + off, len);
    if (scale) { const f = new Float32Array(len); for (let i = 0; i < len; i++) f[i] = src[i] * scale; f.comp = comp; a[k] = f; } else { src.comp = comp; a[k] = src; }
  }
  return { ...h, a };
});
export const image = name => once('img:' + name, async () => createImageBitmap(await get(name + '.webp'), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }));

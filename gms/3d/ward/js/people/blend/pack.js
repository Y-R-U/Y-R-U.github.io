// Reads the gzip packs written by tools/people_blend/bake.py; every file is fetched once and shared.
const BASE = new URL('../../../assets/people/', import.meta.url), cache = new Map();
export const stats = { bytes: 0, files: 0 };
const once = (k, f) => { if (!cache.has(k)) cache.set(k, f().catch(e => { cache.delete(k); throw e; })); return cache.get(k); };
async function get(name) {
  const r = await fetch(new URL(name, BASE)); if (!r.ok) throw new Error(`people: ${name} HTTP ${r.status}`);
  const b = await r.blob(); stats.bytes += b.size; stats.files++; return b;
}
const TYPES = { int16: Int16Array, uint16: Uint16Array, uint8: Uint8Array, int8: Int8Array };
export const pack = name => once(name, async () => {
  const buf = await new Response((await get(name + '.bin')).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const n = new Uint32Array(buf, 0, 1)[0], h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), a = {};
  for (const [k, [t, off, len, comp, scale]] of Object.entries(h.arrays)) {
    const src = new TYPES[t](buf, 4 + n + off, len);
    if (scale) { const f = new Float32Array(len); for (let i = 0; i < len; i++) f[i] = src[i] * scale; f.comp = comp; a[k] = f; } else { src.comp = comp; a[k] = src; }
  }
  return { ...h, a };
});
export const image = name => once('img:' + name, async () => createImageBitmap(await get(name + '.webp'), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }));

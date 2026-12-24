// Stands in for blend/pack.js when dev_people_move.html is opened with ?set=2: files from assets/people2 where there is a new one (list.json), else from assets/people.
const BASE = new URL('../../../assets/people/', import.meta.url), NEW = new URL('../../../assets/people2/', import.meta.url), cache = new Map();
export const stats = { bytes: 0, files: 0 };
const once = (k, f) => { if (!cache.has(k)) cache.set(k, f().catch(e => { cache.delete(k); throw e; })); return cache.get(k); };
let fresh; const list = () => fresh ||= fetch(new URL('list.json', NEW), { cache: 'no-store' }).then(r => r.json());
async function get(name) {
  const r = await fetch(new URL(name, (await list()).includes(name) ? NEW : BASE)); if (!r.ok) throw new Error(`people: ${name} HTTP ${r.status}`);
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

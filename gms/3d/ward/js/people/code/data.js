// Binary parts written by tools/people_code/build.mjs: gzip( u32 length | json | typed arrays )
const cache = new Map(), TYPES = { Uint8Array, Int8Array, Uint16Array, Int16Array };
const url = f => new URL(`./data/${f}`, import.meta.url);
export function part(name) {
  if (!cache.has(name)) cache.set(name, (async () => {
    const res = await fetch(url(name + '.bin')); if (!res.ok) throw new Error(`person part ${name}: HTTP ${res.status}`);
    const buf = await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), n = new DataView(buf).getUint32(0, true), meta = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), a = {};
    for (const [k, [t, off, len]] of Object.entries(meta.arrays)) a[k] = new TYPES[t](buf, 4 + n + off, len);
    return { meta, a };
  })().catch(e => { cache.delete(name); throw e; }));
  return cache.get(name);
}
export function image(name) {
  const key = name + ".png"; if (!cache.has(key)) cache.set(key, new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { cache.delete(key); no(new Error(`person image ${name}`)); }; i.src = url(name + '.png'); }));
  return cache.get(key);
}

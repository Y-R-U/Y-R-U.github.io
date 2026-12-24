// Runs a function of a module that knows nothing of the page or of three.js in a worker; here on the main thread if there are no module workers.
let worker = null, id = 0; const open = new Map();
const here = async (file, name, args) => (await import(file))[name](...args);
function start() {
  if (worker !== null) return worker;
  try {
    worker = new Worker(new URL('./paint_worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => { const j = open.get(data.id); open.delete(data.id); data.error ? here(j.file, j.name, j.args).then(j.ok, j.no) : j.ok(data.out); };
    worker.onerror = e => { e.preventDefault?.(); worker = false; for (const j of open.values()) here(j.file, j.name, j.args).then(j.ok, j.no); open.clear(); };
  } catch { worker = false; }
  return worker;
}
// file: relative to js/engine
export function painted(file, name, ...args) { const w = start(); if (!w) return here(file, name, args); return new Promise((ok, no) => { open.set(++id, { ok, no, file, name, args }); w.postMessage({ id, file, name, args }); }); }
// Something that will be wanted soon: worked out in the worker now, taken with early(key), once. Not there: whoever asks makes it on the spot.
const soon = new Map(), done = new Map();
export function ahead(key, file, name, ...args) { if (done.has(key)) return null; if (!soon.has(key)) soon.set(key, painted(file, name, ...args).then(v => { done.set(key, v); }, () => {}).finally(() => soon.delete(key))); return soon.get(key); }
export function early(key) { const v = done.get(key); done.delete(key); return v; }

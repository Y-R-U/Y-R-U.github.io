// The finished sounds. want(place) makes what a place needs and lets go of what only another one did.
import { S, ORDER, needed } from './sounds.js';
export function createBank({ onSound = () => {} } = {}) {
  const have = new Map(), asked = new Set(); let worker = null, place = null, bytes = 0, resolve = null, whole = Promise.resolve();
  const buffer = ({ data, sr }) => { const b = new AudioBuffer({ length: data.length, numberOfChannels: 1, sampleRate: sr }); b.copyToChannel(data, 0); return b; };
  function take(m) { if (m.end) { resolve?.(); return; } if (!needed(m.n, place)) { asked.delete(m.n); return; } if (!have.has(m.n)) have.set(m.n, []); const b = buffer(m); b.loops = m.loop; have.get(m.n)[m.i] = b; bytes += m.data.length * 4; onSound(m.n); }
  // no module workers: a sound now and then on the main thread
  async function slowly(list) { const { render } = await import('./sounds.js'); for (const [n, i] of list) { await new Promise(r => setTimeout(r, 30)); take({ n, i, ...render(n, i) }); } take({ end: true }); }
  return {
    get bytes() { return bytes; }, get count() { return have.size; }, has: n => have.has(n), get ready() { return whole; }, missing: () => ORDER.filter(n => needed(n, place) && !have.has(n)),
    get(n) { const l = have.get(n)?.filter(Boolean); return l?.length ? l[Math.random() * l.length | 0] : null; },
    want(p) {
      if (p === place || typeof AudioBuffer === 'undefined') return whole; place = p; for (const [n, l] of have) if (!needed(n, p)) { for (const b of l) if (b) bytes -= b.length * 4; have.delete(n); asked.delete(n); }
      const list = ORDER.filter(n => !asked.has(n) && needed(n, p)).flatMap(n => { asked.add(n); return Array.from({ length: S[n][3] }, (_, i) => [n, i]); }); whole = new Promise(r => { resolve = r; });
      try { if (!worker) { worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }); worker.onmessage = e => take(e.data); worker.onerror = e => { e.preventDefault?.(); worker = 0; slowly(ORDER.filter(n => !have.has(n) && needed(n, place)).flatMap(n => Array.from({ length: S[n][3] }, (_, i) => [n, i]))); }; } worker.postMessage(list); } catch { worker = 0; slowly(list); }
      return whole;
    },
  };
}

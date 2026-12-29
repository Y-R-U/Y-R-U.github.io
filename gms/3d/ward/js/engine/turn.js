// Work that happens behind the picture is cut into slices, so that it never costs a frame. A job calls `await turn()` between its pieces.
// covered: a loading picture hides the game or it stands still, so slices may be long (slice: ms). Otherwise a slice starts right after a frame has been drawn.
export const work = { covered: true, slice: 28, ms: 3, frame: 0, worst: 0, log: null };
const ch = typeof MessageChannel === 'undefined' || typeof document === 'undefined' ? null : new MessageChannel(), waiting = []; if (ch) ch.port1.onmessage = () => waiting.shift()?.();
export const soon = () => new Promise(r => { if (ch) { waiting.push(r); ch.port2.postMessage(0); } else setTimeout(r); });
// after the next frame; a page in the background has no frames, so not for ever
export const afterFrame = () => new Promise(r => { let done = false; const go = () => { if (!done) { done = true; clearTimeout(t); soon().then(r); } }, t = setTimeout(go, 120); requestAnimationFrame(go); });
let from = 0;
export async function turn(force = false) {
  const t = performance.now(), used = t - from; if (!force && used < (work.covered ? work.slice : work.ms)) return;
  if (work.log && from && !work.covered) { if (used > work.worst) work.worst = used; if (used > 5) work.log.push(+used.toFixed(1)); }
  await (work.covered ? soon() : afterFrame()); from = performance.now();
}
export const CANCELLED = Symbol('cancelled');
// a turn() that stops the job once alive() says no
export const turnWhile = alive => async force => { if (!alive()) throw CANCELLED; await turn(force); if (!alive()) throw CANCELLED; };
// a job written as a generator that yields between its pieces: all at once, or piece by piece
export const drain = g => { let r; while (!(r = g.next()).done); return r.value; };
export const drained = async (g, turn) => { let r; while (!(r = g.next()).done) await turn(); return r.value; };

// The one AudioContext. Making it makes the page wait for the phone's sound system, so js/main.js does that behind the picture. It makes no sound before core.js resumes it on a real touch.
let ctx = null;
export function context() {
  if (ctx) return ctx; const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* older iPhones: the silent switch wins */ }
  try { ctx = new C({ latencyHint: 'interactive' }); } catch { return null; } return ctx;
}

// Inspect sources already scheduled by the game. Never open or resume sound for the HUD.
const playing = new Set(), recent = new Map();
let monitoring = false;
export function monitorSounds(on) {
  monitoring = on;
  if (!on) recent.clear();
}
const level = item => item.gains.reduce((v, node) => v * (node?.gain?.value ?? 1), 1);
export function watchSound(name, source, start, ...gains) {
  if (!source?.addEventListener) return;
  if (!monitoring && !source.loop && source.buffer?.duration < 0.5) return;
  const item = { name, start, gains, loop: !!source.loop };
  playing.add(item);
  source.addEventListener('ended', () => {
    playing.delete(item);
    if (!monitoring || item.loop || !ctx || ctx.currentTime < start || level(item) < 0.001) return;
    recent.delete(name);
    recent.set(name, ctx.currentTime);
    if (recent.size > 16) recent.delete(recent.keys().next().value);
  }, { once: true });
}
// Persistent mixes such as the band have one gain for many scheduled notes.
const mixes = new Map();
export function watchMix(name, ...gains) { mixes.set(name, { name, gains, loop: true, start: 0 }); }
export function soundReadout() {
  if (!ctx || ctx.state !== 'running') return 'Sound paused';
  const now = ctx.currentTime, live = new Map(), loops = new Map();
  for (const item of [...playing, ...mixes.values()]) {
    if (item.start > now) continue;
    const v = level(item), list = item.loop ? loops : live;
    if (v > 0.001 && v > (list.get(item.name) || 0)) list.set(item.name, v);
  }
  const names = list => [...list.keys()].join(', ') || '—';
  const last = [];
  for (const [name, t] of recent) {
    if (now - t > 6) recent.delete(name);
    else if (!live.has(name)) last.unshift(name + ' ' + Math.floor(now - t) + 's');
  }
  return ['Now   ' + names(live), 'Loops ' + names(loops), 'Last  ' + (last.slice(0, 3).join(', ') || '—')].join('\n');
}

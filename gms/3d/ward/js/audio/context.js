// The one AudioContext. Making it makes the page wait for the phone's sound system, so js/main.js does that behind the picture. It makes no sound before core.js resumes it on a real touch.
let ctx = null;
export function context() {
  if (ctx) return ctx; const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* older iPhones: the silent switch wins */ }
  try { ctx = new C({ latencyHint: 'interactive' }); } catch { return null; } return ctx;
}

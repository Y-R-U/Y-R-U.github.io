const KEY = 'ward.settings';
const params = new URLSearchParams(location.search);
export const LEVELS = ['low', 'medium', 'high', 'ultra'];

// dpr = pixel ratio the preset asks for (clamped to the screen's own)
export const PRESETS = {
  low:    { dpr: 1.1, shadows: 'low',  reflections: false, ao: true, bloom: false },
  medium: { dpr: 1.5, shadows: 'low',  reflections: true,  ao: true, bloom: false },
  high:   { dpr: 2,   shadows: 'high', reflections: true,  ao: true, bloom: true },
  ultra:  { dpr: 2.6, shadows: 'high', reflections: true,  ao: true, bloom: true },
};
const FX = ['shadows', 'reflections', 'ao', 'bloom'];
const DEFAULTS = { preset: 'auto', base: null, scale: null, fx: {}, fps: 60, sens: 1, mouseLook: false, wallOpacity: 10, showFps: false };
export const nativeDpr = () => window.devicePixelRatio || 1;

function read() {
  let s = {};
  try { s = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* storage blocked or damaged */ }
  const pick = (v, list, d) => list.includes(v) ? v : d, fx = {};
  if (['off', 'low', 'high'].includes(s.fx?.shadows)) fx.shadows = s.fx.shadows;
  for (const k of FX.slice(1)) if (typeof s.fx?.[k] === 'boolean') fx[k] = s.fx[k];
  return {
    preset: pick(s.preset, ['auto', 'custom', ...LEVELS], 'auto'), base: pick(s.base, LEVELS, null), fx,
    scale: s.scale >= 0.25 && s.scale <= 1 ? s.scale : null, fps: pick(s.fps, [30, 60, 0], 60),
    mouseLook: s.mouseLook === true, wallOpacity: Number.isInteger(s.wallOpacity) && s.wallOpacity >= 0 && s.wallOpacity <= 30 ? s.wallOpacity : 10,
    sens: s.sens >= 0.3 && s.sens <= 2.5 ? s.sens : 1, showFps: s.showFps === true,
  };
}

export function createSettings(gl) {
  const s = read(), forced = params.get('quality'), guess = guessLevel(gl);
  // A ?quality= link is for this visit only: it is not written to storage until something is changed.
  if (LEVELS.includes(forced)) Object.assign(s, { preset: forced, base: null, scale: null, fx: {} });
  const listeners = [];
  const level = () => s.preset === 'auto' ? guess : s.preset === 'custom' ? s.base || guess : s.preset;
  function commit(changed) {
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* not kept */ }
    listeners.forEach(f => f(changed));
  }
  const api = {
    raw: s, guess, level,
    fx: () => { const p = PRESETS[level()], o = {}; for (const k of FX) o[k] = s.preset === 'custom' ? s.fx[k] ?? p[k] : p[k]; return o; },
    // share of the screen's native resolution
    scale: () => (s.preset === 'custom' && s.scale) || Math.min(1, PRESETS[level()].dpr / nativeDpr()),
    adaptive: () => s.preset === 'auto',
    onChange: f => listeners.push(f),
    setPreset(p) { Object.assign(s, { preset: p, base: null, scale: null, fx: {} }); commit('preset'); },
    setItem(key, value) {
      if (s.preset !== 'custom') { const fx = api.fx(), base = level(), scale = api.liveScale(); Object.assign(s, { base, fx, scale, preset: 'custom' }); }
      if (key === 'scale') s.scale = value; else s.fx[key] = value;
      commit(key);
    },
    setPref(key, value) { s[key] = value; commit(key); },      // does not touch the preset
    reset() { Object.assign(s, structuredClone(DEFAULTS)); commit('preset'); },
    liveScale: () => api.scale(),
  };
  return api;
}

function guessLevel(gl) {
  const mem = navigator.deviceMemory || 8, cores = navigator.hardwareConcurrency || 8;
  let gpu = '';
  try { const x = gl.getExtension('WEBGL_debug_renderer_info'); gpu = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); } catch { /* unknown */ }
  if (/swiftshader|llvmpipe|mali-[t4]|mali-g(31|51|52)\b|adreno\D{0,8}[3-5]\d\d|powervr/i.test(gpu) || mem <= 2) return 'low';
  if (/mali-g(57|68|7[1-6])\b|adreno\D{0,8}6[0-4]\d/i.test(gpu) || mem <= 4 && !/apple/i.test(gpu) || cores <= 4 && !/apple/i.test(gpu)) return 'medium';
  return 'high';
}

// Moves only the resolution, slowly. A drop that did not help is undone, because a phone in
// low-power mode is capped at 30 fps whatever the resolution.
export function createResolution(settings, apply) {
  let ratio = 0, sum = 0, n = 0, prev = null, hold = 0, good = 0, upWait = 8;
  const top = () => settings.scale() * nativeDpr();
  const set = r => { if (Math.abs(r - ratio) > 1e-3) { ratio = r; apply(r); } };
  const api = {
    get value() { return ratio; },
    restart() { sum = n = good = hold = 0; prev = null; upWait = 8; set(top()); },
    skip() { sum = n = good = 0; prev = null; hold = 0; upWait = 8; },
    sample(ms) {
      if (!settings.adaptive() || ms > 250) return;
      // Catch sustained drops quickly even at 20-30 fps, ignoring isolated
      // shader and background loading spikes. Keep a full window for recovery.
      const budget = settings.raw.fps === 30 ? 33.4 : 16.7;
      sum += Math.min(ms, budget * 3); n++;
      if (n < 60 && (n < 24 || prev || hold || sum / n < budget * 1.65)) return;
      const avg = sum / n, max = top(), min = Math.min(max, 1); sum = n = 0;
      if (prev) { if (avg > prev.avg * 0.94) { set(prev.ratio); hold = 40; } prev = null; }
      if (hold > 0) { hold--; return; }
      if (avg > budget * 1.22 && ratio > min) { prev = { ratio, avg }; good = 0; upWait = Math.min(96, upWait * 2); set(Math.max(min, ratio * 0.86)); }
      else if (avg < budget * 1.05 && ratio < max) { if (++good >= upWait) { good = 0; set(Math.min(max, ratio * 1.1)); } }
      else good = 0;
    },
  };
  settings.liveScale = () => settings.adaptive() ? Math.min(1, ratio / nativeDpr()) : settings.scale();
  return api;
}

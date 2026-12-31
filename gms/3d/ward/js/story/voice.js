import { watchSound } from '../audio/context.js';
import { audio } from '../audio/index.js';
// Spoken lines. Files are fetched for one scene at a time and unpacked a few lines ahead, away from the main thread. No file, no sound card or no permission
// yet: get() answers null and the scene goes on with its subtitles.
const ROOT = new URL('../../assets/voice/', import.meta.url), RATE = 50;
export function createVoice() {
  let ctx = null, muffle = null, air = null, now = null; const have = {}, lists = new Map(); const raw = new Map(), clips = new Map(), opened = [];
  // js/audio owns the context, the volumes, the first touch and the silence of a hidden page
  audio.whenOn(() => {
    ctx = audio.ctx; const pass = to => { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 0.4; f.frequency.value = api.clear; f.connect(to); return f; };
    muffle = pass(audio.voices); air = pass(audio.core.bus.ambience); opened.splice(0).forEach(f => f(ctx, air));
  });
  // a set of lines is a folder of assets/voice with a manifest, { id: line } or { group: { number: line } } (then the id is set_group_number)
  const know = set => { if (!lists.has(set)) lists.set(set, fetch(new URL(set + '/manifest.json', ROOT)).then(r => r.ok ? r.json() : {}).catch(() => ({})).then(m => { for (const k in m) if (m[k].key) have[k] = { ...m[k], url: `${set}/${k}.mp3?${m[k].key}` }; else for (const i in m[k]) have[`${set}_${k}_${i}`] = { ...m[k][i], url: `${set}/${m[k][i].file}?${m[k][i].key}` }; return Object.keys(m); })); return lists.get(set); };

  function envelope(b) {
    const d = b.getChannelData(0), n = Math.max(1, Math.round(b.duration * RATE)), w = Math.floor(d.length / n), e = new Float32Array(n); let top = 0.02;
    for (let i = 0; i < n; i++) { let s = 0; for (let j = i * w, z = j + w; j < z; j += 6) s += d[j] * d[j]; e[i] = Math.sqrt(s * 6 / w); if (e[i] > top) top = e[i]; } for (let i = 0; i < n; i++) e[i] = Math.min(1, (e[i] / top) ** 0.8 * 1.15); return e;
  }
  const api = {
    get ctx() { return ctx; }, get running() { return !!ctx && audio.running; }, clear: 20000, played: [],
    onOpen(f) { ctx ? f(ctx, air) : opened.push(f); },
    // fetch what a scene needs; everything else is let go
    know, ids: set => Object.keys(have).filter(k => k.startsWith(set + '_')), async load(ids, { add = false } = {}) { await Promise.all(lists.size ? lists.values() : [know('opening')]); const keep = new Set(ids); if (!add) for (const k of raw.keys()) if (!keep.has(k)) { raw.delete(k); clips.delete(k); } for (const k of keep) if (!raw.has(k) && have[k]) raw.set(k, fetch(new URL(have[k].url, ROOT), have[k].key ? { cache: 'force-cache' } : undefined).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null)); },
    // unpack these soon; forget older ones
    ahead(ids) { if (!ctx) return; for (const k of clips.keys()) if (!ids.includes(k) && now?.id !== k) clips.delete(k); for (const k of ids) if (raw.has(k) && !clips.has(k)) clips.set(k, raw.get(k).then(b => b && ctx.decodeAudioData(b.slice(0))).then(b => b && { id: k, buffer: b, env: envelope(b) }).catch(() => null)); },
    async get(id, wait = 700) { if (!api.running || !audio.volume.voice) return null; if (!clips.has(id)) { if (!raw.has(id)) return null; clips.set(id, null); clips.delete(id); api.ahead([...clips.keys(), id]); } return Promise.race([clips.get(id), new Promise(r => setTimeout(r, wait, null))]); },
    play(c, { pan = 0, gain = 1 } = {}) {
      api.stop(); const src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = c.buffer; let end = g; if (pan && ctx.createStereoPanner) { end = ctx.createStereoPanner(); end.pan.value = pan; g.connect(end); } g.gain.value = gain; src.connect(g); end.connect(muffle); const at = ctx.currentTime + 0.02; src.start(at); watchSound("voice " + c.id, src, at, g, audio.voices); api.played.push(c.id);
      audio.duck(true); const h = { id: c.id, seconds: c.buffer.duration, get t() { return Math.max(0, ctx.currentTime - at); }, get ended() { return ctx.currentTime - at >= c.buffer.duration; }, level() { const i = (ctx.currentTime - at) * RATE; return i < 0 || i >= c.env.length ? 0 : c.env[i | 0]; }, stop() { if (h.gone) return; h.gone = true; audio.duck(false); g.gain.setTargetAtTime(0, ctx.currentTime, 0.02); try { src.stop(ctx.currentTime + 0.12); } catch { /* had finished */ } } };
      return now = h;
    },
    stop() { now?.stop(); now = null; },
    // how clearly the hero hears: hertz
    hear(hz, seconds = 1) { api.clear = hz; if (muffle) for (const f of [muffle, air]) { const p = f.frequency, t = ctx.currentTime; p.cancelScheduledValues(t); p.setValueAtTime(Math.max(60, p.value), t); p.exponentialRampToValueAtTime(hz, t + Math.max(0.05, seconds)); } },
  };
  return api;
}

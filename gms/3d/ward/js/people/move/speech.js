// Reads a spoken line once, before it starts: phrases, stressed syllables and roughly when each word is said, from the loudness curve (0..1, `rate` a second).
// track (words.js) has the measured times; without it the words are guessed.
const { abs } = Math;
export function readLine(env, rate, text, track = null) {
  const n = env.length, s = new Float32Array(n), phrases = [], beats = []; let top = 0.01;
  for (let i = 0; i < n; i++) { let a = 0, w = 0; for (let j = -3; j <= 3; j++) { const e = env[i + j]; if (e === undefined) continue; const k = 4 - Math.abs(j); a += e * k; w += k; } s[i] = a / w; top = Math.max(top, s[i]); }
  const low = top * 0.13, gap = Math.round(rate * 0.17); let from = -1, quiet = 0;
  for (let i = 0; i <= n; i++) { if (i < n && s[i] > low) { if (from < 0) from = i; quiet = 0; } else if (from >= 0 && (++quiet >= gap || i === n)) { if (i - quiet - from > rate * 0.08) phrases.push([from / rate, (i - quiet + 1) / rate]); from = -1; quiet = 0; } }
  const peaks = []; for (let i = 2; i < n - 2; i++) if (s[i] > top * 0.38 && s[i] >= s[i - 1] && s[i] > s[i + 1]) { let l = s[i], r = s[i]; for (let j = 1; j < rate * 0.16; j++) { l = Math.min(l, s[i - j] ?? 0); r = Math.min(r, s[i + j] ?? 0); } if (s[i] - Math.max(l, r) > top * 0.05) peaks.push([i / rate, s[i] / top]); }
  // the strongest first; two stresses are never closer than a third of a second
  for (const p of [...peaks].sort((a, b) => b[1] - a[1])) if (p[1] > 0.55 && beats.every(b => Math.abs(b[0] - p[0]) > 0.36)) beats.push(p); beats.sort((a, b) => a[0] - b[0]);
  // the longest silences are the full stops; inside a sentence a word is found by counting letters
  const words = [], parts = (text || '').split(/(?<=[.?!…])\s+/).filter(Boolean), cuts = phrases.slice(1).map((p, i) => [i + 1, p[0] - phrases[i][1]]).filter(c => c[1] > 0.19).sort((a, b) => b[1] - a[1]).slice(0, parts.length - 1).map(c => c[0]).sort((a, b) => a - b), chunks = [0, ...cuts].map((c, i) => phrases.slice(c, cuts[i])), whole = chunks.length === parts.length ? parts : [text || ''], runs = whole === parts ? chunks : [phrases];
  whole.forEach((part, i) => {
    const run = runs[i], ws = part.match(/[\p{L}\d'’]+/gu) || [], total = ws.reduce((a, w) => a + w.length + 0.6, 0) || 1, voiced = run.reduce((a, p) => a + p[1] - p[0], 0); let c = 0;
    for (const w of ws) { let left = (c + w.length * 0.4) / total * voiced, t = run.at(-1)?.[1] || 0; for (const p of run) { if (left <= p[1] - p[0]) { t = p[0] + left; break; } left -= p[1] - p[0]; } words.push({ w, t }); c += w.length + 0.6; }
  });
  if (track) {
    const T = track.words; words.forEach((w, i) => { if (i * 3 + 1 < T.length) w.t = T[i * 3 + 1] / 100; });
    for (const b of beats) { let d = 0.16, t = b[0]; for (const w of words) if (abs(w.t - b[0]) < d) { d = abs(w.t - b[0]); t = w.t; } b[0] = t; } beats.sort((a, b) => a[0] - b[0]);
    return { phrases, beats, peaks, words, track, at: word => words.find(q => q.w.toLowerCase() === word.toLowerCase())?.t ?? null, seconds: n / rate };
  }
  const at = word => { const w = words.find(q => q.w.toLowerCase() === word.toLowerCase()); if (!w) return null; let best = w.t, d = 0.34; for (const p of peaks) { const e = Math.abs(p[0] - w.t) - p[1] * 0.12; if (e < d) { d = e; best = p[0]; } } return best; };
  return { phrases, beats, peaks, words, at, seconds: n / rate };
}

// Word times and mouth shapes of the recorded lines, made offline by tools/people_move/words.py. One small file for each set of voices.
const T = {}, asked = new Map();
export const know = set => { if (!asked.has(set)) asked.set(set, fetch(new URL(`../../../assets/voice/${set}/words.json`, import.meta.url)).then(r => r.ok ? r.json() : {}).then(d => Object.assign(T, d)).catch(() => {})); return asked.get(set); };
export function track(id) {
  const d = T[id]; if (!d) return null; if (d.length === 3) { const s = [], t = []; let a = 0; for (const m of d[2].matchAll(/([A-Z_])(\d+)/g)) { a += +m[2]; s.push(m[1]); t.push(a / 100); } d.push(s, Float32Array.from(t)); }
  return { words: d[1], shapes: d[3], times: d[4] };
}

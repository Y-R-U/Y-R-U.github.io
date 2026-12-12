import { clamp } from './kit.js';

// Recoloured bodies: the mutated returns of Dimension 1's anomalies, and the mini-bosses, which are their dimension's
// anomaly grown up and dressed differently. hue: degrees; sat/lum: multipliers; glow: the new colour of every lit voxel.
export const hsl = (c) => { const r = (c >> 16 & 255) / 255, g = (c >> 8 & 255) / 255, b = (c & 255) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return [0, 0, l]; const s = d / (1 - Math.abs(2 * l - 1)); let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, s, l]; };
export const rgb = (h, s, l) => { h = ((h % 360) + 360) % 360; const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2, k = Math.floor(((h % 360) + 360) % 360 / 60);
  const [r, g, b] = [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][k]; return (Math.round((r + m) * 255) << 16) | (Math.round((g + m) * 255) << 8) | Math.round((b + m) * 255); };
function remap(v, o) {
  const out = v.v, glow = o.glow ? parseInt(o.glow, 16) + 0x1000000 : 0, cache = new Map();
  for (let i = 0; i < out.length; i++) { const c = out[i]; if (c < 0) continue; if (cache.has(c)) { out[i] = cache.get(c); continue; }
    let n; if (c >= 0x1000000) n = glow || c; else { const [h, s, l] = hsl(c); n = rgb(h + (o.hue || 0), clamp(s * (o.sat ?? 1), 0, 1), clamp(l * (o.lum ?? 1), 0.02, 0.97)); }
    cache.set(c, n); out[i] = n; }
  return v;
}
export function variant(base, id, o) {
  return { ...base, ...(o.look || {}), goo: o.goo || base.goo,
    parts(A) { const P = { definePart: (n, v, opt) => A.definePart(id + ':' + n, v.v ? remap(v, o) : v, opt) }, slots = base.parts(P), r = {}; for (const k in slots) r[k] = slots[k] && id + ':' + slots[k]; return r; } };
}
// A boss pose (s.move, s.mt) read as an anomaly's wind and strike.
const W = { act: '', k: 0 };
export function grown(base, id, o) {
  const b = variant(base, id, o), anim = base.animate;
  return { ...b, fps: o.fps || 14, animate(J, s) {
    if (s.move) { const up = 0.75; W.act = s.mt < up ? 'wind' : 'rec'; W.k = s.mt < up ? s.mt / up : (s.mt - up) / 0.6; }
    else if (s.act === 'stagger' || s.act === 'dying') { W.act = 'rec'; W.k = 0.1; } else { W.act = 'move'; W.k = 0; }
    const a = s.act, k = s.k; s.act = W.act; s.k = W.k; anim(J, s); s.act = a; s.k = k;
    if (a === 'stagger' || a === 'dying') J.root.rz = 0.15 * Math.sin(s.time * 30);
  } };
}

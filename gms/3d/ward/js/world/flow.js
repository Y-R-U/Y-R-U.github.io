// The cars of the town for somebody on foot: two streams without end that keep their distance, wait at the light, and stop for whoever stands in the road. No three.js.
import { ROADS, JUNCTIONS, PAINTS, heightAt, rng, clamp } from './map.js';
import { leg, bendTo, way } from './routes.js';
const { abs, min, max, hypot, sqrt, atan2, sin, cos, sign } = Math, [, W, , C] = JUNCTIONS, len = id => ROADS[id].line.len, FRONT = 2.35, BACK = 2.3, HALFW = 0.95, D = 0.5;
export const CYCLE = { green: 24, amber: 3, red: 13 };
const join = (...l) => l.flatMap((q, i) => i ? q.slice(1) : q);
function track(P) {
  const L = way(P), n = Math.floor(L.len / D), top = new Float32Array(n + 1), pt = Array.from({ length: n + 1 }, (_, i) => L.at(min(L.len - 1e-3, i * D)));
  for (let i = 0; i <= n; i++) { const a = pt[max(0, i - 4)], b = pt[min(n, i + 4)], t = atan2(b.tx * a.tz - b.tz * a.tx, a.tx * b.tx + a.tz * b.tz), k = abs(t) / (8 * D); top[i] = min(13.4, sqrt(1.9 / max(1e-3, k))); } for (let i = n - 1; i >= 0; i--) top[i] = min(top[i], sqrt(top[i + 1] ** 2 + 2 * 1.6 * D)); return { L, n, pt, top, near: (x, z) => L.near(x, z).s };
}
export function createFlow({ count = 7, horn = () => {} } = {}) {
  const jl = ROADS.jubilee, bk = ROADS.banksia, e = len('jubilee'), on = (T, id, s, off) => { const p = ROADS[id].line.at(s, off); return T.near(p.x, p.z); };
  const A = track([...join(leg('north', 2, len('north')), leg('jubilee', 0, e - 9)), ...bendTo(leg('jubilee', 0, e - 9), leg('banksia', C.s + 9, len('banksia'))), ...join(leg('banksia', C.s + 9, len('banksia')), leg('west', 0, len('west') - 2))]);
  const B = track([...join(leg('west', len('west') - 2, 0), leg('banksia', len('banksia'), C.s + 9)), ...bendTo(leg('banksia', len('banksia'), C.s + 9), leg('jubilee', e - 9, 0)), ...join(leg('jubilee', e - 9, 0), leg('north', len('north'), 2))]);
  A.stop = on(A, 'jubilee', W.gap[0] - 2.2, jl.lane); B.stop = on(B, 'jubilee', W.gap[1] + 2.2, -jl.lane); A.give = on(A, 'jubilee', e - 7, jl.lane); const cross = on(B, 'banksia', C.s + 6, -bk.lane);
  const R = rng(19), KIND = ['hatch', 'sedan', 'wagon', 'ute', 'hatch', 'sedan', 'van'], cars = Array.from({ length: count }, (_, i) => ({ T: i % 2 ? B : A, s: 0, v: 10, x: 0, y: 0, z: 0, yaw: 0, on: true, kind: KIND[i % 7], c: PAINTS[Math.floor(R() * PAINTS.length)], top: 0.86 + 0.14 * R(), held: 0, beeped: false, wait: 0 })); { const n = [0, 0]; for (const [i, c] of cars.entries()) { const m = Math.ceil((count - i % 2) / 2); c.s = c.T.L.len * ((n[i % 2]++ + 0.35 + 0.2 * R()) / m); } }
  const st = { cars, t: 0, stopped: 0, A, B, horn, setHorn(f) { st.horn = f; }, get light() { const t = st.t % (CYCLE.green + CYCLE.amber + CYCLE.red); return t < CYCLE.green ? 2 : t < CYCLE.green + CYCLE.amber ? 1 : 0; }, get side() { const t = st.t % (CYCLE.green + CYCLE.amber + CYCLE.red) - CYCLE.green - CYCLE.amber; return t < 1.5 || t > CYCLE.red - 1.5 ? 0 : t > CYCLE.red - 4 ? 1 : 2; } };
  const place = c => { const { L } = c.T, a = L.at(max(0, c.s - 1.3)), b = L.at(min(L.len - 1e-3, c.s + 1.3)); c.x = (a.x + b.x) / 2; c.z = (a.z + b.z) / 2; c.yaw = atan2(b.x - a.x, b.z - a.z); };
  cars.forEach(place); const prev = { x: 0, z: 0, vx: 0, vz: 0 };
  // hero: { x, z } or null; people: others who may stand in the road
  st.update = (dt, hero, people = []) => {
    if (!(dt > 0)) return st; dt = min(dt, 0.1); st.t += dt; if (hero) { const k = 1 - Math.exp(-dt * 8), far = hypot(hero.x - prev.x, hero.z - prev.z) > 2; prev.vx += ((far ? 0 : (hero.x - prev.x) / dt) - prev.vx) * k; prev.vz += ((far ? 0 : (hero.z - prev.z) / dt) - prev.vz) * k; prev.x = hero.x; prev.z = hero.z; } st.stopped = 0;
    for (const c of cars) {
      const T = c.T, i = min(T.n, Math.round(c.s / D)); let v0 = T.top[i] * c.top, gap = 1e9, vo = 0, who = null; const see = (g, v, w) => { if (g < gap) { gap = g; vo = v; who = w; } };
      for (const o of cars) if (o !== c && o.T === T) { const g = o.s - c.s; if (g > 0) see(g - FRONT - BACK, o.v, 'car'); }
      const g = T.stop - FRONT - c.s; if (g > -0.5 && (st.light === 0 || st.light === 1 && g > c.v * c.v / 5)) see(max(0.05, g + 1.2), 0, 'light');
      // left into the main street, right into ours: whoever comes from the left there goes first
      if (T === A) { const q = A.give - FRONT - c.s; if (q > -1 && q < 40) { if (q < 14) v0 = min(v0, 4 + q * 0.4); if (cars.some(o => o.T === B && o.s > cross - 34 && o.s < cross + 9)) see(max(0.05, q + 1.2), 0, 'give'); } }
      if (hero) for (const h of [hero, ...people]) { if (hypot(h.x - c.x, h.z - c.z) > 46) continue; const own = h === hero, m = own ? 1.75 : 1.4; for (let s = max(0, c.s - 1); s < min(T.L.len - 0.1, c.s + 42); s += 1) { const p = T.pt[min(T.n, Math.round(s / D))], a = hypot(p.x - h.x, p.z - h.z), b = own ? hypot(p.x - h.x - prev.vx * 0.9, p.z - h.z - prev.vz * 0.9) : 99; if (a < m || b < 1.5) { see(max(0.02, s - c.s - FRONT - 1.1), 0, own ? 'hero' : 'somebody'); break; } if (own && a < 5.4 && s > c.s) v0 = min(v0, 6.8 + max(0, s - c.s - 12) * 0.25); } }
      const amax = 1.7, comfy = 2.4, want = 1.6 + max(0, c.v * 1.1 + c.v * (c.v - vo) / (2 * sqrt(amax * comfy))); let a = amax * (1 - (c.v / max(0.5, v0)) ** 4 - (gap < 1e8 ? (want / max(0.15, gap)) ** 2 : 0)); a = clamp(a, -7.5, amax); if (gap < 0.12) c.v = 0; c.v = max(0, c.v + a * dt); let ds = c.v * dt; if (ds > max(0, gap)) { ds = max(0, gap); c.v = 0; }
      // whatever happens: nobody is run over
      if (hero && ds > 0) { const S = sin(c.yaw), K = cos(c.yaw), dx = hero.x - c.x, dz = hero.z - c.z, f = dx * S + dz * K, r = abs(dx * K - dz * S); if (r < HALFW + 0.3 && f > 0 && f < FRONT + 0.5 + ds) { ds = 0; c.v = 0; who = 'hero'; } }
      c.s += ds; if (who === 'hero' && c.v < 0.6) { c.held += dt; st.stopped++; if (c.held > 1.3 && !c.beeped) { c.beeped = true; st.horn(c); } } else if (who !== 'hero') { c.held = max(0, c.held - dt * 0.5); if (c.held === 0) c.beeped = false; }
      if (c.s > T.L.len - 1.5) { const O = T === A ? B : A, last = min(...cars.filter(q => q !== c && q.T === O).map(q => q.s), 1e9); if (last > 22) { c.T = O; c.s = 0.5; c.v = min(9, last / 5); c.held = 0; c.beeped = false; } else { c.s = T.L.len - 1.5; c.v = 0; } }
      place(c);
    } return st;
  }; return st;
}
void heightAt; void sign;

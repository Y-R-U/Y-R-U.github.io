// The way home as numbers: how fast, where it stops, how the body of the car moves. Everything but the springs follows from the clock, so the traffic can be planned round it. No three.js.
import { RIDE, ROADS, JUNCTIONS, PARENTS, heightAt, clamp, ss, soften, line } from './map.js';
const { sqrt, min, max, abs, atan2, hypot, floor, sin, cos, exp } = Math, D = 0.25;
export const CAR = { base: 2.72, half: 2.36, width: 1.76, wheel: 0.315, track: 1.46 };
// height of the road surface under a point near one of the roads
export function roadY(x, z) { let best = null, d = 1e9; for (const k in ROADS) { const R = ROADS[k], q = R.line.near(x, z); if (q.d - R.hw < d) { d = q.d - R.hw; best = [R, q]; } } const [R, q] = best; return heightAt(x, z) + (q.d < R.hw ? -0.125 + 0.10 * (1 - (q.d / R.hw) ** 2) : -0.125 + 0.175 * ss(R.hw, R.hw + 0.5, q.d)); }

// speed over a line: top(s) is the most one would drive there, stops: [{ s, wait }]
export function plan(L, top, stops, { a = 2.0, b = 1.95, v0 = 0 } = {}) {
  const n = floor(L.len / D), V = new Float64Array(n + 1), yaw = new Float64Array(n + 1), bend = new Float64Array(n + 1), w = 6; for (let i = 0; i <= n; i++) { const p = L.at(max(0, i * D - 0.6)), q = L.at(min(L.len - 1e-4, i * D + 0.6)); yaw[i] = atan2(q.x - p.x, q.z - p.z); if (i) { while (yaw[i] - yaw[i - 1] > Math.PI) yaw[i] -= 2 * Math.PI; while (yaw[i] - yaw[i - 1] < -Math.PI) yaw[i] += 2 * Math.PI; } }
  for (let i = 0; i <= n; i++) { const p = max(0, i - w), q = min(n, i + w); bend[i] = (yaw[q] - yaw[p]) / ((q - p) * D); V[i] = min(top(i * D), sqrt(2.1 / max(1e-4, abs(bend[i])))); }
  const hold = new Map(); for (const { s, wait } of stops) { const i = min(n, Math.round(s / D)); V[i] = 0; hold.set(i, wait); } V[0] = v0;
  for (let i = 1; i <= n; i++) V[i] = min(V[i], sqrt(V[i - 1] ** 2 + 2 * D * a * (1.1 - 0.045 * V[i - 1]))); for (let i = n - 1; i >= 0; i--) V[i] = min(V[i], sqrt(V[i + 1] ** 2 + 2 * D * (V[i + 1] < 1.6 ? b * 0.55 : b)));
  for (let k = 0; k < 2; k++) { const o = V.slice(); for (let i = 1; i < n; i++) { if (hold.has(i)) continue; let r = 5; for (let j = 1; j <= 5; j++) if (i - j < 0 || i + j > n || hold.has(i - j) || hold.has(i + j)) { r = j - 1; break; } let m = 0; for (let j = -r; j <= r; j++) m += o[i + j]; V[i] = m / (2 * r + 1); } }
  const T = new Float64Array(n + 1), W = new Map(); for (let i = 1; i <= n; i++) { if (hold.has(i - 1)) W.set(i - 1, T[i - 1]); T[i] = T[i - 1] + (hold.get(i - 1) || 0) + 2 * D / max(0.12, V[i] + V[i - 1]); } let hint = 0;
  return { L, n, V, T, yaw, bend, hold, time: T[n], sAt(t) { if (t <= 0) return 0; if (t >= T[n]) return n * D; if (T[hint] > t) hint = 0; if (T[min(n, hint + 40)] < t) { let p = 0, q = n; while (q - p > 1) { const m = p + q >> 1; if (T[m] <= t) p = m; else q = m; } hint = p; } while (hint < n - 1 && T[hint + 1] <= t) hint++; const wait = hold.get(hint) || 0, a0 = T[hint] + wait; if (t < a0) return hint * D; const f = clamp((t - a0) / (T[hint + 1] - a0)), v0 = V[hint], v1 = V[hint + 1], S = v0 + v1; return (hint + (S > 0.05 ? f * (2 * v0 + (v1 - v0) * f) / S : f)) * D; }, at(s) { const i = clamp(s / D, 0, n - 1e-6), k = floor(i), f = i - k; return { v: V[k] + (V[k + 1] - V[k]) * f, yaw: yaw[k] + (yaw[k + 1] - yaw[k]) * f, bend: bend[k] + (bend[k + 1] - bend[k]) * f }; }, tAt(s) { return T[clamp(Math.round(s / D), 0, n)]; } };
}
const on = (road, s, off) => { const p = ROADS[road].line.at(s, off); return RIDE.near(p.x, p.z).s; }, [H, W, M, C] = JUNCTIONS, jl = ROADS.jubilee, len = RIDE.len;
export const MARKS = { exit: on('jubilee', H.s, jl.lane), shops: on('jubilee', 340, jl.lane), line: on('jubilee', W.gap[0] - 2.0, jl.lane), wattle: on('jubilee', W.s, jl.lane), shopsEnd: on('jubilee', 445, jl.lane), mulga: on('jubilee', M.s, jl.lane), giveWay: on('jubilee', jl.line.len - 7, jl.lane), corner: on('banksia', C.s + 9, 1.9), drive: len - 21, end: len };
export const HOLD = 2.8;
export const DRIVE = plan(RIDE, s => s < MARKS.exit - 6 ? 6.5 : s < MARKS.exit + 4 ? 5.2 : s < 175 ? 15 : s < MARKS.shopsEnd ? 12.6 : s < MARKS.corner ? 15.6 : s < MARKS.drive - 6 ? 12.8 : s < len - 9 ? 5 : 3.4, [{ s: MARKS.line - CAR.half - 0.4, wait: HOLD }, { s: MARKS.giveWay - CAR.half, wait: 0.5 }, { s: len, wait: 0 }], { v0: 4.2, a: 2.1, b: 2.0 });
export const TIMES = { red: DRIVE.tAt(MARKS.line - CAR.half - 0.4), green: DRIVE.tAt(MARKS.line - CAR.half - 0.4) + HOLD - 0.5, corner: DRIVE.tAt(MARKS.giveWay - CAR.half) + 0.5, exit: DRIVE.tAt(MARKS.exit), end: DRIVE.time };
// height of the way, a little smoothed, at every step
const Y = (() => { const n = DRIVE.n, a = Array.from({ length: n + 1 }, (_, i) => { const p = RIDE.at(min(len - 1e-4, i * D)); return p.z > -21.6 && abs(p.x - PARENTS.x) < 3 ? 0.052 : p.x > 186 ? heightAt(p.x, p.z) - 0.05 : roadY(p.x, p.z); }); return a.map((_, i) => { let s = 0, k = 0; for (let j = max(0, i - 2); j <= min(n, i + 2); j++) { s += a[j]; k++; } return s / k; }); })();
const yAt = s => { const i = clamp(s / D, 0, DRIVE.n - 1e-6), k = floor(i); return Y[k] + (Y[k + 1] - Y[k]) * (i - k); }, hash = i => { const x = sin(i * 127.1) * 43758.5453; return x - floor(x); }, rough = x => { const i = floor(x), f = x - i, u = f * f * (3 - 2 * f); return (hash(i) + (hash(i + 1) - hash(i)) * u) * 2 - 1; };
const SIGNAL = [[0, MARKS.exit + 6, 1], [MARKS.giveWay - 48, MARKS.corner + 2, -1], [MARKS.drive - 34, len - 4, 1]];      // 1 = left

export function createRide() {
  const r = { t: 0, s: 0, v: 0, a: 0, x: 0, z: 0, y: 0, yaw: 0, steer: 0, wheel: 0, spin: 0, roll: 0, pitch: 0, heave: 0, slope: 0, signal: 0, blink: false, brake: false, done: false, bump: 0, bend: 0 }, spring = { roll: 0, pitch: 0, heave: 0 }; let blinkT = 0;
  function pose(dt) {
    const s0 = r.s; r.s = DRIVE.sAt(r.t); const q = DRIVE.at(r.s), v0 = r.v; r.v = r.t >= DRIVE.time ? 0 : dt > 0 ? (r.s - s0) / dt : q.v; if (!(r.v >= 0) || r.v > 20) r.v = q.v; const a = dt > 0 ? (r.v - v0) / dt : 0; r.a += (clamp(a, -4, 4) - r.a) * (1 - exp(-dt * 9));
    const f = RIDE.at(min(len - 1e-4, r.s + CAR.base / 2)), b = RIDE.at(max(0, r.s - CAR.base / 2)), over = max(0, r.s + CAR.base / 2 - len), fx = f.x + f.tx * over, fz = f.z + f.tz * over; r.x = (fx + b.x) / 2; r.z = (fz + b.z) / 2; r.yaw = atan2(fx - b.x, fz - b.z); r.bend = q.bend; const yf = yAt(r.s + CAR.base / 2), yb = yAt(r.s - CAR.base / 2); r.y = (yf + yb) / 2; r.slope = atan2(yb - yf, CAR.base);
    const st = DRIVE.at(min(len, r.s + 1.0)).bend * CAR.base; r.steer += (atan2(st, 1) - r.steer) * (dt > 0 ? 1 - exp(-dt * 10) : 1); r.wheel = r.steer * 13; r.spin = (r.spin + (r.s - s0) / CAR.wheel) % (2 * Math.PI);
    // springs: leaning out of a bend, nose down when braking, small unevenness of the road
    const n = Math.ceil(dt / 0.008), h = n ? dt / n : 0, lat = r.v * r.v * r.bend, k = min(1, r.v / 6), bump = k * (0.6 * rough(r.s * 0.7) + 0.4 * rough(r.s * 1.9 + 7)), tilt = k * rough(r.s * 0.55 + 31); r.bump = abs(bump); for (let i = 0; i < n; i++) { const go = (x, to, w, z) => { spring[x] += (w * w * (to - r[x]) - 2 * z * w * spring[x]) * h; r[x] += spring[x] * h; }; go('roll', clamp(lat * 0.013, -0.06, 0.06) + tilt * 0.0045, 9, 0.45); go('pitch', clamp(-r.a * 0.0105, -0.03, 0.03) + bump * 0.0022, 9.5, 0.38); go('heave', bump * 0.007, 12, 0.35); }
    r.brake = r.v < 0.3 && r.t < DRIVE.time + 1 || r.a < -0.35; r.signal = 0; for (const [p, e, d] of SIGNAL) if (r.s >= p && r.s <= e && r.t < DRIVE.time) r.signal = d; blinkT = r.signal ? blinkT + dt : 0; r.blink = r.signal !== 0 && blinkT % 0.72 < 0.38; r.done = r.t >= DRIVE.time;
  }
  pose(0); return Object.assign(r, { update(dt) { r.t = min(DRIVE.time + 3600, r.t + dt); pose(dt); }, seek(t) { r.t = t; r.s = DRIVE.sAt(t); r.v = DRIVE.at(r.s).v; r.a = 0; spring.roll = spring.pitch = spring.heave = r.roll = r.pitch = r.heave = 0; pose(0); } });
}
void hypot; void cos; void soften; void line;

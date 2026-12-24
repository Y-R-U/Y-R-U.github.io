// The baked outfits leave out skin that lies under cloth, and took the inside of a hanging arm for that because it is close to the tunic: a raised arm showed
// a hole from elbow to palm. This gives the skin below the hem of the sleeve back. All clothes of the women also have a dent in the back over the right hip, where the
// resting hand pushed the cloth in when they were baked (a dark oval from behind): `dent` lays that patch flat again. Await it before createPerson(); it works on the shared pack, once for each outfit.
import { pack } from '../blend/pack.js';
const done = new Map();
const fileOf = o => o === 'nurse' ? ['scrubs'] : ['casual', 'coat'].includes(o) ? [o] : o === 'visitor' ? ['jumper', 'tee'] : ['pyjamas'];
export const mend = ({ sex, outfit }) => Promise.all(fileOf(outfit).map(f => { const k = `outfit_${sex === 'woman' ? 'woman' : 'man'}_${f}`; if (!done.has(k)) done.set(k, one(sex === 'woman' ? 'woman' : 'man', k)); return done.get(k); }));
function dent(A) {
  const P = A.pos, U = A.uv, near = [], bad = []; for (let i = 0; i < P.length / 3; i++) { const u = U[i * 2], v = U[i * 2 + 1], x = P[i * 3], y = P[i * 3 + 1]; if (P[i * 3 + 2] > 0.02 || u < 0.565 || u > 0.665 || v < 0.61 || v > 0.75 || x > -0.02 || y < 0.80 || y > 1.05) continue; (u > 0.602 && u < 0.628 && v > 0.652 && v < 0.698 ? bad : near).push(i); }
  if (bad.length < 3 || near.length < 12) return 0; const keys = ['pos', 'nor', 'm_heavy', 'm_slim', 'm_old'].filter(k => A[k]);
  for (const i of bad) {      // a curved sheet through the sound points around it, over the flat pattern of the cloth
    const n = 6, M = Array.from({ length: n }, () => new Float64Array(n + keys.length * 3)); for (const j of near) { const a = (U[j * 2] - U[i * 2]) * 20, b = (U[j * 2 + 1] - U[i * 2 + 1]) * 20, w = 1 / (0.02 + a * a + b * b) ** 2, f = [1, a, b, a * a, a * b, b * b]; for (let r = 0; r < n; r++) { for (let c = 0; c < n; c++) M[r][c] += w * f[r] * f[c]; keys.forEach((k, q) => { for (let c = 0; c < 3; c++) M[r][n + q * 3 + c] += w * f[r] * A[k][j * 3 + c]; }); } }
    for (let r = 0; r < n; r++) { M[r][r] += 1e-6; for (let q = 0; q < n; q++) if (q !== r) { const t = M[q][r] / M[r][r]; for (let c = r; c < M[q].length; c++) M[q][c] -= t * M[r][c]; } }
    keys.forEach((k, q) => { for (let c = 0; c < 3; c++) A[k][i * 3 + c] = M[0][n + q * 3 + c] / M[0][0]; });
  } return bad.length;
}
// the women's skin ends above the collar of a jumper at the back: its lower edge goes down under the cloth
let low = false; function nape(p) { if (low) return; low = true; for (let i = 0; i < p.length; i += 3) { const x = Math.abs(p[i]), k = x < 0.058 ? 1 : 0.55; if (x < 0.08 && p[i + 1] > 1.335 && p[i + 1] < 1.352 && p[i + 2] < -0.0275 && p[i + 2] > -0.04) { p[i + 1] -= 0.042 * k; p[i + 2] -= 0.009 * k; } } }
async function one(sex, name) {
  const [P, C] = await Promise.all([pack('body'), pack(name)]), arm = P.bones.map(b => /^(upperarm|lowerarm|hand|thumb|index|middle|ring|pinky)_/.test(b)), part = (A, i) => { let w = 0; for (let j = 0; j < 4; j++) if (arm[A.joints[i * 4 + j]]) w += A.weights[i * 4 + j]; return w / 255; };
  if (sex === 'woman') { dent(C.a); nape(P.a.pos_woman); }
  let hem = 9; const cp = C.a.pos; for (let i = 0; i < cp.length / 3; i++) if (part(C.a, i) > 0.9) hem = Math.min(hem, cp[i * 3 + 1]); if (hem > 8) return 0;
  const p = P.a['pos_' + sex], n = p.length / 3, bare = new Uint8Array(n); for (let i = 0; i < n; i++) if (p[i * 3 + 1] < hem + 0.05 && part(P.a, i) > 0.5) { bare[i] = 1; const s = C.a.sink; if (p[i * 3 + 1] < hem - 0.004 && i >> 3 < s.length) s[i >> 3] &= ~(1 << (7 - (i & 7))); }
  const I = P.a.index, H = C.a.hide; let c = 0; for (let t = 0; t < H.length * 8 && t * 3 < I.length; t++) if (bare[I[t * 3]] && bare[I[t * 3 + 1]] && bare[I[t * 3 + 2]]) { const m = 1 << (7 - (t & 7)); if (H[t >> 3] & m) { H[t >> 3] &= ~m; c++; } } return c;
}

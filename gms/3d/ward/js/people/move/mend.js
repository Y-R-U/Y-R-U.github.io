// The baked outfits leave out skin that lies under cloth, and took the inside of a hanging arm for that because it is close to the tunic: a raised arm showed
// a hole from elbow to palm. This gives the skin below the hem of the sleeve back. Await it before createPerson(); it works on the shared pack, once for each outfit.
import { pack } from '../blend/pack.js';
const done = new Map();
const fileOf = o => o === 'nurse' ? ['scrubs'] : ['casual', 'coat'].includes(o) ? [o] : o === 'visitor' ? ['jumper', 'tee'] : ['pyjamas'];
export const mend = ({ sex, outfit }) => Promise.all(fileOf(outfit).map(f => { const k = `outfit_${sex === 'woman' ? 'woman' : 'man'}_${f}`; if (!done.has(k)) done.set(k, one(sex === 'woman' ? 'woman' : 'man', k)); return done.get(k); }));
async function one(sex, name) {
  const [P, C] = await Promise.all([pack('body'), pack(name)]), arm = P.bones.map(b => /^(upperarm|lowerarm|hand|thumb|index|middle|ring|pinky)_/.test(b)), part = (A, i) => { let w = 0; for (let j = 0; j < 4; j++) if (arm[A.joints[i * 4 + j]]) w += A.weights[i * 4 + j]; return w / 255; };
  let hem = 9; const cp = C.a.pos; for (let i = 0; i < cp.length / 3; i++) if (part(C.a, i) > 0.9) hem = Math.min(hem, cp[i * 3 + 1]); if (hem > 8) return 0;
  const p = P.a['pos_' + sex], n = p.length / 3, bare = new Uint8Array(n); for (let i = 0; i < n; i++) if (p[i * 3 + 1] < hem + 0.05 && part(P.a, i) > 0.5) { bare[i] = 1; const s = C.a.sink; if (p[i * 3 + 1] < hem - 0.004 && i >> 3 < s.length) s[i >> 3] &= ~(1 << (7 - (i & 7))); }
  const I = P.a.index, H = C.a.hide; let c = 0; for (let t = 0; t < H.length * 8 && t * 3 < I.length; t++) if (bare[I[t * 3]] && bare[I[t * 3 + 1]] && bare[I[t * 3 + 2]]) { const m = 1 << (7 - (t & 7)); if (H[t >> 3] & m) { H[t >> 3] &= ~m; c++; } } return c;
}

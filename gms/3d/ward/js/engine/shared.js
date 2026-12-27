// Uniforms that all materials of a kind share belong to the place on the screen. shared(U) names such a set while it is still as the module made it.
// pack(): what they hold now, and they are as new again.   unpack(p): back to that.
const sets = [], own = v => v && !v.isTexture && typeof v.copy === 'function' && typeof v.clone === 'function', take = U => Object.keys(U).map(k => [k, own(U[k].value) ? U[k].value.clone() : U[k].value]);
const put = (U, l) => { for (const [k, v] of l) { if (own(v) && own(U[k].value)) U[k].value.copy(v); else U[k].value = v; } };
export function shared(U) { sets.push({ U, rest: take(U) }); return U; }
export function pack() { const p = new Map(sets.map(s => [s, take(s.U)])); sets.forEach(s => put(s.U, s.rest)); return p; }
export function unpack(p) { for (const s of sets) put(s.U, p.get(s) || s.rest); }

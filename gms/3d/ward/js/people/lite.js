// How many triangles a person has. Everybody of the game has a file of his own in assets/people/lite/who, made by tools/people_lite/bake.mjs out of the full files: the finished body
// (shape, age, face), 7,000 triangles near, 5,000 for quality "low", 2,500 from afar, and everything that is measured on the full body (`marks`).
// ?lite=0 the full bodies, 5 or 7 that many for everybody, 10 a study. Who has no file gets the full files, thinned.
//   person.lite.show(2): the version for afar, the same corners and the same buffers; show() goes back
import * as THREE from 'three';
import { pack } from './blend/pack.js';
import { measure } from './move/touch.js';
import { WHO } from './lite_list.js';
export const NEAR = 7, LOW = 5, FAR = 2, AWAY = new URLSearchParams(globalThis.location?.search || '').get('far') === '0' ? 1e9 : 7, BACK = 6;      // thousands of triangles; metres (?far=0: never)
const asked = new URLSearchParams(globalThis.location?.search || '').get('lite'), ORDER = [10, 7, 5, 2];
export const levelFor = (quality, lite) => lite ?? (asked !== null ? +asked : quality === 'low' ? LOW : NEAR);
// what makes one body another than the next
export function keyOf({ sex, file, style, mw, macro }) { const n = o => Object.entries(o).map(([k, v]) => k + v.toFixed(4)).join(), t = n(mw) + n(macro); let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return `${sex}_${file}_${style}_${(h >>> 0).toString(36)}`; }

// the lists of triangles one behind the other in one buffer: which of them is drawn is only a number, so nothing is sent or built when it changes
function lists(g, of, levels, level) { const all = new Uint16Array(levels.reduce((s, l) => s + of[l].length, 0)), at = {}; let o = 0; for (const l of levels) { all.set(of[l], o); at[l] = [o, of[l].length]; o += of[l].length; } g.setIndex(new THREE.BufferAttribute(all, 1)); g.setDrawRange(...at[level]); return at; }
function shown(person, parts, level) {
  let now = level; const tris = l => parts.reduce((s, [, at]) => s + at[l][1], 0) / 3;
  person.info.tris = tris(level); return { level, get now() { return now; }, tris, show(l = level) { l = l > level ? level : l; if (l === now) return; now = l; for (const [g, at] of parts) g.setDrawRange(...at[l]); } };
}
// the triangles that are drawn near, for whoever has to measure
export const nearest = g => g.drawRange.count === Infinity ? g.index.array : g.index.array.subarray(g.drawRange.start, g.drawRange.start + g.drawRange.count);
const fewer = (a, s, keep) => { const out = new a.constructor(keep.length * s); for (let i = 0; i < keep.length; i++) for (let j = 0; j < s; j++) out[i * s + j] = a[keep[i] * s + j]; return out; };
function used(list, n) { const no = new Int32Array(n).fill(-1), keep = []; for (const v of list) no[v] = 0; for (let i = 0; i < n; i++) if (no[i] === 0) { no[i] = keep.length; keep.push(i); } return { keep, no }; }

// what somebody has on, in the order it was put on: everything but the body and its bones
export function belongingsOf(person) { const l = []; person.object.traverse(o => { if (o !== person.object && !o.isBone && o !== person.meshes[0].parent && o !== person.meshes[0] && o !== person.meshes[1]) l.push(o); }); return l; }
// clothes and belongings are laid on the mesh; this puts them where they lie on the full body. Call it when all are on
export function wornAsMade(person) {
  const W = person.marks?.worn; if (!W?.length) return; const l = belongingsOf(person); if (l.length !== person.marks.things) return console.error('people: wears something else, run tools/people_lite/bake.mjs', person.lite?.name);
  for (const { i, at, geo } of W) { const o = l[i]; if (at) { o.position.fromArray(at); o.quaternion.fromArray(at, 3); o.scale.fromArray(at, 7); } if (geo) for (const [k, [name, size, norm]] of Object.entries(geo)) { const a = person.marks.arrays[name]; if (k === 'index') o.geometry.setIndex(new THREE.BufferAttribute(a.slice(), 1)); else o.geometry.setAttribute(k, new THREE.BufferAttribute(a.slice(), size, norm)); } }
}

export async function light(key, level, geo) {
  const name = (level === NEAR || level === LOW) && WHO[keyOf(key)]; if (!name) return null; let F, few; try { [F, few] = await Promise.all([pack('lite/who/' + name), level === LOW ? pack(`lite/who/${name}_low`) : null]); } catch (e) { console.warn('people: no light file', name, e.message); return null; }
  const A = { ...F.a, ...few?.a }, levels = level === NEAR ? [NEAR, FAR] : [LOW, FAR], made = {}, ranges = []; let at = null;
  for (const p of ['b', 'h']) {
    const n = A[p + 'pos'].length / 3, u = level === NEAR ? null : used(A[p + level], n), get = (k, s) => u ? fewer(A[p + k], s, u.keep) : A[p + k].slice(), g = geo(get('pos', 3), get('nor', 3), get('uv', 2), get('joints', 4), get('weights', 4), new Uint16Array(0), p === 'b' ? get('kind', 4) : null);
    ranges.push([g, lists(g, Object.fromEntries(levels.map(l => [l, u ? A[p + l].map(v => u.no[v]) : A[p + l]])), levels, level)]); made[p] = g; if (p === 'b') at = u?.no; else made.shade = get('shade', 1);
  }
  const T = A.thick, marks = { ...F.marks, arrays: A, thick: Array.from({ length: F.marks.thick }, (_, i) => ({ R: T.slice(i * 330, i * 330 + 300), c: T.slice(i * 330 + 300, i * 330 + 330) })) }, touched = [], from = []; A.face.forEach((v, i) => { const w = at ? at[v] : v; if (w >= 0) { touched.push(w); from.push(i); } });
  const face = { touched, rows: Object.fromEntries(['smile', 'inner', 'brow'].map(c => { const r = fewer(A[c], 6, from); for (let i = 0; i < r.length; i++) if (i % 6 > 2) r[i] /= F.bent; return [c, r]; })), age: F.age };
  return { g1: made.b, g2: made.h, shade: made.shade, J: F.J, facts: F.facts, bones: F.bones, parts: F.parts, marks, roots: null, worn: person => { person.lite = Object.assign(shown(person, ranges, level), { name, face }); } };
}

// The study: the finished full body with fewer corners, each of them an old one with its weights, picture and shape.
function thin(g, F, level) {
  const { keep, no } = used(F.a['index' + level], F.a.keep.length), old = keep.map(i => F.a.keep[i]);
  for (const [name, a] of Object.entries(g.attributes)) g.setAttribute(name, new THREE.BufferAttribute(fewer(a.array, a.itemSize, old), a.itemSize, a.normalized));
  const levels = ORDER.filter(l => l <= level); return { keep: old, at: lists(g, Object.fromEntries(levels.map(l => [l, F.a['index' + l].map(v => no[v])])), levels, level) };
}
export async function lighter(person, { sex, file, style, from, roots, level, turn }) {
  const [g1, g2] = person.meshes.map(m => m.geometry); if (!ORDER.includes(level)) return null; let B, H; try { [B, H] = await Promise.all([pack(`lite/${sex}_${file}`), pack('lite/hair_' + style)]); } catch { return null; }
  if (B.total !== g1.attributes.position.count || B.tris !== g1.index.count / 3 || H.total !== g2.attributes.position.count) { console.warn('people: lite files do not fit, run tools/people_lite/build.mjs'); return null; }
  await measure(person, turn);      // how thick thighs and hips are: taken from the full body, or hands find the cloth in the wrong place
  const P = g1.attributes.position.array, at = new Map(from.map((v, i) => [v, i])), b = thin(g1, B, level), h = thin(g2, H, level), keeps = b.keep.filter(v => v < from.length), left = new Set(keeps), stays = new Map(), low = Math.min(...Array.from(h.keep, i => at.has(roots[i]) ? P[at.get(roots[i]) * 3 + 1] : 9)) - 0.03, head = keeps.filter(i => P[i * 3 + 1] > low);
  // hair hangs on corners of the skin; where one is gone the nearest that is left answers
  const place = i => { const v = roots[i], a = at.get(v); if (a === undefined || left.has(a)) return v; if (stays.has(a)) return stays.get(a); let d = 9, r = 0; for (const j of head) { const q = (P[j * 3] - P[a * 3]) ** 2 + (P[j * 3 + 1] - P[a * 3 + 1]) ** 2 + (P[j * 3 + 2] - P[a * 3 + 2]) ** 2; if (q < d) { d = q; r = j; } } stays.set(a, from[r]); return from[r]; };
  person.roots = Array.from(h.keep, place); person.lite = Object.assign(shown(person, [[g1, b.at], [g2, h.at]], level), { from: keeps.map(i => from[i]) });
}

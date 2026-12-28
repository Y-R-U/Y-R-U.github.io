// createPerson(): MakeHuman-based people (CC0), one skinned mesh plus hair. See docs/PEOPLE.md for the interface.
// Extra options: legs:'#colour' (plain trousers and black shoes), hairColor, eyes, age:'old', top:'tee'|'jumper'|'#colour', build:-1..1. skin: keys of SKINS, hair: values of HAIRS.
// setPose(name, opts, snap): sit {seat, depth, recline}: the object stands in front of the seat, hips go back by depth.
//   lie {surface, back, hinge, pillow}: the object stands at the bed's origin, feet toward +z; back = backrest angle (rad), hinge = its z.
import * as THREE from 'three';
import { pack, stats } from './pack.js';
import { atlas, TEETH, hairTexture, bodyMaterial, hairMaterial, SKINS, HAIRCOL, EYECOL } from './look.js';
import { createRig, POSES } from './rig.js';
import { levelFor, light, lighter } from '../lite.js';
export { stats, SKINS, HAIRCOL, EYECOL, POSES };
export const HAIRS = { man: ['short01', 'short02', 'short03', 'short04', 'afro01'], woman: ['ponytail01', 'braid01', 'long01', 'bob02', 'short03'] };
const FACE = ['nosew', 'nosel', 'nosehump', 'eyesp', 'brow', 'jaw', 'chin', 'cheek', 'bones', 'lips', 'mouthw', 'chinout'];
const TOPS = ['#8a3f3c', '#4a6a5b', '#c9b48f', '#54708f', '#7a6a88', '#d8d4ca', '#b4774a'], NAMES = { man: ['TOM', 'SAM', 'OMAR', 'LUIS', 'BEN'], woman: ['AMY', 'RUTH', 'NINA', 'MEI', 'KATE'] };
function rng(seed) { let a = (seed * 2654435761 + 1013904223) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function normals(P, I) {     // smooth normals welded by position, so uv seams stay invisible
  const n = P.length / 3, id = new Uint32Array(n), map = new Map(), A = new Float32Array(P.length), out = new Float32Array(P.length);
  for (let i = 0; i < n; i++) { const k = `${Math.round(P[i * 3] * 2e4)},${Math.round(P[i * 3 + 1] * 2e4)},${Math.round(P[i * 3 + 2] * 2e4)}`; let j = map.get(k); if (j === undefined) map.set(k, j = i); id[i] = j; }
  for (let i = 0; i < I.length; i += 3) {
    const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    for (const k of [I[i], I[i + 1], I[i + 2]]) { const q = id[k] * 3; A[q] += x; A[q + 1] += y; A[q + 2] += z; }
  }
  for (let i = 0; i < n; i++) { const q = id[i] * 3, l = Math.hypot(A[q], A[q + 1], A[q + 2]) || 1; out[i * 3] = A[q] / l; out[i * 3 + 1] = A[q + 1] / l; out[i * 3 + 2] = A[q + 2] / l; } return out;
}

const geo = (p, nn, u, j, w, i, kind) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); g.setAttribute('skinIndex', new THREE.BufferAttribute(j, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4, true)); g.setIndex(new THREE.BufferAttribute(i, 1)); if (kind) g.setAttribute('kind', new THREE.BufferAttribute(kind, 4, true)); return g; };
// the whole body out of the full files: for the tools, for ?lite=0 and 10, and for anybody without a file of his own (tools/people_lite/bake.mjs)
async function whole({ sex, file, style, mw, macro, turn, mend }) {
  await mend?.(); const [P, C, H] = await Promise.all([pack('body'), pack(`outfit_${sex}_${file}`), pack('hair_' + style)]);
  await turn?.();
  const base = P.a['pos_' + sex], pos = Float32Array.from(base), nb = pos.length / 3;
  for (const k in mw) { const d = P.a[`m_${sex}_${k}`], ix = P.a[`mi_${sex}_${k}`]; for (let i = 0; i < ix.length; i++) for (let j = 0; j < 3; j++) pos[ix[i] * 3 + j] += d[i * 3 + j] * mw[k]; }
  for (const k in macro) { const d = P.a[`m_${sex}_${k}`]; for (let i = 0; i < d.length; i++) pos[i] += d[i] * macro[k]; }
  await turn?.(true); const n0 = normals(base, P.a.index); await turn?.(true); const n1 = normals(pos, P.a.index), nor = Float32Array.from(P.a['nor_' + sex]); for (let i = 0; i < nor.length; i++) nor[i] += n1[i] - n0[i];
  const J = {}; for (const b of P.bones) { const j = (P.joints[sex][b] || [0, 0, 0]).slice(); for (const k in macro) { const d = P.jointMorph[sex][k][b]; if (d) for (let i = 0; i < 3; i++) j[i] += d[i] * macro[k]; } J[b] = j; }
  { let k = nb; const ne = P.a.kind; let first = 0; while (ne[first * 4 + 1] < 128) first++; let end = nb; while (ne[(end - 1) * 4 + 1] < 128) end--; const half = (end - first) / 2;       // eye joints follow the eyeballs
    ['l', 'r'].forEach((s, e) => { const i = (first + e * half) * 3, d = [0, 1, 2].map(j => pos[i + j] - base[i + j]); for (const b of ['eye_', 'lid_']) J[b + s] = P.joints[sex][b + s].map((v, j) => v + d[j]); if (!e) J.jaw = P.joints[sex].jaw.map((v, j) => j ? v + d[j] : 0); }); }

  for (let i = 0; i < C.a.sink.length * 8 && i < nb; i++) if ((C.a.sink[i >> 3] >> (7 - (i & 7))) & 1) for (let j = 0; j < 3; j++) pos[i * 3 + j] -= nor[i * 3 + j] * 0.009;     // skin under cloth steps back

  await turn?.();
  // ---- one geometry: visible skin + eyes + outfit ----
  const cp = Float32Array.from(C.a.pos), cn = C.a.nor; for (const k of ['heavy', 'slim', 'old']) if (macro[k]) { const d = C.a['m_' + k]; for (let i = 0; i < d.length; i++) cp[i] += d[i] * macro[k]; }
  const hide = C.a.hide, map = new Int32Array(nb).fill(-1), from = [], idx = [], BI = P.a.index, nLow = hide.length * 8;
  for (let t = 0; t < BI.length / 3; t++) { if (t < nLow && (hide[t >> 3] >> (7 - (t & 7))) & 1) continue; for (let j = 0; j < 3; j++) { const v = BI[t * 3 + j]; if (map[v] < 0) { map[v] = from.length; from.push(v); } idx.push(map[v]); } }
  const n = from.length, m = cp.length / 3, N = n + m, gp = new Float32Array(N * 3), gn = new Float32Array(N * 3), gu = new Float32Array(N * 2), gk = new Uint8Array(N * 4), gj = new Uint8Array(N * 4), gw = new Uint8Array(N * 4), scalp = H.a.scalp;
  for (let i = 0; i < n; i++) { const v = from[i]; for (let j = 0; j < 3; j++) { gp[i * 3 + j] = pos[v * 3 + j]; gn[i * 3 + j] = nor[v * 3 + j]; } gu[i * 2] = P.a.uv[v * 2] * 0.5; gu[i * 2 + 1] = P.a.uv[v * 2 + 1]; for (let j = 0; j < 4; j++) { gk[i * 4 + j] = P.a.kind[v * 4 + j]; gj[i * 4 + j] = P.a.joints[v * 4 + j]; gw[i * 4 + j] = P.a.weights[v * 4 + j]; } if (v < scalp.length) gk[i * 4 + 3] = scalp[v]; }
  // the two rows of teeth (three times ten points each, before the twenty of the tongue) get a picture of their own
  for (let i = 0; i < n; i++) { const k = from[i] - nb + 80; if (k < 0 || k > 59) continue; const x = [-1, -0.82, -0.62, -0.42, -0.2, 0.2, 0.42, 0.62, 0.82, 1][k % 10], r = k / 10 | 0; gu[i * 2] = (TEETH[0] + TEETH[2] * (0.5 + 0.48 * x)) / 1024; gu[i * 2 + 1] = (TEETH[1] + TEETH[3] * (1 - [0.04, 0.2, 0.46, 0.54, 0.75, 0.96][r])) / 512; }
  gp.set(cp, n * 3); gn.set(cn, n * 3); gk.set(C.a.kind, n * 4); gj.set(C.a.joints, n * 4); gw.set(C.a.weights, n * 4); for (let i = 0; i < m; i++) { gu[(n + i) * 2] = 0.5 + C.a.uv[i * 2] * 0.5; gu[(n + i) * 2 + 1] = C.a.uv[i * 2 + 1]; }
  for (const v of C.a.index) idx.push(v + n);
  const g1 = geo(gp, gn, gu, gj, gw, new Uint16Array(idx), gk);
  const hp = Float32Array.from(H.a['pos_' + sex]), near = H.a.near;
  for (let i = 0; i < hp.length / 3; i++) { const v = near[i]; for (let j = 0; j < 3; j++) { hp[i * 3 + j] += pos[v * 3 + j] - base[v * 3 + j]; } }
  // lashes: the last 2 x 45 points, three rows from the lid outwards; a third shorter and finer at the ends of the eye
  { const n = hp.length / 3; for (let e = 0; e < 2; e++) for (let r = 1; r < 3; r++) for (let i = 0; i < 15; i++) { const o = (n - 90 + e * 45 + i) * 3, q = o + r * 45, k = 0.30 + 0.25 * Math.abs(i / 7 - 1) ** 3; for (let j = 0; j < 3; j++) hp[q + j] += (hp[o + j] - hp[q + j]) * k; } }
  // ---- measured body facts for the rig ----
  const at = b => J[b], sole = C.ground, bodyLow = (yc, test) => { let v = -9; for (let i = 0; i < m; i++) if (Math.abs(cp[i * 3 + 1] - yc) < 0.05 && test(cp[i * 3], cp[i * 3 + 2])) v = Math.max(v, -cp[i * 3 + 2]); return v; };
  const back = bodyLow(at('thigh_l')[1], () => true) + at('thigh_l')[2], front = (() => { let v = -9; for (let i = 0; i < m; i++) if (Math.abs(cp[i * 3 + 1] - at('spine_02')[1]) < 0.05) v = Math.max(v, cp[i * 3 + 2]); return v - at('thigh_l')[2]; })(), hipw = (() => { let v = 0; for (let i = 0; i < m; i++) if (Math.abs(cp[i * 3 + 1] - at('thigh_l')[1]) < 0.06 && Math.abs(cp[i * 3]) < 0.27) v = Math.max(v, Math.abs(cp[i * 3])); return Math.min(v, 0.24); })(), thigh = (() => { let v = 0; const y = (at('thigh_l')[1] + at('calf_l')[1]) / 2 - 0.05; for (let i = 0; i < m; i++) if (Math.abs(cp[i * 3 + 1] - y) < 0.04) v = Math.max(v, cp[i * 3 + 2] - (at('thigh_l')[2] + at('calf_l')[2]) / 2); return v; })();
  return { g1, g2: geo(hp, H.a['nor_' + sex], H.a.uv, H.a.joints, H.a.weights, H.a.index), shade: H.a.shade, J, facts: { sole, back, front, hipw, thigh }, bones: P.bones, from, roots: near, parts: { lidAngle: P.lidAngle, jawAngle: P.jawAngle, brow: P.brow[sex], eye: P.rects.eye, rects: C.rects } };
}
export async function createPerson({ sex = 'man', outfit = 'patient', skin = 'light', hair, hairColor, eyes, seed = 1, quality = 'high', age, top, legs, shoes, build, lite, study = false, mend = null, turn = null } = {}) {
  sex = sex === 'woman' ? 'woman' : 'man'; const r = rng(seed), pick = a => a[Math.floor(r() * a.length)], dark = ['dark', 'deep', 'brown'].includes(skin);
  const file = outfit === 'nurse' ? 'scrubs' : ['casual', 'coat'].includes(outfit) ? outfit : outfit === 'visitor' ? (top === 'tee' || (!top && r() < 0.35) ? 'tee' : 'jumper') : 'pyjamas', style = HAIRS[sex].includes(hair) || Object.values(HAIRS).flat().includes(hair) ? hair : pick(sex === 'man' ? (dark ? ['short04', 'afro01', 'short01'] : ['short01', 'short02', 'short04']) : outfit === 'nurse' ? ['ponytail01', 'ponytail01', 'braid01'] : ['long01', 'braid01', 'ponytail01']);
  const old = age === 'old' || (age === undefined && outfit !== 'nurse' && r() < 0.0), hc = HAIRCOL[hairColor] || hairColor || (old ? HAIRCOL.grey : HAIRCOL[pick(dark || skin === 'medium' || skin === 'tan' ? ['black', 'black', 'darkbrown'] : ['darkbrown', 'brown', 'chestnut', 'blond', 'black', 'auburn'])]);
  const ec = EYECOL[eyes] || EYECOL[pick(dark || skin === 'medium' || skin === 'tan' ? ['brown', 'dark'] : ['brown', 'hazel', 'blue', 'green', 'grey'])];
  const mw = {}; for (const k of FACE) { const v = (r() + r() - 1) * 0.62; mw[k + (v < 0 ? '-' : '+')] = Math.abs(v); }
  { const b = (mw['brow+'] || 0) - (mw['brow-'] || 0) * 0.5 + 0.45; delete mw['brow-']; mw['brow+'] = b; mw.smile = 0.10 + r() * 0.12; }
  const bw = build ?? (r() + r() - 1) * 0.6, macro = { [bw > 0 ? 'heavy' : 'slim']: Math.min(1, Math.abs(bw)) }; if (old) macro.old = 0.62;
  const level = levelFor(quality, lite), key = { sex, file, style, mw, macro }, made = !study && await light(key, level, geo) || await whole({ ...key, turn, mend }), { g1, g2, J, parts, from, roots } = made, { sole, back, front, hipw, thigh } = made.facts;
  { const HC = new THREE.Color(hc).toArray(), sh = made.shade, c = new Float32Array(sh.length * 3); for (let i = 0; i < sh.length; i++) for (let j = 0; j < 3; j++) c[i * 3 + j] = sh[i] ? HC[j] * 1.55 * (sh[i] / 255) : 0.016; g2.setAttribute('color', new THREE.BufferAttribute(c, 3)); }

  await turn?.();
  // ---- looks ----
  const colors = outfit === 'nurse' ? { top: '#4d8fcc', leg: '#4d8fcc', name: pick(NAMES[sex]) } : outfit === 'casual' ? { top: '#ffffff', leg: '#ffffff' } : outfit === 'coat' ? { top: top || '#59616b', leg: '#ffffff', hood: 1, shoe: shoes || '#8a6a58' } : outfit === 'visitor' ? { top: top && top[0] === '#' ? top : pick(TOPS), leg: pick(['#ffffff', '#b9bfcc', '#d9d2c6']) } : { top: pick(['#d3e4ef', '#dcebe6', '#e2e4f0']), leg: '' }; if (!colors.leg) colors.leg = colors.top; if (legs) colors.uniform = legs;
  if (outfit === 'nurse' && r() < 0.35) colors.top = colors.leg = '#4fb0aa';
  const fade = { value: 1 }, tex = await atlas({ sex, outfit, file, P: { brow: { [sex]: parts.brow }, rects: { eye: parts.eye } }, C: parts, eyeCol: ec, hairCol: new THREE.Color(hc).multiplyScalar(0.62), skin, brow: Math.floor(r() * 3), stubble: sex === 'man' ? [0, 0.05, 0.11, 0.18][Math.floor(r() * 4)] : 0, aged: old, colors, lod: quality, turn });
  const mat = bodyMaterial({ ...tex, fade, hair: hc, eyeRect: parts.eye }), hmap = await hairTexture(style), hmat = hairMaterial({ map: hmap, fade });

  await turn?.();
  const info = { sole, butt: back * 0.93, back, belly: back + front * 0.92, hipw, heel: 0.075, thigh, lidAngle: parts.lidAngle, jawAngle: parts.jawAngle, lid: (sex === 'man' ? -0.12 : 0.0) + r() * 0.08, gaze: 0.02 };
  const rig = createRig(made.bones, J, info, r), object = new THREE.Group(), body = new THREE.Group(), skel = new THREE.Skeleton(rig.bones, made.bones.map(b => new THREE.Matrix4().makeTranslation(...J[b]).invert()));
  const want = sex === 'man' ? 1.71 + r() * 0.09 : 1.65 + r() * 0.065, scale = want / (sex === 'man' ? 1.74 : 1.61);
  body.scale.setScalar(scale); body.position.y = -sole * scale; body.add(rig.B.Root); object.add(body); object.name = 'person';
  const meshes = [[g1, mat, 'body'], [g2, hmat, 'hair']].map(([g, mm, nme]) => { const s = new THREE.SkinnedMesh(g, mm); s.name = nme; s.frustumCulled = false; s.castShadow = s.receiveShadow = false; s.bind(skel, new THREE.Matrix4()); body.add(s); return s; });
  let target = null, speedV = 0;
  const api = {
    object, height: want, poses: POSES, meshes, rig, roots, parts, marks: made.marks || null, lite: null, info: { sex, outfit, skin, hair: style, seed, tris: (g1.index.count + g2.index.count) / 3, drawCalls: 2, texels: tex.px + hmap.image.width * hmap.image.height, morphs: { ...mw, ...macro } },
    get phase() { return rig.st.phase; }, get pose() { return rig.pose; },
    setOpacity(o) { fade.value = o; object.visible = o > 0.02; },
    setPose(name, opts, snap) { if (POSES.includes(name)) rig.setPose(name, opts && scaleOpts(opts), snap); },
    look(t) { target = t ? (t.isObject3D ? t : new THREE.Vector3().copy(t)) : null; },
    update(dt, speed = 0) { speedV = speed || (rig.pose === 'walk' ? 1.25 : 0); rig.update(Math.min(dt, 0.1), speedV / scale, target && target.isObject3D ? target.getWorldPosition(new THREE.Vector3()) : target); },
    footWorld: n => rig.B[{ Ankle_L: 'foot_l', Ankle_R: 'foot_r', Toes_L: 'ball_l', Toes_R: 'ball_r' }[n] || n].getWorldPosition(new THREE.Vector3()),
    dispose() { g1.dispose(); g2.dispose(); tex.map.dispose(); tex.normalMap?.dispose(); mat.dispose(); hmat.dispose(); skel.dispose(); },
  };
  const scaleOpts = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, ['seat', 'depth', 'surface', 'hinge'].includes(k) ? v / scale : v]));
  for (const k of ['sit', 'lie']) Object.assign(rig.opts[k], scaleOpts(rig.opts[k]));
  if (made.worn) made.worn(api); else { const { shade, facts, bones } = made; api.whole = { file, shade, J, facts, bones }; } if (level && !made.worn) await lighter(api, { sex, file, style, from, roots, level, turn });
  api.update(0, 0); return api;
}
// The shape js/engine/player.js expects.
export const createCharacter = o => createPerson({ sex: 'man', outfit: 'patient', ...o });

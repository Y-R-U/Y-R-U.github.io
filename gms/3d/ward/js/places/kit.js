// Building kit for places: the ward's Kit plus one `solid` material for everything hard (roughness and metalness travel in the uv, so paint,
// china, rubber and steel share a draw call) and named parts that can move on their own when a thing breaks.
import * as THREE from 'three';
import { Kit } from '../props/kit.js';
import { COMPACT_DETAIL, setDetail, quad, merge } from '../props/geo.js';
import { propTexture } from '../props/textures.js';
import { woodTexture } from '../room/textures.js';
import { ahead } from '../engine/paint.js';
import { drained } from '../engine/turn.js';

const cache = {}, DEF = {
  solid() { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, side: THREE.DoubleSide }); m.defines.USE_UV = ''; m.onBeforeCompile = solidUv; m.customProgramCacheKey = () => 'p-solid'; return m; },
  wood: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.46, map: planks(), side: THREE.DoubleSide }),
  fabric: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, map: weave(), normalMap: propTexture('linenN'), normalScale: new THREE.Vector2(0.35, 0.35), side: THREE.DoubleSide, envMapIntensity: 0.6 }),
  leaf() { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, side: THREE.DoubleSide, envMapIntensity: 0.5 }); m.defines.USE_UV = ''; m.userData.place = { leaf: true, sway: true }; return m; },
  grass() { const m = DEF.leaf(); m.roughness = 0.8; m.envMapIntensity = 0.25; m.userData.noOcclude = true; return m; },
  clear: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.05, transparent: true, opacity: 0.2, depthWrite: false, envMapIntensity: 1.5, side: THREE.DoubleSide }),
};
export function solidUv(s) { s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vUv.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = max(0.0, vUv.y);'); }
export const addMaterial = (name, make) => { DEF[name] = make; };
export function mat(name) { if (!cache[name]) { if (!DEF[name]) throw new Error('unknown place material ' + name); cache[name] = DEF[name](); cache[name].name = name; } return cache[name]; }
// Materials with a picture that takes long to paint can say how to paint it in pieces: a generator that leaves it where the material finds it.
const PAINT = {}; export const addPainter = (name, steps) => { PAINT[name] = steps; };
export async function paint(name, turn) { if (cache[name]) return; if (name === 'wood') await ahead('planks', '../room/pixels.js', 'planks'); else if (PAINT[name]) await drained(PAINT[name](), turn); await turn(true); mat(name); await turn(true); }
const planks = () => { const t = woodTexture(); t.repeat.set(1 / 0.45, 1 / 1.1); return t; };
function weave() {
  const n = 128, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), im = x.createImageData(n, n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = Math.sin(i / n * Math.PI * 32), b = Math.sin(j / n * Math.PI * 32), o = (j * n + i) * 4, k = 226 + 16 * ((i >> 2) + (j >> 2) & 1 ? a : b) + 12 * (Math.random() - 0.5); im.data[o] = im.data[o + 1] = im.data[o + 2] = k; im.data[o + 3] = 255; }
  x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(14, 14); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

export class PKit extends Kit {
  constructor() { super(); this.root = this.parts; this.sub = {}; this.opts = {}; }
  // o: { pivot, loose: step from which it lies on the floor, hidden } as in js/twin/rig.js; size and lie are worked out from the shape
  part(name, o, fn) { const was = this.parts; this.parts = this.sub[name] ||= {}; this.opts[name] = o || {}; fn(this); this.parts = was; return this; }
  solid(geo, color, p, r, s, rough = 0.5, metal = 0) { this.add('solid', geo, color, p, r, s); const u = this.parts.solid.at(-1).attributes.uv.array; for (let i = 0; i < u.length; i += 2) { u[i] = rough; u[i + 1] = metal; } return this; }
  paint(g, c, p, r, s) { return this.solid(g, c, p, r, s, 0.42); }
  gloss(g, c, p, r, s) { return this.solid(g, c, p, r, s, 0.14); }
  matte(g, c, p, r, s) { return this.solid(g, c, p, r, s, 0.88); }
  metal(g, c, p, r, s) { return this.solid(g, c, p, r, s, 0.28, 1); }
  fab(g, c, p, r, s) { return this.add('fabric', g, c, p, r, s); }
  // the grain follows the longest side
  wood(g, c, p, r, s) { this.add('wood', g, c, p, r, s); const q = this.parts.wood.at(-1), u = q.attributes.uv; g.computeBoundingBox(); const b = g.boundingBox, w = b.max.x - b.min.x; if (w > b.max.y - b.min.y && w > b.max.z - b.min.z) for (let i = 0; i < u.count; i++) u.setXY(i, u.getY(i), u.getX(i)); return this; }
  art(w, h, region, p, r, color = '#fff') { return this.add('art', quad(w, h, region), color, p, r); }
}
const DETAIL = { low: 0.5, medium: 0.75, high: 1, ultra: 1.4 };
const meshes = (parts, to) => { for (const [m, g] of Object.entries(parts)) { const o = new THREE.Mesh(g, mat(m)); o.name = m; to.add(o); } return to; };

// defs: { type: { build(k, variant), ... } }   ->  buildProp(type, { variant, quality }) as in js/props
export const originalProps = new URLSearchParams(globalThis.location?.search).get('props') === 'original';
export function propBuilder(defs, kinds) {
  return (type, { variant = 1, quality = 'high', original = originalProps } = {}) => {
    const d = defs[type]; if (!d) throw new Error('unknown prop ' + type); setDetail(DETAIL[quality] ?? 1);
    const k = new PKit();
    try {
      if (!original) setDetail(COMPACT_DETAIL);
      d.build(k, variant);
    } finally { setDetail(DETAIL[quality] ?? 1); }
    const object = new THREE.Group(); object.name = type; const pack = l => Object.fromEntries(Object.entries(l).map(([m, g]) => [m, merge(g)]));
    meshes(pack(k.root), object); object.userData.parts = k.opts;
    for (const [n, p] of Object.entries(k.sub)) { const g = new THREE.Group(); g.name = 'part:' + n; object.add(meshes(pack(p), g)); }
    return { object, colliders: kinds[type].rects(variant).map(c => ({ ...c })) };
  };
}

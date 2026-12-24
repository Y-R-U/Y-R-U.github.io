// Every effect texture in one 1024 atlas; atlas_paint.js draws it. R height (0 outside, 0.15 at the edge, 1 in the middle)  G inner detail  B erosion noise  A soft halo
import * as THREE from 'three';
import { paintAtlas } from './atlas_paint.js';
import { painted } from '../engine/paint.js';
export const CELLS = {}; export const CELL_RECTS = [];
const SIZE = 1024; let cached = null;
function take({ data, cells, rects }) { if (cached) return; Object.assign(CELLS, cells); CELL_RECTS.push(...rects.map(r => new THREE.Vector4(...r))); cached = data; }
// away from the main thread; without it buildAtlas() paints on the spot, half a second
export async function prepareAtlas() { if (!cached) take(await painted('../fx/atlas_paint.js', 'paintAtlas')); }
export function buildAtlas() { if (!cached) take(paintAtlas()); return texture(cached); }
function texture(data) {
  const t = new THREE.DataTexture(data, SIZE, SIZE, THREE.RGBAFormat);
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}

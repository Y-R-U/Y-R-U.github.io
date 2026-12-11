import * as THREE from 'three';
import { Surface } from './px.js';

// Shared sprite atlas. Everything sits on a 32 px grid, so a shader can recover the in-tile pixel from the uv alone
// (that is how cracks are laid over any surface). Texel alpha: 255 solid, 0 hole, 1..254 emissive strength.
export const ATLAS = 1024;
export function createAtlas() {
  const s = new Surface(ATLAS, ATLAS), map = new Map();
  let cx = 0, cy = 0, rowH = 0;
  const atlas = {
    surface: s,
    add(name, w, h, paint) {
      const W = Math.ceil(w / 32) * 32, Hh = Math.ceil(h / 32) * 32;
      if (cx + W > ATLAS) { cx = 0; cy += rowH; rowH = 0; }
      if (cy + Hh > ATLAS) throw new Error('atlas full at ' + name);
      const t = new Surface(w, h);
      paint(t);
      s.blit(t, cx, cy);
      map.set(name, { x: cx, y: cy, w, h });
      cx += W; rowH = Math.max(rowH, Hh);
      return atlas;
    },
    tile(name, paint) { return atlas.add(name, 32, 32, paint); },
    get(name) { const r = map.get(name); if (!r) throw new Error('no tile ' + name); return r; },
    has: (n) => map.has(n),
    texture() {
      const t = new THREE.DataTexture(s.d, ATLAS, ATLAS, THREE.RGBAFormat);
      t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true;
      return t;
    },
  };
  // Grid cell (0,0) is white, (1,0) is the crack overlay: the shaders rely on both positions.
  atlas.tile('white', (t) => t.rect(0, 0, 32, 32, 'ffffff'));
  atlas.tile('cracks', (t) => {
    t.rect(0, 0, 32, 32, 'ffffff');
    const path = (pts) => { for (let i = 0; i < pts.length - 1; i++) t.line(...pts[i], ...pts[i + 1], '000000'); };
    path([[4, 0], [7, 5], [6, 9], [11, 14], [10, 19], [15, 23], [14, 31]]);
    path([[11, 14], [17, 12], [20, 15], [26, 13], [31, 17]]);
    path([[20, 15], [22, 21], [27, 24], [28, 31]]);
    path([[17, 12], [18, 6], [23, 0]]);
    path([[10, 19], [4, 22], [0, 21]]);
    for (const [x, y] of [[8, 5], [7, 9], [12, 14], [11, 19], [16, 23], [21, 15], [23, 21], [28, 24], [19, 6], [4, 23]]) t.set(x, y, '888888');
    t.rect(12, 14, 4, 2, '000000'); t.rect(20, 15, 2, 3, '000000'); t.rect(7, 8, 2, 2, '000000');
  });
  return atlas;
}

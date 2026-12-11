import * as THREE from 'three';
import { SIN_P, TPM, FLAG } from '../config.js';
import { h2 } from '../sim/rng.js';
import { createAtlas } from './atlas.js';
import { buildGeometry, chew, heap } from './model.js';
import { GROUND_FRAG } from './shaders.js';

// Turns a generated zone into one BatchedMesh (every breakable is an instance) plus one painted ground quad.
//   world.setStage(id, stage, { burnt, gone })   0 intact, 1 cracked, 2 broken, 3 rubble; gone hides it completely
//   world.setFlash(id, 0..1)   hit flash      world.sync(breakable)   re-read stage/burnt/variant from the record
export function createWorld(pipe, zone, kit) {
  const atlas = createAtlas();
  kit.paintTiles(atlas);
  const atlasTex = atlas.texture();
  const defs = kit.models();
  const kinds = new Map();          // kind -> { intact:[geo per alt], broken:{variant:geo}, rubble }
  const geos = [], used = new Set(zone.breakables.map((b) => b.kind));
  const G = (model) => { const g = buildGeometry(model, atlas); geos.push(g); return geos.length - 1; };
  const rubbleCache = new Map();
  const rubble = (mat) => {
    const key = kit.RUBBLE[mat] ? mat : 'brick';
    if (!rubbleCache.has(key)) rubbleCache.set(key, [[24, 7, 15], [32, 4, 18], [18, 5, 9], [30, 8, 20], [26, 3, 11]].map((z, k) => G(heap(kit.RUBBLE[key] || ['8a6a60', '6a5058'], 5 + k * 9, ...z))));
    return rubbleCache.get(key);
  };
  for (const k of used) {
    const d = defs[k];
    if (!d) { console.warn('no model for', k); continue; }
    const alts = d.alts || 1, models = Array.from({ length: d.useVariant ? 2 : alts }, (_, v) => d.make(v));
    const heapLike = k.startsWith('rubble.');
    kinds.set(k, {
      d, alts: models.length, intact: models.map(G),
      broken: [0, 1, 2].map((v) => (heapLike ? G(heap(d.heapPal, 3 + v, 16, 5, 10)) : G(chew(models[0], v, 7 + v * 5 + k.length)))),
      rubble: rubble(d.mat),
    });
  }
  let nv = 0, ni = 0; for (const g of geos) { nv += g.attributes.position.count; ni += g.index.count; }
  const n = zone.breakables.length, spare = 64;
  const mesh = new THREE.BatchedMesh(n + spare, nv + 64, ni + 64, pipe.worldMaterial(atlasTex, FLAG.LIT, true));
  mesh.sortObjects = false; mesh.perObjectFrustumCulled = true; mesh.frustumCulled = false;
  const gid = geos.map((g) => { const i = mesh.addGeometry(g); g.dispose(); return i; });
  const shadowMat = pipe.shadowMaterial(atlasTex), mainMat = mesh.material;

  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), SC = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  const inst = new Int32Array(n).fill(-1), par = Array.from({ length: n }, () => new THREE.Vector4(1, 0, 0, 0));
  const snapX = (v) => Math.round(v * TPM) / TPM, snapZ = (v) => Math.round(v * TPM * SIN_P) / (TPM * SIN_P);
  const geoFor = (b) => {
    const k = kinds.get(b.kind); if (!k) return -1;
    if (b.stage >= 3) return k.rubble[b.y > 0.5 ? 2 + (h2(b.id, 4, 18) * 3 | 0) : h2(b.id, 4, 18) * 5 | 0];
    if (b.stage === 2) return k.broken[(b.variant || 0) % 3];
    return k.intact[k.d.useVariant ? (b.variant || 0) % k.alts : Math.floor(h2(b.id, 3, 17) * k.alts)];
  };
  // Rubble is turned, scaled and nudged per piece so a flattened block never shows its grid. restY: where it came to lie.
  const place = (b) => {
    if (b.stage < 3) return M.compose(P.set(snapX(b.x), b.y, snapZ(b.z)), Q.setFromAxisAngle(UP, b.rot || 0), ONE);
    const r = (k) => h2(b.id, k, 19), k = 0.75 + r(1) * 0.55;
    return M.compose(P.set(snapX(b.x + (r(2) - 0.5) * 1.1), b.restY ?? b.y, snapZ(b.z + (r(3) - 0.5) * 1.1)), Q.setFromAxisAngle(UP, (r(4) * 4 | 0) * 1.5708 + (r(5) - 0.5) * 0.7), SC.set(k, k, k));
  };
  const sync = (b) => {
    const g = geoFor(b); if (g < 0) return;
    const i = inst[b.id];
    mesh.setGeometryIdAt(i, gid[g]); mesh.setMatrixAt(i, place(b));
    const p = par[b.id]; p.y = b.burnt || 0; p.z = b.stage === 1 ? 1 : b.stage === 2 ? 0.45 : 0; mesh.setColorAt(i, p);
    mesh.setVisibleAt(i, !b.gone);
  };
  for (const b of zone.breakables) {
    const g = geoFor(b); if (g < 0) continue;
    const i = mesh.addInstance(gid[g]); inst[b.id] = i;
    par[b.id].x = b.bld === undefined ? 1 : 0.94 + h2(b.id, 5, 2) * 0.1;
    sync(b);
  }
  pipe.scene.add(mesh);

  const s = kit.paintGround(zone, TPM, TPM * SIN_P);
  const map = new THREE.DataTexture(s.d, s.w, s.h, THREE.RGBAFormat); map.magFilter = map.minFilter = THREE.NearestFilter; map.needsUpdate = true;
  const gg = new THREE.BufferGeometry(), W = zone.size.w / 2, D = zone.size.d / 2, X = 60;
  // The skirt beyond the map repeats edge texels; it only ever shows through gaps in the cloud wall.
  gg.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-W - X, 0, -D - X, W + X, 0, -D - X, W + X, 0, D + X, -W - X, 0, D + X]), 3));
  const ex = X / (2 * W), ez = X / (2 * D);
  gg.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([-ex, -ez, 1 + ex, -ez, 1 + ex, 1 + ez, -ex, 1 + ez]), 2)); gg.setIndex([0, 1, 2, 0, 2, 3]);
  const ground = new THREE.Mesh(gg, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, uniforms: { uMap: { value: map } }, vertexShader: 'out vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*viewMatrix*vec4(position,1.0); }', fragmentShader: GROUND_FRAG }));
  ground.frustumCulled = false; ground.userData.noShadow = true; pipe.scene.add(ground);

  return {
    mesh, ground, atlas, atlasTex, defs, surface: s, groundTex: map, vertices: nv,
    casters(on) { mesh.material = on ? shadowMat : mainMat; },
    sync,
    setStage(id, stage, o = {}) { const b = zone.breakables[id]; b.stage = stage; if (o.burnt !== undefined) b.burnt = o.burnt; if (o.gone !== undefined) b.gone = o.gone; sync(b); },
    setFlash(id, v) { const p = par[id]; p.w = v; if (inst[id] >= 0) mesh.setColorAt(inst[id], p); },
    // Move or tilt a piece while it falls; pass null to put it back.
    setPose(id, pos, quat) { const b = zone.breakables[id]; if (pos) M.compose(P.copy(pos), Q.copy(quat), ONE); else place(b); mesh.setMatrixAt(inst[id], M); },
  };
}

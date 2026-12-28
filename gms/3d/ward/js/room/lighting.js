import * as THREE from 'three';
import { bake, depthTarget, fitOrtho, renderDepth, shadowMatrix, BOX } from './bake.js';
import { U, patch } from './shading.js';
import { backdropTexture } from './textures.js';

const L_OCC = 20, L_ROOM = 21, L_PLAYER = 22;   // private render layers used while baking
const Q = {
  low:    { N: 96,  depth: 512,  floorPx: 512,  wallPx: 512,  voxel: 0.15, env: 128, key: 1024, set: { shadows: 'low', reflections: false, ao: true } },
  medium: { N: 160, depth: 512,  floorPx: 768,  wallPx: 1024, voxel: 0.12, env: 256, key: 1536, set: { shadows: 'low', reflections: true, ao: true } },
  high:   { N: 256, depth: 1024, floorPx: 1024, wallPx: 1024, voxel: 0.10, env: 256, key: 1536, set: { shadows: 'high', reflections: true, ao: true } },
  ultra:  { N: 448, depth: 1024, floorPx: 1024, wallPx: 1024, voxel: 0.10, env: 256, key: 3072, mirror: true, set: { shadows: 'high', reflections: true, ao: true } },
};

const mats = (m) => Array.isArray(m) ? m : [m];

export function setupLighting({ renderer, scene, room, quality = 'high' }) {
  const opt = Q[quality] || Q.high, set = { ...opt.set };
  const keyDir = new THREE.Vector3(0.30, 1, -0.42).normalize();
  U.wKeyDir.value.copy(keyDir); U.wKeyCol.value.setRGB(1.12, 1.05, 0.94);
  const bg = { first: new THREE.Color('#1b2a2e'), third: backdropTexture() };
  scene.background = bg.first;
  let player = null, plRT = null, plCam = null, env = null, baked = null, keyRT = null;
  const emptyPlayerMap = U.wPlMap.value;
  const plMat = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
  const plMin = new THREE.Vector3(), plMax = new THREE.Vector3(), wp = new THREE.Vector3();

  function applySettings(s = {}) {
    for (const k of ['shadows', 'reflections', 'ao']) if (s[k] !== undefined) set[k] = s[k];
    U.wSet.value.set(set.ao ? 1 : 0, set.reflections ? 1 : 0, { off: 0, low: 1, high: 2 }[set.shadows] ?? 2, U.wSet.value.w);
  }
  applySettings();
  if (opt.mirror) addMirror();

  // Ultra only: a real mirrored view of the room for the floor, blurred through its mip chain.
  function addMirror() {
    const rt = new THREE.WebGLRenderTarget(512, 512, { type: THREE.HalfFloatType, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true });
    const cam = new THREE.PerspectiveCamera(), t = new THREE.Vector3(), r = new THREE.Matrix4(), size = new THREE.Vector2(); let busy = false;
    U.wMirror.value = rt.texture;
    scene.onBeforeRender = (_, __, camera, target) => {
      if (busy || target || !baked || !camera.isPerspectiveCamera || scene.overrideMaterial) return;
      if (!set.reflections || U.wThird.value > 0) { U.wSet.value.w = 0; return; }
      renderer.getDrawingBufferSize(size).multiplyScalar(0.5).floor(); if (rt.width !== size.x || rt.height !== size.y) rt.setSize(size.x, size.y);
      cam.position.setFromMatrixPosition(camera.matrixWorld); r.extractRotation(camera.matrixWorld);
      t.set(0, 0, -1).applyMatrix4(r).add(cam.position); t.y *= -1; cam.up.set(0, 1, 0).applyMatrix4(r); cam.up.y *= -1; cam.position.y *= -1;
      cam.lookAt(t); cam.updateMatrixWorld(); cam.projectionMatrix.copy(camera.projectionMatrix); cam.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
      U.wMirrorM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
      const bgS = scene.background, vis = room.floor.visible;
      busy = true; room.floor.visible = false; scene.background = bg.first; U.wMirror.value = null; U.wSet.value.w = 0;
      renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(null);
      busy = false; room.floor.visible = vis; scene.background = bgS; U.wMirror.value = rt.texture; U.wSet.value.w = 1;
    };
  }

  // Patch materials of anything added to the scene later (e.g. a new NPC).
  function adopt(root, o = {}) {
    root.traverse(m => { if (m.isMesh) for (const x of mats(m.material)) patch(x, o); });
    return root;
  }
  // The character: lit by the baked volume, casts the only dynamic shadow, never baked in.
  function setPlayer(obj) {
    player = obj; obj.userData.dynamic = true; adopt(obj, { player: true });
    obj.traverse(m => { if (m.isMesh) m.layers.enable(L_PLAYER); });
  }

  // Everything that stands still: takes the baked light and, unless see-through, throws shadows. May be called again when something was added.
  function include(o, dyn = false) {
    dyn = dyn || o.userData.dynamic || o.isSkinnedMesh;
      if (o.isMesh) {
        const ms = mats(o.material);
        if (!dyn) for (const m of ms) patch(m);
        o.layers.disable(L_OCC); o.layers.disable(L_ROOM);
        if (!dyn && ms.every(m => !m.transparent && !m.userData.noOcclude)) o.layers.enable(L_OCC);
        if (ms.every(m => m.userData.room)) o.layers.enable(L_ROOM);
      }
      for (const c of o.children) include(c, dyn);
  }

  // compile: called once every material has its light, while the bake still has to run
  async function finalize({ compile = null, turn = null } = {}) {
    const t0 = performance.now(), hidden = [];
    scene.updateMatrixWorld(true);
    for (const g of [...Object.values(room.walls), room.ceiling]) if (!g.visible) { hidden.push(g); g.visible = true; }
    include(scene); await compile?.();

    baked = await bake({ renderer, scene, layer: L_OCC, opt, turn: turn || undefined, sun: { dir: new THREE.Vector3(0.22, 0.62, -1), color: new THREE.Color(1.5, 1.22, 0.82) } });
    U.wFloorLM.value = baked.floor.texture; U.wWallLM.value = baked.wall.texture; U.wVolA.value = baked.volA.texture; U.wVolB.value = baked.volB.texture;

    // static key-light shadow
    const cam = new THREE.OrthographicCamera(); let range = fitOrtho(cam, keyDir, ...BOX);
    const rt = renderer.getRenderTarget();
    keyRT = depthTarget(opt.key); renderer.setRenderTarget(keyRT); renderer.clear(); renderDepth(renderer, scene, cam, L_OCC);
    shadowMatrix(cam, U.wKeyM.value); U.wKeyM.value.elements[14] -= 0.006 / range; U.wKeyMap.value = keyRT.depthTexture; U.wKeyPx.value = 1 / opt.key;

    // reflection probe: the empty room, lit by the bake; box projection in the shader puts it in the right place
    const cube = new THREE.WebGLCubeRenderTarget(opt.env, { type: THREE.HalfFloatType, generateMipmaps: false });
    await compile?.({ target: cube, layer: L_ROOM }); const cc = new THREE.CubeCamera(0.05, 30, cube); cc.position.copy(U.wEnvC.value); cc.layers.set(L_ROOM);
    const glow = new Set(); room.ceiling.traverse(m => { if (m.isMesh) for (const x of mats(m.material)) if (x.name === 'room-glow') glow.add(x); });
    glow.forEach(m => m.color.setScalar(4.5));
    const bgSave = scene.background; scene.environment = null; scene.background = null;
    cc.update(renderer, scene);
    glow.forEach(m => m.color.setScalar(1));
    const pm = new THREE.PMREMGenerator(renderer); env = pm.fromCubemap(cube.texture); pm.dispose(); cube.dispose();
    scene.environment = env.texture; scene.background = bgSave;

    renderer.setRenderTarget(rt);
    hidden.forEach(g => { g.visible = false; });
    api.info = { bakeMs: Math.round(performance.now() - t0), textureMB: +((baked.bytes + opt.key * opt.key * 5 + env.width * env.height * 8) / 1048576 + 6.2).toFixed(1) };
  }

  function update() {
    if (!player || !player.visible || !baked) { U.wPl.value.w = 0; return; }
    player.getWorldPosition(wp); U.wPl.value.set(wp.x, wp.y, wp.z, 1);
    if (set.shadows === 'off') return;
    plRT ||= depthTarget(512); plCam ||= new THREE.OrthographicCamera();
    plMin.set(wp.x - 0.75, 0, wp.z - 0.75); plMax.set(wp.x + 0.75, 2.0, wp.z + 0.75);
    fitOrtho(plCam, keyDir, plMin, plMax);
    const rt = renderer.getRenderTarget(), ov = scene.overrideMaterial, b = scene.background, e = scene.environment;
    plCam.layers.set(L_PLAYER); scene.overrideMaterial = plMat; scene.background = scene.environment = null;
    renderer.setRenderTarget(plRT); renderer.clear(); renderer.render(scene, plCam); renderer.setRenderTarget(rt);
    scene.overrideMaterial = ov; scene.background = b; scene.environment = e;
    shadowMatrix(plCam, U.wPlM.value); U.wPlMap.value = plRT.depthTexture;
  }

  const api = {
    // The twin redraws the key shadow on resume. The player pass runs each frame.
    keyTarget: () => keyRT,
    sleepShadows() { keyRT?.dispose(); plRT?.dispose(); U.wPlMap.value = emptyPlayerMap; U.wPl.value.w = 0; },
    finalize, update, applySettings, adopt, include, setPlayer, supports: ['shadows', 'reflections', 'ao'], settings: set, info: {}, backdrop: bg.third, caster: plMat,
    setView(v) { U.wThird.value = v === 'third' ? 1 : 0; scene.background = bg[v] || bg.first; },
  };
  return api;
}

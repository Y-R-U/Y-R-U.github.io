// Light for the street: the park's (js/places/park/light.js) with this street's colours and bounds. Keep the two alike.
import * as THREE from 'three';
import { U, patch, depthMaterial } from './shading.js';
import { white } from '../bush/shading.js';
import { BOUNDS } from './plan.js';
const SIZE = { low: 1024, medium: 1536, high: 2048, ultra: 4096 };
const m4 = new THREE.Matrix4(), BIAS = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1), v = new THREE.Vector3(), box = new THREE.Box3();
const depthTarget = n => { const t = new THREE.WebGLRenderTarget(n, n, { format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false }); t.depthTexture = new THREE.DepthTexture(n, n, THREE.UnsignedShortType); return t; };
function fit(cam, dir, lo, hi) { cam.position.copy(lo).add(hi).multiplyScalar(0.5).addScaledVector(dir, 60); cam.up.set(0, 1, 0); cam.lookAt(v.copy(lo).add(hi).multiplyScalar(0.5)); cam.updateMatrixWorld(); box.makeEmpty(); for (let i = 0; i < 8; i++) box.expandByPoint(v.set(i & 1 ? hi.x : lo.x, i & 2 ? hi.y : lo.y, i & 4 ? hi.z : lo.z).applyMatrix4(cam.matrixWorldInverse)); cam.left = box.min.x; cam.right = box.max.x; cam.bottom = box.min.y; cam.top = box.max.y; cam.near = -box.max.z; cam.far = -box.min.z; cam.updateProjectionMatrix(); }
export function setupRoadLight({ renderer, scene, built, quality = 'high' }) {
  const n = SIZE[quality] || 2048, set = { shadows: quality === 'low' ? 'low' : 'high', reflections: quality !== 'low', ao: true }, dir = U.bSunDir.value, cam = new THREE.OrthographicCamera(), plCam = new THREE.OrthographicCamera(), solid = depthMaterial(null, false), leafy = depthMaterial(built.atlas, false), people = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false }), wp = new THREE.Vector3(), lo = new THREE.Vector3(), hi = new THREE.Vector3();
  let rt = null, plRt = null, player = null, stale = 0, third = 0, thirdTo = 0; const extra = [];
  scene.background = new THREE.Color('#b9c6cf'); scene.environment = null;
  function applySettings(s = {}) { for (const k in set) if (s[k] !== undefined) set[k] = s[k]; U.bSet.value.set(set.ao ? 1 : 0, set.reflections ? 1 : 0, { off: 0, low: 1, high: 2 }[set.shadows] ?? 2, U.bSet.value.w); }
  applySettings();
  const adopt = (root, o = {}) => { root.traverse(m => { if (m.isMesh) for (const x of [].concat(m.material)) patch(x, o); }); return root; };
  function draw(target, camera, root) { const old = renderer.getRenderTarget(), bg = scene.background, au = renderer.autoClear; scene.background = null; renderer.autoClear = true; renderer.setRenderTarget(target); renderer.clear(); renderer.render(root, camera); renderer.setRenderTarget(old); scene.background = bg; renderer.autoClear = au; }
  // everything that throws a shadow, drawn once from the sun with depth-only copies of its material
  function renderSun() {
    if (!rt) return; const hidden = [], was = []; built.flora.fill(null, true);
    scene.traverse(o => { if (!(o.isMesh || o.isPoints)) { if (o.isGroup && !o.visible && !o.name.startsWith('only:')) { o.visible = true; hidden.push(o); } return; } const s = o.userData.shade, tw = !s && o.parent?.userData.region, f = built.flora.sets.find(q => q.m === o), d = f ? f.depth : s === 'solid' ? solid : s === 'leaf-solid' ? leafy : tw ? (o.material.userData.bush?.leaf ? leafy : solid) : null; was.push([o, o.material, o.visible]); if (d) o.material = d; else o.visible = false; });
    const lm = cam.layers.mask; draw(rt, cam, scene); cam.layers.mask = lm; for (const [o, m, vis] of was) { o.material = m; o.visible = vis; } hidden.forEach(o => { o.visible = false; }); built.flora.stale();
  }
  const api = {
    supports: ['shadows', 'reflections', 'ao'], settings: set, info: {}, applySettings, adopt, get busy() { return !!stale; },
    setPlayer(o) { player = o; o.userData.dynamic = true; adopt(o, { player: true }); o.traverse(m => { if (m.isMesh) m.layers.enable(28); }); },
    // another moving body that should throw a sharp shadow while it is near (the bear)
    addBody(o, { r = 1.5, h = 2.2 } = {}) { o.userData.span = [r, h]; extra.push(o); adopt(o, { player: true }); o.traverse(m => { if (m.isMesh) m.layers.enable(28); }); return () => extra.splice(extra.indexOf(o), 1); },
    include(root) { root.traverse(o => { if (o.isMesh && !o.userData.dynamic) for (const m of [].concat(o.material)) patch(m, { cut: true }); }); },
    async finalize({ compile = null } = {}) {
      const t0 = performance.now(); scene.updateMatrixWorld(true); api.include(scene); await compile?.();
      rt ||= depthTarget(n); fit(cam, dir, lo.set(-BOUNDS.w / 2 - 1, -1, -BOUNDS.d / 2 - 1), hi.set(BOUNDS.w / 2 + 1, 14, BOUNDS.d / 2 + 1)); cam.near -= 30; cam.updateProjectionMatrix(); renderSun();
      U.bSunM.value.multiplyMatrices(BIAS, m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); U.bSunM.value.elements[14] -= 0.05 / (cam.far - cam.near); U.bSunMap.value = rt.depthTexture; U.bSunPx.value = 1 / n; api.info = { bakeMs: Math.round(performance.now() - t0), texel: +((cam.right - cam.left) / n).toFixed(3) };
    },
    // finishLight redraws the sun on resume. The next visible body refreshes its shadow.
    sleepShadows() {
      rt?.dispose(); stale = 1;
      plRt?.dispose(); U.bPlMap.value = white; U.bPl.value.w = 0;
    },
    moved() { stale = 1; }, finishLight() { if (stale) { stale = 0; renderSun(); } }, setView(w) { thirdTo = w === 'third' ? 1 : 0; },
    update(dt, camera, calm = true) {
      U.bTime.value = (U.bTime.value + dt) % 3600; third += (thirdTo - third) * (1 - Math.exp(-dt * 5)); if (third < 0.01) third = 0; U.bSet.value.w = third;
      if (stale && calm) { stale = 0; renderSun(); } if (!player || !rt) return; player.getWorldPosition(wp); U.bEye.value.set(wp.x, wp.y + 1.0, wp.z, 0); U.bPl.value.set(wp.x, wp.y, wp.z, player.visible ? 1 : 0);
      const near = extra.filter(o => o.visible && o.getWorldPosition(v).distanceTo(wp) < 26).sort((a, b) => a.getWorldPosition(v).distanceTo(wp) - b.getWorldPosition(v).distanceTo(wp))[0]; if (set.shadows === 'off' || !player.visible && !near) { U.bPl.value.w = 0; return; }
      plRt ||= depthTarget(512); lo.copy(wp).addScalar(-0.9); hi.copy(wp).addScalar(0.9); hi.y += 1.2; if (near) { near.getWorldPosition(v); const [R, H] = near.userData.span, b = v.distanceTo(wp) < 9 && player.visible; if (!b) { lo.copy(v).addScalar(-R); hi.copy(v).addScalar(R); hi.y = v.y + H + 0.1; } else { lo.min(m4 && new THREE.Vector3(v.x - R, v.y - 0.5, v.z - R)); hi.max(new THREE.Vector3(v.x + R, v.y + H, v.z + R)); } }
      if (!player.visible) U.bPl.value.set(0, -99, 0, 1); fit(plCam, dir, lo, hi); plCam.layers.set(28); const old = scene.overrideMaterial; scene.overrideMaterial = people; draw(plRt, plCam, scene); scene.overrideMaterial = old;
      U.bPlM.value.multiplyMatrices(BIAS, m4.multiplyMatrices(plCam.projectionMatrix, plCam.matrixWorldInverse)); U.bPlM.value.elements[14] -= 0.03 / (plCam.far - plCam.near); U.bPlMap.value = plRt.depthTexture;
    },
    dispose() { U.bLand.value?.dispose?.(); for (const k of ['bLand', 'bSunMap', 'bPlMap']) U[k].value = white; rt?.dispose(); plRt?.dispose(); },
  };
  return api;
}

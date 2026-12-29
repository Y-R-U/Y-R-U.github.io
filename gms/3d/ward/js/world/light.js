// The low sun over a moving scene: a shadow map laid round the car, drawn anew every few metres in three parts so that no frame pays for all of it, and a small sharp one for the car itself.
import * as THREE from 'three';
import { U, patch } from './shading.js';
const SIZE = { low: 1024, medium: 1536, high: 1792, ultra: 3072 }, SPAN = 128, HEIGHT = 15, STEP = 18;
const target = n => { const t = new THREE.WebGLRenderTarget(n, n, { format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false }); t.depthTexture = new THREE.DepthTexture(n, n, THREE.UnsignedShortType); return t; };
const BIAS = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1), m4 = new THREE.Matrix4(), v = new THREE.Vector3();
export function createSun({ renderer, quality, town, casters }) {
  const n = SIZE[quality] || 2048, dir = U.bSunDir.value, scene = new THREE.Scene(), pair = [target(n), target(n)], cam = new THREE.OrthographicCamera(), small = target(quality === 'low' ? 512 : 1024), own = new THREE.OrthographicCamera(), box = new THREE.Scene(), plain = new THREE.MeshBasicMaterial(), at = { x: 1e9, z: 1e9 }, parts = [town.casters.hard, town.casters.cut, town.casters.many]; for (const p of parts) scene.add(p); scene.add(casters.still); if (casters.own) box.add(casters.own); let step = -1, back = 0, on = true;
  scene.matrixWorldAutoUpdate = true;
  function lay(c, x, y, z, w, h, deep, near) { c.position.set(x, y, z).addScaledVector(dir, deep); c.up.set(0, 1, 0); c.lookAt(v.set(x, y, z)); c.left = -w / 2; c.right = w / 2; c.bottom = -h / 2; c.top = h / 2; c.near = 0; c.far = deep + near; c.updateProjectionMatrix(); c.updateMatrixWorld(); }
  const matrix = (to, c, bias) => { to.multiplyMatrices(BIAS, m4.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); to.elements[14] -= bias / (c.far - c.near); };
  function draw(rt, s, c, clear) { const was = renderer.getRenderTarget(), auto = renderer.autoClear; renderer.autoClear = false; renderer.setRenderTarget(rt); if (clear) renderer.clear(); renderer.render(s, c); renderer.setRenderTarget(was); renderer.autoClear = auto; }
  function begin(x, z, y) { at.x = x; at.z = z; at.y = y; const s = Math.max(0.3, dir.y); lay(cam, x, y + 3, z, SPAN, SPAN * s + HEIGHT, 150, 110); const w = SPAN / n; void w; town.shade(x, z, SPAN * 0.95); casters.fill(x, z, SPAN * 0.8); step = 0; }
  function slice() { parts.forEach((p, i) => { p.visible = i === step; }); casters.still.visible = step === 2; draw(pair[back], scene, cam, step === 0); if (++step < 3) return; step = -1; matrix(U.bSunM.value, cam, 0.12); U.bSunMap.value = pair[back].depthTexture; U.bSunPx.value = 1 / n; back = 1 - back; }
  return {
    get busy() { return step >= 0; }, drew: false, at, set on(k) { on = k; },
    now(x, z, y) { begin(x, z, y); while (step >= 0) slice(); },
    update(x, z, y) { this.drew = step >= 0; if (!on) return; if (step >= 0) slice(); else if (Math.hypot(x - at.x, z - at.z) > STEP) { this.drew = true; begin(x, z, y); slice(); } },
    // the car's own: r = half of what it covers
    car(x, y, z, show = true) { U.bPl.value.set(x, y - 50, z, show && on ? 1 : 0); if (!show || !on) return; lay(own, x, y + 0.7, z, 5.8, 5.2, 14, 9); draw(small, box, own, true); matrix(U.bPlM.value, own, 0.035); U.bPlMap.value = small.depthTexture; },
    // somebody on foot: the parts of `root` on layer 28, drawn sharp. Only while he is seen
    body(root, x, y, z, show) { U.bPl.value.set(x, y, z, show && on ? 1 : 0); if (!show || !on) return; lay(own, x, y + 0.9, z, 2.3, 2.7, 8, 5); own.layers.set(28); const was = root.overrideMaterial, bg = root.background; root.overrideMaterial = plain; root.background = null; draw(small, root, own, true); root.overrideMaterial = was; root.background = bg; matrix(U.bPlM.value, own, 0.03); U.bPlMap.value = small.depthTexture; },
    dispose() { plain.dispose(); for (const t of [...pair, small]) { t.depthTexture.dispose(); t.dispose(); } }, patch,
  };
}

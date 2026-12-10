import * as THREE from 'three';

// H4: dialogue portraits for humans in their own bodies (Sandbox). The live NPC is lifted into a small studio scene for
// one frame, drawn into a corner of the main canvas (like bust.js), copied to a jpeg and cached per key. Lazy: only on talk.
const _h = new THREE.Vector3(), _f = new THREE.Vector3(), _u = new THREE.Vector3(), _p = new THREE.Vector3();
const W = 192, H = 240;

function backdrop(warm) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 80;
  const g = c.getContext('2d');
  const [a, b] = warm ? ['rgba(255,170,90,.55)', '#1a0f0a'] : ['rgba(150,200,220,.45)', '#0a1216'];
  g.fillStyle = b; g.fillRect(0, 0, 64, 80);
  const r = g.createRadialGradient(30, 28, 2, 32, 34, 48); r.addColorStop(0, a); r.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 80);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createFaceCam(world) {
  const cache = new Map();
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(20, W / H, 0.05, 20);
  const key = new THREE.DirectionalLight(0xffffff, 2.2), fill = new THREE.HemisphereLight(0xffffff, 0x404040, 0.9), rim = new THREE.DirectionalLight(0xffffff, 1.6);
  scene.add(key, key.target, fill, rim, rim.target);
  const bgs = { warm: backdrop(true), cold: backdrop(false) };
  const out = document.createElement('canvas'); out.width = W; out.height = H;
  const g2 = out.getContext('2d');

  function shoot(id, h, { lying = false, cold = false } = {}) {
    if (cache.has(id)) return cache.get(id);
    const r = world.renderer, buf = r.getDrawingBufferSize(new THREE.Vector2());
    if (!h?.object || buf.x < W || buf.y < H) return null;
    const parent = h.object.parent, vis = h.object.visible;
    try {
      h.object.visible = true;
      h.update(0);
      scene.add(h.object); h.object.updateMatrixWorld(true);
      h.bones.head.getWorldPosition(_h);
      const yaw = h.object.rotation.y;
      if (lying) {
        _p.copy(h.bones.foot_l.getWorldPosition(_p)); _u.subVectors(_h, _p).setY(0).normalize();
        _f.set(0, 1, 0);
      } else { _f.set(Math.sin(yaw), 0, Math.cos(yaw)); _u.set(0, 1, 0); }
      const c = _h.clone().addScaledVector(_u, 0.06).addScaledVector(_f, 0.04);
      const dist = 0.2 / Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
      const side = new THREE.Vector3().crossVectors(_u, _f).normalize();
      cam.up.copy(_u);
      const slump = lying ? 0 : Math.max(0, -(h.state?.posture || 0)) * (/sit/.test(h.anim?.cur || '') ? 0.5 : 0.25);
      cam.position.copy(c).addScaledVector(_f, dist).addScaledVector(side, dist * 0.18).addScaledVector(_u, -dist * slump);
      cam.lookAt(c);
      key.position.copy(c).addScaledVector(_f, 2).addScaledVector(side, 1.4).addScaledVector(_u, 1.6); key.target.position.copy(c);
      rim.position.copy(c).addScaledVector(_f, -2).addScaledVector(side, -1.5).addScaledVector(_u, 1); rim.target.position.copy(c);
      key.color.set(cold ? 0xdfeaff : 0xffe6cc); key.intensity = cold ? 1.9 : 2.3;
      rim.color.set(cold ? 0x8fd6ff : 0xffa860);
      fill.color.set(cold ? 0xcfe2ff : 0xfff0e0); fill.groundColor.set(cold ? 0x30363c : 0x4a3428);
      scene.background = cold ? bgs.cold : bgs.warm;
      scene.environment = world.scene.environment;
      const vp = new THREE.Vector4(), sc = new THREE.Vector4(), rp = r.getPixelRatio();
      r.getViewport(vp); r.getScissor(sc);
      const scT = r.getScissorTest(), ac = r.autoClear, rt = r.getRenderTarget();
      r.setRenderTarget(null);
      r.setViewport(0, 0, W / rp, H / rp); r.setScissor(0, 0, W / rp, H / rp); r.setScissorTest(true); r.autoClear = true;
      r.render(scene, cam);
      g2.clearRect(0, 0, W, H);
      g2.drawImage(r.domElement, 0, buf.y - H, W, H, 0, 0, W, H);
      r.setScissorTest(scT); r.setScissor(sc); r.setViewport(vp); r.autoClear = ac; r.setRenderTarget(rt);
      const url = out.toDataURL('image/jpeg', 0.86);
      cache.set(id, url);
      return url;
    } catch (e) { console.warn('[face]', e); return null; } finally { h.object.visible = vis; if (parent) parent.add(h.object); else h.object.removeFromParent(); }
  }

  // paper note portrait, no model
  function note() {
    if (cache.has('#note')) return cache.get('#note');
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    g.fillStyle = '#16120e'; g.fillRect(0, 0, W, H);
    g.save(); g.translate(W / 2, H / 2); g.rotate(-0.12);
    g.fillStyle = '#efe6d0'; g.fillRect(-62, -78, 124, 156);
    g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(-62, -4, 124, 3);
    g.strokeStyle = '#3b2f26'; g.lineWidth = 2;
    for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(-48, -56 + i * 16); g.bezierCurveTo(-20, -60 + i * 16, 10, -52 + i * 16, 40 - (i % 3) * 14, -56 + i * 16); g.stroke(); }
    g.restore();
    const url = c.toDataURL('image/jpeg', 0.86);
    cache.set('#note', url);
    return url;
  }

  return { shoot, note, forget: (id) => cache.delete(id), cache, dispose() { bgs.warm.dispose(); bgs.cold.dispose(); cache.clear(); } };
}

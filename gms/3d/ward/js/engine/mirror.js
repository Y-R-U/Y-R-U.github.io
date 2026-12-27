import * as THREE from 'three';

// Real reflection for the wall mirror over the sink. First person only, and only while the player is close and looking at it.
// The virtual eye sits behind the glass and its frustum is cut exactly to the glass, so the near plane also clips the wall away.
const FAR = 4.6, FADE = 1, RES = { low: 256, medium: 384, high: 512, ultra: 768 };

export function createMirror({ renderer, scene, player, rig, quality }, { x, y, z, w, h }) {
  const height = RES[quality] || RES.high;
  const rt = new THREE.WebGLRenderTarget(Math.round(height * w / h), height, { type: THREE.HalfFloatType, samples: 4 });
  const geo = new THREE.PlaneGeometry(w, h), uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));        // the glass faces -z, so its u axis runs backwards
  const quad = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: rt.texture, color: 0xe9f1ef, transparent: true }));
  quad.position.set(x, y, z); quad.rotation.y = Math.PI; quad.visible = false; quad.name = 'mirror'; scene.add(quad);
  quad.updateMatrixWorld();
  const cam = new THREE.PerspectiveCamera(), eye = new THREE.Vector3(), frustum = new THREE.Frustum(), m = new THREE.Matrix4();

  function capture(e) {
    const d = z - e.z;
    cam.position.set(e.x, e.y, z + d); cam.updateMatrixWorld();
    cam.projectionMatrix.makePerspective(x - w / 2 - e.x, x + w / 2 - e.x, y + h / 2 - e.y, y - h / 2 - e.y, d, d + 14);
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    const body = player.character.object, turn = body.rotation.y;
    player.character.setOpacity(1); body.rotation.y = rig.yaw + Math.PI;
    renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(null);
    player.character.setOpacity(0); body.rotation.y = turn;
  }
  return {
    enabled: true, target: rt, quad, dispose() { rig.camera.userData.glass = false; rt.dispose(); geo.dispose(); quad.material.dispose(); quad.removeFromParent(); },
    update(camera) {
      quad.visible = camera.userData.glass = false;
      if (!this.enabled || rig.blend > 0) return;
      camera.updateMatrixWorld(); eye.setFromMatrixPosition(camera.matrixWorld);
      const dist = eye.distanceTo(quad.position);
      if (z - eye.z < 0.05 || dist > FAR) return;
      frustum.setFromProjectionMatrix(m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      if (!frustum.intersectsObject(quad)) return;
      capture(eye);
      quad.material.opacity = Math.min(1, (FAR - dist) / FADE); quad.visible = camera.userData.glass = true;      // whoever stands behind the player is seen too
    },
  };
}

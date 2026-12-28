import * as THREE from 'three';

// During the initial bake the scene is stationary. Submit just the casters
// for this room, once per direction, without visiting the player, lights,
// inactive worlds and every other room again. Never reparent live objects.
export function bakeScene(scene, layers, lo, hi) {
  if (new URLSearchParams(globalThis.location?.search).get('bake') === 'full') return scene;
  const batch = new THREE.Scene(), mask = new THREE.Layers();
  mask.disableAll();
  for (const l of layers) mask.enable(l);
  const clip = lo && new THREE.Box3(lo,hi), bounds = new THREE.Box3();
  batch.matrixWorldAutoUpdate = false;
  scene.updateMatrixWorld(true);
  scene.traverseVisible(o => {
    if (!o.isMesh || !o.layers.test(mask)) return;
    if (clip && !o.isInstancedMesh && !o.isSkinnedMesh && !o.geometry.isInstancedBufferGeometry) {
      // Damage can move vertices beyond the original geometry bounds.
      bounds.setFromBufferAttribute(o.geometry.attributes.position).applyMatrix4(o.matrixWorld);
      if (!clip.intersectsBox(bounds)) return;
    }
    batch.children.push(o.children.length ? Object.create(o,{children:{value:[]}}) : o);
  });
  return batch;
}

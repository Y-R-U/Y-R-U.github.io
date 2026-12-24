// A soft round shadow for whoever stands on it.
import * as THREE from 'three';
export function createBlobShadow() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(20,30,34,.62)'); r.addColorStop(0.45, 'rgba(20,30,34,.34)'); r.addColorStop(1, 'rgba(20,30,34,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 1.05).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, toneMapped: false }));
  m.renderOrder = 5; m.name = 'playerShadow';
  return m;
}

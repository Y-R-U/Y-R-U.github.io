// The room batches dozens of signs into one mesh. Check the actual printed faces
// after batching so a fallen monitor, moving drawer or loose book follows its text.
import * as THREE from 'three';
import { textureMode, setLabelDetail, resetLabels } from '../../props/textures.js';

const NEAR = 2, FAR = 2.4, CHECK_MS = 100, RELEASE_MS = 600;

export function readableLabels(names = ['print', 'board', 'screen'], change = setLabelDetail, reset = resetLabels) {
  const groups = names.map(name => ({ name, meshes: [], fine: false, lastSeen: -Infinity }));
  const eye = new THREE.Vector3(), point = new THREE.Vector3(), tri = new THREE.Triangle();
  const box = new THREE.Box3(), view = new THREE.Frustum(), pv = new THREE.Matrix4();
  const debug = new URLSearchParams(globalThis.location?.search).get('propTextures') === 'debug';
  let nextCheck = 0, badge = null;

  function report() {
    if (!badge) {
      badge = document.createElement('output');
      badge.style.cssText = 'position:fixed;top:6px;left:50%;transform:translateX(-50%);z-index:9999;pointer-events:none;background:#092e30dc;color:white;border-radius:7px;padding:5px 9px;font:11px system-ui;white-space:nowrap';
      document.body.append(badge);
    }
    const names = groups.filter(g => g.fine).map(g => g.name);
    badge.textContent = names.length ? 'Fine · ' + names.join(' + ') : 'All Lite';
  }

  function collect(scene) {
    if (textureMode !== 'auto') return;
    scene.traverse(o => {
      if (!o.isMesh) return;
      const group = groups.find(g => g.name === o.material.name);
      if (group) group.meshes.push(o);
    });
  }

  function nearby(mesh, range, screen) {
    for (let p = mesh; p; p = p.parent) if (!p.visible) return false;
    const { attributes: { position, uv }, index, drawRange } = mesh.geometry;
    const end = Math.min(index.count, drawRange.start + drawRange.count);
    for (let i = drawRange.start; i < end; i += 3) {
      const a = index.getX(i), b = index.getX(i+1), c = index.getX(i+2);
      // Skip the tiny solid-colour atlas cells for LEDs and light strips.
      if (screen) {
        const width = Math.max(uv.getX(a),uv.getX(b),uv.getX(c)) - Math.min(uv.getX(a),uv.getX(b),uv.getX(c));
        if (width < 10 / 1024) continue;
      }
      tri.setFromAttributeAndIndices(position, a, b, c);
      tri.a.applyMatrix4(mesh.matrixWorld);
      tri.b.applyMatrix4(mesh.matrixWorld);
      tri.c.applyMatrix4(mesh.matrixWorld);
      if (!tri.isFrontFacing(point.subVectors(tri.a, eye))) continue;
      tri.closestPointToPoint(eye, point);
      if (point.distanceToSquared(eye) > range * range) continue;
      box.makeEmpty().expandByPoint(tri.a).expandByPoint(tri.b).expandByPoint(tri.c);
      if (view.intersectsBox(box)) return true;
    }
    return false;
  }

  function update(camera, now = performance.now()) {
    if (textureMode !== 'auto' || now < nextCheck) return;
    nextCheck = now + CHECK_MS;
    eye.setFromMatrixPosition(camera.matrixWorld);
    view.setFromProjectionMatrix(pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    let changed = false;
    for (const g of groups) {
      if (g.meshes.some(m => nearby(m, g.fine ? FAR : NEAR, g.name === 'screen'))) g.lastSeen = now;
      const fine = now - g.lastSeen < RELEASE_MS;
      if (fine === g.fine) continue;
      change(g.name, fine, g.meshes);
      g.fine = fine;
      changed = true;
    }
    if (debug && (changed || !badge)) report();
  }

  function sleep() {
    badge?.remove(); badge = null;
    nextCheck = 0;
    reset(groups);
    for (const g of groups) { g.fine = false; g.lastSeen = -Infinity; }
  }
  function dispose() {
    sleep();
    for (const g of groups) g.meshes.length = 0;
  }
  return { collect, update, sleep, dispose, groups };
}

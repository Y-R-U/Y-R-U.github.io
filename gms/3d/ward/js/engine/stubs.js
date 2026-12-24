// Development stand-ins, reachable only with ?stub=1 (missing modules) or ?stub=all.
import * as THREE from 'three';
import { ROOM } from '../layout.js';
const grey = new THREE.MeshStandardMaterial({ color: 0xc9d0cf, roughness: 0.8 }), dark = new THREE.MeshStandardMaterial({ color: 0x8fa3a2, roughness: 0.8 });
const box = (w, h, d, x, y, z, m = grey) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; return b; };
export function buildRoom() {
  const { w, d, h, wall: t } = ROOM, group = new THREE.Group(), walls = {};
  const mk = (...a) => { const g = new THREE.Group(); g.add(box(...a)); group.add(g); return g; };
  walls.n = mk(w + 2 * t, h, t, 0, h / 2, -d / 2 - t / 2); walls.s = mk(w + 2 * t, h, t, 0, h / 2, d / 2 + t / 2);
  walls.w = mk(t, h, d, -w / 2 - t / 2, h / 2, 0); walls.e = mk(t, h, d, w / 2 + t / 2, h / 2, 0);
  const ceiling = mk(w, t, d, 0, h + t / 2, 0); group.add(box(w, 0.1, d, 0, -0.05, 0, dark));
  return { group, walls, ceiling, colliders: [] };
}
export function setupLighting({ scene }) {
  scene.background = new THREE.Color(0xdfe7e6);
  const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(2, 6, 3); scene.add(new THREE.HemisphereLight(0xffffff, 0x9aa8a6, 1.6), sun);
  return { async finalize() {}, setView() {}, update() {} };
}
const SIZE = { bed: [1, 0.9, 2.15], cabinet: [0.48, 0.85, 0.45], ivstand: [0.5, 2, 0.5], overbed: [0.85, 0.9, 0.45], armchair: [0.7, 1.1, 0.75], bins: [0.6, 0.7, 0.4],
  obs_trolley: [0.7, 1, 0.5], wheelchair: [0.65, 0.95, 0.95], plant: [0.45, 1.5, 0.45], sidetable: [0.55, 0.6, 0.5], sink: [0.55, 0.3, 0.45], headwall: [2.2, 0.35, 0.1], radiator: [4, 0.6, 0.12] };
const WALL_Y = { radiator: 0.4, sink: 0.85, tv: 3, clock: 3, headwall: 1.5, monitor: 1.5, glovebox: 1.5, whiteboard: 1.5 };
export function buildProp(type) {
  const object = new THREE.Group();
  if (type === 'curtain') {
    const track = new THREE.Group(), cloth = new THREE.Group(); track.name = 'track'; cloth.name = 'cloth';
    track.add(box(0.04, 0.04, 2.3, -1.3, 2.35, 1.2), box(2.8, 0.04, 0.04, 0, 2.35, 2.35), box(0.02, 1.85, 0.02, -1.3, 3.27, 2.3)); cloth.add(box(0.12, 1.9, 0.6, -1.3, 1.3, 0.5, dark)); object.add(track, cloth);
    return { object, colliders: [] };
  }
  const [w, h, d] = SIZE[type] || [0.6, 0.45, 0.08], y = WALL_Y[type];
  object.add(box(w, h, d, 0, y || h / 2, y ? d / 2 : 0));
  return { object, colliders: y && type !== 'sink' && type !== 'radiator' ? [] : [{ x: 0, z: y ? d / 2 : 0, w, d }] };
}

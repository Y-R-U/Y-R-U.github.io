import * as THREE from 'three';
import { roomMaterials } from './materials.js';
import { buildShell } from './shell.js';

export { setupLighting } from './lighting.js';

export function buildRoom() {
  const materials = roomMaterials(), s = buildShell(materials);
  const group = new THREE.Group(); group.name = 'room';
  group.add(s.floor, s.ceiling, ...Object.values(s.walls));
  return { group, walls: s.walls, ceiling: s.ceiling, colliders: s.colliders, floor: s.floor, materials };
}

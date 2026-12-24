import * as THREE from 'three';
import { setDetail } from './geo.js';
import { setSharpness } from './textures.js';
import { toMeshes } from './kit.js';
import { bed } from './bed.js';
import { props as bayside } from './bayside.js';
import { props as roomside } from './roomside.js';

const BUILD = { bed, ...bayside, ...roomside };
export const PROP_TYPES = Object.keys(BUILD);
const DETAIL = { low: 0.5, medium: 0.75, high: 1, ultra: 1.4 };

// { object, colliders } in the local frame documented in layout.js. Set quality before the first call: atlases are built once.
export function buildProp(type, { variant = 1, quality = 'high' } = {}) {
  if (!BUILD[type]) throw new Error('unknown prop ' + type);
  setDetail(DETAIL[quality] ?? 1); setSharpness(quality === 'ultra' ? 2 : 1);
  const r = BUILD[type](variant), object = new THREE.Group(); object.name = type;
  if (r.interactive) object.userData.interactive = r.interactive;
  if (r.children) for (const [n, b] of Object.entries(r.children)) { const g = new THREE.Group(); g.name = n; object.add(toMeshes(b, g)); }
  else toMeshes(r.baked, object);
  return { object, colliders: r.colliders.map(c => ({ ...c })) };
}

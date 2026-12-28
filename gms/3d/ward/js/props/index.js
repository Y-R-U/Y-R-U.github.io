import * as THREE from 'three';
import { setDetail, detail, COMPACT_DETAIL } from './geo.js';
import { setSharpness } from './textures.js';
import { toMeshes } from './kit.js';
import { compactBed } from './compact-bed.js';
import { bed } from './bed.js';
import { props as bayside } from './bayside.js';
import { props as roomside } from './roomside.js';

const BUILD = { bed, ...bayside, ...roomside };
export const PROP_TYPES = Object.keys(BUILD);
const COMPACT = new Set(['bed', 'wheelchair', 'headwall', 'armchair', 'cabinet', 'ivstand', 'monitor', 'overbed', 'curtain', 'sink', 'obs_trolley', 'bins', 'glovebox', 'whiteboard', 'tv', 'clock', 'radiator', 'plant', 'sidetable']);
const useOriginals = new URLSearchParams(globalThis.location?.search).get('props') === 'original';
const DETAIL = { low: 0.5, medium: 0.75, high: 1, ultra: 1.4 };

// { object, colliders } in the local frame documented in layout.js. Set quality before the first call: atlases are built once.
export function buildProp(type, { variant = 1, quality = 'high', original = useOriginals } = {}) {
  if (!BUILD[type]) throw new Error('unknown prop ' + type);
  const lite = !original && COMPACT.has(type);
  const previous = detail();
  setSharpness(quality === 'ultra' ? 2 : 1);
  // Scope detail to the synchronous build. Damage extras and other places also use geo.js.
  let r;
  try {
    setDetail(lite ? (type === 'bed' ? 1 : COMPACT_DETAIL) : DETAIL[quality] ?? 1);
    r = (lite && type === 'bed' ? compactBed : BUILD[type])(variant);
  } finally { setDetail(previous); }
  const object = new THREE.Group(); object.name = type;
  if (r.interactive) object.userData.interactive = r.interactive;
  if (r.children) for (const [n, b] of Object.entries(r.children)) { const g = new THREE.Group(); g.name = n; object.add(toMeshes(b, g)); }
  else toMeshes(r.baked, object);
  return { object, colliders: r.colliders.map(c => ({ ...c })) };
}

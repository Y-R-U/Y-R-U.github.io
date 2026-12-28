import * as THREE from 'three';

// The same deterministic tree shapes and grass seeds are used on both sides of
// the street. Each scene still owns its materials and moving instance lists.
const shapes = new Map();
export function streetTree(kind, grow) {
  if (!shapes.has(kind)) shapes.set(kind, grow(kind));
  return shapes.get(kind);
}

const lawns = new Map();
export function grassGeometry(thick, rng) {
  if (lawns.has(thick)) return lawns.get(thick);
  // One triangle per blade. Only the outer ring uses fewer, broader blades.
  const R = rng(66), far = thick >= 1 ? 1 : 0.65;
  const rings = [[7, Math.round(13000 * thick), 0.0052, 0.046],
    [21, Math.round(17000 * thick * far), 0.011 / far, 0.055]];
  const count = rings[0][1] + rings[1][1];
  const seeds = new Float32Array(count * 2), blades = new Float32Array(count * 4);
  let j = 0;
  for (const [L, n, w, h] of rings) for (let i = 0; i < n; i++, j++) {
    seeds[j*2] = R(); seeds[j*2+1] = R();
    const a = R() * 2 * Math.PI, t = R(), lean = 0.35 + 0.75 * R();
    blades[j*4] = a; blades[j*4+1] = t * 10 + Math.min(0.99, lean / 2);
    blades[j*4+2] = w * (0.8 + 0.5 * t);
    blades[j*4+3] = h * (0.6 + 0.7 * t) + L * 10;
  }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([0,0,0,0,1,0,0,2,0],3));
  g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds,2));
  g.setAttribute('aB', new THREE.InstancedBufferAttribute(blades,4));
  g.instanceCount = count;
  lawns.set(thick, g);
  return g;
}

// Three interprets a zero length upload as "to the end" on WebGL2.
export function sendInstances(s) {
  s.g.instanceCount = s.n;
  s.m.visible = s.n > 0;
  if (!s.n) return;
  for (const q of [s.a,s.b]) {
    q.clearUpdateRanges();
    q.addUpdateRange(0, s.n * 4);
    q.needsUpdate = true;
  }
}

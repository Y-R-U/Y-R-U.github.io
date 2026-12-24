// Small things far away are left out: each big mesh has shorter lists of triangles for further off. What waits folded up to nothing until something breaks stays in all of them.
import { THREE } from './kit.js';
const LEVELS = [[2.6, 0.034], [6.5, 0.068], [13, 0.130]];       // from this many metres on, no edge shorter than this
export function createThin() {
  const all = [], box = new THREE.Box3();
  return {
    async add(mesh, turn) {
      const g = mesh.geometry, P = g.attributes.position.array, ix = g.index.array, n = ix.length; if (n < 4500) return; const size = new Float32Array(n / 3);
      for (let i = 0; i < n; i += 3) { let e = 0; for (let j = 0; j < 3; j++) { const a = ix[i + j] * 3, b = ix[i + (j + 1) % 3] * 3, d = (P[a] - P[b]) ** 2 + (P[a + 1] - P[b + 1]) ** 2 + (P[a + 2] - P[b + 2]) ** 2; if (d > e) e = d; } size[i / 3] = e < 1e-6 ? 9 : e; }
      await turn(); const lists = [g.index]; for (const [, k] of LEVELS) { let c = 0; for (let i = 0; i < size.length; i++) if (size[i] > k * k) c++; const to = new ix.constructor(c * 3); let o = 0; for (let i = 0; i < size.length; i++) if (size[i] > k * k) { to[o++] = ix[i * 3]; to[o++] = ix[i * 3 + 1]; to[o++] = ix[i * 3 + 2]; } lists.push(new THREE.BufferAttribute(to, 1)); await turn(); }
      g.computeBoundingBox(); g.userData.lists = lists; all.push({ g, lists, box: g.boundingBox.clone() });
    },
    update(camera, k = 1) { for (const t of all) { const d = t.box.distanceToPoint(camera.position) * k; let i = 0; while (i < 3 && d > LEVELS[i][0]) i++; if (t.g.index !== t.lists[i]) t.g.setIndex(t.lists[i]); } },
    whole() { for (const t of all) t.g.setIndex(t.lists[0]); }, all,
  };
}

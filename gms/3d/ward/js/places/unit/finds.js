// A bowl of eggs by the henhouse, a tomato worth picking, and one piece of a jigsaw where nobody has looked. Made after the picture has opened.
import * as THREE from 'three';
import { ball, lathe, tube, plate, rect, xf, merge } from '../../props/geo.js';
import { PKit, mat } from '../kit.js';
import { land } from '../../engine/land.js';
const mesh = f => { const k = new PKit(); f(k); const g = new THREE.Group(); for (const [m, l] of Object.entries(k.root)) { const o = new THREE.Mesh(merge(l), mat(m)); o.name = m; g.add(o); } return g; };
export const NEST = { x: 7.33, z: 3.45 }, VINE = { x: 8.3, z: 9.2 }, PIECE = { x: -8.62, z: -10.35 }, TABLE = { x: -3.05, z: -3.4 };
export function createFinds({ eggs = 3, found = 0 } = {}) {
  const group = new THREE.Group(); group.name = 'finds'; const bowl = new THREE.Group(), shape = mesh(k => { k.wood(lathe([[0.05, 0], [0.085, 0.02], [0.098, 0.05], [0.092, 0.05], [0.08, 0.026], [0, 0.012]], 18), '#b98d55'); k.matte(xf(ball(0.075, 0.012, 0.075, 12), [0, 0.022, 0]), '#d9b95c'); }); bowl.add(shape);
  const list = [0, 1, 2].map(i => { const e = mesh(k => { const a = i * 2.1 + 0.4, white = i === 2; k.gloss(xf(ball(0.021, 0.021, 0.028, 12), [Math.sin(a) * 0.032, 0.046, Math.cos(a) * 0.032], [0.3, a, 0.4]), white ? '#f2ece0' : ['#c99669', '#d8ab80'][i]); }); bowl.add(e); return e; }); bowl.position.set(NEST.x - 0.02, land.at(NEST.x, NEST.z) + 0.768, NEST.z + 0.05); bowl.rotation.z = 0.12;
  const vine = mesh(k => { const R = [[0, 0, 0, 0.036], [0.06, -0.03, 0.05, 0.031], [-0.05, -0.05, 0.06, 0.033], [0.02, -0.09, 0.02, 0.028]]; for (const [x, y, z, r] of R) { k.gloss(xf(ball(r, r * 0.9, r, 12), [x, y, z]), y < -0.08 ? '#c98f3a' : '#c23a26'); k.matte(xf(ball(r * 0.5, 0.004, r * 0.5, 6), [x, y + r * 0.88, z]), '#4c7a35'); } k.matte(tube([[0, 0.05, 0], [0.01, 0.12, -0.03], [-0.02, 0.24, -0.08]], 0.005, { radial: 5 }), '#4c7a35'); }); vine.position.set(VINE.x - 0.16, land.at(VINE.x, VINE.z) + 1.24, VINE.z);
  const piece = mesh(k => { k.matte(plate(rect(0.044, 0.036, 0.004), 0.005, 0.001), '#7fb0cf', null, [-Math.PI / 2, 0, 0]); k.matte(xf(ball(0.0095, 0.003, 0.0095, 8), [0.026, 0.0025, 0]), '#7fb0cf'); k.matte(xf(ball(0.0095, 0.003, 0.0095, 8), [0, 0.0025, 0.022]), '#8dbbd6'); k.matte(xf(ball(0.012, 0.0012, 0.006, 8), [-0.008, 0.0055, -0.006]), '#f0f3f2'); }); piece.position.set(PIECE.x, 0.004, PIECE.z); piece.rotation.y = 0.7;
  group.add(bowl, vine, piece); const api = {
    group, bowl, vine, piece, eggs(n) { list.forEach((e, i) => { e.visible = !!(n & 1 << i); }); },
    // 0 it lies there, 1 in the hero's pocket, 2 where it belongs
    piecework(n) { piece.visible = n !== 1; if (n > 1) { piece.position.set(TABLE.x + 0.112, 0.4285, TABLE.z - 0.006); piece.rotation.y = 0.35; piece.scale.setScalar(0.8); } },
    dispose() { group.traverse(o => o.geometry?.dispose()); },
  }; api.eggs(eggs); api.piecework(found); return api;
}

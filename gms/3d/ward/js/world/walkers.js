// A few people on the footpaths, light ones: they walk the whole time, one waits for the bus.
import * as THREE from 'three';
import { makePerson } from '../people/index.js';
import { ROADS, EDGE, heightAt } from './map.js';
import { patch } from './shading.js';
const { sin, atan2, hypot } = Math;
// road, side, metres along at the start of the ride, metres a second (minus = the other way), who
const WHO = [
  ['jubilee', 1, 332, 0, { sex: 'woman', outfit: 'visitor', seed: 12, skin: 'light', hair: 'ponytail01', hairColor: 'white', age: 'old', top: '#b86a5a' }],
  ['jubilee', 1, 418, -1.15, { sex: 'man', outfit: 'visitor', seed: 21, skin: 'medium', hair: 'short02', hairColor: 'grey', age: 'old', top: '#5a6f8f', legs: '#26303f' }],
  ['banksia', -1, 150, 1.25, { sex: 'woman', outfit: 'visitor', seed: 9, skin: 'light', hair: 'ponytail01', hairColor: 'auburn', top: '#d8b04a', legs: '#3a3f45' }],
];
export async function createWalkers({ quality, turn, adopt }) {
  const group = new THREE.Group(), list = []; group.name = 'walkers';
  for (const [road, side, s, v, who] of WHO) { const { person } = await makePerson('blend', { ...who, quality, turn }, false); await turn(true); person.object.traverse(m => { if (m.isMesh) { m.castShadow = false; for (const x of [].concat(m.material)) patch(x, { key: 'street' }); } }); adopt?.(person.object); person.lite?.show(2); person.object.visible = false; group.add(person.object); list.push({ person, road, side, s, v }); }
  return { group, list,
    update(dt, t, camera) { for (const w of list) { const R = ROADS[w.road], L = R.line, s = w.s + w.v * t, p = L.at(Math.max(0, Math.min(L.len - 0.01, s)), w.side * (R.hw + (w.v ? (EDGE.verge + EDGE.path) / 2 + (w.road === 'jubilee' && w.side > 0 && s > 330 && s < 450 ? 0.1 : 0) : 1.5))), o = w.person.object, d = hypot(p.x - camera.position.x, p.z - camera.position.z); o.visible = d < 120 && s > 0 && s < L.len; if (!o.visible) continue; o.position.set(p.x, heightAt(p.x, p.z) + 0.045, p.z); o.rotation.y = w.v ? atan2(p.tx * w.v, p.tz * w.v) : atan2(-p.tz * w.side, p.tx * w.side) + 0.5 * sin(t * 0.3); w.person.update(dt, Math.abs(w.v)); } },
    dispose() { for (const w of list) w.person.dispose?.(); group.removeFromParent(); } };
}

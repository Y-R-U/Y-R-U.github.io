import * as THREE from 'three';
import { hash, unpack } from '../../engine/keep.js';
import { G, boxFaces, boxRadiance, solveBox } from './bake.js';

// Which light each room gets: its windows and lamps, the sun patches they let in, and whatever comes through open doors from next door
export function roomLight(place) {
  const L = place.light, B = place.bounds, keyDir = new THREE.Vector3(...place.sun.dir).normalize();
  const out = {}, rooms = Object.entries(place.rooms).filter(([, r]) => !r.open);
  const face = (room, w) => w.axis === 'z' ? (w.n.includes(room) ? 's' : 'n') : w.n.includes(room) ? 'e' : 'w';
  let mean = {};
  for (const pass of [0, 1]) for (const [id, r] of rooms) {
    const box = [r.box[0], 0, r.box[1], r.box[2], B.h, r.box[3]], em = (L.lamps?.[id] || []).slice(), holes = [];
    for (const o of place.openings) {
      const w = place.walls.find(v => v.id === o.wall), k = w.axis === 'z' ? 0 : 1; if (![...w.n, ...w.p].includes(id) || o.at < r.box[k] || o.at > r.box[k + 2]) continue;
      const q = { face: face(id, w), a0: o.at - o.w / 2, a1: o.at + o.w / 2, b0: o.y0, b1: o.y1 }, other = (w.n.includes(id) ? w.p : w.n).find(n => n !== id && (place.rooms[n].box[k] < o.at && place.rooms[n].box[k + 2] > o.at));
      if (o.shut) continue;
      if (other && !place.rooms[other].open) em.push({ ...q, L: mean[other] || [0.2, 0.2, 0.2] }); else { em.push({ ...q, L: L.window }); holes.push(q); }
    }
    if (out[id]) out[id].texture.dispose(); out[id] = boxRadiance({ box, albedo: L.albedo[id], emitters: em, sun: { dir: keyDir.toArray(), color: place.sun.color, holes } }); mean[id] = out[id].mean; void pass;
  }
  return out;
}

// Only the fixed contribution from windows, walls and lamps is shipped.
// Furniture occlusion, damage and shadows still use the current saved scene.
const available = new Map(), started = new Set();
export function lightKey(place) {
  const { rooms, walls, openings, bounds, light, sun } = place;
  return hash(JSON.stringify([rooms, walls, openings, bounds, light, sun, G]) + roomLight + boxFaces + solveBox);
}
export function prepareLight(place) {
  if (!globalThis.location || !['home','station','unit'].includes(place.id) || started.has(place.id) ||
      new URLSearchParams(location.search).get('light') === 'live') return;
  started.add(place.id);
  const url = new URL('./'+place.id+'.json', import.meta.url);
  fetch(url).then(r => r.ok ? r.json() : null).then(data => {
    if (data) available.set(place.id, data);
  }).catch(() => {}); // Never wait for the network in finalize().
}
export function readLight(place, file = available.get(place.id)) {
  if (!file || file.key !== lightKey(place)) return null;
  const result = {};
  try {
    for (const [id,r] of Object.entries(place.rooms)) if (!r.open) {
      const { pixels, mean, check } = file.rooms[id];
      if (hash(pixels + JSON.stringify(mean)) !== check || mean.length !== 3 || !mean.every(Number.isFinite)) return null;
      const data = unpack(pixels);
      if (data.length !== G * G * 24) return null;
      const texture = new THREE.DataTexture(data, G*3, G*2, THREE.RGBAFormat, THREE.HalfFloatType);
      texture.magFilter = texture.minFilter = THREE.LinearFilter;
      texture.needsUpdate = true;
      result[id] = { texture, mean };
    }
    return result;
  } catch { return null; }
}

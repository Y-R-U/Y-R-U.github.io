// Other cars and the row of parked ones. Many of one kind are drawn at once.
import { plainCar, SPEC } from './cars.js';
import { material, depth, under } from './shading.js';
import { instanced } from './tiles.js';
import { PARKED, heightAt } from './map.js';
import { tint } from './mesh.js';
import { roadY } from './ride.js';
import { SIGNALS } from './street.js';
import { Mesh3 } from './mesh.js';
import { S } from './surfaces.js';
import { TIMES } from './ride.js';
import { ROUTES, routeAt } from './routes.js';
import * as THREE from 'three';
const { hypot, min } = Math, KINDS = Object.keys(SPEC);
export function createTraffic({ reach = 200, live = null } = {}) {
  const group = new THREE.Group(), still = new THREE.Group(), geos = KINDS.map(k => plainCar(k).geometry()), sets = {}, view = new THREE.Frustum(), pm = new THREE.Matrix4(), ball = new THREE.Sphere(new THREE.Vector3(), 2.7); group.name = 'cars'; const cars = PARKED.map(p => ({ ...p, y: p.inDrive ? heightAt(p.x, p.z) + 0.05 : p.lot ? heightAt(p.x, p.z) + 0.05 : roadY(p.x, p.z), rgb: tint(p.c) })), CAP = 40;
  KINDS.forEach((k, i) => { sets[k] = { near: instanced(geos[i], material('hard', { inst: true, paint: true }), CAP), sun: instanced(geos[i], depth('hard', true), CAP) }; group.add(sets[k].near.m); still.add(sets[k].sun.m); });
  const flat = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), dark = instanced(flat, under(), 90); dark.m.renderOrder = 2; group.add(dark.m); const run = live ? live.cars.map(c => Object.assign(c, { rgb: tint(c.c) })) : ROUTES.map(r => ({ r, on: false, x: 0, y: 0, z: 0, yaw: 0, v: 0, rgb: tint(r.c), kind: r.kind })), lean = (s, c) => { void s; void c; };
  // the dark lies a little higher than the road
  const shadow = (c, w, l) => { dark.put(c.x, c.y + 0.012, c.z, l, c.yaw); dark.g.attributes.iB.array[(dark.n - 1) * 4 + 2] = w; }; void lean;
  // the lights: which discs burn, by whose turn it is
  const disc = (main, y, c) => { const k = new Mesh3(); k.mat(S.lamp, c, 0.75); for (const p of SIGNALS) if (p.main === main) k.at(p.x, heightAt(p.x, p.z), p.z, p.yaw, () => { const o = k.v(0, y, 0.235, 0, 0, 1); for (let i = 0; i <= 12; i++) k.v(0.105 * Math.cos(i / 6 * Math.PI), y + 0.105 * Math.sin(i / 6 * Math.PI), 0.235, 0, 0, 1); for (let i = 1; i <= 12; i++) k.idx.push(o, o + i, o + i + 1); }); const g = k.geometry(), m = new THREE.Mesh(g, material('hard')); geos.push(g); m.visible = false; group.add(m); return m; }, lamps = [true, false].map(m => [disc(m, 3.33, '#ff2a18'), disc(m, 3.0, '#ffa01c'), disc(m, 2.67, '#24f08a')]), burn = t => { if (live) { [live.light, live.side].forEach((v, i) => lamps[i].forEach((l, j) => { l.visible = j === v; })); return; } const a = TIMES.red - 6, b = TIMES.green - 0.4, main = t < a ? 2 : t < a + 1.6 ? 1 : t < b ? 0 : 2, side = t < a + 2.2 ? 0 : t < b - 2.2 ? 2 : t < b - 0.7 ? 1 : 0; [main, side].forEach((v, i) => lamps[i].forEach((l, j) => { l.visible = j === v; })); };
  const api = {
    group, casters: still, cars, run, geos,
    update(t, camera, own) {
      view.setFromProjectionMatrix(pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); const c = camera.position; burn(t); for (const k in sets) sets[k].near.start(); dark.start(); if (own) shadow(own, 0.98, 2.42);
      const show = o => { const d = hypot(o.x - c.x, o.z - c.z); if (d > reach) return; ball.center.set(o.x, o.y + 0.7, o.z); if (!view.intersectsSphere(ball)) return; sets[o.kind].near.put(o.x, o.y, o.z, 1, o.yaw, ...o.rgb); if (d < 90) shadow(o, SPEC[o.kind].w * 1.1, (SPEC[o.kind].z1 - SPEC[o.kind].z0) / 2 * 1.04); };
      for (const o of cars) show(o); if (live) for (const o of run) { o.y = roadY(o.x, o.z); show(o); } else for (const o of run) { const q = routeAt(o.r, t); o.on = !!q; if (!q) continue; Object.assign(o, q); o.y = roadY(q.x, q.z); show(o); } for (const k in sets) sets[k].near.send(); dark.send();
    },
    fill(x, z, r) { for (const k in sets) sets[k].sun.start(); for (const o of cars) if (hypot(o.x - x, o.z - z) < r) sets[o.kind].sun.put(o.x, o.y, o.z, 1, o.yaw); for (const k in sets) sets[k].sun.send(); },
    dispose() { for (const k in sets) for (const s of [sets[k].near, sets[k].sun]) s.g.dispose(); dark.g.dispose(); flat.dispose(); geos.forEach(g => g.dispose()); },
  }; void min; return api;
}

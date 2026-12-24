// Four hens in one mesh, moved by hand: they stroll, scratch, look at you with one eye, and leave when somebody runs.
import * as THREE from 'three';
import { ball, lathe, tube, surf, xf, merge, rng } from '../../props/geo.js';
import { RUN } from './plan.js';
const { sin, cos, PI, min, max, hypot } = Math, FEATHERS = [['#a4552c', '#7c3b1e', '#2f3a30'], ['#ece1cc', '#d9c7a6', '#efe6d4'], ['#3a332f', '#58504a', '#23302c'], ['#c58a4a', '#a06a32', '#3a3a32']];
const wrap = a => Math.atan2(sin(a), cos(a)), HOLES = [[8.05, 3.45, 0.86], [6.9, 5.2, 0.3]];

function model(c, seed) {                                   // facing +z; part 0 body, 1 head and neck, 2 and 3 legs
  const out = [], put = (part, g, col, f) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), p = new Float32Array(n).fill(part), k = new THREE.Color(col), y = g.attributes.position; for (let i = 0; i < n; i++) { const l = f ? f(y.getX(i), y.getY(i), y.getZ(i)) : 1; a.set([k.r * l, k.g * l, k.b * l], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('part', new THREE.BufferAttribute(p, 1)); for (const q of Object.keys(g.attributes)) if (!['position', 'normal', 'color', 'part'].includes(q)) g.deleteAttribute(q); out.push(g); }, R = rng(seed);
  const [a, b, t] = c, scale = (x, y, z) => 0.82 + 0.3 * (0.5 + 0.5 * sin(y * 150 + sin(x * 90) * 1.6 + z * 60)) * (y > 0.17 ? 1 : 0.8);
  put(0, surf((u, v) => { const q = u * 6.283, z = -0.15 + v * 0.29, r = sin(min(1, v * 1.02) * PI) ** 0.62, up = 0.225 + 0.05 * (1 - v) ** 2 + 0.03 * v; return [cos(q) * r * 0.088, up + sin(q) * r * (sin(q) < 0 ? 0.105 : 0.075), z]; }, 18, 12), a, scale); for (const s of [-1, 1]) put(0, xf(ball(0.028, 0.062, 0.1, 10), [s * 0.078, 0.245, -0.012], [0.2, s * 0.1, s * 0.12]), b, scale);
  for (let i = 0; i < 7; i++) put(0, xf(ball(0.011, 0.075, 0.03, 6), [(i - 3) * 0.013, 0.335 + 0.012 * R(), -0.155 - 0.012 * R()], [-0.72 - 0.12 * (3 - Math.abs(i - 3)), 0, (i - 3) * -0.1]), t);
  put(1, tube([[0, 0.265, 0.095], [0, 0.335, 0.125], [0, 0.385, 0.135]], q => 0.05 - 0.022 * q, { radial: 9 }), a, scale); put(1, xf(ball(0.029, 0.031, 0.034, 10), [0, 0.402, 0.142]), a); put(1, xf(lathe([[0.011, 0], [0, 0.03]], 6), [0, 0.398, 0.17], [PI / 2 + 0.1, 0, 0]), '#e0a23c'); for (let i = 0; i < 4; i++) put(1, xf(ball(0.005, 0.016 - 0.002 * Math.abs(i - 1.5), 0.011, 6), [0, 0.436 - 0.004 * i, 0.165 - i * 0.015]), '#c5352a'); for (const s of [-1, 1]) { put(1, xf(ball(0.006, 0.015, 0.008, 6), [s * 0.009, 0.372, 0.168]), '#c5352a'); put(1, xf(ball(0.0045, 0.0055, 0.0055, 6), [s * 0.026, 0.408, 0.155]), '#17120e'); }
  for (const s of [-1, 1]) { put(s < 0 ? 2 : 3, xf(ball(0.03, 0.045, 0.038, 8), [s * 0.04, 0.16, 0]), b); put(s < 0 ? 2 : 3, tube([[s * 0.04, 0.13, 0], [s * 0.042, 0.012, 0.006]], 0.0065, { radial: 5 }), '#d59a3a'); for (const x of [-0.5, 0, 0.5]) put(s < 0 ? 2 : 3, tube([[s * 0.042, 0.008, 0.004], [s * 0.042 + sin(x) * 0.045, 0.005, 0.004 + cos(x) * 0.045]], 0.0045, { radial: 4 }), '#d59a3a'); }
  return merge(out);
}
export function createHens({ land }) {
  const base = FEATHERS.map((c, i) => model(c, i + 3)), g = merge(base.map(b => b.clone())), P = g.attributes.position, N = g.attributes.normal, part = g.attributes.part.array, P0 = P.array.slice(), N0 = N.array.slice(); g.deleteAttribute('part'); P.setUsage(THREE.DynamicDrawUsage); N.setUsage(THREE.DynamicDrawUsage);
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 })), cx = (RUN[0] + RUN[2]) / 2, cz = (RUN[1] + RUN[3]) / 2, R = rng(77); mesh.position.set(cx, land(cx, cz), cz); mesh.name = 'hens'; mesh.frustumCulled = true; g.computeBoundingSphere(); g.boundingSphere.center.set(0, 0.2, 0); g.boundingSphere.radius = 2.8;
  const sh = new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.32, depthWrite: false }), sg = new THREE.CircleGeometry(0.11, 14).rotateX(-PI / 2), blobs = new THREE.InstancedMesh(sg, sh, 4), M = new THREE.Matrix4(); blobs.position.copy(mesh.position).setY(mesh.position.y + 0.012); blobs.frustumCulled = false;
  let from = 0; const list = base.map((b, i) => { const n = b.attributes.position.count, h = { from, n, x: [6.5, 7.4, 6.4, 7.9][i], z: [4.6, 4.7, 5.7, 5.9][i], yaw: R() * 6, tx: 7, tz: 5, act: 'stand', left: 1 + i, step: 0, peck: 0, look: 0, sp: 0 }; h.tx = h.x; h.tz = h.z; from += n; return h; });
  const free = (x, z) => x > RUN[0] + 0.28 && x < RUN[2] - 0.2 && z > RUN[1] + 0.25 && z < RUN[3] - 0.28 && HOLES.every(o => hypot(x - o[0], z - o[1]) > o[2]);
  const pick = (h, ax, az, away) => { for (let i = 0; i < 24; i++) { const a = R() * 6.283, d = away ? 0.9 + R() * 1.4 : 0.35 + R() * 1.1, x = h.x + cos(a) * d, z = h.z + sin(a) * d; if (free(x, z) && (!away || hypot(x - ax, z - az) > hypot(h.x - ax, h.z - az) + 0.3)) { h.tx = x; h.tz = z; return true; } } return false; };
  const api = {
    mesh, blobs, list, fed: 0, onCluck: null,
    feed() { api.fed = 9; for (const [i, h] of list.entries()) { if (i === 3) continue; const a = i * 2.1 + 0.4; h.tx = 6.9 + cos(a) * 0.42; h.tz = 5.2 + sin(a) * 0.42; h.act = 'walk'; h.sp = 0.8; } },
    update(dt, p, loud) {
      api.fed -= dt;
      for (const h of list) {
        const d = hypot(p.x - h.x, p.z - h.z); if (d < (loud ? 2.6 : 0.75) && h.act !== 'run' && pick(h, p.x, p.z, true)) { h.act = 'run'; h.sp = loud ? 2.3 : 1.2; if (loud) api.onCluck?.('fright'); }
        h.left -= dt; if (h.act === 'walk' || h.act === 'run') { const dx = h.tx - h.x, dz = h.tz - h.z, l = hypot(dx, dz), go = min(l, h.sp * dt); if (l < 0.03) { h.act = 'peck'; h.left = 1.5 + 3 * R(); } else { const w = wrap(Math.atan2(dx, dz) - h.yaw); h.yaw += Math.sign(w) * min(Math.abs(w), dt * 7); const k = max(0.15, cos(w)); h.x += dx / l * go * k; h.z += dz / l * go * k; h.step += go * k * 30; if (!free(h.x, h.z)) { h.x -= dx / l * go * k; h.z -= dz / l * go * k; if (!pick(h)) h.act = 'peck'; } } }
        else if (h.left < 0) { const r = R(); if (r < 0.5 && pick(h)) { h.act = 'walk'; h.sp = 0.28 + 0.2 * R(); } else { h.act = r < 0.8 ? 'peck' : 'stand'; h.left = 1.2 + 3.5 * R(); if (r > 0.9) api.onCluck?.('cluck'); } }
        const t = performance.now() * 0.001 + h.from; h.peck += ((h.act === 'peck' ? max(0, sin(t * 5.2)) ** 0.5 * (sin(t * 0.9) > -0.35 ? 1 : 0) : 0) - h.peck) * (1 - Math.exp(-dt * 16)); const nod = h.act === 'walk' || h.act === 'run' ? 0.022 * sin(h.step) : 0; h.look += ((h.act === 'stand' ? 0.8 * Math.sign(sin(t * 0.7)) : 0) - h.look) * (1 - Math.exp(-dt * 14));
        const a = h.peck * 1.5, ca = cos(a), sa = sin(a), cl = cos(h.look), sl = sin(h.look), cy = cos(h.yaw), sy = sin(h.yaw), roll = 0.05 * sin(h.step), tilt = h.peck * 0.28, ct = cos(tilt), st = sin(tilt), X = h.x - cx, Z = h.z - cz;
        for (let i = h.from; i < h.from + h.n; i++) {
          const o = i * 3, q = part[i]; let x = P0[o], y = P0[o + 1], z = P0[o + 2], nx = N0[o], ny = N0[o + 1], nz = N0[o + 2], u;
          if (q === 1) { if (y > 0.37) { u = x; x = u * cl + (z - 0.13) * sl; z = 0.13 - u * sl + (z - 0.13) * cl; u = nx; nx = u * cl + nz * sl; nz = nz * cl - u * sl; } y -= 0.27; z -= 0.09; const f = min(1, max(0, y / 0.06)), c1 = 1 + (ca - 1) * f, s1 = sa * f; u = y; y = u * c1 - z * s1 + 0.27; z = z * c1 + u * s1 + 0.09 + nod; u = ny; ny = u * c1 - nz * s1; nz = nz * c1 + u * s1; }
          if (q > 1) { const w = 0.55 * sin(h.step + (q === 2 ? 0 : PI)) * (h.act === 'walk' || h.act === 'run' ? 1 : 0), c = cos(w), s = sin(w); y -= 0.19; u = y; y = u * c - z * s + 0.19; z = z * c + u * s; }
          else { y -= 0.19; u = y; y = u * ct - z * st + 0.19; z = z * ct + u * st; u = ny; ny = u * ct - nz * st; nz = nz * ct + u * st; x += roll * (y - 0.19); }
          P.array[o] = X + x * cy + z * sy; P.array[o + 1] = y; P.array[o + 2] = Z - x * sy + z * cy; N.array[o] = nx * cy + nz * sy; N.array[o + 1] = ny; N.array[o + 2] = nz * cy - nx * sy;
        }
        blobs.setMatrixAt(list.indexOf(h), M.makeScale(0.9, 1, 1.35).premultiply(new THREE.Matrix4().makeRotationY(h.yaw)).setPosition(X, 0, Z));
      }
      P.needsUpdate = N.needsUpdate = true; blobs.instanceMatrix.needsUpdate = true;
    },
    dispose() { g.dispose(); mesh.material.dispose(); sg.dispose(); sh.dispose(); blobs.dispose(); base.forEach(b => b.dispose()); },
  };
  return api;
}

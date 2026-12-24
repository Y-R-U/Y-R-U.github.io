// The black bear as it is in reality: shy, heavy, curious. It is never hurt and never attacks; when it has had enough it goes home.
// createBear({ groundAt, home, trail, addBody }) -> { object, update(dt, hero), setMood(name), flee(), state }
//   home { x, z, yaw }: the den.  trail [[x, z], ...]: a clear way from the den outwards, home first; without one it stays round its den.
//   hero { x, z, loud? }.  moods: 'free' (its own choice), 'walk', 'run', 'sniff', 'stand', 'sit', 'scratch', 'watch', 'den'
import * as THREE from 'three';
import { Quad, GAITS, bell, ss, wob } from '../mobs/quad.js';
import { wrap } from '../mobs/rig.js';
import { Flesh, bead, coat } from './flesh.js';
const { sin, cos, PI, hypot, max, min, abs, exp, atan2 } = Math;
const BONES = [['hips', -1, [0, 0.64, -0.46]], ['spine', 0, [0, 0.68, -0.14]], ['chest', 1, [0, 0.68, 0.18]], ['neck', 2, [0, 0.72, 0.44]], ['head', 3, [0, 0.80, 0.70]], ['jaw', 4, [0, 0.735, 0.80]], ['earL', 4, [0.10, 0.90, 0.71]], ['earR', 4, [-0.10, 0.90, 0.71]],
  ['armL', 2, [0.15, 0.60, 0.28]], ['foreL', 8, [0.175, 0.34, 0.22]], ['handL', 9, [0.165, 0.09, 0.29]], ['armR', 2, [-0.15, 0.60, 0.28]], ['foreR', 11, [-0.175, 0.34, 0.22]], ['handR', 12, [-0.165, 0.09, 0.29]],
  ['thighL', 0, [0.14, 0.56, -0.44]], ['shinL', 14, [0.18, 0.34, -0.33]], ['footL', 15, [0.165, 0.085, -0.52]], ['thighR', 0, [-0.14, 0.56, -0.44]], ['shinR', 17, [-0.18, 0.34, -0.33]], ['footR', 18, [-0.165, 0.085, -0.52]], ['tail0', 0, [0, 0.70, -0.72]], ['tail1', 20, [0, 0.66, -0.78]]];
let skin = null;
function body() {
  if (skin) return skin; const F = new Flesh(BONES);
  F.ell([0, 0.615, -0.44], [0.235, 0.265, 0.30], 'hips', 0.08).ell([0, 0.575, -0.08], [0.28, 0.285, 0.36], 'spine', 0.10).ell([0, 0.60, 0.17], [0.235, 0.275, 0.27], 'chest', 0.10).ell([0, 0.755, 0.14], [0.16, 0.13, 0.22], 'chest', 0.08).cap([0, 0.65, 0.32], [0, 0.755, 0.62], 0.205, 0.148, 'neck', 0.09)
    .ell([0, 0.80, 0.715], [0.132, 0.120, 0.135], 'head', 0.05).cap([0, 0.772, 0.80], [0, 0.748, 0.935], 0.078, 0.054, 'head', 0.035).cap([0, 0.712, 0.80], [0, 0.702, 0.905], 0.045, 0.034, 'jaw', 0.022).cap([0, 0.68, -0.70], [0, 0.645, -0.775], 0.05, 0.03, 'tail0', 0.05);
  F.both((s, S) => F.ell([s * 0.075, 0.768, 0.69], [0.072, 0.080, 0.095], 'head', 0.05).ell([s * 0.052, 0.868, 0.775], [0.036, 0.025, 0.05], 'head', 0.03).ell([s * 0.112, 0.905, 0.70], [0.046, 0.052, 0.024], 'ear' + S, 0.022)
    .ell([s * 0.155, 0.565, 0.24], [0.105, 0.19, 0.145], 'arm' + S, 0.07).cap([s * 0.17, 0.52, 0.25], [s * 0.178, 0.34, 0.225], 0.100, 0.078, 'arm' + S, 0.05).cap([s * 0.178, 0.34, 0.225], [s * 0.166, 0.11, 0.285], 0.080, 0.062, 'fore' + S, 0.03).ell([s * 0.166, 0.052, 0.325], [0.074, 0.052, 0.098], 'hand' + S, 0.035)
    .ell([s * 0.150, 0.50, -0.42], [0.120, 0.215, 0.185], 'thigh' + S, 0.07).cap([s * 0.172, 0.38, -0.35], [s * 0.168, 0.14, -0.50], 0.092, 0.058, 'shin' + S, 0.05).ell([s * 0.166, 0.048, -0.435], [0.066, 0.048, 0.128], 'foot' + S, 0.035));
  const coal = [0.023, 0.0175, 0.0140], brown = [0.050, 0.034, 0.024], tan = [0.29, 0.175, 0.092], mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const colour = (x, y, z, n) => { const muzzle = ss(0.80, 0.865, z) * ss(0.835, 0.775, y - (z - 0.86) * 0.1), brow = max(0, 1 - hypot(abs(x) - 0.052, y - 0.872, z - 0.80) / 0.028), v = max(0, 1 - abs(abs(x) * 0.9 - (y - 0.40) * 0.5) / 0.035) * ss(0.38, 0.42, z) * ss(0.52, 0.47, y) * ss(0.38, 0.42, y); let c = mix(coal, brown, 0.35 + 0.35 * sin(x * 9 + z * 7) * sin(y * 11 + 2) + 0.25 * ss(0.45, 0.1, y)); c = mix(c, tan, min(1, muzzle + brow * 0.7)); c = mix(c, [0.55, 0.48, 0.36], v * 0.6); if (y < 0.02) c = [0.03, 0.025, 0.02]; void n; return c; };
  const small = () => { const l = [{ geo: bead([0, 0.768, 0.985], [0.034, 0.024, 0.022], 10, 7), bone: 'head', colour: [0.008, 0.008, 0.009] }, { geo: bead([0, 0.728, 0.93], [0.03, 0.006, 0.05], 8, 5), bone: 'head', colour: [0.012, 0.008, 0.008] }];
    for (const s of [-1, 1]) { const S = s > 0 ? 'L' : 'R'; l.push({ geo: bead([s * 0.063, 0.832, 0.815], 0.0155, 9, 7), bone: 'head', colour: [0.03, 0.014, 0.006] }, { geo: bead([s * 0.017, 0.768, 1.003], [0.008, 0.006, 0.005], 5, 4), bone: 'head', colour: [0, 0, 0] }); for (let i = 0; i < 5; i++) for (const [b, z, y] of [['hand', 0.415, 0.030], ['foot', -0.312, 0.026]]) { const g = new THREE.ConeGeometry(0.008, 0.045, 4); g.rotateX(PI / 2 + 0.5); g.translate(s * (0.166 + (i - 2) * 0.026), y, z - abs(i - 2) * 0.010); l.push({ geo: g, bone: b + S, colour: [0.05, 0.043, 0.036] }); } } return l; };
  skin = F.build({ lo: [-0.34, -0.03, -0.88], hi: [0.34, 1.03, 1.03], cell: 0.0415, colour, small, tufts: 1000, fur: (x, y, z) => z > 0.80 || y < 0.10 ? 0 : (0.034 + 0.030 * ss(0.55, 0.35, y)) * (z > 0.6 ? 0.55 : 1) }); return skin;
}
// what each mood does with the body; k = 0..1 how far into it, t = seconds
const POSE = {
  walk: t => ({ neck: 0.16, nod: 0.06 + 0.03 * sin(t * 2), look: 0.22 * wob(t * 0.5, 3), ears: 0.03 }),
  run: () => ({ neck: -0.02, nod: 0.10, ears: 0.7, jaw: 0.25 }),
  sniff: t => ({ neck: 0.62 + 0.10 * sin(t * 0.7), nod: 0.30 + 0.035 * sin(t * 17) * max(0, sin(t * 1.1)), look: 0.55 * sin(t * 0.55), chest: 0.10, up: -0.03, flare: 0.4 }),
  scent: t => ({ neck: -0.30, nod: -0.20 + 0.04 * sin(t * 16) * max(0, sin(t * 1.3)), look: 0.4 * sin(t * 0.5), flare: 0.8 }),
  stand: (t, f) => ({ rear: 1, look: f, neck: 0.02, nod: 0.02 + 0.03 * sin(t * 15) * max(0, sin(t)), flare: 1, up: 0.03, yaw: 0.03 * sin(t * 0.8), hl: 0, hr: 0 }),
  sit: (t, f) => ({ up: -0.335, pitch: -0.62, fwd: -0.05, arch: -0.10, neck: 0.28, look: f * 0.8 + 0.12 * wob(t * 0.4, 1), flare: 0.4, roll: 0.03 * sin(t * 0.6) }),
  scratch: (t, f) => { const k = 0.5 + 0.5 * sin(t * 0.45), w = sin(t * 13) * ss(0.2, 0.5, k); return { ...POSE.sit(t, f * 0.4), hl: ss(0.15, 0.4, k), hlx: 0.10 + 0.02 * w, hly: 0.06 + 0.055 * w, hlz: 0.27 + 0.03 * w, wl: -0.8, tilt: 0.28 * k, nod: -0.12 * k, look: -0.25 * k, lid: 0.5 * k, bend: 0.08 * k }; },
  watch: (t, f) => ({ neck: -0.10, look: f, nod: 0.02 + 0.02 * sin(t * 1.1), flare: 0.9, tilt: 0.10 * wob(t * 0.35, 5) }),
  den: (t, f) => ({ up: -0.36, pitch: 0.02, neck: 0.10 + 0.05 * sin(t * 0.5), nod: 0.05, look: f, flare: 0.6, squash: 0 }),
};
export function createBear({ groundAt = () => 0, home = { x: 0, z: 0, yaw: 0 }, trail = null, addBody = null, scale = 1.06, random = Math.random } = {}) {
  const B = { bones: BONES, marks: { mouth: { p: [0, 0.73, 0.95] } } }, geo = body(), q = new Quad(B, { trotAt: 1.7, runAt: 3.4, leg: 0.5, toe: 0.17, stride: 1.12, lift: 0.95, rearPitch: 1.16, rearDrop: -0.05, rearFwd: 0.02, paw: [0.17, -0.24, 0.22], pawZ: 0.02, tailUp: 0, seed: 3 }), mesh = new THREE.SkinnedMesh(geo, coat({ rough: 0.74 })), object = new THREE.Group(); object.name = 'bear'; object.userData.dynamic = true;
  mesh.bindMode = 'detached'; mesh.bind(q.b.skeleton, new THREE.Matrix4()); mesh.name = 'bear'; mesh.boundingSphere = geo.boundingSphere; mesh.userData.noMerge = true; object.add(mesh); object.scale.setScalar(scale); addBody?.(object);
  // feet find the real ground: the body tilts with the slope, each foot takes up what is left
  const root = { x: home.x, z: home.z, yaw: home.yaw ?? 0, scale }, n = new THREE.Vector3(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4(), v = new THREE.Vector3(), feet = q.feet, apply = feet.apply.bind(feet), tilt = new THREE.Quaternion();
  feet.apply = (r, lift) => { const y0 = [], inv = M.copy(object.matrix).invert(); for (const l of feet.legs) { y0.push(l.y); v.set(l.x, groundAt(l.x, l.z), l.z).applyMatrix4(inv); l.y += max(-0.2, min(0.25, v.y)) * scale; } apply(r, lift); feet.legs.forEach((l, i) => { l.y = y0[i]; }); };
  const T = trail || [[home.x, home.z], ...[0, 1, 2, 3].map(i => [home.x + sin((home.yaw || 0) + i * 0.6 - 0.9) * 3, home.z + cos((home.yaw || 0) + i * 0.6 - 0.9) * 3])], L = [0]; for (let i = 1; i < T.length; i++) L.push(L[i - 1] + hypot(T[i][0] - T[i - 1][0], T[i][1] - T[i - 1][1])); const LEN = L.at(-1);
  const on = m => { m = max(0, min(LEN, m)); let i = 1; while (i < T.length - 1 && L[i] < m) i++; const k = (m - L[i - 1]) / (L[i] - L[i - 1] || 1); return [T[i - 1][0] + (T[i][0] - T[i - 1][0]) * k, T[i - 1][1] + (T[i][1] - T[i - 1][1]) * k]; };
  let mood = 'den', forced = false, t = 0, until = 6, at = 0, goal = 0, speed = 0, away = 0, face = 0, alarm = 0, turning = 0; const ahead = [0, 0];
  const go = (m, secs = 9) => { if (mood !== m) t = 0; mood = m; until = secs; };
  function free(dt, hero, d) {      // makes up its own mind
    if (mood === 'run') return; if (away > 0) { away -= dt; go('den', 9); return; }
    alarm = d < 4.2 || d < 8.5 && hero?.loud ? alarm + dt * 3 : d < 6.5 ? alarm + dt * 0.55 : max(0, alarm - dt * 0.4); if (alarm > 1) { api.flee(); return; }
    if (d < 12 && !(mood === 'den' && at < 0.6)) { api.flee(); return; }      // seen for a moment, running away
    if (t < until) return; const r = random();
    if (mood === 'stand') go('watch', 4); else if (mood === 'den' && d < 7) until = t + 4; else if (r < 0.52) { goal = at < 1 ? 5 + random() * (LEN - 5) : max(0, min(LEN, at + (random() - 0.5) * 24)); go('walk', 40); } else if (r < 0.72) go('sniff', 6 + 4 * random()); else if (r < 0.84) go('sit', 9); else if (r < 0.93) go('scratch', 12); else go('stand', 5);
  }
  const api = {
    object, mesh, quad: q, get state() { return mood === 'run' ? 'flee' : mood === 'den' && at < 0.6 ? 'home' : mood; }, get atHome() { return at < 0.6 && mood !== 'run'; }, get pos() { return root; }, triangles: geo.userData.triangles,
    // 'free' hands the choice back to the bear
    setMood(m) { if (m === 'free') { forced = false; until = 0; return; } if (!POSE[m]) throw new Error('no such mood: ' + m); forced = true; if (m === 'walk') goal = at > LEN / 2 ? 0 : LEN; if (m === 'run') { api.flee(); return; } if (m === 'den') { place(0); } go(m, 1e9); },
    flee() { if (mood !== 'run') t = 0; mood = 'run'; goal = 0; alarm = 0; until = 60; },
    // puts it somewhere on its trail (metres from the den) or anywhere at all
    place(m) { place(m); }, put(x, z, yaw) { root.x = x; root.z = z; root.yaw = yaw; at = nearest(x, z); feet.place(root); speed = 0; },
    update(dt, hero = null) {
      dt = min(dt, 0.1); t += dt; const dx = (hero?.x ?? 1e3) - root.x, dz = (hero?.z ?? 1e3) - root.z, d = hypot(dx, dz); if (!forced || mood === 'run') free(dt, hero, d);
      const moving = mood === 'walk' || mood === 'run'; let vx = 0, vz = 0, spin = 0, want = root.yaw;
      if (moving) {
        const off = goal - at, dir = Math.sign(off) || -1, nose = on(at + dir * (mood === 'run' ? 1.5 : 1.0)); ahead[0] = nose[0]; ahead[1] = nose[1]; want = atan2(nose[0] - root.x, nose[1] - root.z); const turn = abs(wrap(want - root.yaw)), top = mood === 'run' ? 6.2 : 1.05, slow = min(1, max(0.12, 1 - turn * (mood === 'run' ? 0.55 : 0.9))); speed += (top * slow - speed) * (1 - exp(-dt * (mood === 'run' ? 3.2 : 2.4)));
        if (abs(off) < (mood === 'run' ? 0.7 : 0.35)) { if (mood === 'run' || goal < 0.5) { away = mood === 'run' ? 45 : 0; at = 0; go('den', mood === 'run' ? 1 : 14); forced = false; } else if (forced) goal = goal ? 0 : LEN; else go('sniff', 5); }
      } else { speed *= exp(-dt * 6); if (mood === 'den' && at < 0.6) want = home.yaw ?? 0; else if ((mood === 'watch' || mood === 'stand') && d < 30) want = abs(wrap(atan2(dx, dz) - root.yaw)) > 0.8 ? atan2(dx, dz) : root.yaw; }
      const turnBy = wrap(want - root.yaw), rate = mood === 'run' ? 3.6 : moving ? 1.8 : 1.1; turning += (max(-rate, min(rate, turnBy * 3.2)) - turning) * (1 - exp(-dt * 8)); spin = turning; root.yaw = wrap(root.yaw + spin * dt); vx = sin(root.yaw) * speed; vz = cos(root.yaw) * speed;
      root.x += vx * dt; root.z += vz * dt; if (moving && mood !== 'den') at = nearest(root.x, root.z, at); else if (mood === 'den' && at < 0.6) { const k = 1 - exp(-dt * 2); root.x += (home.x - root.x) * k; root.z += (home.z - root.z) * k; }
      if (moving) { const c = on(at), k = 1 - exp(-dt * 1.5); root.x += (c[0] - root.x) * k; root.z += (c[1] - root.z) * k; }
      const y = groundAt(root.x, root.z), s = sin(root.yaw), c = cos(root.yaw), a = 0.5; n.set(groundAt(root.x - a, root.z) - groundAt(root.x + a, root.z), 2 * a, groundAt(root.x, root.z - a) - groundAt(root.x, root.z + a)).normalize(); if (q.c.rear > 0.3) n.lerp(Y, min(1, q.c.rear)).normalize(); tilt.setFromUnitVectors(Y, n); Q.slerp(tilt, 1 - exp(-dt * 6));
      object.position.set(root.x, object.position.y + (y - object.position.y) * (abs(y - object.position.y) > 1 ? 1 : 1 - exp(-dt * 14)), root.z); object.quaternion.setFromAxisAngle(Y, root.yaw).premultiply(Q); object.updateMatrix();
      face += (max(-0.95, min(0.95, d < 40 ? wrap(atan2(dx, dz) - root.yaw) : 0.3 * wob(t * 0.4, 2))) - face) * (1 - exp(-dt * 3.5)); const p = POSE[moving && mood === 'run' ? 'run' : mood](t, face); if (!moving && mood !== 'den' && speed > 0.3) p.rear = 0;
      q.update(dt, root, p, { vx, vz, spin, quick: mood === 'run' ? 0.7 : mood === 'stand' ? 0.24 : 0.32 }); void s; void c;
    },
    dispose() { mesh.geometry.dispose(); mesh.material.dispose(); q.b.skeleton.dispose(); skin = null; },
  };
  function nearest(x, z, near = null) { let b = 0, e = 1e9; const lo = near === null ? 0 : max(0, near - 3), hi = near === null ? LEN : min(LEN, near + 3); for (let m = lo; m <= hi; m += 0.15) { const p = on(m), g = hypot(p[0] - x, p[1] - z); if (g < e) { e = g; b = m; } } return b; }
  function place(m) { const p = on(m), a = on(m + 0.5); at = m; root.x = p[0]; root.z = p[1]; root.yaw = m < 0.6 ? home.yaw ?? 0 : atan2(a[0] - p[0], a[1] - p[1]); object.position.y = groundAt(root.x, root.z); speed = 0; feet.place(root); }
  place(0); void GAITS; void bell; api.update(0.016); return api;
}

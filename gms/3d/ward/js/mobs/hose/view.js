// How it moves: a line of points from the top of the wheel to the head, eased from pose to pose. The body is laid along it; whatever is left over is wound on the wheel, and the wheel turns with it.
import * as THREE from 'three';
import { BONES, N, STEP, LONG, WIND, RIM, J, idOf, grownHose } from './model.js';
import { hoseMaterial } from './material.js';
import { START } from './brain.js';
const { sin, cos, PI, min, max, abs, exp, atan2, hypot, sqrt } = Math, ss = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, bell = (u, a, b) => u <= a || u >= b ? 0 : sin(PI * (u - a) / (b - a)), lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => max(a, min(b, x)), wrap = a => atan2(sin(a), cos(a)), out = u => 1 - (1 - u) ** 3;
const PTS = 14, K = 72, AY = 0.52, UP = 0.43;
// ---- a smooth line through any number of points: at(q, 0..1)
const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
function on(l, t, o, k = 0) { const f = clamp(t, 0, 1) * (l.length - 1), i = min(l.length - 2, f | 0), u = f - i, p = j => l[clamp(j, 0, l.length - 1)]; for (let q = 0; q < 3; q++) o[k + q] = cr(p(i - 1)[q], p(i)[q], p(i + 1)[q], p(i + 2)[q], u); return o; }
// ---- the poses. Each names the line from just behind the wheel's top to the head, in its own space, and what the head does
// jaw: open.   flare: the sails at its neck.   hp, hy: nod and turn of the head.   lid, anger.   gulp: a swelling, [how far along the free part 0..1, how thick, how long].   jet: [how far, how strong]
const STAND = { jaw: 0.10, flare: 0.25, anger: 0.55 };
// upright like something that has been trodden on before: down to the ground, round, and up
const cobra = (t, { h = 1.52, fwd = 1.10, sway = 1, lean = 0, kink = 0 } = {}) => {
  const a = 0.10 * sin(t * 1.25) * sway, b = 0.07 * sin(t * 1.9 + 1) * sway, l = [[0.03, 0.80, 0.34], [0.26, 0.26, 0.56], [0.36, 0.10, 0.92], [0.06, 0.13, 1.14], [-0.16, 0.34, 0.98], [-0.10 + a * 0.4, 0.74, 0.80]];
  // dodged once: a loop has got into its neck
  if (kink) l.push([0.12, 0.98, 0.84], [0.17, 1.16, 1.00], [-0.02, 1.24, 1.07], [-0.13, 1.10, 0.96], [-0.02 + a * 0.6, 1.02, 0.76]);
  l.push([lean * 0.5 + a * 0.8, h - 0.32, 0.78 + b * 0.5 + (kink ? -0.04 : 0)], [lean * 0.8 + a, h, 0.86 + b], [lean + a, h + 0.03, fwd + b]); return l; };
const POSE = {
  // on its hook by the wall. Local z runs along the wall, local -x out into the yard
  court: (b, u, t) => { const br = 0.012 * sin(t * 1.5); return { pts: [[-0.03, 1.30, 0.26], [-0.18, 1.06, 0.38], [-0.32, 0.52, 0.40], [-0.52, 0.12, 0.42], [-0.80, 0.085, 0.44], [-1.06, 0.085, 0.24], [-1.10, 0.085, -0.08], [-0.90, 0.085, -0.30], [-0.64, 0.10, -0.24], [-0.58, 0.20, 0.00], [-0.80, 0.29 + br, 0.12], [-1.08, 0.26 + br, 0.08], [-1.30, 0.17 + br, 0.03]], jaw: 0.03 + 0.05 * bell(u, 0.6, 0.72), flare: 0.05, lid: u > 0.86 && u < 0.93 ? 0.45 : 1, anger: 0, hp: 0.12, gulp: [u * 1.3 - 0.15, 0.22, 0.24] }; },
  // looks up, takes its wheel off the wall and brings it along
  rise: (b, u, t) => { const k = ss(0.05, 0.26, u), roll = ss(0.28, 0.36, u) * (1 - ss(0.84, 0.95, u)), q = POSE.court(b, 0, t).pts, up = [[-0.03, 1.30, 0.26], [-0.18, 1.02, 0.40], [-0.32, 0.46, 0.42], [-0.52, 0.12, 0.36], [-0.80, 0.09, 0.22], [-0.98, 0.10, 0.02], [-0.88, 0.40, -0.16], [-0.78, 0.86, -0.18], [-0.86, 1.20, -0.12], [-1.10, 1.24, -0.06]], go = [[0, 0.98, 0.34], [0.10 * sin(t * 7), 1.02, 0.66], [0.16 * sin(t * 7 + 1), 0.92, 0.94], [0.10 * sin(t * 7 + 2), 1.02, 1.20], [0, 1.24, 1.36], [0, 1.30, 1.60]];
    return { pts: u < 0.05 ? q : u < 0.27 ? up : roll > 0.4 ? go : cobra(t, { h: 1.72, fwd: 1.02 }), jaw: 0.35 * bell(u, 0.10, 0.28) + 0.9 * bell(u, 0.86, 1.02), flare: 0.2 + 0.8 * ss(0.84, 0.95, u), lid: 1 - ss(0.02, 0.09, u), anger: ss(0.1, 0.3, u), hp: u < 0.27 ? 0.1 : -0.1 * bell(u, 0.86, 1), hy: u < 0.27 ? 0.25 * sin(t * 2.2) : 0, shake: 0.012 * bell(u, 0.88, 1), rate: u < 0.27 ? 7 : 9 }; },
  face: (b, u, t) => ({ ...STAND, pts: cobra(t, { kink: b.missed }), jaw: 0.10 + 0.10 * max(0, sin(t * 1.7)), hp: 0.10, hy: 0.10 * sin(t * 0.9), gulp: [(t * 0.35) % 1.4 - 0.2, 0.16, 0.22] }),
  wind: (b, u, t) => { const k = out(min(1, u * 1.4)), late = ss(0.55, 1, u); switch (b.name) {
    // neck drawn back over the wheel
    case 'bite': return { pts: [[0.02, 0.84, 0.34], [0.20, 0.34, 0.56], [0.24, 0.12, 0.86], [0.0, 0.18, 1.02], [-0.10, 0.60, 0.86], [-0.02, 1.10, 0.56], [0, 1.50, 0.26], [0, 1.74, 0.26 - 0.08 * k], [0, 1.72, 0.58 - 0.10 * k]], jaw: 0.25 + 0.95 * k, flare: 0.3 + 0.7 * k, anger: 1, hp: 0.35, shake: 0.010 * late, rate: 9 };
    // laid out along the ground, a long way round to one side
    case 'whip': { const a = START * b.side, r = 0.9 + 1.3 * k, p = (g, r, y) => [sin(a * g) * r, y, cos(a * g) * r]; return { pts: [[0.05 * b.side, 0.80, 0.34], [0.34 * b.side, 0.34, 0.44], p(0.55, 0.80, 0.14), p(0.75, 1.10, 0.12), p(0.92, 0.6 + 0.4 * r, 0.12), p(1.0, 0.3 + 0.75 * r, 0.12 + 0.03 * sin(t * 20) * late), p(1.05, 0.2 + r, 0.18 + 0.04 * late)], jaw: 0.08 + 0.2 * late, flare: 0.1, anger: 1, hp: -0.15, tip: -0.10 * b.side * k, shake: 0.008 * late, rate: 8 }; }
    // up, and up, while the water comes
    default: return { pts: cobra(t, { h: 1.62 + 0.36 * k, fwd: 0.92 - 0.12 * k, sway: 0.4 }), jaw: 0.05 + 0.5 * ss(0.85, 1, u), flare: 0.25 + 0.75 * k, anger: 0.9, hp: 0.42 * k - 0.1 * late, shake: 0.004 + 0.016 * late, gulp: [lerp(-0.1, 1.0, ss(0.02, 0.92, u)), 0.95, 0.34], rate: 8 }; } },
  strike: (b, u, t) => { switch (b.name) {
    case 'bite': { const l = max(1.1, b.aim.len - 0.30) - 0.75 * ss(0.62, 1, u), y = lerp(0.95, 0.62, ss(1.4, 2.8, l)); return { pts: [[0, 0.90, 0.28], [0.03, 0.88, l * 0.38], [-0.04, 0.80, l * 0.60], [0.02, y + 0.10, l * 0.82], [0, y, l]], jaw: u < 0.42 ? 1.15 : 0.0, flare: 0.9, anger: 1, hp: 0.12, rate: 34 }; }
    // the whole of it goes round, wheel and all; the end hangs back
    case 'whip': { const p = (g, r, y) => { const a = b.side * (START - 0.55 * g * (1 - 0.4 * u)); return [sin(a) * r, y, cos(a) * r]; }; return { pts: [[0.05 * b.side, 0.82, 0.30], p(0.1, 0.55, 0.62), p(0.25, 1.0, 0.44), p(0.5, 1.5, 0.36), p(0.75, 1.95, 0.32), p(1, 2.36, 0.34)], jaw: 0.5, flare: 0, anger: 1, hp: 0, spin: b.side * u * PI * 2, tip: -0.16 * b.side, rate: 22 }; }
    default: { const k = ss(0.0, 0.10, u) * (1 - ss(0.88, 1, u)); return { pts: cobra(t, { h: 1.40, fwd: 1.02, sway: 0.3 }), jaw: 0.95 * k + 0.1, flare: 1, anger: 1, hp: 0.10, shake: 0.022 * k, gulp: [(t * 2.6) % 1.2 - 0.1, 0.55, 0.26], jet: [ss(0.0, 0.16, u), k], rate: 16 }; } } },
  recover: (b, u, t) => ({ pts: cobra(t, { h: 1.16 + 0.30 * u, fwd: 1.22, kink: b.missed, lean: 0.10 * sin(t * 3) * (1 - u) }), jaw: 0.30 + 0.12 * sin(t * 8) * (1 - u), flare: 0.1, anger: 0.2, lid: 0.22 * (1 - u), hp: 0.42 * (1 - u) + 0.05, rate: 5 }),
  // an overhand knot, drawn tight, with a face at the end of it
  stuck: (b, u, t) => { const free = ss(0.88, 1, u), pull = max(0, sin(t * 5.2)) ** 2 * (1 - free), s = 0.150 - 0.018 * pull, cy = 0.72 + 0.03 * sin(t * 2.6), cz = 0.98, wob = 0.10 * sin(t * 2.6), l = [[0.02, 0.76, 0.34], [0.10, 0.28, 0.56], [-0.10, 0.16, 0.84]]; if (free > 0.5) return { ...POSE.face(b, 0, t), rate: 7 };
    for (let i = 0; i <= 13; i++) { const a = -0.62 + 5.55 * i / 13, x = sin(a) + 2 * sin(2 * a), y = cos(a) - 2 * cos(2 * a), z = -sin(3 * a); l.push([x * s * 1.05 + wob * (y + 2) * 0.10, cy + y * s, cz + z * 0.115]); } const e = l.at(-1); l.push([e[0] + 0.10 - 0.05 * pull, e[1] + 0.16, e[2] + 0.12], [e[0] + 0.02 + 0.04 * sin(t * 6), e[1] + 0.24 + 0.05 * pull, e[2] + 0.34]);
    return { pts: l, jaw: 0.18 + 0.35 * pull, flare: 0.5 * pull, lid: 0.30 + 0.25 * max(0, sin(t * 1.3)), anger: 0, hp: 0.25, hy: 0.45 * sin(t * 2.1), hr: 0.5 + 0.2 * sin(t * 1.7), shake: 0.010 * pull, gulp: [0.24, 0.55 + 0.35 * pull, 0.22], rate: u < 0.2 ? 9 : 14 }; },
  // the tap is turned all the way: it swells from the wheel up
  lose: (b, u, t) => ({ pts: cobra(t, { h: 1.60 + 0.34 * ss(0.1, 0.8, u), fwd: 0.96, sway: 0.6 }), jaw: 0.15 + 0.95 * ss(0.62, 0.85, u), flare: ss(0.2, 0.8, u), anger: 1, hp: -0.25 * ss(0.6, 0.9, u), shake: 0.006 + 0.020 * u, gulp: [(u * 3.2) % 1.25 - 0.12, 0.80, 0.42], rate: 7 }),
  gloat: (b, u, t) => u < 0.22 ? { pts: cobra(t, { h: 1.70, fwd: 1.0 }), jaw: 0.5 + 0.4 * sin(t * 14), flare: 0.7, anger: 0.3, hp: -0.1, rate: 6 } : u < 0.84 ? { pts: [[0, 1.0, 0.34], [0.10 * sin(t * 6), 0.98, 0.66], [0.16 * sin(t * 6 + 1), 0.90, 0.94], [0.10 * sin(t * 6 + 2), 1.02, 1.20], [0, 1.20, 1.44]], jaw: 0.1, flare: 0.1, anger: 0.1, hp: 0.1, rate: 6 } : { ...POSE.court(b, 0, t), rate: 6 },
  // everything that was in it runs out at the front
  bare: (b, u, t) => { const k = ss(0.14, 0.62, u), h = lerp(1.5, 0.10, k), l = cobra(t, { h: max(0.5, h), fwd: 1.15, sway: 1.6 }), f = POSE.lie(b, 1, t).pts; return { pts: k > 0.55 ? f : l, jaw: 0.75 - 0.5 * ss(0.8, 1, u), flare: 0.4 * (1 - k), lid: ss(0.3, 0.9, u), anger: 0, hp: 0.5 * (1 - k), hr: 0.5 * k, shake: 0.016 * (1 - k), flat: ss(0.35, 1, u), tip: 1.32 * ss(0.45, 0.80, u) ** 2, jet: [0.5, 0.75 * bell(u, 0.02, 0.92)], rate: k > 0.55 ? 3.4 : 5 }; },
  lie: () => ({ pts: [[-0.20, 0.30, 0.42], [-0.10, 0.06, 0.76], [0.34, 0.05, 1.06], [0.98, 0.05, 1.00], [1.22, 0.05, 0.48], [0.96, 0.05, 0.02], [1.22, 0.05, -0.40], [1.74, 0.05, -0.28], [1.92, 0.05, 0.24], [1.66, 0.05, 0.74], [1.82, 0.05, 1.22], [1.62, 0.06, 1.62]], jaw: 0.28, flare: 0, lid: 1, anger: 0, hr: 0.9, hp: 0.05, flat: 1, tip: 1.32, rate: 6 }),
  fled: () => POSE.court({}, 0, 0),
};
const NUM = ['jaw', 'flare', 'lid', 'anger', 'hp', 'hy', 'hr', 'shake', 'flat', 'tip'];
export function createHoseView({ groundAt = () => 0 } = {}) {
  const mat = hoseMaterial(), geo = grownHose(), U = mat.uniforms, stubs = BONES.map(() => ({ matrixWorld: new THREE.Matrix4() })), skeleton = new THREE.Skeleton(stubs, BONES.map(b => new THREE.Matrix4().makeTranslation(-b[1][0], -b[1][1], -b[1][2]))), mesh = new THREE.SkinnedMesh(geo, mat), object = new THREE.Group(), group = new THREE.Group();
  mesh.bindMode = 'detached'; mesh.bind(skeleton, new THREE.Matrix4()); mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.8, 0), 4.4); mesh.name = object.name = 'mob-hose'; group.name = 'mob'; mesh.userData.noMerge = mesh.userData.dynamic = object.userData.dynamic = group.userData.dynamic = mesh.userData.noOcclude = true; object.add(mesh); group.add(object);
  let off = 0, t = 0, seen = false, ground = 0; group.getWorldPosition = q => q.set(object.position.x, object.position.y + 0.8 + off, object.position.z);
  const P = Array.from({ length: PTS }, () => [0, 0, 0]), G = [0, 0, 0], S = new Float32Array((K + 1) * 3), T = new Float32Array((K + 1) * 3), Q = new Float32Array((K + 1) * 3), D = new Float32Array(K + 1), c = { len: 3 }, m = new THREE.Matrix4(), tipM = new THREE.Matrix4(), W = new THREE.Matrix4(), HM = new THREE.Matrix4(), R = new THREE.Matrix4(), E = new THREE.Euler(), v = new THREE.Vector3(), a = new THREE.Vector3(), n = new THREE.Vector3(), x = new THREE.Vector3(), line = [null, null, ...P], jet = { x: 0, y: 1, z: 1, on: 0 };
  const put = (i, k = 1) => { n.addScaledVector(a, -n.dot(a)).normalize(); x.crossVectors(n, a); stubs[i].matrixWorld.makeBasis(x.clone().multiplyScalar(k), n.clone().multiplyScalar(k), a).setPosition(v); };
  const child = (i, name, at, rx, ry, k = 1) => { const b = BONES[idOf(name)][1], h = BONES[idOf('head')][1]; m.makeRotationFromEuler(E.set(rx, ry, 0)); if (k !== 1) m.scale(v.set(k, k, k)); m.setPosition(b[0] - h[0], b[1] - h[1], b[2] - h[2]); stubs[idOf(name)].matrixWorld.multiplyMatrices(HM, m); void i; void at; };
  function lay(b) {
    // the line, close enough, with its length
    const ay = lerp(AY + UP * b.hang, 0.24, ss(0, 1.32, abs(c.tip) > 0.4 ? abs(c.tip) : 0)); tipM.makeRotationZ(c.tip).setPosition(0, ay, 0); line[0] = [...v.set(0, WIND, -0.14).applyMatrix4(tipM)]; line[1] = [...v.set(0, WIND, 0).applyMatrix4(tipM)];
    const last = line.length - 1, p = i => line[clamp(i, 0, last)]; let len = 0; for (let k = 0; k <= K; k++) { const f = 1 + (last - 1) * k / K, i = min(last - 1, f | 0), u = f - i, o = k * 3; for (let q = 0; q < 3; q++) S[o + q] = cr(p(i - 1)[q], p(i)[q], p(i + 1)[q], p(i + 2)[q], u); if (k) len += hypot(S[o] - S[o - 3], S[o + 1] - S[o - 2], S[o + 2] - S[o - 1]); D[k] = len; }
    const pull = len > LONG - 0.15 ? (LONG - 0.15) / len : 1; c.len = len * pull; for (let k = 0; k <= K; k++) D[k] *= pull;
    // a frame carried along it, then turned a little at a time until the head is the right way up
    n.set(0, 1, 0).transformDirection(tipM); for (let k = 0; k <= K; k++) { const i0 = max(0, k - 1) * 3, i1 = min(K, k + 1) * 3, o = k * 3; a.set(S[i1] - S[i0], S[i1 + 1] - S[i0 + 1], S[i1 + 2] - S[i0 + 2]).normalize(); n.addScaledVector(a, -n.dot(a)).normalize(); T.set([a.x, a.y, a.z], o); Q.set([n.x, n.y, n.z], o); }
    v.set(0, 1, 0).addScaledVector(a, -a.y); const flatly = v.length(); v.normalize(); x.crossVectors(n, a); let turn = flatly < 0.12 ? c.turn || 0 : atan2(-v.dot(x), v.dot(n)); turn = c.turn = turn + PI * 2 * Math.round(((c.turn || 0) - turn) / (PI * 2)); 
    let k = 0; const back = LONG - c.len;
    for (let i = 0; i < N; i++) {
      const s = i * STEP - back;
      if (s < 0) { const turns = -s / (WIND * PI * 2), r = WIND - 0.030 * min(turns, 2.6), f = s / WIND, w = 0.150 * sin(turns * 2.3) * min(1, turns * 3); v.set(w, cos(f) * r, sin(f) * r).applyMatrix4(tipM); a.set(0, -sin(f), cos(f)).transformDirection(tipM); n.set(0, cos(f), sin(f)).transformDirection(tipM); put(i); continue; }
      while (k < K - 1 && D[k + 1] < s) k++; const u = clamp((s - D[k]) / (D[k + 1] - D[k] || 1), 0, 1), o = k * 3, z = o + 3, g = turn * ss(0.1, 1, s / c.len), cg = cos(g), sg = sin(g); v.set(lerp(S[o], S[z], u), lerp(S[o + 1], S[z + 1], u), lerp(S[o + 2], S[z + 2], u)); a.set(lerp(T[o], T[z], u), lerp(T[o + 1], T[z + 1], u), lerp(T[o + 2], T[z + 2], u)).normalize(); n.set(lerp(Q[o], Q[z], u), lerp(Q[o + 1], Q[z + 1], u), lerp(Q[o + 2], Q[z + 2], u)); n.addScaledVector(a, -n.dot(a)).normalize(); x.crossVectors(n, a); n.multiplyScalar(cg).addScaledVector(x, -sg); put(i);
    }
    HM.copy(stubs[N - 1].matrixWorld); R.makeRotationFromEuler(E.set(c.hp, c.hy, c.hr)); HM.multiply(R); stubs[idOf('head')].matrixWorld.copy(HM); child(0, 'up', 0, -0.52 * c.jaw, 0); child(0, 'low', 0, 0.62 * c.jaw, 0); const f = 1 - c.flare; child(0, 'frL', 0, 0, 1.0 * f, 0.72 + 0.28 * c.flare); child(0, 'frR', 0, 0, -1.0 * f, 0.72 + 0.28 * c.flare);
    W.makeRotationX(b.went / RIM + c.len / WIND).premultiply(tipM); stubs[idOf('wheel')].matrixWorld.copy(W);
  }
  function spill(b) {
    jet.on = U.uWet.value.y; if (jet.on < 0.02) { for (let i = 0; i < J; i++) stubs[idOf('j' + i)].matrixWorld.makeScale(0, 0, 0); return; }
    x.set(0, 0, 0.36).applyMatrix4(HM); const ox = x.x, oy = x.y, oz = x.z, loose = b.state === 'bare', g = loose ? 0 : wrap(b.aim.yaw - b.yaw - c.spin), l = loose ? 0.42 : 6.2; let px = 0, py = 0, pz = 0;
    const at = q => { if (loose) { const d = v.set(0, 0, 1).transformDirection(HM); return [ox + d.x * l * q, max(0.03, oy + (d.y * l) * q - 1.9 * q * q * max(0.3, oy)), oz + d.z * l * q]; } const s = sin(g), k = cos(g), h = l * q; return [ox + (s * h) + (0 - ox) * 0.7 * q * (1 - q), lerp(oy, 0.12, q ** 1.35) + 0.14 * sin(PI * q), oz + k * h]; };
    for (let i = 0; i < J; i++) { const p = at(i / (J - 1)), e = at(min(1, i / (J - 1) + 0.04)), f = at(max(0, i / (J - 1) - 0.04)); a.set(e[0] - f[0], e[1] - f[1], e[2] - f[2]).normalize(); v.set(...p); n.set(0, 1, 0); put(idOf('j' + i), loose ? 1.15 : 0.62 + 0.9 * i / (J - 1)); if (i === J - 1) { px = p[0]; py = p[1]; pz = p[2]; } } jet.x = px; jet.y = py; jet.z = pz;
  }
  return {
    object: group, body: object, mesh, mat, c, jet, triangles: { hose: geo.userData.triangles }, place() { seen = false; }, flash(dir) { U.uHit.value = 1; if (dir) U.uHitD.value.set(-dir.x, 0.3, -dir.z).normalize(); },
    update(dt, b, hero) {
      t += dt; off = hero && hypot(hero.x - b.x, hero.z - b.z) > 13 ? 999 : 0; const p = POSE[b.state](b, b.u, t), k = seen ? 1 - exp(-dt * (p.rate || 6)) : 1; for (const q of NUM) c[q] = (c[q] || 0) + ((p[q] || 0) - (c[q] || 0)) * (q === 'jaw' && b.state === 'strike' ? max(k, 1 - exp(-dt * 30)) : k); c.spin = p.spin || 0;
      for (let i = 0; i < PTS; i++) { on(p.pts, i / (PTS - 1), G); const j = c.shake * (i / PTS) ** 2; for (let q = 0; q < 3; q++) { P[i][q] += (G[q] - P[i][q]) * k; } if (j) { P[i][0] += j * sin(t * 61 + i); P[i][1] += j * sin(t * 53 + i * 2) * 0.6; } if (P[i][1] < 0.055) P[i][1] = 0.055; }
      seen = true; ground = groundAt(b.x, b.z); object.position.set(b.x, ground, b.z); object.rotation.y = b.yaw + c.spin; object.updateMatrixWorld(true); lay(b);
      const g = p.gulp || [0, 0, 0.3], z = LONG - c.len + g[0] * c.len; U.uGulp.value.set(z, seen && g[0] > -0.05 && g[0] < 1.05 ? g[1] * ss(-0.05, 0.08, g[0]) * (1 - 0.6 * ss(0.92, 1.05, g[0])) : 0, g[2]); const w = p.jet || [0, 0]; U.uWet.value.set(w[0], w[1]); spill(b);
      U.uFlat.value = c.flat; U.uLid.value = (t * 0.27) % 1 < 0.028 ? 1 : clamp(c.lid, 0, 1); U.uAnger.value = c.anger; U.uHit.value *= exp(-dt * 8); object.visible = b.state !== 'fled';
    },
    mark(name, o) { return o.set(0, 0, name === 'mouth' ? 0.34 : 0.10).applyMatrix4(HM).applyMatrix4(object.matrixWorld); }, wet(o) { return o.set(jet.x, jet.y, jet.z).applyMatrix4(object.matrixWorld); }, neck(i, o) { return o.setFromMatrixPosition(stubs[clamp(i, 0, N - 1)].matrixWorld).applyMatrix4(object.matrixWorld); }, dense: K, sqrt,
    dispose() { mat.dispose(); skeleton.dispose(); },
  };
}

// The same mesh in many postures: what a collapse does is judged in all of them, so knees, elbows, fists, lips and lids look after themselves.
import './node.mjs'; const THREE = await import('three');
const M = new THREE.Matrix4(), eu = new THREE.Euler();
export function skinned(person, mesh) {      // corners of a mesh where the skeleton has them now, in the room
  person.object.updateMatrixWorld(true); const sk = mesh.skeleton, g = mesh.geometry, P = g.attributes.position, I = g.attributes.skinIndex.array, W = g.attributes.skinWeight.array, F = W instanceof Uint8Array ? 255 : 1, n = P.count, p = P.array, out = new Float32Array(n * 3), E = sk.bones.map((b, i) => M.multiplyMatrices(b.matrixWorld, sk.boneInverses[i]).elements.slice());
  for (let i = 0; i < n; i++) { const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2]; let a = 0, b = 0, c = 0; for (let j = i * 4; j < i * 4 + 4; j++) { const w = W[j] / F; if (!w) continue; const e = E[I[j]]; a += w * (e[0] * x + e[4] * y + e[8] * z + e[12]); b += w * (e[1] * x + e[5] * y + e[9] * z + e[13]); c += w * (e[2] * x + e[6] * y + e[10] * z + e[14]); } out[i * 3] = a; out[i * 3 + 1] = b; out[i * 3 + 2] = c; }
  return out;
}
const run = (p, s, speed = 0, dt = 1 / 30) => { for (let t = 0; t < s; t += dt) { p.object.position.z += speed * dt * (p.move?.pull ?? 1); p.update(dt, speed); } };
export async function postures(person, attach) {      // [{ name, w, low, pos: [body, hair] }]   low: how far below the horizon somebody may look from
  const B = person.rig.B, list = [], take = (name, w, low = -0.45) => list.push({ name, w, low, pos: person.meshes.slice(0, 2).map(m => skinned(person, m)) });
  attach(person, { age: 'young' }); await new Promise(r => setTimeout(r, 60)); person.object.position.set(0, 0, 0);
  const turn = (b, x, y, z) => B[b].quaternion.setFromEuler(eu.set(x, y, z, 'YXZ')), rest = () => B.Root.traverse(b => b.quaternion.identity()), jaw = 0.42;
  run(person, 2.5); take('stand', 1); run(person, 1.4, 1.05); for (const k of [0, 1, 2]) { run(person, 0.19, 1.05); take('walk' + k, 0.6); } run(person, 2);
  person.setPose('sit', { seat: 0.46, depth: 0.43, recline: 0.12 }, true); run(person, 1.5); take('sit', 1); person.setPose('stand', undefined, true); run(person, 1);
  rest(); take('made', 1); 
  const fist = k => { for (const f of ['index', 'middle', 'ring', 'pinky']) for (const n of [1, 2, 3]) { turn(`${f}_0${n}_l`, 0, 0, -0.9 * k); turn(`${f}_0${n}_r`, 0, 0, 0.9 * k); } };
  rest(); turn('upperarm_l', -1.4, 0, 0.3); turn('upperarm_r', -1.4, 0, -0.3); turn('lowerarm_l', -0.4, 0, 0); turn('lowerarm_r', -0.4, 0, 0); turn('head', 0, 0.8, 0); fist(0.5); take('reach', 0.7);
  rest(); turn('upperarm_l', -0.3, 0, 1.5); turn('upperarm_r', -0.3, 0, -1.5); turn('lowerarm_l', -1.7, 0, 0); turn('lowerarm_r', -1.7, 0, 0); turn('head', 0.4, -0.5, 0); fist(1); take('wide', 0.7);
  rest(); turn('lowerarm_l', -2, 0.8, 0); turn('lowerarm_r', -2, -0.8, 0); turn('thigh_l', -1.5, 0, 0); turn('calf_l', 1.8, 0, 0); turn('thigh_r', 0.35, 0, 0); turn('calf_r', 0.6, 0, 0); turn('spine_02', 0.3, 0.4, 0); turn('jaw', jaw * 0.6, 0, 0); for (const s of 'lr') turn('lid_' + s, 0.25, 0, 0); take('stoop', 0.7);
  const face = (x, l, lip) => { rest(); turn('jaw', x, 0, 0); for (const s of 'lr') turn('lid_' + s, l, 0, 0); if (lip) { const h = B.jaw.position; B.corner_l.position.set(h.x - 0.005, h.y, h.z + 0.003); B.corner_r.position.set(h.x + 0.005, h.y, h.z + 0.003); B.lip_up.position.set(h.x, h.y + 0.001, h.z + 0.004); B.lip_low.position.set(h.x, h.y - 0.001, h.z + 0.004); } };
  const { pack } = await import('../../js/people/blend/pack.js'), P = await pack('body'); face(P.jawAngle * 0.25, P.lidAngle, false); take('ah, eyes shut', 1); face(P.jawAngle * 0.1, P.lidAngle * 0.5, true); take('oo', 1);
  const lips = (x, out, on) => { face(P.jawAngle * x, 0, true); const h = B.jaw.position; for (const [n, g] of [['corner_l', 1], ['corner_r', -1]]) { B[n].position.set(h.x + g * out, h.y - 0.0013, h.z + on); turn(n, P.jawAngle * x * 0.42, 0, 0); } turn('lip_low', P.jawAngle * x * 0.79, 0, 0); B.lip_up.position.set(h.x, h.y + 0.001, h.z + on); B.lip_low.position.set(h.x, h.y - 0.0007, h.z + on); }; lips(0.24, 0.0008, 0); take('ah', 1); lips(0.12, 0.0026, -0.0008); take('ee', 1);
  return list;
}
// how much of every triangle is seen, over all postures and directions; culled as in the game. mask(t, u, v): false lets the look through (hair)
export function seen(I, list, k, { both = false, dirs = 40, px = 0.0032, uv = null, mask = null } = {}) {
  const N = I.length / 3, S = 760, z = new Float32Array(S * S), id = new Int32Array(S * S), out = new Float32Array(N), D = [];
  for (let i = 0; i < dirs; i++) { const y = -0.62 + 1.6 * (i + 0.5) / dirs, a = i * 2.39996; D.push([Math.cos(a) * Math.sqrt(Math.max(0, 1 - y * y)), y, Math.sin(a) * Math.sqrt(Math.max(0, 1 - y * y))]); }
  for (const s of list) for (const d of D) {
    if (d[1] < s.low) continue; const P = s.pos[k], n = P.length / 3, h = Math.hypot(d[0], d[2]) || 1, r = [d[2] / h, 0, -d[0] / h], u = [-d[1] * r[2], d[2] * r[0] - d[0] * r[2], d[1] * r[0]]; if (u[1] < 0) { u[0] *= -1; u[1] *= -1; u[2] *= -1; r[0] *= -1; r[2] *= -1; }
    let mx = 0, my = 0, mz = 0; for (let i = 0; i < n; i++) { mx += P[i * 3]; my += P[i * 3 + 1]; mz += P[i * 3 + 2]; } mx /= n; my /= n; mz /= n;
    const X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n); for (let i = 0; i < n; i++) { const a = P[i * 3] - mx, b = P[i * 3 + 1] - my, c = P[i * 3 + 2] - mz; X[i] = (a * r[0] + c * r[2]) / px + S / 2; Y[i] = (a * u[0] + b * u[1] + c * u[2]) / px + S / 2; Z[i] = a * d[0] + b * d[1] + c * d[2]; }
    z.fill(-99); id.fill(-1); const flip = Math.sign((r[1] * u[2] - r[2] * u[1]) * d[0] + (r[2] * u[0] - r[0] * u[2]) * d[1] + (r[0] * u[1] - r[1] * u[0]) * d[2]);
    for (let t = 0; t < N; t++) {
      const a = I[t * 3], b = I[t * 3 + 1], c = I[t * 3 + 2], ar = (X[b] - X[a]) * (Y[c] - Y[a]) - (X[c] - X[a]) * (Y[b] - Y[a]); if (!ar || (!both && ar * flip < 0)) continue;
      const x0 = Math.max(0, Math.ceil(Math.min(X[a], X[b], X[c]) - 0.5)), x1 = Math.min(S - 1, Math.floor(Math.max(X[a], X[b], X[c]) + 0.5)), y0 = Math.max(0, Math.ceil(Math.min(Y[a], Y[b], Y[c]) - 0.5)), y1 = Math.min(S - 1, Math.floor(Math.max(Y[a], Y[b], Y[c]) + 0.5));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const e = ((X[b] - x) * (Y[c] - y) - (X[c] - x) * (Y[b] - y)) / ar, f = ((X[c] - x) * (Y[a] - y) - (X[a] - x) * (Y[c] - y)) / ar, g = 1 - e - f; if (e < 0 || f < 0 || g < 0) continue; const q = e * Z[a] + f * Z[b] + g * Z[c], o = y * S + x; if (q <= z[o]) continue; if (mask && !mask(e * uv[a * 2] + f * uv[b * 2] + g * uv[c * 2], e * uv[a * 2 + 1] + f * uv[b * 2 + 1] + g * uv[c * 2 + 1])) continue; z[o] = q; id[o] = t; }
    }
    for (let o = 0; o < S * S; o++) if (id[o] >= 0) out[id[o]]++;
  }
  return out;
}

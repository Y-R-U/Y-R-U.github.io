// The lower face and the brows: six small bones made from the finished mesh, like the fingers. Nothing to download; smiles stay with js/story/face.js, which moves the mesh itself.
import * as THREE from 'three';
import { exact, note } from './fingers.js';
const { min, max, abs, exp, hypot } = Math, NAMES = ['lip_up', 'lip_low', 'corner_l', 'corner_r', 'brow_l', 'brow_r'], gauss = (d, r) => exp(-d * d / (r * r));
// jaw 0..1, then millimetres: upper lip up, lower lip up, corners out, lips forward; [how much it insists, for how long (s)]
const SHAPES = {
  _: [[0.000,  0.0,  0.0,  0.0,  0.0], [0.7, 0.085]],
  M: [[0.000, -0.9,  1.5, -0.3, -0.3], [9.0, 0.032]],
  F: [[0.030,  1.0,  2.0,  0.2, -1.6], [6.0, 0.034]],
  S: [[0.055,  0.4, -0.5,  0.8,  0.0], [0.7, 0.045]],
  C: [[0.060,  0.9, -0.9, -2.6,  2.0], [1.3, 0.050]],
  A: [[0.200,  0.7, -0.4, -0.3,  0.0], [1.3, 0.070]],
  E: [[0.130,  0.6, -0.4,  0.7,  0.0], [1.0, 0.060]],
  I: [[0.075,  0.7, -0.6,  2.4, -0.7], [1.2, 0.065]],
  O: [[0.145,  0.4, -0.3, -4.2,  3.0], [1.3, 0.070]],
  U: [[0.060,  0.3,  0.2, -5.8,  4.2], [1.5, 0.065]],
};
export function createMouth(person, jawAngle) {
  const B = person.rig.B, body = person.meshes[0], sk = body.skeleton, g = body.geometry, pos = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, bones = [...sk.bones], inv = [...sk.boneInverses], id = new Map(bones.map((b, i) => [b.name, i])), J = id.get('jaw'), joint = n => new THREE.Vector3().setFromMatrixPosition(inv[id.get(n)]).negate(), eye = joint('eye_l'), jaw = joint('jaw');
  const near = [], jw = i => { let w = 0; for (let j = 0; j < 4; j++) if (si.getComponent(i, j) === J) w += sw.getComponent(i, j); return w; }, lids = i => { for (let j = 0; j < 4; j++) if (/^lid/.test(bones[si.getComponent(i, j)].name) && sw.getComponent(i, j) > 0.01) return true; return false; }, H = new Set(['head', 'jaw', 'lid_l', 'lid_r', 'neck_01'].map(n => id.get(n)));
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i); if (abs(x) > 0.09 || y < eye.y - 0.13 || y > eye.y + 0.07 || z < eye.z - 0.035) continue; let head = 0; for (let j = 0; j < 4; j++) if (H.has(si.getComponent(i, j))) head += sw.getComponent(i, j); if (head > 0.8) near.push([i, abs(x), y, z, Math.sign(x), jw(i), lids(i)]); }
  // the line between the lips is where the jaw's skin stops
  let seam = -9, front = -9, cx = 0; if (person.marks?.mouth) [seam, front, cx] = person.marks.mouth; else { for (const [, x, y, z, , w] of near) if (x < 0.003 && w > 0.6 && y > seam && z > eye.z) { seam = y; front = z; }
  const low = near.filter(v => v[5] > 0.6 && abs(v[2] - seam) < 0.009), up = near.filter(v => v[5] < 0.25 && abs(v[2] - seam) < 0.009); for (const a of low) if (a[1] > cx && up.some(b => b[4] === a[4] && hypot(a[1] - b[1], a[2] - b[2], a[3] - b[3]) < 0.0025)) cx = a[1]; cx = min(0.032, max(0.018, cx)); note(person, 'mouth', [seam, front, cx]); }
  const first = bones.length; for (const n of NAMES) { const b = new THREE.Bone(); b.name = n; b.position.copy(B.jaw.position); B.head.add(b); B[n] = b; bones.push(b); inv.push(new THREE.Matrix4().makeTranslation(-jaw.x, -jaw.y, -jaw.z)); }
  for (const [i, x, y, z, s, w, lid] of near) {
    const dy = y - seam, a = [0, 0, 0, 0, 0, 0], edge = max(0, 1 - (x / (cx * 1.15)) ** 4);
    if (z > front - 0.022) { const c = 0.9 * gauss(hypot(x - cx, dy * 1.1), 0.0125); a[s < 0 ? 3 : 2] = c; if (w < 0.35) a[0] = (1 - c) * edge * gauss(max(0, dy - 0.007), 0.0075) * (dy > -0.004 ? 1 : 0); else a[1] = (1 - c) * edge * gauss(max(0, -dy - 0.009), 0.009); }
    const by = y - eye.y; if (by > 0.011 && !lid) a[s < 0 ? 5 : 4] += gauss(by - 0.024, 0.0135) * gauss(max(0, abs(x - 0.032) - 0.016), 0.012) * (s ? 1 : 0.5);
    const sum = a.reduce((p, q) => p + q, 0); if (sum < 0.02) continue; const k = min(1, sum), l = []; for (let j = 0; j < 4; j++) { const q = sw.getComponent(i, j); if (q > 0) l.push([si.getComponent(i, j), q * (1 - k)]); } a.forEach((q, n) => { if (q > 0.01) l.push([first + n, q / sum * k]); });
    l.sort((p, q) => q[1] - p[1]); l.length = min(4, l.length); const t = l.reduce((p, q) => p + q[1], 0); for (let j = 0; j < 4; j++) { si.setComponent(i, j, l[j]?.[0] || 0); sw.setComponent(i, j, l[j] ? l[j][1] / t : 0); } exact(sw, i);
  }
  si.needsUpdate = sw.needsUpdate = true; const skel = new THREE.Skeleton(bones, inv); for (const m of person.meshes) m.bind(skel, m.bindMatrix); sk.dispose(); const end = person.dispose; person.dispose = () => { end(); skel.dispose(); };

  const v = new Float32Array(5), to = new Float32Array(5), home = B.jaw.position.clone(), X = new THREE.Vector3(1, 0, 0), brow = [0, 0], off = new Float32Array(6), goal = new Float32Array(6); let wait = 0, first0 = 0, was = null;
  return {
    seam, cx,
    // track: shapes of the line or null; now: seconds into it; level: loudness; lift: brows 0..1, uneven: difference between them; knit: drawn together 0..1; R: the person's dice
    apply(dt, track, now, level, lift, uneven, R, knit = 0) {
      to.fill(0); if (track !== was) { was = track; first0 = 0; }
      if (track) {
        const T = track.times, t = now + 0.035; let sum = 0.0001; while (first0 < T.length && T[first0] < t - 0.25) first0++;
        for (let i = first0; i < T.length && T[i] < t + 0.25; i++) { const S = SHAPES[track.shapes[i]], d = (T[i] - t) / S[1][1]; if (d * d > 9) continue; const w = S[1][0] * exp(-0.5 * d * d); sum += w; for (let c = 0; c < 5; c++) to[c] += S[0][c] * w; }
        const loud = 0.72 + 0.45 * min(1, level); for (let c = 0; c < 5; c++) to[c] /= max(sum, 0.02); to[0] *= loud;
      } else if (level > 0.02) { to[0] = 0.15 * level; to[1] = 0.5 * level; to[3] = 0.4 * level; }
      const k = 1 - exp(-dt * 34); for (let c = 0; c < 5; c++) v[c] += (to[c] - v[c]) * k;
      // a living face at rest: something small shifts every second or so, never on both sides alike
      if ((wait -= dt) < 0) { wait = 0.7 + R() * 1.6; goal[0] = (R() - 0.5) * 0.5; goal[1] = (R() - 0.6) * 0.6; goal[2] = (R() - 0.5) * 0.7; goal[3] = (R() - 0.5) * 0.7; goal[4] = (R() - 0.45) * 0.7; goal[5] = (R() - 0.45) * 0.7; } const kr = 1 - exp(-dt * 3.2); for (let i = 0; i < 6; i++) off[i] += (goal[i] - off[i]) * kr;
      B.jaw.quaternion.setFromAxisAngle(X, jawAngle * v[0]); const mm = 0.001;
      B.lip_up.position.set(home.x, home.y + (v[1] + off[0] * 0.4) * mm, home.z + v[4] * mm); B.lip_low.position.set(home.x, home.y + (v[2] + off[1] * 0.4) * mm, home.z + (v[4] * 0.85) * mm); B.lip_low.quaternion.setFromAxisAngle(X, jawAngle * v[0] * 0.79);
      // a soft mood stays in the eyes while somebody speaks, or the corners of the mouth turn up at every word; a real smile keeps its mouth
      { const f = person.face; if (track && f?.mood === 'soft' && f.now.smile > 0.06) f.now.smile += (0.06 - f.now.smile) * (1 - exp(-dt * 9)); }
      // the corners a little lower than the body was made, or every line is said through a smile
      B.corner_l.position.set(home.x + v[3] * mm, home.y + (off[2] - (track ? 1.3 : 0.7)) * mm, home.z + v[4] * 0.45 * mm); B.corner_r.position.set(home.x - v[3] * mm, home.y + (off[3] - (track ? 1.3 : 0.7)) * mm, home.z + v[4] * 0.45 * mm); B.corner_l.quaternion.setFromAxisAngle(X, jawAngle * v[0] * 0.42); B.corner_r.quaternion.copy(B.corner_l.quaternion);
      const kb = 1 - exp(-dt * 13); brow[0] += (lift * (1 + uneven) - brow[0]) * kb; brow[1] += (lift * (1 - uneven) - brow[1]) * kb; B.brow_l.position.set(home.x - knit * 1.3 * mm, home.y + (brow[0] * 3.4 + off[4] - knit * 0.9) * mm, home.z); B.brow_r.position.set(home.x + knit * 1.3 * mm, home.y + (brow[1] * 3.4 + off[5] - knit * 0.9) * mm, home.z);
    },
  };
}

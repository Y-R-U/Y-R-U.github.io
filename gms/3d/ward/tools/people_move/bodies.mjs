// Shoulders, arms and closed eyes of anybody, always the same picture, for before and after.
//   PORT=8815 node tools/people_move/bodies.mjs CDPPORT OUT nurse,doctor [hang,folded,hips,raised,up,walk,sit] [front,quarter,side,back]   -> OUT/who_pose_cam.jpg      poses eye0 eye50 eye100: the lids, 0.8 m      QUERY='&x=1'
import fs from 'node:fs'; import { openPage } from '../lib_cdp.mjs';
const [port = '9261', out = 'out', whos = 'nurse', poses = 'hang,folded,hips,raised,up', cams = 'front,quarter,side'] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const p = await openPage(port, { w: 380, h: 440, dpr: 2 }); await p.cache(false); let bad = 0;
const HELP = `(async () => { const T = await import('three'), V = T.Vector3, Q = T.Quaternion, w = __who.after, B = w.rig.B, top = b => { const v = new V(); while (b?.isBone) { v.add(b.position); b = b.parent; } return v; };
  const at = {}; for (const n of ['upperarm_l', 'lowerarm_l', 'hand_l', 'upperarm_r', 'lowerarm_r', 'hand_r']) at[n] = top(B[n]); const aim = (a, b) => new Q().setFromUnitVectors(a.clone().normalize(), b.clone().normalize());
  // hand: [out, up, forward] from the shoulder in arm lengths, seen from the chest; pole: where the elbow goes
  const P = { folded: [[-0.30, -0.42, 0.42], [0.6, -0.8, 0.1], 0], hips: [[0.10, -0.70, 0.06], [1, 0, -0.75], 0], raised: [[0.62, 0.12, 0.55], [0.3, -1, -0.2], 0.10], up: [[0.28, 0.92, 0.10], [1, 0, 0], 0.32], out: [[0.95, -0.05, 0.1], [0, -1, 0], 0.12] };
  window.__pose = k => { const d = P[k]; if (!d) return; for (const [s, g] of [['l', 1], ['r', -1]]) { const c = B['clavicle_' + s], u = B['upperarm_' + s], l = B['lowerarm_' + s], h = B['hand_' + s], r1 = l.position, r2 = h.position, l1 = r1.length(), l2 = r2.length(), m = v => new V(v[0] * g, v[1], v[2]); c.quaternion.setFromEuler(new T.Euler(0, 0, g * d[2]));
      const t = m(d[0]).multiplyScalar(l1 + l2); if (k === 'folded') t.x += g * (s === 'l' ? 0 : 0.01), t.z += s === 'l' ? 0.03 : 0; const L = Math.min(t.length(), (l1 + l2) * 0.985); t.normalize(); const n = new V().crossVectors(t, m(d[1])).normalize(), side = new V().crossVectors(n, t).normalize(), q = (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), mid = t.clone().multiplyScalar(q * l1).addScaledVector(side, Math.sqrt(Math.max(0, 1 - q * q)) * l1), low = t.clone().multiplyScalar(L).sub(mid);
      const U = aim(r1, mid); { const a = mid.clone().normalize(), hinge = new V(-1, 0, 0).addScaledVector(r1.clone().normalize(), r1.x / l1).normalize().applyQuaternion(U), bend = new V().crossVectors(a, low).normalize(); U.premultiply(new Q().setFromAxisAngle(a, Math.max(-1.2, Math.min(1.2, Math.atan2(new V().crossVectors(hinge, bend).dot(a), hinge.dot(bend)))) * 0.45)); }
      const W = aim(r2.clone().applyQuaternion(U), low).multiply(U); u.quaternion.copy(c.quaternion).invert().multiply(U); l.quaternion.copy(U).invert().multiply(W); h.quaternion.identity(); } };
  const pack = (await (await import('./js/people/blend/pack.js')).pack('body')); window.__lids = k => { for (const s of ['l', 'r']) B['lid_' + s].quaternion.setFromAxisAngle(new V(1, 0, 0), pack.lidAngle * 1.04 * k); };
  window.__look = (a, d, up, at0, fov, bone) => { const h = B[bone].getWorldPosition(new V()), y = (w.move?.yaw ?? w.object.rotation.y) + a; __camera.position.set(h.x + Math.sin(y) * d, h.y + up, h.z + Math.cos(y) * d); __camera.lookAt(h.x, h.y + at0, h.z); __camera.fov = fov; __camera.updateProjectionMatrix(); }; return 1; })()`;
const CAM = { front: 0, quarter: 0.7, side: 1.5, back: 2.8, rear: Math.PI };
for (const who of whos.split(',')) for (const act of ['turn', 'walk', 'sit']) {
  const mine = poses.split(',').filter(k => (act === 'walk' || act === 'sit') ? k === act : k !== 'walk' && k !== 'sit'); if (!mine.length) continue;
  await p.go(`dev_people_move.html?still=1&bare=1&act=${act}&who=${who}${process.env.QUERY || ''}`); if (!await p.until('window.__ready', 60000)) { console.log('FAIL', who, act, p.log.slice(0, 2).join(' ')); bad++; continue; }
  const e = await p.ev(HELP); if (e !== 1) console.log(e); await p.ev(`__act('after'),__go(${act === 'walk' ? 1.55 : 0.4}),0`);
  for (const k of mine) { const eye = k.startsWith('eye'); await p.ev(eye ? `__lids(${+k.slice(3) / 100}),0` : `__pose('${k}'),0`);
    for (const c of eye ? ['front', 'quarter'] : cams.split(',')) { await p.ev(eye ? `__look(${CAM[c]},0.8,0.05,0.04,12,'head'),__frame(),0` : `__look(${CAM[c]},2.4,0.0,${k === 'sit' ? -0.05 : k === 'up' ? 0.10 : -0.03},${k === 'up' ? 32 : 26},'spine_03'),__frame(),0`); await p.shot(`${out}/${who}_${k}_${c}.jpg`); } }
  if (p.log.length) console.log(who, act, p.log.slice(0, 2).join(' | ').slice(0, 300));
}
await p.close(); process.exit(bad ? 1 : 0);

// What everybody costs, by part.   node tools/people_lite/count.mjs [who,who] [level]
import { make, ALL, SOFT } from './cast.mjs';
const [who = 'all', level = ''] = process.argv.slice(2);
for (const d of ALL.filter(c => who === 'all' || who.split(',').includes(c.id))) {
  const t0 = performance.now(), p = await make(d.id, { lite: +level || 0 }), ms = performance.now() - t0, own = SOFT.includes(d) ? d.wear?.(p) : null; void own;
  const g = p.meshes[0].geometry, I = g.index.array, K = g.attributes.kind, U = g.attributes.uv, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, P = g.attributes.position, bones = p.meshes[0].skeleton.bones.map(b => b.name), { sex, outfit } = p.info, neck = p.rig.B.neck_01, out = {};
  const { pack } = await import('./cast.mjs'), file = outfit === 'nurse' ? 'scrubs' : ['casual', 'coat'].includes(outfit) ? outfit : outfit === 'visitor' ? 'jumper' : 'pyjamas', rects = (await pack(`outfit_${sex}_${file}`)).rects;
  const part = i => { let b = 0; for (let j = 1; j < 4; j++) if (SW.getComponent(i, j) > SW.getComponent(i, b)) b = j; const n = bones[SI.getComponent(i, b)]; if (K.getY(i) > 0.5) return 'eyes'; if (K.getX(i) > 0.5) return /^(head|jaw|lid|eye)/.test(n) ? 'face+head' : /^neck|spine|clav/.test(n) ? 'neck+chest' : /^(hand|thumb|index|middle|ring|pinky)/.test(n) ? 'hands' : /arm/.test(n) ? 'arms' : 'legs/other skin'; if (U.getX(i) < 0.5) return 'mouth'; const u = (U.getX(i) - 0.5) * 1024, v = U.getY(i) * 512; for (const [k, r] of Object.entries(rects)) if (u >= r[0] - 2 && u <= r[0] + r[2] + 2 && v >= r[1] - 2 && v <= r[1] + r[3] + 2) return 'cloth ' + ({ sl: 'sleeves', sr: 'sleeves', ll: 'legs', lr: 'legs', shoe: 'shoes', front: 'trunk', back: 'trunk' }[k] || 'small'); return 'cloth ?'; };
  for (let t = 0; t < I.length; t += 3) { const k = part(I[t]); out[k] = (out[k] || 0) + 1; }
  const extra = p.meshes.slice(2).reduce((s, m) => s + (m.geometry.index?.count || m.geometry.attributes.position.count) / 3, 0), hair = p.meshes[1].geometry;
  console.log(d.id.padEnd(9), String(Math.round(I.length / 3 + hair.index.count / 3 + extra)).padStart(6), 'tris', String(P.count + hair.attributes.position.count).padStart(6), 'verts', ms.toFixed(0).padStart(4), 'ms | hair', hair.index.count / 3, '| worn', extra, '|', Object.entries(out).map(([a, b]) => a + ' ' + b).join(', '));
}

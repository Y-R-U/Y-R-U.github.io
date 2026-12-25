// The animals of a place: the bear and the small ones. Real world only. place needs groundAt, den, bearTrail and animals { magpies, wallaby, lizards }.
import { slowly } from './flesh.js';
import { createBear } from './bear.js';
import { createMagpie, createLizard, createWallaby } from './small.js';
export { createBear, createMagpie, createLizard, createWallaby };
export async function createWildlife({ scene, place, lighting, paint = null, turn }) {
  const A = place.animals || {}, groundAt = place.groundAt, adopt = o => { paint?.(o); lighting.addBody ? lighting.addBody(o) : lighting.adopt(o); };
  const bear = await slowly(() => createBear({ groundAt, home: { ...place.den, x: place.den.x + 0.7 }, trail: place.bearTrail, addBody: adopt }), turn), small = [];
  for (const f of [...(A.magpies || []).map((m, i) => () => createMagpie({ groundAt, i, spots: m })), ...(A.lizards || []).map(l => () => createLizard(l)), ...(A.wallaby ? [() => createWallaby({ groundAt, spots: A.wallaby })] : [])]) { await turn(true); small.push(await slowly(f, turn)); }
  scene.add(bear.object); for (const s of small) { adopt(s.object); scene.add(s.object); }
  return { bear, small, update(dt, hero, camera) { bear.update(dt, hero); const c = camera?.position; for (const s of small) { const p = s.object.position, far = c && Math.hypot(p.x - c.x, p.z - c.z) > 38; s.object.children[0].visible = !far; if (!far || s.state === 'fly' || s.state === 'hop') s.update(dt, hero); } bear.mesh.visible = !c || Math.hypot(bear.pos.x - c.x, bear.pos.z - c.z) < 48; },
    dispose() { bear.dispose(); for (const s of small) s.object.traverse(o => o.skeleton?.dispose()); for (const o of [bear, ...small]) scene.remove(o.object); } };
}

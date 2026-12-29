// Strangers out for a walk where nobody lives: the lady with the dog in the park, on some days one or two walkers in the bush. They keep to the paths, say a word in passing, and keep their distance when something has frightened them (crowd.js).
import { TUNE } from './tuning.js';
import { land } from '../engine/land.js';
import { pathLines } from './strollways.js';
const T = TUNE.react.walkers, far = (a, x, z) => Math.hypot(a.x - x, a.z - z);
export const whoWalks = (place, random = Math.random) => place === 'park' ? ['lady'] : place === 'bush' && random() < T.bush ? random() < T.two ? ['moss', 'fern'] : [random() < 0.5 ? 'moss' : 'fern'] : [];
export async function createStrollers({ who, stage, player, rig, game, forge, turn, say, reply }) {
  const [{ createFamily }, { WALKERS }, way] = await Promise.all([import('../people/family.js'), import('../people/walkers.js'), pathLines(stage.place.id)]); await turn(true); const L = way.line, N = L.length, p = player.pos, open = (x, z) => stage.world.free(x, z);
  let i0 = 0, best = -1; for (let k = 0; k < 14; k++) { const i = 4 + Math.random() * (N - 8) | 0, d = far(p, ...L[i]), s = d < T.away ? d - 99 : -Math.abs(d - T.away - 8); if (k === 0 || s > best) { best = s; i0 = i; } }
  const crew = await createFamily({ cast: WALKERS.filter(c => who.includes(c.id)).map(c => ({ ...c, x: L[i0][0], z: L[i0][1] })), scene: stage.scene, camera: rig.camera, surface: document.querySelector('#view'), world: stage.world, player, quality: game.quality, labels: document.querySelector('#hud'), adopt: o => { stage.twin.paintPerson(o, true); stage.lighting.adopt(o); }, turn, prepare: o => forge.build(stage.scene, forge.meshes(o), turn, { whole: false }) });
  crew.free = (x, z) => ({ x, z });      // going round the hero needs no map of the whole place
  let dog = null; if (who.includes('lady')) { const { createDog } = await import('../people/dog.js'); dog = await createDog({ turn, groundAt: land.at, free: open }); stage.twin.paintPerson(dog.group, true); (stage.lighting.addBody || stage.lighting.adopt)(dog.group); await forge.build(stage.scene, forge.meshes(dog.group), turn, { whole: false }); stage.scene.add(dog.group); }
  const dir = Math.random() < 0.5 ? 1 : -1; crew.list.forEach((n, k) => { n.shy = true; n.of = crew; n.i = Math.max(0, Math.min(N - 1, i0 - dir * k * way.gap)); n.dir = dir; n.rest = 0; n.side = k ? 0.35 : -0.35; crew.place(n, ...L[n.i], 0); }); dog?.put(L[i0][0], L[i0][1], 0);
  let t = 0, last = -99; const calm = () => !crew.list.some(n => n.taken); crew.onTap = n => { if (!reply(n)) say(n, 'pass'); };
  function on(n) {
    if (n.rest > t) return; const pts = []; for (let k = 0; k < 6; k++) { let i = n.i + n.dir * way.gap; if (way.loop) i = (i % (N - 1) + N - 1) % (N - 1); else if (i < 0 || i > N - 1) { n.dir = -n.dir; if (!pts.length) n.rest = t + 6; break; } n.i = i; const [x, z] = L[i], j = Math.max(0, i - 1), dx = L[j + 1][0] - L[j][0], dz = L[j + 1][1] - L[j][1], l = Math.hypot(dx, dz) || 1, q = [x - dz / l * n.side, z + dx / l * n.side]; if (open(...q)) pts.push(q); else if (open(x, z)) pts.push([x, z]); }
    if (pts.length) crew.go(n, pts, { pace: way.pace }); if (n.id === 'lady' && Math.random() < 0.3) n.rest = t + 12 + 4 * Math.random();
  }
  return {
    crew, dog, list: crew.list, get here() { return true; },
    update(dt) {
      t += dt; const real = stage.twin.world === 'real' && !stage.twin.switching; crew.quiet = !real; for (const n of crew.list) { n.o.visible = real; n.shadow.visible = real; } if (dog) dog.group.visible = real; if (!real) return;
      for (const n of crew.list) if (!n.taken && !n.path.length) on(n); else if (n.taken && n.rest > t) n.rest = 0; crew.update(dt); const w = stage.folk?.life?.small.find(s => s.far); if (w && dog) w.mesh.visible = false;
      if (dog) { const n = crew.list[0], s = n.taken ? n.crowd?.stage || 0 : 0; dog.update(dt, n, s ? Math.min(1, 0.4 + 0.3 * s) : 0, p); }
      if (calm() && t - last > 70) { const n = crew.list.find(o => far(p, o.def.x, o.def.z) < 3.2); if (n) { last = t; n.gaze = () => rig.camera.position; setTimeout(() => { if (!n.taken) n.gaze = null; }, 5000); say(n, 'pass'); } }
    },
    dispose() { dog?.dispose(); crew.dispose(); },
  };
}

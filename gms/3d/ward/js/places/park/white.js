// The swan nobody ordered: on the far side of the pond at first, nearer on every visit. js/wildlife/swan.js; where it is: tonight.js
import { createSwan } from '../../wildlife/swan.js';
import { slowly } from '../../wildlife/flesh.js';
import { POND, JETTY, pondD } from './plan.js';
import { RIPPLES } from './ground.js';
import { U } from './shading.js';
import { SHY } from './life.js';
import { nearer } from './tonight.js';
const WAY = [[-30.4, 0.6], [-30.8, -3.4], [-29.0, -7.6], [-26.8, -8.4], [-24.4, -7.6]], REEDS = [-22.0, -8.5];
const path = k => { const u = Math.min(1, Math.max(0, k)) * (WAY.length - 1), i = Math.min(WAY.length - 2, u | 0), f = u - i; return [0, 1].map(q => WAY[i][q] + (WAY[i + 1][q] - WAY[i][q]) * f); };
const free = (x, z) => pondD(x, z) < -0.35 && !(x > JETTY.x1 - 0.6 && Math.abs(z - JETTY.z) < 1.7);
export async function createWhite({ data, group, turn, adopt, sound = () => {} }) {
  let k = data ? nearer(data) : null; SHY.of = null; if (k === null) return null;
  let r = 0, clock = data.clock, crossed = 0; const s = await slowly(() => createSwan({ water: POND.y, free, path, k, sound: (n, at) => sound(n, at), ripple: (x, z, v) => { RIPPLES.pRings.value[r = (r + 1) % 6].set(x, z, U.bTime.value, v); } }), turn); adopt(s.object); group.add(s.object);
  return { swan: s, get k() { return k; }, get crossed() { return !!crossed; }, cross() { crossed = clock = data.clock; s.cross(REEDS); },
    update(dt, hero, camera) {
      // back from over there, or from anywhere: it has come a little nearer meanwhile
      if (Math.abs(data.clock - clock) > 3 && !crossed) { k = nearer(data) ?? k; s.spot(k); } if (crossed && data.clock - crossed > 90) crossed = 0; clock = data.clock; SHY.of = s.pos; const c = camera?.position, p = s.object.position; s.mesh.visible = !c || Math.hypot(p.x - c.x, p.z - c.z) < 60; s.update(dt, hero);
    }, dispose() { SHY.of = null; s.dispose(); s.object.removeFromParent(); } };
}

// A placement state (such as `aftermath`) is a list of blows [id, step, dirX, dirZ, moved?], played into the simulation. So it obeys the same
// rules as damage done in play, and putting everything right leads back to the tidy place. No three.js.
import { LIMITS } from '../twin/kinds.js';
export function applyState(sim, blows) {
  for (const [id, step, x, z, moved] of blows) {
    const e = sim.get(id); if (!e) throw new Error('state names an unknown thing: ' + id);
    if (step > e.step) sim.hit(id, e.health - e.max * LIMITS[step - 1] + (step < 3 ? 0.01 : 0), { x, z }, 'story');
  }
  const data = sim.toJSON(); for (const [id, , , , moved] of blows) if (moved) Object.assign(data.entities[id], moved);
  for (const e of Object.values(data.entities)) { e.due = -1; e.hitAt = -1; }        // nobody has started tidying yet
  data.log = []; data.free = {}; return sim.load(data);
}

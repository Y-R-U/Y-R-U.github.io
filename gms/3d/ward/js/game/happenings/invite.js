// Mum or Dad mentions it once or twice: the station has something of the hero's, and Walter is waiting for an egg (slipper.js, egg.js)
import { invited } from '../reach.js';
export default {
  id: 'invite', places: ['home'],
  create(C, s) {
    let t = 0, calm = 0; const B = C.game.happen.state.beside;
    return { state: s, leave() {}, update(dt) {
      if ((t -= dt) > 0) return; t = 0.5; calm = C.calm() ? calm + 0.5 : 0; if (calm < 12 || C.about()) return;
      for (const [to, id] of [['station', 'slipper'], ['unit', 'egg']]) { const n = (s.n ||= {})[to] || 0; if (n > 1 || B[id]?.step || !invited(C.game.save.data, to) || C.clock - (s.at ?? -1e9) < 600) continue; s.n[to] = n + 1; s.at = C.clock; C.game.tell('today', 'today:' + to); return; }
    } };
  },
};

// After the concert: one lantern after the other goes out over the bandstand, about every two and a half minutes of play, and the band has one part less for each. js/game/tuning.js `complaint`.
// Saved in its own part: { dark: how many are out, at: hour of the game's clock for the next one, quiet: the guests have taken theirs home }
import { TUNE } from '../tuning.js';
import { complaint, swanHere } from '../../places/park/tonight.js';
import { WAY } from './band.js';
import { strike } from './strike.js';
import { BAND as STAND } from '../../places/park/plan.js';
const T = TUNE.complaint;
export const OUT = ["One of the lanterns has gone out. It didn't blow out. It went out like a person leaves a room.", 'Another one. The low notes have gone with it. My knees miss them.', "Two left. The band's playing quieter. I don't think that's in the music.", 'One left. It\'s leaning away from the pond, as far as a lantern can.', "That was the last one. There's somebody at the bandstand. I can't see who. I can see how tall."];
export default {
  id: 'complaint', places: ['home', 'bush', 'park', 'road'],
  create(C, s) {
    const p = C.player.pos, park = C.here === 'park', band = () => C.beside('band'), played = () => !!C.state('band').played, D = C.game.save.data; let look = 0, missed = 0, calm = 0;
    if (s.at !== undefined) s.quiet = 1;
    // the lanterns are before his eyes, and nothing stands on them
    const sees = () => { if (!C.magic || C.fight.engaged || C.fight.down) return false; if (park) return C.far(STAND.x, STAND.z) < 42 && C.facing(STAND.x, STAND.z, 0.55); if (C.here === 'home' && C.stage.place.roomAt(p.x, p.z) !== 'yard') return false; const w = WAY[C.here]; return C.facing(p.x + w[0] * 9, p.z + w[1] * 9, 0.5); };
    const decent = () => { const n = C.about(); return C.free() && !band()?.phase && !C.game.ui.speaking && !(n && (n.id === 'lamps' || n.here && n.seen)); };
    return {
      state: s,
      event(ev) { if (ev.type === 'switch' && ev.phase === 'start' && s.at !== undefined) s.quiet = 1; },
      update(dt) {
        if (!played()) return; if (s.at === undefined) { s.dark = 0; s.at = C.clock + T.first; C.save(); }
        if ((look -= dt) > 0) return; look = 0.25; calm = sees() && decent() ? calm + 0.25 : 0;
        const r = strike(s, C.clock, calm >= 1.5, !(park && C.magic)); if (r === 'missed') { missed = 1; band()?.light(); C.save(); }
        if (r === 'out') { missed = 0; calm = 0; band()?.out(); C.think('out' + s.dark, OUT[s.dark - 1], true); C.game.tell('happen', { id: 'complaint', what: 'out', n: s.dark }); C.save(); }
        if (missed && calm > 0.9 && swanHere(D)) { missed = 0; C.think('out5', OUT[4], true); } else if (missed && calm > 0.9) { missed = 0; C.think('missed' + s.dark, "There's one fewer than there was. I wasn't looking. I think that was the idea."); }
        if (!s.dark && s.quiet && !complaint(D).won && calm > 1) C.think('five', 'Most of the lanterns have gone home with whoever brought them. Five left. One each.');
      },
      leave() {},
    };
  },
};

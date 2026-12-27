// The swan nobody ordered, in both worlds: what is said about her and when. Where she is: js/places/park/tonight.js; her fight: js/mobs/swan, js/game/lair.js
import { nearer } from '../../places/park/tonight.js';
import { POND } from '../../places/park/plan.js';
export default {
  id: 'swan', places: ['home', 'park'],
  create(C, s) {
    const D = C.game.save.data, won = () => D.lairs?.swan?.won || 0, boss = () => { const k = C.fight.keeper; return k?.mob.kind === 'swan' ? k.boss : null; }, white = () => C.stage.folk?.white; let look = 0, still = 0, sat = 0;
    return {
      event(ev) { if (ev.type === 'switch' && ev.phase === 'end') sat = 0; },
      update(dt) {
        if ((look -= dt) > 0) return; look = 0.4; if (nearer(D) === null || !C.free()) return; still = C.calm() ? still + 0.4 : 0;
        // at home they have it from Mrs Pruitt: that it has come, and each time that it has gone off again
        if (C.here === 'home') { if (!C.real || still < 9 || C.game.ui.speaking) return; if (!s.heard) { s.heard = 1; still = -40; C.game.tell('today', 'today:swan'); C.save(); } else if (won() > (s.off || 0)) { s.off = won(); still = -40; C.game.tell('today', 'over:swan'); C.save(); } return; }
        if (C.real) {
          const w = white(); if (!w || still < 1) return; const p = w.swan.pos, d = C.far(p.x, p.z), sees = d < 24 && C.facing(p.x, p.z, 0.6); if (won() > (s.chairs || 0) && C.merv('chairs' + Math.min(2, won()), won() > 1 ? "Chairs. Again. I've started putting them out already folded." : "Somebody's had my chairs over. And there's bread. I'm not asking the swan.")) s.chairs = won();
          if (sees && w.swan.state === 'hiss' && d < 6) C.think('hiss', "It hissed at me. I said sorry. I don't know what for."); if (w.crossed && sees && C.think('reeds', "It's in the reeds. It's got all its feathers. It's looking at me as if it hasn't.")) return;
          if (sees) { if (w.k < 0.5) C.think('far', "There's a swan. Far side. It's looking at me like I'm late."); else if (!won()) C.think('near', "It's nearer than it was. I haven't seen it move."); else C.think('again', "It's coming back this way. It isn't hurrying. It doesn't need to."); }
          if (C.far(POND.x, POND.z) < 14) C.think('ducks', "The ducks have all gone up the other end. Nobody told them to.");
          C.merv('rope', "There's a swan. We don't have a swan. I've put a rope up. It's for my benefit, the rope."); if (w.k > 0.7 && !won()) C.merv('moved', "It was over there yesterday. I moved the rope back a bit. It watched me do it."); return;
        }
        const b = boss(); if (!b || C.fight.engaged) return; const st = b.state, d = C.far(b.b.x, b.b.z), sees = C.facing(b.b.x, b.b.z, 0.5);
        if (st === 'court' && sees && d < 26 && d > 6) C.think(won() ? 'back' : 'there', won() ? "She's back. Same spot. I don't think she's here for the view." : "She's standing where the front row goes. She's as tall as our front door. I checked it against the door in my head.");
        if (st === 'sit' && (sat += 0.4) > 5 && sees && d < 14) C.think('sat', "She's keeping time with her neck. She'd deny it."); if (st === 'sit' && sat > 16) C.think('waltz', "All the lanterns are back. And the low notes. Hello, knees.");
      }, leave() {},
    };
  },
};

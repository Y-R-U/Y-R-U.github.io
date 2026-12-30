// The roses from Merv's hedge, for somebody at home. They take a good part of what has built up there (js/game/react.js); nobody says so.
import { TUNE } from '../tuning.js';
import { cool, relieve } from '../react.js';
import { shapes } from './shapes.js';
let made = null;
export const GIVE = {
  mum: ["For me? Who's done what? Nobody? Oh. Oh, you. Come here. Mind the thorns.", "They're Merv's, aren't they? I know his knots. I'll put them where your dad has to walk round them.", "I'm not crying. It's the pollen. It's a different pollen."],
  dad: ["Roses. For me. I've never had flowers. What do I do, do I stand them in something?", "I'm going to give these to your mum and say they're from me. You'll back me up."],
};
export default {
  id: 'posy', places: ['home'],
  async grow({ stage, forge, turn, game }) { if (!game.bag.goods.posy) return; const M = made = { stage, S: shapes(stage.scene) }; M.o = M.S.posy(); await turn(); await forge.build(stage.scene, forge.meshes(M.o), turn); if (made === M && stage.scene) stage.scene.add(M.o); },
  gone() { if (!made) return; made.o?.removeFromParent(); made.S.dispose(); made = null; },
  create(C, s) {
    const B = C.game.bag, who = () => { const c = C.game.family?.(); return c && ['mum', 'dad'].map(k => c.of(k)).filter(n => n?.here && C.far(n.def.x, n.def.z) < 2).sort((a, b) => C.far(a.def.x, a.def.z) - C.far(b.def.x, b.def.z))[0]; }; let t = 0; s.given ||= 0;
    return {
      state: s,
      offer() {
        if (!B.goods.posy || !C.real || !C.free() || C.game.after.crowd?.busy) return null; const n = who(); if (!n) return null;
        return { text: n.id === 'mum' ? 'Give her the roses' : 'Give him the roses', icon: 'hand', need: 0.6, at: { x: n.def.x, z: n.def.z }, done() {
          const l = GIVE[n.id], k = (s[n.id] = (s[n.id] || 0) + 1) - 1, p = C.game.after.state.react?.places?.home; delete B.goods.posy; s.given++; if (p) relieve(cool(p, C.clock), TUNE.shop.goods.posy.left);
          C.sound('cloth_tidy', { gain: 0.6, rate: 1.4 }); C.game.say(n.id === 'mum' ? 'Mum' : 'Dad', l[k % l.length], 'happen', k); C.game.skills.gain('mending', 25); C.save();
        } };
      },
      update(dt) { if ((t -= dt) > 0 || !B.goods.posy) return; t = 0.5; if (C.calm()) C.think('have' + s.given % 2, s.given % 2 ? 'Roses again. The hedge must be nearly bald on one side.' : "I'm holding a bunch of roses. They're off Merv's hedge. I'm holding them like somebody who does this."); },
      // in the hero's right hand, low in the picture
      late() {
        const o = made?.stage === C.stage && made.o; if (!o) return; o.visible = !!B.goods.posy && C.twin.world === 'real' && !C.twin.switching; if (!o.visible) return; const p = C.player.pos, first = C.rig.view === 'first' && C.rig.blend < 0.5, y = first ? C.rig.yaw + Math.PI : C.player.heading, s1 = Math.sin(y), c1 = Math.cos(y), f = first ? 0.62 : 0.30, r = first ? 0.13 : 0.20, h = first ? 1.10 : 0.94;
        o.position.set(p.x + s1 * f - c1 * r, C.land.at(p.x, p.z) + h + Math.sin(C.player.bob.phase * 6.28) * 0.006 * Math.min(1, C.player.speed), p.z + c1 * f + s1 * r); o.rotation.set(0.28, y, 0.16, 'YXZ');
      },
      leave() { if (made?.o) made.o.visible = false; },
    };
  },
};

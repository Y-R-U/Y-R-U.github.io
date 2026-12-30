// The lost property crate over there has prices on it: hold the button and the book opens at its page (js/game/shop.js, js/ui/shop.js). What Merv makes of it, on this side.
import { BOX } from './lost.js';
import { shapes } from './shapes.js';
export const MERV = { tops: "Somebody's been in the crate and left bottle tops. In rows. I've counted them. It's the right money, if it was money.", jar: "More bottle tops. I've started a jar. Don't look at me like that. It's a good jar.", rose: "Somebody's had six of my roses. Cut on the slant, just above the bud. I can't even be cross. I've tried." };
let made = null;
export default {
  id: 'crate', places: ['park'],
  async grow({ stage, forge, turn }) { const M = made = { stage, S: shapes(stage.scene) }; M.o = M.S.wares(); await turn(); await forge.build(stage.scene, forge.meshes(M.o), turn); if (made === M && stage.scene) stage.scene.add(M.o); },
  gone() { if (!made) return; made.o?.removeFromParent(); made.S.dispose(); made = null; },
  create(C, s) {
    if (made?.stage !== C.stage) return null; const o = made.o; o.position.set(BOX.x, C.land.at(BOX.x, BOX.z), BOX.z); o.rotation.y = BOX.rot;
    const S = C.game.shop.state; let t = 0;
    return {
      state: s, offer: () => C.magic && !C.fight.engaged && !C.fight.down && C.far(BOX.x, BOX.z) < 1.75 && !C.beside('lost')?.forBox() ? { text: 'Look in the crate', icon: 'piece', top: true, need: 0.35, at: BOX, done() { s.seen = 1; C.game.book.open('shop'); } } : null,
      update(dt) {
        o.visible = C.twin.world === 'magic'; if ((t -= dt) > 0) return; t = 0.3; const band = C.beside('band');
        if (C.magic) { if (!s.seen && !band?.phase && !C.fight.engaged && C.far(BOX.x, BOX.z) < 5 && C.facing(BOX.x, BOX.z, 0.6)) C.think('prices', "There are prices on the crate. It's Merv's writing. He's drawn a small coin next to each one, in case."); return; }
        if (S.bought > 0) C.merv('tops', MERV.tops); if (S.posies > 0) C.merv('rose', MERV.rose); if (S.bought > 5) C.merv('jar', MERV.jar);
      },
      event(ev) { if (ev.type === 'switch' && ev.to === 'real' && ev.phase === 'end') o.visible = false; }, leave() { o.visible = false; },
    };
  },
};

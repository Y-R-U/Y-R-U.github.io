// A slipper with the hero's name in it, handed in at the station, and somebody has moved in. Look, knock on the other side, sign for it.
// s.step: 1 seen, 2 knocked, 3 signed for
import { kit } from './errands.js';
export const SPOT = { x: 1.35, z: 7.35, rot: -0.75 }, NEXT = { x: 0.98, z: 7.72, rot: 2.3 }, GIFT = 'mushroom';
export const LINES = {
  see: "That's my old slipper. The left one. Mum's sewn my name in it. There's somebody asleep in it.",
  desk: "Handed in on a Tuesday, love. He'd moved in by the Wednesday. We put a card up. We didn't like to do more than a card.",
  tim: "That's the other tortoise! Sarge, there really are two! I've been saying hello to the wrong one!",
  house: "It's got windows. It's got a door. Somebody's put a step in. It's my slipper, and it's nicer than my room.",
  in: ["Occupied. One room and a toe. No callers after dark.", "Yours, is it? You might have said. I did wonder about the smell.", "Give me five minutes. I've only the one bag."],
  out: "The light's gone off. I can hear packing. It's very small packing.",
  gone: "It's empty. He's sitting next to it, looking the other way. He's left it tidier than I would.",
  sign: ["Sign there. One slipper, left, slightly lived in. And this was in the toe, so I suppose it's yours as well.", "He's giving the biscuit tin a look. I've told Tim to leave the lid off."],
};
let made = null;
export default {
  id: 'slipper', places: ['station'],
  async grow({ stage, forge, turn }) {
    const S = kit(stage.scene), M = made = { stage, S }; M.real = S.slipper(); M.night = S.slipper(true); M.light = S.windows(); M.lodger = S.lodger();
    M.card = S.card(0.20, 0.13, [320, 208], (c, w, h) => { c.fillStyle = '#f2ead2'; c.fillRect(0, 0, w, h); c.strokeStyle = '#2a3b55'; c.lineWidth = 8; c.strokeRect(10, 10, w - 20, h - 20); c.fillStyle = '#2a3b55'; c.textAlign = 'center'; c.font = '700 40px Inter, system-ui, sans-serif'; c.fillText('ONE SLIPPER', w / 2, 74); c.font = '600 34px Inter, system-ui, sans-serif'; c.fillText('LEFT', w / 2, 118); c.fillText('(occupied)', w / 2, 168); });
    M.all = [M.real, M.night, M.light, M.lodger, M.card]; for (const o of M.all) { o.visible = false; o.userData.dynamic = true; await forge.build(stage.scene, forge.meshes(o), turn); } if (made === M && stage.scene) for (const o of M.all) stage.scene.add(o);
  },
  gone() { if (!made) return; for (const o of made.all || []) o.removeFromParent(); made.S.dispose(); made = null; },
  create(C, s) {
    if (made?.stage !== C.stage || !made.all) return null; const M = made, BIG = 1.35; let t = 0, dim = 0, seen = 0, clear = 0;
    const lay = (o, q, y = 0, big = BIG) => { o.position.set(q.x, C.land.at(q.x, q.z) + y, q.z); o.rotation.set(0, q.rot, 0); o.scale.setScalar(big); }, by = () => C.far(SPOT.x, SPOT.z), folk = () => C.stage.folk, stare = id => folk()?.crew.stare(folk().crew.of(id));
    lay(M.real, SPOT); lay(M.night, SPOT, 0, 2.8); lay(M.light, SPOT, 0, 2.8); M.card.position.set(SPOT.x + 0.34, C.land.at(SPOT.x, SPOT.z) + 0.085, SPOT.z - 0.22); M.card.rotation.set(-0.35, SPOT.rot + 0.35, 0, 'YXZ');
    function draw() { const real = C.twin.world === 'real', st = s.step || 0; M.real.visible = real && st < 3; M.card.visible = real && st < 3; M.lodger.visible = real; M.night.visible = !real && st < 3; M.light.visible = !real && st < 2; if (st < 2) { lay(M.lodger, SPOT, 0.030 * BIG, 1.0); const a = SPOT.rot; M.lodger.position.x -= Math.sin(a) * 0.105; M.lodger.position.z -= Math.cos(a) * 0.105; } else lay(M.lodger, NEXT, 0, 1.0); }
    draw();
    return {
      state: s,
      offer() {
        const st = s.step || 0, distance = by();
        if (C.fight.engaged || C.fight.down || distance > 1.6 || C.twin.switching) return null;
        // Let the station offer its notices on the board side of the waiting area.
        const board = C.real && C.sim.get('noticeboard1');
        const low = !!board && C.far(board.x, board.z) < distance;
        if (C.real && !st) return { text: 'Look at the slipper', low, icon: 'read', need: 0.7, bend: true, at: SPOT, done() { s.step = 1; C.think('see', LINES.see, true); C.game.thin.move(-0.2, 7.9); C.save(); } };
        if (C.magic && st === 1) return { text: 'Knock', icon: 'hand', top: true, need: 0.6, bend: true, at: SPOT, done() { s.step = 2; s.talk = 0; C.sound('wood_knock', { at: { x: SPOT.x, y: 0.1, z: SPOT.z }, rate: 2.2, gain: 0.5 }); C.sound('wood_knock', { at: { x: SPOT.x, y: 0.1, z: SPOT.z }, rate: 2.2, gain: 0.5, delay: 0.22 }); C.save(); clear = 0.6; } };
        if (C.real && st === 2) return { text: 'Sign for it', low, icon: 'brush', need: 0.9, bend: true, at: SPOT, done() { s.step = 3; stare('sergeant'); C.game.say('sergeant', LINES.sign[0], 'happen', 0); C.game.found(GIFT); C.game.skills.gain('mending', 40); C.game.skills.gain('gathering', 20); C.sound('cloth_tidy', { gain: 0.8, rate: 1.2 }); C.save(); draw(); } };
        return null;
      },
      update(dt) {
        if (s.step === 2 && C.twin.world === 'magic' && (s.talk || 0) < 4 && (clear -= dt) <= 0 && !C.game.ui.speaking && !C.game.paused) { const i = s.talk || 0; s.talk = i + 1; if (i < 3) C.game.say('Somebody inside', LINES.in[i], 'happen', i); else C.think('out', LINES.out, true); clear = 0.5; }
        const lit = (s.step || 0) < 2 || (s.talk || 0) < 3; if (C.twin.world === 'magic') { M.light.visible = lit; dim += dt; M.light.material.color.setRGB(1, 0.80, 0.44).multiplyScalar(1.05 + 0.10 * Math.sin(dim * 7.3) * Math.sin(dim * 2.1)); }
        if ((t -= dt) > 0) return; t = 0.3; if (!lit) draw(); const st = s.step || 0;
        if (C.magic && st === 1 && by() < 5 && C.facing(SPOT.x, SPOT.z, 0.7)) C.think('house', LINES.house); if (!C.calm()) return;
        if (st === 1 && by() < 6) { if (C.says('desk', 'sergeant', LINES.desk)) { if (!seen) { seen = 1; stare('sergeant'); } if (s.said.desk && C.says('tim', 'constable', LINES.tim) && seen < 2) { seen = 2; stare('constable'); } } }
        if (st === 2 && by() < 3 && C.facing(SPOT.x, SPOT.z, 0.8)) C.think('gone', LINES.gone); if (st === 3 && by() < 9) C.says('tin', 'sergeant', LINES.sign[1]);
      },
      event(ev) { if (ev.type === 'switch' && ev.phase === 'end') draw(); if (ev.type === 'switch' && ev.phase === 'start') for (const o of M.all) o.visible = false; },
      leave() { for (const o of M.all) o.visible = false; },
    };
  },
};

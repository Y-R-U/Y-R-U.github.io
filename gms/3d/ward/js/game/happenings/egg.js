// The egg in the greenhouse of the unit: three days late, and Walter has it up on the board as expected. It goes home in a pocket, is kept warm in the kitchen, and somebody has to be brought back.
// s.step: 1 seen, 2 taken, 3 warmed, 4 in the pocket again, 5 back in the pot for good
import { kit } from './errands.js';
export const POT = { x: 6.62, z: 9.35, rot: -0.7 }, WARM = { x: 6.22, z: -5.25, rot: -0.9 }, GIFT = 'plume';
export const LINES = {
  see: "An egg, in the good pot. There's a ticket on it. It says: due Tuesday.",
  late: "Three days behind. I've kept it up on the board as expected. You don't cancel an egg.",
  shift: "Other Brenda sat on it till Sunday. Then she went off shift. It wants a night somewhere warm. You've got a kitchen.",
  take: "I've got an egg in my pocket. I'm walking like somebody with an egg in the pocket.",
  home: "There. Next to the fridge, where it hums. Mum's put a tea towel down and not asked.",
  big: "That's a lot of egg. It's got a light on. Somebody's up.",
  warm: "Something in there turned over. It put its back against my hands. I've got pins and needles and I'm not moving.",
  crack: "It knocked. I knocked back. It seemed polite.",
  hatch: "There's somebody in the pot. Somebody yellow. It's looking at me as if I'm the one who's late.",
  carry: "She's in my pocket. She's found the crumbs. She's got opinions about them.",
  hello: ["Now arriving. Mind the shell.", "We'll call her Tuesday. Then she'll always know when she was due."],
};
let made = null;
export default {
  id: 'egg', places: ['unit', 'home'],
  async grow({ stage, forge, turn, state }) {
    const st = state('egg').step || 0, home = stage.place.id === 'home'; if (home && (st < 2 || st > 3)) return; const S = kit(stage.scene), M = made = { stage, S, all: [] }, add = o => { M.all.push(o); return o; };
    M.egg = add(S.pot('egg')); M.chick = add(S.pot('chick')); if (home) { const n = S.egg(); M.night = add(n.o); M.shell = n.e; M.u = n.u; }
    else M.card = add(S.card(0.15, 0.10, [300, 200], (c, w, h) => { c.fillStyle = '#e8c77a'; c.fillRect(0, 0, w, h); c.fillStyle = '#3a2f1c'; c.textAlign = 'center'; c.font = '700 46px Inter, system-ui, sans-serif'; c.fillText('DUE', w / 2, 72); c.fillText('TUESDAY', w / 2, 128); c.font = '600 28px Inter, system-ui, sans-serif'; c.fillText('expected', w / 2, 174); }));
    for (const o of M.all) { o.visible = false; o.userData.dynamic = true; await forge.build(stage.scene, forge.meshes(o), turn); } if (made === M && stage.scene) for (const o of M.all) stage.scene.add(o);
  },
  gone() { if (!made) return; for (const o of made.all) o.removeFromParent(); made.S.dispose(); made = null; },
  create(C, s) {
    if (made?.stage !== C.stage) return null; const M = made, home = C.here === 'home', SPOT = home ? WARM : POT; let t = 0, k = 0, glow = 0, held = 0, shown = '';
    const y = C.land.at(SPOT.x, SPOT.z), step = () => s.step || 0, by = () => C.far(SPOT.x, SPOT.z), walter = (id, text) => C.says(id, 'walter', text) && stare(), stare = () => { const f = C.stage.folk?.crew; f?.stare(f.of('walter')); return true; };
    for (const [o, big] of [[M.egg, 1.5], [M.chick, 1.5], [M.night, 2.2]]) if (o) { o.position.set(SPOT.x, y, SPOT.z); o.rotation.y = SPOT.rot; o.scale.setScalar(big); } if (M.card) { M.card.position.set(SPOT.x + 0.10, y + 0.105, SPOT.z + 0.155); M.card.rotation.set(-0.15, 0.35, 0.05, 'YXZ'); }
    function draw() { const real = C.twin.world === 'real', n = step(); M.egg.visible = real && (home ? n === 2 : n < 2); M.chick.visible = real && (home ? n === 3 : n === 5); if (M.card) M.card.visible = real && n < 5; if (M.night) M.night.visible = !real && (n === 2 || n === 3); } draw();
    const go = n => { s.step = n; C.save(); draw(); }, offer = (text, icon, need, done, more) => ({ text, icon, need, bend: true, at: SPOT, done, ...more });
    return {
      state: s,
      offer() {
        const n = step(); if (C.fight.engaged || C.fight.down || by() > 1.6 || C.twin.switching) return null;
        if (home) { if (C.magic && n === 2) return offer('Keep it warm', 'hand', 3.4, () => { held = 0; C.think('crack', LINES.crack, true); C.sound('clay_tidy', { at: { x: SPOT.x, y: 0.4, z: SPOT.z }, rate: 1.7, gain: 0.7 }); go(3); }, { top: true }); if (C.real && n === 3) return offer('Take her back', 'hand', 0.9, () => { C.think('carry', LINES.carry, true); go(4); }); return null; }
        if (!C.real || C.game.after.state.stay) return null; if (!n) return offer('Look at the egg', 'read', 0.7, () => { C.think('see', LINES.see, true); go(1); });
        if (n === 1 && s.said?.shift) return offer('Take the egg home', 'hand', 0.9, () => { C.think('take', LINES.take, true); go(2); });
        if (n === 4) return offer('Put her in the pot', 'leaf', 0.9, () => { stare(); C.game.say('walter', LINES.hello[0], 'happen', 0); C.game.found(GIFT); C.game.skills.gain('mending', 60); C.game.sound('unit:hen', { kind: 0, x: SPOT.x, z: SPOT.z }); go(5); }); return null;
      },
      late(dt) {      // it answers to the hand while it is being held
        if (!M.night?.visible) return; const on = C.game.offer?.text === 'Keep it warm' && C.game.doing > 0, out = step() > 2; held = on ? held + dt : Math.max(0, held - dt * 1.5); const w = out ? 1 : Math.min(1, held / 3.4); k += dt * (1 + 2.4 * w); glow += (0.34 + 0.75 * w - glow) * (1 - Math.exp(-dt * 4)); M.u.glow.value = glow * (1 + 0.16 * Math.sin(k * 2.2)); M.u.crack.value = out ? 1 : Math.max(0, w - 0.35) * 0.9; M.shell.rotation.z = Math.sin(k * 9) * 0.05 * w; if (on && held > 1.4) C.think('warm', LINES.warm);
      },
      update(dt) {
        if ((t -= dt) > 0) return; t = 0.3; const n = step(), q = n + C.twin.world; if (q !== shown && !C.twin.switching) { shown = q; draw(); }
        if (home && C.magic && n === 2 && by() < 5 && C.facing(SPOT.x, SPOT.z, 0.7)) C.think('big', LINES.big); if (!C.calm()) return;
        if (home) { if (n === 2) C.think('home', LINES.home); if (n === 3 && by() < 4 && C.facing(SPOT.x, SPOT.z, 0.8)) C.think('hatch', LINES.hatch); return; }
        if (n === 1 && by() < 7 && !s.said?.shift) { if (!s.said?.late) walter('late', LINES.late); else walter('shift', LINES.shift); } if (n === 5 && by() < 9 && !s.said?.name) walter('name', LINES.hello[1]);
      },
      event(ev) { if (ev.type === 'switch' && ev.phase === 'end') draw(); if (ev.type === 'switch' && ev.phase === 'start') for (const o of M.all) o.visible = false; },
      leave() { for (const o of M.all) o.visible = false; },
    };
  },
};

// Grout's day off: the gnome's place by the hedge is empty, and there is one on the end of the jetty in the park. He does not mind going home as long as nobody sees him walk.
// He has got a taste for it: the next time he is at the lookout, then at the street works, then by the water again.
import * as THREE from 'three';
import { borrow } from './shapes.js';
import { land } from '../../engine/land.js';
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), a = new THREE.Quaternion();
export const TRIPS = [
  { place: 'park', x: -24.5, z: -4.6, rot: -Math.PI / 2, see: "That's our gnome.", gone: "There's a ring in the grass where the gnome goes. There's no gnome in it.", talk: ["Don't look at me. I'm not here.", 'Forty years on one lawn. I wanted to see a pond.', "It's wet. That's all it is. It's a wet lawn.", "You can take me back now. Carry me. I'm not walking. People would talk."] },
  { place: 'bush', x: 26.9, z: -23.2, rot: Math.PI, see: "That's our gnome. He's got the good spot.", gone: 'The gnome\'s ring is empty again. He\'s getting confident.', talk: ['You again. Good. I wanted a witness.', "That's a view, that is. I'd heard about them.", 'It goes all the way to the end. Nobody told me there was an end.', 'Home, then. Both hands this time.'] },
  { place: 'road', x: -4.9, z: -11.4, rot: 0.1, see: "That's our gnome. He's standing about. He fits right in.", gone: "No gnome. There's a bit of cement where he goes.", talk: ["Don't tell them I'm not staff.", "They showed me the plans. It's a hole. They're very proud of it.", 'Forty years I stood still for nothing. Here you get a tea break.', 'Take me back before somebody hands me a shovel.'] },
];
// where nobody else has a gnome
async function gnome() { const [{ propBuilder }, { YARD }] = await Promise.all([import('../../places/kit.js'), import('../../places/home/props_yard.js')]); return propBuilder({ gnome: YARD.gnome }, { gnome: { rects: () => [] } })('gnome').object; }
let made = null;       // { stage, real, him }
export default {
  id: 'grout', places: ['park'], also: ['home'], at: n => [TRIPS[n % 3].place], hint: n => 'today:grout' + (n % 3 || ''), find: 'card', xp: { mending: 90, will: 40 },
  async grow({ stage, forge, turn, game }) {
    const real = ['home', 'park'].includes(stage.place.id) ? stage.built?.buildProp?.('gnome')?.object : await gnome(); if (!real) return; await turn(true); real.name = 'day-off'; real.userData.dynamic = true; real.traverse(m => { if (m.isMesh) m.material = borrow(stage.scene, m.material.name); }); /* not adopt(): his paint is everybody's, and all of it would be dressed for the other world */ real.position.y = -30;
    made = { stage, real, him: null }; const JETTY = TRIPS[(game.happen.state.times?.grout || 0) % 3]; if (stage.place.id === JETTY.place) { const { createGnome } = await import('../../story/home/gnome.js'); await turn(); made.him = createGnome({ twin: stage.twin, scene: stage.scene }, { x: JETTY.x, z: JETTY.z, rot: JETTY.rot }); made.him.object.removeFromParent(); made.him.object.visible = true; await forge.build(stage.scene, forge.meshes(made.him.object), turn); made.him.object.visible = false; }
    await forge.build(stage.scene, forge.meshes(real), turn); if (stage.scene) { stage.scene.add(real); if (made.him) stage.scene.add(made.him.object); }
  },
  // the hero has gone somewhere else
  gone() { if (!made) return; made.him?.dispose(); made.real.removeFromParent(); made.real.traverse(m => m.geometry?.dispose()); made = null; },
  create(C, s) {
    if (made?.stage !== C.stage && C.here !== 'home') return null;
    const trip = TRIPS[C.times('grout') % 3], JETTY = trip, TALK = trip.talk, M = made?.stage === C.stage ? made : null, home = C.here === 'home', p = C.player.pos, e = home ? C.sim.get('gnome1') : null, spot = home ? { x: e.home.x, z: e.home.z } : null; let said = 0, next = 0, k = 0, mouth = 0, t = 0;
    // his place at home: nobody in it, and nobody comes back by himself while this is on
    const show = on => { const w = C.twin.skins.real.get('gnome1'); w.object.scale.setScalar(on ? 1 : 1e-4); C.write(C.twin.handles.real.get('gnome1')); };
    if (home && !s.back) { if (e.step) C.sim.repair(e.id, 'story', true); C.sim.send(e.id, 1800); show(false); }
    s.at ||= null; if (C.here === trip.place && !s.at && !s.carry) s.at = [JETTY.x, JETTY.z];
    const lying = () => s.at && (s.where || trip.place) === C.here, place = (o, x, z, y = land.at(x, z), rot = JETTY.rot) => { o.position.set(x, y, z); o.rotation.set(0, rot, 0); };
    function down() { s.carry = false; const x = p.x - Math.sin(C.rig.yaw) * 0.55, z = p.z - Math.cos(C.rig.yaw) * 0.55, ok = C.stage.world.free(x, z); s.at = ok ? [x, z] : [p.x, p.z]; s.where = C.here; C.save(); }
    // both arms round him, in front of the chest
    function hug(dt) {
      k += (1 - k) * (1 - Math.exp(-dt * 6)); const ch = C.player.character, B = ch.rig?.B, first = C.rig.view === 'first' && C.rig.blend < 0.5, yaw = first ? C.rig.yaw + Math.PI : ch.object.rotation.y, d = first ? 0.62 : 0.25, y = land.at(p.x, p.z);
      if (B && !first) for (const [side, m] of [['r', 1], ['l', -1]]) { B['upperarm_' + side].quaternion.slerp(a.setFromAxisAngle(X, -0.45).multiply(q.setFromAxisAngle(Y, m * 0.25)), k); B['lowerarm_' + side].quaternion.slerp(a.setFromAxisAngle(X, -1.3).multiply(q.setFromAxisAngle(Y, m * 0.55)), k); }
      M.real.position.set(p.x + Math.sin(yaw) * d, y + (first ? 0.92 : 0.99) + Math.abs(Math.sin(t * 7)) * 0.012 * Math.min(1, C.player.speed), p.z + Math.cos(yaw) * d); M.real.rotation.set(0, yaw, 0);
    }
    return {
      unseen: () => !s.carry && (home || C.here !== trip.place || C.unseen(JETTY.x, JETTY.z)),
      event(ev) { if (ev.type === 'switch' && ev.phase === 'start' && s.carry) down(); },
      stay: () => said > 0 && said < TALK.length && !!lying() && C.far(s.at[0], s.at[1]) < 5,
      offer() {
        if (!C.real || !M) return null;
        if (s.carry) return home && C.far(spot.x, spot.z) < 1.5 ? { text: 'Put him back', icon: 'hand', need: 0.7, bend: true, at: spot, done() { s.carry = false; s.back = true; M.real.position.y = -30; e.back = C.sim.t; C.sound('clay_tidy', { at: spot }); C.touched(); show(true); C.think('home', "There. Facing the hedge. He looks the same. I think he's tanned.", true); } } : null;
        return lying() && C.far(s.at[0], s.at[1]) < 1.35 ? { text: 'Pick him up', icon: 'hand', need: 0.6, bend: true, at: { x: s.at[0], z: s.at[1] }, done() { s.carry = true; s.at = null; k = 0; C.touched(); C.sound('clay_knock', { gain: 0.6, rate: 0.8 }); C.think('up', "He's heavier than he looks. Come on. Home.", true); C.save(); } } : null;
      },
      update(dt) {
        t += dt; if (!M) return; if (home && !s.back && e.back < C.sim.t + 300) e.back = C.sim.t + 1800;
        if (s.back) { if (e.state === 'here' && t > 0.2 && C.think('home', "There. Facing the hedge. He looks the same. I think he's tanned.", true)) { C.deeds.grout = trip.place; C.game.tell('today', 'over:grout'); C.done(); } return; }
        const him = M.him, magic = C.twin.world === 'magic', on = lying();
        if (s.carry && C.real) { /* see late */ } else if (on) place(M.real, s.at[0], s.at[1]); else M.real.position.y = -30; M.real.visible = !magic;
        if (him) {
          him.object.visible = magic && !!on; if (magic && on) {
            const d = C.far(s.at[0], s.at[1]); him.stand(s.at[0], s.at[1]); if (!him.up) him.wake(true); mouth = Math.max(0, mouth - dt); him.mouth = () => mouth > 0 ? 0.35 + 0.35 * Math.abs(Math.sin(t * 11)) : 0; him.update(dt, C.rig.camera.position); him.object.position.y += land.at(s.at[0], s.at[1]);
            if (d < 2.8 && C.free() && !C.fight.engaged && !C.fight.down && said < TALK.length && t > next) { const l = TALK[said]; C.game.ui.line('Grout', l, Math.max(3, 1.6 + l.length * 0.06)); C.game.tell('say', { who: 'grout', group: 'happen', index: said, text: l }); mouth = 0.5 + l.length * 0.05; said++; next = t + mouth + 2.2; C.touched(); }
          }
        }
        if (!C.calm()) return;
        if (home) { if (!s.carry && C.far(spot.x, spot.z) < 3.4 && C.facing(spot.x, spot.z)) C.think('gone', trip.gone); return; }
        if (on && C.far(s.at[0], s.at[1]) < 7 && C.facing(s.at[0], s.at[1])) C.think('see', trip.see);
        if (on && C.here === 'park') C.merv('merv', "There's a gnome on my jetty. He's not mine. Mine's by the shed.");
      },
      late(dt) { if (M && s.carry && C.real) hug(dt); },
      leave(ended) { if (M) { M.real.position.y = -30; if (M.him) M.him.object.visible = false; } if (home && !s.back && ended) { e.back = C.sim.t; show(true); } },
    };
  },
};

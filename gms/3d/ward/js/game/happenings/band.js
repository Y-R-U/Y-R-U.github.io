// The bandstand over there: a mouse with nothing to play, then more of them, and a lantern for each. Lanterns can be seen from a long way off.
// One evening they are all there, and there is an audience. The hero may come and go as he likes: they wait.
import { BAND as PARTS, complete, players } from './things.js';
import { HOLD, shapes } from './shapes.js';
import { BOX } from './lost.js';
import { createTroupe, keep } from './troupe.js';
import { createLanterns } from './lanterns.js';
import { createBand } from '../../audio/band.js';
import { BAND as STAND } from '../../places/park/plan.js';
import { LANTERNS, complaint, swanHere } from '../../places/park/tonight.js';
import { TUNE } from '../tuning.js';
const B = TUNE.band, X = STAND.x, Z = STAND.z, FRONT = { x: X, z: Z + 6.4 };
// who plays what, and where they sit
const SEATS = [{ key: 'comb', kind: 'mouse', x: X - 0.1, z: Z - 0.9, seed: 3 }, { key: 'bell', kind: 'rat', x: X + 1.35, z: Z - 0.35, seed: 8 }, { key: 'tin', kind: 'thorn', x: X - 1.45, z: Z - 1.15, seed: 4 }, { key: 'hose', kind: 'mouse', x: X + 1.15, z: Z - 1.75, seed: 12 }, { key: 'lid', kind: 'rat', x: X - 0.35, z: Z - 2.15, seed: 21 }];
const CROWD = [{ key: 'a', kind: 'rat', x: X - 0.7, z: Z + 4.75, seed: 31 }, { key: 'b', kind: 'mouse', x: X + 1.2, z: Z + 5.0, seed: 17 }, { key: 'c', kind: 'thorn', x: X - 1.9, z: Z + 5.4, seed: 9 }];
// towards the park, from everywhere else; and how much higher, over tall trees
export const WAY = { home: [0.75, 0.66], road: [-0.84, 0.54], bush: [-0.95, 0.31, 13] }, IDLE = { mouse: ['preen', 4.6], rat: ['scout', 2.8], thorn: ['shake', 2.0] }, LISTEN = { mouse: ['sniff', 3.2], rat: ['sniff', 2.4], thorn: ['mutter', 3.4] };
export const JOIN = ["It's got a comb. It's playing the comb. It's better at it than I'd be.", "There's a rat up there now, with a bell. It waits. Then it's very busy. Then it waits.", "Somebody's joined them who's mostly twigs. It shakes. I think it's meant to.", "They've found somebody for the low notes. I can feel it in my knees.", "That's all of them. They keep looking at the empty grass. Then at me."];
const POND = { x: -22, z: -9 };
const NEAR = 0.6;      // they hang in front of the sky, which is no further away than about 45 m
let made = null, tune = null;
export default {
  id: 'band', places: ['home', 'bush', 'park', 'road'],
  async grow({ stage, forge, turn, game, state }) {
    const M = { stage, L: createLanterns(), S: null, held: {}, crate: null }, l = [M.L.mesh]; made = M;
    if (stage.place.id === 'park') { M.S = shapes(stage.scene); for (const id of PARTS) l.push(M.held[id] = M.S.thing(id, true)); l.push(M.crate = M.S.crate(true)); await turn(); const n = {}; for (const q of [...SEATS, ...CROWD]) n[q.kind] = (n[q.kind] || 0) + 1; await game.fight.mobs?.warmSteps?.(forge, stage.scene, turn, { mouse: n.mouse + 1, rat: n.rat + 2, thorn: n.thorn + 1 }); }
    for (const o of l) await forge.build(stage.scene, forge.meshes(o), turn); if (made !== M || !stage.scene) return; for (const o of l) stage.scene.add(o); void state;
  },
  gone() { tune?.stop(0.3); if (!made) return; made.L.mesh.removeFromParent(); made.L.dispose(); for (const id in made.held) made.held[id].removeFromParent(); made.crate?.removeFromParent(); made.S?.dispose(); made = null; },
  create(C, s) {
    if (made?.stage !== C.stage) return null; const M = made, park = C.here === 'park', p = C.player.pos, lost = () => C.state('lost'), who = () => players({ in: lost().in || [] }), n = () => who().length, D = C.game.save.data, dark = () => D.lairs?.swan?.won ? 0 : complaint(D).dark || 0, awake = () => swanHere(D) ? [] : who().slice(0, LANTERNS - dark());
    let phase = '', pt = 0, bars = 0, hush = 0, rise = s.played ? 1 : 0, shown = -1, slow = 0, crowdT = 0, seen = 0, bounce = 0, t = 0, fade = 0; const beat = {};
    if (complete({ in: lost().in || [] }) && s.ready === undefined) s.ready = C.clock + B.ready;
    const evening = () => !s.played && s.ready !== undefined && C.clock >= s.ready, busy = () => phase === 'play' || phase === 'end';
    // they come up one by one; before there is a comb the mouse is there all the same
    const seats = () => SEATS.filter((q, i) => !i || who().includes(q.key)), crowd = () => phase || s.played && crowdT > 0 ? CROWD : [];
    const front = { x: X, z: Z + 5 }, back = { x: X, z: Z - 1 };
    function player(q, m, dt, h) {
      h.slow(m, dt); const look = hush > 0 || phase === 'end' ? p : phase === 'wait' && Math.sin(t * 0.7 + q.seed) > 0.2 ? FRONT : front; h.turn(m, dt, look, 0.6); if (hush > 0 || phase === 'end' || phase === 'bow') { if (phase === 'bow' && !q.bow) { q.bow = 1; h.act(m, 'taunt', 'taunt', 1.8); return; } m.act = 'wait'; return; }
      if (who().includes(q.key) && !awake().includes(q.key)) { h.turn(m, dt, swanHere(D) ? front : POND, 0.5); m.act = 'wait'; return; }
      const plays = who().includes(q.key); if (plays) keep(m, IDLE[m.kind][0], IDLE[m.kind][1] / (phase === 'play' ? 1.3 : 1)); else keep(m, 'sniff', 3.2); if (plays && m.u > 0.7 && m.kind !== 'thorn') m.t = m.dur * 0.3;
    }
    function guest(q, m, dt, h) { const at = h.go(m, dt, q.x, q.z, 1.3, { near: 0.15 }); if (!at && Math.hypot(m.x - q.x, m.z - q.z) > 0.3) { m.act = 'move'; return; } h.slow(m, dt); h.turn(m, dt, hush > 0 ? p : back, 0.7); if (phase === 'bow' && !q.bow) { q.bow = 1; h.act(m, 'taunt', 'taunt', 2.2); return; } keep(m, ...LISTEN[m.kind]); }
    const hit = () => { if (hush <= 0) { C.think('hit', "I've hit the band. They've stopped. They're all looking at me.", true); C.sound('metal_knock', { at: STAND, rate: 0.8 }); } hush = 6; };
    const band = createTroupe(C, { x: X, z: Z, list: seats, own: player, hurt: hit }), people = createTroupe(C, { x: FRONT.x, z: FRONT.z, list: crowd, own: guest, hurt: hit });
    // lanterns: over the stand itself, or small and far away in the direction of the park
    function light() {
      const five = s.played && complaint(D).quiet && !D.lairs?.swan?.won, k = five ? LANTERNS : n() + 1 + (s.played ? 5 : 0), out = dark(), l = [], d = WAY[C.here]; for (let i = 0; i < k; i++) { const a = i * 2.4, up = (i % 5) * 1.25 + (i % 2) * 0.6 + rise * (3.5 + (i * 7 % 4)); if (park) { const w = (i - (k - 1) / 2) * 0.46; l.push({ x: X + Math.sin(w) * 4.7, y: STAND.y + 2.9 + (i % 3) * 0.75 + rise * (3.5 + (i * 7 % 5)), z: Z + Math.cos(w) * 4.7, size: 0.21 }); } else { const q = (Math.sin(a) * (1.2 + 0.35 * i)) * 1.9; l.push({ x: p.x + (d[0] * 60 - d[1] * q) * NEAR, y: C.land.at(p.x, p.z) + 1.6 + (12 + (d[2] || 0) + up * 1.7) * NEAR, z: p.z + (d[1] * 60 + d[0] * q) * NEAR, size: 0.66 * NEAR }); } } if (out) l.forEach((q, i) => { q.lit = i < l.length - out ? 1 : i === l.length - out ? fade : 0; }); M.L.set(l);
    }
    function music(dt) {
      const a = C.game.audio; if (!a?.running) return; tune ||= createBand(a.core); const d = C.far(X, Z), calm = !C.fight.engaged, on = C.magic && !C.game.paused && hush <= 0 && phase !== 'end' && phase !== 'bow';
      const still = park && !awake().length && d < 16, loud = still ? 0 : park ? 1.15 / (1 + (Math.max(0, d - 3) / 9) ** 1.5) : n() ? 0.10 * (calm ? 1 : 0.4) : 0; if (!on || loud < 0.02) { tune.stop(0.4); if (!C.magic || !busy()) a.music.aside?.(0); return; }
      const w = WAY[C.here], dx = park ? X - p.x : w[0], dz = park ? Z - p.z : w[1], l = Math.hypot(dx, dz) || 1, y = C.rig.yaw; tune.play(awake(), awake().length ? loud : loud * 0.7, d < 1 && park ? 0 : (dx * Math.cos(y) - dz * Math.sin(y)) / l * 0.6, park ? Math.min(1, d / 60) : 0.9, phase === 'play' && bars > 15 ? 1.16 : park && !calm && d < 20 ? 1.22 : 1);
      a.music.aside?.(park && n() ? Math.min(0.92, loud * 1.4) : 0); tune.update(); const b = tune.beat(); if (b) bounce = b === 2 ? 1 : 0.55; bounce *= Math.exp(-dt * 7);
    }
    // from outside the hero's back would be all there is to see
    function watch() { const d = C.far(X, Z), on = park && C.magic && band.here && !C.fight.engaged && d > 2.2 && d < 11 && C.facing(X, Z, 0.7) && C.free(); C.rig.watch(on ? 0.13 : null); }
    function hold() { for (const id of PARTS) { const o = M.held[id], q = band.of(id); o.visible = !!q && who().includes(id) && q.m.state !== 'arrive' && C.twin.world === 'magic'; if (!o.visible) continue; const m = q.m, h = HOLD[id], c = Math.sin(m.yaw), e = Math.cos(m.yaw), k = m.size, i = PARTS.indexOf(id), wag = bounce * (i % 2 ? 1 : -1); o.scale.setScalar(h.s * k); o.position.set(m.x + c * h.z * k, C.land.at(m.x, m.z) + h.y * k + bounce * 0.05, m.z + e * h.z * k); o.rotation.set(h.r[0], m.yaw, h.r[2] + wag * 0.16, 'YXZ'); } }
    function show(dt) {
      pt += dt; const near = C.far(FRONT.x, FRONT.z) < 7.5;
      if (phase === 'wait') { if (near && pt > 2) { C.think('wait', "There are people on the grass. Well. Not people.", true); if (people.all.length === CROWD.length && pt > 6) { phase = 'play'; pt = 0; bars = 0; tune?.again(); } } }
      else if (phase === 'play') { bars = pt / 1.23; if (pt > 6 && s.deeds !== 1 && near) { const D = C.deeds, l = D.thief ? ['spoon', "The pale one at the front's got a spoon. It's keeping time. I know that spoon."] : D.queue ? ['line', 'They queued for the grass. All of it was free. They queued.'] : ['sides', "The rat's on the left and the mouse is on the right. Nobody's said anything yet."]; if (C.think(l[0], l[1])) s.deeds = 1; } if (pt > 20 && near && C.fight.keeper?.asleep) C.think('emperor', "The Emperor's behind me. He's pretending he hasn't noticed the music. One of his feet has."); // after the second time through, on its last note
        if (pt > 38 || tune?.playing && tune.bar >= 2 * tune.long) { phase = 'end'; pt = 0; } }
      else if (phase === 'end') { if (pt > 1.5 && near) C.think('end', "They've stopped. They're all looking at me. I think it's my bit.", true); if (pt > 45) { phase = 'play'; pt = 0; tune?.again(); } }
      else if (phase === 'bow') { rise = Math.min(1, rise + dt / 7); light(); if (pt > 3 && !C.game.ui.speaking) C.think('bow', "I clapped. It's a very quiet park, to clap in.", true); if (pt > 9) { phase = ''; crowdT = 200; C.game.episode.beat(); C.save(); } }
    }
    const api = {
      state: s, light, dim: () => fade,
      // one goes out
      out() { fade = 1; light(); C.sound('lantern_out', park ? { at: STAND } : { gain: 0.5 }); },
      // on the evening itself nobody has come to fight
      crew() { if (!park || !evening()) return false; phase = 'wait'; pt = 0; return true; }, peace: () => !!phase, stay: () => busy() && C.far(X, Z) < 22, own: park,
      event(ev) { if (ev.type !== 'switch') return; if (ev.phase === 'start') { if (ev.to === 'real') { phase = ''; tune?.stop(0.5); C.game.audio?.music.aside?.(0); } band.leave(); people.leave(); } if (ev.phase === 'end') { if (ev.to === 'magic') { crowdT = s.played && dark() < 3 && !swanHere(D) ? 400 : 0; shown = -1; } else { M.L.mesh.visible = false; for (const id in M.held) M.held[id].visible = false; if (M.crate) M.crate.visible = false; if (s.played && park) seen = 1; } } },
      offer() {
        if (!park || !C.magic || C.fight.engaged) return null; if (phase === 'end' && C.far(FRONT.x, FRONT.z) < 9) return { text: 'Clap', top: true, icon: 'hand', need: 0.9, at: STAND, done() { phase = 'bow'; pt = 0; s.played = 1; for (let i = 0; i < 9; i++) C.sound('cloth_knock', { delay: i * 0.21, rate: 1.7 + (i % 3) * 0.1, gain: 0.9, every: 0 }); for (const q of [...band.all, ...people.all]) q.bow = 0; C.game.skills.gain('will', 160); C.game.skills.gain('gathering', 80); C.game.found('bill'); C.game.tell('happen', { id: 'band', what: 'done' }); C.save(); } };
        const id = C.beside('lost')?.forBox(), d = Math.min(C.far(BOX.x, BOX.z), C.far(X, Z + 1.4)); if (!id || d > 1.9) return null; return { text: 'Hand it over', top: true, icon: 'hand', need: 0.6, at: { x: X, z: Z - 0.9 }, done() { lost().in.push(id); C.beside('lost').put(id); C.sound('find'); C.think('hand', 'It took it off me with both hands. It said nothing. It was quite moving.', true); } };
      },
      update(dt) {
        t += dt; if (fade > 0) { fade = Math.max(0, fade - dt / 0.7); if (park) light(); } if (C.magic) { hush = Math.max(0, hush - dt); crowdT = Math.max(0, crowdT - dt); if (phase) show(dt); if (park) { band.update(dt); people.update(dt); } M.L.mesh.visible = park ? n() > 0 || t > 0 : n() > 0; M.L.tick(dt); if (!park || shown !== n() + (s.played ? 9 : 0)) { if (!park) { if ((slow -= dt) < 0) { slow = 0.05; light(); } } else { shown = n() + (s.played ? 9 : 0); light(); } } if (M.crate && !M.crate.visible) { M.crate.visible = true; M.crate.position.set(BOX.x, C.land.at(BOX.x, BOX.z), BOX.z); M.crate.rotation.y = BOX.rot; } } music(dt); watch();
        if (!park) { if (!C.magic || !n() || C.fight.engaged || C.here === 'home' && C.stage.place.roomAt(p.x, p.z) !== 'yard') return; const w = WAY[C.here]; seen = C.facing(p.x + w[0] * 9, p.z + w[1] * 9, 0.55) ? seen + dt : 0; if (seen > 1.2) { if (s.played ? !dark() && C.think('far2', "The lanterns are still up. That's the park, over there.") : n() < 3 ? C.think('far', "There are lights over there, above the trees. They weren't there before.") : C.think('far1', "More lights over the park. And somebody practising.")) seen = -20; } return; }
        if (complete({ in: lost().in || [] }) && s.ready === undefined) s.ready = C.clock + B.ready;
        if (C.real && s.played && seen && (seen += dt) > 6 && C.think('tune', "I've got a tune in my head. It goes wrong near the end. I like that bit.")) seen = 0;
        if (C.magic && !phase && band.here && C.far(X, Z) < 13 && !C.fight.engaged && C.facing(X, Z, 0.8)) { if (!n()) C.think('alone', "There's a mouse on the bandstand, on its own. It's tapping its foot. It hasn't got anything to play."); else if (!s.played) C.think('join' + n(), JOIN[n() - 1]); }
      },
      late() { if (park && C.twin.world === 'magic') hold(); }, get phase() { return phase; }, band, people, get tune() { return tune; },
      leave() { C.rig.watch(null); band.leave(); people.leave(); tune?.stop(0.3); C.game.audio?.music.aside?.(0); M.L.mesh.visible = false; for (const id in M.held) M.held[id].visible = false; if (M.crate) M.crate.visible = false; },
    };
    return api;
  },
};

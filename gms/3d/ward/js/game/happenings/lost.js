// Lost things: every few minutes something small lies where a creature went down. It goes in the pocket, and there is somewhere it belongs. Nobody asks for it.
import { THING, due, fresh, OUTDOORS } from './things.js';
import { IN_BOX, shapes } from './shapes.js';
import { TUNE } from '../tuning.js';
import { BAND as STAND } from '../../places/park/plan.js';
export const BOX = { x: STAND.x - 1.45, z: STAND.z + 1.55, rot: 0.35 }, TABLE = { x: 19.4, z: 5.6 };
const T = TUNE.lost, BIG = 1.5;      // BIG: a phone is small, and so is a comb
let made = null;
export default {
  id: 'lost', places: OUTDOORS,
  async grow({ stage, forge, turn, state }) {
    const S = shapes(stage.scene), s = state('lost'); made = { stage, S, at: {}, crate: null, glint: null }; const l = [], add = o => { l.push(o); return o; };
    // only what can still be seen here: those to come, and those in the box
    for (const id in THING) if (!s.done?.includes(id) || stage.place.id === 'park') { made.at[id] = add(S.thing(id)); await turn(); } if (stage.place.id === 'park') made.crate = add(S.crate()); if (Object.keys(made.at).length) made.glint = add(S.glint());
    for (const o of l) await forge.build(stage.scene, forge.meshes(o), turn); if (made?.stage !== stage || !stage.scene) return; for (const o of l) stage.scene.add(o);
  },
  gone() { if (!made) return; for (const id in made.at) made.at[id].removeFromParent(); made.crate?.removeFromParent(); made.glint?.removeFromParent(); made.S.dispose(); made = null; },
  create(C, s) {
    if (made?.stage !== C.stage) return null; for (const [k, v] of Object.entries(fresh())) if (s[k] === undefined) s[k] = v; s.done ||= [];
    const M = made, p = C.player.pos, park = C.here === 'park', merv = () => C.stage.folk?.gardener?.of('gardener')?.def; let fell = null, fought = 0, t = 0;
    if (s.next === null) s.next = C.clock + T.first; if (s.at && s.at.place !== C.here && C.clock - s.at.t > T.gone) s.at = null;
    if (park) C.stage.world.add({ x: BOX.x, z: BOX.z, hw: 0.32, hd: 0.22, s: Math.sin(BOX.rot), c: Math.cos(BOX.rot), tag: 'crate' });
    // somewhere open beside the spot where it went down if the hero is looking that way, else a few steps ahead; never under the feet
    function lay() {
      const it = due(s, C.here, C.clock); if (!it || !fell || C.stage.place.rooms[C.stage.place.roomAt(p.x, p.z)] && C.here === 'home' && C.stage.place.roomAt(p.x, p.z) !== 'yard') return;
      const o = C.far(fell.x, fell.z) < 6 && C.facing(fell.x, fell.z, 0.45) ? fell : { x: p.x - Math.sin(C.rig.yaw) * 2.8, z: p.z - Math.cos(C.rig.yaw) * 2.8 }; let q = null;
      for (let r = 0; r < 3.2 && !q; r += 0.4) for (let i = 0; i < 9 && !q; i++) { const a = i * 0.7 + r, x = o.x + Math.cos(a) * r, z = o.z + Math.sin(a) * r, R = C.stage.place.roomAt(x, z); if (R !== null && (C.here !== 'home' || R === 'yard') && C.stage.world.free(x, z) && C.far(x, z) > 1.1 && C.far(x, z) < 8) q = { x, z }; }
      if (q) { s.at = { id: it.id, place: C.here, x: +q.x.toFixed(2), z: +q.z.toFixed(2), t: C.clock }; C.save(); }
    }
    const put = (id, o) => { s.pocket = s.pocket.filter(q => q !== id); s.done.push(id); C.save(); C.game.skills.gain('gathering', 14); C.game.tell('lost', { id, what: 'home', in: s.in.length }); void o; };
    // the thing for the box that has been in the pocket longest
    const forBox = () => s.pocket.find(id => THING[id].to === 'box');
    function draw() { const real = C.real; for (const id in M.at) { const o = M.at[id], here = s.at?.id === id && s.at.place === C.here, inside = park && s.in.includes(id); o.visible = real && (here || inside || park && id === 'knight' && !!s.chess); if (!o.visible) continue; if (here) { const y = M.S.lie(o, id); o.scale.setScalar(BIG); o.position.set(s.at.x, C.land.at(s.at.x, s.at.z) + y + 0.03, s.at.z); } else if (inside) { const [x, y, z, r] = IN_BOX[id], c = Math.cos(BOX.rot), n = Math.sin(BOX.rot); o.scale.setScalar(1); o.rotation.set(0, r + BOX.rot, 0); o.position.set(BOX.x + x * c + z * n, C.land.at(BOX.x, BOX.z) + y, BOX.z + z * c - x * n); } else { o.scale.setScalar(1.6); o.rotation.set(0, 0.7, 0); o.position.set(TABLE.x + 0.1, C.land.at(TABLE.x, TABLE.z) + 0.756, TABLE.z + 0.05); } } if (M.crate) { M.crate.visible = real; M.crate.position.set(BOX.x, C.land.at(BOX.x, BOX.z), BOX.z); M.crate.rotation.y = BOX.rot; } }
    return {
      state: s, forBox, put,
      event(ev) { if (ev.type === 'switch' && ev.phase === 'start') { if (ev.to === 'magic') { fell = null; fought = 0; } for (const id in M.at) M.at[id].visible = false; } if (ev.type === 'switch' && ev.phase === 'end') { if (ev.to === 'real') lay(); draw(); } },
      heard(e) { if (e.name === 'beaten' && e.data?.kind) { fell = { x: e.data.x, z: e.data.z }; fought++; } },
      offer() {
        if (!C.real) return null; const a = s.at;
        if (a?.place === C.here && C.far(a.x, a.z) < 1.65) return { text: 'Pick it up', icon: 'hand', need: 0.5, bend: true, at: a, done() { s.pocket.push(a.id); s.got++; s.at = null; s.next = C.clock + T.pause[0] + Math.random() * (T.pause[1] - T.pause[0]); C.sound(a.id === 'glove' ? 'cloth_tidy' : a.id === 'knight' ? 'clay_tidy' : 'metal_tidy', { gain: 0.7, rate: 1.5 }); if (a.id === 'bell') C.sound('metal_knock', { rate: 2.6, gain: 0.4, delay: 0.35 }); C.think('up_' + a.id, THING[a.id].up, true); C.save(); draw(); } };
        if (!park || !s.pocket.length) return null; const id = forBox();
        if (id && C.far(BOX.x, BOX.z) < 1.75) return { text: 'Put it in the box', icon: 'hand', need: 0.6, bend: true, at: BOX, done() { s.in.push(id); put(id); C.sound('wood_tidy', { at: BOX }); C.think('in_' + id, INTO[s.in.length - 1], true); draw(); } };
        const g = merv(); if (s.pocket.includes('glove') && g && C.far(g.x, g.z) < 2.1) return { text: 'Give him the glove', icon: 'hand', need: 0.5, at: { x: g.x, z: g.z }, done() { put('glove'); C.stage.folk.gardener.stare(); C.game.say('gardener', "That's my glove. That's been gone since the spring. I've been wearing the other one on alternate hands.", 'lost', 0); } };
        if (s.pocket.includes('knight') && C.far(TABLE.x, TABLE.z) < 1.7) return { text: 'Put it on the board', icon: 'hand', need: 0.5, at: TABLE, done() { s.chess = 1; put('knight'); C.sound('clay_tidy', { at: TABLE }); C.think('knight', "There. I don't know whose go it is. I've left it looking keen.", true); draw(); } };
        return null;
      },
      late(dt) { if (M.glint) M.glint.visible = C.real && s.at?.place === C.here && M.S.shine(M.glint, dt, C.rig.camera.position, s.at.x, C.land.at(s.at.x, s.at.z) + 0.07, s.at.z); },
      update(dt) {
        if ((t -= dt) > 0) return; t = 0.25; draw(); const a = s.at, G = C.game;
        // the first look round, just back, is when it is noticed: also while somebody may still be on the way
        if (a?.place === C.here && C.real && !G.busy && !G.paused && !G.episode.sensing && !G.ui.speaking && C.far(a.x, a.z) < 6 && C.facing(a.x, a.z, 0.75)) C.think('see_' + a.id, THING[a.id].see, true);
        if (!C.calm()) return;
        if (park) { if (s.in.length && !s.at) C.merv('box' + s.in.length, MERV[s.in.length - 1]); else if (forBox()) C.merv('box0', 'Lost property goes in the crate, on the bandstand. Nobody ever comes. I still put the crate out.'); }
        if (C.here === 'home' && forBox() && C.clock - (s.told ?? -1e9) > 900) { s.told = C.clock; C.game.tell('today', 'today:lost'); }
      },
      leave() { for (const id in M.at) M.at[id].visible = false; if (M.crate) M.crate.visible = false; if (M.glint) M.glint.visible = false; },
    };
  },
};
export const INTO = ['One comb. It looks a bit lonely in there.', 'Comb, bell. It\'s nearly a collection.', "That's three. The box has stopped looking sad.", "I've put the funnel so it can see out.", "That's the lid on it. The box is full."];
export const MERV = ['A comb. Forty-one years, and somebody finally hands something in.', "That bell's off a red bicycle. Don't ask me how I know. It went in the pond.", "Don't shake that tin. I shook it. I've had to sit down.", "I've had a go on that funnel. Before you say anything, I wiped it.", 'Never had a full box before. I keep walking past it on purpose.'];

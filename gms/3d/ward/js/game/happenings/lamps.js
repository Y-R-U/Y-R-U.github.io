// Lamps out: in the park all the lamps that burn lean the same way. Over there none of them burns, nor does anything else, and only a spell gives light.
// Belongs to the park and is fetched there, not at home.
import { complaint, swanHere } from '../../places/park/tonight.js';
let DARK = null, setStill = null, LAMPS = null;
const IDS = [1, 4, 6, 8, 10, 11, 13, 14].map(i => 'parklamp' + i), ENOUGH = 4, REACH = 5.2, EMBER = 0.10, TILT = 0.13;
export default {
  id: 'lamps', places: ['park'], not: D => complaint(D).dark > 0 && !D.lairs?.swan?.won || swanHere(D), find: 'wick', xp: { embercraft: 60, will: 40 },
  async grow() { const [w, g, y] = await Promise.all([import('../../skins/magic/park/world.js'), import('../../skins/magic/park/glow.js'), import('../../skins/magic/park/scenery.js')]); DARK = w.DARK; setStill = g.setStill; LAMPS = y.LAMPS; },
  create(C, s) {
    if (!DARK) return null;
    const sim = C.sim, out = () => IDS.filter(id => sim.get(id)?.step), form = C.twin.skins.magic.get(IDS[0]), power = form?.light?.power, whole = power?.slice(), wait = []; let k = 0, dark = false, idle = 0, last = 0, done = false, count = -1; const due = [];
    const again = C.times('lamps'), enough = again ? ENOUGH - 1 : ENOUGH, way = again % 2 ? -1 : 1, lean = { x: 0.9 * way, z: 0.45 * way }, lights = () => C.fight.fx?.lights?.all || [];
    // a knock hardly shows on a lamp post: both looks of it lean, by one and the same angle
    function tilt(id) { const e = sim.get(id), c = Math.cos(e.rot), z = Math.sin(e.rot), x = lean.x * c - lean.z * z, y = lean.x * z + lean.z * c; for (const w of ['real', 'magic']) { C.twin.skins[w].get(id).rig.setStep(1, { body: { r: [y * TILT, 0, -x * TILT] } }, { animate: false }); C.write(C.twin.handles[w].get(id)); } }
    // one after the other, each while nobody looks; those that are left all at once, while the world changes
    function set(all) { for (const id of IDS) { const e = sim.get(id); if (e.lent || !all && !C.unseen(e.x, e.z, 9)) continue; e.lent = true; if (e.step > 1) sim.repair(id, 'story', true); if (!e.step) C.twin.hit(id, e.health - e.max * 0.72, lean, 'story'); due.push({ id, t: 0.6 }); } C.hold(IDS); if (out().length < IDS.length) return; s.set = true; const e = near(99); C.thin(e.x, e.z); C.save(); }
    const near = r => out().map(id => sim.get(id)).map(e => ({ e, d: C.far(e.x, e.z) })).filter(q => q.d < r).sort((a, b) => a.d - b.d)[0]?.e;
    // over there: the lamps that lean are out, and so is everything that is nobody's lamp
    function night(on) { if (on === dark || !power) return; dark = on; if (on) { power[1] = EMBER; setStill([]); } else { whole.forEach((v, i) => { power[i] = v; }); setStill(LAMPS); DARK.k.value = 0; } }
    if (s.set) C.hold(IDS); if (s.set && out().length) night(true); for (const id of out()) if (s.set) tilt(id);
    return {
      unseen: () => !s.set || !near(20), stay: () => !!s.set && !done && dark && idle < 150, spared: id => !!s.set && IDS.includes(id),
      heard(e) { if (e.name !== 'cast' || !dark || !C.magic) return; const l = near(REACH); idle = 0; if (l) wait.push({ id: l.id, t: 0.45 }); },
      event(ev) { if (ev.type === 'switch' && ev.phase === 'end' && ev.to === 'magic' && !s.set) set(true); if (ev.type === 'repair' && IDS.includes(ev.entity?.id) && s.set) { C.touched(); idle = 0; if (C.twin.world === 'magic') { const e = ev.entity; C.sound('lantern_light', { at: e }); C.fight.fx?.light?.('gold', e.x, C.land.at(e.x, e.z) + 2.9, e.z, 5, 1.6, 1.1); } } },
      update(dt) {
        for (const q of due) if (q.t > 0 && (q.t -= dt) <= 0 && sim.get(q.id).step === 1) tilt(q.id);
        if (!s.set) { if (C.calm()) set(); return; }
        const left = out().length, lit = IDS.length - left, magic = C.twin.world === 'magic'; if (left) night(true);
        // on the evening of the band it is not quite so dark: there is something to look at
        // the eye gets used to it, a little; and a spell throws its light on whatever is there
        if (dark) { const to = left ? C.beside('band')?.phase ? 0.3 : 1 : 0; k += (to - k) * (1 - Math.exp(-dt * (to ? 6 : 1.1))); DARK.k.value = k; const p = C.player.pos; DARK.hero.value.set(p.x, C.land.at(p.x, p.z) + 1.1, p.z, 0.50); const l = lights().filter(q => q.on).sort((a, b) => b.k - a.k); DARK.a.value.forEach((v, i) => { const q = l[i]; if (q) { v.set(q.x, q.y, q.z, q.k * 0.8 * (q.held ? 1 : 1 - q.age / q.life)); DARK.c.value[i].copy(q.c); } else v.w = 0; }); }
        if (count >= 0 && lit > count && left) last = C.clock; count = lit; for (const w of wait) if ((w.t -= dt) < 0 && w.t > -5) { w.t = -9; C.twin.repair(w.id, 'player', true); } while (wait[0]?.t < -5) wait.shift();
        if (magic && C.magic) {
          idle += dt; if (idle > 1.5 && left && C.free()) C.think('dark', "Who's had the lamps?"); if (lit === 1 && s.said?.dark) C.think('one', 'One. It just needed asking.');
          // the rest have got the idea
          if (lit >= enough && !wait.length && out().length) { const e = out().map(id => sim.get(id)).sort((a, b) => C.far(a.x, a.z) - C.far(b.x, b.z))[0]; wait.push({ id: e.id, t: 0.55 }); C.think('rest', "There they go. They only wanted somebody to start.", true); }
        } else if (C.calm()) {
          C.hold(IDS); const e = near(6); if (e && C.facing(e.x, e.z)) C.think('see', again ? "The lamps are leaning again. The other way. Somebody's tried to make it fair." : "That lamp's leaning. So is that one. They're all leaning."); C.merv('merv', 'All the lamps. Every one leaning the same way. They were straight when I locked up.');
        }
        if (!left && (k < 0.03 || !magic) && !done && C.free()) { done = true; C.deeds.lamps = magic ? 'lit' : 'straight'; night(false); if (!magic) C.think('done', 'All straight. I stood back and looked. I would have liked somebody to see it.', true); C.done(); }
      },
      leave() { night(false); for (const id of IDS) sim.get(id).lent = false; C.drop(IDS); },
    };
  },
};

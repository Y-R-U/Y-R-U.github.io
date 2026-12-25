// The thief: something clinks in a bin. Over there it has legs, is very pale and takes one thing out of the hero's pocket. It stops to count, and that is its mistake.
import { K } from '../../mobs/motes.js';
import { ITEMS } from '../bag.js';
const DENS = { bush: ['parkbin2', 'parkbin1'], park: ['litterbin2', 'litterbin3', 'litterbin4', 'litterbin1'], road: ['wheeliebin3', 'wheeliebin1', 'wheeliebin4', 'wheeliebin5'] }, PACE = [4.1, 3.8, 3.4, 3.0, 2.6], RUNS = PACE.length;
export default {
  id: 'thief', places: ['park', 'bush', 'road'], find: 'spoon', xp: { gathering: 80, striking: 30 },
  // whatever it took comes back, however it ended
  lost(C, s) { const b = C.game.bag; if (s.loot && !b.add(s.loot)) { const k = Object.keys(b.slots).find(q => b.slots[q].id === 'goo' && b.slots[q].n < 2); if (k) { b.take(k); b.add(s.loot); } } s.loot = null; },
  create(C, s) {
    const p = C.player.pos, bins = (DENS[C.here] || []).map(id => C.sim.get(id)).filter(e => e && e.state === 'here'); const again = C.times('thief'), kind = C.deeds.thief === 'caught'; let m = null, mode = '', n = 0, to = null, clink = 0, glint = 0, t = 0, wait = 0, up = false;
    const den = () => C.sim.get(s.den); if (!s.den) { const e = bins.slice().sort((a, b) => C.far(a.x, a.z) - C.far(b.x, b.z)).find(b => C.far(b.x, b.z) > 7) || bins[0]; if (!e) return null; s.den = e.id; if (e.step) C.sim.repair(e.id, 'story', true); C.thin(e.x, e.z); C.save(); }
    const take = () => { const slots = C.game.bag.slots, k = ['pocketL', 'pocketR', 'hand', ...C.game.bag.places].find(q => slots[q] && !ITEMS[slots[q].id].keep); if (!k) return null; return C.game.bag.take(k); };
    // somewhere open, away from the hero, that it can get to
    function next() { const nav = C.mobs.brain.nav, a0 = Math.atan2(m.x - p.x, m.z - p.z); let best = null, bs = -99; for (let i = 0; i < 16; i++) { const a = a0 + (i / 16 - 0.5) * 4.6, r = 6 + (i * 7 % 5), x = m.x + Math.sin(a) * r, z = m.z + Math.cos(a) * r, q = nav.nearestFree(x, z, m.radius + 0.1); if (!q || Math.hypot(q.x - x, q.z - z) > 1.5 || C.stage.place.roomAt(q.x, q.z) === null) continue; const S = nav.path(m.x, m.z, q.x, q.z, m.radius + 0.02); if (!S.reached) continue; const v = Math.hypot(q.x - p.x, q.z - p.z) * 0.5 - Math.abs(C.wrap(a - a0)) + (m.rnd() - 0.5) * 2 - Math.max(0, Math.hypot(q.x - den().x, q.z - den().z) - 14) * 0.6; if (v > bs) { bs = v; best = q; } } return best || { x: den().x, z: den().z }; }
    function own(m, dt, hero, h) {
      const d = C.far(m.x, m.z), i = Math.min(n, RUNS - 1);
      if (mode === 'come') { const at = h.go(m, dt, p.x, p.z, 3.4, { near: 0.95 }); m.act = 'move'; if (at || d < 1.15) { grab(); } return; }
      if (mode === 'run') { m.act = 'move'; if (h.go(m, dt, to.x, to.z, PACE[i] * (d < 3 ? 1.08 : 1), { near: 0.4 }) || (wait += dt) > 9) { mode = 'count'; wait = 0; n++; h.act(m, 'idle', 'idle', 2.8, 'scout'); } return; }
      if (mode === 'count') { h.slow(m, dt); m.act = 'idle'; if (m.u >= 1) { m.t = 0; m.sub = m.sub === 'scout' ? 'sniff' : 'scout'; } wait += dt; if (d < 2.7 && wait > 0.55 || wait > 22) { if (n >= RUNS) { mode = 'den'; } else { to = next(); mode = 'run'; wait = 0; C.sound('rat_notice', { at: m, rate: 1.35, gain: 0.7 }); } } return; }
      if (mode === 'den') { m.act = 'move'; const e = den(); if (h.go(m, dt, e.x, e.z, 3.2, { near: 1.0 }) || (wait += dt) > 16) dive(); }
    }
    function grab() { C.touched();
      // it has thought about the last time
      if (kind) { C.sound('metal_knock', { at: m, rate: 2.1 }); s.gave = 1; C.game.found('spoon'); C.think('gift', "It's put a spoon in my pocket. I've been robbed backwards.", true); mode = 'den'; wait = 0; C.save(); return; }
      s.loot = take(); m.dealt = false; C.sound('swing', { at: m, rate: 1.5 }); C.sound('metal_knock', { at: m, rate: 2.1, delay: 0.1 }); if (s.loot) C.think('mine', C.deeds.thief === 'bin' ? "It remembers me. It's gone straight for the good pocket." : 'Oi. That was mine.', true); else C.think('spoon', "That rat's got a spoon. It's very pleased about it.", true); to = next(); mode = 'run'; wait = 0; n = 0; C.save(); }
    // into the bin with it: whatever it had is in there now
    function dive() { const e = den(); m.own = null; C.mobs.remove(m); m = null; if (s.gave) { C.twin.veil(s.den, false); C.sound('metal_tidy', { at: e }); C.deeds.thief = 'friend'; C.game.episode.beat(); C.done(false); return; } s.open = true; C.twin.veil(s.den, false); if (e.step < 2) C.twin.hit(s.den, e.health - e.max * 0.42, { x: e.x - p.x || 0.1, z: e.z - p.z }, 'story'); C.hold([s.den]); C.sound('metal_break', { at: e }); C.save(); }
    const api = {
      stay: () => !!m?.up && t < 200, unseen: () => !s.open,
      crew() {
        if (s.open) return false; const e = den(); if (!e || e.step >= 3 || C.far(e.x, e.z) > 16) return false;
        const a = Math.atan2(p.x - e.x, p.z - e.z), q = C.mobs.brain.nav.nearestFree(e.x + Math.sin(a) * 0.9, e.z + Math.cos(a) * 0.9, 0.4) || e; m = C.mobs.spawn('rat', { twin: s.den, x: q.x, z: q.z, home: { x: q.x, z: q.z }, level: C.level(-1), seed: 77, variant: C.rare('rat') }); C.twin.veil(s.den, true); m.own = own; m.side = 'thief'; mode = 'count'; n = 0; t = 0; wait = 0; up = true; mode = s.loot ? 'count' : 'come'; return true;
      },
      event(ev) { if (ev.type === 'switch' && ev.phase === 'start' && ev.to === 'real' && m) { m = null; mode = ''; } },
      offer() { if (!s.open || C.fight.engaged || C.far(den().x, den().z) > 1.7) return null; return { text: 'Look inside', icon: 'hand', need: 0.8, bend: true, at: den(), done() { C.sound('metal_tidy', { at: den() }); C.drop([s.den]); C.deeds.thief = 'bin'; C.think('in', "Forty-one spoons. And a fork, on its own.", true); C.done(); } }; },
      update(dt) {
        const e = den(); t += dt;
        if (C.real) { if (!C.calm()) return; if (e.step > 1) s.open = true; if (s.open) { C.hold([s.den]); if (C.far(e.x, e.z) < 5) C.think('bin', "It's gone in the bin. I'll have to look in the bin."); return; } if (C.far(e.x, e.z) < 12 && (clink -= dt) < 0) { clink = 5 + Math.random() * 4; for (let i = 0; i < 3; i++) C.sound('metal_knock', { at: e, rate: 2.2 + 0.25 * i, gain: 0.5, delay: i * 0.16 }); if (C.far(e.x, e.z) < 6) C.think('see', again ? "That bin's clinking again. It's got more in it than last time." : "That bin's clinking. Cutlery, by the sound of it."); } return; }
        if (!m || !C.magic) return; if (m.up && !C.mobs.list.includes(m)) { m.own = null; m = null; mode = ''; C.twin.veil(s.den, false); return; } /* somebody big has sent everybody home: it is back another time */ if (!m.up) { if (up) { up = false; C.think('got', 'Got you. Turn your pockets out.', true); C.deeds.thief = 'caught'; s.won = C.clock; } if (m.state === 'gone' && C.free()) C.done(); return; }
        if (mode === 'run' && (clink -= dt) < 0) { clink = 0.42; C.sound('metal_knock', { at: m, rate: 2.1 + 0.5 * Math.random(), gain: 0.55 }); }
        if (mode !== 'come' && (glint -= dt) < 0) { glint = 0.3; C.mobs.view?.motes.throw(K.halo, m.x + Math.sin(m.yaw) * 0.3, C.land.at(m.x, m.z) + 0.5, m.z + Math.cos(m.yaw) * 0.3, { n: 1, size: 0.13, color: '#4a5262', life: 0.45, v: [0, 0.2, 0], spread: 0.1, grav: 0, drag: 1 }); }
        if (mode === 'come' && s.loot) mode = 'count'; if (mode === 'count' && n > 0 && C.far(m.x, m.z) < 9) C.think('count', "It's stopped to count them.");
      },
      leave() { if (m) { m.own = null; m = null; } if (s.den && den()) C.drop([s.den]); },
    };
    return api;
  },
};

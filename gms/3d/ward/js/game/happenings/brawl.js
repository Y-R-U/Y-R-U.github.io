// The brawl: rats and mice have fallen out at somebody's fire. Nobody minds the hero until he picks a side, and it is he who picks it, with the first blow.
import { TUNE } from '../tuning.js';
export default {
  id: 'brawl', places: ['road', 'bush'], level: 6, find: 'flag', xp: { striking: 60, beastlore: 60 },
  create(C, s) {
    const p = C.player.pos, camps = TUNE.camps[C.here] || []; let all = [], foeSide = null, both = false, clap = 0, noise = 0, near = 0, on = false, end = 0, won = null, t = 0, hits = 0;
    if (!s.camp) { const c = camps.slice().sort((a, b) => C.far(a.x, a.z) - C.far(b.x, b.z)).find(q => C.far(q.x, q.z) > 8) || camps[0]; if (!c) return null; s.camp = c.id; C.thin(c.x, c.z); C.save(); }
    const camp = camps.find(c => c.id === s.camp) || camps[0], past = C.deeds.brawl, alive = side => all.filter(m => m.up && m.side === side), other = side => side === 'rats' ? 'mice' : 'rats';
    const rival = m => alive(other(m.side)).sort((a, b) => Math.hypot(a.x - m.x, a.z - m.z) - Math.hypot(b.x - m.x, b.z - m.z))[0] || null;
    // standing about, looking pleased, or waiting for the other lot
    const idle = (m, dt, hero, h) => { const q = Math.hypot(m.x - m.home.x, m.z - m.home.z); if (won) { h.slow(m, dt); if (end > 5) { m.act = 'move'; const l = Math.hypot(m.x - p.x, m.z - p.z) || 1; h.go(m, dt, m.home.x + (m.x - p.x) / l * 9, m.home.z + (m.z - p.z) / l * 9, 2.4); return; } h.turn(m, dt, p); if (m.sub !== 'cheer') { h.act(m, 'taunt', 'taunt', 1.6); m.sub = 'cheer'; } else m.act = 'idle'; return; } m.act = q > 1.2 ? 'move' : 'idle'; if (q > 1.2) h.go(m, dt, m.home.x, m.home.z, 1.4, { near: 0.4 }); else h.slow(m, dt); };
    function sort() { for (const m of all) if (m.up) { const mad = both || foeSide === m.side, r = both ? null : rival(m), hero = mad && (!r || C.far(m.x, m.z) < Math.hypot(r.x - m.x, r.z - m.z)); m.foe = hero ? null : r; m.own = mad || r ? null : idle; m.tame = !!foeSide && !mad; if (m.own) { m.aware = m.wary = 0; if (['attack', 'notice', 'taunt'].includes(m.state) && m.sub !== 'cheer') { m.state = m.act = 'idle'; m.attack = m.phase = null; m.token = false; m.air = 0; } } if (mad && !m.foe) { m.aware ||= 1; m.lost = 0; } } }
    const bow = () => { for (let i = 0; i < 6; i++) C.sound('cloth_knock', { delay: i * 0.2, rate: 1.75 + (i % 2) * 0.1, gain: 0.85, every: 0 }); };
    const api = {
      // somebody who only watches may as well say so
      offer() { if (!on || !C.magic || foeSide || both || end || clap || t < 6 || C.far(camp.x, camp.z) > 8.5) return null; return { text: 'Clap', icon: 'hand', need: 0.7, at: camp, done() { clap = s.clap = 1; bow(); C.touched(); C.think('clap', 'I clapped. One of them bowed. It got hit for it.', true); } }; },
      unseen: () => true, stay: () => on && !end && t < 180,
      crew() {
        if (C.far(camp.x, camp.z) > 17 || !C.mobs) return false; all = []; both = false; foeSide = won = null; end = t = hits = 0; const nav = C.mobs.brain.nav, a0 = Math.atan2(p.x - camp.x, p.z - camp.z) + Math.PI / 2, lv = C.level(0.5);
        for (const [i, [kind, side]] of [['rat', 'rats'], ['mouse', 'mice'], ['rat', 'rats'], ['mouse', 'mice']].entries()) { const a = a0 + (side === 'rats' ? 0 : Math.PI) + (i > 1 ? 0.45 : -0.25), q = nav.nearestFree(camp.x + Math.sin(a) * 2.3, camp.z + Math.cos(a) * 2.3, 0.45); if (!q) continue; const m = C.mobs.spawn(kind, { x: q.x, z: q.z, home: { x: q.x, z: q.z }, level: lv + (i === 0 ? 1 : 0), seed: 31 + i * 5 }); m.side = side; m.was = m.health; all.push(m); }
        s.slip = s.clap = 0; clap = 0; on = true; return true;
      },
      event(ev) { if (ev.type === 'switch' && ev.phase === 'start' && ev.to === 'real' && on) { on = false; all = []; } if (ev.type === 'switch' && ev.phase === 'end' && ev.to === 'real' && s.done) C.done(s.done === 'won'); },
      struck(m) { if (!all.includes(m)) return; C.touched(); hits++; if (both) return; if (!foeSide) { foeSide = m.side; C.think('join', 'I think I\'ve joined something.', true); } else if (m.side !== foeSide && C.fight.target === m && alive(foeSide).length && ++s.slip > 1) { both = true; C.think('both', "Well. I've brought them together.", true); } },
      heard(e) { if (e.name === 'hit' && e.data?.mob) api.struck(e.data.mob); },
      update(dt) {
        if (C.real) { if (!C.calm() || s.done) return; if (C.far(camp.x, camp.z) < 14 && (noise -= dt) < 0) { noise = 2.2 + Math.random() * 2.6; const at = { x: camp.x + Math.random() * 3 - 1.5, z: camp.z + Math.random() * 3 - 1.5 }, l = ['metal_knock', 'wood_knock', 'plastic_knock', 'cloth_knock', 'mouse_notice', 'rat_notice']; C.sound(l[Math.random() * l.length | 0], { at, gain: 0.42, rate: 0.85 + Math.random() * 0.3 }); } near = C.far(camp.x, camp.z) < 7.5 ? near + dt : 0; if (near > 1.5) C.think('see', "Somebody's having a row round here. I can't see who."); return; }
        if (!on || !C.magic || C.fight.down) return; if (!end && all.some(m => m.up && !C.mobs.list.includes(m))) { on = false; for (const m of all) { m.own = m.foe = null; } all = []; return; } t += dt; sort();
        // they have not forgotten the last time
        if (!foeSide && t > 1.5 && C.far(camp.x, camp.z) < 8) { if (past === 'watched') C.think('again', "They've seen me. They've started doing it properly."); else if (past === 'both') C.think('again', "They've seen me. For a moment they looked like friends."); else if (past) { C.think('again', past === 'mice' ? "The mice have kept me a place. The rats have noticed." : "The rats have kept me a place. The mice have noticed."); if (C.far(camp.x, camp.z) < 4.4 && t > 3) foeSide = other(past); } }
        if (!foeSide && !past && t > 4 && C.far(camp.x, camp.z) < 8) C.think('look', "They're busy. I could just let them.");
        const a = alive('rats').length, b = alive('mice').length;
        if (!end) { if (both ? !a && !b : !a || !b) { end = 0.01; won = !a && !b ? 'hero' : a ? 'rats' : 'mice'; for (const m of all) { m.foe = null; if (m.up && foeSide === m.side) won = null; } if (won === null) end = 0; } }
        if (end) { end += dt; if (won !== 'hero' && end > 0.6 && end - dt <= 0.6 && foeSide) C.think('won', "We won. I don't know what. We won it, though.", true); if (end > 0.8 && !s.done) { s.done = foeSide && won !== foeSide ? 'won' : 'over'; C.deeds.brawl = both || won === 'hero' ? 'both' : foeSide ? won : 'watched'; if (s.clap && !foeSide && C.game.found('stub')) C.think('stub', "They've given me half a ticket. I don't know who's got the other half.", true); C.game.episode.beat(); C.save(); } if (end > 8.5) { for (const m of all) if (m.up) C.mobs.remove(m); if (C.free()) C.done(s.done === 'won'); } }
      },
      leave() { for (const m of all) { m.own = null; m.foe = null; m.tame = false; } all = []; },
    }; return api;
  },
};

// The queue: three things from the patio stand on the lawn, dead straight, at the birdbath. Over there somebody is waiting to wash, and there are rules.
import { K } from '../../mobs/motes.js';
const HEAD = { x: 0.42, z: 6.35 }, GAP = 1.02, WHO = [['gardenchair3', 'mouse'], ['pot4', 'rat'], ['pot9', 'rat']], LAST = ['pot11', 'rat'], BATH = { x: 0.35, z: 5.35 }, WASH = 6.5, ALL = [...WHO, LAST].map(w => w[0]);
const slot = i => ({ x: HEAD.x + 0.02 * Math.sin(i * 5), z: HEAD.z + i * GAP });
export default {
  id: 'queue', places: ['home'], find: 'soap', xp: { will: 60, warding: 30 },
  create(C, s) {
    let line = [], turn = 0, mine = -1, out = 0, rude = 0, kept = C.deeds.queue, angry = false, began = false, washing = 0, over = 0, near = 0, ended = false;
    const p = C.player.pos, list = () => s.set ? ALL.filter(id => id !== 'pot11' || s.late) : [], moved = id => { const e = C.sim.get(id); return e.step === 1 && Math.hypot(e.x - e.home.x, e.z - e.home.z) > 0.5; };
    function set() { WHO.forEach(([id], i) => { const q = slot(i); C.sim.repair(id, 'story', true); C.put(id, q.x, q.z, i ? i * 2.1 : Math.PI); }); s.set = true; C.thin(HEAD.x, HEAD.z); C.save(); }
    if (s.set) C.hold(list());
    const splash = (x, z, n = 4) => C.mobs.view?.motes.throw(K.goo, x, C.land.at(x, z) + 0.8, z, { n, size: 0.035, color: '#9fc4d4', life: 0.6, v: [0, 1.5, 0], spread: 1.3, grav: 7, drag: 0.4 });
    // everybody looks round
    function shame(why, text) { if (!angry) { C.touched(); C.think(why, text, true); } }
    function fightNow() { angry = true; C.deeds.queue = 'fight'; for (const q of line) if (q.m.up) { q.m.own = null; q.m.tame = false; q.m.aware = 1; q.m.lost = 0; q.m.state = 'chase'; } }
    function own(q) {
      return (m, dt, hero, h) => {
        if (rude > 0) { h.slow(m, dt); h.turn(m, dt, p); m.act = 'wait'; return; }
        if (q.gone) { m.act = 'move'; if (h.go(m, dt, m.home.x, m.home.z, 1.9, { near: 0.5 }) || (q.gone += dt) > 14) { q.home = true; } return; }
        const w = slot(q.i); if (q.behind && mine >= 0) w.z = Math.max(w.z, Math.min(p.z + 1, w.z + 2)); const at = h.go(m, dt, w.x, w.z, 1.1, { near: 0.1 }), d = Math.hypot(w.x - m.x, w.z - m.z); m.act = at || d < 0.12 ? 'idle' : 'move'; if (m.act !== 'idle') return; h.turn(m, dt, BATH, 0.5);
        const wet = q.i === 0 && turn > 1.2, want = wet ? { mouse: 'itch', rat: 'itch' }[m.kind] : (Math.sin(m.id * 9 + C.clock * 0.4) > 0.6 ? 'sniff' : null); if (m.sub !== want) { m.sub = want; m.t = 0; m.dur = 2.4; } else if (want && m.t >= m.dur) m.t = 0; m.u = Math.min(1, m.t / m.dur);
        if (wet && Math.random() < dt * 5) splash(BATH.x + (Math.random() - 0.5) * 0.3, BATH.z + 0.15);
      };
    }
    function join([id, kind], i) {
      const e = C.sim.get(id), m = C.mobs.spawn(kind, { twin: id, x: e.x, z: e.z, home: { x: e.home.x, z: e.home.z }, level: C.level(-1), seed: 11 + i }); C.twin.veil(id, true); m.tame = true; const q = { m, id, i }; m.own = own(q); line.push(q); return q;
    }
    const api = {
      unseen: () => !s.set || C.unseen(HEAD.x, HEAD.z, 6), stay: () => began && !angry && !over,
      crew() { if (!s.set) return false; const l = WHO.filter(([id]) => moved(id)); if (l.length < 2 || C.player.pos.z < -1 || C.stage.place.roomAt(p.x, p.z) !== 'yard') return false; line = []; turn = rude = washing = over = out = 0; mine = -1; angry = false; began = true; l.forEach(join); return true; },
      offer() { return began && C.magic && mine === 0 && !angry && !over && C.far(BATH.x, BATH.z) < 1.55 ? { text: 'Wash', icon: 'hand', need: 1.5, bend: true, at: BATH, done() { over = 0.01; C.deeds.queue = 'washed'; splash(BATH.x, BATH.z, 16); C.sound('u_water', { gain: 1 }); C.fight.health = C.fight.most; C.think('clean', "That's behind the ears done. I feel I've earned that.", true); } } : null; },
      event(ev) { if (ev.type === 'switch' && ev.phase === 'start' && ev.to === 'real' && began) { began = false; if (over || angry || line.some(q => q.home)) ended = over ? 'won' : 'over'; line = []; } },
      update(dt) {
        if (!s.set) { if (C.calm() && ALL.every(id => C.sim.get(id).state === 'here') && C.unseen(HEAD.x, HEAD.z + 1, 4.5)) set(); return; }
        if (ended && C.real && C.free()) { C.done(ended === 'won'); return; }
        if (C.real) {
          C.hold(list()); if (!C.calm()) return; if (WHO.filter(([id]) => moved(id)).length < 2) { C.done(false); return; }
          near = C.far(HEAD.x, HEAD.z + 1) < 4 && C.facing(HEAD.x, HEAD.z + 1) ? near + dt : 0; if (near > 0.8) C.think('see', 'A chair and two pots, in a line. Waiting for something, by the look of it.'); return;
        }
        if (!began || !C.magic || C.fight.down) return;
        if (angry) { if (!line.some(q => q.m.up)) over = 1; return; }
        for (const q of line.filter(q => q.home && !q.put)) { q.put = true; C.mobs.remove(q.m); C.twin.veil(q.id, false); C.twin.repair(q.id, 'story', true); C.sound('clay_tidy', { at: C.sim.get(q.id) }); }
        if (line.some(q => q.m.up && q.m.health < q.m.max - 0.5)) { C.think('hit', "I've hit somebody in a queue. There's no coming back from that.", true); C.touched(); fightNow(); return; }
        if (over) { over += dt; for (const q of line) if (!q.gone && over > 1.2 + q.i) { q.gone = 0.01; } if (line.every(q => q.put) || over > 20) { C.game.episode.beat(); C.game.episode.call('real', { warn: 2.6, reason: 'episode' }); over = 1e-3; began = false; ended = 'won'; } return; }
        const wait = line.filter(q => !q.gone), ahead = wait.filter(q => !q.behind).sort((a, b) => a.i - b.i); ahead.forEach((q, i) => { q.i = i; });
        const spot = slot(ahead.length), d = C.far(spot.x, spot.z), bath = C.far(BATH.x, BATH.z);
        if (d < 0.75 && C.player.speed < 2.6) { if (mine < 0) C.touched(); mine = ahead.length; out = 0; } else if (mine >= 0) { if (d > 2.6 && (out += dt) > 5) { mine = -1; } else if (d <= 2.6) mine = ahead.length; }
        if (mine > 0 && kept === 'fight') C.think('join', "They remember me. Everybody's standing very straight."); else if (mine > 0) C.think('join', kept ? "They know me here. The one in front has let me go first." : "It's a queue. Right. I know how to do this.");
        if (mine > 1 && kept === 'washed' && !s.first) { s.first = 1; const q = ahead.at(-1); q.behind = true; q.i = ahead.length; ahead.pop(); mine = ahead.length; }
        // pushing in: they look, then they have had enough
        const push = ahead.length && (bath < 0.95 || p.z < spot.z - 0.9 && Math.abs(p.x - HEAD.x) < 0.55 && p.z > HEAD.z - 0.5);
        if (push) { rude += dt; if (rude > 0.5) shame('push', "I've pushed in. In front of a rat. They've all turned round."); if (rude > 4.5) { fightNow(); return; } } else rude = Math.max(0, Math.min(rude, 1) - dt * 1.5);
        if (mine >= 0 && !s.late && mine <= 2) { s.late = true; const [id, kind] = LAST; if (C.sim.get(id).state === 'here') { C.sim.repair(id, 'story', true); const q = join([id, kind], ahead.length + 1); q.behind = true; } }
        for (const q of wait) if (q.behind) { q.i = ahead.length + 1; if (mine < 0 && out > 5) q.behind = false; }
        if (mine >= 0 && s.said?.join && line.some(q => q.behind && Math.hypot(q.m.x - p.x, q.m.z - p.z) < 1.4)) C.think('behind', "There's one behind me now. He's standing quite close.");
        if (mine === 0) C.think('next', "It's me. I'm next. I've gone a bit shy.");
        if (!ahead.length || rude > 0) return; const f = ahead[0], w = slot(0); if (Math.hypot(f.m.x - w.x, f.m.z - w.z) > 0.3) return;
        turn += dt; washing += dt; if (washing > 1.1 && turn > 1.2) { washing = 0; C.sound('u_water', { at: BATH, gain: 0.6 }); } if (turn > WASH) { turn = 0; f.gone = 0.01; C.sound(f.m.kind + '_notice', { at: f.m, gain: 0.5, rate: 0.8 }); }
      },
      leave() { for (const q of line) { q.m.own = null; q.m.tame = false; } C.drop(list()); },
    };
    return api;
  },
};

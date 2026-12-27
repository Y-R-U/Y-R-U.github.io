// When the world changes, and what happens round it. For now it comes by itself after a quiet while (tuning.js); the story will call it instead:
//   episode.call('magic', { warn: 12 })   with the feeling beforehand     episode.call('real', { reason: 'story' })     episode.auto = false
import { TUNE } from './tuning.js';
const E = TUNE.episode, H = TUNE.ladder.hold, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// out(): somebody else sees to a hero who has been struck down, see faint.js
export function createEpisode({ fight: fightNow, rig, player, tell, fixed = () => ({}), out = () => false, stay = () => false, plain = () => false, early = () => false, grip = () => 0 }) {
  let twin = null, stage = null, t = 0, next = null, sense = null, over = null, touched = [], turn = null, count = 0, beaten = 0, still = 0, felt = 0, kept = null, heavy = false;
  // no sign at all: only the time passes. Used while the first changes come out of the blue
  const mute = (s, then = null) => ({ active: true, left: s, then, cancel() { this.active = false; } });
  const api = {
    // the next change to the other world comes without a sign
    get plain() { return plain(); }, auto: true, get count() { return count; }, get sensing() { return !!sense?.active; }, get next() { return Math.max(0, (next ?? E.first) - t); }, get over() { return over; },
    // seconds until the next change, either way, as far as anybody can tell; null: not by itself
    get left() {
      if (!twin || !twin.open || twin.switching || !api.auto) return null; if (twin.world === 'real') return kept ? H.least + H.warn + kept.t * H.give : sense?.active ? Math.max(0, felt) : Math.max(0, (next ?? E.first) - t) + still + (heavy ? H.warn : E.warn);
      if (over) return Math.max(0, over.t); if (stay()) return null; const f = fightNow(); if (f.down) return null; if (f.engaged) return Math.max(E.longest + 2 * grip() - t, E.after + grip() + E.afterWarn); const g = grip(), up = f.mobs?.list.some(m => m.up && !m.guest), l = [E.longest + 2 * g - t]; if (beaten) l.push((up ? E.linger : E.after) + g - f.calm); else if (!up) l.push((f.sleepers?.length || f.keeper ? E.empty * 4 : E.empty) + g - t); return Math.max(0, Math.min(...l)) + E.afterWarn;
    },
    // put off for as long as somebody holds on; the longer, the later it is back
    get kept() { return kept?.t ?? 0; },
    keep(on) {
      if (on) { if (kept || !twin || twin.world !== 'real' || twin.switching || !api.auto) return false; kept = { t: 0 }; sense?.cancel(1.4); sense = null; return true; }
      if (!kept) return false; next = H.least + kept.t * H.give; t = still = 0; kept = null; heavy = true; return true;
    },
    // somebody is busy or talking: not now, nor for a while
    lull(s = E.lull) { still = Math.max(still, s); }, get lulled() { return still > 0; },
    enter(s) { stage = s; twin = s.twin; t = 0; sense = over = turn = kept = null; heavy = false; touched = []; if (count) next = pause(); },
    // resolves when the change is complete; false if there was nothing to change
    async call(to, { warn = 0, strength = E.strength, reason = 'story', seconds = E.seconds } = {}) {
      if (!twin || twin.world === to) return false; const here = twin; if (!here.open && !await here.whenOpen || here !== twin) return false; if (warn && to === 'magic' && plain()) { const q = sense = mute(warn); await new Promise(r => { const wait = () => here !== twin || !q.active ? r() : setTimeout(wait, 60); wait(); }); if (here !== twin) return false; } else if (warn) { sense = here.foreshadow(warn, strength); await new Promise(r => { const wait = () => here !== twin || !sense?.active || here.unease >= strength * 0.9 ? r() : setTimeout(wait, 60); wait(); }); if (here !== twin) return false; }
      return here.switchWorld(to, { reason, seconds });
    },
    touched(id) { touched = touched.filter(q => q !== id); touched.push(id); },
    onSwitch(ev) {
      if (ev.phase === 'start') { kept = null; heavy = false; }
      if (ev.phase === 'start' && ev.to === 'magic') { touched = []; count++; fightNow().populate(fixed()); }
      if (ev.phase === 'start' && ev.to === 'real') face();
      if (ev.phase === 'end') { sense = over = null; t = 0; next = pause(); }
    },
    update(dt, looking, busy) {
      if (turn) { if (looking) turn = null; else { turn.t += dt; const k = 1 - Math.exp(-dt * 3.2); rig.yaw += wrap(turn.yaw - rig.yaw) * k; if (rig.view === 'first') rig.pitch += (turn.pitch - rig.pitch) * k; if (turn.t > E.turn * 1.6) turn = null; } }
      if (!twin || twin.switching) return;
      if (sense?.left > 0 && (sense.left -= dt) <= 0) { sense.active = false; if (sense.then) { twin.switchWorld(sense.then, { reason: 'episode' }); return; } }
      if (kept) { kept.t += dt; return; } if (sense?.active) felt -= dt;
      if (twin.world === 'real') { still = Math.max(0, still - dt); if (busy) still = Math.max(still, sense?.active ? 0 : 6); if (!api.auto || busy || !twin.open || still > 0 && !sense?.active) return; t += dt; if (t > (next ?? E.first) && !sense?.active) { if (plain()) { sense = mute(0.01, 'magic'); return; } felt = heavy ? H.warn : E.warn; sense = twin.foreshadow(felt, heavy ? H.strength : E.strength, { then: 'magic', curve: E.curve }); tell('sense'); try { navigator.vibrate?.(18); } catch { /* not here */ } } return; }
      t += dt; if (over) { over.t -= dt; if (over.t <= 0 && !over.sent) { over.sent = true; twin.switchWorld('real', { reason: over.why, seconds: E.seconds }); } return; }
      const fight = fightNow(); if (fight.down) { if (out()) return; over = { why: 'fallen', t: E.fallen }; return; }
      if (!api.auto || stay()) return;
      if (fight.engaged) return; const g = grip(), left = fight.mobs?.list.some(m => m.up && !m.guest), more = left || fight.sleepers.length || fight.keeper;
      if (beaten && fight.calm > (left ? E.linger : E.after) + g) go('won'); else if (t > E.longest + 2 * g || !left && !beaten && t > (more ? E.empty * 4 : E.empty) + g) go('faded');
    },
    beat() { beaten++; }, get beaten() { return beaten; },
  };
  function go(why) { over = { why, t: E.afterWarn }; sense = twin.foreshadow(E.afterWarn, E.strength * 0.8); beaten = 0; }
  const pause = () => { const c = early() ? TUNE.ladder.early : E.calm; return c[0] + Math.random() * (c[1] - c[0]); };
  // towards the newest of what lies broken near by
  function face() {
    beaten = 0; const p = player.pos, l = touched.map(id => twin.sim.get(id)).filter(e => e?.step && stage.place.roomAt(e.x, e.z) === stage.place.roomAt(p.x, p.z)), e = l.reverse().find(q => Math.hypot(q.x - p.x, q.z - p.z) < 5) || l[0]; if (!e) return;
    const d = Math.hypot(e.x - p.x, e.z - p.z); turn = { yaw: Math.atan2(p.x - e.x, p.z - e.z), pitch: -Math.min(0.55, Math.atan2(1.2, Math.max(1, d))), t: 0 }; player.aim(turn.yaw, 1.2);
  }
  return api;
}

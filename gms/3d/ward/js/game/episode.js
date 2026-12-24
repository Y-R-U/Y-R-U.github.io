// When the world changes, and what happens round it. For now it comes by itself after a quiet while (tuning.js); the story will call it instead:
//   episode.call('magic', { warn: 12 })   with the feeling beforehand     episode.call('real', { reason: 'story' })     episode.auto = false
import { TUNE } from './tuning.js';
const E = TUNE.episode, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export function createEpisode({ fight: fightNow, rig, player, tell, fixed = () => ({}) }) {
  let twin = null, stage = null, t = 0, next = null, sense = null, over = null, touched = [], turn = null, count = 0, beaten = 0, still = 0;
  const api = {
    auto: true, get count() { return count; }, get sensing() { return !!sense?.active; }, get next() { return Math.max(0, (next ?? E.first) - t); }, get over() { return over; },
    // somebody is busy or talking: not now, nor for a while
    lull(s = E.lull) { still = Math.max(still, s); }, get lulled() { return still > 0; },
    enter(s) { stage = s; twin = s.twin; t = 0; sense = over = turn = null; touched = []; if (count) next = pause(); },
    // resolves when the change is complete; false if there was nothing to change
    async call(to, { warn = 0, strength = E.strength, reason = 'story', seconds = E.seconds } = {}) {
      if (!twin || twin.world === to) return false; const here = twin; if (!here.open && !await here.whenOpen || here !== twin) return false; if (warn) { sense = here.foreshadow(warn, strength); await new Promise(r => { const wait = () => here !== twin || !sense?.active || here.unease >= strength * 0.9 ? r() : setTimeout(wait, 60); wait(); }); if (here !== twin) return false; }
      return here.switchWorld(to, { reason, seconds });
    },
    touched(id) { touched = touched.filter(q => q !== id); touched.push(id); },
    onSwitch(ev) {
      if (ev.phase === 'start' && ev.to === 'magic') { touched = []; count++; fightNow().populate(fixed()); }
      if (ev.phase === 'start' && ev.to === 'real') face();
      if (ev.phase === 'end') { sense = over = null; t = 0; next = pause(); }
    },
    update(dt, looking, busy) {
      if (turn) { if (looking) turn = null; else { turn.t += dt; const k = 1 - Math.exp(-dt * 3.2); rig.yaw += wrap(turn.yaw - rig.yaw) * k; if (rig.view === 'first') rig.pitch += (turn.pitch - rig.pitch) * k; if (turn.t > E.turn * 1.6) turn = null; } }
      if (!twin || twin.switching) return;
      if (twin.world === 'real') { still = Math.max(0, still - dt); if (busy) still = Math.max(still, sense?.active ? 0 : 6); if (!api.auto || busy || !twin.open || still > 0 && !sense?.active) return; t += dt; if (t > (next ?? E.first) && !sense?.active) { sense = twin.foreshadow(E.warn, E.strength, { then: 'magic' }); tell('sense'); } return; }
      t += dt; if (over) { over.t -= dt; if (over.t <= 0 && !over.sent) { over.sent = true; twin.switchWorld('real', { reason: over.why, seconds: E.seconds }); } return; }
      const fight = fightNow(); if (fight.down) { over = { why: 'fallen', t: E.fallen }; return; }
      if (!api.auto) return;
      if (fight.engaged) return; const left = fight.mobs?.list.some(m => m.up), more = left || fight.sleepers.length || fight.keeper;
      if (beaten && fight.calm > (left ? E.linger : E.after)) go('won'); else if (t > E.longest || !left && !beaten && t > (more ? E.empty * 4 : E.empty)) go('faded');
    },
    beat() { beaten++; }, get beaten() { return beaten; },
  };
  function go(why) { over = { why, t: E.afterWarn }; sense = twin.foreshadow(E.afterWarn, E.strength * 0.8); beaten = 0; }
  const pause = () => E.calm[0] + Math.random() * (E.calm[1] - E.calm[0]);
  // towards the newest of what lies broken near by
  function face() {
    beaten = 0; const p = player.pos, l = touched.map(id => twin.sim.get(id)).filter(e => e?.step && stage.place.roomAt(e.x, e.z) === stage.place.roomAt(p.x, p.z)), e = l.reverse().find(q => Math.hypot(q.x - p.x, q.z - p.z) < 5) || l[0]; if (!e) return;
    const d = Math.hypot(e.x - p.x, e.z - p.z); turn = { yaw: Math.atan2(p.x - e.x, p.z - e.z), pitch: -Math.min(0.55, Math.atan2(1.2, Math.max(1, d))), t: 0 }; player.aim(turn.yaw, 1.2);
  }
  return api;
}

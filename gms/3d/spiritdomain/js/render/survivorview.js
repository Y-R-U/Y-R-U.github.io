import { SURVIVOR } from '../data/survivors.js';
import { personParts } from './sanctum.js';

// Survivors waiting on the street: their own little lamp, a wave when you are close, and a fade into light when reached.
export function createSurvivorView({ actors, lights, fx }) {
  const live = new Map(); let sim = null;
  function clear() { for (const v of live.values()) { v.a.remove(); if (v.l >= 0) lights.remove(v.l); } live.clear(); }
  function spawn(s) {
    const d = SURVIVOR[s.id], a = actors.spawn({ parts: personParts(actors, d), scale: d.look.small ? 0.85 : 1.05 }); a.hide();
    live.set(s.id, { s, a, l: -1, fade: 0, st: { x: s.x, z: s.z, y: 0, yaw: 0, speed: 0, phase: 0, action: 'idle', t: 0, dur: 0, combo: 0, time: 0, flash: 0, smooth: true } });
  }
  return {
    setSim(n) { clear(); sim = n; for (const s of n.state.survivors || []) spawn(s); },
    onEvent(e) {
      const v = live.get(e.id); if (!v) return;
      if (e.t === 'survivorSeen') fx.burst({ x: e.x, y: 1.2, z: e.z, n: 14, color: 'ffe8b0', speed: 1.6, up: 1.4, size: 1, life: 0.8, grav: -0.5 });
      if (e.t === 'rescue') { v.fade = 0.001; v.st.action = 'cast'; v.st.t = 0; v.st.dur = 1; fx.burst({ x: e.x, y: 1, z: e.z, n: 30, color: 'fff0c0', speed: 2.6, up: 2.6, size: 1.4, life: 1.1, grav: -1.2 }); lights.flash({ x: e.x, z: e.z, r: 6, color: 'ffe0a0', i: 2, life: 0.8 }); }
    },
    update(dt, time) {
      if (!sim) return; const P = sim.state.player;
      for (const v of live.values()) {
        const show = v.s.state === 'wait' || (v.s.state === 'done' && v.fade < 1);
        if (!show) { if (v.l >= 0) { lights.remove(v.l); v.l = -1; } v.a.hide(); continue; }
        if (v.l < 0) v.l = lights.add({ x: v.s.x, z: v.s.z + 0.4, r: 2.6, color: 'ffd8a0', i: 0.75, flicker: 0.05 });
        const st = v.st, dx = P.x - v.s.x, dz = P.z - v.s.z, d = Math.hypot(dx, dz);
        st.time = time; st.yaw += (Math.atan2(dx, dz) - st.yaw) * Math.min(1, dt * 3);
        if (v.fade > 0) { v.fade += dt * 0.9; st.t += dt; v.a.dissolve = Math.min(1, v.fade); st.y = v.fade * 0.6; lights.set(v.l, { i: 0.75 * (1 - v.fade) }); }
        else if (d < 8) { st.action = 'cast'; st.t = (time * 0.8) % 1; st.dur = 1; } else st.action = 'idle';
        v.a.pose(st);
      }
    },
    reset: clear,
  };
}

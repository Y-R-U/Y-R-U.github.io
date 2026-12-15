import { OPENING } from '../data/story.js';

// Subtitles outside fights: a queue of [who, text] spoken one after another through `line` events, held while a
// boss intro or a reveal has the screen.
export function createTeller(emit) {
  const q = []; let wait = 0;
  return {
    // first: jump the queue (someone you just reached speaks before the scenery does).
    say(lines, delay = 0, first = false) { const L = lines.map(([who, text]) => ({ who, text, dur: Math.min(4.6, 1.6 + text.length * 0.045) })); if (first) { q.unshift(...L); wait = Math.min(wait, 0.3); } else { q.push(...L); wait = Math.max(wait, delay); } },
    clear() { q.length = 0; wait = 0; },
    get busy() { return q.length > 0 || wait > 0; },
    update(dt, free) { if (!q.length || !free || !(dt > 0)) return; if ((wait -= dt) > 0) return; const l = q.shift(); emit({ t: 'line', who: l.who, text: l.text, dur: l.dur }); wait = l.dur + 0.4; },
  };
}

// The opening for a new save: the hero lies in the dark street, the wardlight catches, the camera pulls back over the
// city. In-engine, letterboxed, any skip ends it. ctx: { sim(), R, hud, emit(e), done() }
export function createOpening(ctx) {
  let t = -1, said = 0, rad = 0, woke = false;
  const O = OPENING, P = () => ctx.sim().state.player;
  function finish() { if (t < 0) return; t = -1; ctx.hud.cine(false); ctx.R.clouds.off = false; ctx.R.dim(1); const d = ctx.sim().state.domain; d.radius = d.front = d.radii[0]; d.version = (d.version || 0) + 1; ctx.done(); }
  return {
    get on() { return t >= 0; }, get t() { return t; },
    start() {
      t = 0; said = 0; woke = false; const p = P(), d = ctx.sim().state.domain; rad = d.radii[0];
      p.action = 'dead'; p.t = 2; p.dur = 999; p.yaw = 0.4; d.radius = d.front = 0.4; d.version = (d.version || 0) + 1; ctx.hud.cine(true); ctx.R.clouds.off = true;
    },
    skip() { finish(); },
    update(dt) {
      // The first frame after a busy boot can report a negative step.
      if (t < 0) return; dt = Math.max(0, dt); t += dt; const p = P(), d = ctx.sim().state.domain;
      while (said < O.lines.length && t >= O.lines[said].at) { const l = O.lines[said++]; ctx.emit({ t: 'line', who: l.who, text: l.text, dur: l.dur }); }
      const k = Math.max(0, Math.min(1, (t - O.light) / 2.4)), r = t < O.light ? 0.4 + Math.sin(t * 3) * 0.08 : 0.4 + (rad - 0.4) * (1 - (1 - k) ** 3);
      d.radius = d.front = r; d.version = (d.version || 0) + 1; ctx.R.dim(Math.round((0.08 + 0.92 * k) * 20) / 20);
      if (t >= O.light && t - dt < O.light) ctx.R.lights.flash({ x: p.x, z: p.z, r: 9, color: 'ffe0a0', i: 2.4, life: 1.4 });
      if (!woke && t >= O.wake) { woke = true; p.action = 'idle'; p.t = 0; p.dur = 0; }
      if (!woke) { p.action = 'dead'; p.t = 2; }
      const z = t < O.light ? 0.55 + t * 0.02 : 0.7 + Math.min(1, (t - O.light) / 9) * 0.75, sway = Math.sin(t * 0.25) * 1.6 * Math.min(1, t / 10);
      ctx.R.fix({ x: p.x + sway, z: p.z - 0.6 - Math.min(1, t / 14) * 1.5, zoom: z });
      if (t >= O.end) finish();
    },
  };
}

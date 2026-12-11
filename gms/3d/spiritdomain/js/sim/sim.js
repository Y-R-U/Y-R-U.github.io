import { PLAYER, STEP } from '../config.js';
import { createDomain } from './domain.js';
import { rng } from './rng.js';

// The smallest sim that makes the world walkable. Lane 2 grows this; the shape (step / state / drainEvents) is the
// contract. Input: {mx, mz, aimX, aimZ, attack, dash, expand}; attack/dash/expand are edge flags for this step.
export function createSim({ seed = 1, zone, stage = 0 }) {
  const events = [], emit = (e) => events.push(e);
  const domain = createDomain({ cx: zone.anchor.x, cz: zone.anchor.z, radii: zone.radii, seed: seed * 31 + zone.id, edge: zone.edge, emit });
  domain.setStage(stage);
  const R = rng(seed * 977);
  const player = { x: zone.spawn.x, z: zone.spawn.z, px: zone.spawn.x, pz: zone.spawn.z, vx: 0, vz: 0, yaw: 0, speed: 0, phase: 0, action: 'idle', t: 0, dur: 0, combo: 0, cool: 0, flash: 0, inside: true };
  const state = { time: 0, tick: 0, player, domain };
  const act = (a, dur) => { player.action = a; player.t = 0; player.dur = dur; };
  const pos = { x: 0, z: 0 }, bot = { t: 0, a: 1.2 };

  function step(inp) {
    const p = player, dt = STEP;
    state.time += dt; state.tick++;
    p.px = p.x; p.pz = p.z; p.cool = Math.max(0, p.cool - dt); p.flash = Math.max(0, p.flash - dt * 6); p.t += dt;
    if (p.action !== 'idle' && p.action !== 'dead' && p.t >= p.dur) { p.action = 'idle'; p.t = 0; p.dur = 0; }
    let { mx, mz } = inp; const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
    if (p.action === 'dead') mx = mz = 0;
    if (inp.dash && p.cool <= 0 && p.action !== 'dead') {
      act('dash', PLAYER.dashTime); p.cool = PLAYER.dashCool; if (l > 0.1) p.yaw = Math.atan2(mx, mz);
      emit({ t: 'dash', x: p.x, z: p.z, yaw: p.yaw });
    }
    if (inp.attack && (p.action === 'idle' || (p.action === 'slash' && p.t > p.dur * 0.62))) {
      p.combo = p.action === 'slash' ? p.combo + 1 : 0;
      if (inp.aimX || inp.aimZ) p.yaw = Math.atan2(inp.aimX, inp.aimZ); else if (l > 0.1) p.yaw = Math.atan2(mx, mz);
      act('slash', PLAYER.slashTime); emit({ t: 'slash', x: p.x, z: p.z, yaw: p.yaw, combo: p.combo });
    }
    if (inp.expand) domain.expand();
    let tx, tz, k = PLAYER.accel;
    if (p.action === 'dash') { tx = Math.sin(p.yaw) * PLAYER.dashSpeed; tz = Math.cos(p.yaw) * PLAYER.dashSpeed; k = 400; }
    else { const s = PLAYER.speed * (p.action === 'slash' ? 0.45 : 1); tx = mx * s; tz = mz * s; }
    const dx = tx - p.vx, dz = tz - p.vz, d = Math.hypot(dx, dz), m = Math.min(1, (k * dt) / (d || 1));
    p.vx += dx * m; p.vz += dz * m;
    if (p.action === 'idle' && l > 0.1) { let a = Math.atan2(mx, mz) - p.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); p.yaw += a * Math.min(1, dt * 16); }
    pos.x = p.x + p.vx * dt; pos.z = p.z + p.vz * dt;
    zone.collider.push(pos, PLAYER.r);
    const a = Math.atan2(pos.z - zone.anchor.z, pos.x - zone.anchor.x), far = zone.edge(a) - 1.6, dist = Math.hypot(pos.x - zone.anchor.x, pos.z - zone.anchor.z);
    if (dist > far) { pos.x = zone.anchor.x + Math.cos(a) * far; pos.z = zone.anchor.z + Math.sin(a) * far; }
    p.speed = Math.hypot(pos.x - p.x, pos.z - p.z) / dt; p.x = pos.x; p.z = pos.z;
    p.phase += p.speed * dt * 1.75;
    domain.step(dt);
    p.inside = domain.contains(p.x, p.z);
  }
  // ?auto=1: wander, swing, expand now and then.
  function botInput(out) {
    const p = player; bot.t -= STEP;
    if (bot.t <= 0 || (p.speed < 1 && bot.t < 1.2)) { bot.t = R.range(1.2, 3); bot.a = R.range(0, 6.283); if (Math.hypot(p.x, p.z) > domain.radius * 1.15) bot.a = Math.atan2(-p.z, -p.x) + R.range(-0.5, 0.5); }
    out.mx = Math.cos(bot.a); out.mz = Math.sin(bot.a); out.attack = R.chance(0.02); out.dash = R.chance(0.004); out.expand = state.tick % 900 === 600; out.aimX = out.aimZ = 0;
    return out;
  }
  return { state, step, botInput, zone, drainEvents() { const e = events.slice(); events.length = 0; return e; }, emit };
}

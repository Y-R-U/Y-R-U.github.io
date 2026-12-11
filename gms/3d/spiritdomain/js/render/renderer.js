import { QUALITY, PLAYER, STEP } from '../config.js';
import { MOMENT } from '../sim/domain.js';
import { KITS } from './kits/index.js';
import { createPipeline } from './pipeline.js';
import { createLights } from './lights.js';
import { createClouds } from './clouds.js';
import { createWorld } from './world.js';
import { createActors } from './chibi.js';
import { heroParts } from './hero.js';
import { createFx } from './fx.js';

// Owns everything on screen. Reads sim.state, never writes it. onEvent() receives every sim event.
export function createRenderer({ canvas, sim, quality = 'high' }) {
  const zone = sim.zone, kit = KITS[zone.kit], look = kit.look;
  let tier = quality; const q = QUALITY[tier];
  const pipe = createPipeline(canvas, look, q);
  const lights = createLights(pipe.renderer, zone, look, q);
  const world = createWorld(pipe, zone, kit);
  const clouds = createClouds(pipe, lights, look);
  const actors = createActors(pipe);
  const hero = actors.spawn({ parts: heroParts(actors), scale: 1.12 });
  const fx = createFx(pipe, lights, zone, look, q);
  for (const l of zone.lights) lights.add({ x: l.x, z: l.z, r: l.r, color: l.color, i: l.i ?? 1, flicker: l.f ?? 0 });
  const lantern = lights.add({ x: 0, z: 0, r: 3.4, color: 'ffcf80', i: 0.35, flicker: 0.05 });
  const anchorLight = lights.add({ x: zone.anchor.x, z: zone.anchor.z + 0.6, r: 6.5, color: 'ffd27a', i: 0.85, flicker: 0.04 });

  const noShadow = []; pipe.scene.traverse((o) => { if (o.userData.noShadow) noShadow.push(o); });
  pipe.setCasters((on) => { world.casters(on); actors.casters(on); for (const o of noShadow) o.visible = !on; });

  const cam = { x: sim.state.player.x, z: sim.state.player.z, shake: 0, sx: 0, sz: 0 }, aura = { x: 0, z: 0, r: PLAYER.auraR, k: 0.9 };
  const hs = { x: 0, y: 0, z: 0, yaw: 0, speed: 0, phase: 0, action: 'idle', t: 0, dur: 0, combo: 0, time: 0, flash: 0 };
  const hole = { x: 0, y: 1.0, z: 0, r: 2.1 }, frame = { tx: 0, tz: 0, zoom: 1, time: 0, lights, hole }, sl = { x: 0, z: 0 }, al = { i: 0 };
  let fixed = null, pulse = 0, step = 0;
  const smooth = (k) => k * k * (3 - 2 * k);

  // The expansion's camera: lean in on the breath, ease out to hold the new ring, settle back.
  function wantZoom(d) {
    const { W, H } = pipe.view, fit = Math.min(1.7, Math.max(1.3, (d.to * 2.1) / Math.min(W / 16, H / 12.8) * 0.8));
    if (d.phase === 'charge') return 1 - 0.07 * smooth(Math.min(1, d.t / MOMENT.charge));
    if (d.phase === 'wave') { const k = Math.min(1, d.t / (MOMENT.wave * 0.75)); return 0.93 + (fit - 0.93) * smooth(k); }
    if (d.phase === 'settle') return 1 + (fit - 1) * (1 - smooth(Math.min(1, d.t / MOMENT.settle)));
    return 1;
  }

  return {
    pipe, lights, world, clouds, actors, hero, fx, cam, zone, sim,
    get tier() { return tier; },
    onEvent(e) {
      const p = sim.state.player;
      if (e.t === 'slash') fx.slash(p.x, p.z, e.yaw, e.combo);
      else if (e.t === 'dash') fx.burst({ x: e.x, z: e.z, n: 10, color: 'b8a8a8', speed: 2.2, up: 1.2, size: 2, life: 0.4, grav: 2 });
      else if (e.t === 'domainCharge') pulse = 0.12;
      else if (e.t === 'domainWave') { pulse = 0.5; cam.shake = 0.5; lights.flash({ x: zone.anchor.x, z: zone.anchor.z, r: 22, color: 'ffd890', i: 2.2, life: 0.9 }); }
    },
    setQuality(t) { if (!QUALITY[t] || t === tier) return; tier = t; pipe.setQuality(QUALITY[t]); fx.setQuality(QUALITY[t]); },
    resize() { pipe.resize(); },
    // Freeze the view on a point {x, z, zoom} (staged shots, cutscenes). null hands it back to the player.
    fix(v) { fixed = v; },
    draw(alpha, dt) {
      const s = sim.state, p = s.player, d = s.domain, time = s.time + alpha * STEP;
      const x = p.px + (p.x - p.px) * alpha, z = p.pz + (p.z - p.pz) * alpha;
      const lead = 0.16, k = 1 - Math.exp(-dt * 7);
      cam.x += (x + p.vx * lead - cam.x) * k; cam.z += (z - 0.9 + p.vz * lead - cam.z) * k;
      cam.shake = Math.max(0, cam.shake - dt * 1.4); cam.sx = Math.sin(time * 61) * cam.shake * 0.22; cam.sz = Math.cos(time * 53) * cam.shake * 0.18;
      hs.x = x; hs.z = z; hs.yaw = p.yaw; hs.speed = p.speed; hs.phase = p.phase; hs.action = p.action; hs.t = p.t + alpha * STEP; hs.dur = p.dur; hs.combo = p.combo; hs.time = time; hs.flash = p.flash;
      hero.pose(hs);
      aura.x = x; aura.z = z; sl.x = x; sl.z = z + 0.4; lights.set(lantern, sl); al.i = 0.8 + 0.12 * Math.sin(time * 2) + d.charge * 1.5; lights.set(anchorLight, al);
      if (p.speed > 4 && Math.floor(p.phase / 3.14) !== step) { step = Math.floor(p.phase / 3.14); fx.burst({ x, z, y: 0.08, n: 2, color: 'a898a0', speed: 0.7, up: 0.7, size: 1, life: 0.35, grav: 1.5 }); }
      pulse = Math.max(0, pulse - dt * 1.3); pipe.grade.uPulse.value = pulse - d.charge * 0.22;
      const tx = fixed ? fixed.x : cam.x + cam.sx, tz = fixed ? fixed.z : cam.z + cam.sz;
      lights.update(dt, time, d, aura); clouds.update(d); fx.update(dt, tx, tz, d);
      frame.tx = tx; frame.tz = tz; frame.zoom = fixed?.zoom ?? wantZoom(d); frame.time = time; hole.x = x; hole.z = z;
      pipe.render(frame);
    },
    stats: () => ({ ...pipe.info(), tier }),
  };
}

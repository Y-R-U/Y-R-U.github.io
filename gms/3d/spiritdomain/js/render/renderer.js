import { lookFor } from './bestiary/looks.js';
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
import { createCombatView } from './combatview.js';
import { createDebris } from './debris.js';
import { createBreakView } from './breakview.js';
import { wear as dressHero, createLoot } from './gear.js';
import { createSanctum } from './sanctum.js';
import { createSecretView } from './secretview.js';
import { createSurvivorView } from './survivorview.js';

// Owns everything on screen. Reads sim.state, never writes it. onEvent() receives every sim event.
export function createRenderer({ canvas, sim, quality = 'high' }) {
  const opts = { shake: 1, halfW: () => pipe.view.W / 32 * pipe.zoom, halfH: () => pipe.view.H / 25.6 * pipe.zoom };
  const zone = sim.zone, kit = KITS[zone.kit], look = lookFor(kit.look, sim.W.zd.id);
  let tier = quality; const q = QUALITY[tier];
  const pipe = createPipeline(canvas, look, q);
  const lights = createLights(pipe.renderer, zone, look, q);
  const world = createWorld(pipe, zone, kit);
  const clouds = createClouds(pipe, lights, look);
  const actors = createActors(pipe);
  const hero = actors.spawn({ parts: heroParts(actors), scale: 1.12 }); let glint = -1, cloakId = 'hero.cloak';
  // A depth-only twin of the hero for the see-through silhouette (pipe.heroScene). It mirrors every pose and part change.
  const twin = createActors(pipe, { capacity: 48, verts: 160000 }); pipe.scene.remove(twin.mesh); pipe.heroScene.add(twin.mesh); twin.casters(true);
  const ghost = twin.spawn({ parts: heroParts(twin), scale: 1.12 });
  { const set = hero.setPart, pose = hero.pose; hero.setPart = (k, n) => { set(k, n); ghost.setPart(k, n); }; hero.pose = (s) => { pose(s); ghost.pose(s); }; }
  const debris = createDebris(pipe, lights, q);
  const loot = createLoot({ actors, lights });
  const fx = createFx(pipe, lights, zone, look, q);
  const zoneLights = zone.lights.map((l) => ({ l, id: lights.add({ x: l.x, z: l.z, r: l.r, color: l.color, i: l.i ?? 1, flicker: l.f ?? 0 }) }));
  const lantern = lights.add({ x: 0, z: 0, r: 3.4, color: 'ffcf80', i: 0.35, flicker: 0.05 });
  const anchorLight = lights.add({ x: zone.anchor.x, z: zone.anchor.z + 0.6, r: 6.5, color: 'ffd27a', i: 0.85, flicker: 0.04 });

  const cam = { x: sim.state.player.x, z: sim.state.player.z, shake: 0, sx: 0, sz: 0, kx: 0, kz: 0, zoom: 1 };
  const view = createCombatView({ pipe, lights, fx, actors, world, cam, sim, opts, debris });
  { const set = hero.setPart; hero.setPart = (k, n) => { set(k, n); if (k !== 'cloak') view.heroPart(k, n); }; }
  const bview = createBreakView({ zone, world, fx, debris, lights, cam, opts, kit, view });
  const shades = Array.from({ length: 4 }, () => ({ a: actors.spawn({ parts: {}, scale: 1.12 }), t: 9 })); let shadeN = 0, shadeT = 0;

  const sanctum = createSanctum({ actors, lights, zone, world, zoneLights });
  const people = createSurvivorView({ actors, lights, fx }); people.setSim(sim);
  const secrets = createSecretView({ actors, fx, lights, zone, sanctum }); secrets.setSim(sim);
  const noShadow = []; pipe.scene.traverse((o) => { if (o.userData.noShadow) noShadow.push(o); });
  pipe.setCasters((on) => { world.casters(on); actors.casters(on); view.big.casters(on); for (const o of noShadow) o.visible = !on; });

  const aura = { x: 0, z: 0, r: PLAYER.auraR, k: 0.9 };
  const hs = { x: 0, y: 0, z: 0, yaw: 0, speed: 0, phase: 0, action: 'idle', t: 0, dur: 0, combo: 0, time: 0, flash: 0 };
  const hole = { x: 0, y: 1.0, z: 0, r: 2.1 }, frame = { tx: 0, tz: 0, zoom: 1, time: 0, lights, hole }, sl = { x: 0, z: 0 }, al = { i: 0 };
  let fixed = null, pulse = 0, step = 0, dimK = 1;
  const smooth = (k) => k * k * (3 - 2 * k), s0 = () => sim.state;

  const wear = heroParts.last; for (const g of shades) { for (const k of ['head', 'hair', 'torso', 'cloak', 'armL', 'armR', 'legL', 'legR']) g.a.setPart(k, wear[k]); g.a.tint = 6; g.a.hide(); }

  // The expansion's camera: lean in on the breath, ease out to hold the new ring, settle back.
  function wantZoom(d) {
    const { W, H } = pipe.view, fit = Math.min(1.7, Math.max(1.3, (d.to * 2.1) / Math.min(W / 16, H / 12.8) * 0.8));
    const b = sim.state.boss ? (W < 320 ? 1.5 : 1.28) : sim.state.mini ? 1.1 : 1;
    if (sim.state.cine) return sim.state.cine.kind === 'boss' ? (W < 320 ? 1.5 : 1.12) : 0.95;
    if (d.phase === 'idle') return b;
    if (d.phase === 'charge') return 1 - 0.07 * smooth(Math.min(1, d.t / MOMENT.charge));
    if (d.phase === 'wave') { const k = Math.min(1, d.t / (MOMENT.wave * 0.75)); return 0.93 + (fit - 0.93) * smooth(k); }
    if (d.phase === 'settle') return 1 + (fit - 1) * (1 - smooth(Math.min(1, d.t / MOMENT.settle)));
    return 1;
  }

  return {
    pipe, lights, world, clouds, actors, twin, hero, shades, loot, sanctum, secrets, people,
    // Dress the hero: { weapon, helm, chest, cloak } items and the ascension rank (js/render/gear.js).
    wear(look) { cloakId = dressHero(hero, [actors, twin], look); glint = -1; }, fx, cam, zone, view, opts, debris, bview, get sim() { return sim; },
    get tier() { return tier; },
    onEvent(e) {
      const p = sim.state.player;
      view.onEvent(e); bview.onEvent(e); secrets.onEvent(e); people.onEvent(e); if (e.t === 'dash') shadeT = 0.2;
      if (e.t === 'domainCharge') pulse = 0.12;
      else if (e.t === 'domainWave') { pulse = 0.5; cam.shake = 0.7 * opts.shake; lights.flash({ x: zone.anchor.x, z: zone.anchor.z, r: 22, color: 'ffd890', i: 2.2, life: 0.9 }); }
    },
    setQuality(t) { if (!QUALITY[t] || t === tier) return; tier = t; pipe.setQuality(QUALITY[t]); fx.setQuality(QUALITY[t]); debris.setQuality(QUALITY[t]); },
    // Run the moving effects forward without drawing (staged shots step the sim and want things mid-flight).
    advance(dt) { const s = sim.state; view.update(1, dt, s.time); bview.update(dt, s); debris.update(dt); fx.update(dt, cam.x, cam.z, s.domain); },
    resize() { pipe.resize(); },
    // A new run on the same map: hand over the new sim and forget the old fight.
    setSim(n) { sim = n; secrets.setSim(n); people.setSim(n); pipe.setLook(lookFor(kit.look, n.W.zd.id)); loot.reset(); view.setSim(n); view.reset(); bview.reset(); debris.reset(); clouds.border.m.visible = true; cam.x = n.state.player.x; cam.z = n.state.player.z; cam.shake = 0; },
    // Freeze the view on a point {x, z, zoom} (staged shots, cutscenes). null hands it back to the player.
    fix(v) { fixed = v; },
    // Turn the street's own lamps and the Anchor down (0..1), for the opening's dark.
    dim(k) { if (k === dimK) return; dimK = k; for (const z of zoneLights) if (!z.off) lights.set(z.id, { i: (z.l.i ?? 1) * k }); },
    draw(alpha, dt) {
      const s = sim.state, p = s.player, d = s.domain, time = s.time + alpha * STEP;
      const x = p.px + (p.x - p.px) * alpha, z = p.pz + (p.z - p.pz) * alpha;
      const lead = 0.16, cine = s.cine, boss = s.boss, dying = boss?.act === 'dying', k = 1 - Math.exp(-dt * (cine || dying ? 4 : 7));
      let wx = x + p.vx * lead, wz = z - 0.9 + p.vz * lead;
      if (cine) { wx = cine.x; wz = cine.z - (cine.kind === 'boss' ? 2.5 : 0.5); } else if (dying) { wx = boss.x; wz = boss.z - 2; } else if (boss) { wx += Math.max(-5, Math.min(5, (boss.x - x) * 0.3)); wz += Math.max(-4.5, Math.min(2.5, (boss.z - 4 - z) * 0.3)); }
      cam.x += (wx - cam.x) * k; cam.z += (wz - cam.z) * k; const kd = Math.exp(-dt * 12); cam.kx *= kd; cam.kz *= kd;
      const zk = 1 - Math.exp(-dt * 3.2);
      cam.shake = Math.max(0, cam.shake - dt * 1.4); cam.sx = Math.sin(time * 61) * cam.shake * 0.22; cam.sz = Math.cos(time * 53) * cam.shake * 0.18;
      hs.x = x; hs.z = z; hs.yaw = p.yaw; hs.speed = p.speed; hs.phase = p.phase; hs.action = p.action; hs.t = p.t + alpha * STEP; hs.dur = p.dur; hs.combo = p.combo; hs.wind = p.wind; hs.shape = p.shape; hs.burnt = p.st.burn.t > 0 ? 1 : 0; hs.time = time; hs.flash = p.flash;
      { const g = ((Math.floor(time / 0.6) % 6) + 6) % 6; if (g !== glint) { glint = g; hero.setPart('cloak', g & 1 ? cloakId : cloakId + (g >> 1)); } }   // a thread catches the light now and then
      hero.pose(hs);
      shadeT -= dt; if (shadeT > 0 && s.tick % 3 === 0 && shades[shadeN].t > 0.02) { const g = shades[shadeN]; shadeN = (shadeN + 1) % shades.length; g.t = 0; g.a.dissolve = 0; g.a.pose(hs); }
      for (const g of shades) if (g.t < 0.24 && ((g.t += dt) >= 0.24 || dt === 0)) { g.t = 9; g.a.hide(); }   // paused: no ghost left glued on
      aura.r = s.stats ? s.stats.aura : PLAYER.auraR; aura.x = x; aura.z = z; sl.x = x; sl.z = z + 0.4; lights.set(lantern, sl); al.i = (0.8 + 0.12 * Math.sin(time * 2) + d.charge * 1.5) * dimK; lights.set(anchorLight, al);
      if (p.speed > 4 && Math.floor(p.phase / 3.14) !== step) { step = Math.floor(p.phase / 3.14); fx.burst({ x, z, y: 0.08, n: 2, color: 'a898a0', speed: 0.7, up: 0.7, size: 1, life: 0.35, grav: 1.5 }); }
      pulse = Math.max(0, pulse - dt * 1.3); pipe.grade.uPulse.value = pulse - d.charge * 0.22 + view.grade;
      const tx = fixed ? fixed.x : cam.x + cam.sx + cam.kx, tz = fixed ? fixed.z : cam.z + cam.sz + cam.kz;
      view.update(alpha, dt, time); bview.update(dt, s); debris.update(dt); loot.update(s, time); sanctum.update(time); secrets.update(dt, time); people.update(dt, time);
      lights.update(dt, time, d, aura); clouds.update(d); fx.update(dt, tx, tz, d);
      frame.tx = tx; frame.tz = tz; const zw = wantZoom(d); cam.zoom = d.phase === 'idle' ? cam.zoom + (zw - cam.zoom) * zk : zw; frame.zoom = fixed?.zoom ?? cam.zoom; frame.time = time; hole.x = x; hole.z = z;
      pipe.render(frame);
    },
    stats: () => ({ ...pipe.info(), tier, debris: debris.count, fires: s0().fires.length, alive: s0().foes.length }),
  };
}

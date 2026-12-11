import * as THREE from 'three';

// Draws what js/sim/breakage.js decides: hit flashes and chips, stage changes, pieces shaking loose and falling, fires on
// burning pieces, fuses and explosions. Reads sim.state.falls / sim.state.fires every frame; everything else is events.
export function createBreakView({ zone, world, fx, debris, lights, cam, opts, kit, view }) {
  const B = zone.breakables, defs = world.defs, flash = new Map(), fires = new Map(), shook = new Set();
  const pal = (b) => kit.RUBBLE[defs[b.kind]?.mat] || kit.RUBBLE.brick;
  const kindOf = (b) => { const m = defs[b.kind]?.mat; return m === 'wood' || m === 'leaf' ? 'wood' : m === 'metal' ? 'metal' : m === 'cloth' || m === 'paper' ? 'cloth' : m === 'glass' ? 'glass' : 'stone'; };
  const glassy = (b) => /window|shop|freezer|phonebox|car\.|van|bus|washer|tv/.test(b.kind);
  const vol = (b) => Math.min(3, b.shape.hx * Math.min(b.shape.hy, 3.4) * Math.max(0.35, b.shape.hz) * 2);
  const near = (x, z, m = 4) => Math.abs(x - cam.x) < opts.halfW() + m && Math.abs(z - cam.z) < opts.halfH() + m + 2;
  const shake = (k, x, z) => { const d = Math.hypot(x - cam.x, z - cam.z), f = Math.max(0, 1 - d / 26); cam.shake = Math.min(1.1, Math.max(cam.shake, k * f * opts.shake)); };
  const Pv = new THREE.Vector3(), Qv = new THREE.Quaternion(), Ev = new THREE.Euler();
  let time = 0, sim = null, trickle = 0;

  const ON = {
    breakHit(e) {
      const b = B[e.id]; flash.set(e.id, e.team === 'player' ? 1 : 0.6); if (!near(e.x, e.z)) return;
      const k = kindOf(b), y = Math.min(1.4, (b.fallen ? 0 : b.y) + 0.7);
      debris.burst({ x: e.x, y, z: e.z + 0.15, hx: 0.15, hy: 0.4, hz: 0.1, pal: pal(b), n: e.team === 'player' ? 4 : 3, power: 2.6, up: 2.4, size: 0.75, keep: false, life: 1.4, kind: k, burnt: b.burnt });
      if (k === 'metal') fx.burst({ x: e.x, y, z: e.z + 0.2, n: 7, color: 'ffe0a0', speed: 5, up: 3, size: 1, life: 0.25, grav: 9, e: 1 });
      else debris.puff(e.x, y, e.z + 0.2, 0.35, 0.8, 'b0a4a4', 0.5);
    },
    break(e) {
      const b = B[e.id]; world.sync(b); if (!near(e.x, e.z)) return;
      const k = kindOf(b), v = vol(b), last = e.stage >= 3, y = (b.fallen ? 0 : b.y) + (b.y > 0 ? 0 : Math.min(1.2, b.shape.hy * 0.3));
      debris.burst({ x: b.x, y, z: b.z + 0.1, hx: b.shape.hx * 0.8, hy: Math.min(2.4, b.shape.hy * 0.7), hz: Math.max(0.15, b.shape.hz), pal: pal(b), n: Math.round((last ? 10 : 4) + v * (last ? 12 : 5)), power: last ? 3.4 : 2.4, up: last ? 3.6 : 2.6, size: last ? 1.1 : 0.85, keep: true, kind: k, burnt: b.burnt });
      if (glassy(b) && e.from < 2) { debris.burst({ x: b.x, y: y + 0.6, z: b.z + 0.25, hx: b.shape.hx * 0.6, hy: 0.6, hz: 0.1, pal: ['bfe4f0', '88b4cc', '5c84a8'], n: 6, power: 3.2, up: 2.5, size: 0.9, keep: false, life: 1.6, kind: 'glass' }); fx.burst({ x: b.x, y: y + 0.8, z: b.z + 0.3, n: 6, color: 'e8f8ff', speed: 3.5, up: 2.5, size: 1, life: 0.35, grav: 12, e: 0.8 }); }
      if (k === 'metal') fx.burst({ x: b.x, y, z: b.z + 0.2, n: 14, color: 'ffd890', speed: 6, up: 4, size: 1, life: 0.35, grav: 10, e: 1 });
      if (k === 'wood') debris.burst({ x: b.x, y, z: b.z + 0.1, hx: b.shape.hx * 0.6, hy: 0.6, hz: 0.2, pal: ['d8a874', 'a87450', 'f0c89a'], n: 6, power: 3.6, up: 3, size: 1.4, keep: last, life: 4, kind: 'wood' });
      for (let i = 0; i < (last ? 3 + v * 2 : 1); i++) debris.puff(b.x + (Math.random() - 0.5) * b.shape.hx * 1.6, 0.4 + Math.random() * 0.8, b.z + 0.3, 0.5 + v * 0.25, last ? 2.8 : 1.4, 'a89c9c', 0.3);
      if (e.big) shake(last ? 0.32 : 0.14, b.x, b.z);
    },
    rumble(e) {
      if (!near(e.x, e.z, 8)) return; if (e.depth === 0) { shake(0.18, e.x, e.z); debris.puff(e.x, e.y + 0.3, e.z + 0.2, 0.6, 1.6, 'a89c9c', -0.2); }
      shook.add(e.id);
    },
    crash(e) {
      const b = B[e.id]; world.sync(b); shook.delete(e.id); if (!near(e.x, e.z, 6)) return;
      const v = vol(b), k = kindOf(b);
      debris.burst({ x: b.x, y: 0.3, z: b.z, hx: b.shape.hx, hy: 0.4, hz: Math.max(0.3, b.shape.hz), pal: pal(b), n: Math.round(6 + v * 9), power: 2.5 + Math.min(4, e.y * 0.6), up: 2 + e.y * 0.35, size: 1.1, keep: true, kind: k, burnt: b.burnt });
      debris.ring(b.x, b.z, e.r, Math.round(3 + v * 3), 'a89c9c', 2.6);
      if (k === 'metal') fx.burst({ x: b.x, y: 0.4, z: b.z, n: 10, color: 'ffd890', speed: 6, up: 3, size: 1, life: 0.3, grav: 10, e: 1 });
      shake(Math.min(0.55, 0.15 + v * 0.12 + e.y * 0.03), b.x, b.z);
    },
    ignite(e) { if (near(e.x, e.z)) fx.burst({ x: e.x, y: e.y + 0.6, z: e.z + 0.2, n: 8, color: 'ffb050', speed: 2, up: 3, size: 1, life: 0.5, grav: 2, e: 1 }); },
    burnout(e) { const b = B[e.id]; world.sync(b); if (near(e.x, e.z)) for (let i = 0; i < 3; i++) debris.puff(e.x + (Math.random() - 0.5), (b.fallen ? 0 : b.y) + 0.8, e.z, 0.6, 2.4, '4c4450', 0.6); },
    fuse(e) { if (near(e.x, e.z)) fx.burst({ x: e.x, y: 1, z: e.z + 0.3, n: 10, color: 'ffd060', speed: 3, up: 3, size: 1, life: 0.4, grav: 6, e: 1 }); },
    explode(e) {
      const b = B[e.id]; world.sync(b); const r = e.r;
      lights.flash({ x: e.x, z: e.z, r: r * 3, color: 'ff9030', i: 1.8, life: 0.6 }); lights.flash({ x: e.x, z: e.z, r: r * 1.3, color: 'ffe0a0', i: 1.2, life: 0.15 });
      if (!near(e.x, e.z, 10)) return;
      view.ring(e.x, e.z, r, 'ffc060', 0.45); view.ring(e.x, e.z, r * 0.6, 'fff4d0', 0.25);
      for (let i = 0; i < 7; i++) { const a = i * 0.9 + Math.random(), d = i ? r * 0.3 : 0; debris.puff(e.x + Math.cos(a) * d, 0.7 + Math.random() * 0.8, e.z + Math.sin(a) * d * 0.7, r * (i ? 0.26 : 0.36), 0.45, i % 2 ? 'ffb040' : 'ff6a20', 2.4, Math.cos(a) * 3, Math.sin(a) * 2, 1); }
      debris.ring(e.x, e.z, r * 0.9, 10, '8a7c84', 2.4);
      fx.burst({ x: e.x, y: 0.8, z: e.z, n: 30, color: 'ffb040', speed: r * 2.4, up: 6, size: 2, life: 0.55, grav: 3, e: 1 });
      fx.burst({ x: e.x, y: 1, z: e.z, n: 26, color: 'fff0a0', speed: r * 1.6, up: 8, size: 2, life: 0.35, grav: 2, e: 1 });
      fx.burst({ x: e.x, y: 0.6, z: e.z, n: 30, color: 'ff7030', speed: r * 3, up: 5, size: 1, life: 0.9, grav: 7, e: 0.9 });
      debris.burst({ x: e.x, y: 0.6, z: e.z, hx: b.shape.hx, hy: 0.6, hz: b.shape.hz, pal: ['3c3040', '5c4650', b.kind === 'canister' ? 'd8402c' : '8890a8', '241c2c'], n: 18 + Math.round(r * 3), power: r * 2.2, up: 7, size: 1.1, keep: true, kind: 'metal', burnt: 0.6 });
      for (let i = 0; i < 9; i++) { const a = i * 0.7; debris.puff(e.x + Math.cos(a) * r * 0.4, 0.8 + Math.random() * 1.5, e.z + Math.sin(a) * r * 0.3, 0.9 + Math.random() * 0.6, 3.2, i % 3 ? '3c3444' : '5c4c50', 0.8, Math.cos(a) * 2, Math.sin(a) * 1.5); }
      shake(Math.min(1, 0.4 + r * 0.1), e.x, e.z);
    },
  };

  const fireAt = (b) => { const s = b.vehicle ? 1 : b.explosive ? 0.8 : Math.max(0.55, Math.min(1.15, 0.45 + b.shape.hx * 0.35)), y = b.fallen ? 0 : b.y + (b.vehicle ? 0.7 : 0); return { x: b.x, y, z: b.z + Math.min(0.5, b.shape.hz + 0.15), s, li: 0.55, lr: 0.8 }; };
  return {
    onEvent(e) { ON[e.t]?.(e); },
    setSim(s) { sim = s; },
    reset() { for (const f of fires.values()) fx.removeFire(f.h); fires.clear(); flash.clear(); shook.clear(); },
    get fires() { return fires.size; },
    update(dt, S) {
      time += dt;
      // Falling pieces: shake loose, then drop and tumble a little.
      trickle -= dt; const dusty = trickle <= 0; if (dusty) trickle = 0.12;
      for (const f of S.falls) {
        const b = f.b, h = b.id * 0.618 % 1, s = h < 0.5 ? -1 : 1;
        if (f.t < f.delay) {
          const j = 0.035 * Math.min(1, f.t / f.delay + 0.3), k = Math.sin(time * 60 + b.id) * j;
          world.setPose(b.id, Pv.set(b.x + k, b.y - j * 0.5, b.z), Qv.setFromEuler(Ev.set(k * 0.6, b.rot, k * 0.4)));
          if (dusty && near(b.x, b.z, 4) && Math.random() < 0.3) debris.burst({ x: b.x, y: b.y, z: b.z + 0.2, hx: b.shape.hx * 0.7, hy: 0.1, hz: 0.1, pal: pal(b), n: 1, power: 0.4, up: 0.2, size: 0.55, keep: false, life: 1.2, kind: kindOf(b) });
        } else {
          const t = f.t - f.delay, y = Math.max(0, f.y0 - 0.5 * 22 * t * t), tip = Math.min(0.5, t * (0.9 + h)) * s;
          world.setPose(b.id, Pv.set(b.x + tip * 0.4, y, b.z + Math.abs(tip) * 0.6), Qv.setFromEuler(Ev.set(Math.abs(tip) * 0.8, b.rot, tip)));
        }
      }
      // Fires on burning pieces.
      for (const f of fires.values()) f.on = false;
      for (const q of S.fires) {
        const b = q.b; let f = fires.get(b.id);
        if (!f) { const o = fireAt(b); f = { h: fx.addFire(o), at: 0, fallen: b.fallen }; fires.set(b.id, f); }
        f.on = true;
        if (f.fallen !== b.fallen) { fx.removeFire(f.h); f.h = fx.addFire(fireAt(b)); f.fallen = b.fallen; }
        if ((f.at -= dt) <= 0 && !b.falling) { f.at = 0.3; world.sync(b); }
        if (b.fuse > 0) { flash.set(b.id, Math.sin(time * (b.fuse < 0.8 ? 46 : 22)) > 0 ? 0.85 : 0.15); }
      }
      for (const [id, f] of fires) if (!f.on) { fx.removeFire(f.h); fires.delete(id); world.sync(B[id]); }
      for (const [id, v] of flash) { const n = Math.max(0, v - dt * 7); world.setFlash(id, n); if (n <= 0) flash.delete(id); else flash.set(id, n); }
    },
  };
}

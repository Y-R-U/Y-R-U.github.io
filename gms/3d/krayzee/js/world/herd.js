// Cows (Muckle Bottom). Pure herd logic, no THREE, so tools/cow-sim.mjs can run it in node.
// A plane low and close makes the cows it is loud enough for turn head (then body) to track it, hold the stare a few
// seconds after it passes, then drop back to grazing. A very low, loud pass makes a cow take a few startled steps away,
// clamped inside its field. A herd far from every plane and the listener does no work at all.
export const COW = {
  reach: 150,           // m horizontal: beyond this a plane is not loud enough
  ceiling: 60,          // m AGL: above this a plane is ignored
  groundReach: 80,      // m: a rolling plane on the ground
  groundMinGs: 4,       // m/s
  track: 260,           // m: a staring cow keeps following the plane this far
  hold: [3, 5],         // s the stare lasts after the plane was last loud enough
  thresh: [0.05, 0.5],  // per-cow sensitivity: intensity needed to look up
  startle: 0.68,        // intensity for a few startled steps
  steps: [3, 6],        // m of startled steps
  walk: 1.6,            // m/s
  amble: 0.8,           // m/s back toward its grazing spot once the fuss is over (repeated startles never pile a herd on the hedge)
  home: 1,              // m from that spot counts as back
  headMax: 1.1,         // rad: head yaw limit, past it the body turns
  headRate: 1.8, bodyRate: 0.7, relaxRate: 0.5, // rad/s
  margin: 2.5,          // m kept from the field edge (hedge)
  wake: 350,            // m: listener this close to a field keeps its idle head-bob running
  graze: -0.6,          // rad head pitch while grazing
  mooGap: 25, mooMin: 0.45, hearing: 450,
};

const rr = (rnd, [a, b]) => a + rnd() * (b - a);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const toward = (v, t, max) => (Math.abs(t - v) <= max ? t : v + Math.sign(t - v) * max);

/**
 * fields: [{ cx, cz, u, v, a, b, count }] (footprints, half-sizes a/b). planes: [{ x, z, agl, gs, onGround, y? }].
 * Cow pose: x, z, y, ang (body yaw, +X = 0, sheep convention), hy (head yaw relative to the body), hp (head pitch).
 */
export function createHerd(fields, { rnd = Math.random, cfg = {}, heightAt = () => 0 } = {}) {
  const C = { ...COW, ...cfg };
  const cows = [];
  const herds = fields.map((f, k) => {
    const H = { ...f, k, r: Math.hypot(f.a, f.b), active: 0, awake: false, work: 0 };
    for (let i = 0; i < f.count; i++) {
      const lx = (rnd() - 0.5) * (f.a - C.margin) * 2, lz = (rnd() - 0.5) * (f.b - C.margin) * 2;
      const x = f.cx + lx * f.u[0] + lz * f.v[0], z = f.cz + lx * f.u[1] + lz * f.v[1];
      cows.push({ f: H, x, z, hx: x, hz: z, y: heightAt(x, z), ang: rnd() * Math.PI * 2, hy: 0, hp: C.graze, mode: 0, until: 0, thresh: rr(rnd, C.thresh),
        tx: 0, tz: 0, ty: 0, sx: 0, sz: 0, step: 0, startles: 0, stares: 0, stl: false, phase: rnd() * 6, s: 0.9 + rnd() * 0.25, dirty: true });
    }
    return H;
  });
  const S = { t: 0, work: 0, moos: 0, mooAt: -1e9, stares: 0, startles: 0 };
  const api = { cows, herds, cfg: C, onMoo: null };

  function intensity(p, d) {
    if (p.onGround) return p.gs < C.groundMinGs || d > C.groundReach ? 0 : (1 - d / C.groundReach) * Math.min(1, (p.gs - C.groundMinGs) / 20) * 0.75;
    if (!(p.agl < C.ceiling) || d > C.reach) return 0;
    const loud = 0.75 + 0.25 * Math.min(1, (p.gs || 0) / 60);
    return Math.min(1, (1 - d / C.reach) * (1 - Math.max(0, p.agl) / C.ceiling) * loud * 1.25);
  }

  function clamp(c) {
    if (C.fence === false) return false; // tools/cow-sim.mjs --falsify=fence only
    const f = c.f, dx = c.x - f.cx, dz = c.z - f.cz;
    let lx = dx * f.u[0] + dz * f.u[1], lz = dx * f.v[0] + dz * f.v[1];
    const ax = f.a - C.margin, bz = f.b - C.margin;
    const nx = Math.max(-ax, Math.min(ax, lx)), nz = Math.max(-bz, Math.min(bz, lz));
    if (nx === lx && nz === lz) return false;
    c.x = f.cx + nx * f.u[0] + nz * f.v[0]; c.z = f.cz + nx * f.u[1] + nz * f.v[1];
    return true;
  }

  function update(dt, planes = [], listener = null) {
    if (!(dt > 0)) return false;
    dt = Math.min(dt, 0.25);
    const now = (S.t += dt);
    let moved = false;
    for (const H of herds) {
      let near = false;
      for (const p of planes) if (Math.hypot(p.x - H.cx, p.z - H.cz) < C.track + H.r) { near = true; break; }
      H.awake = near || (!!listener && Math.hypot(listener.x - H.cx, listener.z - H.cz) < C.wake + H.r);
      if (!near && !H.active && !H.awake) continue;
      H.active = 0;
      for (const c of cows) {
        if (c.f !== H) continue;
        S.work++; H.work++;
        let best = null, bi = 0, bd = Infinity;
        if (near) for (const p of planes) {
          const d = Math.hypot(p.x - c.x, p.z - c.z), I = intensity(p, d);
          if (I > bi) { bi = I; best = p; }
          if (c.mode && d < bd && d < C.track && (p.onGround || p.agl < C.ceiling * 2)) { bd = d; c.tx = p.x; c.tz = p.z; c.ty = p.onGround ? 0 : Math.max(0, p.agl); }
        }
        if (best && bi > c.thresh) {
          if (c.mode === 0 || c.mode === 3) { c.stares++; S.stares++; }
          if (bi > C.mooMin && now - S.mooAt > C.mooGap && (!listener || Math.hypot(listener.x - c.x, listener.z - c.z) < C.hearing)) { S.mooAt = now; S.moos++; api.onMoo?.({ x: c.x, z: c.z, I: bi }); }
          if (c.mode !== 2) c.mode = 1;
          c.until = now + rr(rnd, C.hold);
          c.tx = best.x; c.tz = best.z; c.ty = best.onGround ? 0 : Math.max(0, best.agl);
          if (bi > C.startle && !c.stl && c.mode !== 2) {
            c.stl = true;
            const dx = c.x - best.x, dz = c.z - best.z, dl = Math.hypot(dx, dz) || 1;
            c.mode = 2; c.sx = dx / dl; c.sz = dz / dl; c.step = rr(rnd, C.steps); c.startles++; S.startles++;
          }
        }
        if (c.mode === 2) {
          const go = Math.min(c.step, C.walk * dt);
          c.x += c.sx * go; c.z += c.sz * go; c.step -= go;
          const want = Math.atan2(-c.sz, c.sx);
          c.ang = wrap(c.ang + toward(0, wrap(want - c.ang), C.bodyRate * 2.5 * dt));
          if (clamp(c)) c.step = 0;
          c.y = heightAt(c.x, c.z);
          if (c.step <= 0.01) { c.step = 0; c.mode = 1; }
        }
        let hy = c.hy, hp = c.hp, ang = c.ang;
        if (c.mode === 1 || c.mode === 2) {
          const dx = c.tx - c.x, dz = c.tz - c.z, d = Math.hypot(dx, dz) || 1;
          const err = wrap(Math.atan2(-dz, dx) - c.ang);
          const over = Math.abs(err) - C.headMax * 0.8;
          if (over > 0 && c.mode === 1) ang = wrap(ang + Math.sign(err) * Math.min(over, C.bodyRate * dt));
          hy = toward(hy, Math.max(-C.headMax, Math.min(C.headMax, wrap(Math.atan2(-dz, dx) - ang))), C.headRate * dt);
          hp = toward(hp, Math.min(0.5, Math.atan2(c.ty, d)), C.headRate * dt);
          if (c.mode === 1 && now > c.until) c.mode = 3;
        } else if (c.mode === 3) {
          hy = toward(hy, 0, C.relaxRate * dt); hp = toward(hp, C.graze, C.relaxRate * dt);
          if (!hy && hp === C.graze) { c.mode = 0; c.stl = false; }
        } else if (H.awake) hp = C.graze + Math.sin(now * 1.3 + c.phase) * 0.08 * Math.max(0, Math.sin(now * 0.21 + c.phase * 3));
        let amb = false;
        if ((c.mode === 0 || c.mode === 3) && !C.noHome) {
          const dx = c.hx - c.x, dz = c.hz - c.z, d = Math.hypot(dx, dz);
          if (d > (c.ambling ? 0.05 : C.home)) {
            amb = c.ambling = true;
            const want = Math.atan2(-dz, dx), err = wrap(want - ang);
            ang = wrap(ang + toward(0, err, C.bodyRate * 1.5 * dt));
            const go = Math.min(d, C.amble * dt * Math.max(0, Math.cos(err)));
            c.x += dx / d * go; c.z += dz / d * go; c.y = heightAt(c.x, c.z);
          } else c.ambling = false;
        }
        if (c.mode || amb) H.active++;
        if (hy !== c.hy || hp !== c.hp || ang !== c.ang || c.mode === 2 || amb) { c.hy = hy; c.hp = hp; c.ang = ang; c.dirty = moved = true; }
      }
    }
    return moved;
  }

  api.update = update;
  api.inField = (c, margin = 0) => {
    const f = c.f, dx = c.x - f.cx, dz = c.z - f.cz;
    return Math.abs(dx * f.u[0] + dz * f.u[1]) <= f.a - margin + 0.01 && Math.abs(dx * f.v[0] + dz * f.v[1]) <= f.b - margin + 0.01;
  };
  Object.defineProperty(api, 'state', {
    get: () => ({ t: +S.t.toFixed(2), work: S.work, moos: S.moos, stares: S.stares, startles: S.startles,
      staring: cows.filter((c) => c.mode === 1 || c.mode === 2).length, active: cows.filter((c) => c.mode).length }),
  });
  return api;
}

// the game side (site.js builds it, main.js calls cows.update once a frame like world.sheep): traffic → planes, moo → audio
export function createCows({ herd, write, heightAt }) {
  const planes = [];
  const W = { herd, ctx: null };
  herd.onMoo = (m) => {
    const a = W.ctx?.audio;
    if (!a?.playMoo) return;
    try { a.playMoo({ position: [m.x, (heightAt ? heightAt(m.x, m.z) : 0) + 1.4, m.z], gain: 0.7, pitch: 0.9 + Math.random() * 0.2 }); } catch (e) { /* sound is optional */ }
  };
  W.update = (dt, traffic = [], listener = null, ctx = {}) => {
    W.ctx = ctx;
    planes.length = 0;
    for (const e of traffic) {
      const ac = e.ac;
      if (!ac || ac.crashed) continue;
      planes.push({ x: ac.pos.x, z: ac.pos.z, agl: ac.agl, gs: ac.gs ?? 0, onGround: !!ac.onGround });
    }
    if (herd.update(dt, planes, listener)) write();
  };
  Object.defineProperty(W, 'state', { get: () => herd.state });
  return W;
}

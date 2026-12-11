import { rng } from './rng.js';

// The spirit domain's shape, growth and membership. Pure. The renderer bakes radiusAt() into a texture, so what you see
// is exactly what contains() answers.
//
// createDomain({cx, cz, radii, seed, edge}) — edge(theta) is the world boundary distance; the domain never passes it.
// expand() → false when busy or already at the last stage. step(dt) drives the moment and emits events through `emit`.
//   domainCharge {stage}      anticipation starts, nothing has moved yet
//   domainWave   {stage, from, to}  the front starts rolling: gameplay sweeps enemies as `front` passes them
//   domainSettled{stage, full}
export const MOMENT = { charge: 0.6, wave: 2.3, settle: 1.3 };

export function createDomain({ cx = 0, cz = 0, radii = [9, 14, 20, 27, 35, 46, 90], seed = 1, edge = null, emit = () => {} } = {}) {
  const r = rng(seed ^ 0x5d0a);
  const harm = [2, 3, 5, 7, 11].map((k, i) => ({ k, a: [0.05, 0.055, 0.035, 0.022, 0.012][i] * r.range(0.7, 1.2), p: r.range(0, 6.283), d: r.range(-0.5, 0.5) }));
  const d = {
    cx, cz, radii, stage: 0, radius: radii[0], phase: 'idle', t: 0, from: radii[0], to: radii[0],
    front: radii[0],     // how far out the light has reached (== radius except for a slight lead during the wave)
    recoil: 0,           // 0..1 how hard the clouds are being thrown back
    charge: 0,           // 0..1 during anticipation
    version: 0,          // bumps whenever the outline changes
    get maxStage() { return radii.length - 1; },
    get full() { return d.stage >= radii.length - 1; },
  };

  function shape(theta, R) {
    let s = 1;
    for (const h of harm) s += h.a * Math.sin(h.k * theta + h.p + h.d * R * 0.12);
    const v = R * s;
    return edge ? Math.min(v, edge(theta)) : v;
  }
  d.radiusAt = (theta) => shape(theta, d.radius);
  d.radiusAtStage = (theta, st) => shape(theta, radii[st]);
  // Signed distance to the border along the ray from the centre: negative inside.
  d.distance = (x, z) => {
    const dx = x - d.cx, dz = z - d.cz;
    return Math.hypot(dx, dz) - d.radiusAt(Math.atan2(dz, dx));
  };
  d.contains = (x, z, margin = 0) => d.distance(x, z) <= -margin;
  // Nearest-ish point on the border, for spawns and effects.
  d.borderPoint = (theta, off = 0, out = {}) => {
    const R = d.radiusAt(theta) + off;
    out.x = d.cx + Math.cos(theta) * R; out.z = d.cz + Math.sin(theta) * R;
    return out;
  };
  d.canExpand = () => d.phase === 'idle' && !d.full;
  d.setStage = (k) => {
    d.stage = Math.max(0, Math.min(radii.length - 1, k | 0));
    d.radius = d.front = d.from = d.to = radii[d.stage];
    d.phase = 'idle'; d.t = 0; d.recoil = d.charge = 0; d.version++;
  };
  d.expand = () => {
    if (!d.canExpand()) return false;
    d.phase = 'charge'; d.t = 0; d.from = d.radius; d.to = radii[d.stage + 1];
    emit({ t: 'domainCharge', stage: d.stage + 1 });
    return true;
  };
  d.step = (dt) => {
    if (d.phase === 'idle') return;
    d.t += dt;
    if (d.phase === 'charge') {
      const k = Math.min(1, d.t / MOMENT.charge);
      d.charge = k * k;
      d.radius = d.from * (1 - 0.06 * k * k);       // it draws breath before it pushes
      d.front = d.radius;
      if (k >= 1) { d.phase = 'wave'; d.t = 0; d.stage++; emit({ t: 'domainWave', stage: d.stage, from: d.from, to: d.to }); }
    } else if (d.phase === 'wave') {
      const k = Math.min(1, d.t / MOMENT.wave);
      const e = k < 1 ? 1 - Math.pow(1 - k, 2.6) : 1;
      d.charge = Math.max(0, 1 - k * 5);
      d.radius = d.from * 0.94 + (d.to - d.from * 0.94) * e;
      d.front = d.radius + 2.5 * Math.sin(Math.PI * k);
      d.recoil = Math.sin(Math.PI * Math.min(1, k * 1.05)) * (1 - 0.3 * k);
      if (k >= 1) { d.phase = 'settle'; d.t = 0; d.recoil = 0; d.radius = d.front = d.to; }
    } else {
      const k = Math.min(1, d.t / MOMENT.settle);
      d.radius = d.to * (1 + 0.03 * Math.sin(k * Math.PI * 2) * (1 - k));
      d.front = d.radius;
      if (k >= 1) { d.phase = 'idle'; d.t = 0; d.radius = d.front = d.to; emit({ t: 'domainSettled', stage: d.stage, full: d.full }); }
    }
    d.version++;
  };
  return d;
}

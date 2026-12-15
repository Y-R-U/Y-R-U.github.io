import { rng } from './rng.js';
import { BOONS } from '../data/boons.js';
import { touches } from './combat.js';

// Plays through the same input record a person does. Modes:
//   player  mediocre: slow to react, misses some telegraphs, never plans
//   still   stands at the spawn and does nothing        swing  stands still holding attack
//   kite    runs and dodges for ever, never attacks      runner  kites, but expands and picks boons when it can
export function createBot(sim, { mode = 'player', seed = 7, miss = 0.3, react = 0.3 } = {}) {
  const { W } = sim, { S, P } = W, R = rng(seed * 131 + 17), seen = new Map();
  let think = 0, gx = 0, gz = 0, stuck = 0, side = 1, jig = 0;
  const path = { x: 0, z: 0 };
  // Follow the flow field back from a goal to the player, then head for the furthest point of that trail in plain sight.
  const clear = (x, z) => { const dx = x - P.x, dz = z - P.z, n = Math.ceil(Math.hypot(dx, dz) / 0.45); for (let i = 1; i < n; i++) if (!W.zone.walkable(P.x + dx * i / n, P.z + dz * i / n, 0.42)) return false; return true; };
  const toward = (x, z) => {
    let cx = x, cz = z, d = W.nav.at(x, z);
    for (let i = 0; i < 70 && d !== 65535 && d > 1 && !clear(cx, cz); i++) { let bx = cx, bz = cz, b = d; for (let q = 0; q < 4; q++) { const nx = cx + (q === 0) - (q === 1), nz = cz + (q === 2) - (q === 3), v = W.nav.at(nx, nz); if (v < b) { b = v; bx = nx; bz = nz; } } if (b === d) break; cx = Math.floor(bx) + 0.5; cz = Math.floor(bz) + 0.5; d = b; }
    const dx = cx - P.x, dz = cz - P.z, l = Math.hypot(dx, dz) || 1; gx = dx / l; gz = dz / l;
  };
  const danger = (x, z, soon) => { for (const h of S.hazards) { if (h.team !== 'foe' || h.off) continue; if (h.wind > 0 && !h.fired) { if (h.wind - h.t > soon) continue; let s = seen.get(h.id); if (!s) { seen.set(h.id, s = { at: S.time + react * R.range(0.6, 1.5), no: R.chance(miss) }); if (seen.size > 400) seen.clear(); } if (s.no || S.time < s.at) continue; } if (touches(h, x, z, P.r + 0.35)) return h; } return null; };

  return (out) => {
    out.mx = out.mz = out.aimX = out.aimZ = 0; out.attack = out.dash = out.skill1 = out.skill2 = out.expand = out.interact = false;
    if (S.choice) { if (mode === 'still' || mode === 'swing' || mode === 'kite') { sim.act({ t: 'pick', i: 0 }); return out; } let bi = 0, bs = -1; S.choice.opts.forEach((o, i) => { const s = o.tier + (BOONS[o.id].need ? 3 : 0) + (o.up ? 0.6 : 0) + R() * 2; if (s > bs) { bs = s; bi = i; } }); sim.act({ t: 'pick', i: bi }); return out; }
    if (S.over || S.cine) return out;
    if (mode === 'still') return out;
    if (mode === 'swing') { out.attack = true; return out; }
    if (mode !== 'kite' && W.canExpand()) out.expand = true;
    const near = S.boss?.def.aim?.(W, S.boss) || W.nearFoe(P.x, P.z, 40), nd = near ? Math.hypot(near.x - P.x, near.z - P.z) - near.r : 99;

    if (mode === 'kite' || mode === 'runner') {
      let ax = 0, az = 0; for (const e of S.foes) { if (e.hp <= 0) continue; const dx = P.x - e.x, dz = P.z - e.z, d = Math.hypot(dx, dz) || 1; if (d < 12) { ax += dx / d / d; az += dz / d / d; } }
      const cx = -P.x * 0.012, cz = (3 - P.z) * 0.012; ax += cx + -az * 0.5 * side; az += cz + ax * 0.5 * side; const l = Math.hypot(ax, az) || 1; gx = ax / l; gz = az / l; if (P.speed < 2 && (stuck += W.dt) > 0.35) { side = -side; stuck = -0.4; jig = 0.4; } if ((jig -= W.dt) > 0) { const t = gx; gx = -gz * side; gz = t * side; }
      out.mx = gx; out.mz = gz; if (danger(P.x, P.z, 0.35) || nd < 1.4) out.dash = true; return out;
    }

    if ((think -= W.dt) <= 0) {
      think = 0.12; const low = P.hp < W.st.maxHp * 0.32, dread = P.dread > 55;
      let goal = null, best = 1e9;
      if (S.safe?.length) { for (const q of S.safe) { const d = Math.hypot(q.x - P.x, q.z - P.z); if (d < best) { best = d; goal = q; } } if (best < 1.2) { goal = null; gx = gz = 0; } }
      else if (S.called) goal = { x: W.zone.anchor.x, z: W.zone.anchor.z + 4 };
      else if ((low || dread) && !P.inside) goal = { x: W.zone.anchor.x, z: W.zone.anchor.z + 3 };
      else if (low && near && nd < 5 && !S.boss) { const l = Math.hypot(P.x - near.x, P.z - near.z) || 1; gx = (P.x - near.x) / l + R.range(-0.4, 0.4); gz = (P.z - near.z) / l + R.range(-0.4, 0.4); }
      else {
        for (const p of S.pickups) { const d = Math.hypot(p.x - P.x, p.z - P.z); if (d < 9 && d < best && (nd > 2.5 || p.kind === 'heart')) { best = d; goal = p; } }
        if (near && (nd < best + 1 || !goal)) goal = near;
      }
      if (goal) toward(goal.x, goal.z);
      if (P.speed < 1.2 && P.action === 'idle' && nd > 2) { stuck += 0.12; if (stuck > 0.5) { const a = R.range(0, 6.283); gx = Math.cos(a); gz = Math.sin(a); think = 0.5; stuck = 0; } } else stuck = 0;
    }
    const reach = 2.4 * W.st.reach;
    out.mx = gx; out.mz = gz; if (near && nd < 1.2) { out.mx *= 0.2; out.mz *= 0.2; }
    if (nd < reach + 0.5 && near && !near.immune) out.attack = true;
    if (near?.immune && nd < 4) { out.mx = -gx; out.mz = -gz; }
    const h = danger(P.x, P.z, 0.5);
    if (h) {
      let a = Math.atan2(P.z - h.z, P.x - h.x) + R.range(-0.5, 0.5); if (h.shape === 'line' || h.shape === 'cone' || h.shape === 'cross') { const q = (P.x - h.x) * Math.cos(h.yaw) - (P.z - h.z) * Math.sin(h.yaw), s = q < 0 ? -1 : 1; a = Math.atan2(-Math.sin(h.yaw) * s, Math.cos(h.yaw) * s); }
      out.mx = Math.cos(a); out.mz = Math.sin(a); const left = h.wind - h.t; if (left < 0.3 || h.shape === 'ring') out.dash = true; out.attack = false;
    }
    if (S.invert > 0 && S.invert < 2.6) { out.mx = -out.mx; out.mz = -out.mz; }
    const crowd = W.foesIn(P.x, P.z, 4.5).length; if (crowd >= 3 || (near && (near.boss || near.elite) && nd < 5 && !near.immune)) { if (R.chance(0.04)) out.skill1 = true; else if (R.chance(0.03)) out.skill2 = true; }
    return out;
  };
}

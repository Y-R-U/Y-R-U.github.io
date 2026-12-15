import { PETS } from '../data/pets.js';

// The companion: S.pet { id, x, z, y, yaw, act, t, k, sniff }. It follows a step behind and to one side, and does its one
// thing. No randomness, so a run with a pet replays exactly. W.setPet(id | null) swaps it mid-run.
export function installPets(W, id) {
  const { S, P } = W; let src = null, cd = 1, side = -1;
  W.setPet = (pid) => {
    if (src) { W.sources = W.sources.filter((s) => s !== src); src = null; }
    const d = PETS[pid]; S.pet = d ? { id: pid, x: P.x - 1, z: P.z + 0.8, y: d.fly ? 1.4 : 0, yaw: 0, act: 'idle', t: 0, k: 0, sniff: 0, tx: 0, tz: 0 } : null; cd = 1;
    if (d?.mods) { src = { id: 'pet.' + pid, kind: 'pet', def: { mods: () => d.mods }, v: 1, m: {} }; W.sources.push(src); }
    W.refresh?.();
  };
  const go = (q, tx, tz, spd) => { const dx = tx - q.x, dz = tz - q.z, d = Math.hypot(dx, dz); if (d < 0.05) return d; const s = Math.min(d, spd * W.dt); q.x += dx / d * s; q.z += dz / d * s; q.yaw = Math.atan2(dx, dz); return d; };
  W.stepPet = () => {
    const q = S.pet; if (!q || S.over === 'dead') return; const d = PETS[q.id], dt = W.dt; q.t += dt; cd -= dt;
    // Beside you on screen and a touch nearer the camera, on the side you are not facing, so the hero never hides it.
    const f = Math.sin(P.yaw); if (f > 0.5) side = -1; else if (f < -0.5) side = 1;
    const hx = P.x + side * 1.25, hz = P.z + 0.45;
    let tx = hx, tz = hz, spd = Math.max(d.speed, Math.hypot(P.vx, P.vz) + 2);
    if (Math.hypot(P.x - q.x, P.z - q.z) > 18) { q.x = hx; q.z = hz; }
    q.act = 'idle';
    if (q.id === 'rat') {
      let best = null, bd = 10;
      for (const p of S.pickups) { if (p.pull || p.off || p.kind === 'item' || p.ice || p.t < 0.4) continue; const e = Math.hypot(p.x - q.x, p.z - q.z); if (e < bd && Math.hypot(p.x - P.x, p.z - P.z) < 14) { bd = e; best = p; } }
      if (best) { tx = best.x; tz = best.z; spd = d.speed * 1.4; q.act = 'run'; if (bd < 0.7) best.pull = true; }
    } else if (q.id === 'wisp' && cd <= 0) {
      const e = W.nearFoe(P.x, P.z, 7); if (e) { cd = 1; q.act = 'zap'; q.k = q.t; W.shoot({ kind: 'spark', x: q.x, z: q.z, yaw: Math.atan2(e.x - q.x, e.z - q.z), speed: 11, life: 1.2, r: 0.4, dmg: W.st.dmg * 0.45 * W.st.skill, homing: 6, el: 'burn', afflict: ['burn', W.st.dmg * 0.15], src: 'boon', knock: 1 }); W.emit({ t: 'petAct', id: q.id, x: q.x, z: q.z }); }
    } else if (q.id === 'crane' && cd <= 0) {
      const e = W.nearFoe(P.x, P.z, 9); if (e) { cd = 5; q.k = q.t; if (!e.boss) e.stun = Math.max(e.stun || 0, 1.4); W.hurtFoe(e, W.st.dmg * 0.8, { src: 'boon', el: 'light', knock: 1 }); W.emit({ t: 'petAct', id: q.id, x: e.x, z: e.z }); }
    } else if (q.id === 'moth' && cd <= 0) {
      if (P.shield <= 0 && W.nearFoe(P.x, P.z, 10) && P.hp > 0) { cd = 12; P.shield = W.st.maxHp * 0.15; W.emit({ t: 'shield', on: true }); W.emit({ t: 'petAct', id: q.id, x: P.x, z: P.z }); } else cd = 0.5;
    } else if (q.id === 'wren' && cd <= 0) {
      cd = 4; if (P.hp > 0 && P.hp < W.st.maxHp * 0.8) { W.heal(W.st.maxHp * 0.03); W.emit({ t: 'petAct', id: q.id, x: q.x, z: q.z }); }
    } else if (q.id === 'dog' && cd <= 0) {
      cd = 1.5; let n = null, nd = 14; for (const s of W.secretsLeft?.() || []) { const e = Math.hypot(s.x - P.x, s.z - P.z); if (e < nd) { nd = e; n = s; } }
      q.sniff = n ? 1 - nd / 14 : 0; if (n) { q.tx = n.x; q.tz = n.z; W.emit({ t: 'sniff', k: q.sniff, x: q.x, z: q.z, to: n.id }); }
    }
    if (q.id === 'dog' && q.sniff > 0) { tx = hx + (q.tx - hx) * 0.25; tz = hz + (q.tz - hz) * 0.25; }
    const far = go(q, tx, tz, spd); if (far < 0.1 && q.id === 'dog' && q.sniff > 0) q.yaw = Math.atan2(q.tx - q.x, q.tz - q.z);
    q.moving = far > 0.1;
    if (d.fly) q.y = 1.3 + Math.sin(q.t * 3) * 0.2;
  };
  W.setPet(id);
}

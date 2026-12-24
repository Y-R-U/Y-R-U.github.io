// The old bear of the ring, joined to the fight. He has no health: what goes up is his respect, and a blow of his costs patience, never the hero's health.
// guardian: what createGuardian in js/mobs/bear returned.   tell(event, data): line, hit, touched, out, gift, respect, sleep, wake, wind, strike, roar, bonk, guard
import * as THREE from 'three';
import { TUNE } from './tuning.js';
const AWAKE = new Set(['face', 'wind', 'strike', 'recover', 'guardless', 'bonk']), A = new THREE.Vector3(), SAFE = { x: 0, z: 0, r: 0.24 };
export function createKeeper({ guardian, player, ring = () => {}, tell }) {
  const b = guardian.b, D = b.def; let met = false, sway = 0; const casts = new Map();
  // what the rest of the game sees of him: the same shape as a creature of js/mobs
  const mob = {
    keeper: true, kind: 'keeper', def: { name: D.name, height: D.height, boss: true }, size: 1, radius: D.radius, stage: 1, twin: null, aware: true, air: 0, attack: null,
    get x() { return b.x; }, get z() { return b.z; }, get yaw() { return b.yaw; }, get up() { return AWAKE.has(b.state); }, get state() { return b.state === 'guardless' || b.state === 'bonk' ? 'stagger' : b.state; }, get phase() { return b.state === 'wind' || b.state === 'recover' ? b.state : ''; }, get u() { return b.u; }, get hp() { return b.respect / D.respect.need; }, get level() { return ''; },
  };
  const api = {
    mob, guardian, get met() { return met; }, get awake() { return mob.up; }, get asleep() { return b.state === 'asleep'; }, get holding() { return !!b.carry; },
    near: p => Math.hypot(b.x - p.x, b.z - p.z) < TUNE.keeper.near,
    // awake to talk, nothing else; false: back to sleep
    talk(on) { guardian.brain.talk(on); if (on) met = true; },
    wake() { if (b.state !== 'asleep') return false; met = true; guardian.begin(); return true; },
    on(e) {
      if (e.type === 'wake') ring(1); if (e.type === 'sleep' || e.type === 'pass') ring(0); if (e.type === 'touched') sway = 1; if (e.type === 'out') sway = 0.4;
      tell(e.type, e);
    },
    hit(amount, dir) { if (!mob.up) return null; const r = guardian.hit(amount, dir); return { mob, dealt: 0, keeper: true, broken: r.broken, dir, defeated: false }; },
    reach: (x, z, r, o) => mob.up && guardian.overlap(x, z, r, o).length > 0,
    trace(from, to, radius) { if (!mob.up) return null; A.copy(to).sub(from); const l = A.length(); if (l < 1e-5) return null; A.divideScalar(l); const r = guardian.raycast(from, A, l, radius); return r && { point: new THREE.Vector3(r.point.x, r.point.y, r.point.z), normal: A.clone().negate(), info: { keeper: true } }; },
    // each cast counts once
    spell(p, i) { if (i.phase === 'end' || i.phase === 'tick' || !api.reach(p.x, p.z, Math.max(0.2, i.radius || 0.3))) return null; if (casts.size > 30) casts.clear(); if (casts.has(i.cast)) return null; casts.set(i.cast, 1); return api.hit(i.amount, i.dir ? { x: i.dir.x, z: i.dir.z } : { x: b.x - p.x, z: b.z - p.z }); },
    // after the hero has moved: he cannot be walked through, and while he puts somebody out he decides where they are
    before() { if (b.carry) { player.pos.x = b.carry.x; player.pos.z = b.carry.z; } else guardian.push(player.pos, b.state === 'asleep' ? 0.6 : 0.24); },
    // safe: nothing of his can touch the hero just now. here: the other world is the one being played
    update(dt, { here, safe }, camera) {
      sway *= Math.exp(-dt * 6); const p = player.pos; SAFE.x = p.x; SAFE.z = p.z; SAFE.r = safe ? -9 : 0.24; if (here && b.state !== 'asleep') guardian.update(dt, SAFE, camera); else if (here) { SAFE.x = p.x + 60; guardian.update(dt, SAFE, camera); } else guardian.draw(0, null, camera);      // asleep: he does not notice anybody by himself
      mob.attack = b.attack ? { dmg: b.attack.dmg } : null;
    },
    shake(camera) { if (sway > 0.01) camera.rotateZ(0.05 * sway * Math.sin(performance.now() / 40)); },
    bodies: () => guardian.bodies(), giveUp() { guardian.giveUp({ x: player.pos.x, z: player.pos.z, r: 0.24 }); },
    reset() { guardian.reset(); ring(0); met = false; sway = 0; }, dispose() { guardian.dispose(); },
  };
  return api;
}

// Somebody who fights for real and has to be woken or challenged: the Bin Chicken Emperor, the Foreman. To the rest of the game he looks like the bear in keeper.js, but he loses strength (`dignity`) to real blows and his own do harm.
// boss: what createEmperor in js/mobs/ibis or createForeman in js/mobs/foreman returned; boss.as = what is different about him, see AS.   tell(event, data): every event of his brain, plus the results of what is done to him
import * as THREE from 'three';
import { TUNE } from './tuning.js';
const A = new THREE.Vector3(), SAFE = { x: 0, z: 0, r: 0.24, safe: false }, AWAY = new Set(['bare', 'flee', 'fled', 'seat', 'sit', 'lie']);
// kind: the name events and sounds go by.   offer: the words on the button.   solo: small creatures leave when he gets up.   room: how far back the hero steps then; back, apart: how far the eyes draw back on a tall screen, and from which distance (at rest, in the fight); inside: never nearer to him than this; wide: how far they draw back on a wide screen, or not at all
const AS = { kind: 'emperor', offer: 'Challenge him', solo: false, room: 5, back: [2.8, 1.7], apart: [5.2, 4.3], inside: 2.4, lump: 0 };
export function createRival({ boss, player, ring = () => {}, tell }) {
  const b = boss.b, D = b.def, X = { ...AS, ...boss.as }, casts = new Map(); let met = false, back = 0, rose = 9;
  const mob = {
    keeper: true, rival: true, kind: X.kind, lump: X.lump, def: { name: D.name, height: D.height, boss: true }, size: 1, radius: D.radius, stage: 1, twin: null, aware: true, get max() { return b.max; },
    get x() { return b.x; }, get z() { return b.z; }, get yaw() { return b.yaw; }, get up() { return b.up; }, get air() { return b.y; }, get state() { return b.state === 'stuck' || b.state === 'lose' ? 'stagger' : b.state; }, get phase() { return b.phase || ''; }, get u() { return b.u; }, get t() { return b.t; }, get act() { return b.name; }, get attack() { return b.attack; }, get hp() { return b.hp; }, get level() { return b.level || ''; },
  };
  const strike = (amount, dir, who) => { const was = b.dignity, r = boss.hit(amount, dir, who); return r.courtier !== undefined ? null : { mob, dealt: Math.max(0, was - b.dignity), dir, cloth: !!r.cloth, broken: !!r.lost, defeated: r.beaten }; };
  const api = {
    mob, boss, rival: true, offer: X.offer, solo: X.solo, guests: X.guests, get met() { return met; }, get awake() { return b.up || !!b.hidden; }, get asleep() { return b.state === 'court'; }, get gone() { return AWAY.has(b.state); },
    near: p => boss.near(p), least: boss.least || 0, doze: () => boss.doze?.(player.pos), wake() { if (b.state !== 'court') return false; met = true; rose = 0; return boss.begin(player.pos); },
    on(e) { if (e.type === 'wake') ring(1); if (e.type === 'sleep' || e.type === 'fled') ring(0); tell(e.type, { ...e, at: mob }); },
    // everybody of his whom a blow meets; what comes back is what it did to him
    blow(amount, dir, x, z, r, o) { let got = null, any = false; for (const who of boss.overlap(x, z, r, o)) { any = true; got = strike(amount, dir, who) || got; } return any && { hit: got }; },
    trace(from, to, radius) { A.copy(to).sub(from); const l = A.length(); if (l < 1e-5) return null; A.divideScalar(l); const r = boss.raycast(from, A, l, radius); return r && { point: new THREE.Vector3(r.point.x, r.point.y, r.point.z), normal: A.clone().negate(), info: { keeper: true } }; },
    // each cast counts once for each of them, lingering ticks count again
    spell(p, i) {
      if (i.phase === 'end') return null; if (casts.size > 40) casts.clear(); let seen = casts.get(i.cast), got = null; if (!seen) casts.set(i.cast, seen = new Set());
      for (const who of boss.overlap(p.x, p.z, Math.max(0.15, i.radius || 0.3))) { if (i.phase !== 'tick' && seen.has(who)) continue; seen.add(who); got = strike(i.amount, i.dir ? { x: i.dir.x, z: i.dir.z } : { x: b.x - p.x, z: b.z - p.z }, who) || got; } return got;
    },
    // sitting, he and his throne are wider than they look from in front
    before() { boss.push(player.pos, b.state === 'court' ? 0.95 : 0.24); },
    update(dt, { here, safe }, camera) { const p = player.pos; SAFE.x = p.x; SAFE.z = p.z; SAFE.safe = safe; if (here) boss.update(dt, SAFE, camera); else boss.draw(0, null, camera); if (here && b.drag !== undefined) player.pace = TUNE.pace * b.drag; },
    // He is all neck close up. While he gets up the hero steps back and looks at him; on a tall screen the eyes stay further off than the sword
    frame(dt, camera, rig, free) {
      const p = player.pos, x = p.x - b.x, z = p.z - b.z, d = Math.hypot(x, z) || 1, first = rig.view === 'first'; rose += dt;
      if (b.state === 'rise' && !b.wrong) { if (d < X.room) { const k = Math.min(X.room - d, 3.4 * dt); player.push(x / d * k, z / d * k); } if (first && rose < 1.8) { const y = Math.atan2(x, z) - rig.yaw, k = 1 - Math.exp(-dt * 4); rig.yaw += Math.atan2(Math.sin(y), Math.cos(y)) * k; rig.pitch += (0.02 - rig.pitch) * k; } }
      const court = b.state === 'court', want = (b.up || court || X.solo && b.state === 'bare') && first && (camera.aspect < 0.8 || X.wide) ? Math.min(camera.aspect < 0.8 ? X.back[court ? 0 : 1] : X.wide, Math.max(0, X.apart[court ? 0 : 1] - d)) : 0; back += (want - back) * (1 - Math.exp(-dt * 3)); if (back < 0.01) return;
      let k = back; const inside = k => !free(p.x + Math.sin(rig.yaw) * k, p.z + Math.cos(rig.yaw) * k) || Math.hypot(p.x + Math.sin(rig.yaw) * k - b.x, p.z + Math.cos(rig.yaw) * k - b.z) < Math.min(d, X.inside); while (k > 0.1 && inside(k)) k -= 0.2; if (k < back) back = Math.max(0, k); camera.position.x += Math.sin(rig.yaw) * back; camera.position.z += Math.cos(rig.yaw) * back; camera.position.y += back * 0.1; if (camera.aspect >= 0.8) { camera.position.y += back * 0.22; camera.rotateX(-0.075 * back); } camera.updateMatrixWorld();
    },
    shake() {}, bodies: () => boss.bodies(), giveUp() { boss.giveUp(); }, reset() { boss.reset(); ring(0); met = false; casts.clear(); }, dispose() { boss.dispose(); },
  };
  return api;
}

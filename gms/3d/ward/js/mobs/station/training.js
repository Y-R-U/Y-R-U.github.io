// Partners for the tower room: one at a time, gentle to strong, for as long as the hero stands on the ring in between. Stepping off it is all it takes to stop:
// after a few quiet seconds the episode ends by its own rule (js/game/episode.js). In here nothing breaks that has to be explained afterwards.
export const RING = { x: 4.42, z: 3.97, r: 1.18 };
export const PLAN = { settle: 1.4, breath: 2.6, stand: 0.8, enough: 3, step: 0.7, above: 3, order: ['rat', 'mouse', 'rat', 'thorn', 'mouse', 'mimic'], then: ['thorn', 'mimic', 'mouse', 'rat', 'mimic'] };
// what comes as number n (0, 1, ...) for a hero of this level
export function partner(n, hero = 1, P = PLAN) { const kind = n < P.order.length ? P.order[n] : P.then[(n - P.order.length) % P.then.length]; return { kind, level: Math.max(1, Math.min(20, hero + P.above, 1 + Math.floor(n * P.step))) }; }
// Voices: assets/voice/bolster, `<group>_<n>`
export const LINES = {
  first: ['Evening. On the ring, a partner turns up. Off the ring, nobody does. Simple, and nobody has to fill in a form.'],
  again: ['Ring for more. Edge for enough. I shall be over here, supervising.'],
  strong: ['The next one has read a book about this.', 'This one asked for you by queue number.', 'Mind this one. It has been promoted.'],
};
export function createTraining({ game, stage, player }) {
  const { twin } = stage, door = stage.built?.door, inside = p => p.x > 2.62 && p.x < 6.24 && p.z > 2.56 && p.z < 5.38, near = p => Math.hypot(p.x - RING.x, p.z - RING.z) < RING.r;
  let n = 0, wait = 0, stood = 0, away = 0, mob = null, open = false, held = false, visits = 0;
  // blows that land on the room itself, or on anything beyond a shut gate, do no harm
  const hit = twin.hit, spared = id => { if (twin.world !== 'magic' || !inside(player.pos)) return false; const e = twin.sim.get(id); return !!e && (inside(e) || !!door && !door.open); };
  twin.hit = function (id, ...a) { if (!spared(id)) return hit.call(twin, id, ...a); game.fight.fx?.jolt?.(0.12); return null; };
  const line = (group, i, s) => { game.ui.line('Sir Bolster', LINES[group][i], s); game.tell('say', { who: 'bolster', group, index: i, text: LINES[group][i] }); };
  const hero = () => Math.round((game.skills.level('striking') + game.skills.level('warding')) / 2) || 1;
  const hold = on => { if (on === held) return; if (on && !game.episode.auto) return; held = on; game.episode.auto = !on; };
  function stop() { hold(false); if (mob && game.fight.mobs?.list.includes(mob)) game.fight.mobs.remove(mob); mob = null; open = false; }
  return {
    get count() { return n; }, get mob() { return mob; }, get open() { return open; }, spared,
    update(dt) {
      // behind a shut gate the others can only stare, and somebody who is stared at never comes to rest: they stay the furniture they are
      if (door && !door.open && inside(player.pos) && (twin.switching || twin.world === 'magic')) for (const m of [...game.fight.mobs?.list || []]) if (m.twin) { twin.veil(m.twin, false); game.fight.mobs.remove(m); }
      if (twin.world !== 'magic' || twin.switching || !inside(player.pos) && !mob) { if (open) stop(); return; }
      const F = game.fight, on = near(player.pos); if (!F.mobs) return;
      if (!open) { open = true; n = 0; wait = PLAN.settle; stood = away = 0; line(visits++ ? 'again' : 'first', 0, visits > 1 ? 3.6 : 6.5); }
      if (F.down) { hold(false); return; }
      if (mob) { if (mob.up || mob.state !== 'gone') { hold(true); return; } F.mobs.remove(mob); mob = null; n++; wait = PLAN.breath; stood = 0; }
      wait -= dt; stood = on ? stood + dt : 0; hold(on);
      if (on) away = 0; else if (away < PLAN.enough && (away += dt) >= PLAN.enough) game.episode.beat();      // had enough, whether he has beaten anybody or not
      if (wait > 0 || stood < PLAN.stand) return;
      const p = partner(n, hero()), a = Math.atan2(player.pos.z - RING.z, player.pos.x - RING.x), x = RING.x - Math.cos(a) * 1.0, z = RING.z - Math.sin(a) * 0.7; F.mobs.brain.nav.ready(); mob = F.mobs.spawn(p.kind, { x, z: Math.min(4.3, z), level: p.level });
      // creatures are put into the largest open piece of a place, and with the gate shut this room is not it
      const s = [[x, Math.min(4.3, z)], [3.3, 3.2], [5.4, 3.3], [4.4, 3.2]].map(([a, b]) => F.mobs.brain.nav.nearestFree(a, b, mob.radius + 0.02)).find(q => q && inside(q) && Math.hypot(q.x - player.pos.x, q.z - player.pos.z) > 0.8); if (s) { Object.assign(mob, s); mob.home = { ...s }; mob.yaw = Math.atan2(player.pos.x - s.x, player.pos.z - s.z); }
      if (n && p.level > 1 && n % 6 === 0) line('strong', (n / 6 - 1) % 3, 3.2);
    },
    dispose() { stop(); if (twin.hit !== hit) twin.hit = hit; },
  };
}

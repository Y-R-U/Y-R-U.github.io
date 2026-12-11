// ?shot=name: staged views for screenshots. setup() may place the player, run the sim forward and fix the camera.
const IDLE = { mx: 0, mz: 0, aimX: 0, aimZ: 0 };
const at = (x, z, yaw = 0, o = {}) => ({ sim, R }) => { sim.state.calm = true; const p = sim.state.player; p.x = p.px = x; p.z = p.pz = z; p.yaw = yaw; R.cam.x = x; R.cam.z = z - 0.9; sim.state.time = 40; if (o.fix) R.fix(o.fix); };
export const SHOTS = {
  anchor: { stage: 0, setup: at(1.8, 6.2, 0.4) },
  street: { stage: 3, setup: at(17, 7.4, 0.7) },
  super: { stage: 3, setup: at(-19, 12.6, 0.3) },
  flats: { stage: 5, setup: at(41, 7, 0) },
  lane: { stage: 5, setup: at(-10, -23, 0.5) },
  west: { stage: 5, setup: at(-47, 7, 0) },
  garden: { stage: 5, setup: at(1, 25, 0.3) },
  border: { stage: 2, setup: at(-14, 6, -1.2) },
  murk: { stage: 0, setup: at(-21.5, 12.8, -1.2) },
  murk2: { stage: 0, setup: at(22, 12.6, 1) },
  edge: { stage: 1, setup: at(54, 8, 1) },
  all: { stage: 6, setup: at(0, 8, 0, { fix: { x: 0, z: 2, zoom: 1.7 } }) },
  // Frozen part-way through the moment: ?shot=expand&at=1.4
  expand: { stage: 1, setup(c) { at(1.8, 6.2, 0.4)(c); const t = +(new URLSearchParams(location.search).get('at') || 1.5); c.sim.state.orb.full = true; c.sim.step({ ...IDLE, expand: true }); for (let i = 0; i < t * 60; i++) c.sim.step(IDLE); c.sim.drainEvents(); c.game.paused = true; } },
  // Fights: the sim runs for real (bot-driven, god mode), then freezes. ?at= seconds, ?n= crowd size, ?idle=1 no bot, ?live=1 keep running
  crowd: { stage: 4, setup(c) { arena(c, 2, 9); const k = ['anomaly', 'anomaly', 'swift', 'anomaly', 'swift', 'stoker', 'brute', 'lodger', 'floorplan'], n = +(q('n') || 44), P = c.sim.state.player; for (let i = 0; i < n; i++) { const a = i * 2.4, d = 3.4 + Math.sqrt(i) * 1.35; c.sim.W.spawnFoe(k[i % 9], P.x + Math.cos(a) * d, P.z + Math.sin(a) * d * 0.8, { elite: i === 6 ? 'burning' : i === 11 ? 'glitched' : i === 20 ? 'splitting' : null }); } play(c, +(q('at') || 1.6)); } },
  bestiary: { stage: 4, setup(c) { arena(c, 1, 4); ['anomaly', 'swift', 'brute', 'lodger', 'stoker', 'floorplan'].forEach((k, i) => { for (const [z, el] of [[7.5, null], [11, ['glitched', 'burning', 'splitting'][i % 3]]]) { const e = c.sim.W.spawnFoe(k, -7.5 + i * 3, z, { elite: el }); e.stun = 99; e.yaw = 0.3; } }); play(c, 0.6, null, true); c.R.fix({ x: 0, z: 9.5, zoom: 1 }); } },
  bailiff: { stage: 3, setup(c) { arena(c, 2, 8.5); c.sim.W.spawnBoss('bailiff', 7, 6); play(c, +(q('at') || 3.4)); } },
  boss: { stage: 6, setup(c) { arena(c, -3, 11); const b = c.sim.W.spawnBoss('landlord', +(q('bx') || 3), 5.5), ph = +(q('phase') || 0); play(c, +(q('at') || 5), () => { if (b.phase < ph && !c.sim.state.cine && !b.immune && b.hp > b.maxHp * 0.05) b.hp = Math.min(b.hp, b.maxHp * (b.def.phases[b.phase].at - 0.01)); }); } },
  ui: { stage: 3, setup(c) { arena(c, 4, 8); const s = c.sim.state; for (const [id, t] of [['rime', 2], ['cinder', 1], ['orbit', 2], ['keen', 0], ['quick', 3], ['vow', 1]]) c.sim.W.takeBoon(id, t); s.player.coins = 137; s.kills = 212; s.orb.v = s.orb.need * 0.62; s.player.dread = 40; const n = q('ui') || 'hud';
    if (n === 'boons') { s.picksDue = 1; play(c, 0.3, null, true); c.game.paused = false; return; } if (n === 'full') { s.orb.v = s.orb.need; s.orb.full = true; play(c, 0.2); return; } if (n === 'hud') { play(c, 0.8); return; }
    if (n === 'dead') { s.run.cause = 'brute'; s.run.kills = { anomaly: 90, swift: 30 }; } if (n === 'won') s.run.kills = { anomaly: 120 }; play(c, 0.4); c.game.mode = 'end'; if (n === 'won') c.screens.complete({ relic: 'spareKey', first: true }); else if (n === 'title') { c.hud.show(false); c.screens.title(); } else c.screens[n](() => {}); } },
};
function q(k) { return new URLSearchParams(location.search).get(k); }
function arena({ sim, R }, x, z) { const p = sim.state.player; sim.state.calm = true; p.x = p.px = x; p.z = p.pz = z; R.cam.x = x; R.cam.z = z - 0.9; sim.W.nav.flood(x, z); }
// Steps the sim and feeds renderer + HUD as it goes, so things are mid-motion in the picture.
function play(c, secs, each, idle) { const o = {}; c.sim.W.god = true; for (let i = 0; i < secs * 60; i++) { each?.(); c.sim.step(idle || q('idle') ? IDLE : c.sim.botInput(o)); for (const e of c.sim.drainEvents()) for (const f of c.listeners) f(e); if (i % 2 === 0) { const S = c.sim.state; c.R.view.update(1, 1 / 30, S.time); } } c.hud.update(6); if (!q('live')) c.game.paused = true; c.R.cam.x = c.sim.state.player.x; c.R.cam.z = c.sim.state.player.z - 0.9; }

// ?shot=name: staged views for screenshots. setup() may place the player, run the sim forward and fix the camera.
import { rng } from './sim/rng.js';
import { rollItem, rollDrop, slotOf } from './meta/items.js';
import * as M from './meta/meta.js';
import { SLOTS } from './data/items.js';
import { SETS } from './data/items_unique.js';
import { gallery } from './render/bestiary/gallery.js';
import { FOES } from './data/foes.js';
import { SURVIVORS } from './data/survivors.js';
import * as QM from './meta/quests.js';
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
  gallery: { stage: 6, setup: gallery },
  // Secrets (lane 9a). ?shot=secret&zone=N&id=d3cat[&reveal=1][&d=2.4]: stand beside one; reveal=1 touches it.
  secret: { stage: 6, setup(c) { const S = c.sim.state, id = q('id') || S.secrets[0].id, s = S.secrets.find((x) => x.id === id), d = +(q('d') || 2.2); at(s.x - d, s.z + 0.5, 1.57)(c); c.R.fix({ x: s.x - d * 0.4, z: s.z + 0.2, zoom: +(q('zoom') || 0.62) }); for (let i = 0; i < 20; i++) c.sim.step(IDLE); c.sim.drainEvents(); if (q('reveal')) setTimeout(() => c.sim.act({ t: 'secret', id }), +(q('rt') || 200)); } },
  // ?shot=codex[&tab=titles|pets][&n=20][&sanct=1]: a save with n secrets found, the Codex open
  codex: { stage: 6, setup(c) { const m = c.meta, n = +(q('n') || 19); m.relics.push('brokenRecord'); for (let d = 1; d <= 10; d++) m.cleared[d] = 600; m.final.cleared = true; const ids = ['d1sword', 'd1drawers', 'd1tapestry', 'd1demand', 'd2teacup', 'd2cage', 'd3coffin', 'd3cat', 'd3jukebox', 'd4jar', 'd4rose', 'd5case', 'd5watch', 'd6lamp', 'd6ingot', 'd7chair', 'd8bell', 'd9stamp', 'd10crown', 'sBrazier', 'mLogo', 'd8kennel', 'd2buoy', 'd9case', 'd10door'];
    for (const id of ids.slice(0, n)) M.claimSecret(m, id, rng(3)); M.checkTitles(m); if (q('sanct')) c.toSanctum(); c.game.openCodex(!!q('sanct'), () => {}, { tab: q('tab') || 'secrets', sel: q('sel') || '' }); } },
  // ?shot=pet&pet=wisp[&zone=N]: a companion in a real fight (bot, god mode), left running
  pet: { stage: 3, setup(c) { arena(c, 2, 9); c.game.go('play'); const W = c.sim.W, P = c.sim.state.player; W.god = true; c.sim.act({ t: 'pet', id: q('pet') || 'wisp' }); for (let i = 0; i < 8; i++) W.spawnFoe('anomaly', P.x + Math.cos(i) * 6, P.z + Math.sin(i) * 5, {}); } },
  // ?shot=solo&kind=buoy,eel&n=2[&x=&z=&zoom=] : a few of one anomaly against the bot, left running (frame sequences)
  solo: { stage: 4, setup(c) { arena(c, +(q('x') || 2), +(q('z') || 9)); const P = c.sim.state.player, k = (q('kind') || 'anomaly').split(','), n = +(q('n') || 2); for (let i = 0; i < n * k.length; i++) { const a = i * 2.2; c.sim.W.spawnFoe(k[i % k.length], P.x + Math.cos(a) * 6, P.z + Math.sin(a) * 4.5, { elite: q('elite') || null }); } play(c, +(q('at') || 0.5)); c.game.paused = false; if (q('zoom')) { const P = c.sim.state.player; c.R.fix({ x: P.x, z: P.z, zoom: +q('zoom') }); } } },
  // 120 mixed anomalies of Dimensions 2-10 (?n=, ?dims=2,5,9) fighting for real: the perf case. ?elite=1 adds elites.
  horde: { stage: 4, setup(c) { arena(c, 2, 9); const F = c.sim.W, dims = (q('dims') || '2,3,4,5,6,7,8,9,10').split(',').map(Number), k = Object.keys(FOES).filter((k) => dims.includes(FOES[k].zone) && !FOES[k].helper), n = +(q('n') || 120), P = c.sim.state.player, E = ['heavy', 'mirrored', 'haunted', 'shielded', 'vampiric', 'volatile', 'phasing', 'frenzied', 'commanding', 'echoing', 'rewinding'];
    for (let i = 0; i < n; i++) { const a = i * 2.4, d = 3.6 + Math.sqrt(i) * 1.25; F.spawnFoe(k[i % k.length], P.x + Math.cos(a) * d, P.z + Math.sin(a) * d * 0.8, { elite: q('elite') && i % 9 === 4 ? E[(i / 9 | 0) % E.length] : null }); } play(c, +(q('at') || 1.6)); } },
  bestiary: { stage: 4, setup(c) { arena(c, 1, 4); ['anomaly', 'swift', 'brute', 'lodger', 'stoker', 'floorplan'].forEach((k, i) => { for (const [z, el] of [[7.5, null], [11, ['glitched', 'burning', 'splitting'][i % 3]]]) { const e = c.sim.W.spawnFoe(k, -7.5 + i * 3, z, { elite: el }); e.stun = 99; e.yaw = 0.3; } }); play(c, 0.6, null, true); c.R.fix({ x: 0, z: 9.5, zoom: 1 }); } },
  bailiff: { stage: 3, setup(c) { arena(c, 2, 8.5); c.sim.W.spawnBoss('bailiff', 7, 6); play(c, +(q('at') || 3.4)); } },
  boss: { stage: 6, setup(c) { arena(c, -3, 11); const b = c.sim.W.spawnBoss(q('id') || 'landlord', +(q('bx') || 3), 5.5), ph = +(q('phase') || 0); play(c, +(q('at') || 5), () => { if (b.phase < ph && !c.sim.state.cine && (!b.immune || b.def.shell) && b.hp > b.maxHp * 0.05) b.hp = Math.min(b.hp, b.maxHp * (b.def.phases[b.phase].at - 0.01)); if (q('move') && b.phase >= ph && b.act === 'walk') b.force = q('move'); }); if (q('fixb')) c.R.fix({ x: b.x, z: b.z - +(q('fz') || 1.5), zoom: +(q('zoom') || 1.15) }); if (q('die')) { c.sim.W.killFoe(b); play(c, +q('die'), null, true); c.R.fix({ x: b.x, z: b.z - 1.5, zoom: +(q('zoom') || 1.15) }); } } },
  // Dimension 10 (add &zone=10&seed=4): ?shot=choroch&intro=4 | &phase=2&move=fold&at=3 | &rev=6 | &rev=25&mim=4 | &rev=25&mim=2&out=3
  choroch: { stage: 6, setup(c) {
    arena(c, 0, 6); const W = c.sim.W, S = c.sim.state, b = W.spawnBoss('lt10', 0, 0), fix = (x, z, zoom) => c.R.fix({ x, z, zoom: +(q('zoom') || zoom) });
    if (q('intro')) { play(c, +q('intro'), null, true); fix(0, -10, 1.15); return; }
    play(c, 8, null, true); const ph = +(q('phase') || 0);
    if (q('at')) play(c, +q('at'), () => { if (b.phase < ph && !S.cine && !b.immune && b.hp > b.maxHp * 0.05) b.hp = Math.min(b.hp, b.maxHp * (b.def.phases[b.phase].at - 0.01)); if (q('move') && b.phase >= ph && b.act === 'walk') b.force = q('move'); });
    if (q('fixb')) fix(b.x, b.z - 1, 1.3);
    if (!q('rev')) return;
    W.hurtFoe(b, b.hp * 4 + 1e5, { src: 'hit' }); play(c, +q('rev'), null, true); fix(b.x, b.z - 2.5, 0.95);
    if (!q('mim')) return; const m = S.boss; play(c, +q('mim')); if (!q('out')) { fix((m.x + S.player.x) / 2, (m.z + S.player.z) / 2, 1.1); return; }
    W.hurtFoe(m, m.hp * 4 + 1e5, { src: 'hit' }); play(c, +q('out'), null, true); fix(b.x, b.z - 2.5, +(q('zoom') || 1.1));
    if (q('card')) c.screens.outro({ final: { first: true, title: 'Mimic-Breaker', clears: 1 } }, () => {}, +q('card') - 1);
  } },
  // Breakage, staged with real input: ?shot=wreck&swing=2.4&after=0.3 (seconds of swinging at the shopfront, then idle).
  wreck: { stage: 3, setup(c) { const x = +(q('x') || 16.4), z = +(q('z') || 4.2); arena(c, x, z); drive(c, +(q('swing') ?? 2.4), { attack: true, aimX: +(q('ax') || 0), aimZ: -1 }); drive(c, +(q('after') ?? 0.3), {}); c.R.fix({ x, z: z - 3.2, zoom: +(q('zoom') || 1) }); if (!q('live')) c.game.paused = true; } },
  // A wooden building alight: ?shot=blaze&at=10
  blaze: { stage: 3, setup(c) { arena(c, -46, 6.5); const B = c.sim.zone.breakables, cafe = c.sim.zone.buildings.find((b) => b.name === 'Cafe Cinder'); c.sim.W.ignite(B[cafe.segs.find((id) => B[id].y === 0 && B[id].flammable)], 1); c.sim.W.ignite(B.find((b) => b.kind === 'table' && Math.abs(b.x + 45) < 0.5), 1); drive(c, +(q('at') || 10), {}); c.R.fix({ x: -46, z: 1, zoom: 1 }); if (!q('live')) c.game.paused = true; } },
  // Spilt fuel at the bus, out in the Murk: ?shot=boom&at=0.9
  boom: { get stage() { return +(q('st') || 0); }, setup(c) { arena(c, -21, 13.4); const f = c.sim.zone.breakables.find((b) => b.kind === 'fuel' && b.x > -20); for (let i = 0; i < 6; i++) c.sim.W.spawnFoe(i % 2 ? 'anomaly' : 'swift', -16 + (i % 3), 8 + (i >> 1) * 1.4, {}).stun = 99; c.sim.W.ignite(f, 1); drive(c, +(q('at') || 0.9), {}); c.R.fix({ x: -19, z: 7.6, zoom: 1 }); if (!q('live')) c.game.paused = true; } },
  // Everything at once for the budget: 120 anomalies, 60 fires, 600 debris. Use with &live=1.
  chaos: { stage: 5, setup(c) { arena(c, 2, 8); const W = c.sim.W, P = c.sim.state.player, k = ['anomaly', 'swift', 'anomaly', 'stoker', 'brute', 'lodger', 'floorplan']; for (let i = 0; i < 120; i++) { const a = i * 2.4, d = 4 + Math.sqrt(i) * 1.5; W.spawnFoe(k[i % 7], P.x + Math.cos(a) * d, P.z + Math.sin(a) * d * 0.8, {}); }
    const B = c.sim.zone.breakables.filter((b) => b.flammable && !b.gone).sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z)); for (const b of B) { if (c.sim.state.fires.length >= 60) break; W.ignite(b, 1); }
    for (let i = 0; i < 40; i++) c.R.debris.burst({ x: P.x + (i % 8 - 4) * 2.4, y: 1, z: P.z + ((i >> 3) - 2) * 2.2, hx: 0.6, hy: 1, hz: 0.3, pal: ['b0a6a8', '918894', '6a6270'], n: 15, power: 3, up: 3, keep: true });
    c.sim.W.god = true; c.game.mode = 'play'; c.sim.state.calm = !q('fight'); } },
  ui: { stage: 3, setup(c) { arena(c, 4, 8); const s = c.sim.state; for (const [id, t] of [['rime', 2], ['cinder', 1], ['orbit', 2], ['keen', 0], ['quick', 3], ['vow', 1]]) c.sim.W.takeBoon(id, t); s.player.coins = 137; s.kills = 212; s.orb.v = s.orb.need * 0.62; s.player.dread = 40; const n = q('ui') || 'hud';
    if (n === 'boons') { s.picksDue = 1; play(c, 0.3, null, true); c.game.paused = false; return; } if (n === 'full') { s.orb.v = s.orb.need; s.orb.full = true; play(c, 0.2); return; } if (n === 'hud') { play(c, 0.8); return; }
    if (n === 'dead') { s.run.cause = 'brute'; s.run.kills = { anomaly: 90, swift: 30 }; } if (n === 'won') s.run.kills = { anomaly: 120 }; play(c, 0.4); c.game.mode = 'end'; if (n === 'won') { c.meta.cleared = { 1: 340 }; c.meta.pendingRelic = ['spareKey', 'crucible', 'ticket']; c.screens.complete({ zone: 1, name: 'Ashfall Row', relics: c.meta.pendingRelic, loot: [] }); } else if (n === 'rewards') c.screens.rewards({ zone: 1, name: 'Ashfall Row', relics: [], loot: c.sim.state.run.loot }); else if (n === 'title') { c.hud.show(false); c.screens.title(); } else c.screens[n](() => {}); } },
  // RPG screens. A geared-up career is made up first (?rich=0 for a fresh one).
  gear: { stage: 6, setup(c) { career(c); c.game.mode = 'play'; c.openGear(); } },
  sanctum: { stage: 6, setup(c) { career(c); c.toSanctum(); } },
  // lane 9b: story, survivors, quests, endless
  opening: { stage: 0, setup(c) { c.game.playOpening(); } },
  arrive: { stage: 0, setup(c) { career(c); c.meta.zone = c.sim.zone.id; c.game.run(); } },
  rescue: { get stage() { return +(q('st') || 1); }, setup(c) { career(c); c.meta.survivors = []; c.meta.zone = c.sim.zone.id; c.game.run(); const W = c.sim.W, S = c.sim.state; S.calm = false; W.god = true;
    c.sim.state.domain.setStage(+(q('st') || 1)); S.stage = +(q('st') || 1); const sv = S.survivors.find((x) => !q('id') || x.id === q('id')); if (!sv) return; const P = S.player; P.x = P.px = sv.x + 3.2; P.z = P.pz = sv.z + 1.2; c.R.cam.x = P.x; c.R.cam.z = P.z - 0.9;
    let n = 0; const o = {}; for (let i = 0; i < 60 * 12 && n < +(q('steps') || 99); i++) { if (i === 30) { P.x = P.px = sv.x + 1.4; P.z = P.pz = sv.z + 0.6; } if (q('kill') && i > 40) for (const e of S.foes) if (e.guard) W.killFoe(e, {}); c.sim.step({ mx: 0, mz: 0, aimX: 0, aimZ: 0 }); for (const e of c.sim.drainEvents()) { if (e.t === 'rescue') n = 1; for (const f of c.listeners) f(e); } if (i % 2 === 0) c.R.advance(1 / 30); if (n && ++n > +(q('after') || 30)) break; }
    c.R.fix({ x: sv.x + 0.8, z: sv.z - 0.4, zoom: +(q('zoom') || 0.75) }); } },
  quests: { stage: 6, setup(c) { career(c); c.meta.zone = 2; c.meta.best = 2; const m = c.meta; m.quests.prog = { q2a: 12, q2b: 2 }; m.secrets.push('d1sword'); QM.questCheck(m, 1); m.quests.done.push('q1a'); c.toSanctum(); c.game.openQuests(() => c.toSanctum()); if (q('tab') === 'people') document.querySelector('[data-k=people]')?.click(); } },
  endless: { stage: 0, setup(c) { career(c); c.meta.endless = true; c.meta.final.cleared = true; c.game.runEndless(false, +(q('depth') || 1)); if (q('at')) play(c, +q('at')); } },
  shop: { stage: 6, setup(c) { career(c); c.toSanctum(); document.querySelector('.pin-shop')?.click(); if (q('tab')) document.querySelector(`[data-k=${q('tab')}]`)?.click(); } },
  smith: { stage: 6, setup(c) { career(c); c.toSanctum(); document.querySelector('.pin-smith')?.click(); } },
  seer: { stage: 6, setup(c) { career(c); c.meta.asc.cycleBest = 3; c.meta.asc.echoes = 14; Object.assign(c.meta.asc.nodes, { b1: 3, b2: 1, w1: 2, r1: 1 }); c.toSanctum(); document.querySelector('.pin-seer')?.click(); } },
  // A lieutenant's drop on the street: ?shot=drop&at=1.2
  drop: { stage: 6, setup(c) { career(c); arena(c, 2, 8); const R = rng(+(q('seed') || 7)), W = c.sim.W; c.sim.loadout = null; const L = rollDrop(R, { kind: 'boss', zone: 1, stage: 6, boss: 'landlord', first: true }); for (const [i, it] of L.entries()) W.dropItem(it, 3.2 + i * 1.6, 6.4 + i * 0.4, true); if (q('card')) c.hud.loot(L[0], true, false); W.dropItem(rollItem(R, { ilvl: 6, r: 2 }), 0.6, 6.8, false); play(c, +(q('at') || 1.2), null, true); c.sim.state.player.x = c.sim.state.player.px = 1.2; c.sim.state.player.z = c.sim.state.player.pz = 9.6; c.hud.update(0.016); } },
  hero: { stage: 2, setup(c) { career(c); at(1.8, 6.2, 0, { fix: { x: 1.8, z: 6.1, zoom: 0.4 } })(c); } },
};
// A plausible mid-game career: level 22, a worn set of rolled gear, a bag of loot, some coins and mats.
function career(c) {
  if (q('rich') === '0') return; const m = c.meta, R = rng(+(q('seed') || 3));
  m.level = 22; m.coins = 1840; m.mats = { ash: 64, ember: 21, glass: 3 }; m.runs = 9; m.cleared = { 1: 340 }; m.relics = ['spareKey']; m.anchors = 2; m.potions = 2; m.chalk = 1; m.attrs = { might: 20, vigor: 12, spirit: 6, swift: 10 };
  const wear = (it, plus = 0) => { it.plus = plus; M.give(m, it, !m.eq[slotOf(it)] || M.byUid(m, m.eq[slotOf(it)])?.base === 'wornSword'); };
  for (const u of (q('uniq') || 'masterKey,crownOfAsh').split(',').filter(Boolean)) wear(rollItem(R, { ilvl: 14, u }), 4);
  const set = q('set') ?? 'tenant'; if (set) for (const base of Object.keys(SETS[set].pieces)) wear(rollItem(R, { ilvl: 14, set, base }), 2);
  SLOTS.forEach((slot, i) => { if (!m.eq[slot]) wear(rollItem(R, { ilvl: 12, slot, r: 1 + (i % 3) }), i % 3 ? 0 : 3); });
  for (let i = 0; i < 17; i++) M.give(m, rollItem(R, { ilvl: 4 + i, r: [0, 1, 1, 2, 2, 3, 0, 1, 4][i % 9] }));
  m.inv[5].lock = true; m.survivors = q('people') === null ? SURVIVORS.map((x) => x.id) : q('people').split(',').filter(Boolean);
  if (q('endless')) { m.endless = true; m.final.cleared = true; m.endlessBest = +q('endless'); }
  c.dress();
}
function q(k) { return new URLSearchParams(location.search).get(k); }
function arena({ sim, R }, x, z) { const p = sim.state.player; sim.state.calm = true; p.x = p.px = x; p.z = p.pz = z; R.cam.x = x; R.cam.z = z - 0.9; sim.W.nav.flood(x, z); }
// Steps the sim and feeds renderer + HUD as it goes, so things are mid-motion in the picture.
function play(c, secs, each, idle) { const o = {}; c.sim.W.god = true; for (let i = 0; i < secs * 60; i++) { each?.(); c.sim.step(idle || q('idle') ? IDLE : c.sim.botInput(o)); for (const e of c.sim.drainEvents()) for (const f of c.listeners) f(e); if (i % 2 === 0) c.R.advance(1 / 30); } c.hud.update(6); if (!q('live')) c.game.paused = true; c.R.cam.x = c.sim.state.player.x; c.R.cam.z = c.sim.state.player.z - 0.9; }
function drive(c, secs, inp) { const o = { mx: 0, mz: 0, aimX: 0, aimZ: 0, ...inp }; c.sim.W.god = true; for (let i = 0; i < secs * 60; i++) { c.sim.step(o); for (const e of c.sim.drainEvents()) for (const f of c.listeners) f(e); if (i % 2 === 0) c.R.advance(1 / 30); } c.R.cam.x = c.sim.state.player.x; c.R.cam.z = c.sim.state.player.z - 0.9; }

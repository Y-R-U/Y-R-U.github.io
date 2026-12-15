import { LT_LOOT } from './lieutenants.js';
import { LT_LOOT_B } from './lieutenantsB.js';
import { LT_LOOT_C } from './lieutenantsC.js';
import { FINAL_LOOT } from './choroch.js';
// Uniques and sets. An effect is a source def (docs/HOOKS.md): on:{hit kill swing dash dashEnd hurt skill mote wave tick},
// mul(W, ctx, v, m), flags. v = the item's strength (rarity and +N upgrades); m = that item's own memory.
// pal = [main, shade, glow] recolours the base's model so a unique looks like itself.
const every = (W, m, t) => { m.t = (m.t ?? t * 0.5) + W.dt; if (m.t < t) return false; m.t -= t; return true; };
const pc = (v) => Math.round(v * 100) + '%';
const U = {}, uq = (id, base, name, pal, text, eff, o = {}) => { U[id] = { id, base, name, pal, text, eff, ...o }; };
const near = (W, r) => W.foesIn(W.P.x, W.P.z, r);

// ---- weapons ----
uq('masterKey', 'armingSword', 'The Landlord’s Master Key', ['ffd860', 'a8743c', 'fff0a0'], 'Every third finisher slams a door of light down the line in front of you.', {
  on: { swing(W, c, v, m) { if (!c.heavy) return; m.n = (m.n || 0) + 1; if (m.n < 3) return; m.n = 0; for (let i = 1; i <= 3; i++) W.hazard({ team: 'player', shape: 'circle', x: W.P.x + Math.sin(c.yaw) * i * 2, z: W.P.z + Math.cos(c.yaw) * i * 2, r: 1.4, wind: 0.08 + i * 0.06, dmg: W.st.power * 2.4 * v, knock: 10, el: 'light' }); } } }, { boss: 'landlord' });
uq('eviction', 'zweihander', 'The Eviction Notice', ['f0e8d0', '8c3c40', 'ff9c7c'], 'Finishers stun what they hit and throw it twice as far.', {
  on: { hit(W, c, v) { if (c.src === 'hit' && c.heavy && !c.e.boss) { c.e.stun = Math.max(c.e.stun || 0, 0.7); const dx = c.e.x - W.P.x, dz = c.e.z - W.P.z, l = Math.hypot(dx, dz) || 1; c.e.kx += dx / l * 9 * v; c.e.kz += dz / l * 9 * v; } } } }, { boss: 'landlord' });
uq('cinderwake', 'sabre', 'Cinderwake', ['ff9c4c', '8c3420', 'ffd890'], 'Every hit burns. Burning things that die burst into flame.', {
  applies: 'burn', on: { hit(W, c, v) { if (c.src === 'hit') W.afflict(c.e, 'burn', W.st.dmg * 0.25 * v); }, kill(W, c, v) { if (c.e.st.burn.t > 0) W.blast({ x: c.e.x, z: c.e.z, r: 2.6, dmg: W.st.power * 0.6 * v, el: 'burn', afflict: ['burn', W.st.dmg * 0.2] }); } } });
uq('rimefang', 'kris', 'Rimefang', ['bcecff', '3c78b0', 'e8fcff'], 'Hits chill. Anything that dies chilled shatters and chills its neighbours.', {
  applies: 'chill', on: { hit(W, c) { if (c.src === 'hit') W.afflict(c.e, 'chill', 1); }, kill(W, c, v) { if (c.e.st.chill.t > 0) W.blast({ x: c.e.x, z: c.e.z, r: 2.8, dmg: W.st.power * 0.5 * v, el: 'chill', afflict: ['chill', 2] }); } } });
uq('stormspire', 'pike', 'Stormspire', ['d8b0ff', '5c34a0', 'f0e0ff'], 'Every fifth hit calls lightning down, and it jumps twice.', {
  on: { hit(W, c, v, m) { if (c.src !== 'hit') return; m.n = (m.n || 0) + 1; if (m.n < 5) return; m.n = 0; W.strike(c.e, W.st.power * 1.2 * v); W.chainFrom(c.e, 2, W.st.power * 0.6 * v); } } });
uq('gravebell', 'maul', 'Gravebell', ['8c90a8', '3c3c58', 'c8d0ff'], 'Every slam rings again a moment later, wider.', {
  on: { swing(W, c, v) { const x = W.P.x + Math.sin(c.yaw) * 1.8, z = W.P.z + Math.cos(c.yaw) * 1.8; W.hazard({ team: 'player', shape: 'circle', x, z, r: 3.6, wind: 0.45, dmg: W.st.power * 0.9 * v, knock: 8, el: 'light' }); } } });
uq('harvestMoon', 'reaper', 'Harvest Moon', ['e8d8a0', '6c5030', 'fff4c0'], 'Kills give spirit and a sliver of life. Twice as much out in the Murk.', {
  on: { kill(W, c, v) { const k = W.P.inside ? 1 : 2; W.gainSpirit(0.6 * k * v); W.heal(W.st.maxHp * 0.01 * k, true); } } });
uq('wardCrook', 'lanternStaff', 'The Wardlight Crook', ['ffe9a0', '8c6420', 'fffbe0'], 'Every swing also lets go two little lights that hunt.', {
  on: { swing(W, c, v) { for (const s of [-1, 1]) W.shoot({ kind: 'blade', yaw: c.yaw + s * 0.6, speed: 11, life: 1.5, r: 0.4, dmg: W.st.power * 0.45 * v, homing: 8, el: 'light', knock: 2 }); } } });
uq('rentCollector', 'boneSword', 'The Rent Collector', ['f4ecd8', '8c7c60', 'ffd860'], 'Everything you kill pays a coin. Elites pay ten.', {
  on: { kill(W, c) { W.put('coin', c.e.x, c.e.z, c.e.elite ? 10 : 1); } } });
uq('twinfang', 'dirks', 'Twinfang', ['c8ff9a', '4c8c3c', 'f0ffd8'], 'Dashing fans six knives out behind you.', {
  on: { dash(W, c, v) { for (let i = 0; i < 6; i++) W.shoot({ kind: 'blade', yaw: c.yaw + Math.PI + (i - 2.5) * 0.35, speed: 14, life: 0.7, r: 0.4, dmg: W.st.power * 0.7 * v, pierce: 1, knock: 2 }); } } });
uq('mimicTooth', 'cleaver', 'Tooth and Nail', ['d86c8c', '6c2440', 'ffb0c8'], 'One hit in eight bites again for double and heals you.', {
  on: { hit(W, c, v) { if (c.src === 'hit' && W.R.chance(0.125)) { W.hurtFoe(c.e, c.dmg * 2 * v, { src: 'boon', el: 'bleed' }); W.heal(3 * v, true); } } } });
uq('noonPike', 'halberd', 'High Noon', ['fff0a0', 'c88c3c', 'ffffff'], 'Critical hits flash, blinding and burning everything close by.', {
  on: { hit(W, c, v, m) { if (c.crit && c.src === 'hit' && (m.at || 0) < W.S.time) { m.at = W.S.time + 0.4; W.blast({ x: c.e.x, z: c.e.z, r: 2.4, dmg: W.st.power * 0.8 * v, el: 'light', stun: 0.4 }); } } } });
uq('shepherd', 'crook', 'The Good Shepherd', ['c8e8a0', '5c7c3c', 'f0ffd0'], 'Your bolts drag anomalies towards where they land.', {
  on: { hit(W, c) { if (c.src === 'hit' && !c.e.boss) { const dx = W.P.x - c.e.x, dz = W.P.z - c.e.z, l = Math.hypot(dx, dz) || 1; c.e.kx += dx / l * 5; c.e.kz += dz / l * 5; } } } });
uq('tidebreaker', 'trident', 'Tidebreaker', ['7ce0d0', '2c6c70', 'c8fff4'], 'Hits soak anomalies; soaked ones take a third more from lightning and frost.', {
  applies: 'chill', on: { hit(W, c) { if (c.src === 'hit') { c.e.soak = W.S.time + 3; W.afflict(c.e, 'chill', 0.5); } } }, mul: (W, c) => ((c.el === 'shock' || c.el === 'chill') && (c.e.soak || 0) > W.S.time ? 1.33 : 1) });
// ---- helms ----
uq('crownOfAsh', 'circlet', 'Crown of Ash', ['ff8c4c', '6c2c28', 'ffd0a0'], 'Anything that stands close to you starts to burn.', {
  applies: 'burn', on: { tick(W, c, v, m) { if (!every(W, m, 1)) return; for (const e of near(W, 3.2)) W.afflict(e, 'burn', W.st.dmg * 0.22 * v); } } });
uq('listeningMask', 'mask', 'The Listening Mask', ['f4f0e8', '9c90a8', 'ffffff'], 'When something hurts you, a ring of light answers and stuns it.', {
  on: { hurt(W, c, v, m) { if ((m.at || 0) > W.S.time) return; m.at = W.S.time + 2.5; W.blast({ r: 4, dmg: W.st.dmg * 1.4 * v, knock: 12, el: 'light', stun: 0.9 }); } } });
uq('antlerCrown', 'antlers', 'The Gardener’s Crown', ['a8d878', '4c6c30', 'e8ffb0'], 'Every expansion heals you fully and grows a shield.', {
  on: { wave(W, c, v) { W.heal(W.st.maxHp); W.P.shield = Math.max(W.P.shield, 30 * v); W.emit({ t: 'shield', on: true }); } } });
uq('helmOfHours', 'greatHelm', 'Helm of Hours', ['c8b080', '5c4c38', 'fff0c0'], 'Once a minute, a blow that would kill you stops the clock instead.', {
  on: { hurt(W, c, v, m) { if (W.P.hp <= 0 && (m.at || 0) < W.S.time) { m.at = W.S.time + 60; W.P.hp = W.st.maxHp * 0.4; W.P.inv = 2; W.emit({ t: 'stand', x: W.P.x, z: W.P.z }); W.blast({ r: 5, dmg: 1, knock: 14, stun: 1.5 }); } } } });
// ---- chest ----
uq('bailiffCoat', 'brigandine', 'The Bailiff’s Coat', ['5c6c8c', '28304c', 'a8c0ff'], 'Getting hit throws a shockwave of the same weight back.', {
  on: { hurt(W, c, v, m) { if ((m.at || 0) > W.S.time) return; m.at = W.S.time + 0.8; W.blast({ r: 2.8, dmg: W.st.dmg * 1.6 * v + c.dmg * 2, knock: 10, el: 'light' }); } } }, { boss: 'bailiff' });
uq('glassHeart', 'plate', 'Glassheart', ['c8f0ff', '6c98c8', 'ffffff'], 'At full life every hit is a critical. You take a quarter more damage.', {
  mods: () => [{ s: 'taken', more: 1.25 }], mul: (W, c) => (c.src === 'hit' && W.P.hp >= W.st.maxHp - 0.5 && !c.crit ? W.st.critMul : 1) });
uq('hearthplate', 'apron', 'Hearthplate', ['ffb070', '8c4c2c', 'ffe0a0'], 'Three seconds in your light without being hit grows a 25 point shield, every eight seconds.', {
  on: { tick(W, c, v, m) { if (W.P.inside && W.S.time - W.P.hurtAt > 3 && W.P.shield <= 0 && (m.at || 0) < W.S.time) { m.at = W.S.time + 8; W.P.shield = 25 * v; W.emit({ t: 'shield', on: true }); } } } });
uq('lampRobe', 'robe', 'Robe of the Lamplighter', ['ffe9a0', '8c6430', 'fffbe0'], 'Your skills leave a pool of light that burns anomalies standing in it.', {
  on: { skill(W, c, v) { W.hazard({ team: 'player', shape: 'circle', x: W.P.x, z: W.P.z, r: 3, live: 4, dps: W.st.dmg * 1.5 * v, el: 'light' }); } } });
uq('bassDrop', 'maul', 'The Bass Drop', ['ff4fd8', '3c1050', 'a8f8ff'], 'Every sixth swing drops the bass: a shockwave that throws everything back.', {
  on: { swing(W, c, v, m) { m.n = (m.n || 0) + 1; if (m.n < 6) return; m.n = 0; W.blast({ r: 5.5, dmg: W.st.power * 1.6 * v, knock: 16, el: 'shock', afflict: ['shock', 1] }); } } });
uq('pruningShears', 'dirks', 'The Pruning Shears', ['a8d878', '4c3c28', 'e8ffb0'], 'Anything under half its life takes 35% more from you.', {
  mul: (W, c, v) => (c.e && c.e.hp < c.e.maxHp * 0.5 ? 1 + 0.35 * v : 1) });
// ---- gloves ----
uq('drownedHands', 'gauntlets', 'The Drowned Hands', ['5c9c90', '1c3c40', 'c8fff4'], 'Where a dash ends, two drowned hands keep hold of the ground, chilling what wades in.', {
  applies: 'chill', on: { dashEnd(W, c, v) { W.hazard({ team: 'player', shape: 'circle', x: c.x, z: c.z, r: 2.4, live: 3, dps: W.st.dmg * 0.9 * v, el: 'chill' }); for (const e of W.foesIn(c.x, c.z, 2.4)) W.afflict(e, 'chill', 2); } } });
uq('emberGrip', 'ovenGloves', 'Ember Grip', ['ff7c3c', '8c2c20', 'ffd090'], 'Every fifth swing lobs an ember that bursts and burns.', {
  applies: 'burn', on: { swing(W, c, v, m) { m.n = (m.n || 0) + 1; if (m.n < 5) return; m.n = 0; const e = W.nearFoe(W.P.x, W.P.z, 9); const x = e ? e.x : W.P.x + Math.sin(c.yaw) * 4, z = e ? e.z : W.P.z + Math.cos(c.yaw) * 4; W.hazard({ team: 'player', shape: 'circle', x, z, r: 2.2, wind: 0.5, dmg: W.st.power * 1.4 * v, el: 'burn', status: ['burn', W.st.dmg * 0.3], lob: 'ember', from: { x: W.P.x, z: W.P.z } }); } } });
uq('thiefHands', 'silkGloves', 'Light Fingers', ['d0c8f0', '5c4c88', 'fff0ff'], 'Kills sometimes drop a heart. Elites always do.', {
  on: { kill(W, c) { if (c.e.elite || W.R.chance(0.06)) W.put('heart', c.e.x, c.e.z, 10); } } });
uq('stormKnuckles', 'gauntlets', 'Storm Knuckles', ['d8a0ff', '4c2c88', 'ffffff'], 'Critical hits arc to three more anomalies.', {
  on: { hit(W, c, v) { if (c.crit && c.src === 'hit') W.chainFrom(c.e, 3, W.st.power * 0.5 * v); } } });
// ---- boots ----
uq('sevenLeague', 'runners', 'Seven-League Boots', ['5c4c8c', '28204c', 'c8b0ff'], 'Dashes recover a third faster and leave a trail of fire.', {
  applies: 'burn', mods: () => [{ s: 'dashCd', more: 0.67 }], on: { dashEnd(W, c, v) { for (let i = 0; i < 3; i++) { const k = (i + 0.5) / 3; W.hazard({ team: 'player', shape: 'circle', x: c.x0 + (c.x - c.x0) * k, z: c.z0 + (c.z - c.z0) * k, r: 1.2, live: 2.5, dps: W.st.dmg * 0.9 * v, el: 'burn', fx: 'fire' }); } } } });
uq('frostWalkers', 'greaves', 'Frostwalkers', ['bce8ff', '3c6ca8', 'f0fcff'], 'Dashing through anomalies freezes them solid.', {
  applies: 'chill', on: { dashEnd(W, c) { const dx = c.x - c.x0, dz = c.z - c.z0, L = Math.hypot(dx, dz) || 1; for (const e of W.foesIn((c.x + c.x0) / 2, (c.z + c.z0) / 2, L / 2 + 1.5)) { W.afflict(e, 'chill', 3); if (!e.boss) e.frozen = Math.max(e.frozen || 0, 1.2); } } } });
uq('quickstep', 'shoes', 'Quickstep', ['f0d090', '8c6c3c', 'fff4c8'], 'The first hit after a dash deals double.', {
  on: { dash(W, c, v, m) { m.ready = true; } }, mul(W, c, v, m) { if (m.ready && c.src === 'hit') { m.ready = false; return 2; } return 1; } });
// ---- cloaks ----
uq('nightveil', 'tattered', 'Nightveil', ['202028', '3c3c50', '8c8cc0'], 'Out in the Murk you hit a quarter harder and Dread builds slower.', {
  mods: () => [{ s: 'dreadIn', more: 0.6 }], mul: (W) => (W.P.inside ? 1 : 1.25) });
uq('starcloak', 'starCloak', 'The Night Sky', ['181840', '3048a0', 'e0e8ff'], 'Every few seconds a star falls from your cloak onto the nearest anomaly.', {
  on: { tick(W, c, v, m) { if (!every(W, m, 2.2)) return; const e = W.nearFoe(W.P.x, W.P.z, 9); if (e) W.strike(e, W.st.dmg * 1.6 * v); } } });
uq('mothwing', 'feather', 'Mothwing', ['c8b890', '6c5c40', 'fff0c0'], 'Dashing shakes loose five moths that seek out the nearest things.', {
  on: { dash(W, c, v) { for (let i = 0; i < 5; i++) W.shoot({ kind: 'blade', yaw: c.yaw + i * 1.26, speed: 8, life: 2, r: 0.4, dmg: W.st.power * 0.4 * v, homing: 10, knock: 1 }); } } });
// ---- rings ----
uq('smallMoons', 'moonstone', 'Ring of Small Moons', ['e0ecff', '7088c0', 'ffffff'], 'Two small moons circle you and hurt what they touch.', {
  on: { tick(W, c, v, m) { if (!every(W, m, 0.15)) return; for (let i = 0; i < 2; i++) { const a = W.S.time * 2.2 + i * Math.PI, x = W.P.x + Math.cos(a) * 2.2, z = W.P.z + Math.sin(a) * 2.2; for (const e of W.foesIn(x, z, 0.6)) W.hurtFoe(e, W.st.dmg * 0.35 * v, { src: 'boon', el: 'light', knock: 2, kx: e.x - W.P.x, kz: e.z - W.P.z }); } } } });
uq('borrowedTime', 'jetRing', 'Borrowed Time', ['585478', '201c34', 'c8a0ff'], 'Every expansion finishes all your skill cooldowns.', {
  on: { wave(W) { for (const s of W.P.skills) s.left = 0; } } });
uq('leechRing', 'signet', 'The Tithe Ring', ['c83c4c', '5c1824', 'ff9ca8'], 'Your hits heal you for two percent of what they deal.', {
  on: { hit(W, c) { if (c.src === 'hit') W.heal(c.dmg * 0.02, true); } } });
uq('cinderCount', 'brassRing', 'The Cinder Count', ['ffa040', '8c4020', 'ffe0a0'], 'Burning anomalies take a third more from you. Hits sometimes burn.', {
  applies: 'burn', on: { hit(W, c) { if (c.src === 'hit' && W.R.chance(0.15)) W.afflict(c.e, 'burn', W.st.dmg * 0.25); } }, mul: (W, c) => (c.e.st.burn.t > 0 ? 1.33 : 1) });
// ---- amulets ----
uq('spiritLocket', 'locket', 'The Spirit Locket', ['9ce8ff', '3c74a8', 'e8fcff'], 'Spirit you pick up counts for a third more.', {
  on: { mote(W, c, v) { W.gainSpirit(c.v * 0.33 * v); } } });
uq('lastLight', 'candle', 'Last Light', ['ffe9a0', 'a8743c', 'ffffff'], 'Once a run, the first death leaves you standing at a third of your life.', { lastStand: () => 0.33 });
uq('echoStone', 'ward', 'The Echo Stone', ['c8c0ff', '5c4ca8', 'f0ecff'], 'A quarter of your skills cast themselves a second time.', {
  on: { skill(W, c, v, m) { if (m.busy || !W.R.chance(0.25)) return; m.busy = true; const k = W.P.skills.find((s) => s.id === c.id); if (k) W.recast?.(c.id); m.busy = false; } } });
uq('wardheart', 'tooth', 'Wardheart', ['ffd890', '8c5c2c', 'fff4d0'], 'Every expansion blasts outwards from you, hard.', {
  on: { wave(W, c, v) { W.blast({ r: 9, dmg: W.st.dmg * 5 * v, knock: 18, el: 'light', stun: 1.2 }); } } });
uq('ledger', 'keyChain', 'The Auditor’s Ledger', ['f4f0e0', '6c6c80', 'ffe060'], 'Coins found are doubled. You take a tenth more damage.', { mods: () => [{ s: 'coin', more: 2 }, { s: 'taken', more: 1.1 }] });
// ---- lieutenants of Dimensions 5-7 ----
uq('lastTrain', 'greaves', 'The Last Train', ['c8e8ff', '3c5c8c', 'fff4c0'], 'Every dash lays a rail; a ghost train runs down it a moment later, hitting and chilling all on it.', {
  applies: 'chill', on: { dashEnd(W, c, v) { const dx = c.x - c.x0, dz = c.z - c.z0, l = Math.hypot(dx, dz); if (l < 1) return; W.hazard({ team: 'player', shape: 'line', x: c.x0 - dx / l, z: c.z0 - dz / l, yaw: Math.atan2(dx, dz), len: l + 2, w: 1.8, wind: 0.35, dmg: W.st.power * 2.2 * v, knock: 9, el: 'chill', status: ['chill', 2] }); } } }, { boss: 'lt5' });
uq('foremansLadle', 'maul', 'The Foreman’s Ladle', ['ff8c3c', '5c3c34', 'ffd890'], 'Finishers pour a line of molten slag that burns anything standing in it for 4 s.', {
  applies: 'burn', on: { swing(W, c, v) { if (!c.heavy) return; W.hazard({ team: 'player', shape: 'line', x: W.P.x, z: W.P.z, yaw: c.yaw, len: 6, w: 1.8, live: 4, dps: W.st.dmg * 1.6 * v, el: 'burn', fx: 'slag' }); } } }, { boss: 'lt6' });
uq('sutureThread', 'signet', 'Sister Suture’s Thimble', ['f0e0d0', '8c3c48', 'ffb0c0'], 'Every third hit on an anomaly stitches it in place for a second and mends you 2.', {
  on: { hit(W, c, v, m) { if (c.src !== 'hit') return; c.e.sewn = (c.e.sewn || 0) + 1; if (c.e.sewn % 3) return; if (!c.e.boss) c.e.stun = Math.max(c.e.stun || 0, 1); W.heal(2 * v, true); } } }, { boss: 'lt7' });
// ---- lieutenants of Dimensions 8-9 ----
uq('ringmastersCane', 'crook', 'The Ringmaster’s Cane', ['d83040', 'f0d070', '1c1018'], 'Every fifth hit, your shadow steps out behind the anomaly and lands the same hit again.', {
  on: { hit(W, c, v, m) { if (c.src !== 'hit' || c.e.hp <= 0) return; m.n = (m.n || 0) + 1; if (m.n < 5) return; m.n = 0; W.emit({ t: 'decoy', x: c.e.x * 2 - W.P.x, z: c.e.z * 2 - W.P.z, life: 0.35 }); W.hurtFoe(c.e, c.dmg * 0.9 * v, { src: 'boon', el: 'light' }); } } }, { boss: 'lt8' });
uq('redInk', 'silverRing', 'Red Ink', ['e8ecf8', 'c82c3c', 'ff8c8c'], 'Anomalies you hit go into the red: each hit marks them for +3% from you, up to +24%.', {
  mul(W, c, v) { if (c.src !== 'hit') return 1; const k = 1 + Math.min(8, c.e.ink || 0) * 0.03 * v; c.e.ink = (c.e.ink || 0) + 1; return k; } }, { boss: 'lt9' });
// ---- Cho'roch and the Mimic (Dimension 10) ----
uq('foldedSceptre', 'halberd', 'The Folded Sceptre', ['f0d070', '141014', 'fff4c0'], 'Every fourth swing folds the ground ahead: a ring closes on whatever is in front of you.', {
  on: { swing(W, c, v, m) { m.n = (m.n || 0) + 1; if (m.n < 4) return; m.n = 0; const x = W.P.x + Math.sin(c.yaw) * 4, z = W.P.z + Math.cos(c.yaw) * 4; W.hazard({ team: 'player', shape: 'circle', x, z, r: 3.2, wind: 0.3, dmg: W.st.power * 2.6 * v, knock: -12, el: 'light' }); } } }, { boss: 'lt10' });
uq('emptyCrown', 'hornHelm', 'The Empty Crown', ['f0d070', '241c24', 'ff4030'], 'Bosses and elites take +25%, everything else +6%. A crown with nobody under it still gives orders.', { mul: (W, c) => (c.e.boss || c.e.elite ? 1.25 : 1.06) }, { boss: 'lt10' });
uq('mimicsGrin', 'tooth', 'The Mimic’s Grin', ['f4ecd8', '3c3444', 'c8a8ff'], 'Your dash leaves a copy of you behind that swings once with your weapon.', {
  on: { dashEnd(W, c, v) { W.hazard({ team: 'player', shape: 'circle', x: c.x0, z: c.z0, r: 3, wind: 0.25, dmg: W.st.power * 2 * v, knock: 8, el: 'light' }); W.emit({ t: 'decoy', x: c.x0, z: c.z0, life: 0.4 }); } } }, { boss: 'mimic10' });
uq('secondSkin', 'blackCloak', 'Second Skin', ['18141c', '060406', 'c8a8ff'], 'The first hit each 6 s is copied back at what threw it, for twice the damage.', {
  on: { hurt(W, c, v, m) { if ((m.at || 0) > W.S.time || !c.by || c.by.hp <= 0) return; m.at = W.S.time + 6; W.hurtFoe(c.by, Math.max(W.st.power * 3, c.dmg * 2) * v, { src: 'boon', el: 'light' }); } } }, { boss: 'mimic10' });
// ---- found only through secrets (js/data/secrets.js); never rolled ----
const sq = (id, base, name, pal, text, eff) => uq(id, base, name, pal, text, eff, { secret: true });
sq('ceremonialBlade', 'armingSword', 'The Ceremonial Blade', ['f4f0e8', 'b89040', 'fff8d0'], 'The first swing after a dash is always a critical hit, and lands half again as hard.', {
  on: { dash(W, c, v, m) { m.ready = true; } }, mul(W, c, v, m) { if (!m.ready || c.src !== 'hit') return 1; m.ready = false; c.crit = true; return W.st.critMul * 1.5 * v; } });
sq('goldenBuoy', 'charm', 'The Gilded Lifebuoy', ['ffd860', 'c83c3c', 'fff4c0'], 'Once each stage, the blow that drops you under a quarter of your life, even a killing one, floats you instead: 1.5 s untouchable and a fifth of your life back.', {
  on: { wave(W, c, v, m) { m.used = false; }, hurt(W, c, v, m) { if (m.used || W.P.hp > W.st.maxHp * 0.25) return; m.used = true; W.P.hp = Math.max(W.P.hp, 1); W.P.inv = Math.max(W.P.inv, 1.5); W.heal(W.st.maxHp * 0.2 * v); } } });
sq('luckyPaw', 'brassRing', 'The Backwards Paw', ['ffd860', 'c84c3c', 'ffffff'], 'Kills have a 6% chance to cough up a heart and a coin.', {
  on: { kill(W, c) { if (W.R.chance(0.06)) { W.put('heart', c.e.x, c.e.z, 10); W.put('coin', c.e.x, c.e.z, 3); } } } });
sq('perfectRose', 'locket', 'The Perfect Rose', ['e8304c', '3c7c3c', 'ffb0c0'], 'Whatever hits you bleeds, and takes back three times your damage.', {
  on: { hurt(W, c, v) { if (!c.by || c.by.hp <= 0) return; W.afflict(c.by, 'bleed', W.st.dmg * 0.3 * v); W.hurtFoe(c.by, W.st.power * 3 * v, { src: 'boon', el: 'bleed' }); } } });
sq('returnTicket', 'runners', 'The Return Ticket', ['c8e8ff', '3c5c8c', 'fff4c0'], 'Dash recovers 12% faster, and anything you dash through is chilled.', {
  applies: 'chill', mods: () => [{ s: 'dashCd', inc: -0.12 }], on: { dashEnd(W, c) { const dx = c.x - c.x0, dz = c.z - c.z0, l = Math.hypot(dx, dz); if (l < 0.5) return; for (const e of W.foesIn((c.x + c.x0) / 2, (c.z + c.z0) / 2, l / 2 + 1)) W.afflict(e, 'chill', 2); } } });
sq('coldIngot', 'ovenGloves', 'The Cold Ingot', ['c8f0ff', '5c6c80', 'ffffff'], 'Hits on burning anomalies chill them; hits on chilled ones set them alight.', {
  applies: 'burn', on: { hit(W, c) { if (c.src !== 'hit') return; const e = c.e; if (e.st.burn.t > 0) W.afflict(e, 'chill', 1); if (e.st.chill.t > 0) W.afflict(e, 'burn', W.st.dmg * 0.25); } } });
sq('invertedCandle', 'candle', 'The Upside-Down Candle', ['f4ecd8', '8c6c48', 'ffb060'], 'Your aura burns a metre wider, and anomalies inside it slowly catch.', {
  applies: 'burn', mods: () => [{ s: 'aura', add: 1 }], on: { tick(W, c, v, m) { if (!every(W, m, 1)) return; for (const e of W.foesIn(W.P.x, W.P.z, W.st.aura)) W.afflict(e, 'burn', W.st.dmg * 0.12 * v); } } });
sq('glassEye', 'mask', 'The Glass Coconut', ['f4f8ff', '5c8cc8', 'ffffff'], '+8% critical chance. Critical hits arc to one more anomaly.', {
  mods: () => [{ s: 'crit', add: 0.08 }], on: { hit(W, c, v) { if (c.crit && c.src === 'hit') W.chainFrom(c.e, 1, c.dmg * 0.6 * v); } } });
sq('redPen', 'signet', 'The Red Pen', ['e8ecf8', 'c82c3c', 'ff5c5c'], 'Anomalies under a fifth of their life are struck off by your next hit. Not bosses or elites.', {
  mul(W, c) { const e = c.e; return c.src === 'hit' && !e.boss && !e.elite && e.hp < e.maxHp * 0.2 ? 20 : 1; } });
sq('childsCrown', 'circlet', 'The Child’s Crown', ['ffe070', 'c0c8d8', 'fff8d0'], 'At full life: +12% damage and +8% speed.', {
  mul(W) { return W.P.hp >= W.st.maxHp - 0.5 ? 1.12 : 1; }, on: { tick(W, c, v, m) { const on = W.P.hp >= W.st.maxHp - 0.5; if (on !== !!m.on) { m.on = on; W.buff('crown', on ? [{ s: 'speed', inc: 0.08 }] : null); } } } });
sq('emberOfHome', 'ward', 'The Cold Brazier’s Coal', ['8cc8ff', '2c3c6c', 'e8f8ff'], 'You mend 0.6 life a second anywhere, and twice that out in the Murk.', {
  mods: () => [{ s: 'regen', add: 0.6 }], on: { tick(W, c, v) { if (!W.P.inside && W.P.hp > 0 && !W.S.over) W.heal(0.6 * v * W.dt, true); } } });
sq('dimmerSwitch', 'jetRing', 'The Dimmer Switch', ['3c3450', '141020', 'c8a8ff'], 'Out in the Murk you hit 15% harder and Dread builds a quarter slower.', {
  mul(W) { return W.P.inside ? 1 : 1.15; }, on: { tick(W, c, v, m) { const out = !W.P.inside; if (out !== !!m.out) { m.out = out; W.buff('dimmer', out ? [{ s: 'dreadIn', more: 0.75 }] : null); } } } });
export const UNIQUES = U;
export const UNIQUE_IDS = Object.keys(U).filter((k) => !U[k].secret);
export const SECRET_UNIQUE_IDS = Object.keys(U).filter((k) => U[k].secret);

// ---- sets: name per piece, 2- and 4-piece bonuses. Bonus defs are sources like any other. ----
const SETS = {}, set = (id, name, pal, pieces, two, four) => { SETS[id] = { id, name, pal, pieces, two, four }; };
set('ashwalker', 'Ashwalker', ['ff8c4c', '5c2c28', 'ffd0a0'], { sabre: 'Ashwalker Blade', cap: 'Ashwalker Hood', jerkin: 'Ashwalker Coat', wraps: 'Ashwalker Wraps', shoes: 'Ashwalker Soles' },
  { text: 'Hits have a 12% chance to burn. +20% burn damage.', applies: 'burn', burn: () => 1.2, on: { hit(W, c) { if (c.src === 'hit' && W.R.chance(0.12)) W.afflict(c.e, 'burn', W.st.dmg * 0.25); } } },
  { text: 'Burning anomalies that die heal you 2 and set their neighbours alight.', on: { kill(W, c) { if (c.e.st.burn.t > 0) { W.heal(2, true); for (const e of W.foesIn(c.e.x, c.e.z, 3)) W.afflict(e, 'burn', W.st.dmg * 0.25); } } } });
set('tenant', 'Tenant’s Rest', ['8c6c58', '3c2c28', 'ffd8a0'], { ironHelm: 'Tenant’s Bonnet', mail: 'Tenant’s Vest', mantle: 'Tenant’s Shawl', signet: 'Tenant’s Ring' },
  { text: '+25 life, +8 armour.', mods: () => [{ s: 'maxHp', add: 25 }, { s: 'armour', add: 8 }] },
  { text: 'Falling under 40% life grows a 40 point shield, once every 20 s.', on: { hurt(W, c, v, m) { if (W.P.hp < W.st.maxHp * 0.4 && (m.at || 0) < W.S.time) { m.at = W.S.time + 20; W.P.shield = 40; W.emit({ t: 'shield', on: true }); } } } });
set('nightShift', 'Night Shift', ['3c3c5c', '18182c', 'c8c0ff'], { dirks: 'Night Shift Knives', clawGloves: 'Night Shift Gloves', runners: 'Night Shift Shoes', feather: 'Night Shift Coat' },
  { text: '+12% attack speed, +5% critical chance.', mods: () => [{ s: 'atkSpeed', inc: 0.12 }, { s: 'crit', add: 0.05 }] },
  { text: 'Every dash readies your finisher and makes the next hit deal +50%.', on: { dash(W, c, v, m) { W.P.readied = true; m.ready = true; } }, mul(W, c, v, m) { if (m.ready && c.src === 'hit') { m.ready = false; return 1.5; } return 1; } });
set('lamplighter', 'Lamplighter', ['ffe9a0', '8c6430', 'fffbe0'], { oakStaff: 'Lamplighter’s Pole', circlet: 'Lamplighter’s Cap', candle: 'Lamplighter’s Flame', moonstone: 'Lamplighter’s Ring' },
  { text: '+20% skill power, 10% faster cooldowns.', mods: () => [{ s: 'skill', inc: 0.2 }, { s: 'cdr', add: 0.1 }] },
  { text: 'Skills leave a burning pool of light where you stand.', on: { skill(W) { W.hazard({ team: 'player', shape: 'circle', x: W.P.x, z: W.P.z, r: 3.2, live: 4, dps: W.st.dmg * 1.8, el: 'light' }); } } });
set('bailiff', 'Bailiff’s Due', ['5c6c8c', '28304c', 'a8c0ff'], { mallet: 'Bailiff’s Gavel', plate: 'Bailiff’s Plate', gauntlets: 'Bailiff’s Grip', greatHelm: 'Bailiff’s Helm' },
  { text: '+25% knockback, +8 armour.', mods: () => [{ s: 'knock', inc: 0.25 }, { s: 'armour', add: 8 }] },
  { text: 'Finishers send a shockwave round you.', on: { swing(W, c) { if (c.heavy) W.blast({ r: 3.6, dmg: W.st.power * 0.9, knock: 10, el: 'light' }); } } });
set('undertow', 'Undertow', ['7ce0d0', '2c6c70', 'c8fff4'], { trident: 'Undertow Fork', wellies: 'Undertow Boots', oilskin: 'Undertow Oilskin', ward: 'Undertow Charm' },
  { text: '+8% move speed. Hits have a 15% chance to chill.', applies: 'chill', mods: () => [{ s: 'speed', inc: 0.08 }], on: { hit(W, c) { if (c.src === 'hit' && W.R.chance(0.15)) W.afflict(c.e, 'chill', 1); } } },
  { text: 'Frozen anomalies take +50%, and when they die their cold spreads.', mul: (W, c) => (c.e.frozen > 0 ? 1.5 : 1), on: { kill(W, c) { if (c.e.frozen > 0 || c.e.st.chill.n >= 3) for (const e of W.foesIn(c.e.x, c.e.z, 3)) W.afflict(e, 'chill', 2); } } });
set('folded', 'The Folded Crown', ['c8a8ff', '3c2c6c', 'ffe0ff'], { reaper: 'Folded Scythe', hornHelm: 'Folded Horns', wardCoat: 'Folded Coat', jetRing: 'Folded Band', tooth: 'Folded Token' },
  { text: '+10% damage, +5% luck.', mods: () => [{ s: 'dmg', inc: 0.1 }, { s: 'luck', add: 0.05 }] },
  { text: 'Kills out in the Murk give a spirit mote and push the Dread back.', on: { kill(W, c) { if (!W.P.inside) { W.gainSpirit(0.8); W.P.dread = Math.max(0, W.P.dread - 3); } } } });
set('platform', 'Last Platform', ['a8d0f0', '2c3c5c', 'fff0b0'], { halberd: 'Platform Signal Pole', cap: 'Guard’s Cap', longCoat: 'Guard’s Greatcoat', grips: 'Guard’s Mitts' },
  { text: '+10% move speed. Chilled anomalies take +15%.', mods: () => [{ s: 'speed', inc: 0.1 }], mul: (W, c) => (c.e.st.chill.t > 0 ? 1.15 : 1) },
  { text: 'Every 6th second, your next dash leaves you untouchable for an extra half second.', on: { dash(W, c, v, m) { if ((m.at || 0) > W.S.time) return; m.at = W.S.time + 6; W.P.inv = Math.max(W.P.inv, 0.8); } } });
set('foundry', 'Foundry Shift', ['ff9c4c', '3c2c28', 'ffe0a0'], { mallet: 'Foundry Hammer', ironHelm: 'Foundry Hardhat', apron: 'Foundry Apron', ovenGloves: 'Foundry Gauntlets', boots: 'Foundry Boots' },
  { text: '+12 armour. Burning anomalies take +12%.', applies: 'burn', mods: () => [{ s: 'armour', add: 12 }], mul: (W, c) => (c.e.st.burn.t > 0 ? 1.12 : 1) },
  { text: 'Getting hit sprays slag round you: a burning ring, once every 3 s.', on: { hurt(W, c, v, m) { if ((m.at || 0) > W.S.time) return; m.at = W.S.time + 3; W.blast({ r: 3.2, dmg: W.st.dmg * 1.5, knock: 8, el: 'burn', afflict: ['burn', W.st.dmg * 0.3] }); } } });
set('congregation', 'The Congregation', ['f0e8d8', '5c3c5c', 'ffd8f0'], { lanternStaff: 'Processional Lamp', circlet: 'Wimple', robe: 'Habit', silkGloves: 'Choir Gloves', candle: 'Votive' },
  { text: '+20 life, and you mend 0.5 life a second anywhere.', mods: () => [{ s: 'maxHp', add: 20 }, { s: 'regen', add: 0.5 }] },
  { text: 'Every 8th kill mends you 6 and leaves a lantern of light that burns anomalies.', on: { kill(W, c, v, m) { m.n = (m.n || 0) + 1; if (m.n < 8) return; m.n = 0; W.heal(6, true); W.hazard({ team: 'player', shape: 'circle', x: c.e.x, z: c.e.z, r: 2.6, live: 4, dps: W.st.dmg * 1.4, el: 'light' }); } } });
set('bigtop', 'Big Top', ['d83040', '1c1018', 'f0d070'], { crook: 'Big Top Cane', circlet: 'Big Top Topper', longCoat: 'Ringmaster’s Tails', silkGloves: 'Ringmaster’s Gloves' },
  { text: '+8% damage, +5% critical chance.', mods: () => [{ s: 'dmg', inc: 0.08 }, { s: 'crit', add: 0.05 }] },
  { text: 'Every 8 s a dash leaves your shadow behind for 2.5 s; anomalies go for it instead of you.', on: { dash(W, c, v, m) { if ((m.at || 0) > W.S.time) return; m.at = W.S.time + 8; W.S.decoy = { x: W.P.x, z: W.P.z, t: 0, life: 2.5 }; W.emit({ t: 'decoy', x: W.P.x, z: W.P.z, life: 2.5 }); } } });
set('audit', 'Audited', ['c8d0c0', '2c3430', '9cff8c'], { mallet: 'Audit Gavel', greatHelm: 'Green Visor', mail: 'Pinstripe Mail', grips: 'Ledger Mitts' },
  { text: '+15% coins, +10 armour.', mods: () => [{ s: 'coin', inc: 0.15 }, { s: 'armour', add: 10 }] },
  { text: 'Every 25 coins you take in mends you 5 and sharpens your next swing by +40%.', on: { tick(W, c, v, m) { const P = W.P; m.last ??= P.coins; if (P.coins < m.last) m.last = P.coins; if (P.coins - m.last >= 25) { m.last = P.coins; W.heal(5, true); m.ready = true; } } }, mul(W, c, v, m) { if (m.ready && c.src === 'hit') { m.ready = false; return 1.4; } return 1; } });
set('regalia', 'The Folded Regalia', ['f0d070', '141014', 'ff4030'], { halberd: 'Regalia Sceptre', greatHelm: 'Regalia Crown', plate: 'Regalia Mantle', gauntlets: 'Regalia Hands', jetRing: 'Regalia Seal' },
  { text: '+12% damage, +12 armour. Bosses deal 10% less to you.', mods: () => [{ s: 'dmg', inc: 0.12 }, { s: 'armour', add: 12 }], on: { hurt(W, c) { if (c.by?.boss) W.heal(c.dmg * 0.1, true); } } },
  { text: 'Every 10 s your next finisher folds space: it hits twice and pulls everything it touched to you.', on: { swing(W, c, v, m) { if (!c.heavy || (m.at || 0) > W.S.time) return; m.at = W.S.time + 10; W.P.readied = true; W.blast({ r: 4.5, dmg: W.st.power * 1.5, knock: -14, el: 'light' }); } } });
export { SETS };
export const SET_IDS = Object.keys(SETS);
// Which bosses favour which uniques and sets. Anything not listed can still drop from any lieutenant.
export const BOSS_LOOT = { ...LT_LOOT, ...LT_LOOT_B, ...LT_LOOT_C, ...FINAL_LOOT, landlord: { uniques: ['masterKey', 'eviction', 'rentCollector', 'helmOfHours'], sets: ['ashwalker', 'tenant'] }, bailiff: { uniques: ['bailiffCoat'], sets: ['bailiff'] } };

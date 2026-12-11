// Run upgrades. v = strength per tier (Common, Rare, Epic, Mythic). Taking one again raises it a tier.
//   mods(v) -> stat mods (see sim/stats.js)
//   on: { hit, kill, swing, dash, dashEnd, hurt, skill, mote, wave, tick } each (W, ctx, v, m); m = this boon's own memory
//   mul(W, ctx, v, m) -> multiplier on damage about to be dealt to ctx.e
// Fusions need both listed boons and have no tiers. W is documented in js/sim/combat.js.
export const FAMILIES = {
  blade: { name: 'Blade', color: 'e8f4ff', deep: '4a6c9c' }, ember: { name: 'Ember', color: 'ffa040', deep: '9c3420' },
  frost: { name: 'Frost', color: '8ae4ff', deep: '2c5ca8' }, storm: { name: 'Storm', color: 'd8a0ff', deep: '5c34a0' },
  ward: { name: 'Ward', color: 'ffe08a', deep: '8c6420' }, fusion: { name: 'Fusion', color: 'ff7ac0', deep: '8c2468' },
};
export const TIERS = ['Common', 'Rare', 'Epic', 'Mythic'];
export const TIER_COLOR = ['b8b0c8', '5cb8ff', 'c884ff', 'ffb83c'];
const pc = (v) => Math.round(v * 100) + '%';
const B = {}, boon = (id, fam, name, icon, v, text, o) => { B[id] = { id, fam, name, icon, v, text, ...o }; };
const fuse = (id, need, name, icon, text, o) => { B[id] = { id, fam: 'fusion', need, name, icon, v: [1, 1, 1, 1], text: () => text, ...o }; };
const every = (W, m, t) => { m.t = (m.t ?? t * 0.5) + W.dt; if (m.t < t) return false; m.t -= t; return true; };

// ---- Blade ----
boon('keen', 'blade', 'Keen Edge', 'sword', [0.14, 0.2, 0.28, 0.4], (v) => `+${pc(v)} damage.`, { mods: (v) => [{ s: 'dmg', inc: v }] });
boon('quick', 'blade', 'Quick Hands', 'hand', [0.1, 0.15, 0.21, 0.3], (v) => `+${pc(v)} attack speed.`, { mods: (v) => [{ s: 'atkSpeed', inc: v }] });
boon('reach', 'blade', 'Long Reach', 'spear', [0.12, 0.18, 0.25, 0.34], (v) => `Swings reach ${pc(v)} further.`, { mods: (v) => [{ s: 'reach', inc: v }] });
boon('third', 'blade', 'Third Strike', 'three', [0.45, 0.65, 0.9, 1.3], (v) => `The last hit of a combo deals +${pc(v)}.`, { mul: (W, c, v) => (c.heavy ? 1 + v : 1) });
boon('execute', 'blade', 'Last Page', 'skull', [0.4, 0.6, 0.85, 1.2], (v) => `+${pc(v)} damage to anything under a third of its life.`, { mul: (W, c, v) => (c.e.hp < c.e.maxHp / 3 ? 1 + v : 1) });
boon('wind', 'blade', 'Razor Wind', 'wave', [0.7, 1, 1.35, 1.9], (v) => `Combo finishers throw a blade of air for ${pc(v)} damage.`, { on: { swing(W, c, v) { if (c.heavy) W.shoot({ kind: 'wave', yaw: c.yaw, speed: 15, life: 0.6, r: 1.1, dmg: W.st.power * v, pierce: 99, knock: 3, proc: 'wind' }); } } });
boon('bleeder', 'blade', 'Open Wound', 'drop', [0.3, 0.42, 0.56, 0.75], (v) => `Hits have a ${pc(v)} chance to cause bleeding.`, { on: { hit(W, c, v) { if (c.src === 'hit' && W.R.chance(v)) W.afflict(c.e, 'bleed', W.st.dmg * 0.16); } } });
boon('cold', 'blade', 'Cold Read', 'eye', [0.08, 0.12, 0.17, 0.24], (v) => `+${pc(v)} critical chance.`, { mods: (v) => [{ s: 'crit', add: v }] });
boon('whirl', 'blade', 'Whirligig', 'spin', [8, 7, 6, 4], (v) => `Every ${v}th swing spins all the way round you.`, { on: { swing(W, c, v, m) { m.n = (m.n || 0) + 1; if (m.n >= v) { m.n = 0; W.blast({ r: 3.2 * W.st.reach, dmg: W.st.power * 1.4, knock: 7, el: 'spin' }); } } } });
boon('momentum', 'blade', 'Momentum', 'arrow', [0.035, 0.05, 0.07, 0.1], (v) => `Each kill gives +${pc(v)} speed and attack speed for 5 s, up to 6 times.`, { on: {
  kill(W, c, v, m) { m.n = Math.min(6, (m.n || 0) + 1); m.left = 5; W.buff('momentum', [{ s: 'atkSpeed', inc: v * m.n }, { s: 'speed', inc: v * m.n * 0.5 }]); },
  tick(W, c, v, m) { if (m.n && (m.left -= W.dt) <= 0) { m.n = 0; W.buff('momentum', null); } } } });

// ---- Ember ----
boon('cinder', 'ember', 'Cinder Touch', 'flame', [0.3, 0.42, 0.56, 0.75], (v) => `Hits have a ${pc(v)} chance to set things burning.`, { on: { hit(W, c, v) { if (c.src === 'hit' && W.R.chance(v)) W.afflict(c.e, 'burn', W.st.dmg * 0.42); } } });
boon('trail', 'ember', 'Ash Trail', 'boot', [0.6, 0.85, 1.2, 1.7], (v) => `Dashing leaves a burning path (${pc(v)} a second).`, { on: { dashEnd(W, c, v) { for (let i = 0; i < 4; i++) { const k = i / 3; W.hazard({ team: 'player', shape: 'circle', x: c.x0 + (c.x - c.x0) * k, z: c.z0 + (c.z - c.z0) * k, r: 1.1, live: 2.4, dps: W.st.dmg * v, fx: 'fire', el: 'burn' }); } } } });
boon('keg', 'ember', 'Powder Keg', 'bomb', [0.9, 1.3, 1.8, 2.6], (v) => `Burning anomalies explode when they die for ${pc(v)} damage.`, { on: { kill(W, c, v) { if (c.e.st.burn.t > 0) W.blast({ x: c.e.x, z: c.e.z, r: 2.5, dmg: W.st.dmg * v, knock: 5, el: 'burn', afflict: ['burn', W.st.dmg * 0.3] }); } } });
boon('kindling', 'ember', 'Kindling', 'logs', [0.5, 0.75, 1.1, 1.6], (v) => `Your fires burn ${pc(v)} hotter.`, { mods: (v) => [{ s: 'status', inc: v * 0.25 }], burn: (v) => 1 + v });
boon('orbit', 'ember', 'Slow Comets', 'orbit', [1, 2, 3, 4], (v) => `${v} ember${v > 1 ? 's' : ''} circle${v > 1 ? '' : 's'} you, burning what they touch.`, { orbit: (v) => v, on: { tick(W, c, v, m) { if (!every(W, m, 0.12)) return; for (let i = 0; i < v; i++) { const a = W.S.time * 2.6 + (i / v) * 6.283, x = W.P.x + Math.cos(a) * 2.7, z = W.P.z + Math.sin(a) * 2.7; for (const e of W.foesIn(x, z, 0.75)) if (!(e.orbT > W.S.time)) { e.orbT = W.S.time + 0.6; W.hurtFoe(e, W.st.dmg * 0.7, { src: 'boon', el: 'burn', knock: 2, kx: e.x - W.P.x, kz: e.z - W.P.z }); W.afflict(e, 'burn', W.st.dmg * 0.2); W.procOrbit?.(e); } } } } });
boon('flash', 'ember', 'Flashover', 'burst', [1.6, 2.3, 3.2, 4.6], (v) => `When you are hurt, fire answers for ${pc(v)} damage. 5 s between.`, { on: { hurt(W, c, v, m) { if ((m.at || 0) > W.S.time) return; m.at = W.S.time + 5; W.blast({ r: 4, dmg: W.st.dmg * v, knock: 10, el: 'burn', afflict: ['burn', W.st.dmg * 0.4] }); } } });
boon('furnace', 'ember', 'Furnace Heart', 'heart', [0.2, 0.3, 0.42, 0.6], (v) => `+${pc(v)} damage to burning anomalies.`, { mul: (W, c, v) => (c.e.st.burn.t > 0 ? 1 + v : 1) });
boon('meteor', 'ember', 'Falling Sky', 'meteor', [1.5, 2.1, 3, 4.2], (v) => `Every 4 s a cinder falls on something near you for ${pc(v)}.`, { on: { tick(W, c, v, m) { if (!every(W, m, 4)) return; const l = W.foesIn(W.P.x, W.P.z, 11); if (!l.length) { m.t = 3.4; return; } const e = l[W.R.int(0, l.length - 1)]; W.hazard({ team: 'player', shape: 'circle', x: e.x, z: e.z, r: 2.2, wind: 0.5, dmg: W.st.dmg * v, knock: 6, el: 'burn', lob: 'meteor', status: ['burn', W.st.dmg * 0.3] }); } } });
boon('sparks', 'ember', 'Stray Sparks', 'spark', [0.35, 0.5, 0.7, 1], (v) => `Picking up spirit has a ${pc(v)} chance to loose a seeking spark.`, { on: { mote(W, c, v) { if (W.R.chance(v)) W.shoot({ kind: 'spark', yaw: W.R.range(0, 6.283), speed: 11, life: 1.6, r: 0.4, dmg: W.st.dmg * 0.8, homing: 9, el: 'burn', afflict: ['burn', W.st.dmg * 0.2] }); } } });

// ---- Frost ----
boon('rime', 'frost', 'Rime', 'flake', [0.35, 0.5, 0.65, 0.85], (v) => `Hits have a ${pc(v)} chance to chill.`, { on: { hit(W, c, v) { if (c.src === 'hit' && W.R.chance(v)) W.afflict(c.e, 'chill', 1); } } });
boon('shatter', 'frost', 'Shatter', 'shards', [0.6, 0.85, 1.2, 1.7], (v) => `Chilled anomalies burst into six shards (${pc(v)} each) when they die.`, { on: { kill(W, c, v) { if (c.e.st.chill.t > 0) for (let i = 0; i < 6; i++) W.shoot({ kind: 'ice', x: c.e.x, z: c.e.z, yaw: i * 1.047 + W.R.range(0, 1), speed: 13, life: 0.42, r: 0.4, dmg: W.st.dmg * v, pierce: 1, el: 'chill', afflict: ['chill', 1] }); } } });
boon('snap', 'frost', 'Cold Snap', 'nova', [0.8, 1.1, 1.5, 2.2], (v) => `Dashing leaves a burst of cold: ${pc(v)} damage, and chill.`, { on: { dash(W, c, v) { W.blast({ x: c.x, z: c.z, r: 2.7, dmg: W.st.dmg * v, knock: 3, el: 'chill', afflict: ['chill', 2] }); } } });
boon('freeze', 'frost', 'Deep Freeze', 'cube', [1, 1.4, 1.9, 2.6], (v) => `Fully chilled anomalies freeze solid for ${v} s.`, { freeze: (v) => v, mods: () => [{ s: 'status', inc: 0.1 }] });
boon('volley', 'frost', 'Icicle Volley', 'icicle', [2, 3, 4, 6], (v) => `Every 3 s, ${v} icicles fly at the nearest anomalies.`, { on: { tick(W, c, v, m) { if (!every(W, m, 3)) return; const l = W.foesIn(W.P.x, W.P.z, 10); if (!l.length) { m.t = 2.5; return; } for (let i = 0; i < v; i++) { const e = l[i % l.length]; W.shoot({ kind: 'ice', yaw: Math.atan2(e.x - W.P.x, e.z - W.P.z) + (i >= l.length ? W.R.range(-0.25, 0.25) : 0), speed: 16, life: 0.8, r: 0.4, dmg: W.st.dmg * 0.75, el: 'chill', afflict: ['chill', 1] }); } } } });
boon('hoar', 'frost', 'Hoarfrost', 'ring', [0.14, 0.2, 0.28, 0.38], (v) => `Anomalies near you move ${pc(v)} slower.`, { hoar: (v) => v });
boon('brittle', 'frost', 'Brittle', 'crack', [0.22, 0.32, 0.45, 0.65], (v) => `+${pc(v)} damage to chilled or frozen anomalies.`, { mul: (W, c, v) => (c.e.st.chill.t > 0 || c.e.frozen > 0 ? 1 + v : 1) });
boon('plate', 'frost', 'Glacial Plate', 'shield', [14, 20, 28, 42], (v) => `After 5 s unhurt, ice blocks the next ${v} damage.`, { on: { tick(W, c, v, m) { if (W.P.shield <= 0 && W.S.time - W.P.hurtAt > 5 && (m.at || 0) < W.S.time) { m.at = W.S.time + 5; W.P.shield = v; W.emit({ t: 'shield', on: true }); } } } });
boon('breath', 'frost', 'Winter Breath', 'cloud', [1, 1.5, 2.1, 3], (v) => `Using a skill breathes frost around you for ${pc(v)} damage.`, { on: { skill(W, c, v) { W.blast({ r: 3.6, dmg: W.st.dmg * v, knock: 2, el: 'chill', afflict: ['chill', 2] }); } } });

// ---- Storm ----
boon('static', 'storm', 'Static', 'bolt', [0.3, 0.42, 0.56, 0.75], (v) => `Hits have a ${pc(v)} chance to shock: more damage taken from everything.`, { on: { hit(W, c, v) { if (c.src === 'hit' && W.R.chance(v)) W.afflict(c.e, 'shock', 1); } } });
boon('chain', 'storm', 'Chain', 'chain', [1, 2, 3, 5], (v) => `A third of your hits arc to ${v} more anomal${v > 1 ? 'ies' : 'y'}.`, { on: { hit(W, c, v) { if (c.src === 'hit' && W.R.chance(0.34)) W.chainFrom(c.e, v, W.st.power * 0.5); } } });
boon('thunderstep', 'storm', 'Thunder Step', 'step', [1.2, 1.7, 2.4, 3.4], (v) => `Dashing through anomalies strikes them for ${pc(v)}.`, { on: { dashEnd(W, c, v) { const dx = c.x - c.x0, dz = c.z - c.z0, L = Math.hypot(dx, dz) || 1; for (const e of W.foesIn((c.x + c.x0) / 2, (c.z + c.z0) / 2, L / 2 + 1.4)) { const t = Math.max(0, Math.min(1, ((e.x - c.x0) * dx + (e.z - c.z0) * dz) / (L * L))); if (Math.hypot(e.x - c.x0 - dx * t, e.z - c.z0 - dz * t) < 1.1 + e.r) W.hurtFoe(e, W.st.dmg * v, { src: 'boon', el: 'shock', knock: 2 }); } W.emit({ t: 'bolt', x0: c.x0, z0: c.z0, x1: c.x, z1: c.z, color: 'd8a0ff' }); } } });
boon('overcharge', 'storm', 'Overcharge', 'cell', [0.12, 0.18, 0.25, 0.35], (v) => `Skills recharge ${pc(v)} faster and hit harder.`, { mods: (v) => [{ s: 'cdr', add: v }, { s: 'skill', inc: v }] });
boon('livewire', 'storm', 'Live Wire', 'wire', [1.5, 2.1, 3, 4.2], (v) => `Every 12 m you run, your next hit calls a bolt for ${pc(v)}.`, { on: { tick(W, c, v, m) { m.d = (m.d || 0) + W.P.speed * W.dt; }, hit(W, c, v, m) { if (c.src === 'hit' && (m.d || 0) >= 12) { m.d = 0; W.strike(c.e, W.st.dmg * v); } } } });
boon('fleet', 'storm', 'Fleet', 'wing', [0.07, 0.1, 0.14, 0.2], (v) => `+${pc(v)} movement speed.`, { mods: (v) => [{ s: 'speed', inc: v }] });
boon('conductor', 'storm', 'Conductor', 'rod', [0.12, 0.18, 0.26, 0.38], (v) => `Shocked anomalies take a further +${pc(v)} damage.`, { mods: (v) => [{ s: 'shockAmp', add: v }], on: { tick(W, c, v, m) { if (!every(W, m, 2.5)) return; const e = W.nearFoe(W.P.x, W.P.z, 6); if (e) W.afflict(e, 'shock', 1); } } });
boon('crown', 'storm', 'Storm Crown', 'crown', [1, 2, 3, 5], (v) => `Every 5 s, lightning strikes ${v} anomal${v > 1 ? 'ies' : 'y'} near you.`, { on: { tick(W, c, v, m) { if (!every(W, m, 5)) return; const l = W.foesIn(W.P.x, W.P.z, 11).slice(); if (!l.length) { m.t = 4.5; return; } for (let i = 0; i < v && l.length; i++) W.strike(l.splice(W.R.int(0, l.length - 1), 1)[0], W.st.dmg * 1.7); } } });
boon('after', 'storm', 'Afterimage', 'ghost', [0.18, 0.26, 0.36, 0.5], (v) => `Dash recharges ${pc(v)} faster. Epic and better: a second dash.`, { mods: (v) => [{ s: 'dashCd', inc: -v }, { s: 'dashes', add: v >= 0.36 ? 1 : 0 }] });

// ---- Ward ----
boon('thick', 'ward', 'Thick Skin', 'heart', [20, 30, 42, 60], (v) => `+${v} maximum life, healed at once.`, { mods: (v) => [{ s: 'maxHp', add: v }], take(W, v) { W.heal(v); } });
boon('vow', 'ward', 'Iron Vow', 'plate', [8, 12, 17, 25], (v) => `+${v} armour.`, { mods: (v) => [{ s: 'armour', add: v }] });
boon('well', 'ward', 'Wellspring', 'fountain', [1, 1.5, 2.2, 3.2], (v) => `Heal ${v} more a second inside your domain.`, { mods: (v) => [{ s: 'domRegen', add: v }] });
boon('bulwark', 'ward', 'Bulwark', 'wall', [0.4, 0.5, 0.62, 0.75], (v) => `Take ${pc(v)} less damage for 1.2 s after a dash.`, { on: { dash(W, c, v) { W.P.guard = 1.2; W.P.guardK = v; } } });
boon('thorns', 'ward', 'Spiteful Light', 'thorn', [1, 1.5, 2.2, 3.2], (v) => `Whatever hurts you takes ${pc(v)} of your damage back.`, { on: { hurt(W, c, v) { if (c.by && c.by.hp > 0) W.hurtFoe(c.by, W.st.dmg * v, { src: 'boon', knock: 6, kx: c.by.x - W.P.x, kz: c.by.z - W.P.z }); } } });
boon('gather', 'ward', 'Gatherer', 'magnet', [0.5, 0.75, 1, 1.5], (v) => `Draw pickups from ${pc(v)} further, and ${pc(v * 0.16)} more spirit.`, { mods: (v) => [{ s: 'pickup', inc: v }, { s: 'spirit', inc: v * 0.16 }] });
boon('home', 'ward', 'Home Ground', 'house', [0.12, 0.18, 0.25, 0.35], (v) => `+${pc(v)} damage inside your domain.`, { mods: (v) => [{ s: 'domDmg', add: v }] });
boon('oil', 'ward', 'Lantern Oil', 'lamp', [0.3, 0.42, 0.55, 0.75], (v) => `Dread builds ${pc(v)} slower, and your own light reaches further.`, { mods: (v) => [{ s: 'dreadIn', inc: -v }, { s: 'aura', add: v * 3 }] });
boon('leech', 'ward', 'Small Mercies', 'cup', [0.7, 1, 1.4, 2], (v) => `Every kill heals ${v}.`, { mods: (v) => [{ s: 'killHeal', add: v }] });
boon('wind2', 'ward', 'Second Wind', 'sun', [0.3, 0.42, 0.55, 0.8], (v) => `Once: instead of dying, stand back up with ${pc(v)} life.`, { lastStand: (v) => v });

// ---- Fusions: change how you fight ----
fuse('ashbrand', ['wind', 'cinder'], 'Brand of Ash', 'wave', 'Every swing throws the blade of air, and it burns the ground it crosses.', { on: { swing(W, c) { if (!c.heavy) W.shoot({ kind: 'wave', yaw: c.yaw, speed: 15, life: 0.5, r: 0.95, dmg: W.st.power * 0.55, pierce: 99, el: 'burn', afflict: ['burn', W.st.dmg * 0.3] }); W.hazard({ team: 'player', shape: 'circle', x: W.P.x + Math.sin(c.yaw) * 3.6, z: W.P.z + Math.cos(c.yaw) * 3.6, r: 1.2, wind: 0.2, live: 1.6, dps: W.st.dmg * 0.8, fx: 'fire', el: 'burn', quiet: true }); } } });
fuse('guillotine', ['execute', 'rime'], 'Glass Guillotine', 'skull', 'Chilled anomalies break outright below a third of their life. Bosses take triple instead.', { mul: (W, c) => (c.e.st.chill.t > 0 && c.e.hp < c.e.maxHp / 3 ? (c.e.boss ? 3 : 99) : 1) });
fuse('thunderclap', ['third', 'static'], 'Thunderclap Edge', 'bolt', 'Combo finishers call lightning onto everything they hit.', { on: { hit(W, c) { if (c.src === 'hit' && c.heavy) W.strike(c.e, W.st.dmg * 1.6); } } });
fuse('steam', ['keg', 'shatter'], 'Steam Burst', 'cloud', 'Hitting something both burning and chilled bursts it in steam.', { on: { hit(W, c, v, m) { const s = c.e.st; if (c.src === 'hit' && s.burn.t > 0 && s.chill.t > 0 && (m.at || 0) < W.S.time) { m.at = W.S.time + 0.25; s.chill.t = 0; s.chill.n = 0; W.blast({ x: c.e.x, z: c.e.z, r: 3.3, dmg: W.st.dmg * 2.4, knock: 9, el: 'steam', stun: 0.8 }); } }, kill(W, c) { if (W.R.chance(0.35)) for (const e of W.foesIn(c.e.x, c.e.z, 3)) { W.afflict(e, 'chill', 1); W.afflict(e, 'burn', W.st.dmg * 0.25); } } } });
fuse('plasma', ['orbit', 'chain'], 'Plasma Ring', 'orbit', 'Your comets spit lightning from whatever they touch.', { on: { tick(W) { W.procOrbit = (e) => W.chainFrom(e, 3, W.st.dmg * 0.8); } } });
fuse('super', ['freeze', 'conductor'], 'Superconductor', 'cube', 'Chilled anomalies are shocked, and frozen ones pass every blow on to a neighbour.', { on: { hit(W, c) { if (c.e.st.chill.t > 0) W.afflict(c.e, 'shock', 1); if (c.src === 'hit' && c.e.frozen > 0) W.chainFrom(c.e, 3, c.dmg * 0.7); } } });
fuse('tithe', ['leech', 'bleeder'], 'Blood Tithe', 'drop', 'Bleeding anomalies pay you: their wounds heal you, and they bleed twice as hard.', { bleed: () => 2, tithe: true });
fuse('hearth', ['well', 'kindling'], 'The Hearth', 'house', 'Your domain itself burns them. Anything inside it catches fire.', { on: { tick(W, c, v, m) { if (!every(W, m, 1)) return; for (const e of W.foesIn(W.P.x, W.P.z, 15)) if (W.domain.contains(e.x, e.z)) W.afflict(e, 'burn', W.st.dmg * 0.35); } } });
fuse('winter', ['plate', 'snap'], 'Winter Court', 'nova', 'When your ice breaks, everything around you freezes.', { on: { hurt(W, c) { if (c.broke) { W.blast({ r: 5.5, dmg: W.st.dmg * 2.5, knock: 4, el: 'chill', afflict: ['chill', 5] }); for (const e of W.foesIn(W.P.x, W.P.z, 5.5)) if (!e.boss) e.frozen = Math.max(e.frozen, 2); } } } });
fuse('faraday', ['thorns', 'static'], 'Faraday Skin', 'chain', 'Being hurt grounds through six of them.', { on: { hurt(W, c) { const e = W.nearFoe(W.P.x, W.P.z, 8); if (e) { W.strike(e, W.st.dmg * 2); W.chainFrom(e, 5, W.st.dmg * 1.6); } } } });
fuse('pyre', ['momentum', 'trail'], 'Pyre Dance', 'boot', 'While Momentum is up, you leave fire wherever you run.', { on: { tick(W, c, v, m) { if (W.buffs.momentum && W.P.speed > 3 && every(W, m, 0.28)) W.hazard({ team: 'player', shape: 'circle', x: W.P.x, z: W.P.z, r: 1, live: 1.8, dps: W.st.dmg * 0.9, fx: 'fire', el: 'burn', quiet: true }); } } });
fuse('phase', ['thunderstep', 'quick'], 'Phase Cut', 'ghost', 'A dash readies your combo finisher, and the next swing hits twice.', { on: { dashEnd(W) { W.P.readied = true; } } });

export const BOONS = B;
export const BOON_IDS = Object.keys(B);
export const FUSIONS = BOON_IDS.filter((k) => B[k].need);
// Boons that only amplify a status are never offered until something you hold can apply it. Gear and relics count
// through def.applies (see docs/HOOKS.md).
for (const id of ['cinder', 'trail', 'orbit', 'flash', 'meteor', 'sparks']) B[id].applies = 'burn';
for (const id of ['rime', 'snap', 'volley', 'breath']) B[id].applies = 'chill';
for (const id of ['keg', 'kindling', 'furnace']) B[id].wants = 'burn';
for (const id of ['shatter', 'freeze', 'brittle']) B[id].wants = 'chill';

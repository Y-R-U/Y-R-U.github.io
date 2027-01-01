// Everything that only happens in the magical world: creatures, the shaped tool, spells, health. Knows nothing of buttons; controls.js calls attack() and cast().
import { RARITY, ITEMS } from './bag.js';
import { land } from '../engine/land.js';
import * as THREE from 'three';
import { createFx } from '../fx/index.js';
import { createSpells, SPELL } from '../spells/index.js';
import { createTool, outline } from '../spells/tool.js';
import { formGeometry, FORM_NAMES } from '../spells/toolforms.js';
import { prepareAtlas } from '../fx/atlas.js';
import { createMobs } from '../mobs/index.js';
import { rectDistance } from '../mobs/nav.js';
import { KINDS } from '../mobs/data.js';
import { createHold } from './hold.js';
import { createMarks } from './marks.js';
import { createKeeper } from './keeper.js';
import { createStrong } from './strong.js';
import { createRival } from './rival.js';
import { company } from './cast.js';
import { heroLevel, learnRate, worth } from './level.js';
import { TUNE } from './tuning.js';
import * as F from './figures.js';
const { hero: HERO, strike: STRIKE, lock: LOCK, stop: STOP, hop: HOP } = TUNE, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = THREE.MathUtils.clamp;
const NOBODY = [], HARMLESS = new Set(['light', 'shield', 'heal', 'mend', 'move', 'block']);

// Paints the effects and pours the tool's shapes ahead of time, away from the frames.
export async function prepareFight(turn) { await prepareAtlas(); await turn(true); for (const f of FORM_NAMES) { await turn(true); formGeometry(f); await turn(true); outline(f); } }
// tell(event, data): hit, hurt, beaten, down, target, cast, xp, swing, dodged, asleep, mob (everything the creatures do). skills: see skills.js
// record: { kind and place counts of what was beaten } kept in the save
export function createFight({ quality, player, rig, skills, bag, tell, record, data = null }) {
  const fx = createFx({ quality }), spells = createSpells(fx, { style: 'toon' }), tool = createTool({ fx, form: 'lump', tier: 0 }), hold = createHold(tool);
  const hand = new THREE.Vector3(), feet = new THREE.Vector3(), aim = new THREE.Vector3(), dir = new THREE.Vector3(), look = new THREE.Vector3(), v = new THREE.Vector3(), w = new THREE.Vector3();
  const P = { x: 0, z: 0, r: HERO.radius, y: 1.55, safe: false, face: { x: 0, z: -1 } }, cools = {}, hits = new Map();
  let play = null, playT = 0, spin = 0, keeper = null, host = null, other = null, taken = false, stage = null, mobs = null, twin = null, target = null, chosen = false, on = false, swing = null, queued = 0, unlit = [], combo = 0, comboT = 0, calm = 99, idle = 99, stop = 0, venom = 0, salve = 0, shield = null, hedge = null, aimT = 0, slow = 0, hopT = 9, sleepers = [], gained = {}, health = HERO.health, down = 0, lying = 0;
  const ring = new THREE.Mesh(ringShape(), new THREE.MeshBasicMaterial({ color: '#ffd76a', transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, forceSinglePass: true })); ring.name = 'fx:ring'; ring.renderOrder = 4; ring.userData.noOcclude = ring.userData.dynamic = true; ring.visible = false;
  tool.tell = (what, d) => tell('tool', { what, ...d }); tool.object.visible = false; const marks = createMarks(), markers = createLootLights();
  const foes = () => keeper?.awake ? [...mobs.list, keeper.mob] : mobs.list;
  // two may live in one place, far enough apart; only one of them is about at a time: whoever is up, or else whoever is nearer
  const both = f => { if (host) f(host); if (other) f(other); }, turnOf = () => { if (!other || host?.awake || !host && !other.awake && (taken || mobs.list.some(m => m.up && m.def.boss))) { keeper = host; return; } if (!other.awake) { const p = player.pos, L = stage.place.storey; if (L && L(p.x, p.z) !== L(other.mob.x, other.mob.z)) { keeper = host; return; } const d = Math.min(...other.bodies().map(q => Math.hypot(q.x - p.x, q.z - p.z)), Math.hypot(other.mob.x - p.x, other.mob.z - p.z)); if (other.mob.state === 'fled' || d > 18 || host && d > Math.hypot(host.mob.x - p.x, host.mob.z - p.z)) { keeper = host; return; } } keeper = other; };
  const strong = createStrong({ data, record, player, skills }), bonus = id => bag?.stats[id] || 0;
  const attackRoll = () => (health < most() / 2 ? 1 + bonus('rush') : 1) * (bonus('crit') && Math.random() < bonus('crit') ? 2 : 1);
  const L = skills.level, most = () => F.most(L, bag?.stats), by = (skill, name, none) => F.step(L, skill, name, none);
  // how a creature takes it: fire, frost or steel, and whether it is cold already
  const feels = (m, skill) => api.even?.() ? 1 : (1 + F.minds(L, m.kind, F.ELEMENT[skill])) * (m.slow > 0 || m.chill > 0 ? 1 + by('frostcraft', 'brittle') : 1);
  function cold(r, seconds, share) { const m = r.mob; if (!m.up || m.rival || m.keeper) return; m.slow = Math.max(m.slow || 0, seconds * by('frostcraft', 'long', 1)); m.slowBy = share * (m.def.boss ? 0.5 : 1); }
  const facing = () => rig.view === 'first' ? rig.yaw : player.heading - Math.PI, yawTo = m => Math.atan2(player.pos.x - m.x, player.pos.z - m.z), far = m => Math.hypot(m.x - player.pos.x, m.z - player.pos.z), roomFor = m => m.radius + (m.def.boss ? STRIKE.roomBoss : STRIKE.room), tall = m => (m.stage === 2 ? 1.35 : m.def.height) * m.size, alive = m => m && m.up && m.state !== 'gone' && m.state !== 'defeat';
  const middle = (m, o = aim) => o.set(m.x, land.at(m.x, m.z) + Math.min(1.2, (m.stage === 2 ? 1.35 : m.def.height) * m.size * 0.62), m.z);

  function harmThing(e, amount, d, spell = null) { if (twin.isVeiled(e.id) || spell && api.spared?.(e.id)) return false; if (sleepers.some(s => s.twin === e.id)) { tell('asleep', e.id); return false; } const r = twin.hit(e.id, amount, { x: d.x, z: d.z }, 'player'); if (r) tell('thing', { id: e.id, step: r.to }); return !!r; }
  // things within r of a point; dir and arc leave out what is behind
  function things(x, z, r, d = null, arc = 9) {
    const out = []; for (const e of twin.sim.list()) {
      if (e.health <= 0 || e.state === 'away' || twin.isVeiled(e.id) || Math.abs(e.x - x) > r + 2.4 || Math.abs(e.z - z) > r + 2.4) continue; const q = twin.sim.rectsOf(e); let s = q.length ? Math.min(...q.map(k => rectDistance(k, x, z))) : Math.hypot(e.x - x, e.z - z) - 0.25;
      if (s > r || d && s > 0.12 && Math.abs(wrap(Math.atan2(e.x - x, e.z - z) - Math.atan2(d.x, d.z))) > arc) continue; out.push({ e, s: Math.max(0, s) });
    } return out.sort((a, b) => a.s - b.s);
  }
  const learn = (skill, n) => { if (!(n > 0)) return; skills.gain(skill, n); gained[skill] = (gained[skill] || 0) + n; };
  // what somebody has taught of Warding so far, and when he was last struck by frost
  let guarded = new WeakMap(), iced = new WeakMap(), now = 0, sore = true; const E = TUNE.teach;
  function guard(m, n) { if (!m) return; const got = guarded.get(m) || 0, k = Math.min(n * worth(heroLevel(skills.level), m.level), (m.max || 0) * E.most - got); if (k > 0) { guarded.set(m, got + k); learn('warding', k); } }
  function landed(r, skill, k = 1) { if (!r) return; if (bonus('drain')) api.heal(r.dealt * bonus('drain')); calm = 0; const w1 = worth(heroLevel(skills.level), r.mob.level); learn(skill, r.dealt * learnRate(skills.level(skill)) * k * w1); learn('shaping', r.dealt * 0.5 * w1); r.skill = skill; if (r.defeated) { sore = true; guarded.delete(r.mob); if (now - (iced.get(r.mob) ?? -99) < E.still) learn('frostcraft', r.mob.max * E.cold * w1); iced.delete(r.mob); learn('beastlore', r.mob.max * 0.9 * w1); if (r.mob.lump) { learn(skill, r.mob.lump * 0.5); learn('warding', r.mob.lump * 0.5); } won(r.mob, r.dir); } tell('hit', r); }
  function won(m, d = null) { stop = Math.max(stop, STOP.defeat); slow = STOP.slow; fx.jolt(0.5, d ? d.x * 0.2 : 0, 0.3); v.set(m.x, land.at(m.x, m.z) + tall(m) * 0.6, m.z); fx.light('gold', v.x, v.y, v.z, 2.4, 1.1, 0.4); record.kinds[m.kind] = (record.kinds[m.kind] || 0) + 1; record.places[stage.place.id] = (record.places[stage.place.id] || 0) + 1; strong.beaten(m, mobs); tell('beaten', m); const l = Object.entries(gained).filter(g => g[1] >= 0.5).sort((a, b) => b[1] - a[1]).slice(0, 5); gained = {}; if (l.length) tell('xp', { list: l, at: { x: m.x, y: land.at(m.x, m.z) + Math.min(1.4, tall(m) * 0.7), z: m.z } }); }

  // a blow on the keeper of the ring: bark flies, he is not hurt
  function stroked(r, skill, heavy = false) { if (!r) return; calm = 0; r.heavy = heavy; learn(skill, TUNE.keeper.learn); tell('hit', r); }
  // ---- blows
  function begin() {
    const s = STRIKE.chain[comboT > 0 ? combo % STRIKE.chain.length : 0]; combo = comboT > 0 ? combo + 1 : 1; if (tool.form !== 'sword' || tool.changing) tool.become('sword', { need: 'blow' });
    const t = tool.swing(s.swing); hold.swing(t.seconds); tell('swing', { heavy: !!s.heavy }); swing = { s, t: 0, hitAt: t.hitAt, end: t.seconds * 0.82 + (s.heavy ? by('striking', 'breath', STRIKE.breath) : 0), done: false }; comboT = t.seconds + by('striking', 'wait', STRIKE.combo) + (s.heavy ? STRIKE.breath : 0); idle = 0;
    if (target) { const d = far(target), yaw = yawTo(target); player.aim(yaw, 0.4); aimT = 0.45; const near = roomFor(target) + 0.05, go = Math.min(STRIKE.step, d - near); if (go > 0.02 && d < near + 1.9) player.push(-Math.sin(yaw) * go, -Math.cos(yaw) * go); } else player.aim(facing(), 0.35);
  }
  function blow({ s }) {
    const yaw = target && far(target) < 3 ? yawTo(target) : facing(), d = { x: -Math.sin(yaw), z: -Math.cos(yaw) }, p = player.pos, boost = attackRoll() * F.weaponBoost(bag?.stats,s.heavy), amount = F.blow(L, STRIKE.chain.indexOf(s)) * boost, reach = F.reach(L); let got = 0;
    for (const { mob } of mobs.overlap(p.x, p.z, reach, { dir: d, arc: STRIKE.arc })) { const r = mobs.hit(mob, amount * feels(mob, 'striking'), { x: mob.x - p.x, z: mob.z - p.z }, { from: p, push: s.push, stagger: s.heavy && mob.hp < by('striking', 'daze', 0.5) }); if (r) { got++; r.heavy = !!s.heavy; landed(r, 'striking'); v.set(mob.x - d.x * mob.radius, land.at(mob.x, mob.z) + Math.min(1.1, mob.def.height * mob.size * 0.65), mob.z - d.z * mob.radius); fx.light('gold', v.x, v.y, v.z, 1.4, 0.7, 0.18); } }
    if (keeper?.rival) { const q = keeper.blow(amount * feels(keeper.mob, 'striking'), d, p.x, p.z, reach, { dir: d, arc: STRIKE.arc }); if (q) { got++; if (q.hit) { q.hit.heavy = !!s.heavy; landed(q.hit, 'striking'); } } }
    else if (keeper?.reach(p.x, p.z, reach, { dir: d, arc: STRIKE.arc })) { got++; stroked(keeper.hit(TUNE.keeper.blow * s.k * boost, d), 'striking', !!s.heavy); }
    if (got) { stop = Math.max(stop, s.heavy ? STOP.heavy : STOP.light); fx.jolt(s.heavy ? 0.44 : 0.2, s.heavy ? 0 : (combo % 2 ? -0.8 : 0.8), s.heavy ? -1.1 : -0.25); tool.flash(0.35); return; }
    const hit = things(p.x + d.x * 0.55, p.z + d.z * 0.55, 0.62, d, 1.3).slice(0, s.heavy ? 2 : 1); let n = 0; for (const { e } of hit) if (harmThing(e, amount * STRIKE.things, d)) n++; if (n) { calm = Math.min(calm, 1); fx.jolt(0.2); learn('striking', 1); }
  }

  // ---- spells
  const hooks = {
    trace(a, b, r) {
      if (!stage || !mobs) return null;
      const m = mobs.trace(a, b, r) || keeper?.trace(a, b, r); if (m) return m; const B = stage.place.bounds; if (Math.abs(b.x) > B.w / 2 - r || Math.abs(b.z) > B.d / 2 - r) return wall(b);
      for (const q of stage.world.rects) { if (!q || q.x > 900 || q === hedge?.rect || Math.abs(q.x - b.x) > 3.5 && q.hw < 3 || Math.abs(q.z - b.z) > 3.5 && q.hd < 3 || q.tag === 'npc') continue; const e = q.tag && twin.sim.get(q.tag); if (b.y - land.at(b.x, b.z) > (e ? 1.0 : 2.9) || rectDistance(q, b.x, b.z) > r * 0.6) continue; if (e && twin.isVeiled(e.id)) continue; return wall(b, e ? { thing: e.id } : null); }
      return null;
    },
    onHit(p, n, i) {
      const lv = SPELL[i.spell]; if (!lv || !twin || !mobs) return; i.feels = null; if (i.phase === 'impact') learn(lv.skill, 2 + lv.level * 0.4);
      if (i.effect === 'heal') { if (i.phase === 'impact') { const was = health; health = Math.min(most(), health + i.amount * (1 + bonus('heal'))); venom *= by('mending', 'clean') ? 0 : 0.3; const bad = was < most() * E.low && sore; if (bad) sore = false; learn('mending', (health - was) * (bad ? E.hurt : E.heal)); } }
      else if (i.effect === 'shield') { if (i.phase === 'impact') shield = { left: i.amount * (1 + bonus('shield')), cast: shield?.next || null }; else if (i.phase === 'end') shield = null; }
      else if (i.effect === 'move') { if (i.phase === 'impact') { const q = stage.world.free(p.x, p.z) ? p : stage.world.nearestFree(p.x, p.z); player.teleport(q.x, q.z); learn('will', 4); } }
      else if (i.effect === 'mend') { if (i.phase === 'impact') { const near = twin.sim.list().filter(e => e.step).map(e => [e, Math.hypot(e.x - p.x, e.z - p.z)]).sort((a, b) => a[1] - b[1])[0]; if (near && near[1] < 1.6 && twin.repair(near[0].id, 'player')) learn('mending', 14); } }
      else if (i.effect === 'block') { if (i.phase === 'impact') Object.assign(hedge.rect, { x: p.x, z: p.z, hw: 0.9 + i.power * 0.5, hd: 0.2, s: Math.sin(facing()), c: Math.cos(facing()) }); else if (i.phase === 'end') hedge.rect.x = hedge.rect.z = 999; else for (const r of mobs.spell(p, n, i)) landed(r, 'warding'); }
      if (HARMLESS.has(i.effect) || i.phase === 'end') return;
      i.amount *= F.lore(L) * F.extra(L, lv) * attackRoll() * (1 + bonus('magic')) * (i.phase === 'tick' && i.spell === 'fireball' ? F.burn(L) : 1); i.feels = m => feels(m, lv.skill); const got = mobs.spell(p, n, i), all = i.amount; if (keeper?.rival) i.amount *= feels(keeper.mob, lv.skill); const old = keeper?.spell(p, i); i.amount = all;
      const slow = i.effect === 'chill' ? TUNE.chill.ring_slow : i.spell === 'ice_shard' ? by('frostcraft', 'slow') : 0; if (slow) for (const r of got) cold(r, i.effect === 'chill' ? TUNE.chill.ring : TUNE.chill.shard, slow); if (old) { old.spell = i.spell; if (lv.skill === 'frostcraft') iced.set(keeper.mob, now); if (keeper.rival) landed(old, lv.skill); else stroked(old, lv.skill); } for (const r of got) { r.spell = i.spell; if (lv.skill === 'frostcraft') iced.set(r.mob, now); landed(r, lv.skill); } if (got.length && i.phase !== 'tick') { fx.jolt(0.16 + 0.2 * i.power); stop = Math.max(stop, STOP.spell); }
      // what did not find a creature finds the furniture; big ones do both
      if (i.phase === 'tick' && i.power < 0.4) return; if (hits.size > 30) hits.clear(); let seen = hits.get(i.cast); if (!seen) hits.set(i.cast, seen = new Set());
      const own = i.thing && twin.sim.get(i.thing), list = own ? [{ e: own }] : got.length && i.radius < 0.7 ? [] : things(p.x, p.z, Math.max(0.25, i.radius * 0.8)); let n2 = 0;
      for (const { e } of list) { if (seen.has(e.id) || n2 > 4) continue; seen.add(e.id); if (harmThing(e, i.amount * TUNE.spells.things, i.radius > 0.8 ? { x: e.x - p.x || 0.01, z: e.z - p.z } : i.dir, i.spell)) n2++; }
    },
  };
  function wall(b, info = null) { const B = stage.place.bounds; return { point: new THREE.Vector3(clamp(b.x, -B.w / 2 + 0.03, B.w / 2 - 0.03), b.y, clamp(b.z, -B.d / 2 + 0.03, B.d / 2 - 0.03)), normal: dir.clone().negate(), info }; }

  const api = {
    fx, spells, tool, hold, get mobs() { return mobs; }, get keeper() { return keeper; }, get host() { return host; }, strong, bossOf: id => [host, other].find(k => k?.mob.kind === id)?.boss || null, get target() { return alive(target) ? target : null; }, get play() { return alive(play) ? play : null; }, get health() { return health; }, get most() { return most(); }, get venom() { return venom; }, get clear() { return salve; }, salve(s) { venom = 0; salve = s; }, get shield() { return shield?.left || 0; }, get active() { return on; }, get down() { return down; }, get lying() { return lying; }, get calm() { return calm; },
    get engaged() { return on && !!mobs && (!!keeper?.awake || mobs.list.some(m => m.up && m.aware && !m.foe && m.state !== 'return')); }, get spellsOn() { return spells.active; }, cools,
    set health(h) { health = clamp(h, 1, most()); }, fill() { health = most(); venom = 0; },
    slots: [...TUNE.spells.slots], setSlot(i, id) { if (!SPELL[id] || !skills.can(SPELL[id])) return false; const at = api.slots.indexOf(id); if (at >= 0) api.slots[at] = api.slots[i]; api.slots[i] = id; return true; },
    choose(m) { target = m; chosen = !!m; tell('target', m); },

    async enter(s, body) {
      stage = s; twin = s.twin; hold.enter(body); s.scene.add(fx.group, tool.object, ring, markers.group, marks.group); s.skin?.setFeet?.(() => mobs?.bodies() || []); hedge = { rect: s.world.add({ x: 999, z: 999, hw: 1.6, hd: 0.3, s: 0, c: 1, tag: 'hedge' }) }; const B = s.place.bounds; fx.setAmbient(0.45); fx.setRoom({ min: { x: -B.w / 2, z: -B.d / 2 }, max: { x: B.w / 2, y: B.h, z: B.d / 2 } }); fx.setFloor(land.at(player.pos.x, player.pos.z));
      mobs = createMobs({ kinds: [...new Set(s.cast.map(m => m.kind))], world: s.world, sim: twin.sim, scene: s.scene, fx, hooks: { onAttackPlayer: hurt, onDamageEntity: (id, a, d, i) => { if (i?.tied) twin.hit(id, a, d, !i.by || i.by === 'player' ? 'player' : 'mob'); else if (!twin.isVeiled(id) && !sleepers.some(q => q.twin === id)) twin.hit(id, a, d, 'mob'); }, onEvent(e) { if (e.type === 'recover' && e.missed && on && !down && far(e.mob) < 2.6) { guard(e.mob, E.step); tell('dodged', e.mob); } tell('mob', e); if (e.type === 'gone' && e.mob.twin) twin.veil(e.mob.twin, false); if (e.type === 'arrive' && e.mob.twin) twin.veil(e.mob.twin, true); if (e.type === 'defeat' && e.by === 'twin') won(e.mob); } } }); await mobs.ready;
    },
    // compile and upload everything a fight needs, into the light of this place, piece by piece
    // the keeper of a place. Where it depends on the evening who that is (place.tonight), he can be exchanged while nobody can see him
    async raise(forge, turn) {
      const s = stage, scene0 = s.scene, who = s.place.tonight?.(data), was = !!host;
      if (s.place.keeper) {
        if (host) { unlit.shift()?.(); host.dispose(); host = keeper = null; }
        const k = await bring(s.place.keeper, s.place.rival); if (!k) return; keeper = host = k;
      }
      if (s.place.other && !other) { const k = await bring(s.place.other, true); if (!k) return; other = k; turnOf(); }
      async function bring(make, rival) {
        const o = { who, was, hero: player.pos, scene: scene0, world: s.world, things: id => !!twin?.sim.get(id), hooks: { onAttackPlayer(i) { if (k?.rival && !i.blow) { hurt({ ...i, mob: k.mob }); return; } if (!on || down || !i.blow && hopT < HOP.safe) return; player.push(i.dir.x * i.push, i.dir.z * i.push); if (!i.blow) { calm = 0; fx.jolt(0.45, i.dir.x * 0.3, -0.2); } }, onDamageEntity: (id, a, d) => twin.hit(id, a, d, 'mob'), onEvent: e => k?.on(e) } }; let k = null;
        const g = await make(o); if (stage !== s) { g.dispose(); return null; } g.object.visible = g.motes.mesh.visible = false; const off = s.lighting.addBody?.(g.object, g.span || (rival ? { r: 2.9, h: 5 } : undefined)); await turn(true); await forge.build(scene0, [...forge.meshes(g.object), { o: g.motes.mesh, m: g.motes.mesh.material }], turn); if (stage !== s) { g.dispose(); return null; } unlit.push(off); const o2 = { player, ring: v => (s.skin?.court || s.skin?.wake)?.(v), tell: (t, e) => { if (t === 'dodge' && k?.rival) { guard(k.mob, E.step); tell('dodged', k.mob); } tell('keeper', { ...e, type: t }); } }; k = rival ? createRival({ boss: g, ...o2 }) : createKeeper({ guardian: g, ...o2 }); return k;
      }
    },
    async warm(forge, turn, target = null) {
      if (stage.skin?.mobLight) mobs.setLight(stage.skin.mobLight); await api.raise(forge, turn);
      const n = {}; for (const m of stage.cast) n[m.kind] = KINDS[m.kind].boss ? 1 : 3; const scene = stage.scene; await mobs.warmSteps(forge, scene, turn, n, target); await strong.build(stage, forge, turn); await turn(true); mobs.brain.nav.ready();
      await forge.build(scene, fx.warmList([tool.object, ring, markers.group, marks.group]), turn);
    },
    leave() { api.stop(); strong.leave(); lying = 0; both(k => k.dispose()); keeper = host = other = null; unlit = []; mobs?.dispose(); mobs = null; fx.clear(); for (const o of [fx.group, tool.object, ring, markers.group, marks.group]) o.removeFromParent(); stage = twin = null; },
    keep: () => [fx.group, tool.object, ring, markers.group, marks.group],

    // the creatures of this place, each where its thing stands; those whose thing lies in pieces stay away
    // fixed: { id: 1 } what the hero has put right since the last time
    populate(fixed = {}) {
      mobs.clear(); const all = (stage.place.mobs || []).filter(m => twin.sim.get(m.twin)), id = stage.place.id, P0 = player.pos, room = stage.place.roomAt(P0.x, P0.z), open = r => stage.place.rooms[r]?.open, nav = mobs.brain.nav, last = record.last ||= {}; nav.ready();
      let reach = null; const same = e => { const r = stage.place.roomAt(e.x, e.z); return r === room || open(r) && open(room) || (reach ||= nav.reach(P0.x, P0.z, 0.3))(e.x, e.z); };
      sleepers = all.filter(m => KINDS[m.kind].boss); if (taken = !!api.crew?.()) { nav.ready(); return; } const list = company({ things: twin.sim.list().filter(e => e.state !== 'away'), mobs: all, at: P0, place: id, beaten: record.places[id] || 0, last: last[id], fixed, hero: heroLevel(skills.level), same, here: e => { const r = stage.place.roomAt(e.x, e.z); return r === room || !!stage.place.rooms[r]?.open && !!stage.place.rooms[room]?.open; } }); if (list.length) last[id] = list.map(m => m.twin); for (const m of list) twin.veil(m.twin, twin.sim.get(m.twin).step < 3); nav.ready();
      for (const m of list) { const e = twin.sim.get(m.twin), o = mobs.spawn(m.kind, m); if (o.up) { o.health = Math.max(1, o.max * e.health / e.max); o.hp = o.health / o.max; } }
      mobs.brain.nav.ready();
    },
    // plain: the tool is a sword and nothing else yet, and before it was ever needed not even that
    plain: false,
    get sleepers() { return sleepers; }, get marks() { return marks; }, get hopping() { return hopT < HOP.safe; },
    // whoever sleeps in this thing gets up. Only ever because the player asked for it
    wake(id) { const s = sleepers.find(q => q.twin === id); if (!s || twin.sim.get(id).step >= 3) return null; sleepers = sleepers.filter(q => q !== s); twin.veil(id, true); const m = mobs.spawn(s.kind, s); mobs.brain.nav.ready(); return m; },
    // jump back, or the way the stick points
    hop(move = null) { if (!on || down || hopT < by('warding', 'hop', HOP.cool)) return false; hopT = 0; const y = rig.yaw, s = Math.sin(y), c = Math.cos(y), l = move && Math.hypot(move.x, move.y) > 0.3 ? Math.hypot(move.x, move.y) : 0, mx = l ? move.x / l : 0, my = l ? move.y / l : -1; player.push((mx * c - my * s) * HOP.far, (-mx * s - my * c) * HOP.far); swing = null; queued = 0; tell('hop'); return true; },
    // the next one to that side: -1 left, 1 right
    turnTo(side) { const t = target, y = t ? yawTo(t) : rig.yaw, l = foes().filter(m => alive(m) && m !== t && m.state !== 'arrive' && far(m) < LOCK.far).map(m => ({ m, a: wrap(y - yawTo(m)) * side })).filter(q => q.a > 0.02).sort((a, b) => a.a - b.a); if (!l.length) return false; api.choose(l[0].m); aimT = 0.9; return true; },
    start() { bag?.refresh(); on = true; down = 0; calm = idle = 99; venom = 0; swing = null; queued = 0; health = most(); tool.setTier(skills.tier(TUNE.tiers), { instant: true }); tool.set(api.plain && Object.keys(record.kinds).length ? 'sword' : 'lump'); tool.object.visible = true; tool.object.userData.held = false; },
    stop() { on = taken = false; salve = 0; tool.settle(); down = 0; spells.clear(); shield = null; if (hedge) hedge.rect.x = hedge.rect.z = 999; target = play = null; spin = 0; chosen = false; swing = null; queued = 0; slow = stop = 0; gained = {}; sleepers = []; both(k => k.reset()); rig.frame(null); marks.clear(); tool.object.visible = ring.visible = false; if (twin) for (const e of twin.sim.list()) twin.veil(e.id, false); },
    attack() { if (!on || down) return false; if (swing) queued = 0.35; else begin(); return true; },
    get counts() { return skills.level('beastlore') >= TUNE.lore.numbers; },
    coolOf: id => F.cool(L, SPELL[id]) * (1 - bonus('haste')), heal(n) { if (on && !down) health = Math.min(most(), health + n); },
    // why a spell cannot be cast now: '' = it can
    blocked(id) { const d = SPELL[id]; return !on || down ? 'off' : !skills.can(d) ? 'level' : cools[id] > 0 ? 'wait' : ''; },
    cast(i) {
      const id = i === 'bubble_shield' || i === 'heal_swirl' ? i : api.slots[i], d = SPELL[id]; if (!d || api.blocked(id)) return false;
      const victim = HARMLESS.has(d.effect) ? target : spellTarget();
      const yaw = victim ? yawTo(victim) : facing(), first = rig.view === 'first', p = player.pos; look.set(-Math.sin(yaw), 0, -Math.cos(yaw)); let at = null; dir.copy(look);
      if (d.shape === 'bolt') { if (victim) at = middle(victim, new THREE.Vector3()); else if (first) dir.set(0, 0, -1).applyEuler(rig.camera.rotation); }
      else if (d.shape === 'point') { at = new THREE.Vector3(p.x, 0, p.z).addScaledVector(look, victim ? Math.min(6, far(victim)) : 2.4); at.y = 0.9 + land.at(at.x, at.z); if (d.effect === 'mend') { const e = things(p.x, p.z, 2.4, look, 1.2).map(q => q.e).concat(twin.sim.list().filter(q => q.step === 3 && Math.hypot(q.x - p.x, q.z - p.z) < 2.6)).find(q => q.step); if (e) at.set(e.x, land.at(e.x, e.z) + 0.6, e.z); }
        if (d.effect === 'move') { let k = 0; const R = 3 + 4 * skills.power(d.skill, d.level); while (k < R && stage.world.free(p.x + look.x * (k + 0.2), p.z + look.z * (k + 0.2))) k += 0.2; for (let j = R; j > k; j -= 0.25) if (stage.world.free(p.x + look.x * j, p.z + look.z * j) && stage.place.roomAt(p.x + look.x * j, p.z + look.z * j) === stage.place.roomAt(p.x, p.z)) { k = j; break; } at.set(p.x + look.x * k, 0, p.z + look.z * k); } if (d.effect === 'block') at.set(p.x + look.x * 1.5, 0, p.z + look.z * 1.5); if (d.ground) at.y = land.at(at.x, at.z); }
      const c = spells.cast(id, { origin: hand, self: feet, look, target: at,
        guide: victim && d.shape === 'bolt' ? out => alive(victim) && !victim.tame && middle(victim, out) : null,
        dir: at ? null : dir, power: skills.power(d.skill, d.level), hooks, view: first ? 'first' : 'third' }); if (!c) return false;
      if (d.effect === 'shield') shield = { left: 0, cast: c, next: c }; cools[id] = api.coolOf(id); idle = 0; const t = tool.swing(d.shape === 'self' ? 'raise' : 'cast'); hold.swing(t.seconds); player.aim(yaw, 0.5); if (victim !== target) { chosen = false; target = victim; tell('target', victim); }
      if (victim) aimT = 0.5; tell('cast', { id }); return true;
    },

    // a finger on the screen: the creature under it or close by, or null
    pick(x, y, box, camera) {
      let best = null, d0 = LOCK.tap; for (const m of mobs ? foes() : []) { if (!alive(m)) continue; middle(m, v).project(camera); if (v.z > 1) continue; const size = 0.5 * m.def.height * m.size / Math.max(0.6, far(m)) * box.height * 0.6, d = Math.max(0, Math.hypot(box.left + (v.x + 1) / 2 * box.width - x, box.top + (1 - v.y) / 2 * box.height - y) - size); if (d < d0) { d0 = d; best = m; } } return best;
    },
    // what the game does with time: a blow that lands holds it for a moment
    pace(dt) { if (stop > 0) { stop -= dt; return dt * 0.06; } if (slow > 0) { slow -= dt; const k = 1 - Math.max(0, slow) / STOP.slow; return dt * (STOP.creep + (1 - STOP.creep) * k * k); } return dt; },
    // while hitting, the view helps a thumb that is busy: eases towards the target unless the player is looking about
    assist(dt, looking) { aimT = Math.max(0, aimT - dt); if (!on || looking || !alive(target)) return; const first = rig.view === 'first'; if (!first || !aimT) return; const d = wrap(yawTo(target) - rig.yaw); if (Math.abs(d) > 0.06) rig.yaw += d * (1 - Math.exp(-dt * 5)); },
    // from outside: comes round slowly until the one in play is ahead, never faster than LOCK.swing, and not at all while the hero runs away from it, or the way would bend under the feet
    // looked: seconds since the player last turned the view; moving: the stick is pushed
    orbit(dt, looked, moving) {
      const m = play, on1 = on && !down && rig.view === 'third' && alive(m) && (m.aware || idle < 3) && looked > 0.9 && far(m) < 7.5; let want = 0;
      if (on1) { const d = wrap(yawTo(m) - rig.yaw), a = Math.abs(d), side = a > 2.6 && spin ? Math.sign(spin) : Math.sign(d), over = a - (Math.abs(spin) > 0.02 ? LOCK.aside : LOCK.start); const away = moving && a > 1.9 ? Math.abs(wrap(player.heading - Math.PI - yawTo(m))) < 0.9 ? 0.6 : 0 : moving ? 0.7 : 1; if (over > 0) want = side * Math.min(LOCK.swing * away, over * 2); else if (a < LOCK.beside && far(m) < 2.6 && !moving) want = -Math.sign(d || 1) * Math.min(0.5, (LOCK.beside + 0.06 - a) * 3); want *= clamp((looked - 0.9) / 1.2, 0, 1); }
      spin += (want - spin) * (1 - Math.exp(-dt * (looked < 0.35 ? 30 : 5))); if (Math.abs(spin) < 0.005) spin = 0; if (looked > 0.35) rig.yaw += spin * dt;
    },
    update(dt, camera, real) {
      turnOf(); strong.update(dt, mobs, twin.world === 'magic' && !twin.switching, on && !down, !keeper?.awake && !taken);
      if (health > most()) health = most();
      if (bag) markers.update(bag, on, real);
      if (on && !down) keeper?.frame?.(real, camera, rig, (x, z) => stage.world.free(x, z));
      lying = down ? Math.min(1, lying + real / 0.7) : Math.max(0, lying - real / 1.3); const flat = lying * lying * (3 - 2 * lying), o = player.character.object; o.rotation.order = 'YXZ'; o.rotation.x = -1.45 * flat; o.position.y = land.at(player.pos.x, player.pos.z) + 0.13 * flat;
      const first = rig.view === 'first' && rig.blend < 0.5; feet.set(player.pos.x, land.at(player.pos.x, player.pos.z), player.pos.z);
      if (on) {
        idle += real; calm += real; for (const k in cools) cools[k] = Math.max(0, cools[k] - dt); comboT = Math.max(0, comboT - dt); queued = Math.max(0, queued - real);
        if (swing) { swing.t += dt; if (!swing.done && swing.t >= swing.hitAt) { swing.done = true; blow(swing); } if (swing && swing.t >= swing.end) { swing = null; if (queued > 0 && !down) { queued = 0; begin(); } } }
        now += dt; hopT += dt; salve = Math.max(0, salve - dt); focus(); if (target && tool.form !== 'sword' && far(target) < 4.5) { idle = 0; tool.become('sword', { need: 'fight' }); } else if (!api.plain && !target && idle > 6 && tool.form !== 'lump' && !tool.busy) tool.become('lump');
        if (!down) { if (venom > 0) { venom = Math.max(0, venom - dt); health -= HERO.venomRate * dt; if (health <= 0) fall(); } else if (calm > by('mending', 'after', HERO.regenAfter)) health = Math.min(most(), health + by('mending', 'regen', HERO.regen) * dt * (1 + bonus('regen'))); } else down += real;
        const tier = skills.tier(TUNE.tiers); if (tier !== tool.tier) tool.setTier(tier);
      }
      hold.pose(dt, { armed: on && !down, heading: player.heading, first, camera, bend: api.bend || 0 }); tool.object.visible = on && !down; if (tool.object.visible) { tool.object.updateMatrixWorld(true); tool.update(dt); tool.tip(hand); if (first) hand.lerp(w.setFromMatrixPosition(tool.object.matrixWorld), 0.6); }
      // arm's length: nobody can stand inside a creature and see only fur
      if (on && !down) both(k => k.before()); if (on) for (const m of mobs.list) { if (!alive(m)) continue; const d = far(m), gap = m.tame ? m.radius + 0.3 : roomFor(m); if (d < gap && d > 0.01) { const k = (gap - d) / d * Math.min(1, dt * 9); stage.world.move(player.pos, (player.pos.x - m.x) * k, (player.pos.z - m.z) * k); } }
      Object.assign(P, { x: player.pos.x, z: player.pos.z, safe: !on || !!down || hopT < HOP.safe, hidden: false, quiet: by('beastlore', 'notice', 1) }); { const y = facing(); P.face.x = -Math.sin(y); P.face.z = -Math.cos(y); } mobs.update(dt, P, camera); both(k => k.update(dt, { here: on, safe: P.safe }, camera)); if (on) view(real); marks.height = stage.place.roomAt(P.x, P.z) === 'yard' ? 0.13 : 0; marks.update(on && !down ? mobs.list.some(m => m.foe) ? mobs.list.filter(m => !m.foe) : mobs.list : NOBODY, dt); spells.update(dt); if (!land.flat) fx.setFloor(feet.y); fx.update(real);
      ring.visible = on && alive(target) && !down; if (ring.visible) { const k = target.radius * 2.1 + 0.12; ring.position.set(target.x, land.at(target.x, target.z) + (land.flat ? 0.02 : 0.05), target.z); ring.scale.set(k, 1, k); ring.rotation.y += real * 0.9; ring.material.opacity = chosen ? 0.95 : 0.5; }
    },
    shake(camera) { const s = fx.shake; if (on && (s.amount || s.x || s.y)) { camera.translateX(s.x); camera.translateY(s.y); camera.rotateZ(s.roll); } if (on) keeper?.shake(camera); if (lying) { const e = lying * lying * (3 - 2 * lying); if (rig.view === 'first') { camera.position.y -= e * 1.15; camera.rotateZ(e * 0.55); camera.rotateX(-e * 0.1); } } camera.updateMatrixWorld(); },
    bend: 0,
    // crew(): somebody else fills the place, js/game/happen.js. Asking brings them, so it is asked once on arriving; spared(id): a spell does this thing no harm
    crew: null, spared: null,
    // even(): fire, frost and steel are all the same just now
    even: null,
  };
  function fall() { if (down) return; keeper?.giveUp(); health = 0; down = 0.001; swing = null; target = null; tell('down'); }
  function hurt(i) {
    if (!on || down) return; if (hopT < HOP.safe) { if (i.shot !== 'puddle') guard(i.mob, i.amount * E.hop); tell('dodged', i.mob); return; } if (bonus('dodge') && Math.random() < bonus('dodge') && i.amount > 0 && i.shot !== 'puddle') { tell('dodged', i.mob); return; } const d = i.dir; let n = i.amount * F.taken(L) * (1 - bonus('armour')); calm = 0;
    if (bonus('thorns') && n > 0 && i.mob) {
      const back = i.amount * bonus('thorns'), to = { x: -d.x, z: -d.z };
      if (i.mob.rival) {
        if (keeper?.awake && keeper.mob === i.mob) {
          const reflected = keeper.boss.hit(back, to);
          // A reflected finishing blow must still award the boss drop and victory XP.
          if (reflected?.beaten) landed({ mob: i.mob, dealt: back, dir: to, defeated: true }, 'warding');
        }
      } else if (alive(i.mob)) landed(mobs.hit(i.mob, back, to), 'warding');
    }
    if (shield?.left > 0) { const k = Math.min(n, shield.left); shield.left -= k; n -= k; spells.strike(shield.cast, -d.x, 0.2, -d.z); guard(i.mob, k * E.shield); if (shield.left <= 0 && shield.cast) spells.release(shield.cast); tell('shielded', i); if (n <= 0) { fx.jolt(0.12); return; } }
    if (i.push) player.push(d.x * i.push * by('warding', 'pushed', HERO.pushed), d.z * i.push * by('warding', 'pushed', HERO.pushed)); if (i.venom && !(salve > 0)) venom = Math.min(8, venom + i.venom * by('warding', 'venom', 1) * (1 - bonus('venom'))); health -= n; if (i.shot !== 'puddle') stop = Math.max(stop, STOP.hurt); fx.jolt(Math.min(0.6, 0.2 + n / 40), d.x * 0.3, -0.2); tell('hurt', { amount: n, dir: d }); if (health <= 0) fall();
  }
  // whom the picture is about: the target, or with the back turned whoever is after the hero, and not somebody new every moment
  const FRAME = { x: 0, z: 0, h: 1, r: 0.3, help: true };
  function view(dt) {
    playT += dt; const third = rig.view === 'third'; if (down) play = null; else if (alive(target)) { if (play !== target) playT = 0; play = target; }
    else if (!alive(play) || !play.aware || far(play) > 8 || playT > 1.2) { let best = null, d0 = 8; for (const m of foes()) { if (!alive(m) || !m.aware || m.foe || m.state === 'return' || m.state === 'arrive') continue; const d = far(m) - (m === play ? 1 : 0); if (d < d0) { d0 = d; best = m; } } play = best; playT = 0; }
    const low = third && rig.camera.aspect > 1, m = third ? play : alive(target) && !down && far(target) < 7 ? target : null; if (!m) { rig.frame(null); return; } FRAME.x = m.x; FRAME.z = m.z; FRAME.h = tall(m); FRAME.r = m.radius; FRAME.help = !!m.aware || idle < 3 || third && api.engaged; FRAME.also = third ? foes().filter(o => o !== m && alive(o) && o.aware && !o.foe && o.state !== 'return' && o.state !== 'arrive' && far(o) < (low ? 5 : 3)).sort((a, b) => far(a) - far(b))[0] : null; rig.frame(FRAME);
  }
  function visibleFromPlayer(m) { return mobs.brain.nav.sees(player.pos.x, player.pos.z, m.x, m.z, r => !!(r.tag && (twin.sim.get(r.tag) || r.tag === 'npc' || r.tag === 'hedge'))); }
  // Even a manually selected foe must still be in the forward half at cast time.
  function spellTarget() {
    const yaw = facing();
    let best = null, score = Infinity;
    for (const m of foes()) {
      if (!alive(m) || m.tame || m.state === 'arrive') continue;
      const d = far(m), angle = Math.abs(wrap(yawTo(m) - yaw));
      if (angle > Math.PI / 2 || d > (m === target ? LOCK.keep : LOCK.far) || !visibleFromPlayer(m)) continue;
      if (m === target) return m;
      const value = angle + d * 0.16;
      if (value < score) { best = m; score = value; }
    }
    return best;
  }
  function focus() {
    if (down) { target = null; return; } if (chosen && alive(target) && far(target) < LOCK.keep) return; chosen = false; const yaw = facing(), cone = rig.view === 'first' ? LOCK.first : LOCK.third; let best = null, s0 = 9;
    for (const m of foes()) { if (!alive(m) || m.tame || m.state === 'arrive') continue; const d = far(m), a = Math.abs(wrap(yawTo(m) - yaw)); if (d > LOCK.far || a > cone && d > 1.1 || !visibleFromPlayer(m)) continue; const s = a + d * 0.16 - (m === target ? 0.35 : 0) - (m.aware ? 0.25 : 0); if (s < s0) { s0 = s; best = m; } }
    if (best !== target) { target = best; tell('target', best); }
  }
  return api;
}
// four arcs round the feet, flat on the floor
function ringShape() { const p = [], ix = []; for (let k = 0; k < 4; k++) for (let i = 0; i <= 8; i++) { const a = k * Math.PI / 2 + i / 8 * 1.15, t = 0.05 * Math.sin(i / 8 * Math.PI) + 0.012; p.push(Math.cos(a) * (0.5 - t), 0, Math.sin(a) * (0.5 - t), Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5); if (i < 8) { const o = (k * 9 + i) * 2; ix.push(o, o + 1, o + 3, o, o + 3, o + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g; }

// One transparent draw for all the current zone's drops. A diamond above a soft pool of light.
function createLootLights() {
  const group = new THREE.Group(), time = { value: 0 };
  let version = -1, lights;
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { time },
    vertexShader: `
      attribute vec3 tint;
      varying vec3 hue;
      varying vec2 st;
      void main(){
        hue=tint; st=uv;
        vec4 p=modelViewMatrix*vec4(position,1.);
        p.xy+=(uv-.5)*vec2(.8,.85);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `
      uniform float time;
      varying vec3 hue;
      varying vec2 st;
      void main(){
        float pulse=.5+.5*sin(time*3.);
        vec2 p=st-vec2(.5,.44+.045*pulse);
        float gem=abs(p.x)*1.45+abs(p.y);
        float glow=exp(-length(p)*8.)*(.6+.4*pulse);
        float pool=exp(-length((st-vec2(.5,.14))*vec2(7.,20.)));
        float edge=1.-smoothstep(.009,.022,abs(gem-.135));
        float core=1.-smoothstep(.0,.08,gem);
        gl_FragColor=vec4(mix(hue,vec3(1.),core),min(1.,edge+core+glow+.9*pool));
        #include <colorspace_fragment>
      }`
  });
  return { group, update(bag, on, dt) {
    group.visible = on; if (!on) return;
    time.value += dt;
    if (version === bag.version) return;
    version = bag.version;
    if (lights) { lights.removeFromParent(); lights.geometry.dispose(); lights = null; }
    if (!bag.floor.length) return;
    const g = new THREE.BufferGeometry(), xyz = [], uv = [], rgb = [], ix = [];
    bag.floor.forEach(({id,x,z}, i) => {
      const colour = new THREE.Color(RARITY[ITEMS[id].tier][1]), y = land.at(x,z) + .32, k = i*4;
      for (let j=0; j<4; j++) { xyz.push(x,y,z); rgb.push(colour.r,colour.g,colour.b); uv.push(j%2,j>>1); }
      ix.push(k,k+1,k+2,k+2,k+1,k+3);
    });
    for (const [id,data,size] of [['position',xyz,3],['uv',uv,2],['tint',rgb,3]]) g.setAttribute(id,new THREE.Float32BufferAttribute(data,size));
    g.setIndex(ix); lights = new THREE.Mesh(g,material); lights.frustumCulled = false; group.add(lights);
  }};
}

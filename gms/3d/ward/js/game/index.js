// The game on top of the engine: joins fighting, episodes, tidying, skills, harm and travel, and hands the story one object to work with.
//   game.on(event, f)      sound(name, data) | level | beaten | switch | tidy | travel | xp | mob       game.episode   game.skills   game.harm   game.fight   game.go(place, spawn)
import { land } from '../engine/land.js';
import { createCalm } from './calm.js';
import { createEpisode } from './episode.js';
import { createSkills } from './skills.js';
import { createHarm } from './harm.js';
import { createControls, spellIcon } from './controls.js';
import { createBag, loot, ITEMS } from './bag.js';
import { createShop, use, blocked } from './shop.js';
import { heroLevel } from './level.js';
import { createTips } from './tips.js';
import { createPops } from '../ui/pops.js';
import { rectDistance } from '../mobs/nav.js';
import { SPELL, SPELLS } from '../spells/defs.js';
import { TUNE } from './tuning.js';
import { createAfter } from './after.js';
import { createThin } from './thin.js';
import { createUnlocks } from './unlock.js';
import { createWill } from './will.js';
import { createFaint, wakeUp } from './faint.js';
import { createDire } from './dire.js';
import { createLair } from './lair.js';
import { createHappen } from './happen.js';
import { step, second, tells, known } from './figures.js';
import { nextLine } from './next.js';
import { travelList } from './ways.js';
const MISSED = ['Missed!', 'Nope!', 'Rude!', 'Over there!', 'So close!'], wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

// a way out without words of its own
const LEADS = { home: 'Go home', ward: 'To the hospital' };

export function createGame({ toast, quality, rig, player, input, hud, surface, save, go, quiet = false, story = () => false, after: always = null, ahead, today = null }) {
  const subs = {}, tell = (e, d) => subs[e]?.forEach(f => f(d)), sound = (name, data) => tell('sound', { name, data }), D = save.data, record = { kinds: {}, places: {}, ...D.hero?.beaten };
  const skills = createSkills(D.skills, (s, level) => { if (s.id === 'gathering') bag.refresh(); ui.gain('level', s.name, level); book?.news(s.id); tell('level', { skill: s.id, level }); sound('level', s.id); for (const d of SPELLS) if (d.skill === s.id && d.level === level) ui.gain('learnt', d.name); }), harm = createHarm(D.harm);
  const unlocks = createUnlocks({ data: D, old: !save.isNew, show: (n, shown) => { const i = ui.lock(unlocks.has); if (shown) ui.born(n); if (n === 'tool') fight.plain = false; if (n === 'book' && twin?.world === 'magic') book?.show(true); return i; }, note: t => ui.note(t, true), sound: (n, d) => sound(n, d) });
  const said = {
    hit: r => { sound('hit', r); if (r.dealt >= 0.5) pops.hurt(r.mob, r.dealt, r.heavy || r.defeated, rig.camera, size.w, size.h); }, thing: e => { episode.touched(e.id); sound('smash', e); }, beaten: m => { const l = skills.level, boss = !!m.def?.boss || !!m.prize;
      const find = loot(m.prize ? 'strong' : m.kind, boss, l('gathering'));
      const count = (boss && step(l, 'gathering', 'crown') || Math.random() < second(l)) ? 2 : 1;
      let kept = 0;
      for (let i = 0; i < count; i++) if (bag.add(find)) kept++; else bag.leave(find, 1, m);
      skills.gain('gathering', count === 2 ? 14 : 9);
      if (kept) {
        ui.gain('found', ITEMS[find].name + (kept === 2 ? ' ×2' : ''));
        fight.heal?.(step(l, 'gathering', 'good')); sound('find', { id: find });
      }
      if (kept < count && D.clock - (record.full ?? -1e9) > TUNE.bag.again) {
        record.full = D.clock; ui.note(ITEMS[find].name + ' on the ground. Open Inventory to collect.');
      }
      episode.beat(); if (m.twin) episode.touched(m.twin); sound('beaten', m); tell('beaten', m); }, hurt: i => { ui.hurt(0.35 + i.amount / 40); sound('hurt', i); if (i.venom) tips.say('venom'); unlocks.wound(); if (fight.health < fight.most * 0.6 && unlocks.has('heal_swirl')) tips.say('heal'); }, down: () => { const strong = dire.beaten; if (strong) dire.warned(); ui.release(); sound('down'); tell('down'); game.faint.fell(strong); }, target: m => { if (m) (record.seen ||= {})[m.kind] = 1; }, cast: s => sound('cast', s),
    swing: s => sound('swing', s), tool: d => sound('tool', d), hop: () => sound('hop'), asleep: id => { sound('clang', { id }); tips.say('poke'); }, xp: x => { ui.later(1.7); pops.xp(x.list, x.at, ui.book, rig.camera, size.w, size.h); sound('xp', x); tell('xp', x); },
    shielded: i => sound('shielded', i), dodged: m => { pops.word(MISSED[missed++ % MISSED.length], 'miss', m && { x: m.x, y: land.at(m.x, m.z) + 1.2 * m.size, z: m.z }, rig.camera, size.w, size.h); sound('dodged', m); tips.say('open'); },
    mob: e => { tell('mob', e); if (e.type === 'wind') { if (e.mob.wound) tips.say('mark'); e.mob.wound = true; } if (e.type === 'landed') tips.say('hop'); },
  };
  // the bear of the ring. game.on('say', { who, group, index, text }): every line he speaks, for a voice to be put to it
  said.keeper = e => {
    const foe = !!e.at?.rival, who = e.at?.kind || 'keeper'; sound(who + ':' + e.type, e); tell('keeper', e); lair.on(e);
    if (e.type === 'line') { ui.line((e.at || fight.host.mob).def.name, e.text); tell('say', { who, group: e.when, index: e.index, text: e.text }); }
    if (foe && e.type === 'wind' && e.warning) ui.line('', e.warning, e.seconds, true);
    if (foe) return;
    if (e.type === 'dodge') { pops.word(MISSED[missed++ % MISSED.length], 'miss', { x: e.bear.x, y: land.at(e.bear.x, e.bear.z) + 2.6, z: e.bear.z }, rig.camera, size.w, size.h); tips.say('open'); }
    if (e.type === 'respect') { episode.beat(); skills.gain('will', 60); skills.gain('beastlore', 40); }
    if (e.type === 'gift') gift();
  };
  // given once; with no room for it he keeps it until next time
  function gift() { const had = record.kept ||= {}; if (!had.acorn) { had.acorn = 1; game.found('acorn'); } }
  // fight.js, the book and the sounds are fetched while the player already looks round
  const calm = createCalm(skills); let fight = calm, real = null, book = null, audio = null, person = null;
  const swap = to => { if (fight === to) return; to.health = fight.health; to.plain = !unlocks.has('tool'); fight.slots.forEach((id, i) => to.setSlot(i, id)); fight = to; ui.slots(fight.slots); };
  const episode = createEpisode({ fight: () => fight, rig, player, tell: e => sound(e), fixed: () => thin.fixed, out: () => game.faint.on, stay: () => game.happen.stay(), plain: () => will.plain, early: () => !will.haze, grip: () => will.grip }), thin = createThin({ save, player, rig, fight: () => fight, episode, audio: () => audio, story, quiet, pull: () => will.pull, known: () => will.haze });
  const dire = createDire({ save, skills, player, fight: () => fight, say: (...a) => game.remark(...a), free: () => !ui.under && !story() && !game.talking?.() && !fight.keeper?.awake });
  const cast = i => unlocks.button(i) && fight.cast(i);
  const ui = createControls({ toast, hud, look: (x, y) => input().addLook(x, y), on: { attack: () => fight.attack(), cast, will: x => x === 'tap' ? will.tap() : will.press(x), hold: grip, use: () => out(), aside: () => out(side), more: () => elsewhere(), choosing: () => input()?.releaseAll(), learnt: () => SPELLS.filter(d => skills.can(d) && unlocks.spell(d.id)).map(d => d.id), slot: (i, id) => { tips.told.slot = 1; fight.setSlot(i, id); ui.slots(fight.slots); } } });
  const will = createWill({ save, skills, episode, thin, player, fight: () => fight, ui, story, sound, book: () => book, talking: () => !!game.talking?.(), waiting: () => game.after.waiting });
  const lair = createLair({ data: D, hud, fight: () => fight, player, hero: () => fighter(), tell: id => tell('today', id), busy: () => ui.speaking || story() || !!game.talking?.() });
  const bag = createBag(D.hero?.bag, skills), shop = createShop({ data: D, bag, hero: () => heroLevel(skills.level) }); let paused = false;
  const pops = createPops(hud), tips = createTips(t => ui.note(t), D.hero?.told, () => ui.waiting > 0), size = { w: 1, h: 1 }; let missed = 0, latch = 0;
  let stage = null, twin = null, npcs = null, off = [], holding = false, offer = null, side = null, tidy = null, rest = 0, row = 0, extras = 0, lookT = 9, waking = 0, doing = 0, busy = false, tapped = null, zoom = null;
  ui.lock(unlocks.has); if (D.hero?.slots) D.hero.slots.forEach((id, i) => fight.setSlot(i, id)); if (D.hero?.health) fight.health = D.hero.health; ui.slots(fight.slots);
  save.part(d => { d.skills = skills.toJSON(); d.harm = harm.toJSON(); d.hero = { health: fight.health, slots: [...fight.slots], beaten: record, told: tips.told, bag: bag.toJSON() }; if (stage) { d.place = stage.place.id; d.world = twin.switching ? 'real' : twin.world; d.at = { x: +player.pos.x.toFixed(3), z: +player.pos.z.toFixed(3), yaw: +rig.yaw.toFixed(3), view: rig.view }; } });

  function magic(yes) { ui.magic(yes); book?.show(yes && unlocks.has('book')); ui.offer(null); ui.aside(null); offer = side = null; tidy = null; holding = false; player.pace = yes ? TUNE.pace : 1; pops.clear(); if (yes) { bag.full = !!bag.goods.flask; unlocks.give('book', { quiet: true }); book?.show(true); dire.visit(stage.place.id); fight.plain = !unlocks.has('tool'); fight.start(); extras = 0; if (!story()) unlocks.visit(); } else fight.stop(); if (yes) zoom = rig.zoom > TUNE.zoom ? { back: rig.zoom, to: TUNE.zoom, at: rig.zoom, tilt: TUNE.tilt, lean: rig.tilt } : null; else if (zoom) { zoom.to = zoom.back; zoom.tilt = zoom.lean; zoom.free = false; } }
  // one way out, or several to choose from
  function out(from = offer) {
    if (from?.mend) return mend(from.mend);
    if (from?.lockedOnly) return elsewhere(from);
    const l = from?.doors;
    if (!l) return;
    if (l.length === 1) return leave(l[0]);
    if (from.more) return elsewhere(from);
    ui.ways(l.map(d => d.way || d.text), i => leave(l[i]));
  }
  function elsewhere(from = offer?.doors ? offer : side) {
    if (!from?.more && !from?.lockedOnly) return;
    const choices = travelList(D, stage.place.id, from.doors || [], from.barred, from.trips);
    ui.ways(choices, i => { if (!choices[i].locked) leave(choices[i]); });
  }
  // stairs and hoists lead to another floor of the same place: a moment of dark, no loading
  async function climb(door) {
    if (busy) return; const s = stage, to = s.place.spawns[door.at], pause = n => new Promise(r => setTimeout(r, n)); busy = true; ui.release(); ui.offer(null); ui.aside(null); offer = side = null; player.hold = true; player.autorun = false; ui.dark(1, 0.35); sound(door.lift ? 'lift' : 'stairs'); tell('climb', door.at);
    try { await pause(door.lift ? 1500 : 850); if (stage !== s) return; player.teleport(to.x, to.z); rig.yaw = to.yaw; rig.pitch = 0; player.face?.(to.yaw); rig.snap?.(); if (twin.world === 'magic' && !twin.switching && fight.active && !fight.down) fight.populate(thin.fixed); save.write(); await pause(180); } finally { busy = false; player.hold = false; if (stage === s) ui.dark(0, 0.55); }
  }
  // Several floors in one place: nobody comes from another one. js/mobs would put everybody into the largest connected piece, here it has to be the hero's
  const nearSpot = nav => (x, z, R) => { const L = stage.place.storey; if (L(x, z) !== L(player.pos.x, player.pos.z)) return nav.nearestFree(x, z, R); const ok = nav.reach(player.pos.x, player.pos.z, 0.3), good = (a, b) => nav.room(a, b) >= R && ok(a, b); if (good(x, z)) return { x, z }; for (let r = 0.2; r < 5; r += 0.2) for (let i = 0, n = Math.ceil(r * 14); i < n; i++) { const a = x + Math.sin(i / n * 6.2832) * r, b = z + Math.cos(i / n * 6.2832) * r; if (good(a, b)) return { x: a, z: b }; } return null; };
  const indoors = f => { const populate = f.populate; f.populate = o => { const L = stage?.place.storey, nav = f.mobs?.brain.nav; if (L && nav && !nav.floors) { nav.floors = true; nav.openSpot = nearSpot(nav); } populate(o); if (!L) return; const h = L(player.pos.x, player.pos.z); for (const m of [...f.mobs.list]) if (L(m.x, m.z) !== h) { if (m.twin) twin.veil(m.twin, false); f.mobs.remove(m); } }; return f; };
  async function leave(door) { if (door.climb) return climb(door); if (busy) return; busy = true; ui.release(); ui.offer(null); ui.aside(null); offer = side = null; sound('door'); try { return await go(door.to, door.at); } finally { busy = false; } }

  // ---- putting things right by hand, in reality only
  // asked every frame at a door, worked out once

  // two rooms with a wall between them; regions of open land have none
  const apart = (a, b) => a !== b && !(stage.place.rooms[a]?.open && stage.place.rooms[b]?.open);
  // what lies there and can be put right from (x, z). Things on a wall between two rooms count for both
  const within = (e, x, z, room = stage.place.roomAt(x, z)) => { if (!e.step || e.state === 'away' || Math.abs(e.x - x) > 4 || Math.abs(e.z - z) > 4) return null; const q = twin.sim.rectsOf(e), d = q.length ? Math.min(...q.map(r => rectDistance(r, x, z)), Math.hypot(e.x - x, e.z - z)) : Math.hypot(e.x - x, e.z - z) - 0.55; if (d > (TUNE.tidy.behind.includes(e.id) ? TUNE.tidy.long : TUNE.tidy.reach)) return null; const own = stage.place.roomAt(e.x, e.z); return own && apart(own, room) && ![[0.45, 0], [-0.45, 0], [0, 0.45], [0, -0.45]].some(o => !apart(stage.place.roomAt(e.x + o[0], e.z + o[1]), room)) ? null : d; };
  // on: in the middle of it, when the next one may also lie behind
  function mess(on) {
    let best = null, s0 = 9; const p = player.pos, yaw = rig.view === 'first' ? rig.yaw : player.heading - Math.PI, room = stage.place.roomAt(p.x, p.z);
    for (const e of twin.sim.list()) { if (!e.step) continue; const d = within(e, p.x, p.z, room); if (d === null) continue; const a = Math.abs(wrap(Math.atan2(p.x - e.x, p.z - e.z) - yaw)); if (!on && a > 1.7 && d > 0.3) continue; const s = Math.max(0, d) + a * 0.7 - (tidy?.id === e.id ? 3 : 0); if (s < s0) { s0 = s; best = e; } } return best;
  }
  // Daylight repairs are a separate tap outside arm's reach. Never take over a door,
  // a chore or a conversation. Check sight again on release, including floor changes.
  const daylight = TUNE.dayMend, repairSpell = SPELL.mend_object;
  function sees(a, b, self = null) {
    const place = stage.place;
    if (place.storey && place.storey(a.x, a.z) !== place.storey(b.x, b.z)) return false;
    if (apart(place.roomAt(a.x, a.z), place.roomAt(b.x, b.z))) return false;
    // Segment against each oriented collision box. Ignore the witness and the
    // target itself. A single pass also catches walls thinner than a step.
    const dx = (b.x - a.x) / 2, dz = (b.z - a.z) / 2;
    for (const r of stage.world.rects) {
      if (r === self || r.tag === b.id || r.low || !r.hw || !r.hd) continue;
      const x = a.x + dx - r.x, z = a.z + dz - r.z;
      if (Math.abs(x) > Math.abs(dx) + r.hw + r.hd || Math.abs(z) > Math.abs(dz) + r.hw + r.hd) continue;
      const u = dx * r.c - dz * r.s, v = dx * r.s + dz * r.c;
      if (Math.abs(x*r.c - z*r.s) <= r.hw + Math.abs(u) &&
          Math.abs(x*r.s + z*r.c) <= r.hd + Math.abs(v) &&
          Math.abs(x*dz - z*dx) <= r.hw*Math.abs(v) + r.hd*Math.abs(u)) return false;
    }
    return true;
  }
  function distantRepair() {
    if (!stage || busy || paused || story() || twin.switching || twin.world !== 'real' || player.hold ||
        holding || game.faint.on || game.after.busy || game.talking?.() || D.clock < (D.mendReady || 0)) return null;
    const level = Math.round(heroLevel(skills.level)*100)/100;
    if (!D.pages?.[daylight.page]) return null;
    const p = player.pos, yaw = rig.view === 'first' ? rig.yaw : player.heading - Math.PI;
    let target = null, best = Infinity;
    for (const e of twin.sim.list()) {
      if (!e.step || e.state === 'away') continue;
      const dx = p.x-e.x, dz = p.z-e.z, d = Math.hypot(dx,dz);
      if (d > daylight.range || d <= TUNE.tidy.reach) continue;
      const angle = Math.abs(wrap(Math.atan2(dx,dz)-yaw)), score = angle*3 + d;
      if (angle < .65 && score < best && sees(p,e)) { best = score; target = e; }
    }
    if (!target) return null;
    const locked = level < daylight.level || !skills.can(repairSpell);
    return { text: locked ? 'Mend?' : 'Mend', icon: locked ? 'lock' : 'mend', locked, mend: target.id };
  }
  function mend(id) {
    const current = distantRepair();
    if (current?.mend !== id) return;
    if (current.locked) return ui.glimpse(`I can feel how it fits together. To mend it from here I need character level ${daylight.level} and Mending ${repairSpell.level}.`);
    const e = twin.sim.get(id), at = { x:e.x, z:e.z, y:land.at(e.x,e.z)+.65 };
    const crowd = game.after.crowd;
    const witness = !ui.speaking && !crowd?.busy && D.clock >= (D.mendRemark || 0) && crowd?.list.find(n => {
      if (!n.label || !n.o?.visible || n.taken || n.talk > 0) return false;
      const p = n.def, dx = at.x-p.x, dz = at.z-p.z, d = Math.hypot(dx,dz);
      return d < 6 && dx*Math.sin(n.o.rotation.y)+dz*Math.cos(n.o.rotation.y) > d*.25 && sees(p, e, n.rect);
    });
    if (!twin.repair(id,'player')) return ui.glimpse('Something is in the way.');
    D.mendReady = D.clock + daylight.cooldown;
    skills.gain('mending', TUNE.teach.tidy * e.max / 40);
    sound('cast', { id: repairSpell.id });
    pops.mend(at,rig.camera,size.w,size.h);
    tell('tidy',id); episode.lull(); tidied = 0;
    if (witness && crowd.sawRepair(witness)) D.mendRemark = D.clock + 60;
    save.write();
  }
  // Store one use of each spell in daylight. The normal spell engine owns the
  // effect, cooldown and XP. A blocked or failed cast leaves the use intact.
  const prepared = D.prepared ||= {};
  const dayLevel = () => Math.round(heroLevel(skills.level) * 100) / 100;
  function canPrepare(id) {
    return Object.hasOwn(TUNE.daySpells, id) && dayLevel() >= TUNE.daySpells[id].level &&
      unlocks.spell(id) && skills.can(SPELL[id]);
  }
  function prepare(id) {
    if (!book?.isOpen || twin?.world !== 'real' || twin.switching || busy || story() || !canPrepare(id)) return false;
    if (prepared[id]) delete prepared[id]; else prepared[id] = true;
    save.write();
    return true;
  }
  function releasePrepared() {
    if (!(prepared.heal_swirl || prepared.bubble_shield) || fight.down || !fight.active || story()) return;
    const heal = prepared.heal_swirl && fight.health <= fight.most * TUNE.daySpells.heal_swirl.fraction;
    const shield = prepared.bubble_shield && !fight.shield && fight.engaged;
    const id = heal && !fight.blocked('heal_swirl') ? 'heal_swirl' : shield ? 'bubble_shield' : null;
    if (!id || fight.blocked(id) || !canPrepare(id) || !fight.cast(id)) return;
    delete prepared[id];
    save.write();
    ui.glimpse('Prepared spell · ' + SPELL[id].name);
  }
  // a tap finishes one thing by itself, a held finger goes on with whatever is in reach. kept: let go after a tap
  let gripped = null;      // what the thumb went down for: it does not run on into something else
  function grip(on, kept) { if (on) { if (!holding) gripped = offer?.text; holding = true; latch = kept ? 1 : 0; } else if (tidy && offer?.id) latch = 1; else { holding = false; latch = 0; } }
  const work = e => step(skills.level, 'mending', 'hands', 1) * TUNE.tidy.hold[e.step] * (e.max < TUNE.tidy.heavy[0] ? 0.7 : e.max > TUNE.tidy.heavy[1] ? 1.3 : 1);
  function putRight(dt, e, p) {
    if (rest > 0) { rest -= dt; return; }
    if (tidy?.id !== e.id) { tidy = { id: e.id, t: 0, need: work(e), tries: 0 }; sound('tidy', { id: e.id }); } tidy.t += dt; player.autorun = false; player.aim(Math.atan2(p.x - e.x, p.z - e.z), 0.25); if (tidy.t < tidy.need) return;
    // somebody stands where it belongs: they get a moment to step aside, the hero is moved at once
    if (!twin.repair(e.id, 'player', tidy.tries > 2 || Math.hypot(p.x - e.home.x, p.z - e.home.z) < 1.4)) { if (tidy.tries++ > 6) { tidy = null; holding = false; latch = 0; } else tidy.t = tidy.need - 0.2; return; }
    skills.gain('mending', TUNE.teach.tidy * e.max / 40); sound('tidy:done', { id: e.id, n: row++ }); tell('tidy', e.id); episode.lull(); try { navigator.vibrate?.(12); } catch { /* not here */ } tidy = null; rest = TUNE.tidy.next; tidied = 0; if (latch) { holding = false; latch = 0; }
  }
  // somebody else keeps the place tonight: he is exchanged while the hero is in the other world and nobody can see it
  let tools = null, evening = 1, exchanging = false;
  function exchange() { const s = stage, k = fight.keeper; if (exchanging || !tools || fight !== real || !k || !s.place.tonight || twin.world !== 'real' || twin.switching || s.place.tonight(D) === k.mob.kind) return; exchanging = true; fight.raise(...tools).catch(e => console.warn('ward: the other keeper', e)).finally(() => { exchanging = false; }); }
  let tidied = 9, greeted = false; const fighter = () => Math.max(...['striking', 'embercraft', 'frostcraft'].map(skills.level)), challenger = () => fighter() >= TUNE.keeper.challenge;
  // hold to wake somebody: a tap is not enough
  function rouse(dt, o, f) { if (holding && !latch && offer?.wake === o.wake) { waking += dt; if (waking >= TUNE.wake.hold) { waking = 0; holding = false; offer = null; ui.offer(null); f(); return; } } else { waking = 0; if (latch) { holding = false; latch = 0; if (!ui.waiting) ui.note('Hold it down for a moment'); } } offer = o; ui.offer({ ...o, k: waking / TUNE.wake.hold }); }
  // the eyes go down to what the hands are busy with
  function lookDown(dt, at) { const p = player.pos, d = Math.hypot(at.x - p.x, at.z - p.z); if (rig.view !== 'first' || lookT < 0.4 || d < 0.15) return; const k = 1 - Math.exp(-dt * 5); rig.yaw += wrap(Math.atan2(p.x - at.x, p.z - at.z) - rig.yaw) * k; rig.pitch += (Math.max(-0.95, -Math.atan2(1.4 + land.at(p.x, p.z) - land.at(at.x, at.z), d)) - rig.pitch) * k; }
  function chores(dt) {
    // a tap keeps going by itself until the stick is pushed anew
    if (!holding) latch = 0; else if (latch) { const m = input().movement(), push = Math.hypot(m.x, m.y ?? 0); if (latch === 1) { if (push < 0.2) latch = 2; } else if (push > 0.4) { latch = 0; holding = false; } }
    tidied += dt; if (tidied > 4) row = 0; const p = player.pos, real = twin.world === 'real', e = real ? mess(holding || tidied < 0.6) : null;
    if (!real && !fight.engaged && !fight.down && !game.happen.peace() && !game.happen.offer(p)?.top) {
      const s = fight.sleepers.find(q => { const t = twin.sim.get(q.twin); return t && t.step < 3 && Math.hypot(t.x - p.x, t.z - p.z) < TUNE.wake.reach + 2; }), t = s && twin.sim.get(s.twin), k = fight.keeper; if (s) tips.say('king');
      if (s && Math.hypot(t.x - p.x, t.z - p.z) < TUNE.wake.reach) return rouse(dt, { text: 'Wake him', hold: true, wake: s.twin }, () => { sound('wake', s); fight.wake(s.twin); });
      const h = fight.host; if (h?.asleep && !h.rival && !challenger()) { const d = Math.hypot(h.mob.x - p.x, h.mob.z - p.z); if (d > TUNE.keeper.near + 3) greeted = false; else if (d < TUNE.keeper.near && !greeted) { greeted = true; tell('keeper', { type: 'talk', what: 'talk', level: fighter(), need: TUNE.keeper.challenge }); } }
      if (k?.asleep && k.near(p) && (k.rival || challenger())) return rouse(dt, { text: k.offer || 'Wake him', hold: true, wake: 'keeper', keeper: true, foe: k.rival }, () => { if (heroLevel(skills.level) < (k.least || 0)) { k.doze(); return; } if (!k.rival || k.solo) { for (const m of [...fight.mobs.list]) if (!k.guests || !m.guest) { if (m.twin) twin.veil(m.twin, false); if (k.guests) fight.mobs.remove(m); } if (!k.guests) fight.mobs.clear(); } k.wake(); if (!k.rival) { const x = p.x - k.mob.x, z = p.z - k.mob.z, d = Math.hypot(x, z) || 1, back = Math.max(0, TUNE.keeper.room - d); player.push(x / d * back, z / d * back); } });
    }
    // what a happening asks for comes before mess lying next to it; a thumb that is already at work goes on
    const ask = fight.engaged || fight.down || holding && !offer?.first && !offer?.low ? null : game.happen.offer(p), first = ask?.low ? null : ask;
    waking = 0;
    let way = null;
    if (!fight.engaged && !fight.down) {
      const place = stage.place, doors = [], barred = [];
      const preview = real && !game.after.kept && !story();
      const near = d => d.to && d.at && Math.hypot(d.x - p.x, d.z - p.z) < TUNE.door;
      for (const d of place.doors) if (near(d)) {
        if (!game.after.bars(d)) doors.push(d);
        else if (preview) barred.push(d);
      }
      if (preview && place.storyLocks) for (const d of place.storyLocks) if (near(d)) barred.push(d);
      if (doors.length) {
        const door = doors[0], trips = preview && !door.climb && !place.sealed;
        way = { text: doors.length > 1 ? 'Go out' : door.text || door.way || LEADS[door.to] || 'Leave',
          door, doors, barred, trips, more: trips || !!barred.length };
      } else if (barred.length) {
        way = { text: 'Locked', icon: 'lock', lockedOnly: true, barred };
      }
    }
    // a door waits a moment after the last thing was put right: the thumb may still be tapping
    offer = e ? { text: 'Tidy up', hold: true, id: e.id } : way && tidied > TUNE.tidy.door ? way : null; side = e ? way : null; ui.aside(side);
    // something of the place itself to do: js/places/unit/folk.js
    if ((first || !offer || offer.lockedOnly) && !fight.engaged && !fight.down) { const o = first || real && stage.folk?.offer?.(p) || ask || game.happen.offer(p); if (o) { tidy = null; if (holding && gripped !== o.text) holding = false; if (holding) { player.autorun = false; if (o.at) player.aim(Math.atan2(p.x - o.at.x, p.z - o.at.z), 0.25); if (o.at && o.bend) lookDown(dt, o.at); if ((doing += dt) >= o.need) { doing = 0; holding = false; fight.bend = 0; ui.offer(null); o.done(); return; } } else doing = 0; fight.bend = o.bend && holding ? 1 : 0; offer = { text: o.text, hold: true, icon: o.icon, first: o === first, low: !!o.low }; ui.offer({ ...offer, k: doing / o.need }); return; } }
    if (!offer && real && !fight.down) offer = distantRepair();
    doing = 0; if (e && holding) putRight(dt, e, p); else { tidy = null; rest = 0; if (!e && holding && tidied > 0.6) { holding = false; latch = 0; } }
    fight.bend = e && holding ? 1 : 0; ui.offer(offer && { ...offer, k: tidy ? Math.min(1, tidy.t / tidy.need) : 0 });
  }
  // buttons come one at a time, and none while a scene is played, unless the scene speaks of it
  function news(dt) {
    const k = document.documentElement.dataset; if (k.known === 'spell' || k.teach === 'spell') unlocks.give('spark_bolt', { quiet: true }); if (twin.world !== 'magic' || twin.switching || !fight.active || fight.down || story()) return;
    const n = unlocks.need(dt, { place: stage.place.id, beat: beatenHere, hp: fight.health / fight.most, engaged: fight.engaged, level: Math.max(...['striking', 'shaping', 'warding', 'beastlore'].map(i => skills.level(i))), ember: skills.level('embercraft'), shaping: skills.level('shaping') }); if (n) unlocks.give(n);
    // nobody about and nothing else to read: the book, then once how a spell gets on to a button
    quietly = fight.engaged || ui.busy ? 0 : quietly + dt; if (quietly < 0.8 || !unlocks.has('book') || tips.say('book') || tips.told.slot) return; const id = SPELLS.findLast(d => d.level > 1 && skills.can(d) && unlocks.spell(d.id) && !fight.slots.includes(d.id)), i = !id ? -1 : [fight.slots.findIndex((s, k) => unlocks.button(k) && SPELLS.find(d => d.id === s).skill === id.skill), 0, 1, 2, 3].find(k => k >= 0 && unlocks.button(k)) ?? -1; if (i >= 0 && tips.say('slot')) ui.teach(i);
  }
  // a scene brought the hero over and has left him alone there: somebody turns up. They are gone again when the next scene begins
  function company(dt) {
    if (twin.world !== 'magic' || twin.switching || !fight.active || !fight.mobs) return; if (story()) { if (extras > 5) { fight.mobs.clear(); for (const m of twin.sim.list()) twin.veil(m.id, false); } extras = 0; return; }
    if (extras > 5 || !stage.place.mobs?.length) return; if (fight.mobs.list.some(m => !m.guest)) { extras = 0; return; } if (fight.keeper && !fight.keeper.asleep) extras = 99; if (beatenHere || extras > 5) return; if ((extras += dt) > 5) fight.populate(thin.fixed);
  }
  // whoever can stay longer and walks on finds others
  let from = null; function others() {
    if (!will.has('stay') || twin.world !== 'magic' || twin.switching || !fight.active || !fight.mobs) { from = null; return; } const p = player.pos; if (!from || fight.engaged || fight.mobs.list.some(m => m.up)) { from = { x: p.x, z: p.z }; return; }
    const S = TUNE.ladder.stay; if (!beatenHere || story() || fight.down || fight.keeper?.awake || !episode.auto || episode.over || game.happen.crew() || game.happen.stay() || fight.calm < S.calm || Math.hypot(p.x - from.x, p.z - from.z) < S.on) return; from = null; fight.populate(thin.fixed);
  }
  let beatenHere = 0, quietly = 0, compass = null, asked = false;
  let resumeLook = false;
  async function ensureBook(turn) {
    if (!book) { const { createBook } = await import('../ui/book.js'); await turn?.(); book = createBook({ hud, game, spellIcon, sound: n => sound(n), onOpen: on => {
      if (on && !paused) resumeLook = input()?.looking;
      paused = on; will.press(false); ui.release(); holding = false; input()?.releaseAll();
      hud.classList.toggle('reading', on);
    } }); }
  }
  // Fetch the compass when a step of Will or a new door first needs it.
  function guide(dt, w, h) { if (compass) compass.update(dt, w, h); else if (!asked && will.haze && (twin.open || stage.place.streetMap && (will.has("map") || will.has("sense")))) { asked = true; import('./compass.js').then(m => { compass = m.createCompass({ hud, game, player, rig, story }); if (stage) compass.enter(stage); }); } }

  // a tap chooses whom to fight
  const taps = new Map(); surface.addEventListener('pointerdown', e => { const w = surface.clientWidth, h = surface.clientHeight; taps.set(e.pointerId, { x: e.clientX, y: e.clientY, t: performance.now(), yaw: rig.yaw, pitch: rig.pitch, tilt: rig.tilt, stick: e.pointerType !== 'mouse' && (h > w ? e.clientX < w * 0.5 && e.clientY > h * 0.45 : e.clientX < w * 0.45 && e.clientY > h * 0.22) }); }); surface.addEventListener('pointercancel', e => taps.delete(e.pointerId));
  surface.addEventListener('pointerup', e => { const t = taps.get(e.pointerId); taps.delete(e.pointerId); if (!t || !fight.active) return; const fx = e.clientX - t.x, fy = e.clientY - t.y;
    if (!t.stick && performance.now() - t.t < TUNE.flick.ms && Math.hypot(fx, fy) > TUNE.flick.px) { const side = Math.abs(fx) > Math.abs(fy) * 1.3, done = side ? fight.turnTo(Math.sign(fx)) : fy > Math.abs(fx) * 1.3 && fight.hop(input().movement()); if (done || fy > Math.abs(fx) * 1.3 && !fight.down) { Object.assign(rig, { yaw: t.yaw, pitch: t.pitch, tilt: t.tilt }); input().takeLook(); if (side) sound('target'); } return; }
    if (performance.now() - t.t > 350 || Math.hypot(e.clientX - t.x, e.clientY - t.y) > 12) return; const m = fight.pick(e.clientX, e.clientY, surface.getBoundingClientRect(), rig.camera); if (m) { fight.choose(m); tapped = e; } });
  const KEYS = { Space: () => fight.attack(), KeyJ: () => fight.attack(), KeyZ: () => unlocks.has('bubble_shield') && fight.cast('bubble_shield'), Digit1: () => cast(0), Digit2: () => cast(1), Digit3: () => cast(2), Digit4: () => cast(3), KeyQ: () => fight.turnTo(-1), KeyX: () => fight.turnTo(1), KeyC: () => fight.hop(input().movement()) };
  addEventListener('keydown', e => { if (paused || e.metaKey || e.ctrlKey || e.altKey || !document.getElementById('panel').hidden || e.target.isContentEditable || e.target.closest?.('input, textarea, select') || e.code === 'Space' && e.target.closest?.('button')) return; if (e.code === 'KeyE' && !e.repeat) { if (offer?.hold) { grip(true); keyAt = performance.now(); } else out(); } if (e.code === 'KeyF' && !e.repeat && side) out(side); if (e.code === 'KeyG' && !e.repeat) will.tap();
    if (e.code === 'KeyY' && !e.repeat && !document.getElementById('bMore').hidden) elsewhere();
    if (fight.active && !paused && KEYS[e.code]) { e.preventDefault(); KEYS[e.code](); } }); addEventListener('blur', () => will.press(false)); addEventListener('keyup', e => { if (e.code === 'KeyG') will.press(false); if (e.code === 'KeyE' && holding) { if (performance.now() - keyAt < 400) grip(true, true); else grip(false); } });

  const setSlot = (i, id) => { tips.told.slot = 1; if (fight.setSlot(i, id)) ui.slots(fight.slots); };
  let heard = false, keyAt = 0;
  // on arriving, the eyes start on the way back and come round to the way ahead
  let glance = null; function turnRound(dt, looking) { if (looking || input().movement().active) { glance = null; return; } if (!window.__seen) return; glance.t += dt; const k = Math.min(1, Math.max(0, (glance.t - 0.9) / 1.7)); rig.yaw = glance.from + wrap(glance.to - glance.from) * k * k * (3 - 2 * k); if (k === 1) glance = null; }
  // a scene or a spell of tidying leaves the eyes on the floor; walking on brings them up again
  // a scene that ended with a look at the sky lets go of it by itself
  let sky = 0;
  function level(dt) { if (story()) sky = 4; else if ((sky -= dt) < 0 || rig.pitch < 0) sky = 0; if (rig.view === 'first' && twin?.world === 'real' && lookT > 0.8 && !player.hold && !story() && !tidy && (player.speed > 0.6 || sky && rig.pitch > 0) && Math.abs(rig.pitch + 0.05) > (sky ? 0.02 : 0.1)) rig.pitch += (-0.05 - rig.pitch) * (1 - Math.exp(-dt * 1.7)); }
  const game = {
    tell, sound,
    prepare, isPrepared: id => !!prepared[id], canPrepare,
    quality, bag, shop, setSlot, get audio() { return audio; }, parts: { rig, player, input }, get book() { return book; }, get paused() { return paused; },
    get fight() { return fight; }, episode, skills, harm, ui, save, pops, tips, record, lair, tune: TUNE, get stage() { return stage; }, get busy() { return busy; }, get offer() { return offer; }, get doing() { return doing; }, get aside() { return side; }, thin, will,
    // the story hands over a button: see unlock.js for the names; 'all' for tests. unlocked(name): has the hero met it
    unlock: (name, o) => { if (name === 'all') will.met(); return unlocks.give(name, o); }, get compass() { return compass; },
    // where the story goes on, in words for the book
    next: () => stage ? nextLine(D, stage.place.id)?.text || '' : '', unlocked: name => unlocks.has(name), spellKnown: id => unlocks.spell(id), slotKnown: i => unlocks.button(i),
    // may the hero wake the old bear yet; until then game.on('keeper', e => e.type === 'talk') tells whenever he comes near him: { level, need }
    get challenger() { return challenger(); },
    // what was bought at the crate, used from the book; whyNot: '' or why it cannot be used now
    use: id => { const ok = use(id, game); if (ok) { sound('cast', { id: 'heal_swirl' }); save.write(); } return ok; }, whyNot: id => blocked(id, game),
    // whether something broken could be put right from (x, z)
    tidyFrom: (id, x, z) => within(twin.sim.get(id), x, z) !== null,
    on(e, f) { (subs[e] ||= []).push(f); return () => { subs[e].splice(subs[e].indexOf(f), 1); }; }, go: (to, at) => leave({ to, at }), tapUsed: e => tapped === e,
    // somebody of a place says something: a subtitle, and `say` for a voice
    say(who, text, group, index) { if (who === 'gardener' && (twin?.world === 'magic' || group !== 'happen' && group !== 'lost' && ui.speaking)) return; ui.line({ gardener: D.story?.walks?.done?.merv ? 'Merv' : 'Gardener', sergeant: 'Sergeant', constable: 'Constable', desmond: 'Desmond', wren: 'Wren', walter: 'Walter', You: 'You', kit: 'Kit', ines: 'Ines' }[who] || who, text, Math.max(2.6, 1.4 + text.length * 0.06)); tell('say', { who, group, index, text }); },
    // the hero to himself: a subtitle, no voice
    remark(text, group, index) { ui.line('You', text, Math.max(3, 1.6 + text.length * 0.06)); tell('say', { who: 'hero', group, index, text }); },
    // something found that nobody had to be beaten for. There is only one of it: with a full pack it remains in the zone
    found(id) { skills.gain('gathering', 9); if (!bag.add(id)) { bag.leave(id); ui.note(ITEMS[id].name + ' left on the ground'); return false; } ui.note('Found: ' + ITEMS[id].name); sound('find', { id }); return true; },
    async enter(s, body) {
      stage = s; bag.enter(s.place.id, player.pos);
      for (const id of record.owed || []) if (ITEMS[id] && !bag.add(id)) bag.leave(id);
      delete record.owed;
      twin = s.twin; npcs = null; heard = false; if (quiet) { stage.place = { ...stage.place, mobs: [] }; episode.auto = false; }
      s.cast = stage.place.mobs || []; person = body; game.faint.enter(s); episode.enter(s); dire.visit(s.place.id); thin.enter(s); will.enter(s); lair.enter(s); compass?.enter(s); game.after.enter(s); game.happen.enter(s); if (heard) audio.enter(game, s);
      if (s.place.streetMap && unlocks.has('book')) await ensureBook();
      off = [twin.on(ev => { if (ev.type === 'switch') { if (ev.phase === 'start' && ev.to === 'magic') harm.episode(stage.place.id); will.onSwitch(ev); episode.onSwitch(ev); thin.onSwitch(ev); if (ev.phase === 'start') { beatenHere = 0; if (!story()) ui.hush(); } if (ev.phase === 'start' && ev.to === 'real') magic(false); if (ev.phase === 'end') { if (ev.to === 'magic') magic(true); save.write(); } sound('switch:' + ev.phase, ev.to); tell('switch', ev); } if (ev.type === 'hit' || ev.type === 'repair') harm.note(ev, D.clock); if (ev.type === 'repair') thin.mended(ev); }), game.on('say', d => { episode.lull(); will.said(d?.text); }), game.on('beaten', () => { beatenHere++; })];
    },
    body(b) { person = b; }, people(n) { npcs = n; npcs.busy = game.tapUsed; }, keep: () => real ? real.keep() : [],
    // everything for a fight in this place; it takes over once warm() is through
    async arm(turn) {
      const s = stage, { createFight, prepareFight } = await import('./fight.js'); await turn(true); if (!real) { await prepareFight(turn); real = indoors(createFight({ quality, player, rig, skills, bag, tell: (e, d) => said[e]?.(d), record, data: D })); await turn(true); } if (stage !== s) return;
      await real.enter(s, person); real.crew = game.happen.crew; real.even = story; real.spared = game.happen.spared; await ensureBook(turn);
    },
    // spells light up whatever is under root
    shine: root => real.fx.lights.patch(root),
    async warm(forge, turn, ...a) { const s = stage; tools = [forge, turn]; await real.warm(forge, turn, ...a); await thin.grow(forge, turn, ...a); await lair.grow(forge, turn); await game.happen.grow(forge, turn); if (stage === s) swap(real); },      // the place may have been left meanwhile
    // the rest: nothing here is needed to go on
    async settle(turn) { const s = stage; if (!audio) { const [{ audio: a }, { addVolumes }] = await Promise.all([import('../audio/index.js'), import('../ui/volume.js')]); await turn(true); if (!audio) { audio = a; addVolumes(a); } } if (stage === s && !heard) { heard = true; audio.enter(game, s); } },
    // once the place stands: in case the player left it in the other world
    begin() { stage.lighting.setView?.(rig.view); const g = stage.place.glance, a = g && stage.place.spawns[g.at]; glance = null; if (a && Math.hypot(player.pos.x - a.x, player.pos.z - a.z) < 0.3 && rig.view === 'third') { rig.tilt = g.tilt; rig.snap(); } else if (a && twin.world === 'real' && rig.view === 'first' && Math.hypot(player.pos.x - a.x, player.pos.z - a.z) < 0.3) { glance = { from: g.yaw, to: a.yaw, t: 0 }; rig.yaw = g.yaw; } if (twin.world === 'magic') { fight.populate(); magic(true); } else magic(false); },
    leave() { resumeLook = false; game.happen.leave(); game.faint.leave(); game.after.leave(); thin.leave(); will.leave(); lair.leave(); compass?.leave(); off.forEach(f => f()); off = []; ui.magic(false); ui.aside(null); side = tidy = null; book?.show(false); audio?.leave(); swap(calm); real?.leave(); stage = twin = npcs = person = null; },
    bodies: () => fight.mobs ? [...fight.mobs.bodies(), ...(fight.keeper && twin?.world === 'magic' ? fight.keeper.bodies() : [])] : [],
    before(dt, looking) { if (paused) { player.hold = true; return; } if (fight.active && !fight.down) skills.gain('will', dt * TUNE.will); lookT = looking ? 0 : lookT + dt; player.hold = fight.lying > 0.35 || !!tidy || busy || game.faint.on || game.faint.eyes; game.faint.before(dt, looking); if (ui.held) fight.attack(); fight.assist(dt, lookT < 0.35); fight.orbit(dt, lookT, player.speed > 0.4); rig.roof = ui.under && ui.under + 30; if (zoom) { if (Math.abs(rig.zoom - zoom.at) > 0.01) zoom = null; else { rig.setZoom(zoom.at += (zoom.to - zoom.at) * (1 - Math.exp(-dt * 2.5))); if (looking) zoom.free = true; if (!zoom.free) rig.tilt += (zoom.tilt - rig.tilt) * (1 - Math.exp(-dt * 2.5)); if (zoom.to === zoom.back && Math.abs(zoom.at - zoom.to) < 0.004) zoom = null; } } if (glance) turnRound(dt, looking); level(dt); episode.update(dt, looking, busy || game.faint.on || !!tidy || holding || game.after.busy || thin.hold > 0 || will.busy); if (game.after.busy) player.hold = true;
      // The book holds the player still until the first live frame after closing.
      if (resumeLook) { resumeLook = false; input()?.capture(); }
      D.clock += dt; game.after.update(dt); game.happen.update(dt); },
    pace: dt => paused ? 0 : fight.pace(dt),
    update(dt, camera, real, w, h) { size.w = w; size.h = h; audio?.update(real); fight.update(dt, camera, real); lair.update(dt, camera, w, h); if (paused) { /* the book is open */ } else if (!twin.switching && !busy && !game.faint.on) { chores(real); releasePrepared(); news(real); company(real); others(); } else if (offer || side) { offer = side = null; ui.offer(null); ui.aside(null); } if ((evening -= real) < 0) { evening = 1; exchange(); } if (!paused) dire.update(real, !fight.down && !story()); if (!paused) will.update(real, busy || game.faint.on || game.after.busy || paused, holding || !!tidy || thin.hold > 0); if (!paused && book && twin.world === 'real') book.daylight(unlocks.has('book') && !busy && !story() && !twin.switching && !game.faint.on);
      if (!paused) guide(real, w, h); if (!paused) thin.update(real, busy || game.faint.on || holding || !!offer?.wake && holding || game.after.busy); ui.update(real, fight, camera, w, h); game.faint.update(real, camera); if (!paused) game.happen.late(real); },
  };
  ui.tells = m => tells(skills.level, m.kind, known(skills.level, m.kind, record.kinds, record.seen || {})); wakeUp(D); game.faint = createFaint({ save, game, player, rig, story, sound, npcs: () => npcs, ahead, go: async (to, at) => { busy = true; try { return await go(to, at); } finally { busy = false; } } });
  game.after = createAfter({ save, game, harm, player, story, npcs: () => npcs, force: always }); game.happen = createHappen({ save, game, player, rig, story, force: today });
  return game;
}

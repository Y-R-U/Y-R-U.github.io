// The story: who says what, and when the game belongs to the player. main.js calls before() ahead of the first place, enter() after each place, begin() once,
// steer() before the player moves and update() after the camera has been set.
import * as THREE from 'three';
import { createStoryUi, readPrefs } from './ui.js';
import { createVoice } from './voice.js';
import { createSound } from './sound.js';
import { OPENING, BED } from './opening.js';
import { FEEL } from './feel.js';
import { know as words } from '../people/move/words.js';
import { heroWears } from '../people/index.js';
import { work, turn, turnWhile } from '../engine/turn.js';
const { clamp } = THREE.MathUtils, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), EAST = -Math.PI / 2, soft = k => k * k * (3 - 2 * k);
const NOTE = '<h1>Before you start</h1><p>This game follows someone who sees and hears things that other people don’t. It has a hospital, a mental health crisis and some cartoon fighting in it.</p><p>It is a made-up story, not medical advice. If it ever sits too close to home, it is fine to stop, and good to talk to someone you trust.</p>';

export function createStory({ save, game, rig, player, input, surface, hud, npcs, wild = () => null, renderer, forge = null, boot, dress = async () => {} }) {
  const D = save.data, prefs = readPrefs(), voice = createVoice(), sound = createSound(voice);
  const ui = createStoryUi({ hud, prefs, on: { said: b => { game.ui.told = b; }, skip: () => { if (!running) return; skip = true; ui.ask(null); tapped = true; }, tap: () => { touched(); }, replay, erase: () => { save.reset(); fresh(); } } });
  let lines = {}, speakers = {}, stage = null, guide = null, odd = null, running = false, t = 0, waits = [], token = 0, skip = false, tapped = false, picked = null, focus = null, sinceLook = 9, held = false, inBed = 0, lid = { k: 1, to: 1, v: 1 }, learning = false, talker = null, extra = [], hits = 0, cast = 0, beaten = 0, mouse = null, docile = false, low = false, keep = null, free = false, joan = 0, rise = null, close = 0, person = false, focusAt = new THREE.Vector3(), eye = new THREE.Vector3(), home = null, homing = null, walks = null, walking = null, nights = null, duskly = null, riding = false, beast = false, huge = false, nav = null, sit = { k: 0, to: 0 }, lowLine = 'g_low', rec = null, pre = false, early = 0, camAt = new THREE.Vector3(), warned = false;
  // a tap meant for walking as a scene begins must not take its first line away
  let opened = 0, fresh1 = false; const touched = () => { if (performance.now() - opened > 500) tapped = true; };
  const NOBODY = { list: [], quiet: false, of() {} };
  const V = new THREE.Vector3(), all = {}, F = new THREE.Vector3(), crew = () => nights?.crew || home?.family || home?.crew || walks?.crew || npcs() || NOBODY, who = id => crew()?.of(id), head = new Map();
  function fresh() { const u = new URL(location.href); for (const k of ['fresh', 'r', 'place', 'at']) u.searchParams.delete(k); u.searchParams.set('r', Date.now().toString(36)); location.replace(u.href); }
  function replay() { stop(); story = { hero: story.hero, scene: 'wake', mark: 'start', tone: {}, again: true, home: story.home, walks: story.walks, nights: story.nights, own: story.own }; save.write(); fresh(); }
  function stop() { token++; waits = []; running = false; voice.stop(); }
  save.part(d => { if (story && d.story !== story) d.story = story; }); let story = null;

  // ---- time that stands still when the game does
  const until = f => skip ? new Promise(r => setTimeout(r)) : new Promise(res => waits.push({ f, res, id: token })), wait = s => { const e = t + s; return until(() => t >= e); };
  const firm = f => new Promise(res => waits.push({ f, res, id: token, firm: true }));

  // ---- where things are
  const HEAD = 0.09;
  function headOf(id) { const n = who(id); if (!n) return null; const b = n.person.rig?.B?.head; if (!b) return V.set(n.def.x, 1.5, n.def.z); let v = head.get(id); if (!v) head.set(id, v = new THREE.Vector3()); return b.getWorldPosition(v).setY(v.y + HEAD); }
  const messAt = () => { const e = stage.twin.sim.get('armchair4'); return F.set(e.x, 0.35, e.z); };
  const PLACES = { ceiling: () => F.set(-2.95, 3.9, 0.95), guide: () => guide?.at, mouse: () => mouse && F.set(mouse.x, 0.6, mouse.z), mess: messAt, tv: () => odd.tvAt, eyes: () => odd.eyesAt }, spot = n => n === null ? null : nights?.PLACES[n] || walks?.PLACES[n] || home?.PLACES[n] || PLACES[n] || (() => headOf(n)), creature = id => id === 'guide' ? guide : walks?.beast(id) || home?.beast(id) || null;
  const eyeOf = () => camAt, seen = (p, a) => { if (!p) return false; V.copy(p).project(rig.camera); return V.z < 1 && Math.abs(V.x) < a && Math.abs(V.y) < a + 0.1; };
  const toHero = (x, z) => { const h = inBed > 0.5 ? BED : [player.pos.x, player.pos.z]; return Math.atan2(h[0] - 0.6 * (inBed > 0.5) - x, h[1] - z); };
  const facing = (x, z, yaw) => yaw === 'hero' ? toHero(x, z) : yaw;

  const CHECK = { opened: () => stage.twin.open || stage.twin.never, seesTv: () => seen(odd.tvAt, 0.5), seesEyes: () => seen(odd.eyesAt, 0.5), seesToad: () => seen(guide.at, 0.45), nearToad: () => Math.hypot(player.pos.x - guide.at.x, player.pos.z - guide.at.z) < 1.75, hits: () => hits > 1, cast: () => cast && t - cast > 0.7, beaten: () => beaten };
  const TARGET = { seesTv: 'tv', seesEyes: 'eyes', seesToad: 'guide', nearToad: 'guide' };

  const DO = {
    nurseAtWindow() { npcs().place(who('nurse'), -0.75, -2.7, 2.7); ops.walk(['nurse', [], 0]); },
    steps() { for (let i = 0; i < 4; i++) setTimeout(() => sound.play('step', 0.5), i * 420); },
    bothAtBed() { if (Math.hypot(who('doctor').def.x + 2.3, who('doctor').def.z - 1.98) > 0.2 || !who('doctor').here) { ops.place(['nurse', -2.5, 0.12, 'hero']); ops.place(['doctor', -2.3, 1.98, 'hero']); } },
    async getUp() { npcs().show(who('nurse'), false); npcs().show(who('doctor'), false); const s = stage.place.spawns.start; if (inBed) { player.teleport(s.x, s.z); player.face(s.yaw); sound.play('sheets'); ops.lids([0.9, 0.7]); rise = { t: 0 }; focus = null; await until(() => !rise || rise.t > 0.55); body(false); await firm(() => { if (skip && rise) { rise = null; inBed = 0; } return !rise; }); ops.lids([1, 0.5]); player.autorun = false; } body(false); inBed = 0; ops.lids([1, 0.5]); },
    tvOn() { odd.tv(true); sound.play('chime', pan(odd.tvAt)); }, tvOff() { odd.tv(false); }, eyesOn() { odd.eyes(true); sound.play('scratch', pan(odd.eyesAt)); }, eyesOff() { odd.eyes(false); }, closeAsk() { odd.tv(false); odd.eyes(false); free = false; },
    toadWakes() { guide.wake(); sound.play('croak', pan(guide.at)); }, toadAwake() { if (!guide.awake) guide.wake(); },
    mouse() { const f = game.fight, d = keep.mobs.find(m => m.kind === 'mouse'); hits = cast = beaten = 0; stage.twin.repair(d.twin, 'story'); stage.twin.veil(d.twin, true); f.mobs.clear(); mouse = f.mobs.spawn('mouse', d); docile = true; low = false; f.fill(); sound.play('scratch', pan({ x: mouse.x, z: mouse.z })); },
    swordForms() { game.fight.tool?.become('sword', { need: 'calm' }); }, mouseWakes() { docile = false; }, point() { guide.pointing = true; }, unpoint() { guide.pointing = false; },
    // where there was no room to go over it only leans on something; the nurse has to find it on the floor
    overturn() { const t = stage.twin, bad = () => { const e = t.sim.get('armchair4'); return e.step < 3 || e.fall < 0; }; for (const d of [{ x: 1, z: 0 }, { x: -1, z: 0 }, { x: 0, z: 1 }, { x: 0, z: -1 }]) { if (!bad()) return; t.repair('armchair4', 'story'); t.hit('armchair4', 999, d, 'story'); } },
    witness() { for (const id of ['visitor', 'priya']) { const n = who(id); if (n) n.gaze = eyeOf; } const e = stage.twin.sim.get('armchair4'); if (e.step < 3 || e.fall < 0) DO.overturn(); },
    nurseFinds() { const n = who('nurse'), p = player.pos, a = Math.atan2(0.4 - p.x, 3.3 - p.z); let q = { x: p.x + Math.sin(a) * 1.6, z: p.z + Math.cos(a) * 1.6 }; if (Math.hypot(0.9 - p.x, 4.1 - p.z) < 1.4) q = { x: 0.9, z: 4.1 }; else if (!stage.world.free(q.x, q.z)) q = stage.world.nearestFree(q.x, q.z); npcs().place(n, 0.9, 4.3, Math.PI); sound.play('door', pan({ x: 0.9, z: 4.4 })); npcs().go(n, [[0.9, 3.8], [q.x, q.z]], { pace: 1.5, yaw: toHero(q.x, q.z) }); n.gaze = eyeOf; },
    async title() { focus = spot('mess'); await wait(0.6); if (!skip) ui.title(); await wait(2.2); },
  };
  const pan = p => { const a = wrap(Math.atan2(camAt.x - p.x, camAt.z - p.z) - rig.yaw); return -Math.sin(a) * 0.7; };

  const ops = {
    mark(m) { rec.mark = m; save.write(); }, hold(v) { held = v; if (v) { input().releaseAll(); player.autorun = false; game.view?.('first'); } }, scene(v) { ui.held(v); crew().quiet = v; }, free(v) { free = v; }, teach([w, k]) { ui.teach(w, k ?? null); },
    lids([k, s]) { lid.to = k; lid.v = s > 0 ? Math.abs(k - lid.k) / s : 99; if (!s || skip) lid.k = k; return until(() => Math.abs(lid.k - lid.to) < 0.004); },
    hear([hz, s]) { voice.hear(hz, skip ? 0 : s); }, view(n) { focus = spot(n); huge = n === 'bear'; beast = !!creature(n); person = beast || !!who(n); if (n === 'ceiling') { rig.yaw = EAST; rig.pitch = 1.05; } }, wait: (s, o) => o.then ? wait(s).then(() => run([o.then])) : wait(s),
    walk([id, path, yaw = null, pace]) { const n = who(id), e = path.at(-1); crew().show(n, true); n.gaze = yaw === 'hero' ? eyeOf : null; crew().go(n, path, { pace, yaw: e ? facing(e[0], e[1], yaw) : null }); }, place([id, x, z, yaw]) { crew().place(who(id), x, z, facing(x, z, yaw)); who(id).gaze = yaw === 'hero' ? eyeOf : null; }, away(id) { crew().show(who(id), false); },
    pose([id, name, o]) { crew().pose(who(id), name, o); }, arrive(id) { const n = who(id); const from = t; return firm(() => { if (skip && n.path.length) { const [x, z] = n.path.at(-1); crew().place(n, x, z, n.def.yaw); } return !n.path.length && (!n.person.move?.busy || t - from > 20); }); },
    do: n => (nights?.DO[n] || walks?.DO[n] || home?.DO[n] || DO[n])(), act: a => walks.act(a), to: a => home.ops.to(a), feel: a => home.ops.feel(a), low(k, now) { sit.to = k; if (now) sit.k = k; }, when: (name, o) => { const l = nights?.holds(name) ?? walks?.holds(name) ?? home.holds(name) ? o.yes : o.no; return l && run(l); }, say: (id, o) => say(id, o), together: l => Promise.all(l.map(s => run([s]))),
    async ask(list) {
      const opts = list.map(o => ({ text: o.say ? all[o.say].text : 'Say nothing', quiet: !o.say })); let i = list.length - 1;
      if (!skip) { const h = held, sc = document.documentElement.classList.contains('scene'); voice.ahead(soon(list)); ops.hold(true); picked = null; ui.ask(opts, k => { picked = k; }); await until(() => picked !== null); ui.ask(null); if (picked !== null) i = picked; void sc; const o = list[i]; rec.tone[rec.scene + (rec.mark === 'after' ? '2' : '')] = o.tone; if (o.say) await say(o.say, { view: false }); else await wait(0.8); for (const r of o.reply) { if (typeof r === 'string') await say(r, {}); else await run([r]); } ops.hold(h); }
      else rec.tone[rec.scene + (rec.mark === 'after' ? '2' : '')] ??= 'silent';
    },
    async until(name, { nag = [], every = 10, help = 0, giveUp = 0, stop: hard }) {
      if (hard) skip = false; const f = nights?.CHECK[name] || walks?.CHECK[name] || home?.CHECK[name] || CHECK[name], aim = nights?.TARGET[name] || walks?.TARGET[name] || home?.TARGET[name] || TARGET[name], from = t; let next = t + every, i = 0, had = hits;
      while (!f() && !(giveUp && t - from > giveUp) && !skip) { await until(() => f() || extra.length || nag.length && t > next || help && t - from > help && !focus || giveUp && t - from > giveUp); if (help && t - from > help && aim) { focus = spot(aim); person = false; } if (f()) break; if (extra.length) { await say(extra.shift(), { view: false, cut: f }); next = Math.max(next, t + 5); } else if (nag.length && t > next && name === 'beaten' && hits !== had) { had = hits; next = t + every; } else if (nag.length && t > next) { await say(nag[i++ % nag.length], { view: false, cut: f }); next = t + every * (1 + i * 0.5); } }
      focus = null;
    },
    async switch(to, { warn = 0 }) { if (stage.twin.world === to) return; if (to === 'magic') { held = true; player.autorun = false; input().releaseAll(); if (!game.episode.plain) voice.hear(1500, warn); held = false; } sound.world(null, 2); await game.episode.call(to, { warn, reason: 'story' }); sound.world(to, 2); },
  };
  const ids = steps => steps.flatMap(s => s.when ? ids([...(s.yes || []), ...(s.no || [])]) : s.ask ? ids(s.ask) : s.together ? ids(s.together) : [...(s.say ? [s.say] : []), ...(s.reply || []).flatMap(r => typeof r === 'string' ? [r] : ids([r])), ...(s.then ? ids([s.then]) : []), ...(s.nag || [])]), soon = steps => ids(steps).map(file), file = id => all[id].who === 'hero' ? `${id}_${story.hero}` : id;

  let hush = null;
  // who sits or lies near turns the head to whoever speaks, if there is nothing else to look at
  function listen(n) { const f = () => headOf(n.id), l = crew().list.filter(o => o !== n && o.here && o.still && !o.gaze && Math.hypot(o.def.x - n.def.x, o.def.z - n.def.z) < 5); for (const o of l) o.gaze = f; return () => { for (const o of l) if (o.gaze === f) o.gaze = null; }; }
  // the same when the hero speaks. Whoever is on his feet does it too, unless he is on his way or at work; nobody in the other world
  function heard(l, c, time) {
    if (stage.twin.world !== 'real') return null; const p = player.pos, room = stage.place.roomAt, own = () => rig.view === 'third' && player.character ? V.copy(player.character.object.position).setY(player.character.object.position.y + 1.6) : camAt, all = crew().list.filter(o => o.here && o.person.move), l1 = riding ? [] : all.filter(o => !o.gaze && !o.path.length && !o.bend && !o.job && Math.hypot(o.def.x - p.x, o.def.z - p.z) < 5 && room(o.def.x, o.def.z) === room(p.x, p.z));
    for (const o of l1) o.gaze = own; const end = all[0]?.person.move.hear({ text: l.text, env: c?.env, time, at: p }); return () => { end?.(); for (const o of l1) if (o.gaze === own) o.gaze = null; };
  }
  async function say(id, { as, view = true, cut = null, low = false } = {}) {
    if (skip) return; const me = token, l = all[id], s = speakers[l.who], c = await voice.get(file(id)); if (me !== token) return; if (skip || cut?.()) return;
    const beastly = creature(l.who), at = riding ? null : beastly ? beastly.at : l.who === 'hero' ? null : headOf(l.who), h = c && voice.play(c, { pan: at && !inBed ? pan(at) : 0, gain: low ? 0.5 : 1 }), n = who(l.who), from = t, v = ui.speed, read = v.cps ? l.text.length / v.cps + 0.9 : 0, len = Math.max(h ? h.seconds + v.gap : 0, read, h ? 0 : l.text.length / 15 + 0.7);
    ui.say(as || s.name, l.text, s.colour); tapped = false; if (fresh1) { fresh1 = false; opened = performance.now(); } if (view && (typeof view === 'string' || l.who !== 'hero')) ops.view(typeof view === 'string' ? view : l.who);
    const level = h ? () => h.ended ? 0 : h.level() : () => { const q = t - from; return q > l.text.length / 15 ? 0 : clamp(0.35 + 0.4 * Math.sin(q * 13) * Math.sin(q * 4.3 + 1) + 0.25 * Math.sin(q * 21), 0, 1); };
    const ears = n ? listen(n) : l.who === 'hero' ? heard(l, c, h ? () => h.t : () => t - from) : null;
    hush = () => { h?.stop(); ears?.(); if (n) { n.mouth = null; n.person.move?.hush(); } if (beastly) beastly.mouth = null; talker = null; hush = null; ui.waiting(false); ui.say(null); };
    talker = { id: l.who, at: () => riding ? null : beastly ? beastly.at : l.who === 'hero' ? null : headOf(l.who) }; if (n) { n.mouth = level; n.person.face?.feel(FEEL[id] || n.mood || 'rest'); if (!n.still && !n.path.length && !n.bend) n.person.setPose('talk'); n.person.move?.say({ id: file(id), text: l.text, env: c?.env, time: h ? () => h.t : undefined }); } if (beastly) beastly.mouth = level;
    await until(() => tapped || cut?.() || (v.cps ? t - from > len && (!h || h.ended) : (ui.waiting(t - from > (h ? h.seconds : 1)), false)));
    if (me !== token) return; h?.stop(); ears?.(); ui.waiting(false); if (n) { n.mouth = null; n.person.move?.hush(); if (!n.still) n.person.setPose('stand'); } if (beastly) beastly.mouth = null; hush = null; talker = null; ui.say(null); tapped = false; if (!skip) await wait(0.18);
  }

  async function run(steps, top = false) {
    const me = token; for (let i = 0; i < steps.length; i++) {
      const s = steps[i], op = Object.keys(s)[0]; if (top) voice.ahead(soon(steps.slice(i, i + 9))); if (s.stop) skip = false; const r = ops[op](s[op], s); if (r?.then) await r; if (me !== token) return false;
    } return true;
  }

  // ---- the hero in bed: a real body under your eyes, without the hair that would hang in front of them
  function body(lying) { const p = player.character; if (!p?.meshes) return; p.setPose(lying ? 'lie' : 'stand', { back: 0.33 }, true); p.meshes[1].visible = !lying; if (!lying) p.lids?.(0); }
  const ENTER = {
    async real() { if (stage.twin.world !== 'real') { ui.lids(lid.k = lid.to = 0); await game.episode.call('real', { reason: 'story', seconds: 1.5 }); } sound.world('real', 3); },
    async magic() { if (stage.twin.world !== 'magic') { ui.lids(lid.k = lid.to = 0); await game.episode.call('magic', { reason: 'story', seconds: 1.5 }); } voice.hear(20000, 0.3); sound.world('magic', 2); ops.lids([1, 0.6]); },
    bed() { ui.held(true); npcs().quiet = true; held = true; if (rig.view === 'third') game.view?.('first'); if (!inBed) { inBed = 1; body(true); rig.yaw = EAST; rig.pitch = 0.1; } npcs().show(who('doctor'), false); },
    asleep() { rig.pitch = 1.05; }, alone() { ui.held(false); npcs().quiet = false; if (story.scene !== 'about') { inBed = 0; body(false); npcs().show(who('nurse'), false); npcs().show(who('doctor'), false); } if (story.scene === 'about' && story.mark !== 'start') { inBed = 0; body(false); npcs().show(who('nurse'), false); npcs().show(who('doctor'), false); ops.lids([1, 0.8]); held = false; } else if (story.scene === 'about') { if (!inBed) ENTER.bed(); npcs().show(who('nurse'), false); npcs().show(who('doctor'), false); } if (story.scene === 'back') ops.lids([1, 0.8]); },
    lesson() { game.tips && (game.tips.say = () => false); guide.sleep(); game.fight.mobs.clear(); for (const m of keep.mobs) stage.twin.veil(m.twin, false); },
  };
  // plays scenes one after the other from where `r` ({ scene, mark, tone }) says; false if something else took over
  async function play(list = OPENING, r = story) {
    running = true; pre = false; rec = r; const me = ++token, first = list === OPENING; hush?.(); ui.telling(true); game.episode.auto = false; if (first) { lid.k = lid.to = 0; ui.lids(0); }
    let i = Math.max(0, list.findIndex(s => s.id === r.scene));
    for (; i < list.length; i++) {
      const s = list[i], again = r.scene === s.id && r.mark && r.mark !== 'start'; r.scene = s.id; if (!again) r.mark = 'start'; save.write(); skip = false; fresh1 = true; opened = performance.now();
      await voice.load([...new Set(list.slice(i, i + 2).flatMap(q => soon(q.steps)))], { add: !!stage.place.keeper }); if (first && i < 2) faces([who('nurse'), who('doctor')]); for (const e of s.enter) await (nights?.ENTER[e] || walks?.ENTER[e] || home?.ENTER[e] || ENTER[e])(); if (me !== token) return false;
      const at = again ? Math.max(0, s.steps.findIndex(q => q.mark === r.mark)) : 0; if (!(await run(at ? s.steps.slice(at) : s.steps, true))) return false;
    }
    if (first) finish(); else rest(); return true;
  }
  // the player has the game back
  function rest() { running = pre = false; skip = held = free = false; focus = null; mouse = null; sit.to = 0; ui.held(false); ui.telling(false); if (crew()) crew().quiet = false; gate(); game.tips && (game.tips.say = tips); game.episode.auto = true; }
  const faces = async l => { for (const n of l) if (n?.person.faced) { const f = await n.person.faced(); f.feel(n.mood ||= 'rest'); } };
  // which doors can be used now: none during a scene, and not those somebody still has to open
  function gate() { if (!stage || !keep) return;
    const doors = running ? [] : keep.doors.filter(d => !story?.done || stage.place.id === 'town' || d.to === 'town' /* js/game/reach.js */ || (d.to === 'park' ? walks ? walks.open(d) : !!D.places.park : home ? home.open(d) : d.to === 'home' ? ['station', 'unit'].includes(stage.place.id) || !!(story.home?.done.ride || story.home?.done.door || D.places.home) : d.to === 'bush' || d.to === 'park' ? !!(story.home?.done.gate || story.home?.done.walk || D.places.bush || D.places.park) : d.to === 'ward' && stage.place.id === 'home' && home ? home.open(d) : true));
    stage.place = { ...stage.place, doors, storyLocks: running ? [] : keep.doors.filter(d => !doors.includes(d)), mobs: running ? [] : keep.mobs };
  }
  function finish() { if (game.tips) game.tips.say = tips; story.done = true; delete story.scene; delete story.mark; rest(); for (const n of npcs().list) n.gaze = null; save.write(); tell?.(); after(); }
  // ---- going home: a chapter of its own, fetched once the opening is over
  const known = L => { Object.assign(speakers, L.speakers); for (const q of Object.values(L.scenes)) Object.assign(all, q); };
  async function chapter() {
    if (homing) return homing; const S = story.home ||= { done: {}, tone: {} }; for (const k of ['done', 'tone']) S[k] ||= {};
    return homing = import('./home/index.js').then(m => m.createHome({ ...kit(S), over: outing, also: n => walks?.holds(n) })).then(h => home = h);
  }
  const kit = S => ({
      rec: S, D, game, player, rig, ops, sound, learn(L, set) { known(L); voice.know(set); words(set); }, eye: eyeOf, who, crew, npcs, hud, riding: v => { riding = v; }, faces, running: () => running, talking: () => !!talker, pan, cast: () => keep.mobs, seen, head: headOf, until, play, gate, odd: () => odd, save: () => save.write(), shut: () => lid.k < 0.03, fetch: l => voice.load(l.map(file), { add: true }), wait, again: v => { learning = v; if (v) cast = 0; }, resume: () => { if (late) { late = false; after(); } else if (stage?.place.id === 'home') { home?.begin(); walks?.begin(); } },
      foe(m, low) { mouse = m; lowLine = low; hits = cast = 1; beaten = 0; docile = true; }, wake() { docile = false; }, async nav() { const { createNav, boundsOf } = await import('../mobs/nav.js'); if (nav?.of !== stage) nav = { of: stage, map: createNav({ world: stage.world, ...boundsOf(stage.world) }) }; nav.map.ready(); return nav.map; },
      stageFor: s => ({ scene: s.scene, camera: rig.camera, surface, world: s.world, player, adopt: s.lighting.adopt, quality: game.quality, labels: hud, turn: work.covered ? turn : turnWhile(() => stage === s), prepare: work.covered ? null : o => forge ? forge.build(s.scene, forge.meshes(o), turnWhile(() => stage === s), { whole: false }) : renderer.compileAsync(o, rig.camera, s.scene) }),
  });
  // the third chapter, fetched when the second is over
  async function outing() { const w = await walk(); if (w) await dusk(); return w; }
  async function walk() {
    if (walking || !home || home.next) return walking; const S = story.walks ||= { done: {}, tone: {} }; for (const k of ['done', 'tone']) S[k] ||= {};
    return walking = import('./walks/index.js').then(m => m.createWalks({ ...kit(S), home: () => home, wild })).then(w => { walks = w; if (stage) { w.enter(stage); w.begin(); gate(); } return w; });
  }
  // the fourth: what comes of it when things get broken, and something to wear
  async function dusk() {
    if (duskly || !walks || home?.next) return duskly; const S = story.nights ||= { tone: {}, used: {} }; S.tone ||= {};
    return duskly = import('./nights/index.js').then(m => m.createNights({ ...kit(S), home: () => home, story: () => story, dress, sleeve: v => walks.sleeve(v), wear })).then(n => { nights = n; if (stage) { n.enter(stage); if (!pre && !n.wakes(stage)) n.begin(); gate(); } return n; });
  }
  // what the hero has on: his own things as soon as he has them, and pyjamas for somebody who has been brought to the ward
  function wear(what) { story.wear = what; heroWears(what); }
  const dressed = s => wear(!story?.own || !story.done ? 'patient' : s.place.id === 'home' ? 'casual' : story.wear || 'casual');
  // the opening has just ended, in the ward
  async function after() { const s = stage; await chapter(); if (stage !== s) return; if (running) { late = true; return; } await home.enter(s, { covered: false }); home.begin(); await outing(); if (stage !== s) return; if (running) { late = true; return; } walks?.enter(s); walks?.begin(); if (nights) { nights.enter(s); nights.begin(); } gate(); }
  let late = false;

  const OUT = new Set(['bush', 'park', 'station', 'unit']);
  let tell = null; const tips = game.tips?.say;

  addEventListener('keydown', e => { if (!running || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return; const b = document.querySelectorAll('#answers button'); if (b.length && /^Digit[1-4]$/.test(e.code) && b[+e.code.slice(-1) - 1]) picked = +e.code.slice(-1) - 1; else if (e.code === 'Enter' || e.code === 'Space' && held) touched(); });
  const down = new Map(); surface.addEventListener('pointerdown', e => down.set(e.pointerId, { x: e.clientX, y: e.clientY, t: performance.now() })); surface.addEventListener('pointercancel', e => down.delete(e.pointerId));
  surface.addEventListener('pointerup', e => { const d = down.get(e.pointerId); down.delete(e.pointerId); if (running && held && document.documentElement.classList.contains('scene') && d && performance.now() - d.t < 400 && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 14) touched(); });
  game.on('sound', ({ name }) => { if (name === 'hit') hits++; if (name === 'cast') cast = t; }); game.on('beaten', () => { beaten = 1; });
  // remarks made over the game rather than in a scene (the bear, the Emperor, Merv, the officers, Sir Bolster, voices on the way). A line is fetched when it is first said, and the rest
  // of its group after it; a whole set when a duel begins, where a late word would be wrong
  const SETS = { keeper: 'bear', emperor: 'ibis', gardener: 'gardener', sergeant: 'sergeant', constable: 'constable', bolster: 'bolster', after: 'after', ...Object.fromEntries(['desmond', 'wren', 'walter', 'kit', 'ines'].map(k => [k, 'unit_' + k])) }, CROWD = new Set(['sergeant', 'constable', 'desmond', 'wren', 'walter', 'kit', 'ines']), sets = p => p.id === 'station' ? ['sergeant', 'constable', 'bolster'] : p.id === 'unit' ? ['desmond', 'wren', 'walter', 'kit', 'ines'].map(k => 'unit_' + k) : p.keeper ? p.rival ? ['gardener', 'ibis'] : ['bear'] : [];
  const clip = async (set, group, index) => { await voice.know(set); const id = `${set}_${group}_${index}`; await voice.load([id], { add: true }); const c = await voice.get(id, 1600); setTimeout(() => voice.load(voice.ids(`${set}_${group}`), { add: true }), 400); return c; };
  game.on('keeper', e => { if (e.type === 'wake') { const set = game.fight.keeper?.rival ? 'ibis' : 'bear'; voice.know(set).then(() => voice.load(voice.ids(set), { add: true })); } });
  game.talking = () => !!talker; game.noise = (name, at) => sound.play(name, at ? pan(at) : 0);
  // nobody at home goes on talking in the other world
  game.on('switch', ev => { if (ev.phase === 'start' && talker && !running) { token++; hush?.(); } });
  // the hero's own remarks: most have no voice. Lines: js/story/hero/lines.json, `<group>_<index>`
  const aloud = async (id, text) => { const s = stage; await voice.know('hero'); await voice.load([id], { add: true }); const c = await voice.get(id, 1600); if (!c || running || talker || stage !== s) return; const h = voice.play(c); game.ui.line('You', text, Math.max(3.4, h.seconds + 0.6)); };
  game.on('say', async ({ who, group, index, text }) => {
    if (who === 'hero' && group === 'happen' && index === 'tune' && !running && !talker) return aloud(`happen_tune_${story?.hero === 'woman' ? 'woman' : 'man'}`, text);
    if (!SETS[who] || running || talker) return; const s = stage, crew = CROWD.has(who) ? s?.folk?.crew : who === 'gardener' ? s?.folk?.gardener : null, c = await clip(SETS[who], group, index), n = crew?.of(who); if (who === 'gardener' && n && walks?.rec.done.merv) n.def.label = n.label = 'Merv'; const m = n ? { x: n.def.x, z: n.def.z, def: { name: n.def.label } } : game.fight.keeper?.mob; if (!c || running || talker || who !== 'after' && stage !== s || who === 'gardener' && s.twin.world === 'magic') return;
    const h = voice.play(c, { pan: m && who !== 'after' && who !== 'bolster' ? pan(m) : 0 }), name = { after: 'Somebody', bolster: 'Sir Bolster' }[who] || m?.def.name; if (n) { n.talk = Math.max(n.talk || 0, h.seconds); n.mouth = () => h.ended ? 0 : h.level(); n.person.move?.say({ id: `${SETS[who]}_${group}_${index}`, text, env: c.env, time: () => h.t }); clearTimeout(n.quiets); n.quiets = setTimeout(() => n.person.move?.hush(), h.seconds * 1000); } if (name) game.ui.line(name, text, Math.max(3.4, h.seconds + 0.6)); });

  // ?scene=door: straight to a scene of the second chapter, for trying things out. Everything before it counts as done
  async function jump() { const u = new URL(location.href), q = u.searchParams.get('scene'); if (!q) return; const { SCENES, ORDER } = await import('./home/scenes.js'), i = ORDER.indexOf(q); if (i < 0) return far(q, u); story = D.story = { hero: u.searchParams.get('me') === 'woman' ? 'woman' : story?.hero || 'man', done: true, tone: {}, home: { done: Object.fromEntries(ORDER.slice(0, i).map(k => [k, 1])), tone: {}, at: D.clock - 60 } }; D.place = SCENES[q].at; D.world = 'real'; D.at = null; if (q === 'door') D.at = { ...(await (await import('../places/index.js')).loadPlace('home')).spawns.frontDoor }; if (q === 'other') { story.home.scene = 'other'; story.home.mark = 'start'; D.world = 'magic'; } if (q === 'found') story.home.scene = 'found'; if (['yard', 'wrong', 'walk'].includes(q)) { const s = (await (await import('../places/index.js')).loadPlace('home')).spawns.patio; D.at = { ...s }; } u.searchParams.delete('scene'); history.replaceState(null, '', u); }
  async function far(q, u) {
    const { SCENES, ORDER } = await import('./walks/scenes.js'), { ORDER: OLD } = await import('./home/scenes.js'), i = ORDER.indexOf(q), how = u.searchParams.get('how') || 'won', met = u.searchParams.get('met') || 'old'; if (i < 0) return late4(q, u, ORDER, OLD); const kept = D.hero?.beaten; if (q === 'stranger') D.hero = { ...(D.hero || {}), beaten: { ...(kept || {}), kinds: kept?.kinds || {}, places: kept?.places || {}, kept: { acorn: 1 } } }; if (game.record && q === 'stranger') (game.record.kept ||= {}).acorn = 1;
    story = D.story = { hero: u.searchParams.get('me') === 'woman' ? 'woman' : story?.hero || 'man', done: true, tone: {}, home: { done: { ...Object.fromEntries(OLD.map(k => [k, 1])), gate: true }, tone: {}, at: D.clock - 900 }, walks: { done: Object.fromEntries(ORDER.slice(0, i).filter(k => i < 4 || k !== 'stranger' && (met !== 'none' || !['bridge', 'ring', 'old'].includes(k))).map(k => [k, 1])), tone: {}, how: q === 'stranger' ? 'won' : null, how2: how, at: D.clock - 60 }, own: 1, wear: 'casual' };
    if (q === 'old' || q === 'bin' || q === 'morning') { story.walks.scene = q; story.walks.mark = 'start'; } if (q === 'morning') story.walks.done.air = 1; D.place = SCENES[q].at; D.world = q === 'old' ? 'magic' : 'real'; D.at = { ...(await (await import('../places/index.js')).loadPlace(D.place)).spawns[{ bridge: 'gate', ring: 'bridge', old: 'arena', stranger: 'arena', call: 'kitchen', air: 'kitchen', morning: 'kitchen', thursday: 'door', merv: 'gate', lawn: 'fountain', bin: 'arena' }[q]] };
    if (q === 'ring') Object.assign(D.at, { x: -2.6, z: -4.2, yaw: 0.8 }); if (q === 'old') Object.assign(D.at, { x: -13.2, z: -9.4, yaw: -0.45 }); u.searchParams.delete('scene'); u.searchParams.delete('how'); u.searchParams.delete('met'); history.replaceState(null, '', u);
  }
  // ?scene=clothes|first|telly|tidy|again|fridge|ward|both|quiet|visit_mum|visit_dad|collect|up_home|up_first|back1..back4: the fourth chapter
  async function late4(q, u, ORDER, OLD) {
    const { SCENES } = await import('./nights/scenes.js'), c = SCENES[q]; if (!c) return; const all = l => Object.fromEntries(l.map(k => [k, 1])), n = +q.at(-1) || 0; D.places = c.at === 'home' && D.places || {};
    story = D.story = { hero: u.searchParams.get('me') === 'woman' ? 'woman' : story?.hero || 'man', done: true, tone: {}, own: q === 'clothes' ? 0 : 1, wear: c.at === 'ward' || q === 'clothes' ? 'patient' : 'casual', home: { done: { ...all(OLD), gate: true }, tone: {}, at: D.clock - 60 }, walks: { done: all(ORDER.filter(k => k !== 'stranger')), tone: {}, how: null, how2: 'won', at: D.clock - 60 }, nights: { tone: {}, used: c.at === 'station' && q !== 'first' ? { first: 1 } : {}, count: c.at === 'station' && q !== 'first' ? 1 : 0, backs: n, from: q === 'ward' ? 'ward' : 'home' } };
    if (q !== 'clothes') { story.nights.scene = q; story.nights.mark = 'start'; } D.place = c.at; D.world = 'real'; const s = (await (await import('../places/index.js')).loadPlace(c.at)).spawns; if (c.at === 'unit') game.after.state.stay = { day: 1, good: 0, load: 40, calm: 0, broke: 0, done: {}, did: {}, paint: 0, fresh: false, hello: true }; D.at = { ...(c.at === 'station' ? s.cell : c.at === 'unit' ? s.lounge : c.at === 'ward' ? s.start : q === 'clothes' ? s.start : s.bed) };
    if (c.at === 'station') { const A = game.after.state; A.held = { calm: 0, talks: 0, helps: 0, broke: 0, load: 20, since: D.clock, fresh: true, asked: true }; (A.count ||= {}).station = 1; } u.searchParams.delete('scene'); history.replaceState(null, '', u);
  }
  const api = {
    ui, voice, sound, get story() { return story; }, get running() { return running; }, get holds() { return running && held; }, get eyes() { return pre || running && held || inBed > 0 || sit.to > 0 || !!story && !story.done && !running; }, get guide() { return guide; }, get odd() { return odd; }, get home() { return home; }, get walks() { return walks; }, get nights() { return nights; }, get needs() { return pre && stage?.place.id === 'ward'; }, get state() { return { scene: rec?.scene, mark: rec?.mark, home: home && { next: home.next, done: { ...home.rec.done } }, walks: walks && { next: walks.next, done: { ...walks.rec.done }, how: walks.rec.how, how2: walks.rec.how2 }, t, held, skip, inBed, hits, cast, beaten, asking: !document.querySelector('#answers').hidden }; }, onDone(f) { tell = f; },
    get active() { return !!story && !story.done; }, get telling() { return pre || running && rec !== story && !(walks && rec === walks.rec && walks.easy); }, bodies: () => [...(home?.bodies() || []), ...(walks?.bodies() || []), ...(nights?.bodies() || [])],
    // the note, the choice, or the way back into an unfinished opening. Returns who the hero is
    async before() {
      const L = await fetch(new URL('./lines.json', import.meta.url)).then(r => r.json()); speakers = L.speakers; for (const s of Object.values(L.scenes)) Object.assign(all, s); lines = L; void lines;
      story = D.story || null; await jump(); if (story?.done) return story.hero;
      const hide = v => { document.querySelector('#loading').style.visibility = v ? 'hidden' : ''; }, plain = v => document.querySelector('#loading').classList.toggle('bare', v), card = async (...a) => { plain(true); boot.pause?.(true); try { const v = ui.card(...a); performance.mark('ward:card'); return await v; } finally { plain(false); boot.pause?.(false); } };
      if (!story && D.place) { const v = await card('<h1>Ward</h1><p>There is a new beginning to this game, from the moment you wake up. You can play it now, or carry on where you left off. It is in the settings too.</p>', [['old', 'Carry on where I left off'], ['new', 'Play the beginning', 'plain']]); if (v === 'old') { story = D.story = { hero: 'man', done: true, tone: {} }; return 'man'; } }
      if (!story) await card(NOTE, [['ok', 'Continue']]);
      else if (!story.again) { if (await card('<h1>Ward</h1><p>Welcome back.</p>', [['go', 'Carry on'], ['new', 'Start again', 'plain']]) === 'new') story = null; }
      else await card('<h1>Ward</h1><p>From the beginning.</p>', [['go', 'Wake up']]);
      if (!story) { const { choose } = await import('./choose.js'); boot.pause?.(true); const hero = await choose({ renderer, surface, say: (w, k) => boot.step(w, k), open: () => hide(true) }); hide(false); boot.pause?.(false); story = { hero, scene: 'wake', mark: 'start', tone: {} }; D.world = 'real'; D.at = null; }
      delete story.again; D.story = story; if (D.place !== 'ward') D.at = null; D.place = 'ward'; if (['wake', 'doctor'].includes(story.scene) || story.scene === 'about' && story.mark === 'start') D.world = 'real'; if (story.scene === 'guide') D.world = 'magic'; if (story.scene === 'back') D.world = 'real';
      voice.load(soon(OPENING[Math.max(0, OPENING.findIndex(s => s.id === story.scene))].steps)); return story.hero;
    },
    // after a place has been built
    async enter(s) {
      stage = s; guide = odd = null; head.clear(); for (const set of sets(s.place)) voice.know(set); keep = { doors: s.place.doors, mobs: s.place.mobs }; nights?.arrived(); late = false; dressed(s); if (story?.done && ['home', 'ward', 'station', 'unit'].includes(s.place.id)) { if (s.place.id === 'home' || ['station', 'unit'].includes(s.place.id) && story.walks || story.nights?.scene) await chapter(); if (home) { await outing(); const next = home.rec.scene || home.next, wakes = !!nights?.wakes(s), meet = s.place.id === 'home' && (next === 'door' || !!home.rec.scene || wakes); await home.enter(s, { covered: meet }); if (meet && ['door', 'living', 'kitchen', 'yard', 'found', 'walk'].includes(next)) { pre = true; early = 0; ui.held(true); if (next === 'found') { lid.k = lid.to = 0; ui.lids(0); } } if (wakes) { pre = true; early = 0; ui.held(true); lid.k = lid.to = 0; ui.lids(0); } walks?.enter(s); nights?.enter(s); } gate(); } if (s.place.id === 'ward' && story?.done && story.home?.scene === 'ride' && story.home.mark !== 'start') { pre = true; early = 0; ui.held(true); lid.k = lid.to = 0; ui.lids(0); } if (s.place.id === 'ward' && api.active) { const { createOddities } = await import('./oddities.js'); odd = createOddities(s); odd.show(true); } },
    // once its other world stands: the guide lives in the ward whether or not there is a story on
    async grown(s) { if (s.place.id === 'home' && home) return home.grown(s); if (s.place.id !== 'ward') return; const { createGuide } = await import('./guide.js'); if (stage !== s) return; guide = createGuide(s); if (!api.active) guide.wake(); },
    leave() { if (talker || running) { token++; hush?.(); } home?.leave(); walks?.leave(); nights?.leave(); running = pre = false; mouse = null; guide?.dispose(); odd?.dispose(); guide = odd = stage = null; },
    begin() {
      odd?.show(false); if (pre && nights?.wakes(stage)) return; if (!npcs()) { if (pre && home?.family) return; pre = false; if (!running) ui.held(false); if (story?.done && home && stage.place.id === 'home') { const s = stage; home.make().then(() => { if (stage === s) { home.begin(); walks?.begin(); nights?.begin(); } }); } else if (story?.done && OUT.has(stage.place.id)) after(); return; }
      npcs().onTap = n => { home?.tap(n); if (!talker && game.after.reply(n)) return; if (n.id !== 'visitor' || !(free || story?.done) || talker) return; if (story.done && !voice.ctx) return; if (home?.rec.done.leave && !home.rec.bye) { home.rec.bye = 1; voice.load(['l_joan'], { add: true }).then(() => say('l_joan', { view: false })); return; } say(joan++ % 2 ? 'a_joan2' : 'a_joan1', { view: false }); }; if (story?.done && npcs().of('visitor')) voice.load(['a_joan1', 'a_joan2', 'a_door'].map(file)); if (story?.done) { faces([who('nurse'), who('doctor'), who('visitor')]); after(); } if (!api.active) return; stage.place = { ...stage.place, doors: [], mobs: [] }; if (stage.twin.world === 'magic') ENTER.lesson(); play(); },
    // before the player moves
    steer(dt, looking) {
      if (!running && !talker && !pre) return; sinceLook = looking ? 0 : sinceLook + dt; if (running || pre) player.hold ||= held || pre;
      let f = focus?.(); if (f && !Number.isFinite(f.x + f.y + f.z)) f = null; if (f) focusAt.copy(f); if (f && sinceLook > 1.5 && lid.k > 0.05 || f && lid.k <= 0.05) { const yaw = Math.atan2(camAt.x - f.x, camAt.z - f.z), pitch = Math.atan2(f.y - camAt.y, Math.hypot(f.x - camAt.x, f.z - camAt.z)), k = 1 - Math.exp(-dt * (inBed ? 2.6 : 2.2)); rig.yaw += wrap(yaw - rig.yaw) * k; if (rig.view === 'first') rig.pitch += (clamp(pitch - rig.camera.fov * (person && close > 0.01 ? beast ? 0.0004 : 0.0024 : 0.0012), -1, 1.2) - rig.pitch) * k; }
      if (inBed) { rig.yaw = EAST + clamp(wrap(rig.yaw - EAST), -1.35, 1.35); rig.pitch = clamp(rig.pitch, -0.75, 1.2); }
    },
    // after the camera has been placed and the bodies moved
    update(dt, camera) {
      t += dt; if (lid.k !== lid.to) { const d = lid.to - lid.k; lid.k += Math.sign(d) * Math.min(Math.abs(d), lid.v * dt); } ui.lids(lid.k >= 1 ? 1 : soft(lid.k)); ui.haze(running && inBed && rec.scene === 'wake' ? Math.max(0, 0.85 - lid.k) * 0.55 : 0);
      if (rise) { rise.t += dt / 2.2; if (rise.t >= 1) { rise = null; inBed = 0; } else inBed = 1 - soft(clamp((rise.t - 0.15) / 0.85, 0, 1)); }
      if (inBed && player.character) {
        const p = player.character; if (p.pose === 'lie') { p.setOpacity(1); p.meshes[1].visible = false; p.object.position.set(BED[0], 0, BED[1]); p.object.rotation.set(0, Math.PI / 2, 0); p.object.updateMatrixWorld(true); const b = p.rig.B; b.eye_l.getWorldPosition(eye); b.eye_r.getWorldPosition(V); eye.add(V).multiplyScalar(0.5); eye.x += 0.07; eye.y += 0.05 + Math.sin(t * 1.25) * 0.003; }
        else if (!p.rig?.B) eye.set(-3.85, 1.0, 1.15); const k = inBed, up = rise ? Math.sin(Math.min(1, rise.t * 1.1) * Math.PI) * 0.12 : 0; V.copy(eye); camera.position.lerp(V, k); camera.position.y += up; if (rise) camera.rotateZ(Math.sin(rise.t * Math.PI) * 0.07); camera.updateMatrixWorld();
      }
      // down on the grass next to somebody
      if (pre && (home?.family || nights?.wakes(stage) && npcs()?.of('doctor')) && !work.covered && (early += dt) > 0.7) { const night = nights?.wakes(stage); pre = false; if (night) { late = !!npcs(); if (npcs()) npcs().onTap ||= n => home?.tap(n); } else home.begin(); if (night) nights.begin(); }
      sit.k += (sit.to - sit.k) * (1 - Math.exp(-dt * 2.2)); if (sit.k > 0.002) { camera.position.y -= 0.78 * sit.k; camera.updateMatrixWorld(); }
      // in a conversation the picture closes in on whoever is speaking
      { const on = running && person && !huge && focus && sinceLook > 1.5 && held && rig.view === 'first' ? 1 : 0; close += (on - close) * (1 - Math.exp(-dt * 1.7)); if (close > 0.002) { const far = Math.hypot(camAt.x - focusAt.x, camAt.z - focusAt.z), to = Math.min(camera.fov, camera.aspect < 1 ? beast ? clamp(95 / Math.max(1, far), 26, 56) : 50 : beast ? clamp(60 / Math.max(1, far), 20, 44) : 40); camera.fov += (to - camera.fov) * soft(close); camera.updateProjectionMatrix(); } }
      camAt.copy(camera.position); sound.update(dt);
      home?.update(dt, camera); walks?.update(dt, camera); nights?.update(dt, camera); if (guide) guide.update(dt, camera.position); if (odd) odd.update(dt, camera);
      if (talker) { const p = talker.at(); if (p) { V.copy(p).sub(camAt); const a = wrap(Math.atan2(-V.x, -V.z) - rig.yaw), half = Math.atan(Math.tan(camera.fov * Math.PI / 360) * camera.aspect); ui.from(Math.abs(a) > half ? (a > 0 ? -1 : 1) : 0); } }
      if (running && mouse) { if (docile && mouse.up) { mouse.aware = 0; mouse.wary = 0; if (hits) docile = false; } if (learning && !cast && mouse?.up) { mouse.health = Math.max(mouse.health, mouse.max * 0.45); mouse.hp = mouse.health / mouse.max; } const f = game.fight; if (f.active && !beaten && f.health < 40 && !low) { low = true; extra.push(lowLine); f.health = Math.min(f.most, f.health + 45); sound.play('sparkle'); } if (f.active && f.health < 14) f.health = 14; if (beaten) mouse = null; }
      if (rec === story && running && free && !warned && !talker && Math.hypot(player.pos.x - 0.9, player.pos.z - 4.6) < 1.1) { warned = true; say('a_door', { view: false }); }
      if (waits.length) { const l = waits; waits = []; for (const w of l) if (w.id === token) { if (skip && !w.firm || w.f()) w.res(); else waits.push(w); } }
    },
  };
  return api;
}

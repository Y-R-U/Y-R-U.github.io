// The people of a place after an episode: they start, come, ask, lose patience, and in the end somebody rings for help. How much is in js/game/react.js, the words in crowd_lines.js.
// Fetched with everything a fight takes (js/game/after.js grow), so it is there before the world can change. n.taken: somebody is busy with the hero, the routines of the place leave him alone.
import * as THREE from 'three';
import { reach } from '../people/ear.js';
import { TUNE } from './tuning.js';
import { REACT } from './crowd_lines.js';
import { placeOf, cool, note, mended, stage as stageOf, relieve } from './react.js';
import { createNav, boundsOf } from '../mobs/nav.js';
import { CAST } from '../people/index.js';
import { createParty } from './party.js';
import { turnWhile, CANCELLED } from '../engine/turn.js';
const T = TUNE.react, WHO = { home: ['mum', 'dad'], ward: ['nurse', 'doctor', 'frank', 'visitor', 'priya'], park: ['gardener', 'lady'], road: ['kel', 'jo'], bush: ['moss', 'fern'], site: ['nev'], docks: ['nell', 'gus'] }, CALLER = { ward: ['nurse'], park: ['gardener'], road: ['kel'], bush: ['moss', 'fern'], site: ['nev'], docks: ['nell'] }, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), euler = new THREE.Euler(), chest = new THREE.Vector3(), palm = new THREE.Vector3(), by = new THREE.Quaternion();
// arms of somebody who sits or lies, right and left: [raised, out, bent, turned in]. Whoever stands has gestures of his own (js/people/move/poses.js)
const GESTURE = { flinch: ['start', 1, 0], mouth: ['mouth', 1, 80], phone: ['ear', 1, 80] };
// whoever sits: ways of being frightened, one after the other. Where the palms go, from the breastbone, then how the back, the shoulders and the head turn; away: from the hero
const SIT = { clutch: { r: [-0.06, 0.235, 0.20], l: [0.065, 0.225, 0.205], high: 0.10 }, sink: { r: [0.09, -0.09, 0.20], l: [-0.08, -0.05, 0.225], low: -0.16, high: 0.32, head: 0.12 }, away: { r: [-0.07, -0.20, 0.20], l: [0.0, 0.17, 0.155], turn: 0.34, high: 0.10 }, cardigan: { r: [0.05, 0.155, 0.15], l: [-0.045, 0.085, 0.175], high: 0.16, head: 0.10 } }, WAYS = { frank: ['clutch', 'sink'], visitor: ['cardigan', 'away', 'sink'], priya: ['sink', 'cardigan', 'away'] };

export function createCrowd({ game, player, rig, story, after, npcs, forge, clock }) {
  const R = after.state.react ||= {}, said = R.said ||= {}, P = R.places ||= {}, camera = rig.camera, eyes = () => camera.position, q = new THREE.Quaternion(), a = new THREE.Quaternion(), v = new THREE.Vector3(), w = new THREE.Vector3();
  let stage = null, crew = null, list = [], t = 0, nav = null, queue = [], call = null, speaker = null, mute = 0, party = null, folk = null, base = null, phone = null, throwOver = null, hello = 0, greeted = false, busy = 0;
  const id = () => stage?.place.id, room = (x = player.pos.x, z = player.pos.z) => stage.place.roomAt(x, z), far = n => Math.hypot(n.def.x - player.pos.x, n.def.z - player.pos.z), toward = n => Math.atan2(player.pos.x - n.def.x, player.pos.z - n.def.z), real = () => stage.twin.world === 'real' && !stage.twin.switching, here = () => placeOf(P, id(), clock());
  const level = n => stageOf(here(), n.id), feel = (n, m) => { n.mood = m; const f = n.person.face; if (f) f.feel(m); else n.person.faced?.().then(g => g.feel(n.mood)); };
  // on another floor of the flats nobody has heard a thing
  const upstairs = () => { const L = stage.place.storey, n = stage.folk?.nev; return !!n && L(n.def.x, n.def.z) !== L(player.pos.x, player.pos.z); };
  // who is about just now; the parents and the staff arrive after the place has opened
  function gather() {
    let c = id() === 'home' ? game.family?.() : id() === 'ward' ? npcs() : id() === 'park' ? stage.folk?.gardener : id() === 'road' || id() === 'docks' || id() === 'site' && !upstairs() ? stage.folk?.crew : id() === 'bush' ? folk?.ready?.crew : null; if (id() === 'park' && c && folk?.ready) c = both(c, folk.ready.crew); const l = c && WHO[id()].map(k => c.of(k)).filter(Boolean); if (!c || !l.length) return false; if (l.length === list.length && l.every((n, i) => n === list[i])) return true; crew = c; list = l;
    for (const n of list) { if (n.crowd) continue; const own = id() === 'ward' && CAST.find(c => c.id === n.id) || n.def; n.crowd = { act: null, k: 0, was: null, till: 0, shove: 0, sx: 0, sz: 0, follow: 0, base: { x: own.x, z: own.z, yaw: own.yaw, pose: n.def.pose, opts: n.def.opts } }; if (n.own) { const old = n.own.update; n.own.update = (m, s) => { old?.call(n.own, m, s); if (n.crowd) pose(n, s); }; n.crowd.off = () => { n.own.update = old; }; } } if (!phone) makePhone(true); return true;
  }
  // there before anybody rings, or its shader would be built in the frame it is first seen in
  function makePhone(soon) { const s = stage, m = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.145, 0.07), new THREE.MeshStandardMaterial({ color: '#1d2226', roughness: 0.4 })); m.castShadow = m.receiveShadow = false; phone = { o: m, of: null }; s.lighting.adopt(m); if (soon) forge.build(s.scene, forge.meshes(m), turnWhile(() => stage === s), { whole: false }).catch(e => { if (e !== CANCELLED) console.error('ward: the telephone', e); }); }
  // two sets of people treated as one
  const both = (a, b) => { const of = n => n.of === b ? b : a; return { of: k => a.of(k) || b.of(k), go: (n, ...r) => of(n).go(n, ...r), place: (n, ...r) => of(n).place(n, ...r), pose: (n, ...r) => of(n).pose(n, ...r) }; };
  // strangers out for a walk; made once everything else here is
  async function stroll() {
    if (folk || !forge || !['park', 'bush'].includes(id()) || !(stage.twin.open || stage.twin.never) || game.quality === 'low') return; const s = stage, mine = folk = { ready: null };
    try { const { createStrollers, whoWalks } = await import('./strollers.js'), who = whoWalks(s.place.id), turn = turnWhile(() => stage === s && folk === mine); if (!who.length || stage !== s) return; const f = await createStrollers({ who, stage: s, player, rig, game, forge, turn, say: (n, kind) => { if (!story() && !speaker && !queue.length && !game.talking?.()) say(n, kind); }, reply: n => api.reply(n) }); if (stage !== s || folk !== mine) f.dispose(); else { mine.ready = f; gather(); } } catch (e) { if (e !== CANCELLED) console.error('ward: nobody out for a walk', e); }
  }
  // the next way of being frightened of somebody who sits
  const seated = n => { const l = WAYS[n.id] || ['clutch'], c = n.crowd; c.way = (c.way ?? here().n + 1) + 1; return l[c.way % l.length]; };
  // ---- walking
  function walk(n, x, z, pace = 1.2) { if (n.shy) { if (n.rect) { n.rect.x = n.rect.z = 999; n.solid = false; } const dx = x - n.def.x, dz = z - n.def.z, l = Math.hypot(dx, dz) || 1; let k = 0; while (k < l && stage.world.free(n.def.x + dx / l * (k + 0.3), n.def.z + dz / l * (k + 0.3))) k += 0.3; if (k < 0.6) return null; k = Math.min(k, l); crew.go(n, [[n.def.x + dx / l * k, n.def.z + dz / l * k]], { pace }); return { path: n.path }; } if (n.still) crew.pose(n, 'stand'); if (crew.walk) return crew.walk(n, x, z, { yaw: Math.atan2(player.pos.x - x, player.pos.z - z), pace }); if (!nav) nav = createNav({ world: stage.world, ...boundsOf(stage.world) }); const r = n.rect, keep = r && [r.x, r.z]; if (r) r.x = r.z = 999; nav.ready(); const s = nav.path(n.def.x, n.def.z, x, z, 0.21); if (keep) [r.x, r.z] = keep; if (!s.path?.length) return null; crew.go(n, s.path.slice(1), { pace }); return s; }
  // a free spot at that distance: on the side they are on, or, from far off, where the hero can see them come
  function spot(n, d) {
    const p = player.pos, own = far(n) < 5 && room(n.def.x, n.def.z) === room(), from = own ? Math.atan2(n.def.x - p.x, n.def.z - p.z) : rig.yaw + Math.PI + (list.indexOf(n) % 2 ? -0.42 : 0.42);
    for (const r of [d, d + 0.5, d - 0.5]) for (const k of [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1, 1.6, -1.6, 2.2, -2.2]) { const x = p.x + Math.sin(from + k) * r, z = p.z + Math.cos(from + k) * r; if (stage.world.free(x, z) && room(x, z) === room() && !list.some(o => o !== n && Math.hypot(o.def.x - x, o.def.z - z) < 0.65)) return { x, z }; } return null;
  }
  // somebody he does not know goes a few steps off and watches from there
  function apart(n) { if (n.rect) { n.rect.x = n.rect.z = 999; n.solid = false; } const d = far(n), D = T.walkers.apart; if (d > D) return; const p = player.pos, a0 = Math.atan2(n.def.x - p.x, n.def.z - p.z); let best = null, m = 0.5; for (const k of [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) { const sx = Math.sin(a0 + k), sz = Math.cos(a0 + k); let r = 0; while (r < D + 1 - d && stage.world.free(n.def.x + sx * (r + 0.3), n.def.z + sz * (r + 0.3))) r += 0.3; const x = n.def.x + sx * r, z = n.def.z + sz * r, g = Math.hypot(x - p.x, z - p.z) - d; if (g > m + 0.2) { m = g; best = [x, z]; } } if (best) walk(n, ...best, 1.55); }
  const come = (n, d, pace) => { if (n.shy) { apart(n); return; } if (room(n.def.x, n.def.z) === room() && far(n) < d + 0.5) { if (n.path.length) crew.go(n, [], { pace }); return; } const s = spot(n, d); if (s) walk(n, s.x, s.z, pace); };
  function back(n, d) { const p = player.pos, l = far(n) || 1, x = n.def.x + (n.def.x - p.x) / l * d, z = n.def.z + (n.def.z - p.z) / l * d; if (n.still || n.path.length) return; const r = n.rect, was = r && r.x; if (r) r.x = 999; const ok = stage.world.free(x, z) && room(x, z) === room(n.def.x, n.def.z); if (r) r.x = was; if (!ok) return; if (r) { r.x = r.z = 999; n.solid = false; } n.crowd.shove = 0.42; n.crowd.sx = (x - n.def.x) / 0.42; n.crowd.sz = (z - n.def.z) / 0.42; }
  const act = (n, name) => { const c = n.crowd, was = c.act; if (was === name) return; c.act = name; if (n.still) return; const g = GESTURE[name]; if (g) n.person.move?.gesture?.(...g); else if (GESTURE[was]) n.person.move?.hush?.(); }, fold = (n, yes) => n.person.move?.rest?.(yes ? 'folded' : 'sides'), gesture = (n, name) => { if (!n.still) n.person.move?.gesture?.(name, Math.random() < 0.5 ? 1 : 0); };
  function take(n, seconds) { n.taken = true; n.crowd.till = t + seconds; n.gaze = eyes; n.bend = 0; if (n.job) n.job = null; n.carry = false; if (crew.skip) { crew.skip(); crew.quiet = true; } }
  function release(n, home = true) {
    const c = n.crowd; if (!n.taken) return; n.taken = false; n.gaze = null; c.act = null; c.follow = 0; n.next = undefined; fold(n, false); if (crew.skip) crew.quiet = false; const l = level(n); feel(n, l > 1 ? 'worry' : 'rest'); if (!home || !['ward', 'road', 'site', 'docks'].includes(id())) return;
    const b = c.base; if (Math.hypot(n.def.x - b.x, n.def.z - b.z) > 0.25) { walk(n, b.x, b.z, 0.95); c.back = true; }
  }
  // ---- words. Lines of a kind take turns, and the save remembers where they were
  function line(who, kind) { const l = REACT[who]?.[kind]; if (!l) return null; const k = who + ':' + kind, i = (said[k] ?? -1) + 1; said[k] = i; return l[i % l.length]; }
  function say(n, kind, delay = 0, then = null) { const text = REACT[n.id]?.[kind] && kind; if (text) queue.push({ n, kind, at: t + delay, then }); else then?.(); }
  function speak(o) {
    const n = o.n, text = line(n.id, o.kind), s = Math.max(2.6, 1.4 + text.length * 0.06), from = t; hush(); game.say(n.label === 'Gardener' && game.save.data.story?.walks?.done?.merv ? 'Merv' : n.label, text, o.kind === 'daylight' ? 'daylight' : 'react', 0); mute = t + s; speaker = { n, till: t + s, then: o.then }; n.gaze ||= eyes;
    n.mouth = () => t - from > text.length / 15 ? 0 : Math.max(0, 0.35 + 0.4 * Math.sin(t * 13) * Math.sin(t * 4.3) + 0.2 * Math.sin(t * 21)); if (n.talk !== undefined && !n.taken) n.talk = s; const held = n.crowd?.act === 'mouth' || n.crowd?.act === 'phone'; if (!held) n.person.move?.say?.({ id: 'react', text, time: () => t - from }); if (held) return; if (o.kind === 2 || o.kind === 'told') gesture(n, 'calm');
  }
  function hush() { if (!speaker) return; const s = speaker; speaker = null; s.n.mouth = null; if (!['mouth', 'phone'].includes(s.n.crowd?.act)) s.n.person.move?.hush?.(); if (!s.n.taken) s.n.gaze = null; s.then?.(); }

  // ---- after an episode
  const inHouse = () => id() === 'home';
  // the world is about to turn back: whoever heard it is already on the way, just out of sight
  function brace() {
    if (!gather() || call) return; for (const n of list) { if (n.still || !n.here || n.shy) continue; const d = far(n); if (d < 5 && room(n.def.x, n.def.z) === room() || d > T.heard) continue; const s = spot(n, 2.3); if (!s) continue; const r = walk(n, s.x, s.z, 1.9); if (!r) continue; const path = n.path; let left = 4.6, i = path.length - 1, x = path[i]?.[0], z = path[i]?.[1];
      while (i > 0 && left > 0) { const [u, o] = path[i - 1], l = Math.hypot(u - x, o - z); if (l >= left) { x += (u - x) * left / l; z += (o - z) * left / l; left = 0; break; } left -= l; x = u; z = o; i--; }
      n.taken = true; n.crowd.till = t + 8; const unseen = room(x, z) !== room() || Math.abs(wrap(Math.atan2(player.pos.x - x, player.pos.z - z) - rig.yaw)) > 0.95; if (left > 0 || !unseen || i < 0) continue; const rest = path.slice(i).map(p => [...p]); crew.place(n, x, z, Math.atan2(player.pos.x - x, player.pos.z - z)); crew.go(n, rest, { pace: 1.9 }); }
  }
  function returned(wreck) {
    const now = clock(), saw = {}; if (!gather()) { note(here(), { wreck, saw }, now); return; } queue = []; for (const n of list) { if (!n.here) continue; const d = far(n), same = room(n.def.x, n.def.z) === room(); if (d < T.see && (same || !inHouse())) saw[n.id] = 1; else if (d < T.heard) saw[n.id] = 0.75; }
    const p = note(here(), { wreck, saw }, now); if (id() === 'bush' && list.some(n => saw[n.id] && level(n) > 1)) R.told = now; if (call) return; busy = t; let first = null; const l = list.filter(n => saw[n.id]).sort((x, y) => far(x) - far(y)); for (const n of l) { const s = level(n), c = n.crowd; if (!s) continue; take(n, T.hold[s] + (n.id === 'mum' ? 3 : 0)); c.stage = s; c.back = false; c.follow = s > 1 ? 2.2 : 0; if (n.still) { act(n, seated(n)); feel(n, 'surprise'); } else if (n.shy) { if (n.path.length) crew.go(n, [], { pace: 1 }); if (far(n) < 9) act(n, 'flinch'); feel(n, 'surprise'); c.follow = 0; } else if (far(n) < 8 && room(n.def.x, n.def.z) === room()) { if (n.path.length) crew.go(n, [], { pace: 1 }); act(n, 'flinch'); feel(n, 'surprise'); back(n, 0.65); } else { feel(n, 'worry'); come(n, 2.2, 1.9); } }
    // one after the other, the nearest first; whoever is more upset has more to say
    const able = l.filter(n => REACT[n.id]).sort((x, y) => level(y) - level(x) || (saw[y.id] - saw[x.id]) || far(x) - far(y)); first = able.find(n => n.id !== R.first) || able[0]; if (!first) return; R.first = first.id; say(first, saw[first.id] < 1 && level(first) < 3 && REACT[first.id].noise ? 'noise' : level(first), 0.7); const next = able.filter(n => n !== first), some = Math.min(level(first) - 1 + (id() === 'ward' ? 1 : 0), 2); for (let i = 0; i < some && next[i]; i++) say(next[i], level(next[i]), 4 + i * 4); void p;
  }
  // the first fright is over: how each of them stands there from now on
  function settle(n) {
    const c = n.crowd, s = c.stage; if (n.shy) { act(n, null); feel(n, 'worry'); apart(n); c.till = t + 14 + 16 * s; if (s > 2) fold(n, true); return; } if (n.still && s < 3 && s > 1 || n.still && s > 2 && n.id !== 'visitor') { feel(n, 'worry'); act(n, seated(n)); return; } act(n, null); if (!n.still && far(n) > 3.4) come(n, 2.3, 1.8); if (s === 1) { feel(n, n.still ? 'worry' : 'soft'); if (!n.still) gesture(n, 'chest'); return; } if (n.still && s < 3) { feel(n, 'worry'); act(n, n.id === 'visitor' ? null : 'clutch'); return; }
    if (s === 2) { feel(n, 'worry'); if (id() === 'road' || id() === 'docks' || id() === 'site') c.follow = 3.4; return; }
    // upset: Dad and Nina shut like a door, Mum is close to tears, Joan gets up and goes, the men on the road pack up
    c.follow = 2.7; if (n.id === 'mum') { feel(n, 'sad'); act(n, 'mouth'); } else if (n.id === 'dad' || n.id === 'nurse' || n.id === 'gardener') { feel(n, n.id === 'nurse' ? 'tired' : 'sad'); fold(n, true); } else if (n.id === 'visitor') { c.follow = 0; feel(n, 'tired'); act(n, null); walk(n, 1.55, 3.35, 0.95); fold(n, true); c.till = t + 70; } else if (n.id === 'kel' || n.id === 'jo' || n.id === 'nev') { c.follow = 0; feel(n, 'worry'); const p = player.pos, l = far(n) || 1; walk(n, n.def.x + (n.def.x - p.x) / l * 6, n.def.z + (n.def.z - p.z) / l * 6, 1.5); c.till = t + 80; } else if (n.still) { feel(n, 'worry'); act(n, 'clutch'); } else feel(n, 'worry');
    if (n.id === 'nurse') guard(n);
  }
  // Nina stands between the hero and Frank's bed
  function guard(n) { const p = player.pos, f = crew.of('frank'); if (!f) return; const dx = f.def.x - p.x, dz = f.def.z - p.z, l = Math.hypot(dx, dz) || 1, k = Math.min(1.5, l * 0.55), x = p.x + dx / l * k, z = p.z + dz / l * k; if (stage.world.free(x, z)) { walk(n, x, z, 1.5); n.crowd.follow = 0; } }

  // ---- somebody rings
  function ring(to, load, hard) {
    if (!gather()) return false; const ids = CALLER[id()] || (hard && to === 'station' ? ['dad', 'mum'] : (here().calls % 2 ? ['mum', 'dad'] : ['dad', 'mum'])), n = ids.map(k => crew.of(k)).find(o => o?.here); if (!n) return false; for (const o of list) if (o.taken && o !== n) o.crowd.till = Math.max(o.crowd.till, t + 30); queue = [];
    call = { phase: 'ring', t: 0, by: n, to, load, hard: !!hard, talks: 0, more: 0, place: id() }; take(n, 400); n.crowd.follow = 0; n.crowd.stage = 3; n.crowd.mood = busy; fold(n, false); feel(n, 'worry'); come(n, 2.5, 1.4); if (!hard || to !== 'station' || id() !== 'home') act(n, 'phone'); game.noise?.('dial', n.def); const p = here(); p.calls++; fetchParty(to);
    const told = hard && to === 'station' && n.id === 'dad' ? 'police' : 'told'; const face = () => { act(n, null); feel(n, 'sad'); n.crowd.follow = 2.2; say(n, told, 0.5, () => { if (call) { call.phase = 'fair'; call.t = 0; } }); }; if (told === 'police') face(); else say(n, 'ring', 1.6, face); game.tell('react', { what: 'ring', who: n.id, place: id(), to }); return true;
  }
  const fair = () => call.hard ? T.hard : Math.min(T.most, T.fair + call.more);
  function phoning(dt) {
    call.t += dt; const n = call.by, p = here(); if (call.phase === 'fair') { if (!call.word && call.t > (call.hard ? 3 : 9)) { call.word = 1; if (far(n) < 5) say(n, 'fair'); } if (call.t < fair() || speaker || queue.length) return;
      if (!call.hard && call.talks > 1 && !p.open && clock() - (p.mercy ?? -1e9) > T.mercy) { p.mercy = clock(); relieve(p, 0.75); const c = call; call = null; dismiss(); say(n, 'off'); n.crowd.till = t + 9; feel(n, 'soft'); game.tell('react', { what: 'off', who: n.id, place: c.place }); return; }
      call.phase = 'come'; call.t = 0; if (party?.ready) { for (const o of list) if (o !== n && o.here && !o.still) { take(o, 100); o.crowd.stage = Math.max(2, o.crowd.stage || 0); o.crowd.mood = busy; o.crowd.follow = 2.9; feel(o, 'worry'); } party.ready.begin(); } else { game.noise?.('door', n.def); say(n, 'here', 0.6, leaveNow); } }
    else if (call.phase === 'come' && call.t > (party?.ready ? 150 : 26)) leaveNow();
  }
  function leaveNow() { if (!call || call.phase === 'gone') return; const c = call; c.phase = 'gone'; relieve(here()); R.why = { from: c.place, to: c.to, at: clock() }; game.tell('react', { what: 'taken', place: c.place, to: c.to }); after.bring(c.to, c.load); }
  // who comes: made while somebody is still on the telephone. All is well again: everything put right, talked to, and not twice running
  const calm = () => !!call && !call.hard && call.talks > 1 && !here().open && clock() - (here().mercy ?? -1e9) > T.mercy;
  async function fetchParty(to) {
    if (party || !forge) return; const s = stage, mine = party = { ready: null }, amb = to !== 'station' && s.place.id === 'home', which = here().calls % 2 ? 'sergeant' : 'constable', turn = turnWhile(() => stage === s && party === mine);
    try {
      const p = await createParty({ who: amb ? ['pat', 'olu'] : [which], cast: async () => amb ? (await import('../people/crew.js')).AMBULANCE : (await import('../people/officers.js')).OFFICERS, stage: s, game, player, rig, forge, turn, feel, say: (n, kind, d, then) => say(n, kind, d, then), calm, taken: leaveNow, caller: () => call?.by, left: () => {
        const p = here(), c = call; p.mercy = clock(); relieve(p, 0.75); call = null; if (!c) return; say(c.by, 'left', 0.5); for (const o of list) if (o.taken) o.crowd.till = t + 11; feel(c.by, 'soft'); game.tell('react', { what: 'off', who: c.by.id, place: c.place });
      } }); if (stage !== s || party !== mine) p.dispose(); else mine.ready = p;
    } catch (e) { if (party === mine) party = null; if (e !== CANCELLED) console.error('ward: nobody could come', e); }
  }

  const dismiss = () => { party?.ready?.dispose(); party = null; };

  // ---- arms, after everybody has moved
  // a bone turned on top of what it does anyway. Whoever is far off is not moved every frame, so last time's turn is taken back first
  function lean(n, b, x, y, z) { if (!b) return; const m = (n.crowd.bent ||= new Map()), o = m.get(b) || { from: new THREE.Quaternion(), to: new THREE.Quaternion() }; if (m.has(b) && b.quaternion.equals(o.to)) b.quaternion.copy(o.from); else o.from.copy(b.quaternion); b.quaternion.multiply(q.setFromEuler(euler.set(x, y, z))); o.to.copy(b.quaternion); m.set(b, o); }
  function act1(n, c) { const B = n.person.rig.B, P = SIT[c.was], k = c.k; if (!P) return; const w = P.turn ? -Math.sign(wrap(toward(n) - n.o.rotation.y) || 1) * P.turn * k : 0; if (P.low || P.high || w) { lean(n, B.spine_01, (P.low || 0) * k, w * 0.6, 0); lean(n, B.spine_03, (P.high || 0) * k, w * 0.7, 0); } if (P.head || w) lean(n, B.head, (P.head || 0) * k, w * 1.1, 0); n.o.updateWorldMatrix(true, true); chest.setFromMatrixPosition(B.spine_03.matrixWorld); B.spine_03.getWorldQuaternion(a); by.copy(a); for (const h of ['r', 'l']) reach(n.person, h, palm.set(...P[h]).applyQuaternion(by).add(chest), [h === 'l' ? 0.6 : -0.6, -1, 0.1], by, k); }
  function pose(n, dt) {
    const c = n.crowd, on = !!c.act && (!!SIT[c.act] && n.still || c.act === 'phone'); if (on && c.was && c.was !== c.act && c.k > 0.25) { c.k *= Math.exp(-dt * 6); act1(n, c); return; } c.k += ((on && !n.person.move?.rising ? 1 : 0) - c.k) * (1 - Math.exp(-dt * (on ? 5 : 3.5))); if (on) c.was = c.act; if (c.k < 0.01 || !c.was) { if (phone && phone.of === n) phone.o.visible = false; return; }
    const B = n.person.rig.B; if (c.was === 'phone') { hold(n, B, on ? c.k : 0); return; } act1(n, c);
  }
  // Frank's blanket lies over his knees until he needs it. One mesh, one draw call
  function blanket(n) {
    const g = new THREE.PlaneGeometry(0.86, 0.96, 10, 22).rotateX(-Math.PI / 2), p = g.attributes.position, col = []; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), side = Math.min(1, Math.abs(z) / 0.40); p.setY(i, 0.245 * Math.sqrt(Math.max(0, 1 - side ** 2.6)) + 0.008 * Math.sin(x * 21 + z * 4) + 0.006 * Math.sin(z * 26) - (side > 0.98 ? 0.05 : 0)); const e = x < -0.38 ? 1.25 : 1, k = 0.9 + 0.1 * Math.sin(x * 60) * Math.sin(z * 60); col.push(0.27 * e * k, 0.42 * e * k, 0.50 * e * k); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); const o = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide })); o.castShadow = o.receiveShadow = false; o.userData.dynamic = true; stage.lighting.adopt(o); o.position.set(n.def.x + 0.62, 0.70, n.def.z); throwOver = { o, k: 0, x: n.def.x }; stage.scene.add(o);
  }
  function hold(n, B, k) {
    if (!phone) makePhone();
    if (phone.of !== n) { phone.of = n; n.o.add(phone.o); } n.o.updateWorldMatrix(true, false); B.middle_01_r.updateWorldMatrix(true, false); B.head.updateWorldMatrix(true, false); v.setFromMatrixPosition(B.middle_01_r.matrixWorld); n.o.worldToLocal(v); w.setFromMatrixPosition(B.head.matrixWorld); n.o.worldToLocal(w); phone.o.visible = k > 0.5; const g = Math.sign(v.x - w.x) || -1; phone.o.position.set(w.x + g * 0.094, w.y + 0.01, w.z + 0.04); phone.o.rotation.set(-0.45, 0, g * -0.10);
  }

  const api = {
    get strollers() { return folk?.ready || null; }, get call() { return call; }, get party() { return party?.ready || null; }, get list() { return list; }, get busy() { return !!call || queue.length > 0 || list.some(n => n.taken); }, brace, returned, ring, places: P, level: k => stageOf(here(), k),
    // for as long as they have not got over it nobody makes small talk
    get grave() { return !!stage && !!P[id()] && clock() - P[id()].last < 240 && stageOf(P[id()], null) > 1; },
    sawRepair(n) {
      if (speaker || story() || !real() || !n.here || !REACT[n.id]?.daylight) return false;
      speak({ n, kind: 'daylight' });
      return true;
    },
    mended(points) { if (!stage) return; mended(here(), points); if (call?.phase === 'fair') call.more += T.tidy; },
    // tapped. True: there was something to say about it, so nothing else is said
    reply(n) {
      if (!n || !stage || !REACT[n.id] || story()) return false; if (!list.includes(n)) return false; if (speaker?.n === n || queue.some(o => o.n === n)) return true; if (call?.phase === 'fair' || call && party?.ready?.waiting) { call.talks++; if (n === call.by && !call.word) { call.word = 1; say(n, 'fair'); return true; } } const s = level(n); if (s < 2 || clock() - here().last > 420 && !call || !REACT[n.id]['ask' + s]) return !!call; if (t < mute - 0.4) return true; say(n, 'ask' + s); return true;
    },
    enter(s) { stage = s; crew = nav = null; list = []; queue = []; call = speaker = null; greeted = false; hello = 0; busy = -99; const p = P[s.place.id]; if (p) cool(p, clock()); },
    leave() {
      if (call && call.phase !== 'gone' && id()) { here().gone = clock(); relieve(here(), 0.85); } for (const n of list) { n.taken = false; n.crowd?.off?.(); delete n.crowd; } if (phone) { phone.o.removeFromParent(); phone.o.geometry.dispose(); phone.o.material.dispose(); } if (throwOver) { throwOver.o.removeFromParent(); throwOver.o.geometry.dispose(); throwOver.o.material.dispose(); } party?.ready?.dispose(); folk?.ready?.dispose(); base = folk = null; stage = crew = nav = call = speaker = party = phone = throwOver = null; list = []; queue = [];
    },
    update(dt) {
      if (!stage) return; t += dt; if (!folk && (base = (base || 0) + dt) > 3) stroll(); folk?.ready?.update(dt); if (story()) { if (queue.length || call || party || list.some(n => n.taken)) { queue.length = 0; hush(); if (call && call.phase !== 'gone') call = null; dismiss(); for (const n of list) { n.crowd.act = null; if (n.taken) release(n, false); } } return; } if (speaker && t > speaker.till) hush(); if (!real()) return;
      if (queue.length && !speaker && t >= queue[0].at && t > mute && !game.talking?.()) { const o = queue.shift(); if (o.n && o.n.here) speak(o); else o.then?.(); }
      if (call && call.phase !== 'gone') phoning(dt); if (party?.ready && party.ready.phase !== 'ready') party.ready.update(dt); if (!list.length) { if ((hello += dt) > 1) { hello = 0; gather(); } return; }
      for (const n of list) {
        const c = n.crowd; if (c.shove > 0) { const d = Math.min(dt, c.shove); n.def.x += c.sx * d; n.def.z += c.sz * d; c.shove -= dt; } if (c.back && !n.path.length && !n.taken) { c.back = false; n.def.x = c.base.x; n.def.z = c.base.z; n.def.yaw = c.base.yaw; if (c.base.pose) crew.pose(n, c.base.pose, c.base.opts); }
        if (!n.taken) continue; if (!n.still && !n.path.length) n.def.yaw = toward(n); if (c.act === 'flinch' && t - busy > 1.3 || n.still && c.mood !== busy && t - busy > 1.6) { c.mood = busy; settle(n); } else if (!n.still && c.act !== 'flinch' && c.mood !== busy && t - busy > 1.6 && !n.path.length) { c.mood = busy; settle(n); }
        if (c.follow && !n.path.length && t > (c.look || 0)) { c.look = t + 0.7; const d = far(n); if (d > c.follow + 2.2 || room(n.def.x, n.def.z) !== room() && d < 14 && d > 3) come(n, c.follow, 1.25); else if (d < 1.1 && c.stage > 1) back(n, 0.6); } if (t > c.till && speaker?.n !== n && !(call && call.by === n)) release(n);
      }
      // he comes in, and they have not forgotten; or he has just been brought
      if (!greeted && real() && !game.busy && !after.busy && (hello += dt) > 3) greet();
    },
    late(dt) { if (!stage) return; for (const n of list) if (!n.own && n.crowd && (n.crowd.act || n.crowd.k > 0.01)) pose(n, dt); if (party?.ready && party.ready.phase !== 'ready') party.ready.late(dt); if (id() === 'ward') { const f = crew?.of?.('frank'); if (f && !throwOver) blanket(f); if (throwOver) { throwOver.o.visible = real(); const to = ['clutch', 'sink'].includes(f?.crowd?.act) ? 1 : 0; if (Math.abs(to - throwOver.k) > 0.002) { throwOver.k += (to - throwOver.k) * (1 - Math.exp(-dt * (to ? 6 : 1.2))); throwOver.o.position.x = throwOver.x + 0.62 - 0.50 * throwOver.k; throwOver.o.position.y = 0.70 + 0.055 * throwOver.k; throwOver.o.rotation.z = -0.13 * throwOver.k; } } } },
    // for tests and pictures
    act(who, name) { const n = list.find(o => o.id === who); if (name === 'fold') fold(n, true); else act(n, name); },
  };
  return api;
  function greet() {
    const p = here(), now = clock(); if (id() === 'home' && R.told !== undefined) { const n = nearest(); if (!n || now - R.told > 2400) { if (n) delete R.told; else return; } else { delete R.told; greeted = true; n.taken || take(n, 10); feel(n, 'worry'); say(n, 'bush'); return; } } if (p.gone !== undefined) { const n = nearest(); if (!n) return; delete p.gone; greeted = true; if (now - p.at < 1800) { n.taken || take(n, 9); say(n, 'gone', 0, null); } return; }
    if (R.why?.to === id() && now - R.why.at < 900) { if (id() !== 'ward') { greeted = true; return; } const n = crew.of('nurse'); if (!n?.here || far(n) > 6.5) return; greeted = true; const from = R.why.from; R.why = null; take(n, 10); feel(n, 'soft'); say(n, from === 'home' ? 'why' : 'whypark'); return; }
    if (stageOf(p, null) < 2 || now - p.last > 1500 || now - p.last < 40) { greeted = true; return; } const n = nearest(); if (!n || !REACT[n.id].hello) return; greeted = true; take(n, 10); feel(n, 'worry'); say(n, 'hello');
  }
  function nearest() { let b = null; for (const n of list) if (n.here && REACT[n.id] && far(n) < 6 && (!b || far(n) < far(b))) b = n; return b; }
}

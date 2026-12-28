// The people of a place after an episode: they start, come, ask, lose patience, and in the end somebody rings for help. How much is in js/game/react.js, the words in crowd_lines.js.
// Fetched with everything a fight takes (js/game/after.js grow), so it is there before the world can change. n.taken: somebody is busy with the hero, the routines of the place leave him alone.
import * as THREE from 'three';
import { TUNE } from './tuning.js';
import { REACT } from './crowd_lines.js';
import { placeOf, cool, note, mended, stage as stageOf, relieve } from './react.js';
import { createNav, boundsOf } from '../mobs/nav.js';
import { CAST } from '../people/index.js';
const T = TUNE.react, WHO = { home: ['mum', 'dad'], ward: ['nurse', 'doctor', 'frank', 'visitor', 'priya'], park: ['gardener'], road: ['kel', 'jo'] }, CALLER = { ward: ['nurse'], park: ['gardener'], road: ['kel'] }, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
// arms of somebody who sits or lies, right and left: [raised, out, bent, turned in]. Whoever stands has gestures of his own (js/people/move/poses.js)
const CLUTCH = { r: [-0.52, -0.02, -1.95, 1.35], l: [-0.46, -0.02, -1.85, 1.35] }, GESTURE = { flinch: ['start', 1, 0], mouth: ['mouth', 1, 80], phone: ['ear', 1, 80] };
const DOOR = { ward: [0.9, 4.3, 0.9, 3.7] };

export function createCrowd({ game, player, rig, story, after, npcs, forge, clock }) {
  const R = after.state.react ||= {}, said = R.said ||= {}, P = R.places ||= {}, camera = rig.camera, eyes = () => camera.position, q = new THREE.Quaternion(), a = new THREE.Quaternion(), v = new THREE.Vector3(), w = new THREE.Vector3();
  let stage = null, crew = null, list = [], t = 0, nav = null, queue = [], call = null, speaker = null, mute = 0, cop = null, phone = null, throwOver = null, hello = 0, greeted = false, busy = 0;
  const id = () => stage?.place.id, room = (x = player.pos.x, z = player.pos.z) => stage.place.roomAt(x, z), far = n => Math.hypot(n.def.x - player.pos.x, n.def.z - player.pos.z), toward = n => Math.atan2(player.pos.x - n.def.x, player.pos.z - n.def.z), real = () => stage.twin.world === 'real' && !stage.twin.switching, here = () => placeOf(P, id(), clock());
  const level = n => stageOf(here(), n.id), feel = (n, m) => { n.mood = m; const f = n.person.face; if (f) f.feel(m); else n.person.faced?.().then(g => g.feel(n.mood)); };
  // who is about just now; the parents and the staff arrive after the place has opened
  function gather() {
    const c = id() === 'home' ? game.family?.() : id() === 'ward' ? npcs() : id() === 'park' ? stage.folk?.gardener : id() === 'road' ? stage.folk?.crew : null, l = c && WHO[id()].map(k => c.of(k)).filter(Boolean); if (!c || !l.length) return false; if (c === crew && l.length === list.length) return true; crew = c; list = l;
    for (const n of list) { if (n.crowd) continue; const own = id() === 'ward' && CAST.find(c => c.id === n.id) || n.def; n.crowd = { act: null, k: 0, was: null, till: 0, shove: 0, sx: 0, sz: 0, follow: 0, base: { x: own.x, z: own.z, yaw: own.yaw, pose: n.def.pose, opts: n.def.opts } }; if (n.own) { const old = n.own.update; n.own.update = (m, s) => { old?.call(n.own, m, s); if (n.crowd) pose(n, s); }; n.crowd.off = () => { n.own.update = old; }; } } return true;
  }
  // ---- walking
  function walk(n, x, z, pace = 1.2) { if (n.still) crew.pose(n, 'stand'); if (crew.walk) return crew.walk(n, x, z, { yaw: Math.atan2(player.pos.x - x, player.pos.z - z), pace }); if (!nav) nav = createNav({ world: stage.world, ...boundsOf(stage.world) }); const r = n.rect, keep = r && [r.x, r.z]; if (r) r.x = r.z = 999; nav.ready(); const s = nav.path(n.def.x, n.def.z, x, z, 0.21); if (keep) [r.x, r.z] = keep; if (!s.path?.length) return null; crew.go(n, s.path.slice(1), { pace }); return s; }
  // a free spot at that distance: on the side they are on, or, from far off, where the hero can see them come
  function spot(n, d) {
    const p = player.pos, own = far(n) < 5 && room(n.def.x, n.def.z) === room(), from = own ? Math.atan2(n.def.x - p.x, n.def.z - p.z) : rig.yaw + Math.PI + (list.indexOf(n) % 2 ? -0.42 : 0.42);
    for (const r of [d, d + 0.5, d - 0.5]) for (const k of [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1, 1.6, -1.6, 2.2, -2.2]) { const x = p.x + Math.sin(from + k) * r, z = p.z + Math.cos(from + k) * r; if (stage.world.free(x, z) && room(x, z) === room() && !list.some(o => o !== n && Math.hypot(o.def.x - x, o.def.z - z) < 0.65)) return { x, z }; } return null;
  }
  const come = (n, d, pace) => { if (room(n.def.x, n.def.z) === room() && far(n) < d + 0.5) { if (n.path.length) crew.go(n, [], { pace }); return; } const s = spot(n, d); if (s) walk(n, s.x, s.z, pace); };
  function back(n, d) { const p = player.pos, l = far(n) || 1, x = n.def.x + (n.def.x - p.x) / l * d, z = n.def.z + (n.def.z - p.z) / l * d; if (n.still || n.path.length) return; const r = n.rect, was = r && r.x; if (r) r.x = 999; const ok = stage.world.free(x, z) && room(x, z) === room(n.def.x, n.def.z); if (r) r.x = was; if (!ok) return; if (r) { r.x = r.z = 999; n.solid = false; } n.crowd.shove = 0.42; n.crowd.sx = (x - n.def.x) / 0.42; n.crowd.sz = (z - n.def.z) / 0.42; }
  const act = (n, name) => { const c = n.crowd, was = c.act; if (was === name) return; c.act = name; if (n.still) return; const g = GESTURE[name]; if (g) n.person.move?.gesture?.(...g); else if (GESTURE[was]) n.person.move?.hush?.(); }, fold = (n, yes) => n.person.move?.rest?.(yes ? 'folded' : 'sides'), gesture = (n, name) => { if (!n.still) n.person.move?.gesture?.(name, Math.random() < 0.5 ? 1 : 0); };
  function take(n, seconds) { n.taken = true; n.crowd.till = t + seconds; n.gaze = eyes; n.bend = 0; if (n.job) n.job = null; n.carry = false; if (crew.skip) { crew.skip(); crew.quiet = true; } }
  function release(n, home = true) {
    const c = n.crowd; if (!n.taken) return; n.taken = false; n.gaze = null; c.act = null; c.follow = 0; n.next = undefined; fold(n, false); if (crew.skip) crew.quiet = false; const l = level(n); feel(n, l > 1 ? 'worry' : 'rest'); if (!home || id() !== 'ward' && id() !== 'road') return;
    const b = c.base; if (Math.hypot(n.def.x - b.x, n.def.z - b.z) > 0.25) { walk(n, b.x, b.z, 0.95); c.back = true; }
  }
  // ---- words. Lines of a kind take turns, and the save remembers where they were
  function line(who, kind) { const l = REACT[who]?.[kind]; if (!l) return null; const k = who + ':' + kind, i = (said[k] ?? -1) + 1; said[k] = i; return l[i % l.length]; }
  function say(n, kind, delay = 0, then = null) { const text = REACT[n.id]?.[kind] && kind; if (text) queue.push({ n, kind, at: t + delay, then }); else then?.(); }
  function speak(o) {
    const n = o.n, text = line(n.id, o.kind), s = Math.max(2.6, 1.4 + text.length * 0.06), from = t; hush(); game.say(n.label === 'Gardener' && game.save.data.story?.walks?.done?.merv ? 'Merv' : n.label, text, 'react', 0); mute = t + s; speaker = { n, till: t + s, then: o.then }; n.gaze ||= eyes;
    n.mouth = () => t - from > text.length / 15 ? 0 : Math.max(0, 0.35 + 0.4 * Math.sin(t * 13) * Math.sin(t * 4.3) + 0.2 * Math.sin(t * 21)); if (n.talk !== undefined && !n.taken) n.talk = s; const held = n.crowd?.act === 'mouth' || n.crowd?.act === 'phone'; if (!held) n.person.move?.say?.({ id: 'react', text, time: () => t - from }); if (held) return; if (o.kind === 2 || o.kind === 'told') gesture(n, 'calm');
  }
  function hush() { if (!speaker) return; const s = speaker; speaker = null; s.n.mouth = null; if (!['mouth', 'phone'].includes(s.n.crowd?.act)) s.n.person.move?.hush?.(); if (!s.n.taken) s.n.gaze = null; s.then?.(); }

  // ---- after an episode
  const inHouse = () => id() === 'home';
  // the world is about to turn back: whoever heard it is already on the way, just out of sight
  function brace() {
    if (!gather() || call) return; for (const n of list) { if (n.still || !n.here) continue; const d = far(n); if (d < 5 && room(n.def.x, n.def.z) === room() || d > T.heard) continue; const s = spot(n, 2.3); if (!s) continue; const r = walk(n, s.x, s.z, 1.9); if (!r) continue; const path = n.path; let left = 4.6, i = path.length - 1, x = path[i]?.[0], z = path[i]?.[1];
      while (i > 0 && left > 0) { const [u, o] = path[i - 1], l = Math.hypot(u - x, o - z); if (l >= left) { x += (u - x) * left / l; z += (o - z) * left / l; left = 0; break; } left -= l; x = u; z = o; i--; }
      n.taken = true; n.crowd.till = t + 8; const unseen = room(x, z) !== room() || Math.abs(wrap(Math.atan2(player.pos.x - x, player.pos.z - z) - rig.yaw)) > 0.95; if (left > 0 || !unseen || i < 0) continue; const rest = path.slice(i).map(p => [...p]); crew.place(n, x, z, Math.atan2(player.pos.x - x, player.pos.z - z)); crew.go(n, rest, { pace: 1.9 }); }
  }
  function returned(wreck) {
    const now = clock(), saw = {}; if (!gather()) { note(here(), { wreck, saw }, now); return; } queue = []; for (const n of list) { if (!n.here) continue; const d = far(n), same = room(n.def.x, n.def.z) === room(); if (d < T.see && (same || !inHouse())) saw[n.id] = 1; else if (d < T.heard) saw[n.id] = 0.75; }
    const p = note(here(), { wreck, saw }, now); if (call) return; busy = t; let first = null; const l = list.filter(n => saw[n.id]).sort((x, y) => far(x) - far(y)); for (const n of l) { const s = level(n), c = n.crowd; if (!s) continue; take(n, T.hold[s] + (n.id === 'mum' ? 3 : 0)); c.stage = s; c.back = false; c.follow = s > 1 ? 2.2 : 0; if (n.still) { act(n, 'clutch'); feel(n, 'surprise'); } else if (far(n) < 8 && room(n.def.x, n.def.z) === room()) { if (n.path.length) crew.go(n, [], { pace: 1 }); act(n, 'flinch'); feel(n, 'surprise'); back(n, 0.65); } else { feel(n, 'worry'); come(n, 2.2, 1.9); } }
    // one after the other, the nearest first; whoever is more upset has more to say
    const able = l.filter(n => REACT[n.id]).sort((x, y) => level(y) - level(x) || (saw[y.id] - saw[x.id]) || far(x) - far(y)); first = able.find(n => n.id !== R.first) || able[0]; if (!first) return; R.first = first.id; say(first, saw[first.id] < 1 && level(first) < 3 && REACT[first.id].noise ? 'noise' : level(first), 0.7); const next = able.filter(n => n !== first), some = Math.min(level(first) - 1 + (id() === 'ward' ? 1 : 0), 2); for (let i = 0; i < some && next[i]; i++) say(next[i], level(next[i]), 4 + i * 4); void p;
  }
  // the first fright is over: how each of them stands there from now on
  function settle(n) {
    const c = n.crowd, s = c.stage; act(n, null); if (!n.still && far(n) > 3.4) come(n, 2.3, 1.8); if (s === 1) { feel(n, n.still ? 'worry' : 'soft'); if (!n.still) gesture(n, 'chest'); return; } if (n.still && s < 3) { feel(n, 'worry'); act(n, n.id === 'visitor' ? null : 'clutch'); return; }
    if (s === 2) { feel(n, 'worry'); if (id() === 'road') c.follow = 3.4; return; }
    // upset: Dad and Nina shut like a door, Mum is close to tears, Joan gets up and goes, the men on the road pack up
    c.follow = 2.7; if (n.id === 'mum') { feel(n, 'sad'); act(n, 'mouth'); } else if (n.id === 'dad' || n.id === 'nurse' || n.id === 'gardener') { feel(n, n.id === 'nurse' ? 'tired' : 'sad'); fold(n, true); } else if (n.id === 'visitor') { c.follow = 0; feel(n, 'tired'); act(n, null); walk(n, 1.55, 3.35, 0.95); fold(n, true); c.till = t + 70; } else if (n.id === 'kel' || n.id === 'jo') { c.follow = 0; feel(n, 'worry'); const p = player.pos, l = far(n) || 1; walk(n, n.def.x + (n.def.x - p.x) / l * 6, n.def.z + (n.def.z - p.z) / l * 6, 1.5); c.till = t + 80; } else if (n.still) { feel(n, 'worry'); act(n, 'clutch'); } else feel(n, 'worry');
    if (n.id === 'nurse') guard(n);
  }
  // Nina stands between the hero and Frank's bed
  function guard(n) { const p = player.pos, f = crew.of('frank'); if (!f) return; const dx = f.def.x - p.x, dz = f.def.z - p.z, l = Math.hypot(dx, dz) || 1, k = Math.min(1.5, l * 0.55), x = p.x + dx / l * k, z = p.z + dz / l * k; if (stage.world.free(x, z)) { walk(n, x, z, 1.5); n.crowd.follow = 0; } }

  // ---- somebody rings
  function ring(to, load, hard) {
    if (!gather()) return false; const ids = CALLER[id()] || (hard && to === 'station' ? ['dad', 'mum'] : (here().calls % 2 ? ['mum', 'dad'] : ['dad', 'mum'])), n = ids.map(k => crew.of(k)).find(o => o?.here); if (!n) return false; for (const o of list) if (o.taken && o !== n) o.crowd.till = Math.max(o.crowd.till, t + 30); queue = [];
    call = { phase: 'ring', t: 0, by: n, to, load, hard: !!hard, talks: 0, more: 0, place: id() }; take(n, 400); n.crowd.follow = 0; n.crowd.stage = 3; n.crowd.mood = busy; fold(n, false); feel(n, 'worry'); come(n, 2.5, 1.4); if (!hard || to !== 'station' || id() !== 'home') act(n, 'phone'); game.noise?.('dial', n.def); const p = here(); p.calls++; if (id() === 'ward') fetchCop();
    const told = hard && to === 'station' && n.id === 'dad' ? 'police' : 'told'; const face = () => { act(n, null); feel(n, 'sad'); n.crowd.follow = 2.2; say(n, told, 0.5, () => { if (call) { call.phase = 'fair'; call.t = 0; } }); }; if (told === 'police') face(); else say(n, 'ring', 1.6, face); game.tell('react', { what: 'ring', who: n.id, place: id(), to }); return true;
  }
  const fair = () => call.hard ? T.hard : Math.min(T.most, T.fair + call.more);
  function phoning(dt) {
    call.t += dt; const n = call.by, p = here(); if (call.phase === 'fair') { if (!call.word && call.t > (call.hard ? 3 : 9)) { call.word = 1; if (far(n) < 5) say(n, 'fair'); } if (call.t < fair() || speaker || queue.length) return;
      if (!call.hard && call.talks > 1 && !p.open && clock() - (p.mercy ?? -1e9) > T.mercy) { p.mercy = clock(); relieve(p, 0.75); const c = call; call = null; say(n, 'off'); n.crowd.till = t + 9; feel(n, 'soft'); game.tell('react', { what: 'off', who: n.id, place: c.place }); return; }
      call.phase = 'come'; call.t = 0; if (cop?.n) arrive(); else { game.noise?.('door', n.def); say(n, 'here', 0.6, leaveNow); } }
    else if (call.phase === 'come' && call.t > 26) leaveNow();
  }
  function leaveNow() { if (!call || call.phase === 'gone') return; const c = call; c.phase = 'gone'; relieve(here()); R.why = { from: c.place, to: c.to, at: clock() }; game.tell('react', { what: 'taken', place: c.place, to: c.to }); after.bring(c.to, c.load); }
  // an officer, built while Nina is still on the telephone
  async function fetchCop() {
    if (cop || !forge) return; const s = stage, mine = cop = { n: null, crew: null }, [{ createFamily }, { OFFICERS }, { turnWhile }] = await Promise.all([import('../people/family.js'), import('../people/officers.js'), import('../engine/turn.js')]), turn = turnWhile(() => stage === s), which = here().calls % 2 ? 'sergeant' : 'constable', [x, z] = DOOR.ward;
    try { const f = await createFamily({ cast: OFFICERS.filter(o => o.id === which).map(o => ({ ...o, x, z })), scene: s.scene, camera, surface: document.querySelector('#view'), world: s.world, player, quality: game.quality, labels: document.querySelector('#hud'), adopt: o => s.lighting.adopt(o), turn, prepare: o => forge.build(s.scene, forge.meshes(o), turn, { whole: false }) }); if (stage !== s || cop !== mine) { f.dispose(); return; } f.show(f.list[0], false); f.quiet = true; cop.crew = f; cop.n = f.list[0]; } catch (e) { if (cop === mine) cop = null; void e; }
  }
  function arrive() { const n = cop.n, [x, z, x1, z1] = DOOR.ward; n.crowd = { act: null, k: 0 }; game.noise?.('door', { x, z }); cop.crew.place(n, x, z, Math.PI); n.gaze = eyes; feel(n, 'soft'); const s = spot(n, 1.7) || { x: x1, z: z1 }; cop.crew.walk(n, s.x, s.z, { yaw: () => toward(n), pace: 1.15 }); say(call.by, 'here', 0.4); say(n, 'arrive', 3.2); say(n, 'goes', 5, leaveNow); }

  // ---- arms, after everybody has moved
  function arm(B, s, [up, out, low, twist], k) { const g = s === 'l' ? 1 : -1; B['upperarm_' + s].quaternion.slerp(a.setFromAxisAngle(X, up).premultiply(q.setFromAxisAngle(Z, g * out)), k); B['lowerarm_' + s].quaternion.slerp(a.setFromAxisAngle(X, low).multiply(q.setFromAxisAngle(Y, -g * twist)), k); }
  function pose(n, dt) {
    const c = n.crowd, on = !!c.act && (c.act === 'clutch' || c.act === 'phone'); c.k += ((on && !n.person.move?.rising ? 1 : 0) - c.k) * (1 - Math.exp(-dt * (on ? 5 : 3.5))); if (on) c.was = c.act; if (c.k < 0.01 || !c.was) { if (phone && phone.of === n) phone.o.visible = false; return; }
    const B = n.person.rig.B; if (c.was === 'phone') { hold(n, B, on ? c.k : 0); return; } arm(B, 'r', CLUTCH.r, c.k); arm(B, 'l', CLUTCH.l, c.k);
  }
  // Frank's blanket lies over his knees until he needs it. One mesh, one draw call
  function blanket(n) {
    const g = new THREE.PlaneGeometry(0.86, 0.96, 10, 22).rotateX(-Math.PI / 2), p = g.attributes.position, col = []; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), side = Math.min(1, Math.abs(z) / 0.40); p.setY(i, 0.245 * Math.sqrt(Math.max(0, 1 - side ** 2.6)) + 0.008 * Math.sin(x * 21 + z * 4) + 0.006 * Math.sin(z * 26) - (side > 0.98 ? 0.05 : 0)); const e = x < -0.38 ? 1.25 : 1, k = 0.9 + 0.1 * Math.sin(x * 60) * Math.sin(z * 60); col.push(0.27 * e * k, 0.42 * e * k, 0.50 * e * k); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); const o = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide })); o.castShadow = o.receiveShadow = false; o.userData.dynamic = true; stage.lighting.adopt(o); o.position.set(n.def.x + 0.62, 0.70, n.def.z); throwOver = { o, k: 0, x: n.def.x }; stage.scene.add(o);
  }
  function hold(n, B, k) {
    if (!phone) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.145, 0.07), new THREE.MeshStandardMaterial({ color: '#1d2226', roughness: 0.4 })); m.castShadow = m.receiveShadow = false; phone = { o: m, of: null }; stage.lighting.adopt(m); }
    if (phone.of !== n) { phone.of = n; n.o.add(phone.o); } n.o.updateWorldMatrix(true, false); B.middle_01_r.updateWorldMatrix(true, false); B.head.updateWorldMatrix(true, false); v.setFromMatrixPosition(B.middle_01_r.matrixWorld); n.o.worldToLocal(v); w.setFromMatrixPosition(B.head.matrixWorld); n.o.worldToLocal(w); phone.o.visible = k > 0.5; const g = Math.sign(v.x - w.x) || -1; phone.o.position.set(w.x + g * 0.094, w.y + 0.01, w.z + 0.04); phone.o.rotation.set(-0.45, 0, g * -0.10);
  }

  return {
    get call() { return call; }, get list() { return list; }, get busy() { return !!call || queue.length > 0 || list.some(n => n.taken); }, brace, returned, ring, places: P, level: k => stageOf(here(), k),
    // for as long as they have not got over it nobody makes small talk
    get grave() { return !!stage && !!P[id()] && clock() - P[id()].last < 240 && stageOf(P[id()], null) > 1; },
    mended(points) { if (!stage) return; mended(here(), points); if (call?.phase === 'fair') call.more += T.tidy; },
    // tapped. True: there was something to say about it, so nothing else is said
    reply(n) {
      if (!n || !stage || !REACT[n.id] || story()) return false; if (!list.includes(n)) return false; if (speaker?.n === n || queue.some(o => o.n === n)) return true; if (call?.phase === 'fair') { call.talks++; if (n === call.by && !call.word) { call.word = 1; say(n, 'fair'); return true; } } const s = level(n); if (s < 2 || clock() - here().last > 420 && !call || !REACT[n.id]['ask' + s]) return !!call; if (t < mute - 0.4) return true; say(n, 'ask' + s); return true;
    },
    enter(s) { stage = s; crew = nav = null; list = []; queue = []; call = speaker = null; greeted = false; hello = 0; busy = -99; const p = P[s.place.id]; if (p) cool(p, clock()); },
    leave() {
      if (call && call.phase !== 'gone' && id()) { here().gone = clock(); relieve(here(), 0.85); } for (const n of list) { n.taken = false; n.crowd?.off?.(); delete n.crowd; } if (phone) { phone.o.removeFromParent(); phone.o.geometry.dispose(); phone.o.material.dispose(); } if (throwOver) { throwOver.o.removeFromParent(); throwOver.o.geometry.dispose(); throwOver.o.material.dispose(); } cop?.crew?.dispose(); stage = crew = nav = call = speaker = cop = phone = throwOver = null; list = []; queue = [];
    },
    update(dt) {
      if (!stage) return; t += dt; if (story()) { if (queue.length || call || list.some(n => n.taken)) { queue.length = 0; hush(); if (call && call.phase !== 'gone') call = null; for (const n of list) { n.crowd.act = null; if (n.taken) release(n, false); } } return; } if (speaker && t > speaker.till) hush(); if (!real()) return;
      if (queue.length && !speaker && t >= queue[0].at && t > mute && !game.talking?.()) { const o = queue.shift(); if (o.n.here) speak(o); else o.then?.(); }
      if (call && call.phase !== 'gone') phoning(dt); if (!list.length) { if ((hello += dt) > 1) { hello = 0; gather(); } return; }
      for (const n of list) {
        const c = n.crowd; if (c.shove > 0) { const d = Math.min(dt, c.shove); n.def.x += c.sx * d; n.def.z += c.sz * d; c.shove -= dt; } if (c.back && !n.path.length && !n.taken) { c.back = false; n.def.x = c.base.x; n.def.z = c.base.z; n.def.yaw = c.base.yaw; if (c.base.pose) crew.pose(n, c.base.pose, c.base.opts); }
        if (!n.taken) continue; if (!n.still && !n.path.length) n.def.yaw = toward(n); if (c.act === 'flinch' && t - busy > 1.3 || n.still && c.mood !== busy && t - busy > 1.6) { c.mood = busy; settle(n); } else if (!n.still && c.act !== 'flinch' && c.mood !== busy && t - busy > 1.6 && !n.path.length) { c.mood = busy; settle(n); }
        if (c.follow && !n.path.length && t > (c.look || 0)) { c.look = t + 0.7; const d = far(n); if (d > c.follow + 2.2 || room(n.def.x, n.def.z) !== room() && d < 14 && d > 3) come(n, c.follow, 1.25); else if (d < 1.1 && c.stage > 1) back(n, 0.6); } if (t > c.till && speaker?.n !== n && !(call && call.by === n)) release(n);
      }
      // he comes in, and they have not forgotten; or he has just been brought
      if (!greeted && real() && !game.busy && !after.busy && (hello += dt) > 3) greet();
    },
    late(dt) { if (!stage) return; for (const n of list) if (!n.own && n.crowd && (n.crowd.act || n.crowd.k > 0.01)) pose(n, dt); if (cop?.n?.here) cop.crew.update(dt); if (id() === 'ward') { const f = crew?.of?.('frank'); if (f && !throwOver) blanket(f); if (throwOver) { throwOver.o.visible = real(); const to = f?.crowd?.act === 'clutch' ? 1 : 0; if (Math.abs(to - throwOver.k) > 0.002) { throwOver.k += (to - throwOver.k) * (1 - Math.exp(-dt * (to ? 6 : 1.2))); throwOver.o.position.x = throwOver.x + 0.62 - 0.50 * throwOver.k; throwOver.o.position.y = 0.70 + 0.055 * throwOver.k; throwOver.o.rotation.z = -0.13 * throwOver.k; } } } },
    // for tests and pictures
    act(who, name) { const n = list.find(o => o.id === who); if (name === 'fold') fold(n, true); else act(n, name); },
  };
  function greet() {
    const p = here(), now = clock(); if (p.gone !== undefined) { const n = nearest(); if (!n) return; delete p.gone; greeted = true; if (now - p.at < 1800) { n.taken || take(n, 9); say(n, 'gone', 0, null); } return; }
    if (R.why?.to === id() && now - R.why.at < 900) { if (id() !== 'ward') { greeted = true; return; } const n = crew.of('nurse'); if (!n?.here || far(n) > 6.5) return; greeted = true; const from = R.why.from; R.why = null; take(n, 10); feel(n, 'soft'); say(n, from === 'home' ? 'why' : 'whypark'); return; }
    if (stageOf(p, null) < 2 || now - p.last > 1500 || now - p.last < 40) { greeted = true; return; } const n = nearest(); if (!n || !REACT[n.id].hello) return; greeted = true; take(n, 10); feel(n, 'worry'); say(n, 'hello');
  }
  function nearest() { let b = null; for (const n of list) if (n.here && REACT[n.id] && far(n) < 6 && (!b || far(n) < far(b))) b = n; return b; }
}

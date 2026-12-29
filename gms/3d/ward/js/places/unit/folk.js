// Who is about in the unit: Desmond, Wren, Walter, Kit, Ines and four hens; the front door; and the small things one can do with them. Same shape as js/places/station/folk.js.
//   offer(p) -> { text, need, done() }   something to do here, held like tidying; js/game/index.js asks
//   custody: js/game/after.js { stay }   the hero lives here for a few days when stay is set; js/game/stay.js counts them
import * as THREE from 'three';
import { createFamily } from '../../people/family.js';
import { PEOPLE, SPOTS, ROUND, LINES, EVENINGS, AGAIN, BOARD, CALLER, DOOR, FINDS, GAME, SONG, WHOLE } from '../../people/unit.js';
import { quad } from '../../props/geo.js';
import { mat } from '../kit.js';
import { land } from '../../engine/land.js';
import { region } from './art.js';
import { createHens } from './hens.js';
import { roomAt } from './plan.js';
import { turnOf } from '../../game/turns.js';
import { createDoings } from '../doings.js';
import { createFinds, NEST, VINE, PIECE, TABLE } from './finds.js';
const far = (a, x, z) => Math.hypot(a.x - x, a.z - z), STAFF = ['desmond', 'wren'];
export async function createFolk({ camera, surface, world, player, twin, lighting, quality, labels, turn, prepare, say, busy, door, sound = () => {}, seen = null, custody = null, rig = null, found = () => {}, choose = null, random = Math.random }) {
  const group = new THREE.Group(); group.name = 'folk'; group.userData.dynamic = true; const stay = () => custody?.stay || null;
  const crew = await createFamily({ cast: PEOPLE, scene: group, camera, surface, world, player, quality, labels, turn, prepare: null, adopt: o => { twin.paintPerson(o, true); lighting.adopt(o); } }); await turn(true);
  const hens = createHens({ land: (x, z) => land.at(x, z) }), yard = new THREE.Group(); yard.name = 'hens'; yard.add(hens.mesh); twin.paintPerson(yard, true); lighting.adopt(yard); yard.add(hens.blobs); group.add(yard);
  // what the hero has painted: the newest on the easel, the others on the line
  const show = new THREE.Group(), sheets = [1, 2, 3].map(i => { const g = quad(1, 1, region('mine' + i)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(12).fill(1), 3)); const m = new THREE.Mesh(g, mat('paintings')); m.visible = false; m.scale.set(0.5, 0.386, 1); show.add(m); return m; }); lighting.adopt(show); group.add(show);
  const ROT = { easel3: -1.4, dryingline1: Math.PI / 2 }; function hang() { const n = custody?.painted || 0; sheets.forEach((m, i) => { m.matrixAutoUpdate = false; m.visible = false; if (i >= Math.min(3, n) && !(n > 3)) return; const last = i === (n - 1) % 3, id = last ? 'easel3' : 'dryingline1', e = twin.sim.get(id); if (!e || e.step) return; const at = last ? [0, 1.03, 0.078] : [[-0.05, 0.36, 0.78][i], 1.76, 0.058], M = new THREE.Matrix4().makeRotationY(ROT[id]).setPosition(e.x, 0, e.z).multiply(new THREE.Matrix4().makeRotationX(last ? -0.165 : 0).setPosition(...at)); m.matrix.copy(M.scale(new THREE.Vector3(last ? 0.5 : 0.34, last ? 0.386 : 0.263, 1))); m.visible = true; }); }
  const made = (custody?.state || {}).made ||= {}, nth = () => (custody?.visits || 1) + (stay()?.day || 1) - 2, clutch = () => did.eggs ? 0 : [3, 5, 7, 0][nth() % 4], did = {}, things = createFinds({ found: made.piece || 0 }); twin.paintPerson(things.group, true); lighting.adopt(things.group); group.add(things.group); await turn(true);
  await prepare(group); hang();
  door.join(world); door.set(!stay() || !!stay().free, true); const [desmond, wren, walter, kit, ines] = crew.list, view = new THREE.Vector3(), eyes = () => view.copy(camera.position), last = {}, when = {}; let doors = 0, t = 0, quiet = 0, opened = door.open, welcomed = false, bye = false, calls = null, doorT = -99;
  const near = n => far(player.pos, n.def.x, n.def.z);
  function speak(n, kind, force = false) { const l = LINES[n.id][kind]; if (!l || api.quiet || !force && quiet > 0) return false; const i = turnOf(n.id + kind, l.length, { force, random }); if (i < 0) return false; quiet = 5 + l[i].length * 0.05; n.talk = 1.2 + l[i].length * 0.05; n.gaze = eyes; n.mouth = () => n.talk > 0.3 ? Math.max(0, 0.35 + 0.4 * Math.sin(t * 13) * Math.sin(t * 4.3) + 0.2 * Math.sin(t * 21)) : 0; crew.stare(n); say(l[i], kind, i, n.id); return true; }
  function tell(n, text, as = '') { quiet = 5 + text.length * 0.05; if (!n) { say(text, 'visit', 0, 'You'); return; } n.talk = 1.2 + text.length * 0.05; n.gaze = eyes; const from = t; n.mouth = () => t - from < text.length / 15 ? Math.max(0, 0.35 + 0.4 * Math.sin(t * 13) * Math.sin(t * 4.3)) : 0; crew.stare(n); say(text, 'visit', 0, as || n.label); }
  const times = () => custody?.visits || 1, met = stay()?.met || {}; if (stay()) stay().met = met;
  const rise = n => { n.play = false; n.bend = 0; if (n.still) crew.pose(n, 'stand'); };
  function send(n, spot, pace = 0.9, now = false) {
    const s = SPOTS[spot]; if (s.sit && twin.sim.get(s.sit[0])?.step || crew.list.some(o => o !== n && o.spot === spot)) return false; rise(n); n.job = null; n.spot = spot; n.gaze = null; n.carry = !!s.cup; n.next = t + 26 + random() * 26;
    if (now) { crew.place(n, s.at[0], s.at[1], s.at[2]); arrive(n); return true; } const w = crew.walk(n, s.at[0], s.at[1], { yaw: s.at[2], pace }); if (!w || far({ x: w.x, z: w.z }, s.at[0], s.at[1]) > (s.sit ? 1.3 : 0.7)) { n.path = []; n.spot = null; return false; } return true;
  }
  function arrive(n) { const s = SPOTS[n.spot]; if (!s || n.still) return; if (s.sit) { if (twin.sim.get(s.sit[0])?.step || far(player.pos, s.at[0], s.at[1]) < 0.55) { n.spot = null; n.next = t + 2; return; } n.def.x = s.at[0]; n.def.z = s.at[1]; n.def.yaw = s.at[2]; crew.pose(n, 'sit', { seat: s.sit[1], depth: s.sit[2], recline: s.sit[3] }); n.next += 40; n.carry = !!s.cup; } n.bend = s.bend ? 0.75 : 0; n.play = !!s.play; }
  function chore(n) { const e = twin.sim.list().filter(q => q.step && q.state !== 'away' && far(player.pos, q.x, q.z) > 1.3 && (n.skip?.[q.id] || 0) < t).sort((a, b) => far(n.def, a.x, a.z) - far(n.def, b.x, b.z))[0]; if (!e) return false; rise(n); const w = crew.walk(n, e.x, e.z); (n.skip ||= {})[e.id] = t + 60; if (!w || far(e, w.x, w.z) > 1.7) { n.path = []; return false; } n.def.yaw = Math.atan2(e.x - w.x, e.z - w.z); n.spot = null; n.carry = false; n.job = { id: e.id, t: 0 }; n.next = t + 20; return true; }
  const closest = (list = crew.list) => list.reduce((a, b) => near(a) < near(b) ? a : b);
  const off = twin.sim.on(ev => {
    if (ev.entity?.id === 'easel3' || ev.entity?.id === 'dryingline1') hang(); if (ev.entry?.by === 'story' || !ev.entity) return; if (ev.type === 'hit' && ev.changed) { const n = closest(); if (near(n) < 9) speak(n, 'broke'); calls = { x: ev.entity.x, z: ev.entity.z }; for (const o of crew.list) if (o.still && SPOTS[o.spot]?.sit?.[0] === ev.entity.id) { rise(o); o.spot = null; o.next = t + 4; } }
    if (ev.type === 'repair' && ev.by === 'player') { const n = closest(); if (near(n) < 8) { quiet = Math.min(quiet, 0); speak(n, 'helped'); } }
  });
  const word = n => n === ines && random() < 0.3 ? 'aside' : 'talk';
  crew.busy = busy; crew.onTap = n => { if (speak(n, word(n), !(n.talk > 0.8) && t - (last.tap ?? -9) > 2.5)) { last.tap = t; custody?.did?.('talk', n.id); n.next = Math.max(n.next || 0, t + 14); } };
  hens.onCluck = k => { if (seen?.().has('garden')) sound('unit:hen', { kind: k, x: 7.2, z: 5 }); };
  // what one can do, and where. once: per day while the hero lives here
  const thing = (id, r, p) => { const e = twin.sim.get(id); return e && e.step < 2 && far(p, e.x, e.z) < r ? e : null; }, bed = p => ['vegbed1', 'vegbed2', 'vegbed3', 'vegbed4', 'vegbed5', 'vegbed6'].find(id => thing(id, 1.75, p) && !did[id]), then = (n, kind, d = 0.8) => { quiet = 0; setTimeout(() => { if (group.parent && !api.quiet) speak(n, kind, true); }, d * 1000); };
  const voice = (w, text) => { quiet = 0; const n = w === 'hero' ? null : crew.of(w === 'Kit, singing' ? 'kit' : w); if (w !== 'hero' && !n) { say(text, 'visit', 0, w); return; } tell(n, text, w === 'Kit, singing' ? w : ''); };
  const doings = createDoings({ crew, player, rig, custody, hush: () => api.quiet, talk: voice, run: k => { kit.play = k === 'play'; }, go: (w, s) => { const n = crew.of(w); if (!n.key) { send(n, s, 1.1); n.next = t + 90; } } });
  const handle = (k, l) => { did[k] = true; doings.play(l, () => { quiet = 4; }); }, ripe = () => { things.eggs(clutch()); things.vine.visible = !did.tomato && nth() % 4 < 3; };
  // three moves against Ines. Two honest ones win
  let match = null, spied = false;
  function move() {
    const m = match; if (!m) return; if (m.n === 3) { const won = m.score > 1; match = null; when.game = t; ines.next = t + 30; if (won) { const first = !made.won; made.won = (made.won || 0) + 1; if (first) doings.play(GAME.won, () => { found('clover'); quiet = 5; }); else tell(ines, GAME.again[(made.won - 2) % GAME.again.length]); } else tell(ines, GAME.lost[(made.lost = (made.lost || 0) + 1) % GAME.lost.length]); return; }
    const q = GAME.moves[(m.from + m.n) % GAME.moves.length]; m.wait = false; tell(ines, q.say); m.at = t + 0.9; m.ask = () => choose(q.ask, i => { if (match !== m) return; const good = i === q.right; if (good) m.score++; m.n++; m.wait = true; quiet = 0; tell(ines, good ? q.yes : q.no); sound('unit:draughts'); m.at = t + 1.6 + (good ? q.yes : q.no).length * 0.05; m.ask = move; });
  }
  function play() { made.games = (made.games || 0) + 1; match = { from: (made.games - 1) * 3 + (made.games > 2 ? 1 : 0), n: 0, score: 0, at: t + 4.6, ask: move }; }
  const DO = [
    { text: 'Look for eggs', icon: 'leaf', need: 1.6, when: p => !did.eggs && far(p, NEST.x, NEST.z) < 1.5 && thing('henhouse1', 3, p), go() { const n = clutch(); handle('eggs', FINDS.eggs[nth() % 4]); did.basket = n > 0; things.eggs(0); custody?.did?.('garden', 'hens'); } },
    { text: 'Hand them over', icon: 'cup', need: 1.0, when: p => did.basket && near(desmond) < 1.7 && !desmond.path.length, go() { did.basket = false; quiet = 0; voice(...FINDS.kitchen[(made.kitchen = (made.kitchen || 0) + 1) - 1 & 3]); desmond.next = t + 12; custody?.did?.('talk', 'desmond'); } },
    { text: 'Try a tomato', icon: 'leaf', need: 1.4, when: p => !did.tomato && far(p, VINE.x, VINE.z) < 1.5, go() { const l = FINDS.tomato[nth() % 4]; handle('tomato', l); things.vine.visible = false; custody?.did?.('garden', 'tomato'); } },
    { text: 'Pick it up', icon: 'piece', need: 0.9, when: () => spied && !made.piece, go() { made.piece = 1; things.piecework(1); handle('piece', FINDS.piece); } },
    { text: 'Put it in', icon: 'piece', need: 1.4, when: p => made.piece === 1 && thing('jigsaw1', 1.7, p), go() { made.piece = 2; things.piecework(2); did.jigsaw = true; doings.play(FINDS.jigsaw, () => { quiet = 5; found('pear'); }); custody?.did?.('talk', 'desmond'); } },
    { text: 'Read the board', icon: 'read', need: 1.2, when: p => !did.board && far(p, SPOTS.board.at[0], SPOTS.board.at[1]) < 1.2, go() { did.board = true; quiet = 0; if (made.piece === 2 && !made.whole) { made.whole = 1; tell(null, WHOLE); } else tell(null, BOARD[(times() - 1 + (stay()?.day || 1) - 1) % BOARD.length]); } },
    { text: 'Have breakfast', icon: 'cup', need: 1.8, when: p => !did.breakfast && thing('breakfast1', 1.75, p), go() { did.breakfast = true; sound('unit:toast'); custody?.did?.('breakfast'); then(closest([desmond, kit, wren]), 'passing'); } },
    { text: 'Make some tea', icon: 'cup', need: 1.6, when: p => !did.breakfast && twin.sim.get('breakfast1').step > 1 && thing('kettle1', 1.4, p), go() { did.breakfast = true; sound('unit:kettle'); custody?.did?.('breakfast'); then(desmond, 'passing'); } },
    { text: 'Paint something', icon: 'brush', need: 2.8, when: p => !did.paint && thing('easel3', 1.35, p), go() { did.paint = true; sound('unit:brush'); custody?.did?.('art', 'paint'); hang(); then(wren, 'paint'); } },
    { text: 'Make a pot', icon: 'brush', need: 2.8, when: p => !did.pot && thing('pottersbench1', 1.25, p), go() { did.pot = true; sound('unit:clay'); custody?.did?.('art', 'pot'); then(wren, 'pot'); } },
    { text: 'Water the greens', icon: 'leaf', need: 2.0, when: p => bed(p), go() { did[bed(player.pos)] = true; sound('unit:water'); custody?.did?.('garden', 'water'); if (near(walter) < 14) then(walter, 'water'); } },
    { text: 'Feed the hens', icon: 'leaf', need: 1.4, when: p => hens.fed < -20 && thing('feeder1', 1.9, p), go() { hens.feed(); sound('unit:grain'); custody?.did?.('garden', 'hens'); if (near(walter) < 16) then(walter, 'hens', 1.6); } },
    { text: 'Play draughts', icon: 'piece', need: 2.4, when: p => !match && t - (when.game ?? -99) > (choose ? 20 : 60) && ines.still && near(ines) < 1.9 && (ines.spot === 'chess' && !twin.sim.get('draughts1').step || ines.spot === 'garden' && !twin.sim.get('draughts2').step), go() { when.game = t; ines.next = t + 40; sound('unit:draughts'); custody?.did?.('talk', 'ines'); then(ines, 'game', 0.6); if (choose) play(); } },
    { text: 'Listen', icon: 'note', need: 2.6, when: () => t - (when.song ?? -99) > 60 && kit.play && kit.still && near(kit) < 2.0, go() { when.song = t; kit.next = t + 40; custody?.did?.('talk', 'kit'); then(kit, 'play', 0.6); } },
  ];
  const api = {
    group, crew, door, hens, get quiet() { return crew.quiet; }, set quiet(v) { crew.quiet = v; }, bodies: () => crew.bodies(), desmond, wren, walter, kit, ines, get opened() { return opened; }, send, speak, hang, evenings: EVENINGS,
    offer(p) { if (api.quiet || doings.busy || match) return null; const d = DO.find(q => q.when(p)); return d ? { text: d.text, icon: d.icon, need: d.need, done: d.go } : null; },
    // for the story: Desmond goes to the front door and opens it
    open() { if (opened) return; opened = true; send(desmond, 'doorway', 1.05); desmond.key = true; desmond.next = t + 60; },
    // a new morning: everybody where they start, everything put back
    dawn() { for (const k of Object.keys(did)) delete did[k]; if (stay()) stay().did = did; welcomed = false; quiet = 0; hang(); ripe(); for (const n of crew.list) { rise(n); n.path = []; n.job = null; n.at = random() * 3 | 0; for (let i = 0; i < 4; i++) if (send(n, ROUND[n.id][(n.at + i) % ROUND[n.id].length], 1, true)) { n.at += i; break; } } if (custody?.stay) send(desmond, 'board', 1, true); },
    update(dt) {
      t += dt; quiet -= dt; door.update(dt); doings.update(dt); if (doings.busy || match) quiet = Math.max(quiet, 1.5);
      if (match) { ines.next = Math.max(ines.next, t + 20); if (api.quiet || near(ines) > 2.6 || !ines.still) { choose(null); match = null; when.game = t; } else if (match.ask && t > match.at) { const f = match.ask; match.ask = null; f(); } }
      spied = !made.piece && doings.sees('piece', PIECE.x, 0.02, PIECE.z, 2.0, dt);
      // the second or third time: the song has an ending
      if (!made.song && !doings.busy && !match && times() > 1 && t > 30 && quiet < -2 && kit.spot === 'sofa' && kit.still && near(kit) < 5.5 && !desmond.key && twin.world === 'real' && !busy() && (!stay() || welcomed)) { made.song = 1; kit.play = false; for (const n of crew.list) n.next = t + 90; doings.play(SONG, () => { quiet = 6; kit.play = true; for (const n of crew.list) n.next = t + 6 + 5 * random(); }); } for (const n of crew.list) if (n.talk > 0 && (n.talk -= dt) <= 0) n.gaze = n.mouth = null;
      if (stay()?.free && !opened) api.open(); if (desmond.key && !desmond.path.length) { desmond.key = false; door.set(true); sound('unit:door'); quiet = 0; speak(desmond, 'open', true); desmond.next = t + 45; }
      if (!welcomed && t > 2.5 && !api.quiet && stay()) { if (stay().day === 1 && !stay().hello) { stay().hello = true; send(desmond, 'board', 1.2); quiet = 0; } speak(desmond, stay().day === 1 ? 'wake' : 'morning', true); welcomed = true; }
      if (stay() && !opened && far(player.pos, 8.4, -7.18) < 1.5 && t - doorT > 40 && quiet < 0) { doorT = t; if (doors++ % 2) speak(desmond, 'door', true); else tell(desmond, DOOR[(doors >> 1) % DOOR.length]); }
      if (opened && !bye && stay() && far(player.pos, 8.4, -7.18) < 1.8 && !desmond.key && quiet < 0) { bye = true; speak(desmond, 'bye', true); }
      if (calls && quiet < 3) { const n = closest([desmond, wren]); if (!n.key && !n.job && !n.path.length) chore(n); calls = null; }
      // he has been here before: each of them says so once
      if (quiet < -1 && !api.quiet && welcomed !== null && (times() > 1 || !stay())) { const n = closest(); if (!met[n.id] && near(n) < 3.6 && !n.key && n.stare <= 0) { met[n.id] = 1; tell(n, !stay() && !met.caller ? CALLER[(times() - 1) % CALLER.length] : AGAIN[n.id][Math.max(0, times() - 2) % AGAIN[n.id].length]); met.caller = 1; } }
      for (const n of crew.list) {
        if (n.job) { const e = twin.sim.get(n.job.id); if (!e.step) { n.job = null; n.bend = 0; } else if (!n.path.length) { n.bend = 1; if ((n.job.t += dt) > 3) { twin.repair(e.id, n.id); n.bend = 0; n.job = null; n.next = t + 3; } } continue; }
        if (n.path.length || n.key || api.quiet) continue; if (doings.busy && n.spot && n.still) continue; if (n.spot && !n.still) arrive(n); if (n.next === undefined) n.next = t + 20 + random() * 20;
        if (t > n.next && n.stare <= 0) { if (STAFF.includes(n.id) && random() < 0.85 && chore(n)) continue; const l = ROUND[n.id]; for (let i = 0; i < l.length; i++) { const s = l[n.at = ((n.at ?? -1) + 1) % l.length]; if (s === n.spot || send(n, s)) break; } if (n.next < t) n.next = t + 10; }
        else if (quiet < -13 && near(n) < 3.4 && n.stare <= 0) speak(n, n === ines && random() < 0.35 ? 'aside' : 'passing');
      }
      crew.update(dt); const s = seen?.(); if (s) for (const n of crew.list) { const on = n.here && s.has(roomAt(n.def.x, n.def.z)) && (s.size < 7 || near(n) < 9.5); n.o.visible = on; n.shadow.visible = on && !n.still; if (!on) n.tag.hidden = true; }
      yard.visible = !s || s.has('garden'); if (yard.visible) hens.update(dt, player.pos, player.speed > 2.6); show.visible = !s || s.has('art'); kit.strum = kit.play && kit.still ? near(kit) : 99;
    },
    dispose() { off(); doings.stop(); if (match) choose(null); things.dispose(); hens.dispose(); for (const m of sheets) m.geometry.dispose(); crew.dispose(); group.removeFromParent(); },
  };
  for (const n of crew.list) { n.at = 0; send(n, ROUND[n.id][0], 1, true); } if (stay()) { Object.assign(did, stay().did); stay().did = did; } ripe();
  return api;
}

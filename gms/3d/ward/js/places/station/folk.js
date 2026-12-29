// Who is about in the station: the Sergeant and the Constable, their night, and the cell door. Same shape as js/places/park/folk.js.
import * as THREE from 'three';
import { createFamily } from '../../people/family.js';
import { OFFICERS, SPOTS, ROUND, LINES, VISITS, CALLER, GATE, FINDS, TORTOISE, PHONE } from '../../people/officers.js';
import { REACT } from '../../game/crowd_lines.js';
import { turnOf } from '../../game/turns.js';
import { createDoings } from '../doings.js';
import { createFinds } from './finds.js';
import { createEar } from '../../people/ear.js';
const far = (a, x, z) => Math.hypot(a.x - x, a.z - z);
// custody: js/game/after.js, may be missing { held, first, count, talked(), }    say(text, kind, index, who)
export async function createFolk({ camera, surface, world, player, twin, lighting, quality, labels, turn, prepare, say, busy, door, custody = null, rig = null, noise = () => {}, found = () => {}, random = Math.random }) {
  const group = new THREE.Group(); group.name = 'folk'; group.userData.dynamic = true;
  const crew = await createFamily({ cast: OFFICERS, scene: group, camera, surface, world, player, quality, labels, turn, prepare: null, adopt: o => { twin.paintPerson(o, true); lighting.adopt(o); } }); await turn(true);
  const made = (custody?.state || {}).made ||= {}, things = createFinds({ n: made.prints || 0, boot: !made.boot }), lair = TORTOISE[((custody?.visits || 1) - 1) % TORTOISE.length]; things.put(...lair); twin.paintPerson(things.group, true); lighting.adopt(things.group); group.add(things.group); await turn(true); await prepare(group);
  door.join(world); door.set(!custody?.held, true); const [sarge, tim] = crew.list, view = new THREE.Vector3(), eyes = () => view.copy(camera.position), last = {}; let t = 0, quiet = 0, opened = !custody?.held, welcomed = false, bye = false, calls = [];
  const inCell = () => player.pos.x > 2.6 && player.pos.z > 2.5, near = n => far(player.pos, n.def.x, n.def.z);
  function speak(n, kind, force = false) { const l = LINES[n.id][kind]; if (!l || api.quiet || !force && quiet > 0) return false; const m = l.length - (l === LINES.sergeant.wake && (custody?.count || 0) < 2 ? 1 : 0); const i = turnOf(n.id + kind, m, { force, random }); if (i < 0) return false; quiet = 5 + l[i].length * 0.05; n.talk = 1.2 + l[i].length * 0.05; n.gaze = eyes; n.mouth = () => n.talk > 0.3 ? Math.max(0, 0.35 + 0.4 * Math.sin(t * 13) * Math.sin(t * 4.3) + 0.2 * Math.sin(t * 21)) : 0; crew.stare(n); say(l[i], kind, i, n.id); return true; }
  // words that are not in LINES: which one is up is for whoever calls
  function tell(n, text, group) { if (api.quiet) return false; quiet = 5 + text.length * 0.05; if (!n) { say(text, group, 0, 'You'); return true; } n.talk = 1.2 + text.length * 0.05; n.gaze = eyes; const from = t; n.mouth = () => t - from < text.length / 15 ? Math.max(0, 0.35 + 0.4 * Math.sin(t * 13) * Math.sin(t * 4.3)) : 0; crew.stare(n); say(text, group, 0, n.label); return true; }
  // small things to do here, each with other words every time he comes; once per visit
  const did = {}, turn1 = l => l[((custody?.visits || 1) - 1) % l.length], thing = (id, r, p) => { const e = twin.sim.get(id); return e && !e.step && far(p, e.x, e.z) < r; };
  const DO = [
    { id: 'wall', text: 'Read the wall', icon: 'read', need: 1.6, when: p => p.x > 4.9 && p.z > 2.5 && p.z < 5.4 },
    { id: 'food', text: 'Have a sandwich', icon: 'cup', need: 1.4, when: () => near(tim) < 2.6 && (tim.spot === 'bars' || tim.carry) },
    { id: 'crossword', text: 'Try the crossword', icon: 'brush', need: 2.2, when: p => far(p, -2.8, 4.25) < 2 && near(sarge) < 3.4 },
    { id: 'tea', text: 'Make some tea', icon: 'cup', need: 1.8, when: p => far(p, -0.45, 1.35) < 1.3 && p.x > -0.75 },
    { id: 'notices', text: 'Read the notices', icon: 'read', need: 1.6, when: p => far(p, 2.0, 7.2) < 1.3 },
  ];
  // what can be handled: a few words more, now and then something to keep
  const ear = createEar(crew.of('constable').person); lighting.adopt(ear.mesh); const doings = createDoings({ crew, player, rig, custody, sound: n => noise(n, { x: 0.8, z: 2.3 }), hush: () => api.quiet, run: k => { ear.on = k === 'ear'; }, go: (w, s) => { const n = crew.of(w); send(n, s, 1.15); n.next = t + 90; }, talk: (w, text) => { quiet = 0; const n = w === 'hero' ? null : crew.of(w); if (w !== 'hero' && !n) say(text, 'visit', 0, w); else tell(n, text, 'visit'); quiet = 9; if (custody?.held && n) custody.talked(n.id); } });
  const once = (k, id) => { if (!made[k]) { made[k] = 1; found(id); return true; } return false; };
  const FOUND = { prints: () => { made.prints = (made.prints || 0) + 1; things.draw(made.prints); }, lost: () => { if (!made.boot) { once('boot', 'boot'); things.boot.visible = false; } else once('watch', 'watch'); }, tortoise: () => { made.tortoise = (made.tortoise || 0) + 1; } };
  function handle(d) { did[d.id] = true; const l = d.id === 'lost' && !made.boot ? FINDS.lost[0] : d.id === 'lost' && !made.watch ? FINDS.lost[1] : d.id === 'tortoise' ? FINDS.tortoise[(made.tortoise || 0) % 4] : d.id === 'prints' ? FINDS.prints[(made.prints || 0) % 4] : turn1(FINDS[d.id]); FOUND[d.id]?.(); if (d.id === 'radio') noise('radio', { x: -0.85, z: 0.8 }); doings.play(l, () => { quiet = 4; if (d.id === 'tortoise') once('shell', 'shell'); }); }
  DO.unshift({ id: 'prints', text: 'Try the ink', icon: 'brush', need: 1.8, find: true, when: p => Math.abs(p.x + 1.45) < 0.95 && Math.abs(p.z - 5.44) < 1.25 }, { id: 'lost', text: 'Look inside', icon: 'piece', need: 1.8, find: true, when: p => far(p, 2.27, 8.05) < Math.min(1, did.notices ? 9 : far(p, 2.0, 7.2)) },
    { id: 'radio', text: 'Answer the radio', icon: 'note', need: 1.0, find: true, when: p => thing('radioset1', 1.3, p) && p.x < -0.7 }, { id: 'tortoise', text: 'Say hello', icon: 'leaf', need: 1.2, find: true, when: () => looked });
  let looked = false; const shown = { d: null, t: -9 };      // a word from somebody does not take the button out of his hand
 
  function deed(d) { if (d.find) return handle(d); did[d.id] = true; const [w, text] = turn1(VISITS[d.id]), n = w === 'hero' ? null : crew.of(w); quiet = 0; tell(n, text, 'visit'); if (custody?.held && n) { custody.talked(n.id); last.fed = 1; } }
  const rise = n => { if (n.still) crew.pose(n, 'stand'); };
  function send(n, spot, pace = 0.95) { const s = SPOTS[spot]; rise(n); n.bend = 0; n.job = null; n.spot = spot; n.gaze = null; n.carry = n === tim && (spot === 'bars' && custody?.held || spot === 'kettle'); if (!crew.walk(n, s[0], s[1], { yaw: s[2], pace })) n.spot = null; n.next = t + 14 + random() * 14; }
  // the chair is where it belongs and upright: she sits down to her crossword
  function settle(n) { if (n.spot !== 'desk' || n.still || n.path.length || twin.sim.get('deskchair1').step || far(n.def, ...SPOTS.desk) > 0.3) return; n.def.x = SPOTS.desk[0]; n.def.z = SPOTS.desk[1]; n.def.yaw = 0; crew.pose(n, 'sit', { seat: 0.49, depth: 0.28, recline: -0.06 }); n.next = t + 26 + random() * 20; }
  function chore(n) { const e = twin.sim.list().filter(q => q.step && q.state !== 'away' && !q.id.startsWith('cellblanket') && far(player.pos, q.x, q.z) > 1.3 && (n.skip?.[q.id] || 0) < t).sort((a, b) => far(n.def, a.x, a.z) - far(n.def, b.x, b.z))[0]; if (!e) return false; rise(n); const w = crew.walk(n, e.x, e.z); (n.skip ||= {})[e.id] = t + 60; if (!w || far(e, w.x, w.z) > 1.6) { n.path = []; return false; } n.def.yaw = Math.atan2(e.x - w.x, e.z - w.z); n.spot = null; n.carry = false; n.job = { id: e.id, t: 0 }; n.next = t + 30; return true; }
  const off = twin.sim.on(ev => {
    if (ev.entry?.by === 'story' || !ev.entity) return; if (ev.type === 'hit' && ev.changed) { const n = near(sarge) < near(tim) ? sarge : tim; speak(n, 'broke'); if (inCell()) calls.push(n); }
    if (ev.type === 'repair' && ev.by === 'player') { const n = near(tim) < 6 ? tim : sarge; quiet = 0; speak(n, 'helped'); }
  });
  crew.busy = busy; crew.onTap = n => { if (speak(n, n === tim && n.carry && !last.fed ? 'food' : 'talk', !(n.talk > 0.8) && t - (last.tap ?? -9) > 2.5)) { last.tap = t; if (n.carry) last.fed = 1; custody?.talked(n.id); n.next = Math.max(n.next || 0, t + 12); } };
  let greet = 0, atGate = 0, told = -99, gates = 0;
  const api = {
    group, crew, door, offer(p) { if (api.quiet || doings.busy) return null; const d = DO.find(q => !did[q.id] && q.when(p)); if (quiet > 0 && !(d && d === shown.d && t - shown.t < 0.4)) return null; shown.d = d; shown.t = t; return d ? { text: d.text, icon: d.icon, need: d.need, done: () => deed(d) } : null; }, get quiet() { return crew.quiet; }, set quiet(v) { crew.quiet = v; }, bodies: () => crew.bodies(), sergeant: sarge, constable: tim, get opened() { return opened; },
    // for the story: she comes and opens; resolves when it stands open
    open() { if (opened) return; opened = true; if (tim.spot === 'bars' || tim.spot === 'gate') send(tim, 'phone', 1.1); send(sarge, 'gate', 1.05); sarge.key = true; }, send, speak,
    update(dt) {
      t += dt; quiet -= dt; door.update(dt); doings.update(dt); if (doings.busy) quiet = Math.max(quiet, 1.5); const near1 = far(player.pos, lair[0], lair[1]) < 3; looked = near1 && !did.tortoise && doings.sees('tortoise', lair[0], 0.07, lair[1], 2.1, dt); things.update(dt, near1);
      // the second or third time, once everybody has settled: the telephone
      if (!made.phone && !doings.busy && (custody?.visits || 1) > 1 && t > 24 && quiet < -1 && (!custody?.held || opened) && !sarge.key && twin.world === 'real' && !busy() && near(tim) < 9 && near(sarge) < 9 && !inCell()) { made.phone = 1; for (const n of [sarge, tim]) n.next = t + 90; if (sarge.spot !== 'desk') send(sarge, 'desk'); doings.play(PHONE, () => { quiet = 6; tim.next = t + 4; sarge.next = t + 9; }); } for (const n of crew.list) if (n.talk > 0 && (n.talk -= dt) <= 0) n.gaze = n.mouth = null;
      if (custody?.free && !opened) api.open(); if (sarge.key && !sarge.path.length) { sarge.key = false; door.set(true); quiet = 0; speak(sarge, 'open', true); sarge.next = t + 9; }
      if (!welcomed && t > 2.5 && !api.quiet && custody?.held) { welcomed = true; send(tim, 'bars', 1.2); speak(sarge, 'wake', true); }
      // why he is here, or that he came by himself
      if (!greet && !api.quiet && t > 8 && quiet < 1.5 && near(sarge) < 8 && custody) { greet = 1; const y = custody.held && custody.why; if (y) { custody.said(); const l = REACT.sergeant[y.from === 'ward' ? 'why' : y.from === 'home' ? 'whyhome' : 'whypark']; tell(sarge, turn1(l), 'react'); } else if (!custody.held && !custody.state?.held) { bye = true; const n = custody.visits % 2 ? sarge : tim; if (n === tim) send(tim, 'board'); tell(n, turn1(CALLER[n.id]), 'visit'); } }
      if (custody?.held && !opened && !api.quiet && inCell() && far(player.pos, 2.9, 3.6) < 0.9) { if ((atGate += dt) > 2.5 && quiet < 0 && t - told > 40) { told = t; tell(sarge, GATE[gates++ % GATE.length], 'visit'); } } else atGate = 0;
      if (opened && !bye && player.pos.z > 8.6 && custody?.count) { bye = true; speak(random() < 0.5 ? sarge : tim, 'bye', true); }
      if (calls.length && quiet < 2) { const n = calls.pop(); calls = []; if (!n.key && n.spot !== 'bars' && n.spot !== 'gate') send(n, n === sarge ? 'gate' : 'bars', 1.3); }
      for (const n of crew.list) {
        if (n.job) { const e = twin.sim.get(n.job.id); if (!e.step) { n.job = null; n.bend = 0; } else if (!n.path.length) { n.bend = 1; if ((n.job.t += dt) > 3) { twin.repair(e.id, n.id); n.bend = 0; n.job = null; n.next = t + 5; } } continue; }
        if (n.path.length || n.key || api.quiet) continue; if (n === sarge) settle(n); if (doings.busy) continue; if (n.next === undefined) n.next = t + (n === sarge ? 12 : 6);
        if ((n.spot === 'bars' || n.spot === 'gate') && !n.hello && near(n) < 4) { n.hello = true; if (n === tim && custody?.held) speak(n, last.fed ? 'passing' : 'food'); }
        if (t > n.next && n.stare <= 0) { n.hello = false; if (n === tim && twin.world === 'real' && random() < 0.8 && chore(n)) continue; const l = ROUND[n.id], s = l[n.at = ((n.at ?? -1) + 1) % l.length]; send(n, s); }
        else if (quiet < -14 && near(n) < 3.2 && n.stare <= 0) speak(n, 'passing');
      }
      crew.update(dt); if (!doings.busy) ear.on = false; ear.update(dt);
    },
    dispose() { off(); doings.stop(); ear.dispose(); things.dispose(); crew.dispose(); group.removeFromParent(); },
  };
  return api;
}

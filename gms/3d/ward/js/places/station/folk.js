// Who is about in the station: the Sergeant and the Constable, their night, and the cell door. Same shape as js/places/park/folk.js.
import * as THREE from 'three';
import { createFamily } from '../../people/family.js';
import { OFFICERS, SPOTS, ROUND, LINES } from '../../people/officers.js';
import { turnOf } from '../../game/turns.js';
const far = (a, x, z) => Math.hypot(a.x - x, a.z - z);
// custody: js/game/after.js, may be missing { held, first, count, talked(), }    say(text, kind, index, who)
export async function createFolk({ camera, surface, world, player, twin, lighting, quality, labels, turn, prepare, say, busy, door, custody = null, random = Math.random }) {
  const group = new THREE.Group(); group.name = 'folk'; group.userData.dynamic = true;
  const crew = await createFamily({ cast: OFFICERS, scene: group, camera, surface, world, player, quality, labels, turn, prepare: null, adopt: o => { twin.paintPerson(o, true); lighting.adopt(o); } }); await turn(true); await prepare(group);
  door.join(world); door.set(!custody?.held, true); const [sarge, tim] = crew.list, view = new THREE.Vector3(), eyes = () => view.copy(camera.position), last = {}; let t = 0, quiet = 0, opened = !custody?.held, welcomed = false, bye = false, calls = [];
  const inCell = () => player.pos.x > 2.6 && player.pos.z > 2.5, near = n => far(player.pos, n.def.x, n.def.z);
  function speak(n, kind, force = false) { const l = LINES[n.id][kind]; if (!l || api.quiet || !force && quiet > 0) return false; const m = l.length - (l === LINES.sergeant.wake && (custody?.count || 0) < 2 ? 1 : 0); const i = turnOf(n.id + kind, m, { force, random }); if (i < 0) return false; quiet = 5 + l[i].length * 0.05; n.talk = 1.2 + l[i].length * 0.05; n.gaze = eyes; n.mouth = () => n.talk > 0.3 ? Math.max(0, 0.35 + 0.4 * Math.sin(t * 13) * Math.sin(t * 4.3) + 0.2 * Math.sin(t * 21)) : 0; crew.stare(n); say(l[i], kind, i, n.id); return true; }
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
  const api = {
    group, crew, door, get quiet() { return crew.quiet; }, set quiet(v) { crew.quiet = v; }, bodies: () => crew.bodies(), sergeant: sarge, constable: tim, get opened() { return opened; },
    // for the story: she comes and opens; resolves when it stands open
    open() { if (opened) return; opened = true; if (tim.spot === 'bars' || tim.spot === 'gate') send(tim, 'phone', 1.1); send(sarge, 'gate', 1.05); sarge.key = true; }, send, speak,
    update(dt) {
      t += dt; quiet -= dt; door.update(dt); for (const n of crew.list) if (n.talk > 0 && (n.talk -= dt) <= 0) n.gaze = n.mouth = null;
      if (custody?.free && !opened) api.open(); if (sarge.key && !sarge.path.length) { sarge.key = false; door.set(true); quiet = 0; speak(sarge, 'open', true); sarge.next = t + 9; }
      if (!welcomed && t > 2.5 && !api.quiet && custody?.held) { welcomed = true; send(tim, 'bars', 1.2); speak(sarge, 'wake', true); }
      if (opened && !bye && player.pos.z > 8.6 && custody?.count) { bye = true; speak(random() < 0.5 ? sarge : tim, 'bye', true); }
      if (calls.length && quiet < 2) { const n = calls.pop(); calls = []; if (!n.key && n.spot !== 'bars' && n.spot !== 'gate') send(n, n === sarge ? 'gate' : 'bars', 1.3); }
      for (const n of crew.list) {
        if (n.job) { const e = twin.sim.get(n.job.id); if (!e.step) { n.job = null; n.bend = 0; } else if (!n.path.length) { n.bend = 1; if ((n.job.t += dt) > 3) { twin.repair(e.id, n.id); n.bend = 0; n.job = null; n.next = t + 5; } } continue; }
        if (n.path.length || n.key || api.quiet) continue; if (n === sarge) settle(n); if (n.next === undefined) n.next = t + (n === sarge ? 12 : 6);
        if ((n.spot === 'bars' || n.spot === 'gate') && !n.hello && near(n) < 4) { n.hello = true; if (n === tim && custody?.held) speak(n, last.fed ? 'passing' : 'food'); }
        if (t > n.next && n.stare <= 0) { n.hello = false; if (n === tim && twin.world === 'real' && random() < 0.8 && chore(n)) continue; const l = ROUND[n.id], s = l[n.at = ((n.at ?? -1) + 1) % l.length]; send(n, s); }
        else if (quiet < -14 && near(n) < 3.2 && n.stare <= 0) speak(n, 'passing');
      }
      crew.update(dt);
    },
    dispose() { off(); crew.dispose(); group.removeFromParent(); },
  };
  return api;
}

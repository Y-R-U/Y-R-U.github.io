// Whoever comes when somebody has rung: the two from the ambulance at home, an officer in the ward, the park, the street or the bush. They are made while the caller is still on the telephone.
// They come in where one comes in, walk up to the hero, say hello and wait; he goes with them, or, if all is well again by then, they look in and leave.
//   createParty(o) -> { ready, list, begin(), update(dt), late(dt), out, dispose() }
//   o.say(n, kind, delay, then)   o.calm(): is all well again   o.taken(): he goes with them, only now it may get dark   o.left(): they have gone without him
import * as THREE from 'three';
import { TUNE } from './tuning.js';
import { createNav, boundsOf } from '../mobs/nav.js';
const T = TUNE.react.party, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), far = (a, x, z) => Math.hypot(a.x - x, a.z - z);
// indoors: where the way in is (outside, just inside), and who is seen first there
const DOORS = { home: { out: [[-0.3, -13.1], [-0.42, -14.2]], in: [-0.3, -10.7], leave: [-0.3, -10.55], front: true }, ward: { out: [[0.9, 4.3]], in: [0.9, 3.7], leave: [0.9, 3.7] } };
const GATES = { park: 'gate', road: 'start', bush: 'start' };

// who: ids to bring. cast(): the list they are in
export async function createParty({ who, cast, stage, game, player, rig, forge, turn, say, feel, calm, taken, left, caller }) {
  const id = stage.place.id, door = DOORS[id], home = id === 'home', { createFamily } = await import('../people/family.js'); await turn(true);
  const at = door ? door.out[0] : [stage.place.spawns.start.x, stage.place.spawns.start.z], crew = await createFamily({ cast: (await cast()).filter(c => who.includes(c.id)).map(c => ({ ...c, x: at[0], z: at[1] })), scene: stage.scene, camera: rig.camera, surface: document.querySelector('#view'), world: stage.world, player, quality: game.quality, labels: document.querySelector('#hud'), adopt: o => stage.lighting.adopt(o), turn, prepare: o => forge.build(stage.scene, forge.meshes(o), turn, { whole: false }) });
  for (const n of crew.list) crew.show(n, false); crew.quiet = true; let outside = null; if (home) { const { buildOutside } = await import('../places/home/outside.js'); await turn(true); outside = await buildOutside(turn); await turn(true); await forge.build(stage.scene, forge.meshes(outside), turn, { whole: false }); outside.visible = false; stage.scene.add(outside); }
  const [A, B] = crew.list, front = door?.front && stage.built.front, eyes = () => rig.camera.position, toward = n => Math.atan2(player.pos.x - n.def.x, player.pos.z - n.def.z), dist = n => far(player.pos, n.def.x, n.def.z);
  let phase = 'ready', t = 0, nav = null, jobs = [], word = 0, dt1 = 0, lead = null, next = 0, asked = 0; for (const n of crew.list) { n.crowd = { act: null, k: 0 }; n.taken = true; }
  const noise = name => game.noise?.(name, door ? { x: door.in[0], z: door.in[1] } : A.def), to = p => { phase = p; t = 0; };

  // ways are looked for a little every frame: outdoors they are long
  function way(from, target, done) { if (!nav) nav = createNav({ world: stage.world, ...boundsOf(stage.world), cell: door ? 0.2 : 0.3 }); jobs.push({ from, target, done, s: null }); }
  function plan() { const j = jobs[0]; if (!j) return; if (!j.s) { nav.check(); j.s = nav.search(...j.from(), ...j.target(), 0.22); } if (nav.dirty) { nav.tick(); return; } nav.step(j.s, 500); if (j.s.done) { jobs.shift(); j.done(j.s.path || []); } }
  // the last point of the way that is still `d` from the hero
  function short(path, d) { const p = player.pos, l = path.map(q => [...q]); while (l.length > 1 && far(p, ...l.at(-2)) < d) l.pop(); if (l.length > 1 && far(p, ...l.at(-1)) < d) { const [a, b] = l.slice(-2); let lo = 0, hi = 1; for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; far(p, a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m) > d ? lo = m : hi = m; } l[l.length - 1] = [a[0] + (b[0] - a[0]) * lo, a[1] + (b[1] - a[1]) * lo]; } return l; }
  const hero = () => [player.pos.x, player.pos.z], mine = n => () => [n.def.x, n.def.z];
  function come(n, d, pace = 1.1) { if (n.coming) return; n.coming = true; way(mine(n), hero, path => { n.coming = false; if (['gone', 'back'].includes(phase)) return; const l = short(path, d); if (l.length < 2) return; crew.go(n, l.slice(1), { pace, yaw: null }); n.def.yaw = () => toward(n); }); }
  const near = (n, d) => { if (!n.path.length && !n.coming && dist(n) > d + 0.9) come(n, d); };
  function appear(n, x, z, yaw) { crew.place(n, x, z, yaw); n.come = 0; n.person.setOpacity(0); n.gaze = eyes; feel(n, 'soft'); }
  const seen = (x, z) => { const a = Math.abs(wrap(Math.atan2(player.pos.x - x, player.pos.z - z) - rig.yaw)); return a < 0.75; };

  // the hero stands in the gate himself: from behind him
  const behind = i => { const [x, z] = far1(), q = stage.world.free(x, z) ? { x, z } : stage.world.nearestFree(x, z) || { x, z }; return { ...q, i }; };
  function begin() {
    to('door'); word = 0; if (door) { noise(home ? 'bell' : 'door'); return; }
    // outdoors somebody is seen on the path from the gate
    const g = stage.place.spawns[GATES[id]] || stage.place.spawns.start; phase = 'path'; way(() => [g.x, g.z], hero, path => {
      const l = path.length > 1 ? path : [[g.x, g.z], hero()], pts = []; let m = 0; for (let i = l.length - 1; i > 0; i--) { const [x1, z1] = l[i], [x0, z0] = l[i - 1], L = Math.hypot(x1 - x0, z1 - z0); for (let s = 0; s < L; s += 0.8) { const x = x1 + (x0 - x1) * s / L, z = z1 + (z0 - z1) * s / L; pts.push({ x, z, m: m + s, i }); } m += L; }
      const can = pts.filter(q => q.m > T.from[0] && q.m < T.from[1]), q = can.find(c => !seen(c.x, c.z) && far(player.pos, c.x, c.z) > 9) || can.at(-1) || pts.at(-1) || behind(l.length - 1); const rest = short(l.slice(q.i), 1.9); appear(A, q.x, q.z, Math.atan2(l[q.i][0] - q.x, l[q.i][1] - q.z)); crew.go(A, rest, { pace: 1.35 }); A.def.yaw = () => toward(A); to('come'); if (far(player.pos, q.x, q.z) > 6) say(A, 'seen', 1.2);
    });
  }
  // he walks between them; the stick is still his
  function walkOut(target) { way(hero, () => target, path => { lead = path.slice(1); }); }
  function steer() {
    const inp = game.parts.input?.(); if (!inp || !lead?.length) return; const p = player.pos; while (lead.length && far(p, ...lead[0]) < 0.3) lead.shift(); if (!lead.length || inp.pushed()) { inp.drive(null); return; }
    const [x, z] = lead[0], dx = x - p.x, dz = z - p.z, l = Math.hypot(dx, dz) || 1, S = Math.sin(rig.yaw), C = Math.cos(rig.yaw), k = 0.55 / l; if (rig.view === 'first') { const d = wrap(Math.atan2(-dx, -dz) - rig.yaw); rig.yaw += d * (1 - Math.exp(-dt1 * 2.2)); } inp.drive({ x: (dx * C - dz * S) * k, y: (-dx * S - dz * C) * k });
  }
  const drop = () => { if (lead) game.parts.input?.()?.drive(null); lead = null; };
  const doorstep = () => door && far(player.pos, ...door.in) < T.step;
  function go() { if (phase === 'gone') return; to('gone'); say(B || A, door ? 'goes' : 'goesout', 0, () => { drop(); taken(); }); }
  function update(dt) {
    t += dt; dt1 = dt; plan(); front?.update(dt);
    if (phase === 'door' && t > (home ? 1.7 : 0.4)) { front?.set(true); if (home) noise('door'); if (t > (home ? 2.5 : 0.4)) { say(caller(), 'here', 0); crew.list.forEach((n, i) => { const [x, z] = door.out[i] || door.out[0]; appear(n, x, z, home ? 0 : Math.PI); if (home) { n.come = 1; n.person.setOpacity(1); } crew.go(n, [door.in], { pace: 1.05 }); }); to('in'); } }
    else if (phase === 'in' && !A.path.length) { come(A, 1.65); if (B) setTimeout(() => { if (phase !== 'gone') come(B, 2.5, 1.0); }, 700); to('come'); }
    else if (phase === 'come') { near(A, 1.65); if (B) near(B, 2.5); if (dist(A) < 2.7 && !A.path.length || t > (door ? 14 : 40)) { to('wait'); next = 11; say(A, 'arrive', 0.3); if (B) { say(B, 'arrive', 1); say(A, 'kind', 1.4); } } if (!door && t > 40 && dist(A) > 14) { appear(A, ...far1()); } }
    else if (phase === 'wait') {
      near(A, 1.75); if (B) { near(B, 2.5); B.down = !B.path.length && t > 1; } if (calm()) { look(); return; } if (!home) { if (t > T.short) { say(A, 'arm', 0); to('arm'); } }
      else if (doorstep() && t > 1) { go(); return; } else if (t > (B ? T.wait : T.short)) { say(A, 'arm', 0); to('arm'); } else if (t > next) { next += 12; say(word % 2 || !B ? A : B, 'wait'); word++; }
    } else if (phase === 'arm') { if (B) B.down = false; if (!lead && !jobs.length && !asked) { asked = 1; const g = door ? door.leave : [stage.place.spawns[GATES[id]].x, stage.place.spawns[GATES[id]].z]; walkOut(g); if (home && B) { crew.go(A, [door.in, [-0.3, -12.5]], { pace: 1.2 }); A.def.yaw = () => toward(A); } for (const n of home && B ? [B] : crew.list) follow(n); } if (home && doorstep() || t > (door ? home ? T.led : 3.5 : 6)) { go(); return; } if (calm()) { look(); return; } }
    else if (phase === 'back') { if (crew.list.every(n => !n.leaving && !n.path.length) || !door && t > 14) { crew.list.forEach(n => crew.show(n, false)); front?.set(false); to('shut'); noise('door'); left(); } }
    if (lead) steer(); if (['arm', 'gone'].includes(phase)) for (const n of home && B ? [B] : crew.list) if (!n.path.length && !n.coming && dist(n) > 2.4) come(n, 1.3, 1.15);
  }
  function follow(n) { if (dist(n) > 1.8) come(n, 1.2); }
  const far1 = () => { const p = player.pos; return [p.x + Math.sin(rig.yaw) * 4, p.z + Math.cos(rig.yaw) * 4, rig.yaw + Math.PI]; };
  // he is all right after all: a word, and out again the way they came
  function look() {
    drop(); to('look'); jobs = []; if (B) B.down = false; say(A, 'look', 0, B ? null : away); if (B) say(B, 'look', 0.4, away);
  }
  function away() {
    to('back'); const g = stage.place.spawns[GATES[id]]; crew.list.forEach((n, i) => { n.gaze = null; n.leaving = true; way(mine(n), () => door ? door.in : [g.x, g.z], path => { n.leaving = false; crew.go(n, door ? [...path.slice(1, -1), door.in, door.out[i] || door.out[0]] : path.slice(1), { pace: door ? 1.1 : 1.3, yaw: null }); }); });
  }
  crew.busy = game.tapUsed; crew.onTap = n => { if (['wait', 'arm'].includes(phase)) say(n, 'ask'); };
  return { list: crew.list, crew, begin, update, get phase() { return phase; }, get waiting() { return ['wait', 'arm'].includes(phase); }, go, late(dt) { const real = stage.twin.world === 'real' && !stage.twin.switching; crew.quiet = !real; if (outside) outside.visible = real && front.ajar; if (real) crew.update(dt); for (const n of crew.list) { n.o.visible = n.here && real; n.shadow.visible = n.here && real; } },
    dispose() { drop(); jobs = []; phase = 'gone'; front?.set(false, true); crew.dispose(); if (outside) { outside.removeFromParent(); outside.geometry.dispose(); } } };
}

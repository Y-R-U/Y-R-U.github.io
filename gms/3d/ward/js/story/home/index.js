// Going home: when each scene begins, what its steps do, and how Mum and Dad pass the day in between. Fetched when the opening is over; the words, the voices, the
// parents and the gnome only when the place they belong to is there. K: what ../index.js lends (see `kit` there).
import * as THREE from 'three';
import { SCENES, ORDER } from './scenes.js';
import { createLife } from './life.js';
import { createOmens } from './omens.js';
import { KINDS } from '../../twin/kinds.js';
import { HOME as TODAY } from '../../game/happenings/lines.js';
const PI = Math.PI, S = PI / 2, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), far = (a, x, z) => Math.hypot(a.x - x, a.z - z);
// where the two of them like to stand: x, z, which way they look, and what lines go with it
const SPOTS = {
  cooker: [6.12, -3.0, S, 'kitchen'], sink: [4.3, -2.25, 0, 'kitchen'], table: [3.05, -2.75, PI, 'kitchen'], counter: [2.6, -2.25, 0, 'kitchen'], telly: [-3.35, -5.05, -2.5, 'in'], sofa: [-2.6, -2.9, -S, 'in'], bookcase: [-2.5, -5.2, PI, 'in'], arch: [-0.75, -3.4, -S, 'in'],
  line: [2.3, 6.2, 0, 'line'], hedge: [-5.75, 5.6, -S, 'hedge'], hedge2: [-5.75, 7.4, -S, 'hedge'], shed: [5.3, 8.75, 0, 'yard'], patio: [1.4, 1.35, 0, 'yard'], patch: [-3.0, 9.1, 2.2, 'yard'], pots: [5.6, 1.45, 0, 'yard'], gate: [-5.0, 10.5, 0.2, 'yard'],
};
const DAY = { mum: { in: ['cooker', 'sink', 'counter', 'table', 'arch', 'sofa'], yard: ['line', 'patio', 'pots'] }, dad: { in: ['telly', 'bookcase', 'sofa', 'arch', 'table'], yard: ['hedge', 'hedge2', 'shed', 'pots', 'patio'] } };
const WATCH = [[4.3, -2.2, 0], [1.15, -1.95, 0], [-2.0, -2.0, 0], [-0.9, -7.4, 0], [5.6, -2.4, 0]];

export async function createHome(K) {
  const { rec, D, game, player, rig, ops, sound } = K, F = new THREE.Vector3(), L = await fetch(new URL('./lines.json', import.meta.url)).then(r => r.json()); K.learn(L, 'home'); K.learn({ speakers: {}, scenes: { today: Object.fromEntries(TODAY.map(l => [l.id, l])) } }, 'home');
  const daily = [...['mum', 'dad'].flatMap(k => Object.entries(L.scenes[k]).map(([id, l]) => ({ id, ...l }))), ...TODAY], life = createLife(daily, rec.said ||= {});
  let stage = null, family = null, gnome = null, omens = null, offs = [], t = 0, tick = 0, soon = 0, walked = 0, last = null, talked = 0, turned = 0, foe = null, pot = null, ready = false, building = null, praise = 0;
  game.family = () => family;
  const done = rec.done, lift = { cast: null, making: null, drive: null }, sim = () => stage.twin.sim, clock = () => D.clock, mum = () => family?.of('mum'), dad = () => (family || lift.cast)?.of('dad'), hero = () => player.pos, room = (x = hero().x, z = hero().z) => stage.place.roomAt(x, z), at = () => stage?.place.id;
  // what is on today, js/game/happen.js
  game.on('today', what => { life.happened(what, clock()); soon = Math.min(soon, t + 1.2); });
  const inside = () => at() === 'home' && room() !== 'yard', next = () => ORDER.find(s => !done[s]);
  // everything a scene may ask about
  const holds = name => { const w = K.also?.(name); if (w !== undefined) return w; const [a, b] = name.split(':'); if (b) return rec.tone[a] === b; const step = id => sim().get(id)?.step; return a === 'kettle' ? step('kettle1') > 0 : a === 'newkettle' ? step('kettle1') === 0 : a === 'telly' ? step('telly1') > 0 : a === 'inside' ? inside() : false; };
  const toward = (n, x = hero().x, z = hero().z) => Math.atan2(x - n.def.x, z - n.def.z), watch = () => K.eye();
  const feel = (n, mood) => { n.mood = mood; n.person.face?.feel(mood); };
  // in front of the hero, where there is room to stand, and not in a pot
  const over = r => { if (!r.tag || r.tag === 'npc') return true; const e = sim().get(r.tag); return !!e && ((KINDS[e.kind]?.h || 0) < 1.15 || e.fall >= 0); };      // what one can look over
  // tall things that lean on something hang over more floor than they stand on
  const leaning = (p, x, z) => sim().list().some(e => { const h = KINDS[e.kind]?.h || 0; if (e.step < 2 || e.fall >= 0 || h < 1.4 || KINDS[e.kind].mode !== 'topple') return false; const [ax, az] = [[1, 0], [0, 1], [-1, 0], [0, -1]][e.lean ?? 0], s = Math.sin(e.rot), c = Math.cos(e.rot), qx = e.x + (ax * c + az * s) * 0.3, qz = e.z + (az * c - ax * s) * 0.3, dx = x - p.x, dz = z - p.z, k = Math.max(0, Math.min(1, ((qx - p.x) * dx + (qz - p.z) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(p.x + dx * k - qx, p.z + dz * k - qz) < 0.72; });
  const clear = (x, z) => { const p = hero(), l = far(p, x, z) || 1, nx = (z - p.z) / l * 0.3, nz = -(x - p.x) / l * 0.3; return !leaning(p, x, z) && [-1, 0, 1].every(k => family.sees(p.x + nx * k * 0.4, p.z + nz * k * 0.4, x + nx * k, z + nz * k, over)); };
  function before(d = 1.55, side = 0) { const p = hero(), y = rig.yaw + side; for (const [k, r] of [[0, d], [0.5, d], [-0.5, d], [0, d - 0.35], [0.9, d], [-0.9, d], [0, d + 0.5], [1.4, d], [-1.4, d], [2, d], [-2, d], [2.6, d], [-2.6, d]]) { const x = p.x - Math.sin(y + k) * r, z = p.z - Math.cos(y + k) * r; if (stage.world.free(x, z) && room(x, z) === room() && clear(x, z)) return { x, z }; } return family.free(p.x - Math.sin(y) * d, p.z - Math.cos(y) * d); }
  const come = (n, d, pace = 1.1) => { if (!n) return; const p = hero(), now = far(p, n.def.x, n.def.z), seen = Math.abs(wrap(Math.atan2(p.x - n.def.x, p.z - n.def.z) - rig.yaw)); n.gaze = watch; if (n.still) family.pose(n, 'stand'); n.def.yaw = () => toward(n); if (clear(n.def.x, n.def.z) && now < 2.1 && now > 1.2 && room(n.def.x, n.def.z) === room() || clear(n.def.x, n.def.z) && now < 2.8 && now > 1.2 && seen < 0.8) { n.path = []; return; } const q = before(d); family.walk(n, q.x, q.z, { yaw: () => toward(n), pace }); };
  const go = (n, spot, yaw, pace = 1) => { const s = SPOTS[spot]; if (!n || !s) return null; n.spot = spot; n.gaze = null; return family.walk(n, s[0], s[1], { yaw: yaw === 'hero' ? () => toward(n) : s[2], pace }); };
  const put = (n, x, z, yaw) => { const p = family.free(x, z); if (n.still) family.pose(n, 'stand', undefined, true); family.place(n, p.x, p.z, typeof yaw === 'number' ? yaw : toward(n)); if (yaw === 'hero') { n.def.yaw = () => toward(n); n.o.rotation.y = Math.atan2(hero().x - p.x, hero().z - p.z); } };

  // before a scene that starts with her: she comes while the player is still free, so that nobody waits in front of a wall. True once she stands there, or after a while anyway
  let sent = null; const comes = (id, d = 1.7) => { const n = family?.of(id), p = hero(); if (!n) return false; if (!sent || t - sent.last > 3) sent = { from: t, next: 0, last: t }; sent.last = t; const near = far(p, n.def.x, n.def.z); if (near < d + 0.9 && near > 1.2 && room(n.def.x, n.def.z) === room() && clear(n.def.x, n.def.z) || t - sent.from > 14) { sent = null; return true; } if (t > sent.next) { sent.next = t + 1.6; n.job = null; n.bend = 0; n.carry = false; come(n, d, 1.3); } n.next = t + 9; return false; };
  const arrived = n => { const e = t + 4.5; return K.until(() => !n.path.length && !n.person.move?.busy || t > e); };
  const DO = {
    async staffCome() { const [n, d] = ['nurse', 'doctor'].map(K.who), p = hero(), nav = await K.nav(); K.crew().place(d, 0.75, 4.2, PI); K.crew().place(n, 1.35, 4.3, PI); sound.play('door', 0); const w = 1.75, spots = []; for (let i = 0; i < 24 && spots.length < 2; i++) { const y = Math.atan2(0.9 - p.x, 3.4 - p.z) + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.26, q = { x: p.x + Math.sin(y) * w, z: p.z + Math.cos(y) * w }; if (nav.room(q.x, q.z) > 0.25 && (!spots.length || far(spots[0], q.x, q.z) > 0.7)) spots.push(q); } while (spots.length < 2) spots.push({ x: 0.6 + spots.length * 0.8, z: 3 }); rec.spots = spots.map(q => [q.x, q.z]); [d, n].forEach((q, i) => { const r = nav.path(q.def.x, q.def.z, spots[i].x, spots[i].z, 0.2).path; q.gaze = K.eye; K.crew().go(q, r?.length ? r.slice(1) : [rec.spots[i]], { pace: 1.35, yaw: Math.atan2(p.x - spots[i].x, p.z - spots[i].z) }); }); K.faces([n, d]); },
    staffHere() { const l = rec.spots || [[0.4, 3], [1.2, 3]]; ['doctor', 'nurse'].forEach((id, i) => { const n = K.who(id), p = hero(); if (far(p, n.def.x, n.def.z) > 2.6 || !n.here) K.crew().place(n, l[i][0], l[i][1], Math.atan2(p.x - l[i][0], p.z - l[i][1])); n.gaze = K.eye; }); },
    async staffGo() { const nav = await K.nav(); ['doctor', 'nurse'].forEach((id, i) => { const n = K.who(id), r = nav.path(n.def.x, n.def.z, i ? 1.9 : 0.85, i ? 3.1 : 4.25, 0.2).path; n.gaze = null; if (r?.length) K.crew().go(n, r.slice(1), { pace: 1.1, yaw: i ? 2.7 : 0 }); }); const d = K.who('doctor'), w = setInterval(() => { if (at() !== 'ward' || !d.path.length) { clearInterval(w); if (at() === 'ward') K.crew().show(d, false); } }, 200); },
    // he drives the hero home: waiting by the doors of the ward, and then only a voice in the car
    async dadComes() { fetchDad(); const e = t + 7; await K.until(() => lift.cast || t > e); byDoors(true); }, dadMeets() { const n = dad(), p = hero(); if (!n) return; n.gaze = watch; n.def.yaw = () => toward(n); feel(n, 'soft'); const d = far(p, n.def.x, n.def.z); if (d > 0.9 && d < 2.1) { n.path = []; return; } const q = lift.cast.free(p.x + (n.def.x - p.x) / d * 1.55, p.z + (n.def.z - p.z) / d * 1.55); lift.cast.walk(n, q.x, q.z, { yaw: () => toward(n), pace: 1.1 }); },
    async inCar() { if (lift.drive) return; const [{ createDrive }, day] = await Promise.all([import('../nights/drive.js'), import('./street.js')]); if (lift.drive || at() !== 'ward') return; lift.drive = createDrive(K.hud, day); K.riding(true); lift.drive.start(); sound.world('dry', 2); sound.rev(1); sound.play('slam', 0.4); setTimeout(() => sound.play('slam', -0.4), 900); },
    seeBush() { lift.drive?.pass('bush'); }, seeBike() { lift.drive?.pass('bike', { up: -70, seconds: 6.5, scale: 1.25 }); }, seePark() { lift.drive?.pass('park'); }, seeWorks() { lift.drive?.works(); sound.rev(0.4); const e = t + 12; return K.until(() => !lift.drive || lift.drive.still || t > e).then(() => sound.rev(0)); }, moveOff() { lift.drive?.leaveCat(3.4); sound.rev(1); }, pullUp() { lift.drive?.slow(); sound.rev(0); }, rideOff() { lift.drive?.dark(); sound.world(null, 1.4); setTimeout(() => sound.play('slam', 0.3), 900); },
    dadIn() { const n = dad(), p = hero(), q = family.free(p.x + 0.75, p.z + 0.35); sound.play('door', 0); family.place(n, q.x, q.z, 0); n.gaze = null; family.walk(n, 0.4, -8.0, { yaw: () => toward(n), pace: 0.95 }); },
    inHall() { if (room(mum().def.x, mum().def.z) !== 'hall') ENTER.hall(); }, dadNear() { come(dad(), 1.6); return arrived(dad()); }, mumNear() { come(mum(), 1.5); mum().carry = true; return arrived(mum()); }, mumDone() { mum().gaze = null; mum().def.yaw = mum().o.rotation.y; },
    mumClose() { const m = mum(); if (m && (far(hero(), m.def.x, m.def.z) > 3.2 || room(m.def.x, m.def.z) !== room())) { const q = before(2.6); family.walk(m, q.x, q.z, { yaw: () => toward(m), pace: 1.2 }); } },
    kettleOn() { omens.kettle(true); sound.play('whistle', K.pan(omens.kettleAt)); }, kettleOff() { omens.kettle(false); }, shadowOn() { omens.shadow(mum()); }, shadowOff() { omens.shadow(null); }, shadowTail() { omens.stranger(1); }, shadowLooks() { omens.stranger(2); sound.play('scratch', K.pan(omens.shadowAt)); }, spark() { K.again(true); game.unlock?.('spark_bolt'); }, sparked() { K.again(false); }, warm() { K.again(true); game.unlock?.('heal_swirl'); },
    gnomeUp() { gnome.wake(); sound.play('sparkle', K.pan(gnome.at)); }, gnomeAwake() { if (!gnome.up) gnome.wake(true); }, gnomeJump() { gnome.pointing = false; gnome.jump(); }, atHedge() { gnome.target = { x: -6.7, z: 5.05 }; gnome.pointing = true; },
    rat() {
      const f = game.fight, p = hero(), good = ['pot8', 'pot9', 'pot10', 'pot4', 'pot11', 'pot12'].map(id => sim().get(id)).filter(e => e && e.step === 0), away = rec.mark === 'second' ? good.filter(q => far(p, q.x, q.z) > 3.2).sort((a, b) => far(p, a.x, a.z) - far(p, b.x, b.z)) : [], e = away[0] || good[0] || sim().get('pot8'); if (e.step) stage.twin.repair(e.id, 'story'); pot = e.id; rec.pot = pot; f.mobs.clear(); for (const m of K.cast()) stage.twin.veil(m.twin, false);
      foe = f.mobs.spawn('rat', { kind: 'rat', twin: pot, level: 1 }); f.mobs.brain.nav.ready(); K.foe(foe, 'o_low'); stage.twin.veil(pot, true); f.fill(); sound.play('scratch', K.pan({ x: foe.x, z: foe.z }));
    },
    atRat() { gnome.target = foe; gnome.pointing = true; }, ratWakes() { K.wake(); gnome.pointing = false; },
    potDown() { const e = sim().get(pot || rec.pot); if (e && e.step < 3) stage.twin.hit(e.id, 999, { x: 0.3, z: 1 }, 'story'); gnome.pointing = false; },
    // Dad comes out by the back door and sits down where the pot was, because that is where the hero is
    dadOut() { const n = dad(), e = sim().get(rec.pot); put(n, 1.15, -1.75, 0); sound.play('door', K.pan({ x: 1.15, z: -1 })); feel(n, 'worry'); n.gaze = watch; const q = seat(); n.sat = q; family.walk(n, q.x, q.z, { yaw: () => toward(n), pace: 1.05 }); void e; },
    dadSits() { const n = dad(), q = n.sat || seat(); if (far(q, n.def.x, n.def.z) > 0.25) put(n, q.x, q.z, 'hero'); sitDown(n); feel(n, 'soft'); sound.play('sheets'); }, dadSat() { ENTER.onTheGrass(true); const n = dad(), q = seat(); family.place(n, q.x, q.z, q.yaw); sitDown(n, true); n.gaze = watch; feel(n, 'soft'); },
    mumOut() { const n = mum(); put(n, 1.15, -1.75, 0); n.carry = true; n.gaze = watch; feel(n, 'worry'); sound.play('door', K.pan({ x: 1.15, z: -1 })); const q = beside(); n.sat = q; family.walk(n, q.x, q.z, { yaw: () => toward(n), pace: 1 }); }, mumSits() { const n = mum(); n.carry = false; n.def.yaw = n.o.rotation.y; sitDown(n); feel(n, 'soft'); },
    later() { for (const n of family.list) { family.pose(n, 'stand', undefined, true); feel(n, 'soft'); } put(dad(), ...SPOTS.patio.slice(0, 2), 'hero'); put(mum(), 2.2, 1.6, 'hero'); mum().carry = true; soon = t + 4; },
    gateOpen() { const n = dad(), g = SPOTS.gate; n.gaze = null; family.walk(n, g[0], g[1], { yaw: () => toward(n), pace: 1.15 }); done.gate = true; K.gate(); }, mumCalls() { const n = mum(); if (far(hero(), n.def.x, n.def.z) < 9) n.gaze = watch; },
  };
  const fetchDad = () => lift.making ||= (async s => { const { createFamily, FAMILY } = await import('../../people/family.js'), f = await createFamily({ ...K.stageFor(s), cast: FAMILY.filter(d => d.id === 'dad').map(d => ({ ...d, x: 0.9, z: 4.3 })) }); if (stage !== s) { f.dispose(); return; } f.show(f.of('dad'), false); f.busy = game.tapUsed; f.onTap = () => { if (next() === 'ride' && calm()) begin('ride'); }; lift.cast = f; K.faces(f.list); })(stage);
  const byDoors = enters => { const n = lift.cast?.of('dad'); if (!n || n.here) return; feel(n, 'soft'); n.gaze = watch; const q = lift.cast.free(0.2, 3.95); if (enters) { sound.play('door', K.pan({ x: 0.9, z: 4.4 })); lift.cast.place(n, 0.9, 4.3, PI); lift.cast.walk(n, q.x, q.z, { yaw: () => toward(n), pace: 1 }); } else { lift.cast.place(n, q.x, q.z, toward(n)); n.def.yaw = () => toward(n); } };
  // on the ward there are the people who belong there, and Dad
  const crew = { get list() { return [...K.npcs().list, ...(lift.cast?.list || [])]; }, of: id => lift.cast?.of(id) || K.npcs().of(id), get quiet() { return K.npcs().quiet; }, set quiet(v) { K.npcs().quiet = v; if (lift.cast) lift.cast.quiet = v; }, ...Object.fromEntries(['go', 'place', 'show', 'pose', 'stare', 'walk'].map(k => [k, (n, ...a) => (lift.cast?.list.includes(n) ? lift.cast : K.npcs())[k](n, ...a)])) };
  // the pot, the spot beside it with room to sit, and the hero on the grass opposite
  const seat = () => { const s = rec.sit; return { x: s[2], z: s[3], yaw: Math.atan2(s[0] - s[2], s[1] - s[3]) }; }, beside = () => { const [hx, hz, dx, dz] = rec.sit, a = Math.atan2(dx - hx, dz - hz); for (const k of [0.62, -0.62, 0.8, -0.8, 1.0, -1.0]) { const x = hx + Math.sin(a + k) * 1.7, z = hz + Math.cos(a + k) * 1.7; if (stage.world.free(x, z)) return { x, z }; } return family.free(dx + 0.8, dz); };
  const sitDown = (n, now) => { const tub = n.own.tub; n.def.yaw = toward(n); if (tub) tub.visible = true; family.pose(n, 'sit', { seat: tub ? 0.17 : 0.13, depth: tub ? 0.36 : 0.34, recline: -0.05, floor: true }, now); };
  function place() {      // Dad's place is as near the pot as possible; the hero sits 1.35 m from him with the house behind Dad if there is a choice
    const e = sim().get(rec.pot ||= 'pot8'), d = family.free(e.x, e.z + 0.02, 0.2); let best = null; for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * PI, x = d.x + Math.sin(a) * 1.5, z = d.z + Math.cos(a) * 1.5; if (!stage.world.free(x, z) || room(x, z) !== 'yard') continue; const s = Math.abs(a > PI ? a - 2 * PI : a) + Math.max(0, 0.4 - stage.world.depth(x, z) * -1) * 0; if (!best || s < best[0]) best = [s, x, z]; } const h = best ? [best[1], best[2]] : [d.x, d.z + 1.5]; return rec.sit = [...h, d.x, d.z];
  }
  const ENTER = {
    async dadHere() { if (rec.mark && rec.mark !== 'start') { ops.lids([0, 0]); return; } await fetchDad(); byDoors(); },
    hall() { for (const [n, x, z] of [[mum(), -0.5, -8.7], [dad(), 0.4, -8.0]]) { put(n, x, z, 'hero'); n.gaze = watch; } if (room() !== 'hall') { const s = stage.place.spawns.frontDoor; player.teleport(s.x, s.z); rig.yaw = s.yaw; } feel(mum(), 'worry'); feel(dad(), 'soft'); ops.lids([1, 0.6]); },
    withDad() { if (far(hero(), dad().def.x, dad().def.z) > 6.5) { const q = before(3); put(dad(), q.x, q.z, 'hero'); } }, withMum() { if (far(hero(), mum().def.x, mum().def.z) > 6.5) { const q = before(2.4); put(mum(), q.x, q.z, 'hero'); } }, free() { ops.lids([1, 0.6]); },
    gnome() { game.fight.mobs?.clear(); for (const m of K.cast()) stage.twin.veil(m.twin, false); stage.twin.veil('gnome1', true); gnome.pointing = false; if (['job', 'second'].includes(rec.mark)) gnome.wake(true); else gnome.lie(); aside(); },
    onTheGrass(keep) { if (!keep) ops.lids([0, 0.45]); const e = sim().get(rec.pot ||= 'pot8'); if (e.step < 3) stage.twin.hit(e.id, 999, { x: 0.3, z: 1 }, 'story'); const [x, z, a, b] = rec.sit && keep ? rec.sit : place(); return K.until(() => keep || K.shut()).then(() => { player.teleport(x, z); rig.yaw = Math.atan2(x - a, z - b); rig.pitch = -0.35; ops.low(1, true); }); },
  };
  const CHECK = { nearGnome: () => far(hero(), gnome.object.position.x, gnome.object.position.z) < 2.3 && !inside(), seesMum: () => mum() && K.seen(K.head('mum'), 0.55), ...Object.fromEntries(['kettle', 'inside'].map(k => [k, () => holds(k)])) };
  // from inside, the way to the gnome leads through the doors first
  const lead = () => { if (!gnome) return null; const p = hero(), w = family?.way(p.x, p.z, gnome.object.position.x, gnome.object.position.z).path; if (!w || w.length < 3) return gnome.at; const q = w.find(c => far(p, c[0], c[1]) > 1.2) || w.at(-1); return F.set(q[0], 1.3, q[1]); };
  // the one who heard it comes to see
  const heard = () => { const p = hero(), h = inside(), n = family.list.filter(q => !q.job && !q.taken && far(p, q.def.x, q.def.z) < 14).sort((a, b) => ((room(a.def.x, a.def.z) === 'yard') === h) - ((room(b.def.x, b.def.z) === 'yard') === h) || far(p, a.def.x, a.def.z) - far(p, b.def.x, b.def.z))[0]; if (n) { come(n, 2.3, 1.35); n.next = t + 14; n.quietTill = 0; soon = Math.max(t + 1.2, Math.min(soon, t + 2)); } };
  // on a tall screen the picture leans towards the other one, so that nobody is cut in half
  const both = (id, other) => () => { const a = K.head(id), n = K.who(id), o = K.who(other), b = rig.camera.aspect < 0.8 && n?.here && o?.here && far(n.def, o.def.x, o.def.z) < 1.5 && K.head(other); if (!a || !b) return a; const c = rig.camera.position, off = Math.abs(wrap(Math.atan2(a.x - c.x, a.z - c.z) - Math.atan2(b.x - c.x, b.z - c.z))); return F.copy(a).lerp(b, Math.min(0.24, 0.05 / Math.max(0.05, off))); };      // never so far that the one who speaks is cut in half
  // the worst of the living room that can be seen from here: the telly and the armchair if nothing leans across, otherwise what else lies there. Chosen once, when the hero has stopped
  let worst = null; function wreck(i, id) {
    const p = hero(); if (!worst || i === 0 && worst.t < t - 6) { const w = { telly1: 9, easychair1: 8 }, l = sim().list().filter(e => e.step > 1 && e.state !== 'away' && room(e.x, e.z) === 'living' && far(p, e.x, e.z) > 1.5 && !leaning(p, e.x, e.z) && family.sees(p.x, p.z, p.x + (e.x - p.x) * 0.7, p.z + (e.z - p.z) * 0.7, over)).sort((a, b) => (w[b.id] || 0) - (w[a.id] || 0) || b.max - a.max); worst = { t, ids: l.map(e => e.id) }; } worst.t = t;
    const e = sim().get(worst.ids[Math.min(i, worst.ids.length - 1)] || id); return F.set(e.x, 0.45, e.z);
  }
  const PLACES = { mum: both('mum', 'dad'), dad: both('dad', 'mum'), kettle: () => omens?.kettleAt, shadow: () => omens?.shadowAt,  gnome: () => gnome?.at, telly: () => wreck(0, 'telly1'), chair: () => wreck(1, 'easychair1'), patch: () => { const e = sim().get('lawnpatch1'); return F.set(e.x, 0.1, e.z); }, pot: () => { const n = family?.of('dad'), e = sim().get(rec.pot); return n?.own.tub?.visible ? n.own.tub.getWorldPosition(F).setY(0.2) : F.set(e.x, 0.25, e.z); }, sky: () => F.set(rec.sit[2] - 3, 9, rec.sit[3] - 14), gate: () => F.set(-5.2, 1.0, 11.4), way: lead };
  const TARGET = { nearGnome: 'way', seesMum: 'mum' };

  // while the hero is somewhere else, they keep to a window
  function aside() { if (!family) return; const p = hero(), l = WATCH.map(w => [far(p, w[0], w[1]), w]).filter(q => q[0] > 3).sort((a, b) => (room(b[1][0], b[1][1]) !== room()) - (room(a[1][0], a[1][1]) !== room()) || a[0] - b[0]); family.list.forEach((n, i) => { const w = (l[i] || l[0] || [0, WATCH[3]])[1]; if (n.still) family.pose(n, 'stand'); n.bend = 0; n.job = null; n.carry = false; n.gaze = watch; family.walk(n, w[0], w[1], { yaw: w[2], pace: 1.3 }); feel(n, 'worry'); }); }

  // ---- an ordinary day
  const tags = n => { const r = room(n.def.x, n.def.z), l = [r === 'yard' ? 'yard' : 'in']; if (r === 'kitchen') l.push('kitchen'); if (n.spot && SPOTS[n.spot] && far(n.def, SPOTS[n.spot][0], SPOTS[n.spot][1]) < 1) l.push(SPOTS[n.spot][3]); return l; };
  const calm = () => stage && !K.running() && !K.talking() && stage.twin.world === 'real' && !stage.twin.switching && !game.episode.sensing && !game.busy && !game.paused;
  async function speak(n, tapped = false) { const id = life.pick({ who: n.id, clock: clock(), tags: tags(n), holds, tapped }); if (!id) return false; n.quietTill = t + 16; n.gaze = watch; family.stare(n); await K.fetch([id]); if (calm()) await ops.say(id, { view: false }); n.gaze = null; return true; }
  // indoors they keep finding something to do near by; outdoors they get on with things
  function errand(n) {
    if (game.after.grave && Math.random() < 0.7) { come(n, 3.2, 0.9); n.carry = false; n.next = t + 12 + Math.random() * 8; feel(n, 'worry'); return; }
    const h = inside(), p = hero(), list = DAY[n.id][h ? 'in' : Math.random() < (n.id === 'mum' ? 0.45 : 0.8) ? 'yard' : 'in'].filter(s => s !== n.spot && far(p, SPOTS[s][0], SPOTS[s][1]) > 1.1 && family.list.every(o => o === n || o.spot !== s)); if (!list.length) return; const same = h ? list.filter(s => room(SPOTS[s][0], SPOTS[s][1]) === room()) : []; go(n, same.length && Math.random() < 0.7 ? same[Math.random() * same.length | 0] : list[Math.random() * list.length | 0]);
    n.carry = n.id === 'mum' && Math.random() < 0.4; n.next = t + (h ? 14 : 26) + Math.random() * 16; feel(n, h ? hurt() : 'soft');
  }
  const hurt = () => { const l = rec.broke || 0; return clock() - l < 90 && l ? 'worry' : 'rest'; };
  function chore(n) {
    const old = clock() - (rec.home ||= clock()) > 300, l = sim().list().filter(e => e.step && e.state !== 'away' && !['gnome1', 'lawnpatch1'].includes(e.id) && (e.due >= 0 && sim().t > e.due - 130 || old && e.due < 0) && far(hero(), e.x, e.z) > 1.7 && !family.list.some(o => o.job?.id === e.id)).sort((a, b) => (b.due >= 0) - (a.due >= 0) || far(n.def, a.x, a.z) - far(n.def, b.x, b.z)), e = l[0]; if (!e) return false;
    const w = family.walk(n, e.x, e.z, { yaw: Math.atan2(e.x - n.def.x, e.z - n.def.z) }); if (!w) return false; if (far(e, w.x, w.z) > 1.5) { n.path = []; return false; } n.def.yaw = Math.atan2(e.x - w.x, e.z - w.z); n.spot = null; n.gaze = null; n.carry = false; n.job = { id: e.id, t: 0 }; return true;
  }
  let again = 0;
  function day(dt) {
    const p = hero();
    for (const n of family.list) {
      if (n.taken) continue;
      if (n.job) { const e = sim().get(n.job.id); if (!e?.step) { n.job = null; n.bend = 0; n.next = t + 6; } else if (!n.path.length) { n.bend = 1; n.job.t += dt; if (n.job.t > 3) { stage.twin.repair(e.id, 'parent'); n.bend = 0; n.job = null; n.next = t + 9; if (far(p, n.def.x, n.def.z) < 6) life.happened('mended', clock()); rec.chore = clock(); } } continue; }
      if (n.path.length) continue; const d = far(p, n.def.x, n.def.z); if (d < 2.2 && !n.gaze && inside()) { n.gaze = watch; n.glance = t + 3 + Math.random() * 3; } else if (n.gaze === watch && n.glance && t > n.glance) { n.gaze = null; n.glance = 0; }
      if (t > (n.next ??= t + 8 + Math.random() * 10) && n.stare <= 0 && !K.talking()) { if (clock() - (rec.chore || 0) > 45 && next() !== 'living' && next() !== 'kitchen' && chore(n)) continue; errand(n); }
    }
    // nobody came close enough to say anything about it: somebody tries again
    const last = life.news.at(-1); if (/^(broke|street|today|over)/.test(last?.what[0]) && clock() - last.clock < 34 && !Object.keys(last.heard).length && t > again && calm() && !family.list.some(n => n.path.length && n.quietTill === 0)) { again = t + 5; heard(); }
    if (t > soon && calm()) { const news = life.news.at(-1), hot = news && clock() - news.clock < 40, n = family.list.filter(q => !q.taken && (hot || !game.after.grave) && !q.path.length && !q.job && t > (q.quietTill || 0) && far(p, q.def.x, q.def.z) < (hot ? 4.5 : 3.4) && (room(q.def.x, q.def.z) === room() || hot && clear(q.def.x, q.def.z))).sort((a, b) => far(p, a.def.x, a.def.z) - far(p, b.def.x, b.def.z))[0]; if (n && (hot && !news.heard[n.id] || player.speed < 0.4)) { soon = t + (hot ? 9 : 19); speak(n).then(ok => { if (!ok) soon = t + 6; }); } }
  }

  // ---- which scene, and when
  const REST = { yard: 6, wrong: 75, walk: 45 };
  function due() {
    const s = next(); if (!s || SCENES[s].at !== at() || !calm() || game.offer?.hold && player.hold) return null; const p = hero(), r = at() === 'home' ? room() : null, near = (n, d) => n && far(p, n.def.x, n.def.z) < d, since = clock() - (rec.at || 0);
    if (s === 'leave') { const q = rec.rest; q.t += tick; return q.t > 55 && walked > 7 && talked > 0 && player.speed < 1.2 || q.t > 130 ? s : null; }
    if (s === 'ride') { if (!lift.cast) { fetchDad(); return null; } byDoors(); return since > 1 && (near(dad(), 2.1) || far(p, 0.9, 4.6) < 1.5 || since > 90 && player.speed < 0.3) ? s : null; }
    if (s === 'door') return s; if (s === 'living') return r === 'living' && near(dad(), 4.4) || r === 'living' && since > 14 ? s : null; if (s === 'kitchen') return r === 'kitchen' && (near(mum(), 4.2) || since > 14) ? s : null;
    if (s === 'yard') return r === 'yard' && near(dad(), 4.6) && room(dad().def.x, dad().def.z) === 'yard' || r === 'yard' && since > 30 ? s : null; if (s === 'wrong') return since > (rec.tidied > 2 ? REST.wrong * 0.7 : REST.wrong) && stage.twin.open ? s : null; if (s === 'other' || s === 'found') return s; if (s === 'walk') return since > REST.walk && r === 'yard' && near(dad(), 9) || since > REST.walk * 2.2 ? s : null; return null;
  }
  async function begin(s) {
    const c = SCENES[s], f = family; rec.scene = s; rec.mark ||= 'start'; if (f) { for (const n of f.list) { n.job = null; n.bend = 0; n.stare = 0; } f.quiet = true; } game.episode.auto = false;
    const ok = await K.play([{ id: s, ...c }], rec); if (!ok) return; done[s] = 1; rec.at = clock(); delete rec.scene; delete rec.mark; if (family) { family.quiet = false; for (const n of family.list) { n.gaze = null; n.next = t + 12; } } soon = t + 14;
    if (s === 'ride') { K.save(); player.hold = true; if (await game.go('home', 'frontDoor') === false) { K.riding(false); lift.drive?.dispose(); lift.drive = null; ops.lids([1, 0.8]); K.gate(); } return; }
    // three scenes hang together: what is wrong, the other garden, and what comes after
    if (s === 'wrong' || s === 'other') return begin(s === 'wrong' ? 'other' : 'found'); settle(); K.gate(); K.save(); if (!next()) K.over?.();
  }
  const settle = () => { game.episode.auto = at() !== 'home' || !!done.found; };
  const api = {
    SCENES, rec, DO, CHECK, PLACES, TARGET, ENTER, holds, life, comes, get family() { return family; }, get crew() { return lift.cast ? crew : null; }, get drive() { return lift.drive; }, get gnome() { return gnome; }, get next() { return next(); }, get lines() { return daily; },
    ops: { to: ([id, spot, yaw]) => { const n = family?.of(id); if (n) go(n, spot, yaw, 1.05); }, feel: ([id, m]) => { const n = K.who(id); if (n) feel(n, m); } },
    // doors that lead away: shut until somebody has said so; nobody walks back to the hospital on the first afternoon
    open(door) { if (door.to === 'ward') return !!done.found; if (door.to === 'home') return !!(done.ride || D.places.home); if (door.to === 'bush' || door.to === 'park') return !!(done.gate || done.walk || D.places.bush || D.places.park); return true; },
    // the parents of a place under the loading picture if the hero is about to meet them, otherwise when there is time
    async enter(s, { covered }) {
      if (lift.drive) { lift.drive.dispose(); lift.drive = null; K.riding(false); } stage = s; ready = false; offs.forEach(f => f()); offs = [s.twin.on(ev => {
        if (at() !== 'home') return; if (ev.type === 'switch') { if (ev.phase === 'start' && ev.to === 'magic' && !K.running()) aside(); if (ev.phase === 'end' && ev.to === 'real' && !K.running()) { rec.broke = room() !== 'yard' ? clock() : rec.broke; const m = life.news.at(-1); if (!m || clock() - m.clock > 20) life.happened('episode', clock()); soon = t + 3; for (const n of family?.list || []) if (!n.taken) { feel(n, 'soft'); n.next = t + 1; } } return; }
        const e = ev.entity; if (!e || ev.entry?.by === 'story') return; if (ev.type === 'hit' && ev.changed) { life.happened(e.place === 'yard' ? 'broke:yard' : 'broke:in', clock()); if (calm()) heard(); } if (ev.type === 'repair' && ev.by === 'player') { rec.tidied = (rec.tidied || 0) + 1; if (t < praise && e.id !== 'gnome1') return; praise = t + 28; life.happened([`tidied:${e.id}`, `tidied:${room(e.home.x, e.home.z)}`, 'tidied'], clock()); soon = Math.min(soon, t + 1.2); }
      })];
      if (s.place.id !== 'home') return; done.leave ||= 1; done.ride ||= 1; rec.home ||= clock(); omens = createOmens(s, (x, z) => { const q = family.free(x, z, 0.1); return Math.hypot(q.x - x, q.z - z) < 0.08; }); s.lighting.adopt?.(omens.group); building = covered ? make(s) : null; await building;
    },
    async make() { if (at() === 'home' && !family) await (building ||= make(stage)); },
    async grown(s) { if (s.place.id !== 'home') return; await api.make(); if (stage !== s) return; const { createGnome } = await import('./gnome.js'); if (stage === s) gnome = createGnome(s); },
    async way(x, z) { const p = hero(); return family ? family.way(p.x, p.z, x, z).path : (await K.nav()).path(p.x, p.z, x, z, 0.25).path; },
    begin() { if (ready) return; ready = true; settle(); if (rec.scene) begin(rec.scene); },
    tap(n) { if (at() === 'ward') { talked++; return false; } if (calm() && !game.after.reply(n)) speak(n, true); return true; },
    leave() { offs.forEach(f => f()); offs = []; lift.cast?.dispose(); lift.cast = lift.making = null; family?.dispose(); gnome?.dispose(); omens?.dispose(); family = gnome = omens = stage = building = null; ready = false; },
    beast: id => id === 'gnome' ? gnome : null, bodies: () => (family || lift.cast)?.bodies() || [],
    shutDoor() { if (turned && t - turned < 25) return; turned = t; const n = K.who('nurse'); say(n && far(hero(), n.def.x, n.def.z) < 4.5 ? (rec.turned = (rec.turned || 0) + 1) % 2 ? 'l_wait_n' : 'l_wait_n2' : 'a_door'); },
    update(dt, camera) {
      t += dt; if (!stage) return; const p = hero(); if (last) walked += Math.min(0.5, far(p, last[0], last[1])); last = [p.x, p.z]; gnome?.update(dt, camera.position); omens?.update(dt, camera); family?.update(dt); lift.cast?.update(dt); if (!ready) return; if (family && !K.running() && stage.twin.world === 'real' && !stage.twin.switching) day(dt);
      if (at() === 'ward') telly(dt, p); if (at() === 'ward' && !done.leave && calm() && far(p, 0.9, 4.6) < 1.15) api.shutDoor(); if ((tick += dt) > 0.4) { const s = due(); tick = 0; if (s) begin(s); }
    },
  };
  // the minute before the doctor comes: the television has something to add, and goes blank once it has been read
  function telly(dt, p) {
    const o = K.odd(), q = rec.rest; if (!o) return; if (done.leave || q.telly || !calm()) { if (telly.on) { telly.on = false; o.tv(false); } return; } if (q.t < 14) return;
    const see = far(p, o.tvAt.x, o.tvAt.z) < 8 && K.seen(o.tvAt, 0.75); if (!telly.on && (see || q.t > 30)) { telly.on = true; telly.read = 0; o.tv(true, 'Same time tomorrow?'); sound.play('chime', K.pan(o.tvAt)); } if (telly.on && see && (telly.read += dt) > 3.6) { q.telly = 1; telly.on = false; o.tv(false); }
  }
  const say = async id => { await K.fetch([id]); if (calm()) await ops.say(id, { view: false }); };
  async function make(s) { const { createFamily } = await import('../../people/family.js'), f = await createFamily(K.stageFor(s)); if (stage !== s) { f.dispose(); return; } family = f; f.busy = game.tapUsed; f.onTap = n => api.tap(n); for (const n of f.list) feel(n, 'rest'); if (done.door) { go(mum(), 'cooker'); go(dad(), done.kitchen && !done.wrong ? 'patch' : 'telly'); for (const n of f.list) { const e = n.path.at(-1); if (e) f.place(n, e[0], e[1], n.def.yaw); } } }
  if (done.door || done.leave && D.places.home) done.ride ||= 1;      // from before there was a ride
  rec.rest ||= { t: 0 }; void S; return api;
}

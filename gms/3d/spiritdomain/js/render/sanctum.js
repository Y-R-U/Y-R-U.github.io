import { ensure } from './gear.js';
import { anvil, forge, stall, seerStone, crate, survivorHead, survivorTorso, survivorArm, survivorLeg, WEAPON, ramp, GRIP } from './gearmodels.js';
import * as K from './sanctumkit.js';
import { SURVIVORS } from '../data/survivors.js';
import { COURT, PROPS, LAMPS, SPOTS } from '../data/sanctum.js';

// The Sanctum: a walled chapel courtyard built over the Anchor's square, warm against the dark city outside. The
// street's own clutter inside the walls is hidden while it stands. Survivors you have rescued stand at their stations.
// Spots are where the UI pins its labels. show(on, { people:[ids], endless }).
const PROP = { slots: { p: { at: [0, 0, 0] } }, animate(J, s) { J.p.ry = s.ry || 0; } };
const B = {
  floor: K.floor, north: K.northWall, west: K.sideWall, east: K.sideWall, lowL: () => K.lowWall(116), lowR: () => K.lowWall(116), postL: K.gatePost, postR: K.gatePost,
  tree: K.tree, bedW: () => K.bed(40, 2), bedE: () => K.bed(52, 3), bedN: () => K.bed(30, 5), lampNW: K.lampPost, lampNE: K.lampPost, lampSW: K.lampPost, lampSE: K.lampPost,
  bench: K.bench, shelf: K.shelf, lectern: K.lectern, board: K.board, cushion: K.cushion, stall, crate1: () => crate(), crate2: () => crate('8c6c5c'), forge, anvil, seer: seerStone,
  doorShut: () => K.foldDoor(false), doorOpen: () => K.foldDoor(true),
};
export function personParts(actors, s) {
  const L = s.look, k = 'sv.' + s.id, parts = { head: ensure(actors, k + '.head', () => survivorHead(L.skin, L.hair, L.style)), torso: ensure(actors, k + '.torso', () => survivorTorso(L.cloth, L.trim)), armL: ensure(actors, k + '.arm', () => survivorArm(L.cloth, L.skin)), armR: k + '.arm', legL: ensure(actors, k + '.leg', () => survivorLeg(L.legs)), legR: k + '.leg' };
  if (L.hammer) parts.weapon = ensure(actors, 'sv.hammer', () => WEAPON.mallet(ramp(['8c8ca0', '44445c', 'ffb060']), GRIP));
  return parts;
}
export function createSanctum({ actors, lights, zone, world, zoneLights = [] }) {
  const ax = zone.anchor.x, az = zone.anchor.z, things = [], people = {}, doors = {}, lamps = [], hid = []; let on = false, built = false, want = { people: [], endless: false };
  const prop = (key, build, x, z, ry, scale, tilt) => { const a = actors.spawn({ rig: PROP, parts: { p: ensure(actors, 'sa.' + key, build) }, scale }); a.hide(); const t = { a, st: { x: ax + x, z: az + z, y: 0, yaw: 0, ry, time: 0, tilt, smooth: true } }; things.push(t); return t; };
  function build() {
    built = true;
    for (const p of PROPS) {
      if (p.part === false) continue;
      if (p.id === 'door') { for (const k of ['doorShut', 'doorOpen']) doors[k] = prop(k, B[k], p.x, p.z, 0, 1, 0); continue; }
      prop(p.id, B[p.id], p.x, p.at ?? p.z, p.ry, p.scale, p.tilt);
    }
    for (const s of SURVIVORS) {
      const [x, z, yaw] = s.station, a = actors.spawn({ parts: personParts(actors, s), scale: s.look.small ? 0.85 : 1.05 }); a.hide();
      people[s.id] = { a, person: s, st: { x: ax + x, z: az + z, y: 0, yaw, speed: 0, phase: 0, action: 'idle', t: 0, dur: 0, combo: 0, time: 0, flash: 0, smooth: true } };
    }
  }
  const inside = (b) => b.kind !== 'anchor' && b.x > ax + COURT.x0 - 0.8 && b.x < ax + COURT.x1 + 0.8 && b.z > az + COURT.z0 - 1.5 && b.z < az + COURT.z1 + 0.6;
  const shown = () => [...things.filter((t) => t !== doors.doorShut && t !== doors.doorOpen), doors[want.endless ? 'doorOpen' : 'doorShut'], ...want.people.map((id) => people[id]).filter(Boolean)];
  return {
    get on() { return on; }, things, people,
    spots: Object.fromEntries(Object.entries(SPOTS).map(([k, [x, z, y]]) => [k, { x: ax + x, z: az + z, y }])),
    show(v, info) {
      if (info) want = { people: info.people || [], endless: !!info.endless };
      if (v === on) { if (v) for (const t of [...things, ...Object.values(people)]) t.a.hide(); return; }
      on = v; if (v && !built) build();
      if (v) {
        for (const [x, z, color, r, i, flicker] of LAMPS) lamps.push(lights.add({ x: ax + x, z: az + z, r, color, i, flicker }));
        for (const z of zoneLights) if (inside({ x: z.l.x, z: z.l.z })) { z.off = true; lights.set(z.id, { i: 0 }); }
        if (world) for (const b of zone.breakables) if (!b.gone && inside(b)) { b.sanct = true; hid.push(b.id); world.setStage(b.id, b.stage, { gone: true }); }
      } else {
        for (const l of lamps) lights.remove(l); lamps.length = 0; for (const t of [...things, ...Object.values(people)]) t.a.hide();
        for (const z of zoneLights) if (z.off) { z.off = false; lights.set(z.id, { i: z.l.i ?? 1 }); }
        for (const id of hid) { const b = zone.breakables[id]; if (b.sanct) { b.sanct = false; world.setStage(id, b.stage, { gone: false }); } } hid.length = 0;
      }
    },
    update(time) {
      if (!on) return;
      const list = shown();
      for (const t of list) {
        t.st.time = time;
        if (t.person?.look.hammer) { const k = (time % 1.3) / 1.3; t.st.action = k < 0.5 ? 'slash' : 'idle'; t.st.t = k * 1.3; t.st.dur = 0.65; t.st.shape = 'slam'; t.st.wind = 0.45; }
        t.a.pose(t.st);
      }
    },
  };
}

import { ensure } from './gear.js';
import { anvil, forge, stall, seerStone, crate, brazier, survivorHead, survivorTorso, survivorArm, survivorLeg, WEAPON, ramp, GRIP } from './gearmodels.js';

// The Sanctum: the Anchor's square, held and lit, with the people you have pulled out of the dark. Props and survivors
// are actors in the shared batch; spots are where the UI pins its labels (Shop, Smith, Seer, the Anchor).
const PROP = { slots: { p: { at: [0, 0, 0] } }, animate(J, s) { J.p.ry = s.ry || 0; } };
const PEOPLE = [
  { id: 'keeper', name: 'Mrs Okafor', role: 'Shop', skin: 2, hair: '2a1c24', style: 1, cloth: '3c7c5c', trim: 'f4e6c4', legs: '3c3c58', at: [-5.2, -0.6], yaw: 0.1 },
  { id: 'smith', name: 'Big Dev', role: 'Smith', skin: 0, hair: 'c8642c', style: 3, cloth: '6c4c3c', trim: 'ffb060', legs: '3c3028', at: [5.6, 1.2], yaw: -1.2, hammer: true },
  { id: 'seer', name: 'Old Wren', role: 'Seer', skin: 3, hair: 'e8e4f0', style: 2, cloth: '4c3c7c', trim: 'c8a0ff', legs: '2c2440', at: [1.4, -4.4], yaw: -0.5 },
  { id: 'kid', name: 'Pip', role: '', skin: 1, hair: '4c2c1c', style: 0, cloth: 'c84c5c', trim: 'ffe27a', legs: '3c4c7c', at: [-2.6, 3.6], yaw: 0.6, small: true },
  { id: 'warden', name: 'Sgt. Hollis', role: '', skin: 1, hair: '1c1c24', style: 0, cloth: '3c4c6c', trim: 'c8d0e0', legs: '2c3044', at: [3.4, 4.2], yaw: -0.4 },
];
export function createSanctum({ actors, lights, zone }) {
  const ax = zone.anchor.x, az = zone.anchor.z, things = [], lamps = []; let on = false, built = false;
  const prop = (key, build, x, z, ry = 0, scale = 1) => { const a = actors.spawn({ rig: PROP, parts: { p: ensure(actors, key, build) }, scale }); a.hide(); things.push({ a, st: { x: ax + x, z: az + z, y: 0, yaw: 0, ry, time: 0, tilt: 0.5, smooth: true } }); };
  function build() {
    built = true;
    prop('sa.stall', stall, -5.4, -2.6, 0, 1.5); prop('sa.crate1', () => crate(), -7.9, -1.6, 0.3, 1.3); prop('sa.crate2', () => crate('8c6c5c'), -7.6, -0.2, -0.2, 1.1);
    prop('sa.forge', forge, 5.8, -2.0, 0, 1.5); prop('sa.anvil', anvil, 4.4, 2.2, 0.2, 1.35);
    prop('sa.seer', seerStone, -0.4, -5.4, 0, 1.4); prop('sa.braz1', brazier, -2.4, 5.2); prop('sa.braz2', brazier, 2.4, 5.6);
    for (const p of PEOPLE) {
      const k = 'sv.' + p.id, parts = { head: ensure(actors, k + '.head', () => survivorHead(p.skin, p.hair, p.style)), torso: ensure(actors, k + '.torso', () => survivorTorso(p.cloth, p.trim)), armL: ensure(actors, k + '.arm', () => survivorArm(p.cloth, p.skin)), armR: k + '.arm', legL: ensure(actors, k + '.leg', () => survivorLeg(p.legs)), legR: k + '.leg' };
      if (p.hammer) parts.weapon = ensure(actors, 'sv.hammer', () => WEAPON.mallet(ramp(['8c8ca0', '44445c', 'ffb060']), GRIP));
      const a = actors.spawn({ parts, scale: p.small ? 0.85 : 1.05 }); a.hide();
      things.push({ a, person: p, st: { x: ax + p.at[0], z: az + p.at[1], y: 0, yaw: p.yaw, speed: 0, phase: 0, action: 'idle', t: 0, dur: 0, combo: 0, time: 0, flash: 0, smooth: true } });
    }
  }
  const LAMPS = [[-5.2, -1.4, 'ffd08a', 4.5, 0.9], [5.8, -1.4, 'ff8c3c', 5, 1.3], [0, -5, 'c8a0ff', 4.5, 1], [-2.4, 5.2, 'ffb060', 3, 0.7], [2.4, 5.6, 'ffb060', 3, 0.7]];
  return {
    get on() { return on; }, things,
    spots: { shop: { x: ax - 5.4, z: az - 2.6, y: 3.2 }, smith: { x: ax + 5.8, z: az - 1.8, y: 2.6 }, seer: { x: ax - 0.4, z: az - 5.4, y: 3.6 }, anchor: { x: ax, z: az + 0.4, y: 1.6 } },
    people: PEOPLE,
    show(v) {
      if (v === on) return; on = v; if (v && !built) build();
      if (v) for (const [x, z, color, r, i] of LAMPS) lamps.push(lights.add({ x: ax + x, z: az + z, r, color, i, flicker: color === 'ff8c3c' || color === 'ffb060' ? 0.12 : 0.03 }));
      else { for (const l of lamps) lights.remove(l); lamps.length = 0; for (const t of things) t.a.hide(); }
    },
    update(time) {
      if (!on) return;
      for (const t of things) {
        t.st.time = time;
        if (t.person?.hammer) { const k = (time % 1.3) / 1.3; t.st.action = k < 0.5 ? 'slash' : 'idle'; t.st.t = k * 1.3; t.st.dur = 0.65; t.st.shape = 'slam'; t.st.wind = 0.45; }
        t.a.pose(t.st);
      }
    },
  };
}

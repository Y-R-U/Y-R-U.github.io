import * as THREE from 'three';
import { FLAG } from '../config.js';
import { GeoBuffer, Model, Voxels, buildGeometry } from './model.js';

// Instanced part-built characters: heroes, survivors, humanoid or otherwise anomalies. All of them share ONE BatchedMesh
// (one draw call + one shadow call), so a crowd costs matrices, not draws.
//
//   const actors = createActors(pipe, { capacity: 1600 });
//   actors.definePart('slime.body', voxels | Model, { pivot:[vx,vy,vz], unit })     unit defaults to 1/16 m per voxel
//   const a = actors.spawn({ rig:'biped', parts:{ head:'hero.head', torso:'hero.torso', ... } });
//   a.setPart('helm', 'iron.helm')   a.setPart('helm', null)                        visible gear
//   a.pose(state)   a.hide()   a.remove()
//
// Rig slots (biped): head hair helm torso chest cloak armL armR gloveL gloveR legL legR bootL bootR weapon offhand.
// Other bodies: pass rig:{ slots:{ name:{ at:[x,y,z], parent } }, animate(joints, state) } (see docs/KITS.md).
export const VX = 1 / 16;
export const KIND = { hero: 1, anomaly: 2, glitched: 3, burning: 4, splitting: 5, ghost: 6, ghost2: 7, heavy: 8, mirrored: 9, haunted: 10, shielded: 11, vampiric: 12, volatile: 13, phasing: 14, frenzied: 15, commanding: 16, echoing: 17, rewinding: 18 };
export const TINT = { none: 0, burn: 1, chill: 2, shock: 3, frozen: 4, bleed: 5 };
const TILT = 0.5;      // everyone leans back a little towards the camera, so faces read from above

export const BIPED = {
  torso: { at: [0, 6.5, 0] }, chest: { at: [0, 0, 0], parent: 'torso' }, cloak: { at: [0, 8, -3.4], parent: 'torso' },
  head: { at: [0, 9, 0], parent: 'torso' }, hair: { at: [0, 0, 0], parent: 'head' }, helm: { at: [0, 0, 0], parent: 'head' },
  armL: { at: [5.6, 7.6, 0], parent: 'torso' }, armR: { at: [-5.6, 7.6, 0], parent: 'torso' },
  gloveL: { at: [0, 0, 0], parent: 'armL' }, gloveR: { at: [0, 0, 0], parent: 'armR' },
  offhand: { at: [0, -6.4, 1], parent: 'armL' }, weapon: { at: [0, -6.4, 1], parent: 'armR' },
  halo: { at: [0, 21, -1], parent: 'head' },
  legL: { at: [2.5, 6.5, 0] }, legR: { at: [-2.5, 6.5, 0] }, bootL: { at: [0, 0, 0], parent: 'legL' }, bootR: { at: [0, 0, 0], parent: 'legR' },
};
const ORDER = ['torso', 'legL', 'legR', 'chest', 'cloak', 'head', 'armL', 'armR', 'hair', 'helm', 'gloveL', 'gloveR', 'offhand', 'weapon', 'bootL', 'bootR', 'halo'];
const S = Math.sin, C = Math.cos, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (k) => 1 - (1 - k) ** 3;

// state: { x, y, z, yaw, speed (m/s), action:'idle|slash|dash|hurt|dead|cast', t, dur, combo, time, flash, scale, tilt }
// yaw 0 faces the camera (+Z). t counts up from the start of the action.
export function animateBiped(J, s) {
  const run = clamp(s.speed / 6, 0, 1), w = s.phase ?? s.time * 11, idle = 1 - run, b = S(s.time * 2.6);
  const sw = S(w) * run;
  J.root.y += Math.abs(C(w)) * 1.5 * run; J.torso.y += b * 0.28 * idle;
  J.legL.rx = sw * 0.95; J.legR.rx = -sw * 0.95;
  J.armL.rx = -sw * 0.85 - 0.08; J.armR.rx = sw * 0.6 - 0.15; J.armL.rz = 0.16 + 0.05 * b * idle; J.armR.rz = -0.2 - 0.05 * b * idle;
  J.torso.rx = 0.16 * run; J.torso.ry = sw * 0.14; J.head.rx = -0.1 * run + b * 0.03 * idle; J.head.rz = S(w) * 0.05 * run;
  J.cloak.rx = 0.12 + run * (0.62 + 0.16 * S(w * 2 + 1)) + 0.04 * b; J.cloak.rz = S(w) * 0.1 * run;
  J.weapon.rx = 1.85; J.weapon.rz = -0.2; if (J.halo) { J.halo.ry = s.time * 1.3; J.halo.y = S(s.time * 2) * 0.8; }
  const k = s.dur ? clamp(s.t / s.dur, 0, 1) : 0;
  if (s.action === 'slash') {
    const w0 = s.wind || 0.22, d = s.combo & 1 ? -1 : 1, wind = k < w0 ? ease(k / w0) : 1, go = k < w0 ? 0 : ease(clamp((k - w0) / 0.24, 0, 1)), back = clamp((k - 0.68) / 0.32, 0, 1);
    if (s.shape === 'slam' || s.shape === 'thrust') {
      const up = wind * (1 - go) * (1 - back), dn = go * (1 - back);
      if (s.shape === 'slam') { J.armR.rx = J.armL.rx = -2.9 * up - 0.9 * dn; J.weapon.rx = 2.3; J.torso.rx += -0.35 * up + 0.55 * dn; J.root.y += 2 * up - 1.5 * dn; } else { J.armR.rx = 0.9 * up - 1.55 * dn; J.weapon.rx = 1.57; J.torso.ry = -0.7 * up + 0.5 * dn; J.torso.rx += 0.25 * dn; J.root.z += 3 * dn; }
      return;
    }
    const a = (-1.25 * wind + 2.75 * go) * (1 - back) * d;
    J.torso.ry = a * 0.42; J.head.ry = -a * 0.28; J.armR.rx = -1.5 * (1 - back * 0.9); J.armR.ry = a * 0.95; J.armR.rz = -0.1; J.weapon.rx = 2.75; J.weapon.rz = 0; J.armL.rx = 0.5 * (1 - back); J.armL.rz = 0.55;
    J.torso.rx += 0.16 * go * (1 - back); J.root.y -= 0.6 * go * (1 - back); J.legL.rx = 0.5 * go * (1 - back); J.legR.rx = -0.5 * go * (1 - back);
  } else if (s.action === 'dash') {
    J.torso.rx = 0.75; J.head.rx = -0.5; J.armL.rx = 1.2; J.armR.rx = 1.3; J.legL.rx = 0.9; J.legR.rx = -0.7; J.cloak.rx = 1.0; J.root.y -= 1;
  } else if (s.action === 'hurt') {
    const e = 1 - k; J.torso.rx = -0.5 * e; J.head.rx = -0.4 * e; J.armL.rx = -0.9 * e; J.armR.rx = -0.9 * e; J.armL.rz = 0.8 * e; J.armR.rz = -0.8 * e; J.root.y += S(k * 3.14) * 2;
  } else if (s.action === 'dead') {
    const f = ease(clamp(s.t / 0.55, 0, 1)); J.root.rx = -1.5 * f; J.root.y += S(Math.min(1, s.t / 0.4) * 3.14) * 4 + 2.5 * f; J.armL.rz = 1.2 * f; J.armR.rz = -1.3 * f; J.legL.rz = 0.25 * f; J.legR.rz = -0.2 * f; J.cloak.rx = 0.1;
  } else if (s.action === 'cast') {
    const e = S(Math.min(1, k * 1.3) * 1.57); J.armL.rx = -2.6 * e; J.armR.rx = -2.6 * e; J.armL.rz = 0.5; J.armR.rz = -0.5; J.head.rx = -0.3 * e; J.root.y += e * 2 + b * 0.5; J.cloak.rx = 0.5 * e;
  }
}

// atlas + tex: pass the world's, and Models built from its tiles can be used as parts (bosses).
export function createActors(pipe, { capacity = 1800, verts = 300000, atlas = null, tex = null, flag = FLAG.ACTOR } = {}) {
  if (!tex) { tex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); tex.needsUpdate = true; }
  const mesh = new THREE.BatchedMesh(capacity, verts, verts * 1.6 | 0, pipe.worldMaterial(tex, flag, false));
  mesh.sortObjects = false; mesh.perObjectFrustumCulled = false; mesh.frustumCulled = false;
  const shadowMat = pipe.shadowMaterial(tex), mainMat = mesh.material, parts = new Map();
  const whiteAtlas = atlas || { get: () => ({ x: 0, y: 0, w: 32, h: 32 }) };
  const free = [], Z = new THREE.Matrix4().makeScale(0, 0, 0), V4 = new THREE.Vector4();
  let first = null;
  pipe.scene.add(mesh);

  const E = new THREE.Euler(), Qt = new THREE.Quaternion(), Pv = new THREE.Vector3(), Sv = new THREE.Vector3(1, 1, 1);
  const rootM = new THREE.Matrix4(), tiltM = new THREE.Matrix4(), yawM = new THREE.Matrix4(), tmp = new THREE.Matrix4();

  const api = {
    mesh, parts,
    casters(on) { mesh.material = on ? shadowMat : mainMat; },
    definePart(name, src, { pivot = [0, 0, 0], unit = VX } = {}) {
      let g;
      if (src instanceof Voxels) { const m = new Model({ full: true }); m.voxels(src, pivot.map((v) => -v), unit); g = buildGeometry(m, whiteAtlas); } else g = buildGeometry(src, whiteAtlas);
      const id = mesh.addGeometry(g); g.dispose(); parts.set(name, id); first ??= id; return name;
    },
    spawn({ rig = 'biped', parts: wear = {}, scale = 1 } = {}) {
      const slots = rig === 'biped' ? BIPED : rig.slots, order = rig === 'biped' ? ORDER : Object.keys(slots), animate = rig === 'biped' ? animateBiped : rig.animate;
      const hasKids = {}; for (const k in slots) if (slots[k].parent) hasKids[slots[k].parent] = true;
      const J = { root: { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 } }, mats = {}, inst = {};
      for (const k of order) { J[k] = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, s: 1 }; mats[k] = new THREE.Matrix4(); }
      const actor = {
        joints: J, matrices: mats, scale, tint: 1, dissolve: 0,
        setPart(slot, name) {
          if (inst[slot] !== undefined) { mesh.setMatrixAt(inst[slot], Z); mesh.setVisibleAt(inst[slot], false); free.push(inst[slot]); delete inst[slot]; }
          if (!name) return; const g = parts.get(name); if (g === undefined) throw new Error('no part ' + name);
          const i = free.length ? free.pop() : mesh.addInstance(first); mesh.setGeometryIdAt(i, g); mesh.setVisibleAt(i, true); inst[slot] = i; mesh.setColorAt(i, V4.set(actor.tint, 0, 0, 0)); actor.fl = -1;
        },
        pose(s) {
          for (const k in J) { const j = J[k]; j.x = j.y = j.z = j.rx = j.ry = j.rz = 0; j.s = 1; }
          animate(J, s);
          if (J.head && rig === 'biped') J.head.ry -= S(s.yaw || 0) * 0.62 * (C(s.yaw || 0) > -0.6 ? 1 : 0.3);      // cheat the face towards the camera in profile
          const sc = actor.scale * (s.scale ?? 1), yaw = s.smooth ? s.yaw : Math.round((s.yaw || 0) / (Math.PI / 8)) * (Math.PI / 8);
          tiltM.makeRotationX(-(s.tilt ?? TILT) * (s.action === 'dead' ? 0.3 : 1)).premultiply(tmp.makeTranslation(s.x, s.y || 0, s.z));
          yawM.makeRotationY(yaw);
          rootM.compose(Pv.set(J.root.x * VX, J.root.y * VX, J.root.z * VX), Qt.setFromEuler(E.set(J.root.rx, J.root.ry, J.root.rz)), Sv.set(sc * (s.wide ?? 1), sc * (s.tall ?? 1), sc * (s.wide ?? 1)));
          rootM.premultiply(yawM).premultiply(tiltM);
          const dirty = s.flash !== actor.fl || s.burnt !== actor.bu || actor.dissolve !== actor.di || actor.tint !== actor.ti;
          for (const k of order) {
            const d = slots[k], j = J[k], m = mats[k];
            if (inst[k] === undefined && !d.joint && !hasKids[k]) continue;
            m.compose(Pv.set((d.at[0] + j.x) * VX, (d.at[1] + j.y) * VX, (d.at[2] + j.z) * VX), Qt.setFromEuler(E.set(j.rx, j.ry, j.rz, 'YXZ')), Sv.set(j.s, j.s, j.s));
            m.premultiply(d.parent ? mats[d.parent] : rootM);
            const i = inst[k]; if (i !== undefined) { mesh.setMatrixAt(i, m); if (dirty) mesh.setColorAt(i, V4.set(actor.tint, s.burnt || 0, actor.dissolve, s.flash || 0)); }
          }
          actor.fl = s.flash; actor.bu = s.burnt; actor.di = actor.dissolve; actor.ti = actor.tint;
        },
        // World position of a point in a slot's own space (voxel units): blade tips, muzzles, halos.
        point(slot, x, y, z, out) { return out.set(x * VX, y * VX, z * VX).applyMatrix4(mats[slot]); },
        hide() { for (const k in inst) mesh.setMatrixAt(inst[k], Z); },
        remove() { for (const k of Object.keys(inst)) actor.setPart(k, null); },
      };
      for (const [slot, name] of Object.entries(wear)) actor.setPart(slot, name);
      return actor;
    },
  };
  return api;
}
export { Voxels, GeoBuffer };

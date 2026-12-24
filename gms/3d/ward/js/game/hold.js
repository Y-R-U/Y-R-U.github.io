// The tool in the hero's hand: in front of the eyes in first person, in the real hand in third person. There the hand leads: arm and wrist follow the way the tool wants
// to point (tool.js moves it in a blow) as far as a wrist can bend, the fingers are closed round what is held, and the tool is put where the palm is.
import * as THREE from 'three';
import { holdInView } from '../spells/tool.js';
import { moreFingers, FINGERS } from '../people/move/fingers.js';
const V = THREE.Vector3, Q = THREE.Quaternion, X = new V(1, 0, 0), Y = new V(0, 1, 0), Z = new V(0, 0, 1), q = new Q(), p = new V(), a = new Q(), b = new Q(), v = new V(), w = new V(), F = new Q(), H = new Q(), U = new Q(), inv = new Q(), { min, max, atan2, sqrt } = Math, clamp = (x, l, h) => x < l ? l : x > h ? h : x;
const NAMES = { arm: ['armR', 'upperarm_r'], fore: ['foreR', 'lowerarm_r'], hand: ['handR', 'hand_r'], spine: ['chest', 'spine_03'], fist: ['index1R', 'middle1R', 'ring1R', 'little1R'] };
// thick: half the thickness of what is held; far: how far along the palm it lies (1 = at the knuckles); mid: the middle of the grip along the handle; slant: the handle lies across the palm at an angle
const GRIP = { any: { thick: 0.0165, far: 0.74, mid: -0.016, slant: 0.30 }, lump: { thick: 0.044, far: 0.98, mid: 0, slant: 0 } }, SKIN = 0.009, PAD = 0.0060, BEND = 0.95;

// close every finger, joint by joint, until it touches a rod of this thickness
function closed(B, g) {
  const mid = B.middle_01_r.position, d = mid.clone().normalize(), across = B.index_01_r.position.clone().sub(B.pinky_01_r.position), face = new V().crossVectors(d, across).normalize(); if (face.x < 0) face.negate(); face.addScaledVector(d, -face.dot(d)).normalize();
  across.addScaledVector(face, -across.dot(face)).addScaledVector(d, -across.dot(d)).normalize(); const up = across.clone().addScaledVector(d, g.slant).normalize(), at = d.clone().multiplyScalar(mid.length() * g.far).addScaledVector(face, g.thick + SKIN), ahead = new V().crossVectors(up, new V().crossVectors(d, up)).normalize(); if (ahead.dot(d) < 0) ahead.negate();
  // from the space of the tool (+y up the handle, +z the edge) to the space of the hand
  const turn = new Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new V().crossVectors(up, ahead), up, ahead)), ball = g === GRIP.lump, off = x => { const r = x.clone().sub(at); if (!ball) r.addScaledVector(up, -r.dot(up)); return r.length(); }, bones = [], shape = [];
  for (const f of FINGERS) {
    const l = [1, 2, 3].map(k => B[`${f}_0${k}_r`]), thumb = f === 'thumb', next = [l[1].position, l[2].position, l[2].position.clone().multiplyScalar(0.93)], world = new Q(), from = l[0].position.clone(), n = new V();
    // a finger bends round the line across the palm, the thumb comes over from the other side
    const hinge = thumb ? new V().crossVectors(next[0], at.clone().addScaledVector(up, ball ? 0.01 : 0.045).sub(from)).normalize() : new V().crossVectors(d, face).normalize(), most = thumb ? [1.0, 0.75, 0.75] : ball ? [0.9, 0.95, 0.75] : [1.35, 1.75, 1.2], touch = g.thick + PAD * (thumb ? 2 : 1), beside = new Q();
    // the mesh has its fingers spread: bring them side by side first
    if (!thumb) { const lean = atan2(next[0].dot(across), next[0].dot(d)); beside.setFromUnitVectors(next[0].clone().normalize(), next[0].clone().normalize().addScaledVector(across, -Math.sin(lean) * 0.75).normalize()); }
    for (let k = 0; k < 3; k++) {
      let best = thumb ? 0 : k ? 0 : -0.3, near = 9; const turnBy = x => { const t = new Q().setFromAxisAngle(hinge, x); return k ? t : t.multiply(beside); };
      for (let x = best; x <= most[k]; x += 0.03) { n.copy(next[k]).applyQuaternion(world.clone().multiply(turnBy(x))).add(from); const r = off(n); if (r < near) { near = r; best = x; } if (r <= touch) break; }
      const local = turnBy(best); bones.push(l[k]); shape.push(local); world.multiply(local); from.add(n.copy(next[k]).applyQuaternion(world));
    }
  }
  return { bones, shape, turn, back: turn.clone().invert(), at, mid: g.mid };
}

export function createHold(tool) {
  let bones = null, ready = 0, swing = 1, length = 1, stoop = 0, grips = null, now = null, body = null, facing = 0, third = false, shut = false, lump = 0; const pivot = tool.object.children[0], own = tool.update;
  // the tool has moved on by one frame: now the hand goes with it, and then the tool goes into the hand
  function settle() {
    const G = now, hand = bones.hand, fore = bones.fore; fore.getWorldQuaternion(F); const round = tool.object.quaternion.setFromAxisAngle(Y, facing).multiply(q.setFromAxisAngle(X, 0.55)).multiply(pivot.quaternion); H.copy(round).multiply(G.back);
    // a lump lies in the hand, palm turned up
    if (lump > 0) { b.setFromAxisAngle(Y, facing).multiply(a.setFromAxisAngle(X, -1.45)).multiply(q.setFromAxisAngle(Y, -1.05)); H.slerp(b, lump); }
    // what lies between forearm and hand: the forearm turns, the wrist bends only so far
    inv.copy(F).invert(); U.copy(inv).multiply(H); if (U.w < 0) U.set(-U.x, -U.y, -U.z, -U.w); v.copy(hand.position).normalize(); const along = U.x * v.x + U.y * v.y + U.z * v.z; a.set(v.x * along, v.y * along, v.z * along, U.w).normalize(); b.copy(U).multiply(inv.copy(a).invert());      // U = bend * turn
    const t = clamp(2 * atan2(along, U.w), -1.75, 1.75), s = 2 * Math.acos(min(1, Math.abs(b.w))); a.setFromAxisAngle(v, t); if (s > BEND) { q.identity(); b.slerpQuaternions(q, b, BEND / s); }
    U.copy(b).multiply(a); a.setFromAxisAngle(v, t * 0.55); fore.quaternion.multiply(q.identity().slerp(a, ready)); a.invert().multiply(U); hand.quaternion.slerp(a, ready); hand.updateWorldMatrix(true, true);
    hand.getWorldQuaternion(H); round.copy(H).multiply(G.turn).multiply(inv.copy(pivot.quaternion).invert());
    v.set(0, G.mid, 0).applyQuaternion(pivot.quaternion).add(pivot.position).applyQuaternion(tool.object.quaternion); tool.object.position.copy(G.at).applyMatrix4(hand.matrixWorld).sub(v); tool.object.updateMatrixWorld(true);
  }
  tool.update = dt => { own(dt); if (third && now && ready > 0.01) settle(); };
  const fingers = k => { if (!grips) return; for (let i = 0; i < now.bones.length; i++) { const o = now.bones[i], s = q.copy(grips.any.shape[i]).slerp(grips.lump.shape[i], lump); if (i % 3) o.quaternion.identity().slerp(s, k); else o.quaternion.slerp(s, k); } };
  return {
    enter(character) {
      const all = {}; character.object.traverse(o => { if (o.isBone) all[o.name] = o; }); const f = l => l.map(n => all[n]).filter(Boolean); bones = { arm: f(NAMES.arm)[0], fore: f(NAMES.fore)[0], hand: f(NAMES.hand)[0], spine: f(NAMES.spine)[0], fist: f(NAMES.fist) }; ready = 0; tool.object.userData.held = false;
      if (character !== body) { body = character; grips = now = null; const B = character.rig?.B; if (B?.hand_r) { moreFingers(character); grips = { any: closed(B, GRIP.any), lump: closed(B, GRIP.lump) }; now = { ...grips.any, turn: new Q(), back: new Q(), at: new V() }; } }
    },
    swing(seconds) { swing = 0; length = seconds; },
    // after the body has moved, before anything is drawn. armed: tool in hand; bend 0..1: stooping to tidy something up
    pose(dt, { armed, bend = 0, heading, first, camera }) {
      ready += ((armed ? 1 : 0) - ready) * (1 - Math.exp(-dt * 9)); stoop += (bend - stoop) * (1 - Math.exp(-dt * 7)); swing = min(1, swing + dt / length); third = armed && !first && !!grips; facing = heading; if (!bones?.arm || !bones.hand) return;
      const up = swing < 1 ? swing < 0.32 ? swing / 0.32 : swing < 0.52 ? 1 - (swing - 0.32) / 0.2 * 1.7 : -0.7 * (1 - (swing - 0.52) / 0.48) : 0, side = swing < 1 ? Math.sin(swing * Math.PI) : 0;
      if (grips) { lump += ((tool.form === 'lump' && swing >= 1 ? 1 : 0) - lump) * (1 - Math.exp(-dt * 8)); if (lump < 0.002) lump = 0; now.turn.copy(grips.any.turn).slerp(grips.lump.turn, lump); now.back.copy(now.turn).invert(); now.at.lerpVectors(grips.any.at, grips.lump.at, lump); now.mid = grips.any.mid * (1 - lump); }
      if (ready > 0.01) {
        const over = grips ? pivot.rotation.y * 0.55 : 0; bones.arm.quaternion.slerp(a.setFromAxisAngle(X, (grips ? -0.42 : -0.62) - up * 1.25).multiply(q.setFromAxisAngle(Z, -0.10 + side * (grips ? 0.05 : 0.25))).premultiply(q.setFromAxisAngle(Y, over)), ready); bones.fore.quaternion.slerp(a.setFromAxisAngle(X, -0.95 - up * 0.35), ready); bones.hand.quaternion.slerp(q.identity(), ready);
        for (const f of bones.fist) f.quaternion.slerp(a.setFromAxisAngle(Z, 1.15), ready); if (bones.spine && swing < 1) bones.spine.quaternion.multiply(q.setFromAxisAngle(Y, up * -0.35)).multiply(q.setFromAxisAngle(X, -up * 0.12)); fingers(ready); shut = true;
      } else if (shut) { shut = false; fingers(0); }
      if (stoop > 0.01 && bones.spine) { bones.spine.quaternion.multiply(q.setFromAxisAngle(X, stoop * 0.75)); const w = Math.sin(performance.now() * 0.009) * 0.18; bones.arm.quaternion.slerp(a.setFromAxisAngle(X, -0.85 + w), stoop); }
      if (!armed) return;
      if (first) { holdInView(tool, camera, dt); return; }
      tool.object.userData.held = false; tool.object.scale.setScalar(1); if (grips) return; bones.hand.updateWorldMatrix(true, false); tool.object.position.setFromMatrixPosition(bones.hand.matrixWorld).add(p.set(-0.01, -0.05, 0.05).applyAxisAngle(Y, heading)); tool.object.quaternion.setFromAxisAngle(Y, heading).multiply(q.setFromAxisAngle(X, 0.55));
    },
    get swinging() { return swing < 1; },
  };
}

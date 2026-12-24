// The tool in the hero's hand: in front of the eyes in first person, in the real hand in third person, with an arm that swings along.
import * as THREE from 'three';
import { holdInView } from '../spells/tool.js';
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), q = new THREE.Quaternion(), p = new THREE.Vector3(), a = new THREE.Quaternion();
const NAMES = { arm: ['armR', 'upperarm_r'], fore: ['foreR', 'lowerarm_r'], hand: ['handR', 'hand_r'], spine: ['chest', 'spine_03'], fist: ['index1R', 'middle1R', 'ring1R', 'little1R', 'index_01_r', 'middle_01_r', 'ring_01_r', 'pinky_01_r'] };
export function createHold(tool) {
  let bones = null, ready = 0, swing = 1, length = 1, stoop = 0;
  return {
    enter(character) { const all = {}; character.object.traverse(o => { if (o.isBone) all[o.name] = o; }); const f = l => l.map(n => all[n]).filter(Boolean); bones = { arm: f(NAMES.arm)[0], fore: f(NAMES.fore)[0], hand: f(NAMES.hand)[0], spine: f(NAMES.spine)[0], fist: f(NAMES.fist) }; ready = 0; tool.object.userData.held = false; },
    swing(seconds) { swing = 0; length = seconds; },
    // after the body has moved, before anything is drawn. armed: tool in hand; bend 0..1: stooping to tidy something up
    pose(dt, { armed, bend = 0, heading, first, camera }) {
      ready += ((armed ? 1 : 0) - ready) * (1 - Math.exp(-dt * 9)); stoop += (bend - stoop) * (1 - Math.exp(-dt * 7)); swing = Math.min(1, swing + dt / length); if (!bones?.arm || !bones.hand) return;
      const up = swing < 1 ? swing < 0.32 ? swing / 0.32 : swing < 0.52 ? 1 - (swing - 0.32) / 0.2 * 1.7 : -0.7 * (1 - (swing - 0.52) / 0.48) : 0, side = swing < 1 ? Math.sin(swing * Math.PI) : 0;
      if (ready > 0.01) {
        bones.arm.quaternion.slerp(a.setFromAxisAngle(X, -0.62 - up * 1.25).multiply(q.setFromAxisAngle(Z, -0.10 + side * 0.25)), ready); bones.fore.quaternion.slerp(a.setFromAxisAngle(X, -0.95 - up * 0.35), ready); bones.hand.quaternion.slerp(q.identity(), ready);
        for (const f of bones.fist) f.quaternion.slerp(a.setFromAxisAngle(Z, 1.15), ready); if (bones.spine && swing < 1) bones.spine.quaternion.multiply(q.setFromAxisAngle(Y, up * -0.35)).multiply(q.setFromAxisAngle(X, -up * 0.12));
      }
      if (stoop > 0.01 && bones.spine) { bones.spine.quaternion.multiply(q.setFromAxisAngle(X, stoop * 0.75)); const w = Math.sin(performance.now() * 0.009) * 0.18; bones.arm.quaternion.slerp(a.setFromAxisAngle(X, -0.85 + w), stoop); }
      if (!armed) return;
      if (first) { holdInView(tool, camera, dt); return; }
      tool.object.userData.held = false; tool.object.scale.setScalar(1); bones.hand.updateWorldMatrix(true, false); tool.object.position.setFromMatrixPosition(bones.hand.matrixWorld).add(p.set(-0.01, -0.05, 0.05).applyAxisAngle(Y, heading)); tool.object.quaternion.setFromAxisAngle(Y, heading).multiply(q.setFromAxisAngle(X, 0.55));
    },
    get swinging() { return swing < 1; },
  };
}

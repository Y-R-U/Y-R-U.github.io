// Player avatar behind a small interface, so a different character system can replace it:
//   createCharacter() -> { object, update(dt, speed), setOpacity(0..1), height }
// object origin = feet, facing +z. speed = real ground speed in m/s.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const SEED = 'lpup-chars-3Dz!aron-2026:player';   // must match tools/build_player.py

async function unpack(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`player model: HTTP ${res.status}`);
  const data = new Uint8Array(await res.arrayBuffer());
  let x = 2166136261;
  for (let i = 0; i < SEED.length; i++) x = Math.imul(x ^ SEED.charCodeAt(i), 16777619);
  for (let i = 0; i < data.length; i++) { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; data[i] ^= x & 255; }
  return new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}

const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const q = (axis, a) => new THREE.Quaternion().setFromAxisAngle(axis, a);
const lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp;

export async function createCharacter() {
  const buf = await unpack(new URL('../../assets/player.dat', import.meta.url));
  const gltf = await new Promise((ok, no) => new GLTFLoader().parse(buf, '', ok, no));
  const object = new THREE.Group(), body = new THREE.Group();
  body.add(gltf.scene); object.add(body); object.updateMatrixWorld(true);

  const fade = { value: 1 }, meshes = [];
  gltf.scene.traverse(o => {
    if (!o.isMesh) return;
    o.frustumCulled = false; o.castShadow = false; o.receiveShadow = false; meshes.push(o);
    o.material.roughness = 0.85; o.material.metalness = 0;
    o.material.onBeforeCompile = sh => {
      sh.uniforms.uFade = fade;
      sh.fragmentShader = 'uniform float uFade;\n' + sh.fragmentShader.replace('void main() {', `void main() {
        if (uFade < 1.0 && uFade <= fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))))) discard;`);
    };
  });

  // Bones are driven by rotations in body space (x right-hand side, y up, z forward). A child's
  // rotation adds to its parent's, as in the gallery's charrig.js.
  const bone = {}, at = {};
  gltf.scene.traverse(o => { if (o.isBone) { bone[o.name] = o; at[o.name] = o.getWorldPosition(new THREE.Vector3()); } });
  const ctl = {};
  for (const n of ['Hip_L', 'Hip_R', 'Knee_L', 'Knee_R', 'Ankle_L', 'Ankle_R', 'Shoulder_L', 'Shoulder_R', 'Elbow_L', 'Elbow_R', 'Spine1_M', 'Chest_M', 'Head_M']) {
    const b = bone[n]; if (!b) throw new Error(`player model has no bone ${n}`);
    ctl[n] = { b, rest: b.getWorldQuaternion(new THREE.Quaternion()), inv: b.parent.getWorldQuaternion(new THREE.Quaternion()).invert() };
  }
  const set = (n, w) => { const c = ctl[n]; c.b.quaternion.copy(c.inv).multiply(w).multiply(c.rest); };

  const hip = at.Hip_L, knee = at.Knee_L, ank = at.Ankle_L, toe = at.Toes_L;
  const L1 = Math.hypot(knee.y - hip.y, knee.z - hip.z), L2 = Math.hypot(ank.y - knee.y, ank.z - knee.z);
  // angle of a downward limb in the yz plane, positive = toward the front
  const ang = (a, b) => Math.atan2(b.z - a.z, a.y - b.y), T0 = ang(hip, knee), S0 = ang(knee, ank);
  const ball = { y: -ank.y, z: toe.z - ank.z }, heel = { y: -ank.y, z: -0.06 };
  const footZ = ank.z - hip.z;

  // Two-bone leg: the foot is planted at the real ground speed, so it cannot skate.
  function leg(side, z, lift, pitch, drop) {
    const piv = pitch > 0 ? ball : heel, c = Math.cos(pitch), s = Math.sin(pitch);     // pitch > 0 = heel up
    const ay = -(piv.y * c - piv.z * s) + lift, az = footZ + z + piv.z - (piv.y * s + piv.z * c);
    const hy = hip.y - drop, dy = hy - ay, d = clamp(Math.hypot(dy, az), 0.35, L1 + L2 - 1e-3), dir = Math.atan2(az, dy);
    const thigh = dir + Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
    const kz = Math.sin(thigh) * L1, ky = Math.cos(thigh) * L1, tz = Math.sin(dir) * d, ty = Math.cos(dir) * d;
    const shank = Math.atan2(tz - kz, ty - ky);
    const wt = -(thigh - T0), ws = -(shank - S0);
    set(`Hip_${side}`, q(X, wt)); set(`Knee_${side}`, q(X, ws - wt)); set(`Ankle_${side}`, q(X, pitch - ws));
  }

  let phase = 0, amp = 0, t = 0, v = 0;
  const api = {
    object, height: 1.75, get phase() { return phase; },
    footWorld: n => bone[n].getWorldPosition(new THREE.Vector3()),
    setOpacity(o) { fade.value = o; object.visible = o > 0.02; },
    update(dt, speed) {
      t += dt;
      v = speed > 0.02 ? speed : v;
      amp += ((speed > 0.05 ? 1 : 0) - amp) * (1 - Math.exp(-dt * 11));
      if (amp < 0.004) { amp = 0; phase = 0; }
      const run = clamp((v - 1.9) / 1.3, 0, 1), stance = lerp(0.6, 0.4, clamp((v - 1) / 2.2, 0, 1));
      const A = 0.8 * (1 - Math.exp(-v / 0.95)), period = A / (Math.max(v, 0.05) * stance);
      if (speed > 0.02) phase = (phase + dt / period) % 1;
      const breath = Math.sin(t * 1.7), drop = amp * (0.028 + 0.04 * run + (0.018 + 0.02 * run) * Math.cos(phase * Math.PI * 4 - 0.6));
      ['L', 'R'].forEach((s, i) => {
        const u = (phase + i * 0.5) % 1; let z, lift = 0, p;
        if (u < stance) {
          const k = u / stance; z = A * (0.5 - k);
          p = k < 0.18 ? -0.28 * (1 - k / 0.18) * (1 - run) : k > 0.5 ? 0.85 * ((k - 0.5) / 0.5) ** 1.6 : 0;
        } else {
          const k = (u - stance) / (1 - stance), e = k * k * (3 - 2 * k); z = A * (e - 0.5);
          lift = Math.sin(k * Math.PI) * lerp(0.05, 0.16, run); p = lerp(0.85, -0.28 * (1 - run), Math.min(1, k * 1.25));
        }
        leg(s, z * amp, lift * amp, p * amp * clamp(v / 1.2, 0.3, 1), drop);
      });
      body.position.y = -drop;
      const sw = Math.cos((phase - 0.02) * Math.PI * 2) * amp * lerp(0.2, 0.62, clamp(v / 2.2, 0, 1));   // left foot forward at phase 0
      const flex = 0.16 + amp * (0.15 + 0.95 * run);
      set('Shoulder_R', q(X, -sw).multiply(q(Z, Math.PI / 2 - 0.13))); set('Shoulder_L', q(X, sw).multiply(q(Z, -Math.PI / 2 + 0.13)));
      set('Elbow_R', q(Y, flex)); set('Elbow_L', q(Y, -flex));
      set('Spine1_M', q(X, amp * (0.03 + 0.1 * run) + breath * 0.008 * (1 - amp)).multiply(q(Y, sw * 0.12)));
      set('Chest_M', q(X, breath * 0.012 * (1 - amp)).multiply(q(Y, sw * 0.1)));
      set('Head_M', q(X, -amp * 0.06 * run - breath * 0.012).multiply(q(Y, -sw * 0.2 + (1 - amp) * Math.sin(t * 0.45) * 0.1)));
    },
  };
  api.update(0, 0);
  return api;
}

export { createBlobShadow } from './blob.js';

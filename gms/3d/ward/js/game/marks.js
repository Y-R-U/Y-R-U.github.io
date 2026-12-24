// Where a blow is about to land: a patch on the floor that fills up while the creature winds up. Out of the patch when it is full = missed.
import { land } from '../engine/land.js';
import * as THREE from 'three';
const VERT = `varying vec2 vP; uniform float uR; void main() { vP = position.xz * uR; gl_Position = projectionMatrix * modelViewMatrix * vec4(position * vec3(uR, 1.0, uR), 1.0); }`;
const FRAG = `varying vec2 vP; uniform float uR, uK, uArc, uLane, uAge, uGo;
void main() {
  float r = length(vP), a = abs(atan(vP.x, vP.y)), px = fwidth(r) + 0.004, wob = 0.018 * sin(a * 17.0 + uAge * 2.0) + 0.012 * sin(a * 31.0 - uAge * 3.0), in1;
  if (uLane > 0.0) in1 = min(uLane + wob - abs(vP.x), min(vP.y, uR - 0.05 + wob - r)); else in1 = min(uR - 0.05 + wob - r, uArc > 3.0 ? 9.0 : (uArc - a) * r);
  if (in1 < 0.0) discard; float edge = 1.0 - smoothstep(0.035, 0.035 + px * 2.0, in1), front = uK * uR, fill = 1.0 - smoothstep(front - px, front + px, r), lip = fill * smoothstep(front - 0.16, front, r);
  vec3 c = mix(vec3(1.0, 0.55, 0.10), vec3(1.0, 0.10, 0.06), uK); float o = max(edge * 0.85, fill * (0.20 + 0.16 * uK) + lip * 0.5); o = max(o, 0.08); c = mix(c, vec3(1.0, 0.95, 0.75), lip * 0.4 + uGo * 0.25); o *= 1.0 + 0.9 * uGo;
  gl_FragColor = vec4(c, o * smoothstep(0.12, 0.45, r)); }`;
export function createMarks() {
  const group = new THREE.Group(), g = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), pool = []; group.name = 'fx:marks'; group.userData.dynamic = group.userData.noOcclude = true;
  for (let i = 0; i < 4; i++) { const u = {}; for (const k of ['uR', 'uK', 'uArc', 'uLane', 'uAge', 'uGo']) u[k] = { value: 1 }; const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, toneMapped: false })); m.renderOrder = 3; m.visible = false; m.frustumCulled = false; m.userData.dynamic = m.userData.noOcclude = true; group.add(m); pool.push({ m, u, who: null, k: 0 }); }
  const free = q => { q.who = null; q.m.visible = false; };
  return {
    group, set height(y) { group.position.y = y; }, get shown() { return pool.filter(q => q.who).length; }, clear() { pool.forEach(free); }, warm(on) { pool.forEach(q => { q.m.visible = on; q.u.uR.value = on ? 0.01 : 1; }); },
    update(list, dt) {
      for (const m of list) if (m.attack && m.phase === 'wind' && !pool.some(q => q.who === m)) { const q = pool.find(p => !p.who); if (q) { q.who = m; q.k = 0; q.go = 0; q.u.uAge.value = 0; } }
      for (const q of pool) {
        const m = q.who; if (!m) continue; const a = m.attack, u = q.u; const there = list.includes(m); if (!m.up || !a || m.phase === 'recover' || !there) { q.go += dt * 6; if (!q.m.visible || q.go > 1 || !m.up || !there) free(q); else u.uGo.value = 1 - q.go; continue; }
        const s = m.size; u.uAge.value += dt; u.uLane.value = a.shots ? (a.shots.n > 1 ? 0 : 0.22) : a.lunge && !a.sweep ? m.radius + 0.18 : 0; u.uR.value = a.shots ? Math.min(6, a.range[1]) : (a.sweep ? a.reach * s + 0.24 + (a.lunge || 0) * 0.6 : a.reach * s + 0.2 + (a.lunge || 0)); u.uArc.value = a.sweep ? 3.2 : a.shots ? a.shots.spread / 2 + 0.12 : a.arc;
        u.uK.value = m.phase === 'wind' ? Math.min(1, m.u) : 1; u.uGo.value = m.phase === 'strike' ? 1 : 0; q.m.position.set(q.x = m.phase === 'strike' && a.lunge ? q.x : m.x, 0.024, q.z = m.phase === 'strike' && a.lunge ? q.z : m.z); if (!land.flat) q.m.position.y += 0.05 + land.at(q.x, q.z); q.m.rotation.y = m.yaw; q.m.visible = true;
      }
    },
  };
}

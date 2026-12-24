// The light in the lamp on the small barrier in the yard, in reality only: how often it comes on.
import * as THREE from 'three';
import { groundAt } from './plan.js';
export function createBlink() {
  const object = new THREE.Group(), lens = new THREE.Mesh(new THREE.SphereGeometry(0.088, 14, 10).scale(1, 1, 0.56), new THREE.MeshBasicMaterial({ color: '#ffb338' })), geo = new THREE.PlaneGeometry(0.9, 0.9), glow = new THREE.Mesh(geo, new THREE.ShaderMaterial({ name: 'road-blink', uniforms: { k: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 vU; void main() { vU = uv * 2.0 - 1.0; vec4 c = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); c.xy += position.xy; c.z += 0.10; gl_Position = projectionMatrix * c; }', fragmentShader: 'varying vec2 vU; uniform float k; void main() { float r = dot(vU, vU); gl_FragColor = vec4(vec3(1.0, 0.55, 0.12) * k * (exp(-r * 22.0) * 0.8 + exp(-r * 5.0) * 0.22) * max(0.0, 1.0 - r), 1.0); }' }));
  object.name = 'blink'; object.userData.dynamic = true; object.add(lens, glow); for (const m of [lens, glow]) m.userData.dynamic = m.userData.noOcclude = m.userData.noMerge = true; object.visible = false; let t = 0, on = false;
  return { object, get on() { return on; }, period: 0,
    // e: the thing it sits on, or null for dark.   k: 0 long to wait .. 1 nearly over
    update(dt, e, k, here) { const p = this.period = here ? 0.55 : 3.2 - 2.2 * k; t = (t + dt) % 1000; on = !!e && t % p < Math.min(0.36, p * 0.5); object.visible = on; if (!on) return; const y = groundAt(e.x, e.z), q = e.step ? 0.2 : 0; object.position.set(e.x - Math.cos(e.rot) * 0.19 * q, y + 0.99, e.z + Math.sin(e.rot) * 0.19 * q); object.rotation.y = e.rot; glow.material.uniforms.k.value = 1; },
    dispose() { lens.geometry.dispose(); lens.material.dispose(); geo.dispose(); glow.material.dispose(); } };
}

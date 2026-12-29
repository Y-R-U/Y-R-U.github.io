// The tap by the back door, in reality only: how often it drips. While the hose lies on the lawn, water comes out of the end of it.
import * as THREE from 'three';
export const TAP = [0, 0.505, 0.150], END = [-2.40, 0.035, -1.03], WATER = { fast: 0.45, slow: 5.5, fall: 0.33 };
// a wet place: dark, with a soft edge
const damp = (a = 0) => new THREE.ShaderMaterial({ name: 'home-damp', uniforms: { a: { value: a } }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, vertexShader: 'varying vec2 vU; void main() { vU = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 vU; uniform float a; void main() { float b = atan(vU.y, vU.x), r = length(vU) * (1.0 + 0.10 * sin(b * 3.0 + 1.0) + 0.05 * sin(b * 7.0)); gl_FragColor = vec4(0.02, 0.03, 0.02, a * smoothstep(0.92, 0.45, r)); }' });
export function createDrip() {
  const object = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: '#e6f3f6', transparent: true, opacity: 0.85 }), drop = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 8, 6).scale(1, 1.5, 1), mat), stain = new THREE.Mesh(new THREE.CircleGeometry(0.24, 18).rotateX(-Math.PI / 2), damp());
  // a flat stream that falls out of the end and spreads
  const run = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 5, 12), new THREE.ShaderMaterial({ name: 'home-water', uniforms: { t: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vU; uniform float t; void main() { float u = 1.0 - uv.y, s = uv.x - 0.5; vU = vec2(uv.x, u); vec3 p = vec3(s * (0.026 + 0.42 * u * u), 0.012 + 0.022 * (1.0 - u) * (1.0 - u) + 0.012 * (1.0 - 4.0 * s * s) * (1.0 - u) + 0.003 * sin(u * 30.0 - t * 14.0), u * 0.80); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
    fragmentShader: 'varying vec2 vU; uniform float t; void main() { float u = vU.y, s = vU.x * 2.0 - 1.0, w = sin(s * 9.0 + u * 7.0) * 0.5 + sin(s * 17.0 - u * 21.0 + t * 9.0) * 0.5, g = pow(max(0.0, sin(u * 26.0 - t * 15.0 + 2.0 * w)), 5.0); float a = (1.0 - u) * (1.0 - s * s * s * s) * (0.42 + 0.58 * g); gl_FragColor = vec4(mix(vec3(0.42, 0.52, 0.52), vec3(1.0), g), a);\n#include <colorspace_fragment>\n}' }));
  const wet = new THREE.Mesh(new THREE.CircleGeometry(0.62, 22).rotateX(-Math.PI / 2).scale(0.8, 1, 1.15), damp(0.55));
  object.name = 'drip'; object.add(drop, stain, run, wet); object.userData.dynamic = true; for (const m of object.children) { m.userData.dynamic = m.userData.noOcclude = m.userData.noMerge = true; m.visible = false; } object.visible = false; let t = 0;
  const put = (m, e, p) => { const c = Math.cos(e.rot), s = Math.sin(e.rot); m.position.set(e.x + p[0] * c + p[2] * s, p[1], e.z - p[0] * s + p[2] * c); m.rotation.y = e.rot; };
  return { object, period: 0, fell: false, get on() { return drop.visible; },
    // e: the tap, or null for dry.   k: 0 long to wait .. 1 nearly over.   mess: the hose, if it lies there
    update(dt, e, k, here, mess) {
      const on = !!mess?.step; object.visible = !!e; if (!e) return; run.visible = wet.visible = on; if (on) { put(run, mess, END); run.rotation.y = mess.rot + Math.PI; put(wet, mess, [END[0] + 0.03, 0.006, END[2] - 0.42]); run.material.uniforms.t.value = (run.material.uniforms.t.value + dt) % 200; }
      const p = this.period = here ? 0 : WATER.fast + (WATER.slow - WATER.fast) * k * k; stain.visible = !here; stain.material.uniforms.a.value = 0.5 * (1 - 0.6 * k); put(stain, e, [0, 0.004, 0.16]); if (!p) { drop.visible = false; t = 0; return; }
      // it swells at the mouth of the tap, lets go and falls
      t = (t + dt) % (p + 1e-3); const was = drop.visible && drop.scale.x === 1; const f = t - Math.max(0, p - WATER.fall), y = f < 0 ? TAP[1] : TAP[1] - 4.6 * f * f; drop.visible = y > 0.01; put(drop, e, [TAP[0], Math.max(0.01, y), TAP[2]]); drop.scale.setScalar(f < 0 ? Math.min(0.99, 0.25 + 0.74 * t / p) : 1); if (was && (f < 0 || y < 0.02)) this.fell = true;
    },
    dispose() { for (const m of [drop, stain, run, wet]) { m.geometry.dispose(); m.material.dispose(); } } };
}

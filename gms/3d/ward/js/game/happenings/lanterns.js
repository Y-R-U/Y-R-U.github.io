// Paper lanterns over the park, to be seen from every other place in the dark world: one for each who has come. One mesh, one draw call.
import * as THREE from 'three';
const N = 14;
export function createLanterns() {
  const g = new THREE.InstancedBufferGeometry(), at = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4), lit = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('at', at); g.setAttribute('lit', lit); g.instanceCount = 0;
  const m = new THREE.ShaderMaterial({ name: 'lanterns', transparent: true, depthWrite: false, uniforms: { t: { value: 0 } },
    vertexShader: 'attribute vec4 at; attribute float lit; uniform float t; varying vec2 vU; varying float vL; void main() { vU = position.xy; float p = at.x * 1.7 + at.y; vL = lit * (0.86 + 0.14 * sin(t * 5.0 + p * 9.0) * sin(t * 3.1 + p)); vec4 c = viewMatrix * vec4(at.xyz + vec3(sin(t * 0.31 + p), 0.6 * sin(t * 0.47 + p * 2.0), cos(t * 0.27 + p)) * at.w * 0.55, 1.0); c.xy += position.xy * at.w * 3.4; gl_Position = projectionMatrix * c; }',
    // a bag of paper, brighter at the bottom where the flame is, and the haze round it
    fragmentShader: 'varying vec2 vU; varying float vL; void main() { vec2 q = vU * 3.4; float w = 0.72 + 0.16 * q.y - 0.10 * q.y * q.y, d = max(abs(q.x) - w * 0.92, abs(q.y) - 1.05), body = smoothstep(0.10, -0.06, d); vec3 paper = mix(vec3(1.0, 0.72, 0.34), vec3(0.78, 0.30, 0.10), smoothstep(-1.0, 1.1, q.y)); float r = dot(vU, vU), haze = exp(-r * 7.0) * 0.30 * max(0.0, 1.0 - r); gl_FragColor = vec4(mix(vec3(1.0, 0.58, 0.24), paper, body), max(body * 0.95, haze) * vL);\n#include <colorspace_fragment>\n }' });
  const mesh = new THREE.Mesh(g, m); mesh.name = 'lanterns'; mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 5; for (const k of ['dynamic', 'noOcclude', 'noMerge']) mesh.userData[k] = true;
  return { mesh, N, set(list) { list.slice(0, N).forEach((q, i) => { at.setXYZW(i, q.x, q.y, q.z, q.size); lit.setX(i, q.lit ?? 1); }); g.instanceCount = Math.min(N, list.length); at.needsUpdate = lit.needsUpdate = true; }, tick(dt) { m.uniforms.t.value = (m.uniforms.t.value + dt) % 1000; }, dispose() { g.dispose(); m.dispose(); } };
}

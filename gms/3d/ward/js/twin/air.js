// What hangs in the air: drifting motes, halos round glowing things and falling sap (one draw call), and the glow that creeps in
// from the edges of the picture before a switch (one draw call, only while it is felt).
import * as THREE from 'three';
import { T } from './look.js';
import { formOf } from './skins.js';
import { setLamps, FIXED, DRIPS } from '../skins/magic/light.js';
import { skyDome } from '../skins/magic/arch.js';

const SOFT = 'float r = length(gl_PointCoord - 0.5) * 2.0; float k = max(0.0, 1.0 - r); ';
// fixed, drips: lights and falling drops that belong to the place, as FIXED and DRIPS in js/skins/magic/light.js. dome(): what is seen beyond the walls.
// lamps(list): takes [[x, y, z, r, g, b]...] whenever a light moved, in place of the ward's lamp grid
export function createAir({ room, fixed = FIXED, drips = DRIPS, dome = skyDome, motes = 170, lamps: tellLamps = setLamps }) {
  const MOTES = motes, W = room.w / 2 - 0.3, D = room.d / 2 - 0.3; let geo = null, lamps = [];
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { twTime: T.twTime, twWave: T.twWave, twMix: T.twMix, uH: { value: 800 } },
    vertexShader: `attribute vec4 k; attribute vec3 c; uniform float twTime, uH; uniform vec4 twWave, twMix; varying vec4 vC;
      void main() { vec3 p = position; float a = 1.0, s = k.y, t = twTime + k.x * 40.0;
        if (k.z < 0.5) { p += vec3(sin(t * 0.21 + k.x * 9.0), sin(t * 0.17) * 0.7, cos(t * 0.19 + k.x * 5.0)) * 0.55; a = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(t * 1.1), 3.0); }
        else if (k.z < 1.5) { a = 0.85 + 0.15 * sin(t * 1.7); }
        else { float f = fract(twTime * 0.42 + k.x), g = max(0.0, f - 0.35) / 0.65; p.y -= k.w * g * g; a = f < 0.35 ? f / 0.35 : 1.0 - smoothstep(0.96, 1.0, g); }
        float d = distance(p, twWave.xyz) - twWave.w; a *= d < 0.0 ? twMix.x : twMix.y;
        vC = vec4(c, a); vec4 m = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * m; gl_PointSize = a <= 0.0 ? 0.0 : min(260.0, s * uH * projectionMatrix[1][1] / max(0.2, -m.z)); if (k.z > 0.5 && k.z < 1.5) { vec4 e = projectionMatrix * vec4(m.xy, min(m.z + 0.22, -0.07), 1.0); gl_Position.z = e.z / e.w * gl_Position.w; } }`,
    fragmentShader: `varying vec4 vC; void main() { ${SOFT} gl_FragColor = vec4(vC.rgb * (k * k * 0.75 + 0.6 * smoothstep(0.75, 1.0, k)) * vC.a, 1.0); }` });
  const points = new THREE.Points(new THREE.BufferGeometry(), mat); points.frustumCulled = false; points.visible = false; points.name = 'air'; points.renderOrder = 5; if (dome) points.add(dome());
  // lamps: [{ pos: Vector3, color, power, size, node, fall? }]. A form may name more lights of its own (`lights`), and some always hang in the room.
  let more = [];
  function build(list) {
    lamps = list; more = [];
    for (const l of list) { const form = !l.fall && formOf(l.node?.parent?.name.slice(6)); if (!form) continue; l.def = form.light; for (const x of form.lights || []) more.push({ of: l, at: typeof x.at === 'function' ? x.at(l.node.parent.userData.entity) : x.at, color: x.color || l.color, size: x.halo ?? 0.3, glare: x.glare, power: 0, scale: x.scale ?? 1, pos: new THREE.Vector3() }); }
    for (const f of fixed) if (f.halo) more.push({ pos: new THREE.Vector3(...f.at), color: f.color, size: f.halo, glare: f.glare, phase: f.phase, power: 1 });
    for (const [x, y, z, fall, color] of drips) for (let i = 0; i < (fall > 1 ? 1 : 2); i++) more.push({ pos: new THREE.Vector3(x, y, z), color, size: fall > 1 ? 0.028 : 0.022, fall, phase: i * 0.5 + Math.abs(x * 0.37 + z * 0.21) % 1, power: 1 });
    const n = MOTES + list.length + more.length, P = new Float32Array(n * 3), K = new Float32Array(n * 4), C = new Float32Array(n * 3); let s = 11; const R = () => (s = s * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < MOTES; i++) { P.set([(R() * 2 - 1) * W, 0.15 + R() * 2.9, (R() * 2 - 1) * D], i * 3); K.set([R(), 0.012 + R() * 0.02, 0, 0], i * 4); C.set([[0.45, 1, 0.55], [1, 0.72, 0.30], [0.55, 0.75, 1]][i % 3].map(v => v * 0.8), i * 3); }
    geo = points.geometry; geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('k', new THREE.BufferAttribute(K, 4)); geo.setAttribute('c', new THREE.BufferAttribute(C, 3)); lampsMoved();
  }
  function lampsMoved() {
    if (!geo) return;      // build() comes back here
    const { position: p, k, c } = geo.attributes, room = fixed.map(f => [...f.at, ...f.color]);
    for (const m of more) if (m.of) { m.pos.set(...m.at).applyMatrix4(m.of.node.matrixWorld); m.power = m.scale * m.of.power; }
    [...lamps, ...more].forEach((l, i) => { i += MOTES; const glare = l.glare ?? l.def?.glare ?? 0.34; p.setXYZ(i, l.pos.x, l.pos.y, l.pos.z); k.setXYZW(i, l.phase || 0, l.power > 0.02 ? l.def?.halo ?? l.size : 0, l.fall ? 2 : 1, l.fall || 0); c.setXYZ(i, ...l.color.map(v => v * (l.fall ? 1.3 : glare) * Math.min(1, l.power * 2)));
      if (!l.fall && (l.of || l.node)) room.push([...l.pos.toArray(), ...l.color.map(v => v * l.power)]); });
    p.needsUpdate = k.needsUpdate = c.needsUpdate = true; tellLamps(room);
  }

  // a frame-shaped band: the middle of the screen is not drawn at all
  const N = 48, bp = [], ix = []; for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, m = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))); for (const q of [0.56, 1.02]) bp.push(Math.cos(a) * (q < 1 ? q * (0.5 + 0.5 * m) : m * q), Math.sin(a) * (q < 1 ? q * (0.5 + 0.5 * m) : m * q), q < 1 ? 0 : 1); if (i < N) ix.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2); }
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); bg.setIndex(ix);
  const edge = new THREE.Mesh(bg, new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, uniforms: { twTime: T.twTime, twMix: T.twMix },
    vertexShader: `uniform float twTime; varying vec3 v; void main() { vec2 p = position.xy; float w = sin(atan(p.y, p.x) * 3.0 + twTime * 0.9) * 0.05 + sin(atan(p.y, p.x) * 7.0 - twTime * 0.6) * 0.03; if (position.z < 0.5) p *= 1.0 + w; v = vec3(p, position.z); gl_Position = vec4(p, 0.0, 1.0); }`,
    fragmentShader: `uniform float twTime; uniform vec4 twMix; varying vec3 v; void main() { float s = 0.5 + 0.5 * sin(v.x * 2.3 + v.y * 1.7 + twTime * 0.55); gl_FragColor = vec4(mix(vec3(0.05, 0.42, 0.40), vec3(0.34, 0.14, 0.48), s), v.z * v.z * twMix.w * 0.62); }` }));
  edge.frustumCulled = false; edge.renderOrder = 1000; edge.visible = false; edge.name = 'edge'; edge.userData.noMerge = true;
  return { points, edge, build, lampsMoved, size(h) { mat.uniforms.uH.value = h * 0.5; } };
}

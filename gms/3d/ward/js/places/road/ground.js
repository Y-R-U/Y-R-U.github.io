// Road, footpaths, grass strips, dug-up lane, trench, pit and sky. Surfaces are told apart by where they are, so every edge is sharp.
import * as THREE from 'three';
import { GRID, Z, DUG, TRENCH, PIT, RAMP, LOT, DRIVES, HEAPS, landAt, deep, ss } from './plan.js';
import { TREES } from './layout.js';
import { lawn, gravel } from './art.js';
import { U, SKY, patch } from './shading.js';
const { min, max, abs, hypot, floor, exp } = Math, f = v => v.toFixed(3), white = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); white.needsUpdate = true;
// what the blades of grass (flora.js, js/skins/magic/road/sky.js) ask for: the mask is not needed here
export const GU = { pMask: { value: white }, pMaskArea: { value: new THREE.Vector4(0, 0, 1, 1) } };
export const GROUND = /* glsl */`
float pN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec4 h = fract(sin(vec4(dot(i, vec2(127.1, 311.7)), dot(i + vec2(1, 0), vec2(127.1, 311.7)), dot(i + vec2(0, 1), vec2(127.1, 311.7)), dot(i + vec2(1, 1), vec2(127.1, 311.7)))) * 43758.5453); return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }
float rIn(vec2 p, vec4 r) { vec2 q = min(p - r.xy, r.zw - p); return min(q.x, q.y); }      // metres inside a rectangle
float rDrive(vec2 p) { float d = -9.0; ${DRIVES.map(([x, s]) => `d = max(d, min(1.4 - abs(p.x - ${f(x)}), ${s < 0 ? `${f(Z.kerbN)} - p.y` : `p.y - ${f(Z.kerbS)}`}));`).join(' ')} return d; }
// grass: the two strips and the front gardens. Metres inside, negative outside
float rGrass(vec2 p) { float d = max(max(min(p.y - ${f(Z.pathN1)}, ${f(Z.kerbN - 0.15)} - p.y), min(p.y - ${f(Z.kerbS + 0.15)}, ${f(Z.pathS0)} - p.y)), max(${f(Z.pathN0 - 0.3)} - p.y, min(p.y - ${f(Z.pathS1 + 0.45)}, max(${f(LOT[0] - 0.1)} - p.x, p.x - 33.0))));
  d = min(d, -rDrive(p)); d = min(d, -rIn(p, vec4(${f(PIT.x0 - 0.5)}, ${f(PIT.z0)}, ${f(PIT.x1 + 0.5)}, ${f(PIT.z1 + 0.35)}))); ${HEAPS.filter(h => h[4] === 'clay').map(([x, z, r]) => `d = min(d, length(p - vec2(${f(x)}, ${f(z)})) - ${f(r + 0.15)});`).join(' ')} return d; }
float rWorn(vec2 p) { return smoothstep(0.50, 0.72, pN(p * 0.55 + 4.0) * 0.65 + pN(p * 1.9) * 0.35); }
float pGrass(vec2 p, vec4 k) { return smoothstep(0.03, 0.12, rGrass(p) + 0.06 * (pN(p * 3.1) - 0.5)) * (1.0 - 0.8 * rWorn(p)); }
float pTall(vec2 p) { return 0.85 + 0.75 * pN(p * 0.7) + 0.5 * step(p.y, ${f(Z.fenceN)}); }
vec3 pTone(vec2 p) { return mix(vec3(1.02, 0.98, 0.80), vec3(1.30, 1.10, 0.86), pN(p * 0.27 + 3.0)) * (0.86 + 0.26 * pN(p * 0.9)); }
`;
function landTexture() {      // height, sky openness, unused, damp
  const w = 1024, h = 640, d = new Uint16Array(w * h * 4), H = THREE.DataUtils.toHalfFloat, sx = GRID.nx * GRID.c / w, sz = GRID.nz * GRID.c / h, shade = new Float32Array(w * h);
  for (const t of TREES) { const r = { fig: 7.6, jac: 4.9, plane: 4.6, palm: 2.8 }[t.kind] * t.s, k = { fig: 1.25, jac: 0.6, plane: 0.8, palm: 0.3 }[t.kind]; for (let j = max(0, floor((t.z - r - GRID.z0) / sz)); j <= min(h - 1, (t.z + r - GRID.z0) / sz); j++) for (let i = max(0, floor((t.x - r - GRID.x0) / sx)); i <= min(w - 1, (t.x + r - GRID.x0) / sx); i++) { const q = hypot(GRID.x0 + (i + 0.5) * sx - t.x, GRID.z0 + (j + 0.5) * sz - t.z); if (q < r) shade[j * w + i] += (1 - (q / r) ** 2) * k; } }
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = j * w + i, x = GRID.x0 + (i + 0.5) * sx, z = GRID.z0 + (j + 0.5) * sz, dp = deep(x, z), wall = dp === 1 ? 0.62 + 0.38 * ss(0, 1.3, min(x - PIT.x0, PIT.x1 - x, z - PIT.z0, PIT.z1 - z)) : dp === 2 ? 0.22 : 1; d[k * 4] = H(landAt(x, z)); d[k * 4 + 1] = H(exp(-0.75 * shade[k]) * wall); d[k * 4 + 2] = 0; d[k * 4 + 3] = H(dp ? 1 : 0); }
  const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
const MAP = /* glsl */`{ vec3 P = cameraPosition - vViewPosition * mat3(viewMatrix); vec2 p = P.xz; float px = max(fwidth(p.x) + fwidth(p.y), 0.006), far = smoothstep(5.0, 26.0, length(vViewPosition)), n = pN(p * 0.55), m = pN(p * 2.3), b = pN(p * 9.0), steep = 1.0 - smoothstep(0.45, 0.75, normalize(normal * mat3(viewMatrix)).y);
  vec2 gp = steep > 0.5 ? vec2(p.x + p.y, P.y) : p; vec3 g1 = texture2D(pGravel, gp / 0.52).rgb, g2 = texture2D(pGravel, vec2(gp.y, -gp.x) / 1.25).rgb; if (steep > 0.5) { m = pN(gp * 2.3); b = pN(gp * 9.0); } float gr = g1.g, gg = g2.g;
  // asphalt: old, patched, cracked, smoother and paler where wheels run
  float way = 1.0 - smoothstep(0.25, 0.75, abs(abs(p.y + 8.1) - 1.55 * step(0.0, 1.0) - 1.2) ), cr = abs(pN(p * vec2(0.34, 0.5) + 0.22 * vec2(m, b)) - 0.5), pat = max(rIn(p, vec4(-27.5, -11.9, -25.6, -9.3)), max(rIn(p, vec4(3.2, -12.0, 8.9, -10.4)), rIn(p, vec4(-10.2, -12.6, -8.7, -8.0))));
  vec3 as = vec3(0.108, 0.108, 0.112) * mix(1.0, (0.55 + 1.5 * gr), 1.0 - 0.75 * far) * (0.86 + 0.26 * n) + 0.012 * way; as *= 1.0 - 0.55 * smoothstep(0.008, 0.002, cr) * smoothstep(0.45, 0.60, pN(p * 0.17 + 8.0)) * (1.0 - far); as = mix(as, vec3(0.056, 0.056, 0.060) * (0.7 + 0.9 * gr), smoothstep(-px, px, pat)); as *= 1.0 - 0.42 * smoothstep(0.60, 0.78, pN(vec2(p.x * 0.7, p.y * 1.3) + 21.0)) * smoothstep(1.6, 0.4, abs(p.y + 11.4));
  as = mix(as, vec3(0.19, 0.148, 0.10) * (0.7 + 0.5 * m), 0.62 * smoothstep(1.9, 0.0, max(${f(DUG[1])} - p.y, 0.0) + max(${f(DUG[0])} - p.x, 0.0) + max(p.x - ${f(DUG[2])}, 0.0) + 1.6 * (pN(p * vec2(0.35, 1.7)) - 0.35)));      // mud carried out of the works
  float dash = step(fract(p.x / 6.0), 0.5) * smoothstep(0.06 + px, 0.06 - px, abs(p.y + 8.1)), stop = smoothstep(0.05 + px, 0.05 - px, abs(p.y + 10.45)) * step(0.80, fract(p.x / 6.4)); as = mix(as, vec3(0.62, 0.61, 0.56), max(dash, stop) * smoothstep(0.30, 0.62, b * 0.5 + m * 0.5 + 0.12));
  // concrete: footpaths poured in bays, kerbs, drives
  float dr = rDrive(p), kb = min(abs(p.y - ${f(Z.kerbN - 0.075)}), abs(p.y - ${f(Z.kerbS + 0.075)})), joint = min(abs(fract(p.x / 1.5) - 0.5) * 1.5, 9.0); vec3 co = mix(vec3(0.265, 0.252, 0.228), vec3(0.335, 0.318, 0.286), pN(vec2(floor(p.x / 1.5 + 0.5) * 7.3, floor(p.y / 4.0)))) * (0.80 + 0.22 * n + 0.14 * b) * (0.90 + 0.22 * gr); co *= 1.0 - 0.60 * smoothstep(0.012 + px, 0.004, joint) * (1.0 - far * 0.6); co *= 1.0 - 0.32 * smoothstep(0.58, 0.74, pN(p * 0.8 + 13.0)); if (kb < 0.085) co = vec3(0.35, 0.337, 0.308) * (0.72 + 0.36 * m) * (0.9 + 0.2 * gr);
  // grass and bare earth
  vec3 L = mix(texture2D(pLawn, p / 1.8).rgb, texture2D(pLawn, vec2(p.y, -p.x) / 3.1 + 0.37).rgb, smoothstep(0.35, 0.65, n)); L = mix(L, vec3(0.140, 0.172, 0.040), 0.45 * far) * pTone(p); vec3 ea = vec3(0.180, 0.128, 0.080) * (0.40 + 0.20 * b + 0.85 * gg) * (0.60 + 0.66 * gr) * (0.85 + 0.3 * n); float gd = rGrass(p) + 0.06 * (pN(p * 3.1) - 0.5); L = mix(ea, L, 1.0 - 0.75 * rWorn(p));
  vec3 c = as; bool road = p.y > ${f(Z.kerbN)} && p.y < ${f(Z.kerbS)}; if (!road) { c = co; c = mix(c, L, smoothstep(0.0, 0.02 + px, gd)); }
  // crushed rock with tracks of tyres and tread
  vec3 rock = mix(vec3(0.205, 0.165, 0.118), vec3(0.275, 0.235, 0.180), m) * (0.35 + 1.15 * gg) * (0.55 + 0.75 * gr) * (0.84 + 0.3 * n); float tr = smoothstep(0.17, 0.10, abs(abs(p.y + 4.4 + 0.12 * sin(p.x * 0.31)) - 0.42)) * (0.6 + 0.4 * step(0.4, fract(p.x * 5.5))); rock *= 1.0 - 0.30 * tr; vec3 clay = mix(vec3(0.235, 0.122, 0.060), vec3(0.285, 0.180, 0.100), pN(p * 0.7 + 2.0)) * (0.45 + 0.14 * b + 0.85 * gg) * (0.60 + 0.66 * gr);
  if (rIn(p, vec4(${DUG.map(f).join(', ')})) > 0.0) c = mix(rock, clay * 0.9, 0.5 * smoothstep(0.45, 0.75, pN(p * 0.4 + 3.0)));
  if (rIn(p, vec4(${LOT.map(f).join(', ')})) > 0.0) { float t2 = smoothstep(0.2, 0.1, abs(abs(p.x - 11.3 - 0.5 * sin(p.y * 0.4)) - 0.8)) * step(p.y, 12.5); c = mix(ea * 1.25, rock * 1.05, smoothstep(0.30, 0.60, pN(p * 0.3 + 7.0))); c *= 1.0 - 0.28 * t2 * (0.6 + 0.4 * step(0.4, fract(p.y * 5.5))); float pud = smoothstep(0.66, 0.70, pN(p * 0.42 + 1.7)); c *= 1.0 - 0.5 * pud; }
  // cut faces: asphalt, road base, then clay
  float dn = -0.15 - P.y; bool pit = rIn(p, vec4(${f(PIT.x0 - 0.03)}, ${f(PIT.z0 - 0.03)}, ${f(RAMP.x1)}, ${f(PIT.z1 + 0.03)})) > 0.0 || rIn(p, vec4(${f(TRENCH.x0 - 0.03)}, ${f(TRENCH.z0 - 0.03)}, ${f(TRENCH.x1 + 0.03)}, ${f(TRENCH.z1 + 0.03)})) > 0.0;
  if (pit) { float e = dn + 0.05 * (m - 0.5); vec3 q = clay * (0.90 + 0.22 * sin(P.y * 23.0 + 3.0 * n)) * mix(vec3(1.0), vec3(1.12, 1.05, 0.92), smoothstep(0.55, 0.85, e)); q = mix(rock * 0.92, q, smoothstep(0.30, 0.36, e)); if (steep > 0.5 && P.z < -3.7) q = mix(vec3(0.045), q, smoothstep(0.08, 0.10, e)); if (steep > 0.5 && P.z > -3.7) q = mix(vec3(0.10, 0.065, 0.040), q, smoothstep(0.05, 0.16, e)); c = P.y < -0.27 || steep > 0.5 ? q : c; c *= mix(1.0, 0.62, smoothstep(-1.35, -1.72, P.y)); if (steep < 0.5 && P.y < -1.0 && P.y > -1.4) c = mix(c, clay * 0.62, 0.6 * smoothstep(0.55, 0.68, pN(p * 0.5))); }
  else if (steep > 0.5 && road) c = P.y > -0.17 && kb < 0.2 ? co : vec3(0.05);
  pRelief = road && !pit ? 0.010 : 0.022; diffuseColor.rgb = c; }`;
function land() {
  const maps = { pLawn: lawn(), pGravel: gravel() }, mat = patch(new THREE.MeshLambertMaterial({ color: '#ffffff', side: THREE.DoubleSide }), { land: true, key: 'rland', pars: `\nuniform sampler2D pLawn, pGravel; float bLandAO = 1.0; float pRelief = 0.02;\n${GROUND}`, map: MAP,
    tail: s => { for (const k in maps) s.uniforms[k] = { value: maps[k] }; s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>').replace('#include <normal_fragment_maps>', `{ float h = dot(diffuseColor.rgb, vec3(0.33)) * pRelief; vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition); vec3 r1 = cross(py, normal), r2 = cross(normal, px); float dt = dot(px, r1), fade = 1.0 - smoothstep(4.0, 14.0, length(vViewPosition)); vec3 gr = sign(dt) * (dFdx(h) * r1 + dFdy(h) * r2) * fade; normal = normalize(max(abs(dt), 1e-9) * normal - gr); }`).replace(/vec3 P = cameraPosition - vViewPosition \* mat3\(viewMatrix\); vec2 p = P\.xz;/, 'vec3 normal = normalize(vNormal); $&'); } });
  // lines of the grid lie on every edge, so kerbs and walls are upright and sharp
  const cut = (lo, hi, step, edges, fine) => { const s = new Set([lo, hi]); for (let v = lo; v < hi; v += step) if (!edges.some(e => abs(e - v) < 0.3)) s.add(+v.toFixed(3)); for (const e of edges) { s.add(+(e - 0.012).toFixed(3)); s.add(+(e + 0.012).toFixed(3)); } if (fine) for (let v = fine[0]; v < fine[1]; v += 0.75) if (!edges.some(e => abs(e - v) < 0.2)) s.add(+v.toFixed(3)); return [...s].sort((a, b) => a - b); };
  const xs = cut(-72, 72, 6, [DUG[0], TRENCH.x0, TRENCH.x1, PIT.x1, RAMP.x1, DUG[2], LOT[0], LOT[2]], [-32, 32]), zs = cut(-48, 44, 5, [Z.pathN1, Z.kerbN, DUG[1], RAMP.z0, TRENCH.z0, TRENCH.z1, RAMP.z1, Z.kerbS, PIT.z0, PIT.z1, Z.pathS0, LOT[1]], [-17, 19]), g = new THREE.Group(); g.name = 'ground';
  const T = 6, bx = Array.from({ length: T + 1 }, (_, i) => i === 0 ? 0 : i === T ? xs.length - 1 : xs.findIndex(v => v >= -33 + (i - 1) * 66 / (T - 2)));
  for (let t = 0; t < T; t++) { const pos = [], nor = [], uv = [], idx = [];
    for (let j = 0; j < zs.length - 1; j++) for (let i = bx[t]; i < bx[t + 1]; i++) { const x0 = xs[i], x1 = xs[i + 1], z0 = zs[j], z1 = zs[j + 1], e = 0.004, a = landAt(x0 + e, z0 + e), b = landAt(x1 - e, z0 + e), c = landAt(x0 + e, z1 - e), d = landAt(x1 - e, z1 - e), dx = x1 - x0, dz = z1 - z0, o = pos.length / 3;
      if (dx < 0.03 || dz < 0.03) {      // an edge: from the height on one side to the height on the other
        const ax = dx < 0.03, az = dz < 0.03, A = landAt(ax ? x0 - e : x0 + e, az ? z0 - e : z0 + e), B = landAt(ax ? x1 + e : x1 - e, az ? z0 - e : z0 + e), C = landAt(ax ? x0 - e : x0 + e, az ? z1 + e : z1 - e), D = landAt(ax ? x1 + e : x1 - e, az ? z1 + e : z1 - e), hx = (A + C - B - D) / 2, hz = (A + B - C - D) / 2, l = hypot(hx / dx, 1, hz / dz); pos.push(x0, A, z0, x1, B, z0, x0, C, z1, x1, D, z1); for (let q = 0; q < 4; q++) nor.push(hx / dx / l, 1 / l, hz / dz / l);
      } else { pos.push(x0, a, z0, x1, b, z0, x0, c, z1, x1, d, z1); for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) { const X = min(max(x, x0 + 0.06), x1 - 0.06), Y = min(max(z, z0 + 0.06), z1 - 0.06), hx = (landAt(X - 0.05, Y) - landAt(X + 0.05, Y)) * 10, hz = (landAt(X, Y - 0.05) - landAt(X, Y + 0.05)) * 10, l = hypot(hx, 1, hz); nor.push(hx / l, 1 / l, hz / l); } }
      uv.push(0, 0, 0, 0, 0, 0, 0, 0); idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setIndex(idx); const m = new THREE.Mesh(q, mat); m.name = 'land'; m.userData.shade = 'solid'; g.add(m); }
  return g;
}
const NOISE = GROUND.slice(GROUND.indexOf('float pN'), GROUND.indexOf('float rIn'));
function sky() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(82, 40, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { ...U }, vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0); gl_Position.z = gl_Position.w * 0.99999; }',
    fragmentShader: `varying vec3 vD; uniform vec3 bSunDir; uniform vec4 bHaze; uniform float bTime; ${SKY} ${NOISE} float F(vec2 p) { return pN(p) * 0.5 + pN(p * 2.1 + 3.0) * 0.27 + pN(p * 4.3 + 7.0) * 0.15 + pN(p * 9.1) * 0.08; }
      void main() { vec3 d = normalize(vD), c = bSky(d); float s = max(dot(d, bSunDir), 0.0); vec2 q = d.xz / max(d.y + 0.10, 0.08); float n = F(q * vec2(0.55, 0.8) + vec2(bTime * 0.003, 4.0)), cl = smoothstep(0.52, 0.74, n) * smoothstep(0.03, 0.22, d.y); c = mix(c, mix(vec3(1.05, 1.06, 1.08), vec3(0.72, 0.78, 0.86), smoothstep(0.62, 0.88, n)), cl * 0.75); c += vec3(9.0, 8.0, 6.0) * smoothstep(0.9988, 0.9995, s);
        float az = atan(d.z, d.x), t = 0.085 + 0.045 * F(vec2(az * 9.0, 1.0)) + 0.014 * pN(vec2(az * 60.0, 3.0)); vec3 hz = bHazeCol(normalize(vec3(d.x, 0.04, d.z))) * 0.9; c = mix(c, mix(vec3(0.11, 0.15, 0.08) * (0.7 + 0.6 * pN(vec2(az * 40.0, d.y * 60.0))), hz, 0.5), smoothstep(0.005, -0.005, d.y - t)); gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); m.name = 'sky'; m.renderOrder = 3; m.frustumCulled = false; return m;
}
export function buildGround() { U.bLand.value = landTexture(); const g = new THREE.Group(); g.name = 'land'; g.add(land(), sky()); return { group: g, dispose() {} }; }

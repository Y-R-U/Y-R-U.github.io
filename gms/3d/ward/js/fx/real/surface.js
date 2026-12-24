// Marks left on the room itself. The room's own materials draw them, so frost really runs over a bed leg, soot stays flat on the wall and nothing extra is drawn.
import { RS, NF, LIGHTS, FIRE } from './glsl.js';
import { rnd } from '../rand.js';
const KIND = { frost: 0, char: 1, seam: 2, skin: 3, crack: 4 };
const PARS = /* glsl */`
uniform vec4 rFP[${NF}]; uniform vec4 rFA[${NF}]; uniform int rFN; uniform sampler2D uFrost; uniform sampler2D uCrack;
${LIGHTS} ${FIRE} vec3 rGlow;
`;
const MARKS = /* glsl */`
#ifdef STANDARD
rGlow = vec3(0.0);
if (rFN > 0) {
  vec3 rP = cameraPosition - vViewPosition * mat3(viewMatrix), rN = normalize(normal * mat3(viewMatrix)), rA = abs(rN); vec2 rU = rA.y > 0.6 ? rP.xz : rA.x > rA.z ? rP.zy : rP.xy, rX = dFdx(rU), rY = dFdy(rU);
  for (int i = 0; i < ${NF}; i++) { if (i >= rFN) break; vec4 F = rFP[i], A = rFA[i]; vec3 rel = rP - F.xyz; if (A.w > 1.0) rel.y *= 3.2; float d = length(rel) / F.w; if (d > 1.25 && (A.x < 2.5 || A.x > 3.5)) continue;
    if (A.x < 0.5) {
      vec4 t = textureGrad(uFrost, rU * 0.62 + A.w, rX * 0.62, rY * 0.62), t2 = textureGrad(uFrost, rU * 1.9 + A.w * 3.0, rX * 1.9, rY * 1.9); float th = max(t.r, t2.r * 0.72), cov = smoothstep(0.0, 0.14, A.y * 1.55 - d * 0.95 - t.g * 0.42) * smoothstep(A.z * 1.15 - 0.15, A.z * 1.15 + 0.05, th * 1.1 + 0.02) * smoothstep(1.2, 0.8, d), body = cov * clamp((th - 0.17) * 1.75, 0.03, 0.96);
      diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.62, 0.78, 0.93), vec3(0.90, 0.95, 1.0), smoothstep(0.3, 0.8, th)), body); roughnessFactor = mix(roughnessFactor, 0.62 - 0.25 * th, body); metalnessFactor *= 1.0 - body; vec2 g = (t.ba - 0.5 + (t2.ba - 0.5) * 0.6) * cov * 2.2; vec3 b = rA.y > 0.6 ? vec3(g.x, 0.0, g.y) : rA.x > rA.z ? vec3(0.0, g.y, g.x) : vec3(g.x, g.y, 0.0); normal = normalize(normal + mat3(viewMatrix) * b);
      float sp = fract(sin(dot(floor(rU * 420.0), vec2(12.9898, 78.233))) * 43758.5453); rGlow += step(0.985, fract(sp + dot(normalize(vViewPosition), vec3(3.1, 5.7, 2.3)))) * body * 0.35;
    } else if (A.x < 1.5) {
      float n = textureGrad(uCrack, rU * 0.8 + A.w, rX * 0.8, rY * 0.8).a, m = textureGrad(uCrack, rU * 3.1 + A.w, rX * 3.1, rY * 3.1).a, c = smoothstep(0.95, 0.15, d + (n - 0.5) * 0.9 + (m - 0.5) * 0.25) * A.y; diffuseColor.rgb *= mix(vec3(1.0), vec3(0.055, 0.045, 0.04), c * (0.72 + 0.28 * m)); roughnessFactor = mix(roughnessFactor, 0.95, c);
      float e = max(A.z * 0.9 - abs(m - 0.5) * 7.0 - d * 1.1 - n * 0.5, 0.0) * c; rGlow += vec3(1.0, 0.24, 0.04) * e * 1.5;
    } else if (A.x < 2.5) {
      vec2 q = (rA.y > 0.6 ? rel.xz : rA.x > rA.z ? rel.zy : rel.xy) / F.w * 0.42; float s = textureGrad(uCrack, q + 0.5, rX / F.w * 0.42, rY / F.w * 0.42).r * smoothstep(1.0, 0.6, d) * smoothstep(A.y - 0.12, A.y, 1.0 - d); diffuseColor.rgb *= 1.0 - 0.85 * s; rGlow += vec3(1.0, 0.36, 0.09) * s * A.z * 1.1;
    }
#ifdef R_SKIN
    else if (A.x < 3.5) { float h = length(rel.xz) / F.w, y = rel.y - A.z, nv = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0); rGlow += vec3(1.0, 0.27, 0.075) * (0.35 + 0.65 * nv * nv) * (0.4 + diffuseColor.r) * smoothstep(1.0, 0.7, h) * (0.22 + exp(-y * y * 9.0)) * A.y; }
#endif
    else if (A.x > 3.5 && rN.y > 0.7 && abs(rel.y) < 0.06) {
      vec4 t = textureGrad(uCrack, rel.xz / F.w * 0.5 + 0.5, rX / F.w * 0.5, rY / F.w * 0.5); float on = smoothstep(A.y, A.y - 0.12, t.g) * smoothstep(1.0, 0.9, d), c = t.r * on * A.z, dust = smoothstep(0.75, 0.05, d) * A.z * on * (0.25 + 0.5 * t.a); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.50, 0.48, 0.44), dust * 0.55); diffuseColor.rgb *= 1.0 + clamp((t.b - 0.5) * 2.6, -0.75, 0.6) * on * A.z; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.018, 0.016, 0.015), c * 0.96); roughnessFactor = mix(roughnessFactor, 0.95, max(c, dust));
    }
  }
}
#endif
`;
const LIGHT = /* glsl */`
#ifdef STANDARD
outgoingLight += rGlow;
if (rLN > 0) {
  vec3 rP = cameraPosition - vViewPosition * mat3(viewMatrix), rN = normalize(normal * mat3(viewMatrix)), rV = normalize(vViewPosition * mat3(viewMatrix)), l; float ro = clamp(roughnessFactor, 0.16, 1.0), a2 = ro * ro * ro * ro, k0 = mix(0.045, 0.6, metalnessFactor);
  for (int i = 0; i < ${4}; i++) { if (i >= rLN) break; vec3 c = rLight(i, rP, l); float nl = dot(rN, l); vec3 h = normalize(l + rV); float nh = max(dot(rN, h), 0.0), q = nh * nh * (a2 - 1.0) + 1.0; outgoingLight += c * (diffuseColor.rgb * (1.0 - metalnessFactor) * clamp(nl * 0.85 + 0.15, 0.0, 1.0) + step(0.0, nl) * nl * k0 * min(a2 / (3.0 * q * q), 6.0) / max(0.12, dot(l, h) * dot(l, h))); }
}
#endif
`;
export function extend(s) {
  for (const k of ['rFP', 'rFA', 'rFN', 'rLP', 'rLC', 'rLN', 'uFrost', 'uCrack']) s.uniforms[k] = RS[k];
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + (s.skinning ? '#define R_SKIN\n' : '') + PARS).replace('#include <lights_physical_fragment>', MARKS + '#include <lights_physical_fragment>').replace('#include <opaque_fragment>', LIGHT + '#include <opaque_fragment>');
}
const out = x => 1 - (1 - x) ** 2.2;
export function createMarks() {
  const all = Array.from({ length: NF }, () => ({ on: false, free() { this.on = false; } }));
  return {
    all, live: 0,
    // grow: seconds to spread, hold, then fade. heat: glow at the start (char, seam). a, b are free for skin
    get(kind, x, y, z, r, { grow = 0.4, hold = 1, fade = 0.8, heat = 0, amount = 1, flat = false } = {}) { let m = all.find(q => !q.on); if (!m) { m = all[0]; for (const q of all) if (q.age > m.age) m = q; } Object.assign(m, { on: true, kind: KIND[kind], x, y, z, r, grow, hold, fade, heat, amount, flat, age: 0, seed: rnd() }); return m; },
    update(dt) {
      let n = 0; for (const m of all) { if (!m.on) continue; m.age += dt; const g = Math.min(1, m.age / m.grow), f = Math.max(0, (m.age - m.grow - m.hold) / m.fade); if (f >= 1) { m.on = false; continue; } let a, b;
        if (m.kind === 0) { a = out(g) * m.amount; b = f; } else if (m.kind === 1) { a = out(g) * (1 - f) * m.amount; b = m.heat * Math.exp(-m.age * 1.1) ; } else if (m.kind === 2) { a = g; b = m.heat * (1 - f) * (0.6 + 0.4 * Math.sin(m.age * 5)); } else if (m.kind === 3) { a = Math.sin(Math.min(1, g) * Math.PI) * m.amount; b = 0.15 + 1.45 * g; } else { a = out(g) * 1.15; b = 1 - f; }
        RS.rFP.value[n].set(m.x, m.y, m.z, m.r); RS.rFA.value[n++].set(m.kind, a, b, m.seed * 0.99 + (m.flat ? 1.01 : 0)); }
      RS.rFN.value = this.live = n;
    },
    clear() { for (const m of all) m.on = false; RS.rFN.value = 0; },
  };
}

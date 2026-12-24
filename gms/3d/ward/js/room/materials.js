import * as THREE from 'three';
import { patch } from './shading.js';
import { noiseTexture, woodTexture, tileTexture, signTexture } from './textures.js';
import { W, D } from './spec.js';

const inject = (m, key, fn) => { m.onBeforeCompile = fn; m.customProgramCacheKey = () => 'room-' + key; return m; };

export function roomMaterials() {
  const noise = noiseTexture(), uN = { value: noise }, vc = { vertexColors: true };
  const M = {};

  // Paint, plastic, rubber and metal in one material; uv = (roughness, metalness)
  M.solid = inject(new THREE.MeshStandardMaterial({ ...vc, roughness: 1, metalness: 1 }), 'solid', s => {
    s.fragmentShader = s.fragmentShader
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vUv.x;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vUv.y;');
  });
  M.solid.defines.USE_UV = '';

  M.wood = new THREE.MeshStandardMaterial({ ...vc, map: woodTexture(), roughness: 0.46 });
  M.tile = new THREE.MeshStandardMaterial({ ...vc, map: tileTexture(), roughness: 0.9 });
  M.blind = inject(new THREE.MeshStandardMaterial({ roughness: 0.5, color: '#a9adab', vertexColors: true }), 'blind', s => {
    s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vColor * 1.12;');
  });
  M.glow = new THREE.MeshBasicMaterial({ ...vc });
  M.sign = new THREE.MeshBasicMaterial({ ...vc, map: signTexture() });
  M.glass = new THREE.MeshStandardMaterial({ ...vc, roughness: 0.06, transparent: true, opacity: 0.14, depthWrite: false });

  // Plaster: roller stipple, slow tonal drift, and a painted hill line on the long bed walls.
  M.wall = inject(new THREE.MeshStandardMaterial({ ...vc, color: '#EDEFEA', roughness: 0.78 }), 'wall', s => {
    s.uniforms.uN = uN;
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D uN;
        float hill(float x, float a, float b, float c) { return a * sin(x * 0.62 + b) + 0.45 * a * sin(x * 1.37 + c) + 0.16 * a * sin(x * 2.9 + b * c); }`)
      .replace('#include <map_fragment>', `
        vec3 P = cameraPosition - vViewPosition * mat3(viewMatrix); vec3 gn = normalize(vNormal) * mat3(viewMatrix);
        vec4 big = texture2D(uN, vUv * 0.21), big2 = texture2D(uN, vUv.yx * 0.09 + 0.3);
        diffuseColor.rgb *= 0.985 + 0.03 * (big.b - 0.5) + 0.05 * (big2.b - 0.5);
        if (abs(gn.x) > 0.5) {
          float x = P.z * sign(gn.x) + (gn.x > 0.0 ? 0.0 : 4.1), aa = fwidth(P.y) * 0.75 + 0.0008;
          float h1 = 2.62 + hill(x, 0.26, 0.4, 1.9), h2 = 2.22 + hill(x * 1.15, 0.22, 2.6, 0.7), h3 = 1.78 + hill(x * 1.3, 0.16, 4.3, 3.1);
          vec3 c = diffuseColor.rgb;
          c = mix(c, vec3(0.620, 0.745, 0.715), smoothstep(aa, -aa, P.y - h1));
          c = mix(c, vec3(0.400, 0.590, 0.555), smoothstep(aa, -aa, P.y - h2));
          c = mix(c, vec3(0.215, 0.425, 0.400), smoothstep(aa, -aa, P.y - h3));
          diffuseColor.rgb = c * (0.985 + 0.05 * (big.b - 0.5));
        }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness - 0.12 * (big.a - 0.5);')
      .replace('#include <normal_fragment_maps>', `
        { vec2 q = vUv * 2.6; float e = 1.0 / 512.0, h = texture2D(uN, q).g;
          vec2 g = vec2(texture2D(uN, q + vec2(e, 0.0)).g - h, texture2D(uN, q + vec2(0.0, e)).g - h);
          float far = 1.0 - smoothstep(1.5, 5.0, length(vViewPosition));
          vec3 up = (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz, tx = cross(up, normal);
          normal = normalize(normal - (tx * g.x + up * g.y) * 0.55 * far); }`);
  });
  M.wall.defines.USE_UV = '';

  // Sheet vinyl: chip pattern, inlaid bay zones with a contrast band, border and weld lines, all drawn in world space so edges stay crisp.
  M.floor = inject(new THREE.MeshStandardMaterial({ ...vc, roughness: 0.15 }), 'floor', s => {
    s.uniforms.uN = uN;
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D uN; float fSmudge;
        float rr(vec2 p, vec2 h, float r) { vec2 q = abs(p) - h + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }`)
      .replace('#include <map_fragment>', `
        vec3 P = cameraPosition - vViewPosition * mat3(viewMatrix); vec2 fw = fwidth(P.xz); float aa = max(fw.x, fw.y) * 0.7 + 0.0004;
        vec4 n0 = texture2D(uN, P.xz * 1.55), n1 = texture2D(uN, P.zx * 0.37 + 0.2), n2 = texture2D(uN, P.xz * 0.11 + 0.6);
        float bz = P.z < -0.65 ? P.z + 2.45 : P.z - 1.15;
        float dBay = rr(vec2(abs(P.x) - ${(W + 1).toFixed(3)}, bz), vec2(3.72, 1.62), 0.42);
        float dEdge = min(${W.toFixed(3)} - abs(P.x), ${D.toFixed(3)} - abs(P.z)) - 0.2;
        vec3 field = vec3(0.262, 0.345, 0.338), bay = vec3(0.420, 0.425, 0.385), band = vec3(0.055, 0.170, 0.168), edge = vec3(0.115, 0.215, 0.212);
        vec3 c = mix(field, bay, smoothstep(aa, -aa, dBay));
        c = mix(c, band, smoothstep(aa, -aa, abs(dBay) - 0.032));
        c = mix(c, edge, smoothstep(aa, -aa, dEdge));
        c = mix(c, band * 0.92, smoothstep(aa, -aa, abs(dEdge) - 0.007));
        // weld rods: 2 m sheets down the ward, broken by the inlays
        float weld = abs(fract(P.x / 2.0 + 0.5) - 0.5) * 2.0;
        float wl = min(weld, abs(P.z + 0.65)) ; float wk = smoothstep(0.0022 + aa, 0.0022, wl) * step(0.0, dEdge) * min(1.0, 0.0045 / (aa * 1.4 + 0.002));
        c *= 1.0 - 0.17 * wk;
        c *= 0.72 + 0.56 * n0.r; c *= 1.0 + 0.06 * (n2.b - 0.5) + 0.04 * (n1.b - 0.5);
        fSmudge = (n1.a - 0.5) * 0.35 + (n2.b - 0.5) * 0.25 + 0.35 * wk;
        diffuseColor.rgb = c;`)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.specularColor = vec3(mix(0.04, 0.09, wSet.y));')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(mix(0.62, roughness + 0.14 * fSmudge + 0.14 * wThird, wSet.y), 0.12, 0.9);')
      .replace('#include <normal_fragment_maps>', `
        { float e = 0.02; vec2 q = P.xz * 0.37; float h = texture2D(uN, q).b;
          vec2 g = vec2(texture2D(uN, q + vec2(e, 0.0)).b - h, texture2D(uN, q + vec2(0.0, e)).b - h);
          normal = normalize(normal + (viewMatrix * vec4(-g.x, 0.0, -g.y, 0.0)).xyz * 0.035); }`);
  });

  for (const k of ['solid', 'wood', 'tile', 'wall', 'blind']) patch(M[k], { shell: true });
  patch(M.glass); patch(M.floor, { floor: true });
  for (const k in M) { M[k].name = 'room-' + k; M[k].userData.room = true; }
  return M;
}

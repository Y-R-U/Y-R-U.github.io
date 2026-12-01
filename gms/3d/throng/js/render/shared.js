import * as THREE from 'three';

export function fogUniforms() {
  return THREE.UniformsUtils.clone(THREE.UniformsLib.fog);
}

export function createShared() {
  const sunDir = new THREE.Vector3(-0.62, 0.52, 0.58).normalize();
  const sxz = new THREE.Vector2(-sunDir.x, -sunDir.z).normalize();
  return {
    uTime: { value: 0 },
    uFigScale: { value: 1 },
    uAccScale: { value: 1 },
    uSunDir: { value: sunDir },
    uSunXZ: { value: sxz },
    uSunCol: { value: new THREE.Color(1.0, 0.66, 0.38).multiplyScalar(1.65) },
    uSkyCol: { value: new THREE.Color(0.26, 0.30, 0.52) },
    uGroundCol: { value: new THREE.Color(0.22, 0.15, 0.14) },
    uRimCol: { value: new THREE.Color(1.0, 0.62, 0.32).multiplyScalar(0.55) },
    uRimDark: { value: 0 },
    uLampCol: { value: new THREE.Color(1.0, 0.62, 0.28).multiplyScalar(1.5) },
    uInfo: { value: null },
    uInfoXf: { value: new THREE.Vector4(-150, -150, 1 / 300, 1 / 300) },
    uFocus: { value: new THREE.Vector4(0, 0, 10, 0) },
    uReflSky: { value: new THREE.Color(0x6e5562) },
    uWinK: { value: 1 },
    uSnow: { value: 0 },
    uWet: { value: 1 },
    uRain: { value: 0 },
    uWind: { value: 0 },
    // safe circle: x, z, r, on (0..1); everything outside is tinted as dangerous
    uSafe: { value: new THREE.Vector4(0, 0, 1e4, 0) },
    uSafeCol: { value: new THREE.Color(1.0, 0.18, 0.12) },
    // reef world: 0/1, and a tileable caustic web (made on first use)
    uReef: { value: 0 },
    uNight: { value: 0 },
    // plains world (D24): 0/1; dusk 0/1
    uPlains: { value: 0 },
    uDusk: { value: 0 },
    // plains cloud shadows drifting over everything: x/z offset, strength (0 = off)
    uCloud: { value: new THREE.Vector4(0, 0, 0, 0) },
    uCaus: { value: null },
  };
}

// Tileable caustic web: Voronoi F2-F1 edges on a torus, R8 with mipmaps (far away it fades to its mean on its own).
export function causticTexture() {
  const N = 256, P = 22, pts = [];
  let s = 7;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < P; i++) pts.push(rnd(), rnd());
  const d = new Uint8Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N;
    let f1 = 9, f2 = 9;
    for (let i = 0; i < P; i++) {
      let dx = Math.abs(u - pts[i * 2]), dy = Math.abs(v - pts[i * 2 + 1]);
      if (dx > 0.5) dx = 1 - dx;
      if (dy > 0.5) dy = 1 - dy;
      const q = dx * dx + dy * dy;
      if (q < f1) { f2 = f1; f1 = q; } else if (q < f2) f2 = q;
    }
    const e = Math.sqrt(f2) - Math.sqrt(f1);
    const c = Math.max(0, 1 - e / 0.075);
    d[y * N + x] = Math.round(255 * c * c);
  }
  const t = new THREE.DataTexture(d, N, N, THREE.RedFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

export const CAUSTICS = /* glsl */`
uniform float uReef;
uniform float uNight;
uniform sampler2D uCaus;
float caustic(vec2 p, float t) {
  vec2 q = p * 0.085;
  float a = texture2D(uCaus, q + vec2(t * 0.011, t * 0.006)).r;
  float b = texture2D(uCaus, q * 1.37 + vec2(-t * 0.009, t * 0.013) + 0.37).r;
  return (min(a, b) * 1.6 + a * b * 0.6) * (1.0 - 0.88 * uNight);
}
`;

const SAFE = /* glsl */`
uniform vec4 uSafe;
uniform vec3 uSafeCol;
// outside the safe circle: desaturated, darker and red-tinted
float outsideSafe(vec2 xz) {
  if (uSafe.w < 0.001) return 0.0;
  return smoothstep(0.0, 2.5, length(xz - uSafe.xy) - uSafe.z) * uSafe.w;
}
vec3 safeTint(vec3 col, vec2 xz) {
  float o = outsideSafe(xz);
  if (o <= 0.0) return col;
  float l = dot(col, vec3(0.3, 0.55, 0.15));
  vec3 g = mix(col, vec3(l), 0.75) * 0.62;
  return mix(col, g + uSafeCol * (0.06 + l * 0.35), o);
}
`;

export const shaderCommon = {
  safe: SAFE,
  lightPars: /* glsl */`
uniform sampler2D uInfo;
uniform vec4 uInfoXf;
uniform vec3 uSunDir;
uniform vec3 uSunCol;
uniform vec3 uSkyCol;
uniform vec3 uGroundCol;
uniform vec3 uRimCol;
uniform vec3 uLampCol;
uniform vec3 uReflSky;
uniform float uPlains;
uniform vec4 uCloud;
float cloudAt(vec2 xz) {
  if (uCloud.z <= 0.0) return 1.0;
  vec2 q = (xz + uCloud.xy) * 0.021;
  float c = sin(q.x + 1.7 * sin(q.y * 0.63 + 0.4)) * sin(q.y * 1.13 + 1.5 * sin(q.x * 0.71 + 1.3)) + 0.35 * sin(q.x * 2.3 - q.y * 1.9);
  return 1.0 - uCloud.z * smoothstep(0.25, 0.75, c);
}
vec3 sampleInfo(vec2 xz) {
  vec2 uv = (xz - uInfoXf.xy) * uInfoXf.zw;
  if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return vec3(cloudAt(xz), 0.0, 0.0);
  vec3 i = texture2D(uInfo, uv).rgb;
  i.r *= cloudAt(xz);
  return i;
}
vec3 lightAt(vec3 n, vec3 info) {
  float sun = max(dot(n, uSunDir), 0.0) * (0.25 + 0.75 * info.r);
  vec3 hemi = mix(uGroundCol, uSkyCol, n.y * 0.5 + 0.5);
  return uSunCol * sun + hemi + uLampCol * info.b * (0.55 + 0.45 * max(n.y, 0.0));
}
${SAFE}`,
  bayer: /* glsl */`
float bayer4(vec2 p) {
  vec2 q = mod(floor(p), 4.0);
  int i = int(q.x + q.y * 4.0);
  float m[16] = float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
  for (int k = 0; k < 16; k++) if (k == i) return (m[k] + 0.5) / 16.0;
  return 0.5;
}
`,
};

export function linColor(hex) {
  return new THREE.Color(hex);
}

// applies a theme's lighting to the shared uniforms
export function applyThemeLight(shared, T) {
  shared.uSunDir.value.set(T.sun[0], T.sun[1], T.sun[2]).normalize();
  shared.uSunXZ.value.set(-shared.uSunDir.value.x, -shared.uSunDir.value.z).normalize();
  shared.uSunCol.value.setRGB(T.sunCol[0], T.sunCol[1], T.sunCol[2]).multiplyScalar(T.sunCol[3]);
  shared.uSkyCol.value.setRGB(T.sky[0], T.sky[1], T.sky[2]);
  shared.uGroundCol.value.setRGB(T.ground[0], T.ground[1], T.ground[2]);
  shared.uRimCol.value.setRGB(T.rim[0], T.rim[1], T.rim[2]).multiplyScalar(T.rim[3]);
  shared.uRimDark.value = T.rimDark || 0;
  shared.uLampCol.value.setRGB(T.lamp[0], T.lamp[1], T.lamp[2]).multiplyScalar(T.lamp[3]);
  shared.uReflSky.value.setHex(T.reflSky);
  shared.uWinK.value = T.winK;
  shared.uSnow.value = T.snow;
  shared.uReef.value = T.reef ? 1 : 0;
  shared.uNight.value = T.reef && T.night ? 1 : 0;
  shared.uPlains.value = T.plains ? 1 : 0;
  shared.uDusk.value = T.plains && T.dusk ? 1 : 0;
  if (T.reef && !shared.uCaus.value) shared.uCaus.value = causticTexture();
}

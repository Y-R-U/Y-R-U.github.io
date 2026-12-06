import * as THREE from 'three';
import { box } from './geo.js';
import { rng } from './textures.js';
import { createWaterfall, createMist } from './water.js';
import { statue } from './skyline.js';

// Window views for tiers 4–5 (S7): the Terraces cliff (waterfall past the balcony) and the Aurum plaza far below.
// u = { night, dusk, sunY } uniform objects driven by the sandbox clock in capsule.js.
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const C = (r, g, b) => new THREE.Color(r, g, b);
const VERT = 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';

// sun height on the sky plane and a sunset bell peaking at 19:00 (dawn gets a softer one)
export function sunOf(min) {
  const h = (min ?? 600) / 60, e = h > 6 && h < 20 ? Math.sin(Math.PI * (h - 6) / 14) : -0.1;
  const bell = (c, w) => { const x = Math.max(0, 1 - Math.abs(h - c) / w); return x * x * (3 - 2 * x); };
  return { sunY: -8 + e * 110, dusk: Math.max(bell(19, 2.2), 0.55 * bell(6.4, 1.3)) };
}

const COMMON = /* glsl */`
uniform float uTime, uNight, uDusk, uSunY, uLayer, uSeed, uRoof;
uniform vec3 uHaze, uHazeDay;
varying vec3 vW;
float h1(float n){ return fract(sin(n * 127.1 + uSeed * 31.7) * 43758.5453); }
float h2(vec2 p){ return fract(sin(dot(p + uSeed, vec2(12.9898, 78.233))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
vec3 hazeCol(){
  vec3 hz = mix(uHaze, uHazeDay, 1.0 - uNight);
  return mix(hz, vec3(0.95, 0.58, 0.36), uDusk * (1.0 - uNight) * 0.65);
}
vec3 skyCol(vec3 w){
  float t = clamp((w.y + 20.0) / 150.0, 0.0, 1.0), n = uNight, d = uDusk;
  vec3 dayC = mix(vec3(0.66, 0.77, 0.9), vec3(0.2, 0.42, 0.86), pow(t, 0.7));
  vec3 duskC = mix(vec3(1.05, 0.56, 0.26), vec3(0.36, 0.28, 0.52), pow(t, 0.55));
  vec3 nightC = mix(vec3(0.08, 0.08, 0.17), vec3(0.008, 0.012, 0.035), t);
  return mix(mix(dayC, duskC, d), nightC, n);
}
`;

function uniforms(ctx, s, u, o = {}) {
  return {
    uTime: ctx.time, uNight: u.night, uDusk: u.dusk, uSunY: u.sunY, uLayer: { value: o.layer || 0 }, uSeed: { value: o.seed || 1 }, uRoof: { value: o.roof || 0 },
    uHaze: { value: new THREE.Vector3(...s.haze) }, uHazeDay: { value: new THREE.Vector3(...s.hazeDay) }, uFog: { value: o.fog ?? 0.006 },
  };
}

function skyMat(ctx, s, u) {
  return new THREE.ShaderMaterial({
    uniforms: uniforms(ctx, s, u), vertexShader: VERT, side: THREE.DoubleSide, depthWrite: false,
    fragmentShader: COMMON + `
      void main(){
        vec3 c = skyCol(vW);
        float sd = length(vW.xy - vec2(38.0, uSunY)), day = 1.0 - uNight;
        c += vec3(1.0, 0.7, 0.4) * exp(-sd * 0.03) * (0.25 + uDusk) * day;
        c += mix(vec3(1.2, 1.15, 1.0), vec3(1.6, 0.9, 0.45), uDusk) * smoothstep(6.5, 5.5, sd) * day * step(-6.0, uSunY);
        float st = step(0.996, h2(floor(vW.xy * 0.6))) * smoothstep(10.0, 60.0, vW.y);
        c += vec3(0.8, 0.85, 1.0) * st * uNight;
        if (vW.y < -10.0) c = mix(c, hazeCol() * 1.15, smoothstep(-10.0, -40.0, vW.y));
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
}

// stepped limestone cliff with grass ledges, hanging gardens, white villas and thin falls
const CLIFF = /* glsl */`
vec3 cliff(float u, float y, out float keep){
  keep = 1.0;
  float roof = mix(-8.0, 14.0, vn(vec2(u * 0.02, uLayer * 5.0))) + uLayer * 20.0 + 5.0 * vn(vec2(u * 0.11, 3.0)) + uRoof;
  if (y > roof) { keep = 0.0; return vec3(0.0); }
  float H = 7.5 + uLayer * 4.0, ys = y + 300.0 + 5.0 * vn(vec2(u * 0.04, 1.0)), band = floor(ys / H), fy = fract(ys / H);
  float n = uNight, edge = 0.72 + 0.08 * vn(vec2(u * 0.4, band));
  vec3 rock = vec3(0.58, 0.47, 0.34) * (0.82 + 0.3 * vn(vec2(u * 0.3, y * 0.9))) * (0.55 + 0.45 * fy);
  rock *= 0.9 + 0.12 * step(0.5, fract(y * 0.8 + vn(vec2(u * 0.2, band)) * 2.0));
  vec3 col = rock;
  float tree = edge - 0.22 * vn(vec2(u * 0.7, band * 3.1)) * step(0.35, vn(vec2(u * 0.15, band)));
  if (fy > tree) col = mix(vec3(0.12, 0.28, 0.08), vec3(0.3, 0.5, 0.14), vn(vec2(u * 1.4, y * 1.4))) * (fy > edge ? 1.1 : 0.8);
  float vine = step(0.58, vn(vec2(u * 0.9, band * 7.0))) * step(edge - 0.55 * vn(vec2(u * 2.3, band)), fy) * step(fy, edge);
  col = mix(col, vec3(0.14, 0.27, 0.11) * (0.8 + 0.4 * vn(vec2(u * 4.0, y * 3.0))), vine * 0.9);
  vec2 vc = vec2(floor(u / 7.0), band); float vh = h2(vc + 5.0), vx = fract(u / 7.0);
  float villa = step(0.9, vh) * step(0.3, vx) * step(vx, 0.7) * step(edge - 0.26, fy) * step(fy, edge + 0.04);
  float win = villa * step(0.55, fract(vx * 7.0 + 0.2)) * step(edge - 0.2, fy) * step(fy, edge - 0.11);
  col = mix(col, vec3(0.93, 0.9, 0.84) * (0.75 + 0.25 * fy), villa);
  col = mix(col, vec3(0.2, 0.24, 0.28), win * (1.0 - n));
  col = col * mix(vec3(1.0), vec3(1.15, 0.82, 0.6), uDusk * 0.8);
  col = mix(col, col * vec3(0.06, 0.08, 0.13), n);
  col += vec3(1.0, 0.72, 0.4) * win * n * 1.4;
  float lamp = step(0.93, h2(vec2(floor(u / 2.5), band + 11.0))) * smoothstep(0.03, 0.0, abs(fy - edge - 0.03)) * smoothstep(0.35, 0.1, abs(fract(u / 2.5) - 0.5));
  col += vec3(1.0, 0.75, 0.45) * lamp * n * 1.6;
  float fc = floor(u / 11.0), fx = abs(fract(u / 11.0) - 0.5);
  if (h1(fc + uLayer * 7.0) > 0.86 && fx < 0.03 + 0.02 * uLayer) {
    float s = vn(vec2(u * 6.0, y * 0.5 + uTime * 3.0));
    col = mix(col, vec3(0.92, 0.95, 0.96) * mix(1.0, 0.12, n), 0.55 + 0.4 * s);
  }
  return col;
}
`;

function cliffMat(ctx, s, u, o) {
  return new THREE.ShaderMaterial({
    uniforms: { ...uniforms(ctx, s, u, o), uAxis: { value: o.axis || 0 } }, vertexShader: VERT,
    fragmentShader: COMMON + CLIFF + `uniform float uAxis, uFog;
      void main(){
        float keep; vec3 col = cliff(uAxis < 0.5 ? vW.x : vW.z, vW.y, keep);
        if (keep < 0.5) discard;
        float d = distance(cameraPosition, vW);
        col = mix(col, hazeCol(), clamp(1.0 - exp(-d * uFog) + smoothstep(-30.0, -85.0, vW.y) * 0.3, 0.0, 0.9));
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
}

// gilded glass towers: sunset in the panes by evening, warm windows at night
const TOWER = /* glsl */`
vec3 tower(float u, float y, out float keep){
  keep = 1.0;
  float bw = 16.0 + uLayer * 8.0, bi = floor(u / bw), bu = fract(u / bw), hb = h1(bi + uLayer * 17.0);
  float roof = mix(-42.0, 4.0, hb * hb) + uLayer * 34.0 + uRoof;
  float gap = 0.18 + 0.3 * h1(bi + 3.1);
  if (bu < gap || y > roof) { keep = 0.0; return vec3(0.0); }
  float n = uNight, tk = h1(bi + 71.0);
  vec3 tint = tk < 0.35 ? vec3(0.62, 0.48, 0.24) : tk < 0.6 ? vec3(0.78, 0.72, 0.6) : tk < 0.8 ? vec3(0.3, 0.36, 0.44) : vec3(0.5, 0.34, 0.2);
  vec2 cs = vec2(1.0, 2.6), cid = floor(vec2(u, y) / cs), cf = fract(vec2(u, y) / cs);
  float pane = step(0.08, cf.x) * step(cf.x, 0.92) * step(0.12, cf.y) * step(cf.y, 0.84);
  vec3 sky = skyCol(vec3(0.0, y * 0.6 + 40.0, 0.0));
  vec3 day = mix(tint * 0.5, mix(tint, sky, 0.45) * (0.75 + 0.35 * h2(cid + 9.0)), pane);
  day += vec3(1.0, 0.7, 0.4) * uDusk * pane * (0.35 + 0.5 * smoothstep(-20.0, 30.0, y)) * (0.6 + 0.4 * h2(cid));
  day *= 0.7 + 0.45 * h1(bi + 83.0);
  day = pow(max(day, 0.0), vec3(1.35)) * 1.2;
  float r = h2(cid + bi * 5.0), lit = step(r, mix(0.08, 0.38, n));
  vec3 nite = tint * 0.06 + vec3(1.0, 0.78, 0.48) * lit * pane * (0.4 + 0.5 * h2(cid + 3.0));
  vec3 col = mix(day, nite, n);
  float crown = smoothstep(1.4, 0.0, abs(y - roof + 1.0));
  col = mix(col, vec3(1.0, 0.78, 0.35) * mix(1.1, 1.8, n), crown * 0.85);
  if (abs(bu - gap - 0.01) < 0.008) col += vec3(1.0, 0.75, 0.35) * (0.15 + 0.9 * n);
  return col;
}
`;

function towerMat(ctx, s, u, o) {
  return new THREE.ShaderMaterial({
    uniforms: { ...uniforms(ctx, s, u, o), uAxis: { value: o.axis || 0 } }, vertexShader: VERT,
    fragmentShader: COMMON + TOWER + `uniform float uAxis, uFog;
      void main(){
        float keep; vec3 col = tower(uAxis < 0.5 ? vW.x : vW.z, vW.y, keep);
        if (keep < 0.5) discard;
        float d = distance(cameraPosition, vW);
        col = mix(col, hazeCol(), clamp(1.0 - exp(-d * uFog) + smoothstep(-40.0, -90.0, vW.y) * 0.3, 0.0, 0.85));
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
}

// the gold plaza seen from the penthouse: marble rings, gold inlay, the fountain pool, people and cars
function plazaMat(ctx, s, u, cx, cz) {
  return new THREE.ShaderMaterial({
    uniforms: { ...uniforms(ctx, s, u), uC: { value: new THREE.Vector2(cx, cz) } }, vertexShader: VERT,
    fragmentShader: COMMON + `uniform vec2 uC;
      void main(){
        vec2 p = vW.xz - uC; float r = length(p), a = atan(p.y, p.x), n = uNight;
        vec3 col = vec3(0.86, 0.8, 0.7) * (0.9 + 0.12 * vn(p * 0.4));
        vec2 tl = abs(fract(p / 3.0) - 0.5);
        col *= 1.0 - 0.12 * step(0.46, max(tl.x, tl.y));
        float gold = 0.0;
        for (int i = 1; i <= 3; i++) gold = max(gold, smoothstep(0.45, 0.15, abs(r - float(i) * 12.5)));
        gold = max(gold, smoothstep(0.08, 0.0, abs(fract(a / 0.5236 + 0.5) - 0.5) * r * 0.1) * step(12.5, r) * step(r, 37.5));
        col = mix(col, vec3(0.95, 0.72, 0.3), gold);
        float pool = smoothstep(10.6, 10.2, r);
        vec3 water = vec3(0.1, 0.32, 0.4) + vec3(0.9) * step(0.985, vn(p * 3.0 + uTime * 0.6)) * 0.5;
        col = mix(col, water, pool);
        col = mix(col, vec3(1.0, 0.8, 0.35), smoothstep(0.5, 0.2, abs(r - 10.8)));
        float pl = step(40.0, r) * step(r, 45.0);
        col = mix(col, vec3(0.2, 0.36, 0.16) * (0.7 + 0.6 * vn(p * 0.8)), pl);
        float road = step(45.0, r) * step(r, 58.0);
        col = mix(col, vec3(0.16, 0.16, 0.17), road);
        col = mix(col, vec3(0.6, 0.55, 0.4), road * smoothstep(0.12, 0.0, abs(r - 51.5)) * step(0.5, fract(a * 20.0)));
        col = mix(col, vec3(0.3, 0.28, 0.26) * (0.8 + 0.4 * h2(floor(p / 18.0))), step(58.0, r));
        vec2 pc = floor(p / 1.6), pf = fract(p / 1.6);
        float who = step(0.93, h2(pc)) * step(length(pf - 0.5 - 0.3 * vec2(sin(uTime * 0.3 + h2(pc) * 9.0), cos(uTime * 0.25 + h2(pc + 1.0) * 9.0))), 0.18) * step(11.5, r) * step(r, 40.0);
        col = mix(col, vec3(0.14, 0.12, 0.12), who * 0.85);
        col *= mix(vec3(1.0), vec3(1.2, 0.72, 0.42), uDusk);
        col = mix(col, col * vec3(0.05, 0.06, 0.1), n);
        col += vec3(1.0, 0.72, 0.32) * gold * n * 0.9 + vec3(0.2, 0.7, 0.9) * pool * n * 0.35;
        float lampR = abs(r - 30.0), lampA = abs(fract(a / 0.3491) - 0.5) * r * 0.35;
        col += vec3(1.0, 0.75, 0.45) * smoothstep(2.6, 0.0, length(vec2(lampR, lampA))) * n * 0.9;
        float lane = abs(abs(r - 51.5) - 2.5), sa = a * r / 7.0 + uTime * 0.5 * sign(r - 51.5) + h2(vec2(floor(a * r / 7.0), 3.0));
        float car = step(0.82, fract(sa)) * step(0.5, h2(vec2(floor(sa), step(51.5, r)))) * smoothstep(0.9, 0.5, lane) * road;
        col = mix(col, vec3(0.5, 0.5, 0.55), car * (1.0 - n) * 0.7);
        col += mix(vec3(1.0, 0.25, 0.15), vec3(1.0, 0.9, 0.7), step(51.5, r)) * car * 1.2 * n;
        float d = distance(cameraPosition, vW);
        col = mix(col, hazeCol(), clamp(1.0 - exp(-d * 0.003), 0.0, 0.8));
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
}

function plane(ctx, mat, w, h, x, y, z, ry = 0, rx = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.position.set(x, y, z); m.rotation.set(rx, ry, 0, 'YXZ'); m.frustumCulled = false;
  ctx.scene.add(m);
  return m;
}

// the valley floor under the loft: forest, meadows and a river catching the sky
function valleyMat(ctx, s, u) {
  return new THREE.ShaderMaterial({
    uniforms: uniforms(ctx, s, u), vertexShader: VERT,
    fragmentShader: COMMON + `
      void main(){
        vec2 p = vW.xz; float n = uNight;
        float f = vn(p * 0.05) * 0.6 + vn(p * 0.2) * 0.4;
        vec3 col = mix(vec3(0.1, 0.22, 0.08), vec3(0.36, 0.5, 0.2), smoothstep(0.45, 0.75, f));
        col *= 0.75 + 0.35 * vn(p * 0.9);
        float rv = abs(p.x - 30.0 * sin(p.y * 0.018) - 10.0);
        float river = smoothstep(5.0, 3.5, rv);
        col = mix(col, skyCol(vec3(0.0, 40.0, 0.0)) * 0.8 + vec3(0.05, 0.1, 0.12), river);
        col *= mix(vec3(1.0), vec3(1.15, 0.8, 0.55), uDusk);
        col = mix(col, col * vec3(0.05, 0.07, 0.12), n);
        col += vec3(1.0, 0.7, 0.4) * step(0.995, h2(floor(p * 0.5))) * step(river, 0.1) * n;
        float d = distance(cameraPosition, vW);
        col = mix(col, hazeCol(), clamp(1.0 - exp(-d * 0.0042), 0.0, 0.8));
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
}

function terracesView(ctx, s, u) {
  const { RX, RZ } = s, [, w1] = s.win, { batch, M } = ctx, movers = [];
  plane(ctx, skyMat(ctx, s, u), 520, 320, 0, 50, -RZ - 220);
  plane(ctx, cliffMat(ctx, s, u, { layer: 1, seed: 4, fog: 0.0024 }), 480, 200, 0, -30, -RZ - 170);
  plane(ctx, cliffMat(ctx, s, u, { layer: 0, seed: 2, fog: 0.003 }), 320, 160, -40, -50, -RZ - 75);
  plane(ctx, cliffMat(ctx, s, u, { layer: 0, seed: 9, axis: 1, fog: 0.004, roof: 40 }), 140, 170, RX + 3, -25, -RZ - 68, -Math.PI / 2);
  plane(ctx, cliffMat(ctx, s, u, { layer: 0.4, seed: 6, axis: 1, fog: 0.0045, roof: 8 }), 140, 160, -RX - 40, -40, -RZ - 70, Math.PI / 2);
  plane(ctx, valleyMat(ctx, s, u), 500, 400, 0, -88, -RZ - 140, 0, -Math.PI / 2);
  // the falls: a sheet off the cliff lip, broken on a mossy ledge beside the balcony, then the long drop
  const fx = w1 + 1.9, fz = -RZ - 3.6;
  batch.put(box(4.6, 1.4, 3.2), M.stone, V(fx + 0.2, -1.9, fz - 0.5), 0.1, null, { cast: false, color: C(0.5, 0.45, 0.36) });
  batch.put(box(4.8, 0.3, 3.0), M.foliage, V(fx + 0.2, -1.15, fz - 0.6), 0.1, null, { cast: false, color: C(0.3, 0.48, 0.2) });
  const upper = createWaterfall(ctx, { width: 3.4, height: 36, lip: 1.1, segsY: 18, bright: 1.0 });
  upper.position.set(fx, 34.5, fz - 1.6); ctx.scene.add(upper);
  const lower = createWaterfall(ctx, { width: 4.0, height: 70, lip: 0.6, segsY: 16, bright: 0.95 });
  lower.position.set(fx + 0.1, -1.0, fz + 0.9); ctx.scene.add(lower);
  for (const f of [upper, lower]) f.frustumCulled = false;
  const mist = createMist(ctx, { x: fx, y: -1.2, z: fz + 0.6, w: 4.2, d: 3, count: 70, size: 4 });
  ctx.scene.add(mist);
  const falls = [upper, lower];
  return { movers, onClock: (n, d) => { for (const f of falls) f.material.uniforms.uBright.value = (1 - 0.78 * n) * (1 - 0.15 * d); mist.visible = n < 0.85; } };
}

function aurumView(ctx, s, u) {
  const { RX, RZ } = s, movers = [], Y = -62, cz = -RZ - 100;
  plane(ctx, skyMat(ctx, s, u), 700, 420, 0, 70, -RZ - 260);
  plane(ctx, plazaMat(ctx, s, u, 0, cz), 520, 420, 0, Y, cz + 40, 0, -Math.PI / 2);
  plane(ctx, towerMat(ctx, s, u, { layer: 1, seed: 3, fog: 0.0017 }), 640, 240, 0, 0, -RZ - 230);
  plane(ctx, towerMat(ctx, s, u, { layer: 0, seed: 5, fog: 0.0022 }), 220, 160, 0, -20, -RZ - 150);
  for (const sx of [-1, 1]) {
    plane(ctx, towerMat(ctx, s, u, { layer: 0, seed: 7 + sx, axis: 1, fog: 0.003, roof: 10 }), 180, 160, sx * 78, -10, -RZ - 110, -sx * Math.PI / 2);
    plane(ctx, towerMat(ctx, s, u, { layer: 0.5, seed: 12 + sx, axis: 1, fog: 0.003, roof: 30 }), 60, 200, sx * (RX + 16), 0, -RZ - 30, -sx * Math.PI / 2);
  }
  const st = statue(), sc = 0.14;
  const stone = new THREE.MeshStandardMaterial({ color: 0xcfc6b4, roughness: 0.7, emissive: 0x6a6258, fog: false });
  const figM = new THREE.MeshStandardMaterial({ color: 0xf4e6c4, roughness: 0.4, metalness: 0.35, emissive: 0x3a2408, emissiveIntensity: 0.4, fog: false });
  const ped = new THREE.Mesh(st.ped, stone), fig = new THREE.Mesh(st.figure, figM);
  ped.scale.setScalar(sc); fig.scale.setScalar(sc);
  ped.position.set(0, Y, cz); fig.position.set(0, Y + 70 * sc, cz);
  ctx.scene.add(ped, fig);
  const pods = new THREE.InstancedMesh(new THREE.BoxGeometry(1.4, 0.4, 0.7), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), 6);
  const R = rng(19), lanes = [], mtx = new THREE.Matrix4();
  for (let i = 0; i < 6; i++) { lanes.push({ y: -30 + R() * 34, z: -RZ - 25 - R() * 60, v: (R() < 0.5 ? -1 : 1) * (6 + R() * 8), x0: R() * 200 }); pods.setColorAt(i, C(1.6, 1.15, 0.6)); }
  pods.frustumCulled = false; ctx.scene.add(pods);
  movers.push((t) => {
    lanes.forEach((L, i) => { mtx.makeTranslation(((L.x0 + t * L.v) % 200 + 200) % 200 - 100, L.y + Math.sin(t * 0.6 + i) * 0.4, L.z); pods.setMatrixAt(i, mtx); });
    pods.instanceMatrix.needsUpdate = true;
  });
  return { movers, onClock: (n, d) => {
    figM.emissive.setRGB(0.62 + 0.25 * d, 0.5 + 0.02 * d, 0.32 - 0.12 * d); figM.emissiveIntensity = (1 - n) * 0.75 + n * 0.3;
    stone.emissiveIntensity = (1 - n) * (0.8 - 0.2 * d) + n * 0.12;
  } };
}

export function buildVistaView(ctx, s, u) {
  return s.view === 'aurum' ? aurumView(ctx, s, u) : terracesView(ctx, s, u);
}

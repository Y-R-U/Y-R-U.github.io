import * as THREE from 'three';
import { box, cyl } from './geo.js';
import { rng } from './textures.js';
import { createWaterfall, createMist } from './water.js';
import { statue } from './skyline.js';
import { shuttle, shuttleMaterials } from './p4_props.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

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
float hh(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vh(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hh(i), hh(i + vec2(1, 0)), f.x), mix(hh(i + vec2(0, 1)), hh(i + vec2(1, 1)), f.x), f.y); }
// day air is clearer than night: distance haze runs at about half strength in full daylight (S14: views read pale)
float hzAmt(float k){ return k * mix(0.5, 1.0, max(uNight, uDusk * 0.7)); }
// daylight colour pop for distant view layers: a touch more saturation and a deeper mid-tone (the post grade lifts them)
vec3 dayPop(vec3 c){ float k = (1.0 - uNight) * (1.0 - 0.6 * uDusk), l = dot(c, vec3(0.299, 0.587, 0.114));
  return pow(max(mix(vec3(l), c, 1.0 + 0.3 * k), 0.0), vec3(1.0 + 0.3 * k)); }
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
        col = dayPop(mix(col, hazeCol(), hzAmt(clamp(1.0 - exp(-d * uFog) + smoothstep(-30.0, -85.0, vW.y) * 0.3, 0.0, 0.9))));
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
        col = dayPop(mix(col, hazeCol(), hzAmt(clamp(1.0 - exp(-d * uFog) + smoothstep(-40.0, -90.0, vW.y) * 0.3, 0.0, 0.85))));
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
        col = dayPop(mix(col, hazeCol(), hzAmt(clamp(1.0 - exp(-d * 0.003), 0.0, 0.8))));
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
        col = dayPop(mix(col, hazeCol(), hzAmt(clamp(1.0 - exp(-d * 0.003), 0.0, 0.75))));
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
  const fx = w1 - 0.9, fz = -RZ - 3.8;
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

// tier 6: the port from Launch Tower 9 — sea to the horizon, the quay and container yard far below with AGVs running the
// cargo lanes, cranes on the quay, and a shuttle pad on the breakwater (launches every ~50 s: smoke by day, a glow by night)
function seaMat(ctx, s, u) {
  return new THREE.ShaderMaterial({
    uniforms: uniforms(ctx, s, u), vertexShader: VERT,
    fragmentShader: COMMON + `
      void main(){
        vec2 p = vW.xz; float n = uNight;
        float w = vn(p * vec2(0.05, 0.12) + vec2(uTime * 0.05, 0.0)) * 0.6 + vn(p * vec2(0.18, 0.4) - vec2(0.0, uTime * 0.1)) * 0.4;
        float far = smoothstep(-80.0, -700.0, p.y);
        vec3 col = mix(vec3(0.05, 0.2, 0.32), mix(vec3(0.3, 0.45, 0.6), vec3(0.75, 0.48, 0.38), uDusk), far * 0.7);
        col *= 0.85 + 0.3 * w;
        float glint = pow(max(0.0, 1.0 - abs(p.x - 38.0 + (p.y + 300.0) * 0.06) / (18.0 + 40.0 * far)), 3.0) * step(0.55, w) * (1.0 - n);
        col += mix(vec3(1.0, 0.95, 0.8), vec3(1.4, 0.7, 0.3), uDusk) * glint * (0.5 + uDusk);
        col *= mix(vec3(1.0), vec3(1.15, 0.78, 0.6), uDusk * 0.7);
        col = mix(col, vec3(0.012, 0.02, 0.04), n * 0.9);
        col += vec3(1.0, 0.7, 0.4) * step(0.997, h2(floor(p * vec2(0.3, 0.1)))) * n * (0.5 + 0.5 * w);
        float d = distance(cameraPosition, vW);
        col = dayPop(mix(col, hazeCol(), hzAmt(clamp(1.0 - exp(-d * 0.0011), 0.0, 0.7))));
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
}
function yardMat(ctx, s, u) {
  return new THREE.ShaderMaterial({
    uniforms: uniforms(ctx, s, u), vertexShader: VERT,
    fragmentShader: COMMON + `
      void main(){
        vec2 p = vW.xz; float n = uNight;
        vec3 col = vec3(0.42, 0.41, 0.4) * (0.85 + 0.2 * vn(p * 0.3));
        float row = floor(p.y / 14.0), fy = fract(p.y / 14.0);
        float lane = step(0.62, fy);
        vec2 cc = floor(vec2(p.x / 6.4, p.y / 2.6)), cf = fract(vec2(p.x / 6.4, p.y / 2.6));
        float stack = (1.0 - lane) * step(0.18, h2(vec2(floor(p.x / 26.0), row))) * step(0.06, cf.x) * step(0.1, cf.y);
        vec3 box = vec3(0.0);
        float k = h2(cc);
        box = k < 0.25 ? vec3(0.72, 0.2, 0.12) : k < 0.45 ? vec3(0.12, 0.34, 0.55) : k < 0.6 ? vec3(0.82, 0.6, 0.16) : k < 0.75 ? vec3(0.2, 0.45, 0.3) : k < 0.88 ? vec3(0.75, 0.73, 0.7) : vec3(0.3, 0.3, 0.32);
        box = mix(box, vec3(0.45, 0.44, 0.42), 0.35) * (0.62 + 0.3 * h2(cc + 4.0));
        col = mix(col, box, stack);
        float edge = lane * (smoothstep(0.03, 0.0, abs(fy - 0.64)) + smoothstep(0.03, 0.0, abs(fy - 0.98)));
        col = mix(col, vec3(0.95, 0.78, 0.2), edge * 0.8);
        float dir = mod(row, 2.0) * 2.0 - 1.0, sx = p.x / 9.0 + uTime * 0.9 * dir + h2(vec2(row, 2.0)) * 5.0;
        float agv = lane * step(0.7, fract(sx)) * step(0.45, h2(vec2(floor(sx), row))) * smoothstep(0.1, 0.0, abs(fy - 0.81) - 0.06);
        col = mix(col, vec3(0.9, 0.62, 0.15), agv * (1.0 - n));
        col *= mix(vec3(1.0), vec3(1.2, 0.75, 0.48), uDusk);
        col = mix(col, col * vec3(0.05, 0.055, 0.08), n);
        float pool = smoothstep(16.0, 0.0, length(vec2(mod(p.x, 48.0) - 24.0, mod(p.y, 42.0) - 21.0)));
        col += vec3(1.0, 0.62, 0.3) * pool * n * 0.28;
        col += vec3(1.0, 0.55, 0.1) * agv * n * 2.2 + vec3(1.0, 0.85, 0.4) * edge * n * 0.25;
        float d = distance(cameraPosition, vW);
        col = dayPop(mix(col, hazeCol(), hzAmt(clamp(1.0 - exp(-d * 0.0045), 0.0, 0.8))));
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
}
function plumeMat() {
  return new THREE.ShaderMaterial({
    uniforms: { uNight: { value: 0 }, uDusk: { value: 0 } }, transparent: true, depthWrite: false,
    vertexShader: `attribute float aSize, aA; varying float vA; void main(){ vA = aA; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = aSize * 900.0 / -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uNight, uDusk; varying float vA;
      void main(){ vec2 c = gl_PointCoord - 0.5; float r = length(c); if (r > 0.5) discard; float a = pow(smoothstep(0.5, 0.0, r), 1.6) * vA;
        vec3 smoke = mix(vec3(0.95, 0.93, 0.9), vec3(1.0, 0.72, 0.55), uDusk * 0.8);
        vec3 glow = vec3(1.0, 0.55, 0.2) * 1.6;
        gl_FragColor = vec4(mix(smoke, glow, uNight), a * mix(0.6, 0.32, uNight)); }`,
  });
}
// far solids (cranes, ships, spires) shaded in-shader so the dark interior fog never swallows them
function solids(ctx, s, u, parts, fog = 0.0016) {
  const geos = parts.map(([g, c]) => {
    const n = g.index ? g.toNonIndexed() : g, k = n.attributes.position.count, col = new Float32Array(k * 3);
    for (let i = 0; i < k; i++) col.set([c.r, c.g, c.b], i * 3);
    n.setAttribute('color', new THREE.BufferAttribute(col, 3)); n.deleteAttribute('uv');
    return n;
  });
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...uniforms(ctx, s, u), uFog: { value: fog } },
    vertexShader: 'attribute vec3 color; varying vec3 vW, vN, vC; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vC = color; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: COMMON + `uniform float uFog; varying vec3 vN, vC;
      void main(){
        float l = max(dot(vN, normalize(vec3(0.35, 0.75, 0.55))), 0.0), rim = max(dot(vN, normalize(vec3(0.6, 0.2, -0.8))), 0.0);
        vec3 col = vC * (0.42 + 0.7 * l) + vC * vec3(1.0, 0.6, 0.35) * rim * uDusk * 0.9;
        col *= mix(vec3(1.0), vec3(1.1, 0.78, 0.6), uDusk * 0.6);
        col = mix(col, vC * vec3(0.05, 0.06, 0.1) + vec3(0.02, 0.025, 0.04), uNight);
        float d = distance(cameraPosition, vW);
        col = dayPop(mix(col, hazeCol(), hzAmt(clamp(1.0 - exp(-d * uFog), 0.0, 0.85))));
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const m = new THREE.Mesh(mergeGeometries(geos, false), mat); m.frustumCulled = false; ctx.scene.add(m);
  return m;
}

function portsideView(ctx, s, u) {
  const { RX, RZ } = s, { batch, M, scene } = ctx, movers = [], Y = -46;
  plane(ctx, starSkyMat(ctx, s, u, { planet: 0.6, stars: 0.35, sunX: 60 }), 2400, 700, 0, 150, -RZ - 700);
  plane(ctx, seaMat(ctx, s, u), 2600, 1100, 0, Y - 1, -RZ - 700, 0, -Math.PI / 2);
  plane(ctx, yardMat(ctx, s, u), 460, 200, 0, Y, -RZ - 95, 0, -Math.PI / 2);
  plane(ctx, towerMat(ctx, s, u, { layer: 0, seed: 21, axis: 1, fog: 0.003, roof: 8 }), 260, 170, -RX - 46, -10, -RZ - 80, Math.PI / 2);
  plane(ctx, towerMat(ctx, s, u, { layer: 0.3, seed: 24, axis: 1, fog: 0.003, roof: -4 }), 260, 170, RX + 52, -10, -RZ - 70, -Math.PI / 2);
  const parts = [], qz = -RZ - 196, R = rng(41);
  const add = (g, c) => parts.push([g, c]);
  add(box(520, 8, 12, 0, Y - 3, qz + 6), C(0.5, 0.48, 0.46));
  for (const [x, c] of [[-150, C(0.86, 0.84, 0.8)], [-92, C(0.78, 0.24, 0.14)], [-34, C(0.86, 0.84, 0.8)], [24, C(0.78, 0.24, 0.14)], [82, C(0.86, 0.84, 0.8)]]) {
    const H = 48, top = Y + H;
    for (const lx of [-8, 8]) for (const lz of [qz + 6, qz - 8]) add(box(1.6, H, 1.6, x + lx, Y + H / 2, lz), c);
    for (const lz of [qz + 6, qz - 8]) add(box(18, 2.4, 2.4, x, top, lz), c);
    for (const lx of [-8, 8]) add(box(2.4, 2.4, 16, x + lx, top, qz - 1), c);
    add(box(2.8, 2.6, 78, x, top + 2.4, qz - 22), c);
    add(box(5, 3.4, 6, x, top - 1.2, qz - 10), C(0.25, 0.26, 0.3));
    for (const sd of [-1, 1]) { const g = box(0.6, 0.6, 30); g.rotateX(-0.5); g.translate(x + sd * 1.0, top + 9, qz - 6); add(g, c); }
    add(box(1.6, 14, 1.6, x, top + 8, qz + 2), c);
    batch.put(new THREE.SphereGeometry(0.9, 6, 4), M.warmGlow, V(x, top + 15.5, qz + 2), 0, null, { cast: false, color: C(2.2, 0.2, 0.08) });
  }
  for (const [x, z, l, r] of [[-70, -RZ - 236, 140, 0.02], [70, -RZ - 232, 120, -0.03], [-260, -RZ - 520, 180, 0.08], [230, -RZ - 600, 200, -0.06]]) {
    const cs = Math.cos(r), sn = Math.sin(r), at = (dx, dz) => [x + dx * cs + dz * sn, z - dx * sn + dz * cs];
    add(box(l, 11, l * 0.15, x, Y + 1.5, z, r), C(0.16, 0.2, 0.26));
    add(box(l, 1.2, l * 0.152, x, Y + 7.5, z, r), C(0.7, 0.18, 0.12));
    const [bx, bz] = at(-l * 0.42, 0); add(box(l * 0.1, 14, l * 0.13, bx, Y + 14, bz, r), C(0.92, 0.9, 0.86));
    for (let k = 0; k < 8; k++) { const [cx, cz] = at((k - 3) * l * 0.1, 0); add(box(l * 0.09, 4 + R() * 6, l * 0.13, cx, Y + 10, cz, r), new THREE.Color().setHSL([0.02, 0.58, 0.1, 0.33, 0][(R() * 5) | 0], 0.55, 0.42)); }
  }
  const P = V(70, Y + 3, -RZ - 330);
  add(box(420, 6, 18, 20, Y - 1, P.z), C(0.5, 0.49, 0.48));
  add(cyl(18, 19, 5, P.x, Y, P.z, 32), C(0.34, 0.35, 0.38));
  for (const [dx, dz] of [[-2.4, -2.4], [2.4, -2.4], [-2.4, 2.4], [2.4, 2.4]]) add(box(0.8, 56, 0.8, P.x + 26 + dx, Y + 31, P.z + dz), C(0.88, 0.86, 0.82));
  for (let y = Y + 10; y < Y + 58; y += 7) add(box(5.6, 0.6, 5.6, P.x + 26, y, P.z), C(0.88, 0.86, 0.82));
  add(box(14, 1.6, 2, P.x + 18, Y + 26, P.z), C(0.88, 0.86, 0.82));
  for (const [x, z] of [[P.x + 46, P.z - 6], [P.x + 46, P.z + 8]]) add(new THREE.CapsuleGeometry(4, 12, 6, 12).rotateZ(Math.PI / 2).translate(x, Y + 7, z), C(0.92, 0.92, 0.9));
  batch.put(new THREE.SphereGeometry(1.1, 6, 4), M.warmGlow, V(P.x + 26, Y + 60, P.z), 0, null, { cast: false, color: C(2.2, 0.2, 0.08) });
  for (let a = 0; a < 14; a++) { const t = a / 14 * Math.PI * 2; batch.put(new THREE.SphereGeometry(0.7, 6, 4), M.warmGlow, V(P.x + Math.sin(t) * 17.5, Y + 5.3, P.z + Math.cos(t) * 17.5), 0, null, { cast: false, color: C(1.8, 0.7, 0.25) }); }
  solids(ctx, s, u, parts);
  const mats = shuttleMaterials(), sh = shuttle(2.0, mats);
  for (const k of ['hull', 'dark', 'glass']) { mats[k].fog = false; mats[k].envMapIntensity = 0.6; }
  mats.hull.emissive = new THREE.Color(0.25, 0.24, 0.22);
  scene.add(sh);
  const flameM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.7, 0.4).multiplyScalar(4), transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const flame = new THREE.Mesh(new THREE.ConeGeometry(2.2, 16, 12, 1, true).translate(0, -8, 0), flameM);
  flame.rotation.x = -Math.PI / 2; flame.position.z = -18.2; sh.add(flame);
  const flare = new THREE.Mesh(new THREE.SphereGeometry(3.2, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.6, 0.3).multiplyScalar(3), transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  flare.position.z = -19; sh.add(flare);
  const N = 110, pos = new Float32Array(N * 3), size = new Float32Array(N), alpha = new Float32Array(N);
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setAttribute('aSize', new THREE.BufferAttribute(size, 1)); pg.setAttribute('aA', new THREE.BufferAttribute(alpha, 1));
  const pm = plumeMat(), plume = new THREE.Points(pg, pm); plume.frustumCulled = false; plume.renderOrder = 3; scene.add(plume);
  const puffs = Array.from({ length: N }, () => ({ x: 0, y: -999, z: 0, age: 99, s: 1 }));
  let head = 0, emit = 0;
  const CYC = 50, back = new THREE.Vector3();
  const path = (t) => {
    if (t < 28) return { p: V(P.x, Y + 9, P.z), pitch: -Math.PI / 2, yaw: 0.4, thr: t > 25 ? (t - 25) / 3 : 0 };
    const k = t - 28, up = k < 4 ? k * k * 1.0 : 16 + (k - 4) * (8 + (k - 4) * 2.6), side = Math.max(0, k - 3);
    return { p: V(P.x - side * side * 1.5, Y + 9 + up, P.z + side * side * 1.1), pitch: -Math.PI / 2 + Math.min(1.0, side * 0.07), yaw: 0.4 + Math.min(1.2, side * 0.08), thr: 1 };
  };
  movers.push((t, dt = 1 / 60) => {
    const c = (t % CYC + CYC) % CYC, st = path(c);
    sh.position.copy(st.p); sh.rotation.set(st.pitch, -Math.PI / 2 - st.yaw, 0, 'YXZ');
    flame.visible = flare.visible = st.thr > 0.02;
    flame.scale.set(0.7 + 0.3 * st.thr, (0.5 + st.thr) * (1 + Math.sin(t * 50) * 0.08), 1); flare.scale.setScalar(0.5 + st.thr * (0.8 + 0.6 * u.night.value));
    if (st.thr > 0.05 && (emit -= dt) <= 0) {
      emit = c < 34 ? 0.07 : 0.11;
      const q = puffs[head]; head = (head + 1) % N;
      back.set(0, 0, -20).applyEuler(sh.rotation).add(sh.position);
      Object.assign(q, { x: back.x, y: back.y, z: back.z, age: 0, s: c < 33 ? 11 : 9 });
    }
    let i = 0;
    for (const q of puffs) {
      q.age += dt;
      const life = Math.max(0, 1 - q.age / 18);
      pos[i * 3] = q.x + q.age * 1.2; pos[i * 3 + 1] = q.y + q.age * 0.4 - (q.y < Y + 30 ? 0 : 0); pos[i * 3 + 2] = q.z;
      size[i] = q.s * (1 + q.age * 0.45); alpha[i] = life * life * (q.y < Y + 20 ? 1 : 0.85);
      i++;
    }
    pg.attributes.position.needsUpdate = pg.attributes.aSize.needsUpdate = pg.attributes.aA.needsUpdate = true;
    const glow = st.thr * Math.max(0, 1 - Math.max(0, st.p.y - Y - 250) / 400);
    const sp = u.spill; if (sp?.userData.base != null) sp.intensity = sp.userData.base + glow * u.night.value * 10;
  });
  const pods = new THREE.InstancedMesh(new THREE.BoxGeometry(2.2, 0.6, 1.2), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), 8);
  const lanes = [], mtx = new THREE.Matrix4();
  for (let i = 0; i < 8; i++) { lanes.push({ y: -24 + R() * 34, z: -RZ - 50 - R() * 110, v: (i % 2 ? -1 : 1) * (8 + R() * 6), x0: R() * 300 }); pods.setColorAt(i, i % 3 ? C(1.6, 0.9, 0.4) : C(0.5, 1.1, 1.6)); }
  pods.frustumCulled = false; scene.add(pods);
  movers.push((t) => {
    lanes.forEach((L, i) => { mtx.makeTranslation(((L.x0 + t * L.v) % 300 + 300) % 300 - 150, L.y + Math.sin(t * 0.5 + i) * 0.5, L.z); pods.setMatrixAt(i, mtx); });
    pods.instanceMatrix.needsUpdate = true;
  });
  return { movers, onClock: (n, d) => { pm.uniforms.uNight.value = n; pm.uniforms.uDusk.value = d; flameM.opacity = 0.55 + 0.4 * n; mats.hull.emissive.setScalar(0.25 * (1 - n) + 0.03); } };
}

// tier 7: above the cloud sea from the Starwell spire — a deep sky, stars and the ringed planet by night
function starSkyMat(ctx, s, u, o = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { ...uniforms(ctx, s, u), uPlanet: { value: o.planet ?? 1 }, uStars: { value: o.stars ?? 1 }, uSunX: { value: o.sunX ?? -90 } }, vertexShader: VERT, side: THREE.DoubleSide, depthWrite: false,
    fragmentShader: COMMON + `
      uniform float uPlanet, uStars, uSunX;
      float fbm(vec2 p, int o){ float a = 0.5, t = 0.0, w = 0.0; for (int i = 0; i < 4; i++) { if (i >= o) break; t += a * vh(p); w += a; p = mat2(1.6, -1.2, 1.2, 1.6) * p + 11.7; a *= 0.5; } return t / w; }
      float star(vec2 q, float k, float r){ vec2 i = floor(q), f = fract(q) - 0.5 - 0.35 * (vec2(hh(i + 1.7), hh(i + 4.1)) - 0.5); return step(k, hh(i)) * smoothstep(r, 0.0, length(f)); }
      void main(){
        float t = clamp((vW.y + 10.0) / 170.0, 0.0, 1.0), n = uNight, d = uDusk, day = 1.0 - n;
        vec3 dayC = mix(vec3(0.62, 0.76, 0.95), vec3(0.06, 0.2, 0.58), pow(t, 0.6));
        vec3 duskC = mix(vec3(1.1, 0.5, 0.28), vec3(0.22, 0.16, 0.42), pow(t, 0.5));
        vec3 nightC = mix(vec3(0.05, 0.06, 0.14), vec3(0.003, 0.006, 0.02), pow(t, 0.5));
        vec3 c = mix(mix(dayC, duskC, d), nightC, n);
        float sd = length(vW.xy - vec2(uSunX, uSunY)); c += vec3(1.0, 0.7, 0.4) * exp(-sd * 0.025) * (0.3 + d) * day;
        c += mix(vec3(1.2, 1.15, 1.0), vec3(1.7, 0.9, 0.45), d) * smoothstep(7.0, 6.0, sd) * day * step(-6.0, uSunY);
        vec2 q = vW.xy * 0.5;
        // Milky Way: rotated-octave fbm (no value-noise grid), a wandering edge, a dark dust rift down the middle
        float off = vW.y - 0.45 * vW.x - 70.0;
        float band = exp(-pow((off + 22.0 * (vh(q * 0.018) - 0.5)) / 46.0, 2.0));
        float neb = 0.0, rift = 0.0, grain = 0.0;
        if (band * n * uStars > 0.01) {
          neb = fbm(q * 0.035, 4);
          rift = smoothstep(0.5, 0.68, fbm(q * 0.06 + 5.3, 3)) * exp(-pow((off + 6.0) / 16.0, 2.0));
          grain = fbm(q * 0.4 + 2.1, 2);
        }
        vec3 mw = vec3(0.25, 0.2, 0.42) * (0.35 + 1.1 * neb * neb) + vec3(0.12, 0.18, 0.3) * grain * 0.9;
        c += mw * band * (1.0 - 0.75 * rift) * n * 1.1 * uStars;
        float s1 = star(q * 0.9, 0.93 - band * 0.06, 0.12) * (0.4 + 0.6 * hh(floor(q * 0.9) + 7.0));
        float s2 = star(q * 0.35 + 3.0, 0.93, 0.07);
        float tw = 0.75 + 0.25 * sin(uTime * 2.0 + hh(floor(q * 0.9)) * 40.0);
        c += (vec3(0.8, 0.86, 1.0) * s1 + vec3(1.0, 0.92, 0.8) * s2 * 2.2) * tw * uStars * smoothstep(0.55, 1.0, n) * smoothstep(-5.0, 30.0, vW.y);
        vec2 pc = vW.xy - vec2(95.0, 150.0); float pr = length(pc);
        float planet = smoothstep(31.0, 30.0, pr);
        vec3 pcol = vec3(0.86, 0.72, 0.58) * (0.75 + 0.3 * sin(pc.y * 0.35 + vn(pc * 0.08) * 3.0)) * (0.25 + 0.85 * smoothstep(30.0, -20.0, pc.x + pc.y * 0.6));
        float rr = length(vec2(pc.x, (pc.y - pc.x * 0.28) * 3.2));
        float ring = smoothstep(2.5, 0.0, abs(rr - 50.0)) + 0.6 * smoothstep(2.0, 0.0, abs(rr - 43.0));
        float front = step(pc.y - pc.x * 0.28, 0.0);
        float vis = mix(0.3, 1.0, n) * uPlanet;
        c = mix(c, pcol * mix(0.7, 1.0, n), planet * vis);
        c += vec3(0.9, 0.82, 0.68) * ring * (1.0 - planet * (1.0 - front)) * 0.55 * vis;
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
}
function cloudMat(ctx, s, u) {
  return new THREE.ShaderMaterial({
    uniforms: uniforms(ctx, s, u), vertexShader: VERT,
    fragmentShader: COMMON + `
      void main(){
        vec2 p = vW.xz + vec2(uTime * 0.8, 0.0); float n = uNight, d = uDusk;
        float f = vn(p * 0.012) * 0.5 + vn(p * 0.035) * 0.3 + vn(p * 0.1) * 0.2;
        float hi = smoothstep(0.35, 0.8, f);
        vec3 lit = mix(vec3(1.0, 0.99, 0.97), vec3(1.25, 0.66, 0.42), d);
        vec3 shade = mix(vec3(0.58, 0.64, 0.76), vec3(0.5, 0.34, 0.48), d);
        vec3 col = mix(shade, lit, hi);
        vec3 moon = mix(vec3(0.1, 0.13, 0.22), vec3(0.34, 0.4, 0.56), hi);
        col = mix(col, moon, n);
        float far = smoothstep(-60.0, -900.0, vW.z);
        col = mix(col, mix(vec3(0.75, 0.84, 0.97), vec3(1.0, 0.62, 0.42), d) * (1.0 - n) + vec3(0.06, 0.07, 0.14) * n, far * 0.75);
        col += vec3(1.0, 0.72, 0.4) * step(0.9985, h2(floor(p * 0.08))) * n * (1.0 - hi) * 0.8;
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
}
function starwellView(ctx, s, u) {
  const { RZ } = s, { scene } = ctx, movers = [], Y = -36;
  plane(ctx, starSkyMat(ctx, s, u), 2600, 760, 0, 160, -RZ - 600);
  plane(ctx, cloudMat(ctx, s, u), 2600, 1400, 0, Y, -RZ - 700, 0, -Math.PI / 2);
  const parts = [], tips = [];
  for (const [x, z, h, r] of [[-170, -RZ - 300, 80, 6], [230, -RZ - 460, 104, 8], [-380, -RZ - 620, 70, 7], [70, -RZ - 760, 56, 5], [30, -RZ - 240, 96, 6.5]]) {
    parts.push([new THREE.CylinderGeometry(r * 0.18, r, h, 12).translate(x, Y - 10 + h / 2, z), C(0.78, 0.8, 0.86)]);
    parts.push([new THREE.CylinderGeometry(r * 1.4, r * 1.1, 2, 12).translate(x, Y - 10 + h * 0.62, z), C(0.85, 0.68, 0.36)]);
    tips.push(V(x, Y - 10 + h + 1, z));
  }
  solids(ctx, s, u, parts, 0.0009);
  const bl = new THREE.InstancedMesh(new THREE.SphereGeometry(1.4, 6, 4), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.0, 0.2, 0.1), fog: false }), tips.length);
  tips.forEach((p, i) => bl.setMatrixAt(i, new THREE.Matrix4().makeTranslation(p.x, p.y, p.z))); bl.frustumCulled = false; scene.add(bl);
  movers.push((t) => { bl.material.color.setRGB(2.0 * (0.25 + 0.75 * (Math.sin(t * 2.4) > 0.6)), 0.2, 0.1); });
  return { movers, onClock: () => {} };
}

export function buildVistaView(ctx, s, u) {
  return s.view === 'aurum' ? aurumView(ctx, s, u) : s.view === 'portside' ? portsideView(ctx, s, u) : s.view === 'starwell' ? starwellView(ctx, s, u) : terracesView(ctx, s, u);
}

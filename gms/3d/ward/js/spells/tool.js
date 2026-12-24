// The one tool: old steel, leather and bone once it is something, a lump of dark blue jelly before that. It becomes whatever is needed.
// A change is a line that runs along the thing (`uFront`): inwards it leaves jelly behind (jelly.js), the jelly flows into the next outline, outwards it leaves steel, wood and leather.
import * as THREE from 'three';
import { SHARED } from '../fx/glsl.js';
import { WORLD, WAVE_GLSL, LAMPS_GLSL, LAMP_UNIFORMS } from '../mobs/material.js';
import { formGeometry, FORM_NAMES } from './toolforms.js';
import { createJelly, outline, JELLY_GLSL, CHANGE, NEED, SHUT, OPEN } from './jelly.js';
export { FORM_NAMES } from './toolforms.js';
export { outline } from './jelly.js';

const VERT = /* glsl */`
uniform float uTier; uniform float uTime; uniform float uFront; uniform float uReach; uniform float uRipple;
attribute vec4 aInfo; attribute vec3 aRoot; attribute float aEdge;                       // material, tier, order, turn | middle of the part | worn edge
varying vec3 vN; varying vec3 vP; varying vec3 vO; varying vec3 vON; varying vec2 vI; varying vec3 vE;
void main() {
  float on = aInfo.y < 0.5 ? 1.0 : smoothstep(aInfo.y - 0.75, aInfo.y - 0.05, uTier); vec3 p = aRoot + (position - aRoot) * on; float d = (abs(p.y) + 0.9 * length(p.xz)) / uReach;
  p += normal * (0.0022 * smoothstep(uFront - 0.22, uFront, d) + uRipple * 0.0020 * sin(d * 34.0 - uTime * 30.0) * d);
  vec4 wp = modelMatrix * vec4(p, 1.0); vP = wp.xyz; vN = mat3(modelMatrix) * normal; vO = position; vON = normal; vI = vec2(aInfo.x, aEdge); vE = (cameraPosition - vP) * mat3(modelMatrix); gl_Position = projectionMatrix * viewMatrix * wp;
}`;
const FRAG = /* glsl */`
${WAVE_GLSL}
${LAMPS_GLSL}
${JELLY_GLSL}
uniform float uTime; uniform float uTier; uniform float uFlash; uniform float uGlint; uniform vec3 uRune; uniform vec4 uNear[2]; uniform vec3 uNearC[2];
varying vec3 vN; varying vec3 vP; varying vec3 vO; varying vec3 vON; varying vec2 vI; varying vec3 vE;
void main() {
  float dist = jlD(vO), cool = 0.0; if (uFront < 1.49) { if (dist > uFront) discard; cool = smoothstep(uFront - 0.34, uFront - 0.02, dist + 0.07 * vI.y); }
  vec3 V = normalize(cameraPosition - vP), N = normalize(vN), to; if (dot(N, V) < 0.0) N = -N;
  vec3 A = abs(vON); vec2 q = A.x > max(A.y, A.z) ? vO.zy : A.y > A.z ? vO.xz : vO.xy; float s = floor(vI.x + 0.5), fine_ = uTier / 4.0;
  float big = mbN(q * 46.0 + 3.0), mid = mbN(q * 170.0), fine = mbN(q * 620.0 + 9.0), run = mbN(vec2(q.x * 900.0, q.y * 34.0)), edge = 0.0; vec3 c, o, f0; float gloss = 20.0, metal = 0.0, soft = 0.35, bump = 0.0;
  if (s < 0.5) { float g = mbN(vec2(q.x * 420.0, q.y * 18.0)) * 0.65 + mbN(vec2(q.x * 1100.0, q.y * 40.0)) * 0.35; c = mix(vec3(0.050, 0.030, 0.019), vec3(0.160, 0.098, 0.058), g) * (0.72 + 0.5 * big); f0 = vec3(0.045); gloss = 26.0; bump = 0.20; }
  else if (s < 2.5) {
    bool iron = s > 1.5; edge = smoothstep(0.62, 0.90, vI.y + 0.32 * (mid - 0.5) + 0.12 * (fine - 0.5)); float pit = smoothstep(0.60, 0.80, mid * 0.6 + big * 0.5) * (1.0 - 0.75 * fine_), rust = smoothstep(0.42, 1.0, big * 0.8 + 0.45 * mid * mbN(q * 21.0)) * (0.55 - 0.47 * fine_);
    c = iron ? mix(vec3(0.075, 0.071, 0.070), vec3(0.20, 0.150, 0.092), 0.6 * smoothstep(1.5, 2.5, uTier)) : mix(vec3(0.115, 0.119, 0.127), vec3(0.235, 0.248, 0.270), fine_); c *= 0.72 + 0.34 * run + 0.20 * big;
    if (!iron) { float fold = smoothstep(0.25, 0.75, abs(fract(big * 2.2 + mid * 0.5 + q.y * 30.0) * 2.0 - 1.0)); c *= mix(1.0, 0.66 + 0.5 * fold, smoothstep(1.4, 3.0, uTier)); }
    c = mix(c, vec3(0.50, 0.51, 0.52), edge * (iron ? 0.30 : 0.80)); c = mix(c, vec3(0.080, 0.050, 0.034), rust * (1.0 - edge)); c *= 1.0 - 0.55 * pit * (1.0 - edge); metal = 1.0 - 0.6 * rust * (1.0 - edge); f0 = c; gloss = mix(iron ? 18.0 : 34.0, 90.0, max(edge * 0.6, fine_ * 0.5)); bump = 0.10 + 0.14 * pit; soft = 0.15; }
  else if (s < 3.5) { c = vec3(0.02); f0 = vec3(0.04); }
  else if (s < 4.5) { c = mix(vec3(0.060, 0.034, 0.022), vec3(0.150, 0.088, 0.054), mid * 0.6 + big * 0.5); c *= 0.62 + 0.55 * smoothstep(0.1, 0.9, fract(vO.y * 58.8 + atan(vON.z, vON.x) * 0.159)); f0 = vec3(0.05); gloss = 14.0; bump = 0.30; }
  else if (s < 5.5) { c = mix(vec3(0.23, 0.185, 0.125), vec3(0.42, 0.365, 0.275), mid * 0.4 + big * 0.7); c *= 1.0 - 0.55 * smoothstep(0.60, 0.72, mbN(vec2(q.x * 700.0, q.y * 90.0))); f0 = vec3(0.05); gloss = 30.0; bump = 0.12; }
  else if (s < 6.5) { c = mix(vec3(0.095, 0.070, 0.036), vec3(0.260, 0.200, 0.110), mbN(vec2(q.x * 260.0, q.y * 14.0))) * (0.7 + 0.6 * big); f0 = vec3(0.03); }
  else { float h = clamp((vO.y + 0.213) / 0.085, 0.0, 1.0), nv = max(0.0, dot(N, V)), f = 0.88 + 0.12 * sin(uTime * 11.0 + sin(uTime * 7.3) * 2.0); gl_FragColor = vec4(mix(vec3(1.5, 0.92, 0.42), vec3(1.25, 0.42, 0.08), h) * (0.35 + 1.0 * nv) * f * (1.0 - 0.8 * cool), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    return; }
  N = normalize(N + (vec3(fine, mid, run) - 0.5) * bump);
  vec3 L = mbLight(vP, N, soft, to), R = reflect(-V, N); to = normalize(to + vec3(0.0, 0.05, 0.0)); float nv = max(0.0, dot(N, V)), nl = max(0.0, dot(N, to) * 0.8 + 0.2), h = max(0.0, dot(N, normalize(V + to)));
  vec3 t2, key = mbLight(vP, to, 0.0, t2), F = f0 + (1.0 - f0) * pow(1.0 - nv, 5.0) * 0.5, sky = mbLight(vP, normalize(R + vec3(0.0, 0.15, 0.0)), 0.4, t2) * (0.45 + 0.55 * smoothstep(-0.35, 0.75, R.y + 0.22 * sin(R.x * 5.0 + vO.y * 7.0)));
  o = c * (1.0 - 0.80 * metal) * L + F * (sky * mix(0.30, 0.92, metal) + key * nl * (pow(h, gloss) * gloss * 0.050 + pow(h, 5.0) * 0.22 * metal));
  o += c * pow(1.0 - nv, 3.0) * vec3(0.32, 0.38, 0.46) * 0.7;
  for (int i = 0; i < 2; i++) if (uNear[i].w > 0.0) { vec3 d = uNear[i].xyz - vP; float r = length(d), a = uNear[i].w / (0.35 + r * r); d /= max(r, 1e-3); o += uNearC[i] * a * (c * max(0.0, dot(N, d) * 0.7 + 0.3) + F * pow(max(0.0, dot(R, d)), 10.0) * 2.0); }
  if (s > 2.5 && s < 3.5) { float beat = 0.80 + 0.20 * sin(uTime * 1.3 + vO.y * 9.0); o = uRune * (0.62 + 0.75 * fine_) * beat * (0.35 + 0.65 * nv) + uRune * uFlash * 0.8; }
  // what has just set is still wet and blue; when all is firm a dull light runs up it once
  if (cool > 0.0) o = mix(o, jlC(vP, N, V, vO, normalize(vE), uTime), cool) + F * key * pow(h, 40.0) * 2.0 * cool * (1.0 - cool);
  float gl = (dist - uGlint) / 0.10; o += (F * 0.9 + 0.012) * exp(-gl * gl) * (0.35 + 0.65 * nv) * (metal * 0.9 + 0.1) * key * 0.40;
  o += (F * 0.8 + 0.02) * uFlash * vec3(0.8, 0.9, 1.0);
  gl_FragColor = vec4(o, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const RUNE = ['#7fa0b4', '#86aac0', '#93b8cc', '#a6bfc6', '#cdbf9c'].map(h => new THREE.Color(h));

// [time share, pitch, yaw, roll, forward push] per key; `hit` is when the blow lands
const SWINGS = {
  chop:   { s: 0.52, hit: 0.46, k: [[0, 0, 0, 0, 0], [0.3, -1.05, 0.15, 0.1, -0.04], [0.46, 1.25, -0.1, -0.1, 0.12], [0.58, 1.1, -0.1, -0.1, 0.1], [1, 0, 0, 0, 0]] },
  slash:  { s: 0.44, hit: 0.42, k: [[0, 0, 0, 0, 0], [0.26, -0.3, 1.0, -1.0, -0.03], [0.52, 0.9, -1.1, -1.35, 0.14], [0.66, 0.8, -1.2, -1.3, 0.1], [1, 0, 0, 0, 0]] },
  smash:  { s: 0.66, hit: 0.5, k: [[0, 0, 0, 0, 0], [0.36, -1.5, 0, 0, -0.05], [0.5, 1.45, 0, 0, 0.1], [0.68, 1.32, 0, 0, 0.1], [1, 0, 0, 0, 0]] },
  thrust: { s: 0.38, hit: 0.4, k: [[0, 0, 0, 0, 0], [0.24, 1.15, 0, 0, -0.14], [0.42, 1.35, 0, 0, 0.34], [0.56, 1.3, 0, 0, 0.28], [1, 0, 0, 0, 0]] },
  sweep:  { s: 0.7, hit: 0.5, k: [[0, 0, 0, 0, 0], [0.25, -0.35, 0.5, 0.45, 0], [0.6, 0.45, -0.5, -0.5, 0.1], [0.75, 0.4, -0.5, -0.45, 0.1], [1, 0, 0, 0, 0]] },
  block:  { s: 0.6, hit: 0.2, k: [[0, 0, 0, 0, 0], [0.2, -0.12, 0, 0, 0.2], [0.32, -0.2, 0, 0, 0.11], [0.7, -0.06, 0, 0, 0.17], [1, 0, 0, 0, 0]] },
  cast:   { s: 0.8, hit: 0.5, k: [[0, 0, 0, 0, 0], [0.36, -1.25, 0.1, 0.1, -0.05], [0.52, 0.95, 0, 0, 0.12], [0.75, 0.8, 0, 0, 0.1], [1, 0.1, 0, 0, 0]] },
  turn:   { s: 0.7, hit: 0.6, k: [[0, 0, 0, 0, 0], [0.28, 1.5, 0, 0, 0.12], [0.6, 1.5, 0, 0, 0.12], [0.75, 1.5, 0, 0, 0.12], [1, 0, 0, 0, 0]] },
  raise:  { s: 0.9, hit: 0.4, k: [[0, 0, 0, 0, 0], [0.4, -0.15, 0, 0, 0.12], [0.7, -0.1, 0, 0, 0.12], [1, 0, 0, 0, 0]] },
};
export const SWING_FOR = { lump: 'thrust', axe: 'chop', pick: 'smash', hammer: 'smash', sword: 'slash', shield: 'block', rod: 'cast', lantern: 'raise', broom: 'sweep', key: 'turn' };

// Where each form sits for first person, relative to the camera: x, y, z in metres, then pitch, yaw, roll. Apply with holdInView().
const HOLD = { any: [0.27, -0.3, -0.62, 0.3, 4.05, 0.16], lump: [0.22, -0.2, -0.5, 0, 2.6, 0], sword: [0.24, -0.27, -0.62, 0.42, 2.2, 0.3], shield: [0.24, -0.3, -0.72, 0, 2.75, 0.06], rod: [0.24, -0.3, -0.6, 0.55, 2.7, 0.1], lantern: [0.24, 0.0, -0.66, 0, 2.6, 0.05], broom: [0.2, -0.04, -0.8, 0.35, 2.7, 0.75], key: [0.2, -0.17, -0.5, 0.35, 2.1, 0.2] };
// upright phones: the blade stands along the right edge, above the buttons
const SLIM = { lump: [0.150, -0.235, -0.54, 0, 2.6, 0], sword: [0.228, -0.375, -0.66, 0.34, 2.0, -0.27] };
const hE = new THREE.Euler(0, 0, 0, 'YXZ'), hQ = new THREE.Quaternion(), hA = new THREE.Vector3(), goal = new Float32Array(6);
export function holdInView(tool, camera, dt = 1) {
  const h0 = HOLD[tool.form] || HOLD.any, hNow = tool.held, k = tool.object.userData.held ? 1 - Math.exp(-dt * 9) : 1; tool.object.userData.held = true;
  // elsewhere the hand goes down behind the buttons and what it holds leans out of the picture
  const slim = Math.max(0, Math.min(1, (1.25 - camera.aspect) / 0.7)), wide = 1 - slim, s = SLIM[tool.form]; goal[0] = h0[0] * (0.92 + 0.62 * wide); goal[1] = h0[1] - 0.12 * slim - 0.03 * wide; goal[2] = h0[2] - 0.04 * slim; goal[3] = h0[3] + 0.35 * slim; goal[4] = h0[4]; goal[5] = h0[5] - 0.22 * slim; if (s) for (let i = 0; i < 6; i++) goal[i] += (s[i] - goal[i]) * slim;
  hNow.forEach((v, i) => { hNow[i] = v + (goal[i] - v) * k; }); tool.object.scale.setScalar(0.80 + 0.06 * wide);
  tool.object.position.copy(hA.set(hNow[0], hNow[1], hNow[2]).applyMatrix4(camera.matrixWorld)); tool.object.quaternion.copy(camera.quaternion).multiply(hQ.setFromEuler(hE.set(hNow[3], hNow[4], hNow[5])));
}

// style 'real' is the set of the end game: other shapes, other surface, its own files, fetched when first asked for
export function createTool({ fx = null, form = 'lump', tier = 0, style = 'toon' } = {}) {
  const object = new THREE.Group(), arm = new THREE.Group(), zero = () => ({ value: 0 }), rune = new THREE.Vector3(); object.name = 'tool'; object.userData.dynamic = true;
  const near = [new THREE.Vector4(), new THREE.Vector4()], nearC = [new THREE.Vector3(), new THREE.Vector3()];
  const U = { ...SHARED, ...WORLD, ...LAMP_UNIFORMS, uGrow: { value: 1 }, uRipple: zero(), uGlint: { value: -9 }, uTier: { value: tier }, uLump: { value: 1 }, uSlosh: zero(), uCore: { value: new THREE.Vector4() }, uTip: zero(), uReach: { value: 0.5 }, uFlash: zero(), uRune: { value: rune }, uNear: { value: near }, uNearC: { value: nearC } };
  let real = null, look = style === 'real' ? null : 'toon'; const mat = new THREE.ShaderMaterial({ name: 'tool', uniforms: U, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide }), mesh = new THREE.Mesh(formGeometry(form).geo, mat); mesh.visible = !!look; mesh.name = 'fx:tool'; mesh.userData.noOcclude = true;
  const jelly = createJelly(U); object.add(arm); arm.add(mesh, jelly.mesh);
  // now: what is firm, or was last. goal: what it is becoming. T of D seconds, `gone` = when the old is soft, `there` = when the mass has arrived
  let now = form, goal = form, changing = false, T = 0, D = 1, gone = 0, there = 0, F0 = 0, told = 0, tierNow = tier, tierTo = tier, sw = null, swT = 0, side = 1, time = 0, glint = 9, moved = false;
  const W = new THREE.Vector3(), queue = [], front = U.uFront, L0 = new THREE.Vector3(), V0 = new THREE.Vector3(), lagV = new THREE.Vector3(), lag = new THREE.Vector3(), inv = new THREE.Quaternion();
  const show = f => { const g = look === 'real' ? real.form(f) : formGeometry(f); mesh.geometry = look === 'real' ? real.geometry(f, g) : g.geo; U.uCore.value.set(...g.core); U.uTip.value = f === 'lump' ? 0 : g.tip; U.uReach.value = f === 'lump' && look !== 'real' ? 0.09 : g.reach; now = f; };
  const seen = () => { const soft = look === 'toon' && front.value < OPEN; if (soft !== jelly.mesh.visible) moved = false; jelly.mesh.visible = soft; mesh.visible = look === 'real' || look === 'toon' && now !== 'lump' && front.value > SHUT; U.uGrow.value = Math.min(1, (front.value - SHUT) / (1.2 - SHUT)); };
  const done = v => { while (queue.length) queue.shift()(v); };
  const set = f => { goal = f; changing = false; show(f); jelly.set(f, tierNow); front.value = f === 'lump' ? SHUT : OPEN; U.uBlob.value = f === 'lump' ? 1 : 0; U.uFlow.value = U.uRipple.value = 0; glint = 9; seen(); };
  const paint = () => { const a = Math.min(3, Math.floor(tierNow)), k = tierNow - a; rune.set(RUNE[a].r, RUNE[a].g, RUNE[a].b).lerp(W.set(RUNE[a + 1].r, RUNE[a + 1].g, RUNE[a + 1].b), k); U.uTier.value = tierNow; U.uLump.value = Math.max(0, 1 - tierNow / 1.7) ** 1.4; };
  paint(); set(form);
  // the two strongest lights that spells throw at the moment also fall on the steel
  const lit = () => { let n = 0; for (const l of fx.lights.all) if (l.on && n < 2) { near[n].set(l.x, l.y, l.z, l.k * 0.16 * (l.held ? 1 : Math.max(0, 1 - l.age / l.life))); nearC[n].copy(l.c); n++; } while (n < 2) near[n++].w = 0; };
  // soft things lag behind the hand and swing back
  const sway = dt => {
    mesh.localToWorld(W.set(0, 0.08, 0)); if (!moved || W.distanceToSquared(L0) > 0.5) { moved = true; L0.copy(W); V0.set(0, 0, 0); lag.set(0, 0, 0); lagV.set(0, 0, 0); return; } if (dt < 1e-3) return;
    L0.subVectors(W, L0).divideScalar(dt); lagV.addScaledVector(V0.sub(L0).clampLength(0, 2.5), 0.55); V0.copy(L0); L0.copy(W);
    lagV.addScaledVector(lag, -240 * dt).multiplyScalar(Math.exp(-dt * 6)); lag.addScaledVector(lagV, dt).clampLength(0, 0.045); mesh.getWorldQuaternion(inv).invert(); U.uLag.value.copy(lag).applyQuaternion(inv);
  };

  const api = {
    object, forms: FORM_NAMES, held: new Float32Array(6),
    get form() { return goal; }, get tier() { return tierTo; }, get busy() { return changing || !!sw; }, get changing() { return changing; }, get left() { return changing ? D - T : 0; }, get firm() { return now === goal && !changing && now !== 'lump'; }, tell: null, get tris() { return mesh.geometry.index.count / 3; },
    get style() { return look; },
    // 'toon' or 'real'; the realistic materials are only fetched when first asked for, so this resolves once they are
    async setStyle(s) { if (s === 'real' && !real) { await fx.load('real'); const [a, b] = await Promise.all([import('./toolreal.js'), import('./toolforms_real.js')]); real = a.createRealTool(U); real.form = b.formGeometry; } look = s; mesh.material = s === 'real' ? real.material : mat; show(now); if (!changing) set(now); seen(); },
    async prepare(s, renderer, camera) { const was = look; await api.setStyle(s); mesh.visible = true; renderer.compile(object, camera); if (was && was !== s) await api.setStyle(was); },
    // resolves when the new form has set. need: calm | fight | blow (NEED in jelly.js); seconds overrules it. Can be called at any moment: it goes on from the shape it has just then
    become(f, { need = 'calm', seconds = 0 } = {}) {
      if (!FORM_NAMES.includes(f)) throw new Error('no form called ' + f);
      const N = NEED[need], secs = Math.max(0.05, seconds || N.seconds || CHANGE[f]); if (f === goal && !changing) { done(true); return Promise.resolve(true); }
      if (f !== goal) done(false); if (f !== goal || D - T > secs) {
        if (!changing && now !== 'lump') jelly.set(now, tierNow); goal = f; changing = true; T = 0; D = secs; told = 0; F0 = front.value = Math.min(front.value, 1.40); const stay = now === f || now === 'lump' || F0 <= SHUT;
        gone = stay ? 0 : secs * N.share[0] * Math.min(1, (F0 - SHUT) / 1.3); there = gone + secs * (N.share[1] - N.share[0]); jelly.aim(f, tierNow, F0, U.uReach.value, gone, there); if (now === 'lump' && f !== 'lump') show(f); if (f === 'lump') D = Math.max(there, 0.05); U.uSlosh.value = 1; glint = 9; seen(); api.tell?.('soft', { form: f, seconds: there });
      }
      return new Promise(r => queue.push(r));
    },
    // at once, without a change
    set(f) { done(false); set(f); }, settle() { if (changing) { set(goal); done(true); } },
    setTier(n, { instant = false } = {}) { tierTo = Math.min(4, Math.max(0, n)); if (instant) { tierNow = tierTo; paint(); } },
    // kind: see SWING_FOR for the natural one per form. hitAt is in seconds from now.
    swing(kind = SWING_FOR[api.form]) { const s = SWINGS[kind] || SWINGS.slash; sw = s; swT = 0; side = kind === 'slash' ? -side : 1; return { seconds: s.s, hitAt: s.s * s.hit }; },
    flash(k = 1) { U.uFlash.value = k; },
    // world position of the working end, for trails and sparks
    tip(out = new THREE.Vector3()) { const k = 1 - U.uBlob.value; return mesh.localToWorld(out.set(0, !changing ? U.uTip.value : (U.uTip.value < 0 ? jelly.foot : jelly.end) * k, U.uCore.value.z * 0.5 * k)); },
    update(dt) {
      time += dt; const toon = fx && look === 'toon' && fx.sprites; if (toon) lit();
      if (tierNow !== tierTo) { const d = tierTo - tierNow; tierNow = Math.abs(d) < 0.01 ? tierTo : tierNow + Math.sign(d) * Math.min(Math.abs(d), dt * 2.4); paint(); }
      U.uFlash.value = Math.max(0, U.uFlash.value - dt * 4);
      U.uSlosh.value *= Math.exp(-dt * 5); U.uRipple.value *= Math.exp(-dt * 7); U.uBlob.value += ((goal === 'lump' ? 1 : 0) - U.uBlob.value) * (1 - Math.exp(-dt * (changing ? 6 / D : 20))); U.uFlow.value += ((changing && T < there ? Math.sin(Math.PI * T / there) : 0) - U.uFlow.value) * (1 - Math.exp(-dt * 16));
      if (glint < 3) { glint += dt * 2.6; U.uGlint.value = glint; }
      if (changing) {
        T = Math.min(D, T + dt); jelly.flow(T); const from = gone + (there - gone) * 0.66;
        if (T < gone) front.value = F0 + (SHUT - F0) * T / gone;
        else { if (now !== goal) { show(goal); F0 = SHUT; } if (goal === 'lump') front.value = SHUT; else { const k = Math.max(0, (T - from) / Math.max(1e-3, D - from)); front.value = F0 + (1.40 - F0) * k; if (k > 0 && !told) { told = 1; api.tell?.('firm', { form: goal, seconds: D - T }); } } }
        if (T >= D) { changing = false; if (goal !== 'lump') { front.value = OPEN; U.uRipple.value = 1; glint = -0.1; } done(true); } seen();
      }
      if (jelly.mesh.visible) sway(dt);
      if (sw) {
        swT += dt / sw.s; const K = sw.k; if (swT >= 1) { sw = null; arm.rotation.set(0, 0, 0); arm.position.set(0, 0, 0); U.uSlosh.value += 0.25; }
        else { let i = 0; while (K[i + 1][0] < swT) i++; const a = K[i], b = K[i + 1]; let k = (swT - a[0]) / (b[0] - a[0]); k = i === 1 ? k * k : k * k * (3 - 2 * k); arm.rotation.set(a[1] + (b[1] - a[1]) * k, (a[2] + (b[2] - a[2]) * k) * side, (a[3] + (b[3] - a[3]) * k) * side, 'YXZ'); arm.position.set(0, 0, a[4] + (b[4] - a[4]) * k); }
      } else if (goal === 'lump') arm.position.y = 0.006 * Math.sin(time * 2.4);
    },
    dispose() { jelly.dispose(); mat.dispose(); real?.material.dispose(); object.removeFromParent(); },
  };
  return api;
}
export function warmForms(tier = 0) { for (const f of FORM_NAMES) { formGeometry(f); outline(f, tier); } }

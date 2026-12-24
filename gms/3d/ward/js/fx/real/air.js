// Everything that bends light: hot air, pressure rings, the shield, sweeping blades of air. All of it reads one copy of what is already on screen.
import * as THREE from 'three';
import { RS, COMMON, OUT } from './glsl.js';
import { BLEND } from './particles.js';
import { createRibbons } from '../ribbons.js';
import { rnd } from '../rand.js';
const SEEN = /* glsl */`
uniform sampler2D uGrab; uniform vec2 uRes; uniform float uGrabOn; uniform sampler2D uCrack;
vec3 behind(vec2 off) { return texture2D(uGrab, clamp(gl_FragCoord.xy / uRes + off, 0.002, 0.998)).rgb; }
`;
const V = new THREE.Vector3(), V4 = new THREE.Vector4(), S = new THREE.Vector2();

// Copies only the part of the picture that is about to be bent, and only while something bends it.
export function createGrab(allow) {
  let tex = null, frame = -1, x0, y0, x1, y1, any; const api = {
    allow, copies: 0, bytes: () => tex ? tex.image.width * tex.image.height * 4 : 0,
    begin() { any = false; x0 = y0 = 1; x1 = y1 = -1; api.fresh = false; api.n = 0; }, n: 0, list: new Float32Array(160),
    // spheres (x, y, z, r) that need the picture behind them
    want(x, y, z, r) { const L = api.list, i = api.n; if (i < 160) { L[i] = x; L[i + 1] = y; L[i + 2] = z; L[i + 3] = r; api.n = i + 4; } any = true; },
    use(renderer, camera) {
      if (api.fresh) return; api.fresh = true; RS.uGrabOn.value = 0; if (!api.allow || !any || renderer.getRenderTarget()) return;
      renderer.getDrawingBufferSize(S); const w = S.x | 0, h = S.y | 0, L = api.list, ph = camera.projectionMatrix.elements[5], pw = camera.projectionMatrix.elements[0];
      for (let i = 0; i < api.n; i += 4) { V.set(L[i], L[i + 1], L[i + 2]).applyMatrix4(camera.matrixWorldInverse); const r = L[i + 3], d = -V.z; if (d < r + 0.1) { if (d > -r) { x0 = y0 = -1; x1 = y1 = 1; } continue; } V.applyMatrix4(camera.projectionMatrix); const a = r * pw / (d - r * 0.5), b = r * ph / (d - r * 0.5); x0 = Math.min(x0, V.x - a); x1 = Math.max(x1, V.x + a); y0 = Math.min(y0, V.y - b); y1 = Math.max(y1, V.y + b); }
      const px = Math.max(0, Math.floor((x0 * 0.5 + 0.47) * w)), py = Math.max(0, Math.floor((y0 * 0.5 + 0.47) * h)), qx = Math.min(w, Math.ceil((x1 * 0.5 + 0.53) * w)), qy = Math.min(h, Math.ceil((y1 * 0.5 + 0.53) * h)); if (qx <= px || qy <= py) return;
      if (!tex || tex.image.width !== w || tex.image.height !== h) { tex?.dispose(); tex = new THREE.FramebufferTexture(w, h); tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = false; renderer.initTexture(tex); RS.uGrab.value = tex; RS.uRes.value.set(w, h); }
      const gl = renderer.getContext(); renderer.state.bindTexture(gl.TEXTURE_2D, renderer.properties.get(tex).__webglTexture); gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, px, py, px, py, qx - px, qy - py); renderer.state.unbindTexture(); RS.uGrabOn.value = 1; api.copies++;
    },
    dispose() { tex?.dispose(); tex = null; },
  };
  return api;
}

const KIND = { heat: 0, ring: 1, orb: 2 };
export function createLenses(cap, grab) {
  const ST = 12, data = new Float32Array(cap * ST), buf = new THREE.InstancedInterleavedBuffer(data, ST, 1); buf.setUsage(THREE.DynamicDrawUsage); const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); ['iA', 'iB', 'iC'].forEach((n, i) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(buf, 4, i * 4))); g.instanceCount = 0;
  const mat = new THREE.ShaderMaterial({ uniforms: RS, ...BLEND, vertexShader: /* glsl */`
    attribute vec4 iA; attribute vec4 iB; attribute vec4 iC; varying vec2 vQ; varying vec4 vB; varying float vD;   // pos,radius | kind,strength,progress,seed | tallness, facing normal
    void main() { vec3 R = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), U = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]); if (dot(iC.yzw, iC.yzw) > 0.1) { U = abs(iC.z) > 0.9 ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0); R = normalize(cross(U, iC.yzw)); U = cross(iC.yzw, R); }
      vQ = position.xy; vB = iB; vec4 mv = viewMatrix * vec4(iA.xyz + (R * position.x + U * position.y * iC.x) * iA.w, 1.0); vD = clamp(1.0 / max(-mv.z, 0.4), 0.0, 1.6); mv.xyz *= 0.99; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */`${COMMON} ${SEEN} ${OUT} varying vec2 vQ; varying vec4 vB; varying float vD;
    void main() { float r = length(vQ), a, edge = 0.0; vec2 off; if (uGrabOn < 0.5 || r > 1.0) discard;
      if (vB.x < 0.5) { vec2 q = vQ * vec2(0.20, 0.13) + vec2(vB.w, vB.w * 0.3 - uTime * 0.33); vec4 s = texture2D(uCrack, q), t = texture2D(uCrack, q * 2.3 + vec2(0.3, -uTime * 0.45)); off = vec2(s.a - 0.5, t.a - 0.5) * vec2(1.0, 0.7) + (vec2(t.a, s.a) - 0.5) * 0.35; a = smoothstep(1.0, 0.35, r); off *= a * vB.y * 0.05 * vD; }
      else if (vB.x < 1.5) { float w = (r - vB.z * 0.92) * 7.0, k = exp(-w * w) * (1.0 - vB.z); off = vQ / max(r, 0.01) * k * -w * 0.055 * vB.y * vD * 1.6; a = smoothstep(0.02, 0.2, k); edge = k * -w * 0.10 * vB.y; }
      else { float k = smoothstep(1.0, 0.0, r); off = -vQ * k * k * 0.16 * vB.y * vD; a = smoothstep(1.0, 0.7, r); edge = (smoothstep(0.55, 0.85, r) - smoothstep(0.85, 1.0, r)) * 0.06 * vB.y; }
      vec3 c = behind(off); c = c * (1.0 + edge) + edge * 0.15; gl_FragColor = vec4(c * a, a); }` });
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 19; mesh.name = 'fx:lenses'; mesh.onBeforeRender = (r, s, c) => grab.use(r, c);
  const all = Array.from({ length: cap }, () => ({ on: false, free() { this.on = false; } }));
  return {
    mesh, live: 0, cap, get tris() { return g.instanceCount * 2; },
    // life: fades itself out; without it the lens stays until free(). n: a facing direction, or none to face the viewer
    get(kind, x, y, z, r, k, { life = 0, tall = 1, n = null, grow = 1 } = {}) { const l = all.find(q => !q.on) || all[0]; l.on = true; l.kind = KIND[kind]; l.x = x; l.y = y; l.z = z; l.r = r; l.k = k; l.life = life; l.age = 0; l.tall = tall; l.grow = grow; l.seed = rnd(); l.nx = n ? n.x : 0; l.ny = n ? n.y : 0; l.nz = n ? n.z : 0; return l; },
    update(dt) {
      let k = 0; if (!grab.allow) { for (const l of all) if (l.on && l.life && (l.age += dt) >= l.life) l.on = false; mesh.visible = false; this.live = 0; return; }
      for (const l of all) { if (!l.on) continue; l.age += dt; const u = l.life ? l.age / l.life : 0; if (u >= 1) { l.on = false; continue; } const o = k++ * ST, r = l.r * (1 + (l.grow - 1) * (1 - (1 - u) ** 2)), s = l.kind === 1 ? l.k : l.k * Math.min(1, l.age * 6) * (1 - u * u);
        data[o] = l.x; data[o + 1] = l.y; data[o + 2] = l.z; data[o + 3] = r; data[o + 4] = l.kind; data[o + 5] = s; data[o + 6] = u; data[o + 7] = l.seed; data[o + 8] = l.tall; data[o + 9] = l.nx; data[o + 10] = l.ny; data[o + 11] = l.nz; grab.want(l.x, l.y, l.z, r * Math.max(1, l.tall)); }
      this.live = k; g.instanceCount = k; mesh.visible = k > 0; if (k) buf.needsUpdate = true;
    },
    clear() { for (const l of all) l.on = false; },
  };
}

// The shield: a skin of denser air. Seen from inside it is a faint pane at arm's length; a blow makes it ripple.
export function createDome(cap, grab) {
  const src = new THREE.IcosahedronGeometry(1, 5), ST = 12, data = new Float32Array(cap * ST), buf = new THREE.InstancedInterleavedBuffer(data, ST, 1), g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', src.attributes.position); ['iA', 'iB', 'iC'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(buf, 4, i * 4))); g.instanceCount = 0;
  const mat = new THREE.ShaderMaterial({ uniforms: RS, ...BLEND, vertexShader: /* glsl */`
      uniform float uTime; attribute vec4 iA; attribute vec4 iB; attribute vec4 iC; varying vec3 vN; varying vec3 vW; varying vec4 vS; varying vec2 vH; varying float vI;
      void main() { vec3 n = normalize(position); float d = acos(clamp(dot(n, iC.xyz), -1.0, 1.0)), h = iC.w; vec3 p = n * (1.0 - 0.05 * exp(-h * 4.0) * exp(-d * d * 4.0) * cos(h * 20.0) + iB.z * 0.10); vW = iA.xyz + p * iA.w * vec3(1.0, 1.08, 1.0); vN = n; vS = iB; vH = vec2(d, h); vec3 e = (cameraPosition - iA.xyz) / vec3(1.0, 1.08, 1.0); vI = step(length(e), iA.w * 1.02); gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }`,
    fragmentShader: /* glsl */`${COMMON} ${SEEN} ${OUT} varying vec3 vN; varying vec3 vW; varying vec4 vS; varying vec2 vH; varying float vI;
      void main() {
        if (vW.y < uFloor || (gl_FrontFacing ? vI > 0.5 : vI < 0.5)) discard; vec3 v = normalize(cameraPosition - vW), n = normalize(vN); if (dot(n, v) < 0.0) n = -n; float f = 1.0 - clamp(dot(n, v), 0.0, 1.0), front = vS.y * 2.4 - 1.2 - vN.y, open = smoothstep(0.0, 0.10, front), sweep = open * (1.0 - smoothstep(0.03, 0.30, front)) * step(vS.y, 0.999);
        vec2 q = vec2(atan(vN.z, vN.x) * 0.32, vN.y * 0.55); float s = texture2D(uCrack, q * 1.1 + vec2(uTime * 0.021, -uTime * 0.013)).a - 0.5, t = texture2D(uCrack, q * 2.7 - vec2(uTime * 0.017, uTime * 0.03)).a - 0.5;
        float w = (vH.x - vH.y * 3.4) * 5.5, ring = exp(-w * w) * exp(-vH.y * 1.9), rim = f * f * f; vec2 nv = (viewMatrix * vec4(n, 0.0)).xy;
        vec2 off = nv * (rim * 0.10 + 0.012) * vS.w + vec2(s, t) * (0.012 + 0.05 * sweep) + nv * ring * w * -0.09;
        float glint = pow(max(1.0 - abs(s * 1.4 + t) * 7.0, 0.0), 3.0), ground = smoothstep(0.10, 0.0, vW.y - uFloor); vec3 refl = envAt(vW, reflect(-v, n), 1.2);
        float k = (0.02 + 0.42 * rim) * vS.w + ring * 0.20 + sweep * 0.16 + glint * (0.030 + 0.20 * rim) + ground * 0.10; vec3 c = film(refl * 1.05 + vec3(0.02, 0.028, 0.035)); float a = uGrabOn > 0.5 ? 1.0 : clamp(k * 1.5, 0.0, 0.7);
        if (uGrabOn > 0.5) { vec3 b = behind(off); c = mix(b * (1.0 - 0.10 * rim), max(c, b), clamp(k, 0.0, 0.8)) + (ring * -w * 0.10 + glint * 0.018 + sweep * 0.05); }
        a *= open * (1.0 - vS.z); if (a < 0.004) discard; gl_FragColor = vec4(c * a, a);
      }` });
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 20; mesh.name = 'fx:dome'; mesh.onBeforeRender = (r, s, c) => grab.use(r, c);
  const all = Array.from({ length: cap }, () => ({ on: false, free() { this.on = false; }, hit(x, y, z) { const l = Math.hypot(x, y, z) || 1; this.hx = x / l; this.hy = y / l; this.hz = z / l; this.h = 0; } }));
  return {
    mesh, live: 0, cap, get tris() { return this.live * src.attributes.position.count / 3; },
    get() { const b = all.find(q => !q.on) || all[0]; Object.assign(b, { on: true, x: 0, y: 0, z: 0, r: 1, open: 0, pop: 0, k: 1, h: 9, hx: 0, hy: 1, hz: 0 }); return b; },
    update(dt) { let k = 0; for (const b of all) { if (!b.on) continue; b.h += dt; const o = k++ * ST; data[o] = b.x; data[o + 1] = b.y; data[o + 2] = b.z; data[o + 3] = b.r; data[o + 5] = b.open; data[o + 6] = b.pop; data[o + 7] = b.k; data[o + 8] = b.hx; data[o + 9] = b.hy; data[o + 10] = b.hz; data[o + 11] = b.h; grab.want(b.x, b.y, b.z, b.r * 1.15); } this.live = k; g.instanceCount = k; mesh.visible = k > 0; if (k) buf.needsUpdate = true; },
    clear() { for (const b of all) b.on = false; },
  };
}

// Ribbons share the cartoon set's path code; palette numbers pick: 0 electric arc, 1 vapour, 2 warm thread of light
export function createStreams(cap, grab) {
  const mat = new THREE.ShaderMaterial({ uniforms: RS, ...BLEND, vertexShader: /* glsl */`${COMMON}
      attribute vec4 aP; attribute vec4 aS; attribute vec4 aI; attribute vec4 aJ; varying vec4 vI; varying vec4 vJ; varying vec3 vW; varying float vPal; varying vec2 vSide;
      void main() { vec3 p = aP.xyz, side = aS.xyz; float u = aP.w, w = aJ.z; if (aS.w > 0.5) { side = cross(side, cameraPosition - p); side /= max(length(side), 1e-4); }
        if (aI.z < 1.5 && aI.z > 0.5) w *= pow(max(sin(3.1416 * clamp(u * 0.94 + 0.03, 0.0, 1.0)), 0.0), 0.6); else if (aI.z > 2.5) w *= mix(0.35, 1.25, sqrt(u)); if (aI.z > 1.5 && aI.z < 2.5) w = max(w, distance(cameraPosition, p) * 0.006);
        p += side * aI.x * w; vI = vec4(u, aI.x, aI.z, aI.w); vJ = aJ; vPal = aI.y; vW = p; vSide = (viewMatrix * vec4(normalize(side), 0.0)).xy; vec4 mv = viewMatrix * vec4(p, 1.0); if (aS.w > 0.5) mv.xyz *= 0.985; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */`${COMMON} ${SEEN} ${OUT} varying vec4 vI; varying vec4 vJ; varying vec3 vW; varying float vPal; varying vec2 vSide;
      void main() { float u = vI.x, x = vI.y, a = abs(x), fade = vJ.x; vec3 c; float k;
        if (vI.z > 1.5 && vI.z < 2.5) { float core = smoothstep(0.30, 0.06, a), halo = pow(max(1.0 - a, 0.0), 2.6); k = clamp(core + halo * 0.42, 0.0, 1.0) * (1.0 - fade); c = film(vec3(0.30, 0.42, 1.0) * (halo * 1.3 + core * 5.0) + core * vec3(7.0)); }
        else if (vI.z > 0.5 && vI.z < 1.5) { float o = 0.5 + 0.5 * x, s = texture2D(uCrack, vec2(u * 0.5 + vI.w, x * 0.10 + vI.w)).a, lead = exp(-pow((x - 0.62) * 5.0, 2.0)), body = o * o * smoothstep(1.0, 0.80, x) * (1.0 - fade); float bend = (x - 0.62) * lead * 3.2 + (s - 0.5) * 0.5 * body;
          k = clamp(body * 2.2, 0.0, 1.0); vec3 vap = film(amb(vec3(0.0, 1.0, 0.0)) * 1.05); float veil = clamp((lead * 0.46 + body * smoothstep(0.38, 0.72, s) * 0.55) * (1.0 - fade), 0.0, 0.7);
          if (uGrabOn > 0.5) { c = behind(vSide * bend * 0.085) * (1.0 + 0.16 * (x - 0.62) * lead); c = mix(c, vap, veil); } else { c = vap; k *= veil; } }
        else { float n = texture2D(uCrack, vec2(u * vJ.w * 0.35 - uTime * 0.10 + vI.w, x * 0.12 + vI.w)).a; k = pow(max(1.0 - a, 0.0), 1.4) * smoothstep(0.28, 0.75, n + 0.2 * (1.0 - a)) * (1.0 - u) * smoothstep(0.0, 0.08, u) * (1.0 - fade) * vJ.y; c = vPal > 1.5 ? film(vec3(1.0, 0.62, 0.30) * 1.6) : film(lit(vW, vec3(0.0, 1.0, 0.0), 1.0) * 0.92); }
        if (k < 0.004) discard; gl_FragColor = vec4(c * k, k); }` });
  const api = createRibbons(cap, { material: mat, name: 'fx:streams', order: 23 }); api.mesh.onBeforeRender = (r, s, c) => grab.use(r, c);
  const base = api.update; const bends = r => { if (r.style === 1 && r.n > 1) { const m = (r.n >> 1) * 7; grab.want(r.p[m], r.p[m + 1], r.p[m + 2], 1.7); } }; api.update = dt => { base(dt); if (api.live) api.each(bends); };
  return api;
}

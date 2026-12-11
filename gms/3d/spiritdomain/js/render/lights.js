import * as THREE from 'three';
import { rgb } from './px.js';
import { NOISE_GLSL } from './shaders.js';

// The light grid: a top-down picture of all light in the zone. rgb = additive splats, a = domain mask.
//   const id = lights.add({ x, z, r, color:'rrggbb', i:1, flicker:0..1 })   persistent, returns a handle
//   lights.set(id, { x, z, r, i, color })   lights.remove(id)
//   lights.flash({ x, z, r, color, i, life })   fades itself out: hits, skills, explosions
const MAX = 768, TEX = 512;
export function createLights(renderer, zone, look, q) {
  const w = zone.size.w, d = zone.size.d;
  const rt = new THREE.WebGLRenderTarget(Math.round(w * q.grid), Math.round(d * q.grid), { type: THREE.HalfFloatType, depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, generateMipmaps: false });
  const cam = new THREE.Camera(), scene = new THREE.Scene();

  // Border radius (r) and world edge (g) by angle. The clouds read the same texture, so they can never disagree.
  const rad = new Float32Array(TEX * 4), radTex = new THREE.DataTexture(rad, TEX, 1, THREE.RGBAFormat, THREE.FloatType);
  radTex.wrapS = THREE.RepeatWrapping; radTex.magFilter = radTex.minFilter = THREE.NearestFilter;
  for (let i = 0; i < TEX; i++) rad[i * 4 + 1] = zone.edge((i / TEX) * Math.PI * 2);
  let seen = -1;

  const uGrid = new THREE.Vector4(-w / 2, -d / 2, 1 / w, 1 / d);
  const full = new THREE.BufferGeometry(); full.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const mask = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, blending: THREE.NoBlending,
    uniforms: { uRad: { value: radTex }, uC: { value: new THREE.Vector2() }, uGrid: { value: uGrid }, uAura: { value: new THREE.Vector4() }, uTime: { value: 0 }, uWave: { value: 0 }, uFront: { value: 0 }, uCharge: { value: 0 }, uGlow: { value: new THREE.Color() }, uR: { value: 9 } },
    vertexShader: 'out vec2 v; void main(){ v = position.xy*0.5+0.5; gl_Position = vec4(position.xy,0.0,1.0); }',
    fragmentShader: /* glsl */`out vec4 o; in vec2 v; uniform sampler2D uRad; uniform vec2 uC; uniform vec4 uGrid, uAura; uniform float uTime, uWave, uCharge, uR; uniform vec3 uGlow;
    ${NOISE_GLSL}
    float radAt(float a){ float x = fract(a/6.2831853)*${TEX}.0, i = floor(x); return mix(texelFetch(uRad, ivec2(int(i),0), 0).r, texelFetch(uRad, ivec2(int(mod(i+1.0,${TEX}.0)),0), 0).r, x-i); }
    void main(){ vec2 p = uGrid.xy + v/uGrid.zw, q = p-uC; float a = atan(q.y,q.x), R = radAt(a);
      float wob = (vn(p*0.55 + uTime*0.25)-0.5)*0.9 + (vn(p*1.7 - uTime*0.4)-0.5)*0.4;
      float sd = length(q) - R + wob;
      float m = smoothstep(0.55, -0.9, sd);
      float am = smoothstep(uAura.z, uAura.z*0.42, length(p-uAura.xy) + wob*0.6)*uAura.w;
      vec3 c = uGlow*(exp(-abs(sd+0.3)*1.1)*0.55 + exp(-abs(sd)*0.35)*0.10);
      c += uGlow*uWave*(exp(-abs(sd)*0.55)*1.35 + exp(-max(-sd,0.0)*0.2)*step(sd,0.0)*0.4);
      c += uGlow*uCharge*exp(-length(q)*0.35)*3.0;
      c += uGlow*am*(1.0-m)*0.22;
      o = vec4(c, max(m, am)); }`,
  });
  scene.add(new THREE.Mesh(full, mask));

  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const A = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4), C = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4);
  A.setUsage(THREE.DynamicDrawUsage); C.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('aPos', A); g.setAttribute('aCol', C);
  const splat = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    uniforms: { uGrid: { value: uGrid }, uTime: { value: 0 } },
    vertexShader: /* glsl */`in vec4 aPos, aCol; out vec2 v; out vec3 c; uniform vec4 uGrid; uniform float uTime;
      void main(){ v = position.xy; float ph = aPos.x*3.1+aPos.y*1.7, f = aPos.w;
        float k = 1.0 - f*(0.5+0.28*sin(uTime*11.0+ph)+0.22*sin(uTime*17.3+ph*2.0)); if (f > 0.4) k *= step(0.12, fract(sin(floor(uTime*9.0+ph)*12.99)*43758.5));
        c = aCol.rgb*aCol.a*k; vec2 p = aPos.xy + position.xy*aPos.z; gl_Position = vec4((p-uGrid.xy)*uGrid.zw*2.0-1.0, 0.0, 1.0); }`,
    fragmentShader: 'out vec4 o; in vec2 v; in vec3 c; void main(){ float d = dot(v,v); if (d>1.0) discard; float k = 1.0-d; o = vec4(c*(k*k*0.75 + 0.5*exp(-d*9.0)), 0.0); }',
  });
  const mesh = new THREE.Mesh(g, splat); mesh.frustumCulled = false; mesh.renderOrder = 1; scene.add(mesh);

  const live = new Array(MAX).fill(null), flashes = [];
  let top = 0, dirty = true;
  const write = (i) => {
    const l = live[i], p = A.array, c = C.array;
    if (!l) { p[i * 4 + 2] = 0; c[i * 4 + 3] = 0; return; }
    p[i * 4] = l.x; p[i * 4 + 1] = l.z; p[i * 4 + 2] = l.r; p[i * 4 + 3] = l.f;
    c[i * 4] = l.c[0]; c[i * 4 + 1] = l.c[1]; c[i * 4 + 2] = l.c[2]; c[i * 4 + 3] = l.i;
  };
  const lin = (hex) => rgb(hex).map((v) => (v / 255) ** 2);
  const lights = {
    rt, uGrid, radTex, mask,
    uniforms: { uLightGrid: { value: rt.texture }, uGrid: { value: uGrid } },
    add({ x, z, r = 5, color = 'ffb060', i = 1, flicker = 0, f = flicker }) {
      let k = live.indexOf(null); if (k < 0 || k >= MAX) return -1;
      live[k] = { x, z, r, c: lin(color), i, f }; top = Math.max(top, k + 1); write(k); dirty = true; return k;
    },
    set(k, o) { const l = live[k]; if (!l) return; if (o.x !== undefined) l.x = o.x; if (o.z !== undefined) l.z = o.z; if (o.r !== undefined) l.r = o.r; if (o.i !== undefined) l.i = o.i; if (o.color) l.c = lin(o.color); write(k); dirty = true; },
    remove(k) { if (k < 0 || !live[k]) return; live[k] = null; write(k); dirty = true; },
    flash(o) { const k = lights.add(o); if (k >= 0) flashes.push({ k, i: o.i ?? 1, t: 0, life: o.life ?? 0.25 }); },
    update(dt, time, domain, aura) {
      for (let n = flashes.length - 1; n >= 0; n--) { const f = flashes[n]; f.t += dt; if (f.t >= f.life) { lights.remove(f.k); flashes.splice(n, 1); } else lights.set(f.k, { i: f.i * (1 - f.t / f.life) ** 2 }); }
      if (domain.version !== seen) { seen = domain.version; for (let i = 0; i < TEX; i++) rad[i * 4] = domain.radiusAt((i / TEX) * Math.PI * 2); radTex.needsUpdate = true; }
      if (dirty) { A.needsUpdate = C.needsUpdate = true; dirty = false; }
      g.instanceCount = top;
      const u = mask.uniforms;
      u.uC.value.set(domain.cx, domain.cz); u.uAura.value.set(aura.x, aura.z, aura.r, aura.k); u.uTime.value = splat.uniforms.uTime.value = time;
      u.uWave.value = domain.phase === 'wave' ? 0.35 + 0.65 * domain.recoil : 0; u.uCharge.value = domain.charge; u.uGlow.value.setRGB(...lin(look.edgeGlow)); u.uR.value = domain.radius;
      renderer.setRenderTarget(rt); renderer.render(scene, cam);
    },
  };
  return lights;
}

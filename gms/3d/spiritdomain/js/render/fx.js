import * as THREE from 'three';
import { rgb } from './px.js';
import { BAYER_GLSL, NOISE_GLSL, LIGHT_GLSL } from './shaders.js';

const quadGeo = (n) => {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const s = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) { const v = Math.sin(i * 12.9898 + 4.1) * 43758.5453; s[i] = v - Math.floor(v); }
  g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = n; return g;
};
const dyn = (g, name, n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); return a; };
const V3 = (h) => new THREE.Vector3(...rgb(h).map((v) => v / 255));
const ARC = { sword: { T: 0.92, in: 0.75, L: 0.2, y: 0.95 }, greatsword: { T: 1, in: 0.4, L: 0.3, y: 1.05 }, daggers: { T: 0.62, in: 1.05, L: 0.13, y: 0.9 }, spear: { T: 0.8, in: 1.2, L: 0.22, y: 0.95 }, scythe: { T: 0.78, in: 1.5, L: 0.36, y: 1.0 }, foe: { T: 0.7, in: 0.8, L: 0.2, y: 0.9 } };
const OUT = 'layout(location=0) out vec4 oA; layout(location=1) out vec4 oN;';
const CARD = 'vec4 card(vec3 p, vec2 s){ return projectionMatrix*viewMatrix*vec4(p + vec3(1,0,0)*position.x*s.x + vec3(0.0,0.6,-0.8)*position.y*s.y, 1.0); }';
const SPECK = 'oN = vec4(0.5,1.0,0.5,0.15);';      // flag < 0.2: the lighting pass leaves it alone

// Weather and fire live in the g-buffer as hard single texels; slashes and the expansion curtain are additive.
export function createFx(pipe, lights, zone, look, q) {
  const add = (g, vertexShader, fragmentShader, uniforms = {}) => {
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, vertexShader, fragmentShader, uniforms: { ...pipe.shared, ...lights.uniforms, ...uniforms } }));
    m.frustumCulled = false; m.userData.noShadow = true; pipe.scene.add(m); return m;
  };
  const uCam = { value: new THREE.Vector3() }, uBox = { value: new THREE.Vector3(62, 11, 46) };
  // Ash snow and golden motes: one wrapped box of points that follows the camera.
  // look.weather {vel:[x,y,z], size, flutter, in, out} swaps the ash for something else (D9's paper storm).
  const Wt = look.weather || {}, f3 = (v) => `vec3(${v.map((k) => k.toFixed(3)).join(',')})`;
  const weather = (n, mote) => add(quadGeo(n), /* glsl */`in vec4 aSeed; uniform vec3 uCam, uBox; uniform float uTime; out vec3 vC; ${LIGHT_GLSL}${CARD}
    uniform vec3 uIn, uOut;
    void main(){ vec3 vel = ${mote ? 'vec3(0.18,0.22,0.1)*(aSeed.w-0.4)' : Wt.vel ? `${f3(Wt.vel)}*(0.6+aSeed.w*0.8)` : 'vec3(-0.9-aSeed.w*0.6,-0.75-0.5*aSeed.x,0.25)'};
      vec3 p = aSeed.xyz*uBox + vel*uTime; p.x += sin(uTime*0.8+aSeed.w*40.0)*0.35; ${!mote && Wt.flutter ? `p.y += sin(uTime*2.3+aSeed.x*30.0)*${Wt.flutter.toFixed(2)}; p.z += cos(uTime*1.7+aSeed.y*20.0)*${Wt.flutter.toFixed(2)};` : ''}
      p.xz -= uCam.xz; p = mod(p, uBox); p.xz += uCam.xz - uBox.xz*0.5;
      float m = lightAt(p.xz).a; vC = mix(uOut, uIn, m);
      float s = ${mote ? '0.031*step(0.5,m)*step(0.25,sin(uTime*1.5+aSeed.x*60.0)+0.6)' : `(aSeed.w>0.8?0.062:0.031)*${(Wt.size || 1).toFixed(2)}`};
      gl_Position = card(p, vec2(s${!mote && Wt.size ? ', s*(0.55+0.45*sin(uTime*3.0+aSeed.z*40.0))' : ''})); }`,
  `${OUT} in vec3 vC; void main(){ oA = vec4(vC, ${mote ? '0.35' : '0.0'}); ${SPECK} }`,
  { uCam, uBox, uIn: { value: V3(mote ? look.mote : Wt.in || 'f4e4d8') }, uOut: { value: V3(mote ? look.mote : Wt.out || '5c5c90') } });
  const ash = weather(q.ash, false), motes = weather(q.motes, true);

  // Fires: pixel flames on cards, embers and smoke above them, a light in the grid.
  const MAXF = 100, fg = quadGeo(MAXF * 2), fPos = dyn(fg, 'aPos', MAXF * 2), eg = quadGeo(MAXF * 9), ePos = dyn(eg, 'aPos', MAXF * 9), sg = quadGeo(MAXF * 6), sPos = dyn(sg, 'aPos', MAXF * 6);
  fg.instanceCount = eg.instanceCount = sg.instanceCount = 0;
  add(fg, `in vec4 aPos, aSeed; out vec2 v; out float s; ${CARD} void main(){ v = position.xy; s = aSeed.x*50.0; gl_Position = card(aPos.xyz + vec3(0.0,0.24+0.63*aPos.w,0.18-0.84*aPos.w+0.8), vec2(0.75,1.05)*aPos.w); }`,
    /* glsl */`${OUT} in vec2 v; in float s; uniform float uTime; ${NOISE_GLSL}
    void main(){ vec2 p = floor(v*vec2(12.0,17.0))/vec2(12.0,17.0); float y = p.y*0.5+0.5, t = floor(uTime*14.0)/14.0;
      float n = vn(vec2(p.x*2.6+s, y*3.4 - t*3.6)) * 0.62 + vn(vec2(p.x*6.0-s, y*7.0 - t*6.0))*0.38;
      float w = abs(p.x + (n-0.5)*0.5*y)*(1.0+y*0.7); float f = (1.0-y*1.05) + (n-0.42)*1.05 - w*w*1.5;
      if (f < 0.16) discard;
      vec3 c = f > 0.82 ? vec3(1.0,0.97,0.74) : f > 0.6 ? vec3(1.0,0.82,0.34) : f > 0.36 ? vec3(1.0,0.54,0.16) : vec3(0.86,0.24,0.16);
      oA = vec4(c, f>0.36?0.55:0.3); ${SPECK} }`);
  add(eg, `in vec4 aPos, aSeed; uniform float uTime; out float l; ${CARD} void main(){ l = fract(uTime*(0.25+aSeed.x*0.3)+aSeed.y); vec3 p = aPos.xyz + vec3((aSeed.z-0.5)*0.9 + sin(l*7.0+aSeed.w*9.0)*0.35 - l*0.7, 0.4 + l*4.2, (aSeed.w-0.5)*0.5); float s = l>0.85?0.0:0.031*(aSeed.x>0.7?2.0:1.0); gl_Position = card(p, vec2(s)); }`,
    `${OUT} in float l; void main(){ oA = vec4(mix(vec3(1.0,0.86,0.45), vec3(0.95,0.28,0.14), l), 0.6*(1.0-l)); ${SPECK} }`);
  add(sg, `in vec4 aPos, aSeed; uniform float uTime; out vec2 v; out float l; out float m; ${LIGHT_GLSL}${CARD} void main(){ v = position.xy; l = fract(uTime*0.16+aSeed.y); vec3 p = aPos.xyz + vec3((aSeed.z-0.5)*0.5 - l*1.8 + sin(l*5.0+aSeed.w*9.0)*0.25, 1.6 + l*5.0, 0.0); float s = (0.3+l*0.75)*smoothstep(1.0,0.75,l)*aPos.w; m = lightAt(aPos.xz).a; gl_Position = card(p, vec2(s)); }`,
    `${OUT} in vec2 v; in float l; in float m; uniform vec2 uWorldTexel; ${BAYER_GLSL} void main(){ float d = dot(v,v); if (d>1.0 || (1.0-d*0.5)*(1.0-l*0.75) < bayer4(gl_FragCoord.xy+uWorldTexel)) discard; float k = v.y*0.5-v.x*0.35; vec3 c = k>0.25?vec3(0.46,0.38,0.48):k>-0.2?vec3(0.32,0.26,0.38):vec3(0.22,0.17,0.30); c = mix(c*0.55, c, m); c += vec3(0.5,0.2,0.05)*max(0.0,0.35-l); oA = vec4(c,0.0); ${SPECK} }`);
  const fires = [];
  const rebuild = () => {
    const n = Math.min(MAXF, fires.length);
    for (let i = 0; i < n; i++) {
      const f = fires[i];
      for (let k = 0; k < 2; k++) fPos.setXYZW(i * 2 + k, f.x + (k ? 0.42 : -0.12) * f.s, f.y - 0.1, f.z + (k ? 0.1 : 0), f.s * (k ? 0.62 : 1));
      for (let k = 0; k < 9; k++) ePos.setXYZW(i * 9 + k, f.x, f.y, f.z, f.s);
      for (let k = 0; k < 6; k++) sPos.setXYZW(i * 6 + k, f.x, f.y, f.z, f.s);
    }
    fg.instanceCount = n * 2; eg.instanceCount = n * 9; sg.instanceCount = n * 6; fPos.needsUpdate = ePos.needsUpdate = sPos.needsUpdate = true;
  };

  // Additive layer, tested by hand against the g-buffer depth.
  const DEPTH = 'uniform highp sampler2D uGD; uniform vec2 uGTexel; bool behind(float bias){ return texture(uGD, gl_FragCoord.xy*uGTexel).r < gl_FragCoord.z - bias; }';
  const strip = (n) => { const p = [], i = []; for (let k = 0; k <= n; k++) { p.push(k / n, 0, 0, k / n, 1, 0); if (k < n) i.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 1, k * 2 + 3, k * 2 + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setIndex(i); return g; };
  const addFx = (g, vertexShader, fragmentShader, uniforms) => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, vertexShader, fragmentShader, uniforms: { ...pipe.shared, ...pipe.depth, ...uniforms } })); m.frustumCulled = false; pipe.fx.add(m); return m; };
  const curtain = addFx(strip(256), 'uniform sampler2D uRad; uniform vec2 uC; uniform float uK; out vec2 v; void main(){ float th = position.x*6.2831853; float r = texelFetch(uRad, ivec2(int(mod(position.x*512.0,512.0)),0),0).r; v = vec2(position.x*r*6.28, position.y); gl_Position = projectionMatrix*viewMatrix*vec4(uC.x+cos(th)*r, position.y*(2.0+3.5*uK), uC.y+sin(th)*r, 1.0); }',
    `out vec4 o; in vec2 v; uniform float uK, uTime; uniform vec3 uCol; ${DEPTH}${BAYER_GLSL}${NOISE_GLSL} void main(){ if (uK < 0.01 || behind(0.0005)) discard; float s = vn(vec2(floor(v.x*8.0)/8.0*2.2, v.y*2.0 - uTime*3.0)); float a = (1.0-v.y)*(1.0-v.y)*(0.35+s)*uK; a = floor(a*5.0+bayer4(gl_FragCoord.xy))/5.0; o = vec4(uCol*uCol*a*0.8, 0.0); }`,
    { uRad: { value: lights.radTex }, uC: { value: new THREE.Vector2() }, uK: { value: 0 }, uCol: { value: V3(look.edgeGlow) } });
  const ag = strip(28);
  const arcs = Array.from({ length: 10 }, () => {
    const m = addFx(ag, 'uniform vec4 uArc; uniform vec3 uYaw; uniform vec2 uShape; out vec2 v; void main(){ v = position.xy; float a = uYaw.x + (position.x-0.5)*uYaw.z*uYaw.y; float r = mix(uShape.y, uArc.w, position.y)*(0.8+0.2*sin(position.x*3.14)); gl_Position = projectionMatrix*viewMatrix*vec4(uArc.xyz + vec3(sin(a)*r, 0.0, cos(a)*r),1.0); }',
      `out vec4 o; in vec2 v; uniform float uK; uniform vec3 uCol; uniform vec2 uShape; ${DEPTH}${BAYER_GLSL} void main(){ if (behind(0.004)) discard; float head = clamp(uK*2.4,0.0,1.0), tail = clamp(uK*2.2-0.75,0.0,1.0); if (v.x > head || v.x < tail) discard; float k = (v.x-tail)/(head-tail+0.001), w = 1.0 - uShape.x*sqrt(k)*sqrt(max(sin(v.x*3.14),0.0)); if (v.y < w) discard; float e = (v.y-w)/(1.0-w); float a = (0.25+0.75*k)*(e>0.78?1.0:e>0.45?0.6:0.3)*(1.0-smoothstep(0.75,1.0,uK)); a = floor(a*5.0+bayer4(gl_FragCoord.xy)*0.9)/5.0; o = vec4(mix(uCol, vec3(1.0), e>0.78?0.75:0.0)*a*1.6, 0.0); }`,
      { uArc: { value: new THREE.Vector4() }, uYaw: { value: new THREE.Vector3(0, 1, 2.9) }, uK: { value: 1 }, uCol: { value: V3('8fe8ff') }, uShape: { value: new THREE.Vector2(0.92, 0.75) } });
    m.visible = false; m.userData.t = 9; return m;
  });
  let arcN = 0;

  // Dust and sparks: opaque texel debris with simple ballistics.
  const MAXP = 900, pg = quadGeo(MAXP), pp = dyn(pg, 'aPos', MAXP), pc = dyn(pg, 'aCol', MAXP); pg.instanceCount = 0;
  add(pg, `in vec4 aPos, aCol; out vec4 c; ${CARD} void main(){ c = aCol; gl_Position = card(aPos.xyz, vec2(aPos.w*0.03125)); }`, `${OUT} in vec4 c; void main(){ oA = c; ${SPECK} }`);
  const P = Array.from({ length: MAXP }, () => ({ on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, l: 0, L: 1, s: 1, g: 9, c: [1, 1, 1], e: 0 })); let pn = 0;

  const fx = {
    addFire(o) { const f = { x: o.x, y: o.y || 0, z: o.z, s: o.s || 1 }; f.light = lights.add({ x: f.x, z: f.z + 0.3, r: (5.5 * f.s + 1.2) * (o.lr || 1), color: 'ff8a3c', i: 1.5 * f.s * (o.li || 1), flicker: 0.35 }); fires.push(f); rebuild(); return f; },
    removeFire(f) { const k = fires.indexOf(f); if (k < 0) return; lights.remove(f.light); fires.splice(k, 1); rebuild(); },
    // cls shapes the trail: thickness (how much of the band is filled), inner radius, life.
    slash(x, z, yaw, combo, color = '8fe8ff', r = 2.4, span = 2.9, heavy = false, cls = 'sword') { const c = ARC[cls] || ARC.sword, m = arcs[arcN++ % arcs.length], u = m.material.uniforms; m.userData.t = 0; m.visible = true; u.uArc.value.set(x, c.y, z, r); u.uYaw.value.set(yaw, combo & 1 ? -1 : 1, span + 0.35); u.uShape.value.set(Math.min(1, c.T * (heavy ? 1.08 : 1)), Math.min(r * 0.8, c.in)); m.userData.L = c.L * (heavy ? 1.45 : 1); u.uCol.value.copy(V3(color)); lights.flash({ x: x + Math.sin(yaw) * 1.4, z: z + Math.cos(yaw) * 1.4, r: 3.2 * (heavy ? 1.3 : 1), color, i: heavy ? 1.2 : 0.9, life: 0.22 }); },
    // burst({ x, y, z, n, color, speed, up, size (texels), life, grav, e (emissive 0..1) })
    burst({ x, y = 0.2, z, n = 8, color = 'c8b8b0', speed = 2, up = 2, size = 1, life = 0.5, grav = 7, e = 0 }) {
      const c = rgb(color).map((v) => v / 255);
      for (let i = 0; i < n; i++) { const p = P[pn++ % MAXP], a = Math.random() * 6.283, s = speed * (0.4 + Math.random() * 0.8); p.on = true; p.x = x; p.y = y; p.z = z; p.vx = Math.cos(a) * s; p.vz = Math.sin(a) * s; p.vy = up * (0.4 + Math.random() * 0.8); p.l = 0; p.L = life * (0.6 + Math.random() * 0.7); p.s = size; p.g = grav; p.c = c; p.e = e; }
    },
    update(dt, camX, camZ, domain) {
      uCam.value.set(camX, 0, camZ);
      const u = curtain.material.uniforms; u.uC.value.set(domain.cx, domain.cz); u.uK.value = domain.phase === 'wave' ? Math.min(1, domain.recoil * 1.3) : domain.charge * 0.4; curtain.visible = u.uK.value > 0.01;
      for (const m of arcs) if (m.visible) { const t = m.userData.t += dt; m.material.uniforms.uK.value = t / m.userData.L; if (t > m.userData.L) m.visible = false; }
      let k = 0;
      for (let i = 0; i < MAXP; i++) {
        const p = P[i]; if (!p.on) continue;
        p.l += dt; if (p.l > p.L) { p.on = false; continue; }
        p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        if (p.y < 0.03) { p.y = 0.03; p.vy *= -0.3; p.vx *= 0.6; p.vz *= 0.6; }
        pp.setXYZW(k, p.x, p.y, p.z, p.l > p.L * 0.7 ? Math.max(1, p.s - 1) : p.s); pc.setXYZW(k, p.c[0], p.c[1], p.c[2], p.e); k++;
      }
      pg.instanceCount = k; if (k) pp.needsUpdate = pc.needsUpdate = true;
    },
    setQuality(n) { ash.geometry.instanceCount = Math.min(q.ash, n.ash); motes.geometry.instanceCount = Math.min(q.motes, n.motes); },
  };
  for (const f of zone.fires) fx.addFire(f);
  return fx;
}

import * as THREE from 'three';
import { FLAG, TPM } from '../config.js';
import { rgb } from './px.js';
import { BAYER_GLSL, NOISE_GLSL, LIGHT_GLSL, HOLE_GLSL } from './shaders.js';

// Cloud puffs. Each instance is one camera-facing card shaded as a cluster of balls with real depth, so puffs sink into
// each other, into walls and into the ground instead of overlapping like stickers. All motion is in the vertex shader;
// the border shape comes from the same radius texture the light mask uses.
//   kind 'border' rolls along the domain edge, 'edge' is the static tower wall at the end of the world.
const VERT = /* glsl */`
in vec4 aSeed; in float aIdx;
uniform sampler2D uRad; uniform vec2 uC; uniform float uTime, uCount, uRecoil, uCharge, uWave, uEdgeKind;
out vec2 v; out vec3 vC; out vec3 vIn; out float vR; out vec4 vS; out float vRho; out float vTh;
float radAt(float a, int ch){ float x = fract(a/6.2831853)*512.0, i = floor(x); vec4 p = texelFetch(uRad, ivec2(int(i),0),0), q = texelFetch(uRad, ivec2(int(mod(i+1.0,512.0)),0),0); return ch==0 ? mix(p.r,q.r,x-i) : mix(p.g,q.g,x-i); }
void main(){
  v = position.xy*1.22; vS = aSeed;
  float dir = aSeed.y > 0.5 ? 1.0 : -1.0, th, rho, R, y, r;
  if (uEdgeKind < 0.5) {
    float rr = max(radAt(0.0,0), 6.0);
    th = 6.2831853*fract(aIdx*0.61803399 + dir*uTime*0.05*(0.4+aSeed.z)/rr);
    r = radAt(th,0);
    float lay = pow(aSeed.x, 0.85);
    rho = -0.1 + lay*5.6;
    float south = max(0.0, sin(th));
    R = mix(0.5, 1.75, smoothstep(0.0,0.75,lay))*(0.72+0.5*aSeed.w);
    float a = uTime*(0.28+0.3*aSeed.z)*-1.0 + aSeed.x*40.0;
    rho += cos(a)*0.32; y = R*0.35 + lay*aSeed.z*2.5 + sin(a)*0.3;
    y *= 1.0-0.4*south; R *= 1.0-0.16*south;
    R *= 0.93+0.09*sin(uTime*0.9+aSeed.y*30.0);
    if (aSeed.w > 0.9) {                                  // wisps: peel off and curl inwards
      float l = fract(uTime*0.11+aSeed.x*7.0); rho = mix(0.6,-2.6,l); y = 0.35+sin(l*3.1416)*0.9; R = 0.42*sin(l*3.1416)+0.02; th += dir*l*1.4/rr;
    }
    rho += uRecoil*(1.4+3.2*aSeed.z)*(1.0-0.4*lay) - uCharge*0.9*(1.0-lay); R *= 1.0+uRecoil*(0.5+0.5*aSeed.y); y += uRecoil*aSeed.z*2.2;
    if (aIdx > uCount) R = 0.0;
  } else {
    th = 6.2831853*fract(aIdx*0.61803399 + dir*uTime*0.0004*(0.4+aSeed.z));
    r = radAt(th,1);
    float south = smoothstep(0.1,0.9,sin(th)), lay = aSeed.x;
    rho = 1.0 + lay*8.5; R = (1.3+2.6*aSeed.w*aSeed.w)*(0.8+0.5*lay);
    float a = uTime*0.1 + aSeed.x*40.0;
    y = mix(0.4 + aSeed.z*aSeed.z*(3.5+lay*12.0), aSeed.z*1.6, south) + sin(a)*0.35; rho += cos(a)*0.4 + south*3.0; R *= 1.0-0.35*south;
  }
  vec2 dr = vec2(cos(th), sin(th));
  vC = vec3(uC.x+dr.x*(r+rho), y, uC.y+dr.y*(r+rho));
  vIn = vec3(-dr.x, 0.0, -dr.y); vR = R; vRho = rho; vTh = th;
  vec3 p = vC + vec3(1,0,0)*position.x*R*1.22 + vec3(0.0,0.6,-0.8)*position.y*R*1.22;
  gl_Position = projectionMatrix*viewMatrix*vec4(p,1.0);
}
`;
const FRAG = /* glsl */`
layout(location=0) out vec4 oA; layout(location=1) out vec4 oN;
in vec2 v; in vec3 vC; in vec3 vIn; in float vR; in vec4 vS; in float vRho; in float vTh;
uniform vec3 uRamp[7]; uniform float uTime, uEdgeKind, uDepthRange, uWave, uRecoil;
${BAYER_GLSL}${NOISE_GLSL}${LIGHT_GLSL}${HOLE_GLSL}
void main(){
  float best = -9.0; vec3 n = vec3(0.0); float a0 = vS.x*6.28 + uTime*0.12*(vS.y-0.5);
  for (int i=0;i<7;i++){
    float k = float(i), an = a0 + k*1.047 + vS.z*k*0.5; float rr = i==0 ? 0.78 : 0.30+0.20*fract(vS.w*7.0+k*0.37);
    vec2 c = i==0 ? vec2(0.0) : vec2(cos(an), sin(an))*(0.56+0.1*sin(uTime*0.5+k+vS.x*9.0)); float cz = i==0 ? 0.0 : 0.22;
    vec2 q = v-c; float d = rr*rr - dot(q,q);
    if (d > 0.0) { float z = sqrt(d)+cz; if (z > best) { best = z; n = vec3(q, sqrt(d))/rr; } }
  }
  if (best < -1.0) discard;
  float fl0 = vn(v*5.5 + vS.xy*30.0 + uTime*0.15); if (best < 0.16 && fl0 > 0.2+best*3.2) discard;      // frayed edge
  best += (fl0-0.5)*0.10;
  if (holed()) discard;
  // Billow detail in world scale, so a 4 m puff carries as many curls as a 1 m one.
  float bf = 1.15*vR + 0.9; vec2 bp = v*bf + vS.xy*40.0 + uTime*0.05;
  float b0 = abs(vn(bp)-0.5), bx = abs(vn(bp+vec2(0.12,0.0))-0.5), by = abs(vn(bp+vec2(0.0,0.12))-0.5);
  n = normalize(vec3(n.xy + vec2(b0-bx, b0-by)*-3.4, n.z)); best += (0.25-b0)*0.22;
  // Lean every bump towards the whole puff's normal: cauliflower, not a heap of pebbles.
  vec3 big = normalize(vec3(v*0.9, sqrt(max(0.05, 1.3-dot(v,v))))); n = normalize(mix(n, big, 0.62));
  vec3 N = normalize(vec3(n.x, 0.6*n.y + 0.8*n.z, -0.8*n.y + 0.6*n.z));
  vec3 P = vC + vec3(v.x, 0.6*v.y, -0.8*v.y)*vR + vec3(0.0,0.8,0.6)*best*vR;
  if (P.y < -0.4) discard;
  vec4 g = lightAt(P.xz + vIn.xz*1.4);
  float sd = uEdgeKind < 0.5 ? max(vRho,0.0) : 7.0;
  float face = 0.5+0.5*dot(N, normalize(vIn*0.85 + vec3(0.0,0.62,0.28)));
  float lit = uEdgeKind < 0.5 ? exp(-sd*0.36) : 0.0;
  lit = max(lit, g.a*0.75*(uEdgeKind < 0.5 ? 0.6 : 1.0));
  float hgt = clamp(P.y*0.22, 0.0, 1.0);
  float w = face*face*(0.10 + 1.02*lit*(1.0+0.35*uRecoil)) + 0.05*max(N.y,0.0) + (hgt-0.35)*0.16 + (fl0-0.5)*0.07 - b0*0.16 + min(0.3, dot(g.rgb, vec3(0.12)))*face*(1.0-0.8*lit);
  float loc = dot(g.rgb, vec3(0.333)); w = min(w, mix(1.0, 0.70, smoothstep(0.5, 1.6, loc)));   // beside the cinema: stay off the top of the ramp
  float moon = smoothstep(0.35,0.95, dot(N, normalize(vec3(-0.5,0.75,-0.35))))*(1.0-lit);
  w += moon*0.13*(0.4+hgt);
  float fl = 0.0;                                        // flashes deep inside, never on the lit rim
  for (int i=0;i<3;i++){ float T = uTime*0.37+float(i)*0.333, c = floor(T), f = fract(T); float at = h21(vec2(c,float(i)*7.0))*6.2832; float da = abs(atan(sin(vTh-at), cos(vTh-at)));
    fl += exp(-f*11.0)*(0.6+0.4*step(0.5,fract(f*23.0)))*smoothstep(uEdgeKind<0.5?0.5:0.35, 0.0, da); }
  fl *= (1.0-lit)*(0.35+0.65*vS.z);
  w += fl*0.5;
  float idx = clamp(w*6.4 + (bayer4(gl_FragCoord.xy+uWorldTexel)-0.5)*0.6, 0.0, 6.0); int i = int(floor(idx+0.5));
  vec3 c = uRamp[i];
  if (moon > 0.45 && lit < 0.3 && i > 1) c = mix(c, vec3(0.40,0.46,0.80), 0.35);
  c = mix(c, vec3(0.62,0.66,1.0)*(0.45+0.55*face), min(0.85, fl*0.9));
  oA = vec4(c, i >= 5 ? 0.12*lit+0.10*uRecoil : fl*0.25);
  oN = vec4(N*0.5+0.5, ${FLAG.UNLIT.toFixed(2)});
  gl_FragDepth = gl_FragCoord.z - best*vR/uDepthRange;
}
`;
export function createClouds(pipe, lights, look) {
  const make = (kind, n) => {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const s = new Float32Array(n * 4), idx = new Float32Array(n);
    for (let i = 0; i < n; i++) { idx[i] = i; for (let k = 0; k < 4; k++) { const v = Math.sin((i + 1) * [12.9898, 78.233, 37.719, 93.989][k] + kind * 11) * 43758.5453; s[i * 4 + k] = v - Math.floor(v); } }
    g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(s, 4)); g.setAttribute('aIdx', new THREE.InstancedBufferAttribute(idx, 1)); g.instanceCount = n;
    const ramp = look.clouds.map((h) => new THREE.Vector3(...rgb(h).map((x) => x / 255)));
    const mat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, uniforms: { ...pipe.shared, ...lights.uniforms, uRad: { value: lights.radTex }, uC: { value: new THREE.Vector2() }, uCount: { value: n }, uRecoil: { value: 0 }, uCharge: { value: 0 }, uWave: { value: 0 }, uEdgeKind: { value: kind }, uDepthRange: { value: pipe.camera.far - pipe.camera.near }, uRamp: { value: ramp } } });
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.userData.noShadow = true; m.renderOrder = 5;
    pipe.scene.add(m);
    return { m, g, mat, n };
  };
  const border = make(0, 1900), edge = make(1, 2200);
  return {
    border, edge, off: false,   // off: no border at all (the Sanctum)
    update(domain) {
      const u = border.mat.uniforms; u.uC.value.set(domain.cx, domain.cz); edge.mat.uniforms.uC.value.set(domain.cx, domain.cz);
      u.uRecoil.value = domain.recoil; u.uCharge.value = domain.charge;
      const c = Math.min(border.n, Math.round(domain.radius * 6.283 * 4.6)); u.uCount.value = c; border.g.instanceCount = this.off || (domain.full && domain.phase === 'idle') ? 0 : c;
    },
  };
}
void TPM;

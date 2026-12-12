// Shared GLSL. LIGHT_GLSL is THE light chunk: anything that wants to be lit samples the grid through lightAt().
export const BAYER_GLSL = /* glsl */`
float bayer4(vec2 p){ ivec2 q = ivec2(mod(floor(p), 4.0)); int i = q.y*4+q.x;
  int m[16] = int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5); return (float(m[i])+0.5)/16.0; }
`;
export const NOISE_GLSL = /* glsl */`
float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
`;
// rgb = sum of every light there, a = how far inside the domain (0 murk .. 1 claimed)
export const LIGHT_GLSL = /* glsl */`
uniform sampler2D uLightGrid; uniform vec4 uGrid; // originX, originZ, 1/sizeX, 1/sizeZ
vec4 lightAt(vec2 xz){ return texture(uLightGrid, (xz - uGrid.xy) * uGrid.zw); }
`;
export const HOLE_GLSL = /* glsl */`
uniform vec4 uHole;  // hero centre in target texels (xy), radius in texels, window depth
uniform vec2 uWorldTexel;
bool holed(){
  if (uHole.z <= 0.0 || gl_FragCoord.z > uHole.w) return false;
  float d = length((gl_FragCoord.xy - uHole.xy) * vec2(1.0, 0.82)) / uHole.z;
  return d < 1.0 && bayer4(gl_FragCoord.xy + uWorldTexel) > smoothstep(0.62, 1.0, d);
}
`;
export const FULL_VERT = /* glsl */`
uniform vec2 uUsed; out vec2 vUv;
void main(){ vUv = (position.xy*0.5+0.5)*uUsed; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

export const GBUF_VERT = /* glsl */`
in vec4 tone;
out vec2 vUv; out vec3 vN; out vec3 vW; out vec4 vTone; out vec4 vInst;
#include <batching_pars_vertex>
void main(){
  vec4 p = vec4(position, 1.0); vec3 n = normal; vInst = vec4(1.0, 0.0, 0.0, 0.0);
  #ifdef USE_BATCHING
    float id = getIndirectIndex(gl_DrawID);
    mat4 bm = getBatchingMatrix(id);
    p = bm * p; n = mat3(bm) * n;
    #ifdef USE_BATCHING_COLOR
      int sz = textureSize(batchingColorTexture, 0).x; int j = int(id);
      vInst = texelFetch(batchingColorTexture, ivec2(j % sz, j / sz), 0);
    #endif
  #endif
  p = modelMatrix * p; n = mat3(modelMatrix) * n;
  vW = p.xyz; vN = n; vUv = uv; vTone = tone;
  gl_Position = projectionMatrix * viewMatrix * p;
}
`;
// instance vec4, scenery: x brightness, y burnt, z cracked, w flash
// instance vec4, actors:  x kind (KIND in chibi.js), y status tint (TINT in chibi.js), z dissolve 0..1, w flash
export const GBUF_FRAG = /* glsl */`
layout(location=0) out vec4 oA; layout(location=1) out vec4 oN;
in vec2 vUv; in vec3 vN; in vec3 vW; in vec4 vTone; in vec4 vInst;
uniform sampler2D uAtlas; uniform float uFlag; uniform float uTime; uniform float uCut;
${BAYER_GLSL}${NOISE_GLSL}${HOLE_GLSL}
void main(){
  vec4 t = texture(uAtlas, vUv);
  if (t.a < 0.003) discard;
  if (uCut > 0.5 && vW.y > 0.9 && holed()) discard;
  vec3 n = normalize(vN);
  bool actor = uFlag > 0.7 && uFlag < 0.9; float flag = uFlag;
  vec3 c = t.rgb * vTone.rgb * (actor ? 1.0 : vInst.x);
  float e = max(vTone.a, t.a < 0.999 ? t.a : 0.0);
  vec2 p = abs(n.y) > 0.6 ? vW.xz*vec2(16.0,12.8) : vec2(vW.x*16.0 + vW.z*12.8, -vW.y*9.6);
  p = floor(p + 0.01);
  if (actor) {
    float kind = floor(vInst.x + 0.5);
    bool gh = kind > 5.5 && kind < 7.5;
    flag = kind < 1.5 ? 0.80 : kind < 2.5 || gh ? 0.74 : (212.0 + (kind < 5.5 ? kind - 3.0 : kind - 5.0))/255.0;   // elites: 212 + their index in ELITE_ORDER
    if (gh) { if (bayer4(gl_FragCoord.xy + uWorldTexel) > 0.42 - vInst.z*0.42) discard; float l = dot(c, vec3(0.5,0.6,0.5)); c = kind > 6.5 ? vec3(1.0,0.25,0.7)*(0.35+l) : vec3(0.2,0.9,1.0)*(0.35+l); e = 0.35; }
    else if (vInst.z > 0.001) {
      float dn = h21(floor(gl_FragCoord.xy*0.5) + floor(uWorldTexel*0.5) + 3.0)*0.62 + clamp(1.0 - vW.y*0.5, 0.0, 1.0)*0.38;
      if (dn < vInst.z) discard; if (dn < vInst.z + 0.16) { c = mix(vec3(1.0,0.62,0.95), vec3(0.65,0.95,1.0), step(0.5, h21(p))); e = 0.8; }
    }
    float tt = floor(vInst.y + 0.5), l = dot(c, vec3(0.3,0.5,0.2));
    if (tt > 0.5 && e < 0.3) {
      if (tt < 1.5) { c = mix(c, vec3(1.0,0.45,0.12)*(0.35+l*1.5), 0.5 + 0.2*sin(uTime*14.0 + p.y*0.6)); e = max(e, 0.12); }
      else if (tt < 2.5) c = mix(c, vec3(0.35,0.72,1.0)*(0.3+l*1.4), 0.55);
      else if (tt < 3.5) { float z = step(0.93, h21(floor(p*0.34) + floor(uTime*13.0))); c = mix(c, vec3(0.62,0.40,1.0)*(0.3+l*1.4), 0.45); c = mix(c, vec3(1.0), z); e = max(e, z*0.8); }
      else if (tt < 4.5) { c = mix(vec3(0.45,0.80,1.0), vec3(0.92,0.99,1.0), smoothstep(0.1,0.7,l + 0.3*step(0.8, h21(floor(p*0.5))))); e = max(e, 0.1); }
      else if (tt < 5.5) c = mix(c, vec3(0.85,0.10,0.18)*(0.35+l*1.5), step(0.6, vn(p*0.35))*0.85);
    }
  }
  if (!actor && vInst.z > 0.01) {
    vec2 ct = floor(p/32.0), cq = mod(p, 32.0); float ch0 = h21(ct+3.0); if (fract(ch0*8.0) > 0.5) cq.x = 31.0-cq.x; if (fract(ch0*16.0) > 0.5) cq.y = 31.0-cq.y;
    float k = ch0 > 0.8 ? 1.0 : texelFetch(uAtlas, ivec2(32.0 + cq.x, cq.y), 0).r;
    if (k < 0.2) c *= mix(1.0, 0.38, vInst.z); else if (k < 0.8) c = mix(c, c*1.25+0.04, vInst.z);
  }
  if (!actor && vInst.y > 0.01) {
    float l = dot(c, vec3(0.3,0.5,0.2));
    float g = vn(p*0.16);
    vec3 ch = mix(vec3(0.15,0.11,0.17), vec3(0.46,0.36,0.38), smoothstep(0.15,0.85,l));
    float k = vInst.y * smoothstep(0.16, 0.3, g + 0.14);
    c = mix(c, ch, step(0.5, k + (bayer4(p)-0.5)*0.5));
    e *= 1.0 - vInst.y;
    float em = h21(floor(p*0.5)+7.0);
    if (em > 0.975 && g > 0.45) { c = vec3(1.0, 0.42 + 0.2*sin(uTime*2.0 + em*900.0), 0.16); e = 0.75; }
  }
  c = mix(c, vec3(1.0, 0.96, 0.88), vInst.w); e = max(e, vInst.w*0.7);
  oA = vec4(c, e); oN = vec4(n*0.5+0.5, flag);
}
`;
export const GROUND_FRAG = /* glsl */`
layout(location=0) out vec4 oA; layout(location=1) out vec4 oN;
in vec2 vUv; uniform sampler2D uMap;
void main(){ vec4 t = texture(uMap, vUv); oA = vec4(t.rgb, 0.0); oN = vec4(0.5, 1.0, 0.5, t.a < 0.75 ? 0.55 : 1.0); }
`;
export const SHADOW_FRAG = /* glsl */`
// WebGL2 refuses the draw if a bound colour target gets no output, so write one.
out vec4 o; in vec2 vUv; uniform sampler2D uAtlas; void main(){ if (texture(uAtlas, vUv).a < 0.003) discard; o = vec4(1.0); }
`;

export const LIT_FRAG = /* glsl */`
out vec4 oC; in vec2 vUv;
uniform sampler2D uA, uN; uniform highp sampler2D uD; uniform highp sampler2D uShadow;
uniform vec2 uTexel, uUsed, uWorldTexel; uniform vec2 uHalf; // half view size in metres
uniform vec3 uCam; uniform float uNear, uFar, uTime;
uniform mat4 uShadowMat; uniform vec3 uSun; uniform float uShadowOn, uShadowTexel;
uniform vec3 uInKey, uInAmb, uOutKey, uOutAmb, uFog, uRim, uEdgeGlow, uInk; uniform float uOutSat, uFogI;
uniform vec4 uHole; uniform highp sampler2D uHD;
${BAYER_GLSL}${NOISE_GLSL}${LIGHT_GLSL}
const vec3 UP = vec3(0.0, 0.6, -0.8), FWD = vec3(0.0, -0.8, -0.6);
vec3 posAt(vec2 uv, float d){ vec2 s = (uv/uUsed*2.0-1.0)*uHalf; return uCam + vec3(s.x,0.0,0.0) + UP*s.y + FWD*(uNear + d*(uFar-uNear)); }
float shadow(vec3 P, vec3 n){
  if (uShadowOn < 0.5) return 1.0;
  vec4 s = uShadowMat * vec4(P + n*0.09, 1.0); vec3 q = s.xyz*0.5+0.5;
  if (q.x<0.0||q.y<0.0||q.x>1.0||q.y>1.0) return 1.0;
  float k = 0.0; q.z -= 0.0012;
  k += step(q.z, texture(uShadow, q.xy).r);
  k += step(q.z, texture(uShadow, q.xy+vec2(uShadowTexel,0.0)).r);
  k += step(q.z, texture(uShadow, q.xy+vec2(0.0,uShadowTexel)).r);
  return k/3.0;
}
const vec3 ELITE_C[14] = vec3[14](vec3(1.0,0.10,0.62), vec3(1.3,0.34,0.04), vec3(0.30,1.0,0.10), vec3(0.75,0.85,1.15), vec3(1.15,1.2,1.35), vec3(0.45,1.25,1.05), vec3(0.25,0.65,1.45), vec3(1.35,0.05,0.16), vec3(1.35,1.0,0.08), vec3(0.75,0.35,1.45), vec3(1.45,0.12,0.0), vec3(1.35,1.2,0.6), vec3(0.9,0.62,1.35), vec3(0.35,1.35,0.9));
void main(){
  vec4 A = texture(uA, vUv), N = texture(uN, vUv); float d = texture(uD, vUv).r;
  if (d >= 1.0) { oC = vec4(vec3(0.004,0.003,0.010), 1.0); return; }
  vec3 alb = A.rgb*A.rgb; float f = N.a;
  if (f < 0.2) { oC = vec4(alb*(1.0+3.0*A.a), 1.0); return; }
  vec3 n = normalize(N.xyz*2.0-1.0), P = posAt(vUv, d);
  bool actor = f > 0.7 && f < 0.9, unlit = f < 0.4, wet = f > 0.45 && f < 0.65;

  float dark = 0.0, topRim = 0.0, lip = 0.0, ink = 0.0, who = 0.0, hink = 0.0, hedge = 0.0, gedge = 0.0; bool me = actor && abs(f-0.80) < 0.015;
  float hd = texture(uHD, vUv).r; bool hid = hd < 0.99999 && d < hd - 0.0016 && !me;
  vec2 o[4] = vec2[4](vec2(0.0,1.0), vec2(0.0,-1.0), vec2(1.0,0.0), vec2(-1.0,0.0));
  for (int i=0;i<4;i++){
    vec2 q = vUv + o[i]*uTexel; float dq = texture(uD, q).r; vec4 Nq = texture(uN, q);
    vec3 Pq = posAt(q, dq), nq = normalize(Nq.xyz*2.0-1.0); float s = dot(n, Pq-P);
    bool aq = Nq.a > 0.7 && Nq.a < 0.9;
    if (dq > 0.9999) s = -1.0;
    if (s < -0.28 && Nq.a > 0.2) { dark = 1.0; if (i==0) topRim = 1.0; }
    if (me && (!aq || dq > d + 0.35/(uFar-uNear))) hedge = 1.0;
    if (aq && !actor && dq < d) { ink = 1.0; if (abs(Nq.a-0.80) < 0.015) hink = 1.0; who = max(who, abs(Nq.a-0.80) < 0.015 ? 0.0 : Nq.a); }
    if (i==1 && n.y > 0.6 && nq.z > 0.5 && abs(s) < 0.25) lip = 1.0;
    if (hid && texture(uHD, q).r > 0.99999) gedge = 1.0;
  }
  if (unlit) { oC = vec4(alb*(1.0+3.0*A.a)*(1.0 - 0.16*dark*(1.0-topRim)), 1.0); return; }
  float holeD = length((vUv/uTexel - uHole.xy)*vec2(1.0,0.82));
  if (uHole.z > 0.0 && holeD > uHole.z*0.5 && holeD < uHole.z*1.06) { dark = 0.0; lip = 0.0; }

  float ao = 1.0;
  #if AO
    float occ = 0.0;
    vec2 k[8] = vec2[8](vec2(3,0),vec2(-3,0),vec2(0,3),vec2(0,-3),vec2(6,5),vec2(-6,5),vec2(6,-5),vec2(-6,-5));
    for (int i=0;i<8;i++){ vec2 q = vUv + k[i]*uTexel; vec3 v = posAt(q, texture(uD, q).r) - P; float l = length(v);
      occ += max(0.0, dot(n, v)/(l+0.05) - 0.12) * smoothstep(1.7, 0.3, l); }
    ao = 1.0 - min(0.62, occ*0.26);
  #endif

  vec4 g0 = lightAt(P.xz), g = lightAt(P.xz + n.xz*0.55);
  float m = smoothstep(0.02, 0.98, actor ? max(g0.a, g.a) : g0.a);
  float sh = shadow(P, n), nl = max(dot(n, uSun), 0.0);
  float dap = 0.80 + 0.42*smoothstep(0.3, 0.72, vn(P.xz*0.13 + vec2(uTime*0.03, 0.0)));   // light drifts across the claimed streets in pools
  float key = floor(nl*sh*6.0 + 0.5)/6.0;
  vec3 wc = alb*(uInAmb*(0.72+0.28*n.y+0.12*n.z)*ao + uInKey*key*dap*(0.55+0.45*ao));
  float lum = dot(alb, vec3(0.3,0.55,0.15));
  vec3 dc = mix(vec3(lum), alb, uOutSat);
  dc = dc*(uOutAmb*(0.7+0.5*n.y)*ao + uOutKey*key);

  // Murk: low drifting fog behind black silhouettes is what keeps the dark readable.
  vec2 fp = P.xz*vec2(0.11,0.16);
  float fg = vn(fp + vec2(uTime*0.05, uTime*0.02)) * 0.65 + vn(fp*2.3 - vec2(uTime*0.07, 0.0))*0.35;
  fg = smoothstep(0.34, 0.82, fg) * exp(-max(P.y,0.0)*0.55);
  dc = mix(dc, uFog*uFogI, clamp(fg*0.75, 0.0, 0.75));
  dc += uFog*uFogI*0.10*exp(-max(P.y,0.0)*0.2);

  vec3 c = mix(dc, wc, m);
  float hf = exp(-max(P.y-1.2,0.0)*0.22);
  c += alb*g.rgb*hf*(0.65+0.35*max(n.y,0.0))*ao*mix(1.0,0.75,m);
  c = mix(c, c*(uInk*0.9+0.04), dark*mix(0.45, 0.72, m)*(actor?0.0:1.0)*(1.0-topRim*(1.0-m)));
  c += (uRim*(0.35+lum) )*topRim*(1.0-m)*(actor?1.6:1.0);
  c *= 1.0 + lip*(0.30*m + 0.45*(1.0-m));
  c += uEdgeGlow*alb*smoothstep(0.5,0.0,abs(m-0.5))*0.5*hf;

  if (wet) {
    float sk = vn(vec2(P.x*0.9 - P.z*0.3 + uTime*0.06, P.z*2.6)); vec3 R = mix(vec3(0.012,0.013,0.04), vec3(0.05,0.05,0.13), m) + mix(vec3(0.03,0.035,0.09), vec3(0.30,0.20,0.20), m)*smoothstep(0.55,0.8,sk)*0.7;
    #if SSR
      float ph = sin(P.z*9.0 + uTime*1.3 + sin(P.x*3.0+uTime))*0.6;
      float z0 = uNear + d*(uFar-uNear);
      for (int i=1;i<24;i++){ float t = float(i)*0.28; vec2 q = vUv + vec2(ph, t*0.96*16.0)*uTexel;
        if (q.y > uUsed.y) break;
        float dq = texture(uD, q).r, z = uNear + dq*(uFar-uNear), rz = z0 - 0.28*t;
        if (z < rz + 0.05 && z > rz - 1.4) { vec4 a = texture(uA, q); vec3 Q = posAt(q, dq); vec4 gl = lightAt(Q.xz); R = a.rgb*a.rgb*(mix(uOutAmb*1.4, uInAmb+uInKey*0.35, gl.a) + gl.rgb*0.8 + 3.0*a.a)*0.85; break; } }
    #endif
    float gl = step(0.985, vn(floor(P.xz*vec2(16.0,12.8))*vec2(0.11,0.4) + uTime*vec2(0.5,0.9)));
    c = c*0.22 + R + gl*(0.10+0.5*m);
  }
  // The hero wears black: a cool rim on his own edge texel and a cool outline around him, strongest in the dark.
  if (hedge > 0.5) c = c*1.25 + vec3(0.09,0.13,0.26)*(1.0-0.55*m);
  c = mix(c, alb*(1.2+3.3*A.a*A.a), min(1.0, A.a*1.6));
  if (ink > 0.5) {
    c = mix(uInk*uInk*0.5, vec3(0.0), 0.2);
    // Anomalies are outlined in a colour that is not there: strongest in the murk, always on for elites.
    if (who > 0.83) c = ELITE_C[clamp(int(who*255.0 + 0.5) - 212, 0, 13)]*(0.75 + 0.35*sin(uTime*6.0 + P.x*2.0));
    else if (hink > 0.5 && who < 0.5) c = mix(vec3(0.15,0.19,0.34), c, m*0.75);
    else if (who > 0.5) c = mix(vec3(0.30,0.12,0.92)*(0.75 + 0.5*step(0.5, h21(floor(vUv/uTexel*0.25) + floor(uTime*7.0)))), c, smoothstep(0.15, 0.75, m));
  }
  // Buried hero: a 1-texel outline and a screen-door ghost of him through whatever stands in front.
  if (hid) { vec3 gh = vec3(0.60,0.80,1.0); if (gedge > 0.5) c = gh*1.15; else if (bayer4(gl_FragCoord.xy + uWorldTexel) < 0.5) c = mix(c, gh*0.42, 0.65); }
  oC = vec4(max(c, 0.0), 1.0);
}
`;
export const BRIGHT_FRAG = /* glsl */`
out vec4 oC; in vec2 vUv; uniform sampler2D uT; uniform vec2 uTexel; uniform float uThresh;
void main(){ vec3 c = vec3(0.0); for (int j=0;j<2;j++) for (int i=0;i<2;i++) c += min(texture(uT, vUv + (vec2(i,j)-0.5)*uTexel).rgb, vec3(6.0));
  c *= 0.25; float l = max(c.r, max(c.g, c.b)); oC = vec4(c*max(0.0, l-uThresh)/(l+0.001), 1.0); }
`;
export const BLUR_FRAG = /* glsl */`
out vec4 oC; in vec2 vUv; uniform sampler2D uT; uniform vec2 uDir; uniform vec2 uUsed;
vec3 s(vec2 o){ return texture(uT, min(vUv+o, uUsed)).rgb; }
void main(){ oC = vec4(s(vec2(0.0))*0.294 + (s(uDir*1.333)+s(-uDir*1.333))*0.353, 1.0); }
`;
export const GRADE_FRAG = /* glsl */`
out vec4 oC; in vec2 vUv; uniform sampler2D uT, uB0, uB1, uB2; uniform vec2 uUsed, uTexel, uWorldTexel;
uniform float uSat, uContrast, uLevels, uBloom, uFade, uPulse; uniform vec3 uTint;
${BAYER_GLSL}
void main(){
  vec3 c = texture(uT, vUv).rgb + (texture(uB0, vUv).rgb*0.5 + texture(uB1, vUv).rgb*0.45 + texture(uB2, vUv).rgb*0.4)*uBloom;
  vec3 t0 = c*(1.0+c*0.16)/(1.0+c*0.62); float pk = max(c.r, max(c.g, c.b)), tp = pk*(1.0+pk*0.16)/(1.0+pk*0.62);
  c = mix(t0, c*(tp/max(pk, 0.001)), 0.55);
  c = sqrt(max(c, 0.0));
  float l = dot(c, vec3(0.3,0.55,0.15));
  c = mix(vec3(l), c, uSat) * uTint; c = (c-0.42)*uContrast+0.42;
  vec2 v = vUv/uUsed*2.0-1.0; float vg = dot(v*vec2(0.72,0.8), v*vec2(0.72,0.8));
  c *= mix(vec3(1.0), vec3(0.42,0.36,0.56), smoothstep(0.35, 1.25, vg)); c *= 1.0 + uPulse;
  c = max(c, 0.0);
  float b = bayer4(gl_FragCoord.xy + uWorldTexel) - 0.5;
  c = floor(c*uLevels + 0.5 + b*0.6)/uLevels;
  oC = vec4(mix(c, vec3(0.055,0.035,0.10), uFade), 1.0);
}
`;
export const BLIT_FRAG = /* glsl */`
out vec4 oC; uniform sampler2D uT; uniform vec2 uAlloc, uUsedPx, uSub, uScreen; uniform float uScale;
void main(){
  vec2 t = (gl_FragCoord.xy - uScreen*0.5)/uScale + uUsedPx*0.5 + uSub;
  vec2 f = fract(t); vec2 q = floor(t) + 0.5 + sign(f-0.5)*max(vec2(0.0), abs(f-0.5) - (0.5 - 0.5/uScale))*uScale;
  oC = vec4(texture(uT, q/uAlloc).rgb, 1.0);
}
`;

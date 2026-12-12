import * as THREE from 'three';
import { rgb } from './px.js';
import { BAYER_GLSL } from './shaders.js';

// The layer that explains the fight, drawn after lighting so it reads the same in the light and in the dark.
//   shapes: telegraphs, shock rings and glows on the ground      bolts: jagged lightning       quads: numbers and bars
// Each is one instanced draw. Call begin(), push what exists this frame, end().
const inst = (n) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = 0; void n; return g; };
const attr = (g, k, n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; };
const lin = (h) => rgb(h).map((v) => (v / 255) ** 2);
const SHAPE = { circle: 0, cone: 1, line: 2, cross: 3, ring: 4 };
export const STYLE = { danger: 0, shock: 1, friend: 2, pool: 3, shade: 4 };
const DEPTH = 'uniform highp sampler2D uGD; uniform vec2 uGTexel; bool behind(float b){ return texture(uGD, gl_FragCoord.xy*uGTexel).r < gl_FragCoord.z - b; }';
// 3x5 digits with a 1 px outline
const DIG = { 0: '### #.# #.# #.# ###', 1: '.#. ##. .#. .#. ###', 2: '### ..# ### #.. ###', 3: '### ..# .## ..# ###', 4: '#.# #.# ### ..# ..#', 5: '### #.. ### ..# ###', 6: '### #.. ### #.# ###', 7: '### ..# ..# .#. .#.', 8: '### #.# ### #.# ###', 9: '### #.# ### ..# ###', '+': '... .#. ### .#. ...', '!': '.#. .#. .#. ... .#.', v: '### ### .#. ... ...', ':': '... .#. ... .#. ...' };
const GLYPHS = Object.keys(DIG);

export function createOverlay(pipe) {
  const MS = 160, MB = 48, MQ = 900;
  const mk = (g, vs, fs, u = {}, o = {}) => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: vs, fragmentShader: fs, uniforms: { ...pipe.shared, ...pipe.depth, ...u } })); m.frustumCulled = false; m.renderOrder = o.order || 0; pipe.fx.add(m); return m; };

  // ---- ground shapes ----
  const sg = inst(MS), sA = attr(sg, 'aA', MS), sB = attr(sg, 'aB', MS), sC = attr(sg, 'aC', MS), sD = attr(sg, 'aD', MS);
  mk(sg, /* glsl */`in vec4 aA, aB, aC, aD; out vec2 vP; flat out vec4 fA, fB, fC, fD;
    void main(){ float ext = (aA.w > 1.5 && aA.w < 3.5 ? aB.y + aB.z : aB.x + aB.z) + 0.3; vP = position.xy*ext; fA = aA; fB = aB; fC = aC; fD = aD; gl_Position = projectionMatrix*viewMatrix*vec4(aA.x + vP.x, 0.02, aA.y + vP.y, 1.0); }`,
    /* glsl */`out vec4 o; in vec2 vP; flat in vec4 fA, fB, fC, fD; uniform float uTime; uniform vec2 uWorldTexel; ${DEPTH}${BAYER_GLSL}
    float box(vec2 p, vec2 b){ vec2 d = abs(p)-b; return max(d.x, d.y); }
    void main(){ if (behind(0.00035)) discard;
      vec2 w = fA.xy + vP; w = (floor(w*vec2(16.0,12.8))+0.5)/vec2(16.0,12.8); vec2 p = w - fA.xy; float s = sin(fA.z), c = cos(fA.z); vec2 q = vec2(p.x*c - p.y*s, p.x*s + p.y*c);
      float t = fA.w, d, k = 0.0, l = length(p); // k: 0 at the source .. 1 at the rim
      if (t < 0.5) { d = l - fB.x; k = l/fB.x; }
      else if (t < 1.5) { float a = abs(atan(q.x, q.y)); d = max(l - fB.x, (a - fB.y*0.5)*l); k = l/fB.x; }
      else if (t < 2.5) { d = box(q - vec2(0.0, fB.y*0.5), vec2(fB.z*0.5, fB.y*0.5)); k = q.y/fB.y; }
      else if (t < 3.5) { d = min(box(q, vec2(fB.z*0.5, fB.y)), box(q, vec2(fB.y, fB.z*0.5))); k = max(abs(q.x),abs(q.y))/fB.y; }
      else { d = abs(l - fB.x) - fB.z*0.5; k = 0.0; }
      if (d > 0.0) discard; float b = bayer4(gl_FragCoord.xy + uWorldTexel), px = 1.0/14.0, a = 0.0; vec3 col = fC.rgb;
      float pr = fB.w;
      if (fD.x < 0.5) {                                   // danger
        float line = step(-px*1.6, d), hatch = step(0.62, fract((w.x + w.y)*1.15 - uTime*0.7)), fill = step(k, pr), hot = smoothstep(0.86, 1.0, pr);
        float front = fill*step(pr - 0.07, k)*step(t, 3.5);
        a = max(line*0.95, max((fill*0.40 + hatch*0.16 + 0.10) > b ? 0.62 : 0.10, front*0.85)); col = mix(col, vec3(1.0,0.85,0.75), max(hot*0.55, line*0.18 + front*0.3)); a = max(a, hot*0.6);
        col *= 1.15;
      } else if (fD.x < 1.5) {                            // shock ring / blast
        float rim = smoothstep(0.62, 1.0, k), y = 1.0 - pr; a = (rim*rim*1.15 + 0.22*y)*y; a = floor(a*5.0 + b)/5.0; col = mix(col, vec3(1.0,0.98,0.92), rim*y*0.6)*(1.0 + y); if (t > 3.5) { a = (1.0 - pr)*(abs(d) < px*2.0 ? 0.5 : b < 0.7 ? 1.0 : 0.6); }
      } else if (fD.x < 2.5) { float line = step(-px*1.5, d); a = max(line*0.5, (0.16 + 0.22*step(k, pr)) > b ? 0.4 : 0.0); }
      else if (fD.x < 3.5) { float n = fract(sin(dot(floor(w*vec2(5.0,4.0)), vec2(12.9,78.2)))*43758.5); float h = (1.0-k*k)*(0.55+0.3*sin(uTime*5.0+n*6.28)); a = h > b ? 0.75 : 0.15*step(k,0.95); col = mix(col, vec3(1.0,0.75,0.25), step(0.55,h)*0.7); a *= 1.0 - smoothstep(0.8, 1.0, pr); }
      else { a = (1.0-k)*0.75 > b ? 0.6 : 0.0; col = vec3(0.0); }
      a *= fC.w; if (a < 0.01) discard; o = vec4(col*a, a); }`, {}, { order: 1 });
  let sn = 0; const colors = new Map(), col = (h) => { let c = colors.get(h); if (!c) colors.set(h, c = lin(h)); return c; };

  // ---- lightning ----
  const SEG = 14, pos = [], idx = []; for (let i = 0; i <= SEG; i++) { pos.push(i / SEG, -1, 0, i / SEG, 1, 0); if (i < SEG) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
  const bg = new THREE.InstancedBufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); bg.setIndex(idx); bg.instanceCount = 0;
  const bA = attr(bg, 'aA', MB), bB = attr(bg, 'aB', MB), bC = attr(bg, 'aC', MB);
  mk(bg, /* glsl */`in vec4 aA, aB, aC; out vec2 v; flat out vec4 fC; uniform float uTime; float h(float n){ return fract(sin(n)*43758.5453); }
    void main(){ float x = position.x, i = floor(x*${SEG}.0+0.5), sd = aB.x + floor(uTime*24.0)*7.0; vec3 a = vec3(aA.x, aB.y, aA.y), b = vec3(aA.z, aB.z, aA.w), p = mix(a, b, x); vec3 d = b - a; float L = length(d)+0.001;
      vec2 sdir = normalize(vec2(d.x, d.y*0.6 - d.z*0.8)+vec2(0.0001)), sn = vec2(-sdir.y, sdir.x); float j = (h(i*3.1+sd)-0.5)*min(1.5, L*0.28)*sin(x*3.1416)*aB.w;
      vec2 o2 = sn*(j + position.y*aC.w*0.0625*1.5); v = vec2(x, position.y); fC = aC; p += vec3(1,0,0)*o2.x + vec3(0.0,0.6,-0.8)*o2.y; gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.0); }`,
    'out vec4 o; in vec2 v; flat in vec4 fC; void main(){ float k = abs(v.y); vec3 c = mix(vec3(1.0), fC.rgb, step(0.34, k)); o = vec4(c*1.7, k > 0.34 ? 0.35 : 0.9); }', {}, { order: 3 });
  const bolts = [];

  // ---- screen quads: digits and bars ----
  const cw = 5, ch = 7, tw = 128, th = 16, d = new Uint8Array(tw * th * 4), put = (x, y, v, a) => { const k = (y * tw + x) * 4; d[k] = d[k + 1] = d[k + 2] = v; d[k + 3] = a; };
  GLYPHS.forEach((g, n) => { const rows = DIG[g].split(' '), on = (x, y) => rows[y]?.[x] === '#'; for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { const X = x - 1, Y = y - 1; if (on(X, Y)) put(n * 6 + x, y, 255, 255); else if (on(X - 1, Y) || on(X + 1, Y) || on(X, Y - 1) || on(X, Y + 1) || on(X - 1, Y - 1) || on(X + 1, Y + 1) || on(X + 1, Y - 1) || on(X - 1, Y + 1)) put(n * 6 + x, y, 0, 255); } });
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) put(120 + x, y, 255, 255);
  const tex = new THREE.DataTexture(d, tw, th, THREE.RGBAFormat); tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.needsUpdate = true;
  const qg = inst(MQ), qA = attr(qg, 'aA', MQ), qB = attr(qg, 'aB', MQ), qC = attr(qg, 'aC', MQ), qD = attr(qg, 'aD', MQ);
  mk(qg, /* glsl */`in vec4 aA, aB, aC, aD; out vec2 vUv; flat out vec4 fC; uniform vec2 uView; void main(){ vec4 c = projectionMatrix*viewMatrix*vec4(aA.xyz, 1.0); vec2 p = floor((c.xy*0.5+0.5)*uView + 0.5) + aB.xy + (position.xy*0.5+0.5)*aB.zw; gl_Position = vec4(p/uView*2.0-1.0, 0.0, 1.0); vUv = (aD.xy + vec2(position.x*0.5+0.5, 0.5-position.y*0.5)*aD.zw)/vec2(${tw}.0,${th}.0); fC = aC; }`,
    'out vec4 o; in vec2 vUv; flat in vec4 fC; uniform sampler2D uT; void main(){ vec4 t = texture(uT, vUv); if (t.a < 0.5) discard; o = vec4(t.r > 0.5 ? fC.rgb : vec3(0.004,0.002,0.012), 1.0); }', { uT: { value: tex } }, { order: 5 });
  let qn = 0;
  const quad = (x, y, z, ox, oy, w, h, c, u, v, uw, uh) => { if (qn >= MQ) return; qA.setXYZW(qn, x, y, z, 0); qB.setXYZW(qn, ox, oy, w, h); qC.setXYZW(qn, c[0], c[1], c[2], 1); qD.setXYZW(qn, u, v, uw, uh); qn++; };
  const nums = Array.from({ length: 90 }, () => ({ on: false, x: 0, y: 0, z: 0, t: 0, L: 0.7, str: '', c: null, s: 1, dx: 0, id: 0, v: 0 })); let nn = 0;

  return {
    numbers: true,
    begin() { sn = 0; qn = 0; },
    // shape record {shape, x, z, yaw, r, arc, len, w}; prog 0..1; style from STYLE; color hex; alpha
    shape(h, prog, style, color, alpha = 1) { if (sn >= MS) return; const c = col(color), t = SHAPE[h.shape] ?? 0; sA.setXYZW(sn, h.x, h.z, h.yaw || 0, t); sB.setXYZW(sn, h.r || 0, t === 1 ? h.arc : h.len || 0, h.w || 0, prog); sC.setXYZW(sn, c[0], c[1], c[2], alpha); sD.setXYZW(sn, style, 0, 0, 0); sn++; },
    bolt(x0, z0, x1, z1, color = 'c890ff', o = {}) { if (bolts.length >= MB) bolts.shift(); bolts.push({ x0, z0, x1, z1, c: col(color), y0: o.y0 ?? 1, y1: o.y1 ?? 1, t: 0, L: o.life ?? 0.16, w: o.w ?? 2, jag: o.jag ?? 1, seed: Math.random() * 99 }); },
    number(x, y, z, v, color, scale = 1, id = 0) {
      if (!this.numbers) return;
      if (id) for (const n of nums) if (n.on && n.id === id && n.t < 0.3) { n.v += v; n.str = String(Math.max(1, Math.round(n.v))); n.s = Math.max(n.s, scale); if (scale > 1) n.c = col(color); n.t = Math.min(n.t, 0.1); return; }
      const n = nums[nn++ % nums.length]; n.on = true; n.x = x; n.y = y; n.z = z; n.t = 0; n.L = scale > 1 ? 0.95 : 0.68; n.v = v; n.str = typeof v === 'string' ? v : String(Math.max(1, Math.round(v))); n.c = col(color); n.s = scale; n.dx = ((nn * 37) % 15) - 7; n.id = id;
    },
    mark(x, y, z, color, bob = 0) { quad(x, y, z, -8, 6 + bob, cw * 3, ch * 3, col(color), GLYPHS.indexOf('v') * 6, 0, cw, ch); },
    bar(x, y, z, w, k, color, back = '2a1030') { const W = Math.round(w); quad(x, y, z, -(W >> 1) - 1, 0, W + 2, 4, col('0c0618'), 120, 0, 1, 1); quad(x, y, z, -(W >> 1), 1, W, 2, col(back), 120, 0, 1, 1); const f = Math.round(W * Math.max(0, Math.min(1, k))); if (f) { quad(x, y, z, -(W >> 1), 1, f, 2, col(color), 120, 0, 1, 1); } },
    end(dt) {
      for (const n of nums) {
        if (!n.on) continue; n.t += dt; const k = n.t / n.L; if (k >= 1) { n.on = false; continue; }
        const up = Math.round(22 * (1 - (1 - Math.min(1, k * 1.6)) ** 3) - (k > 0.62 ? (k - 0.62) * 8 : 0)), s = n.s > 1 && n.t < 0.07 ? n.s + 1 : n.s, w = n.str.length * 4 * s + s; let ox = -(w >> 1) + Math.round(n.dx * Math.min(1, k * 2));
        if (k > 0.8 && (Math.floor(n.t * 40) & 1)) continue;
        for (const ch1 of n.str) { const g = GLYPHS.indexOf(ch1); quad(n.x, n.y, n.z, ox, up, cw * s, ch * s, n.c, g * 6, 0, cw, ch); ox += 4 * s; }
      }
      sg.instanceCount = sn; if (sn) sA.needsUpdate = sB.needsUpdate = sC.needsUpdate = sD.needsUpdate = true;
      let k = 0; for (let i = bolts.length - 1; i >= 0; i--) { const b = bolts[i]; b.t += dt; if (b.t > b.L) { bolts.splice(i, 1); continue; } bA.setXYZW(k, b.x0, b.z0, b.x1, b.z1); bB.setXYZW(k, b.seed, b.y0, b.y1, b.jag); bC.setXYZW(k, b.c[0], b.c[1], b.c[2], Math.max(1, b.w * (1.4 - b.t / b.L))); k++; } bg.instanceCount = k; if (k) bA.needsUpdate = bB.needsUpdate = bC.needsUpdate = true;
      qg.instanceCount = qn; if (qn) qA.needsUpdate = qB.needsUpdate = qC.needsUpdate = qD.needsUpdate = true;
    },
  };
}

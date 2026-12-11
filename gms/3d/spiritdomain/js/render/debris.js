import * as THREE from 'three';
import { rgb } from './px.js';
import { BAYER_GLSL, LIGHT_GLSL } from './shaders.js';

// Voxel debris and dust. One instanced box mesh (chunks, splinters, shards, glitch cubes) drawn into the g-buffer so it is
// lit, outlined and shadowed like the city, plus one instanced card mesh of dust puffs lit straight from the light grid.
//   debris.burst({ x, y, z, hx, hy, hz, pal, n, power, up, size, keep, kind:'stone'|'wood'|'glass'|'metal'|'cloth', burnt })
//   debris.shatter(x, y, z, colours, n)   glitch cubes that stutter and blink out      debris.puff(x, y, z, r, life, hex, rise)
// Settled chunks marked keep stay as rubble until the pool needs them back (oldest first).
const MAXC = 640, MAXD = 220;
const col = (h) => rgb(h).map((v) => v / 255);
const OUT = 'layout(location=0) out vec4 oA; layout(location=1) out vec4 oN;';

export function createDebris(pipe, lights, q) {
  let cap = Math.min(MAXC, q.debris || 600);
  const box = new THREE.BoxGeometry(1, 1, 1), aCol = new THREE.InstancedBufferAttribute(new Float32Array(MAXC * 4), 4).setUsage(THREE.DynamicDrawUsage);
  box.setAttribute('aCol', aCol);
  const mat = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, uniforms: { ...pipe.shared },
    vertexShader: 'in vec4 aCol; out vec3 vN; out vec4 vC; void main(){ vec4 p = modelMatrix*instanceMatrix*vec4(position,1.0); vN = mat3(instanceMatrix)*normal; vC = aCol; gl_Position = projectionMatrix*viewMatrix*p; }',
    fragmentShader: `${OUT} in vec3 vN; in vec4 vC; void main(){ vec3 n = normalize(vN); vec3 c = vC.rgb*(n.y > 0.55 ? 1.14 : abs(n.x) > 0.55 ? 0.84 : 0.97); oA = vec4(c, vC.a); oN = vec4(n*0.5+0.5, 1.0); }`,
  });
  const mesh = new THREE.InstancedMesh(box, mat, MAXC); mesh.count = 0; mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.userData.noShadow = true;
  pipe.scene.add(mesh);
  const F = (n) => new Float32Array(n);
  const px = F(MAXC), py = F(MAXC), pz = F(MAXC), vx = F(MAXC), vy = F(MAXC), vz = F(MAXC), rx = F(MAXC), ry = F(MAXC), rz = F(MAXC), wx = F(MAXC), wy = F(MAXC), wz = F(MAXC);
  const sx = F(MAXC), sy = F(MAXC), sz = F(MAXC), age = F(MAXC), life = F(MAXC), born = F(MAXC), st = new Uint8Array(MAXC), keep = new Uint8Array(MAXC), glitch = new Uint8Array(MAXC);
  let next = 0, top = 0, dirty = false, clock = 0, live = 0;
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

  // Free slot, else the oldest thing that is not mid-air.
  const slot = () => {
    for (let k = 0; k < cap; k++) { const i = (next + k) % cap; if (st[i] === 0) { next = (i + 1) % cap; return i; } }
    let best = -1, bt = 1e9; for (let i = 0; i < cap; i++) if (st[i] !== 1 && born[i] < bt) { bt = born[i]; best = i; }
    return best;
  };
  const chunk = (x, y, z, ux, uy, uz, a, b, c, cr, cg, cb, e, L, kp, gl) => {
    const i = slot(); if (i < 0) return;
    px[i] = x; py[i] = y; pz[i] = z; vx[i] = ux; vy[i] = uy; vz[i] = uz; sx[i] = a; sy[i] = b; sz[i] = c;
    rx[i] = Math.random() * 6.28; ry[i] = Math.random() * 6.28; rz[i] = Math.random() * 6.28; const w = 6 + Math.hypot(ux, uz) * 2; wx[i] = (Math.random() - 0.5) * w; wy[i] = (Math.random() - 0.5) * w; wz[i] = (Math.random() - 0.5) * w;
    age[i] = 0; life[i] = L; born[i] = clock; st[i] = 1; keep[i] = kp ? 1 : 0; glitch[i] = gl ? 1 : 0; aCol.setXYZW(i, cr, cg, cb, e); top = Math.max(top, i + 1); dirty = true;
  };

  // Dust: dithered discs, coloured by whatever light is there, so a collapse in the Murk reads as dim blue haze.
  const dg = new THREE.InstancedBufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); dg.setIndex([0, 1, 2, 0, 2, 3]);
  const dPos = new THREE.InstancedBufferAttribute(F(MAXD * 4), 4).setUsage(THREE.DynamicDrawUsage), dCol = new THREE.InstancedBufferAttribute(F(MAXD * 4), 4).setUsage(THREE.DynamicDrawUsage);
  dg.setAttribute('aPos', dPos); dg.setAttribute('aCol', dCol); dg.instanceCount = 0;
  const dust = new THREE.Mesh(dg, new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, side: THREE.DoubleSide, uniforms: { ...pipe.shared, ...lights.uniforms },
    vertexShader: `in vec4 aPos, aCol; out vec2 v; out vec3 c; out float a; out float hot; ${LIGHT_GLSL}
      void main(){ v = position.xy; vec4 g = lightAt(aPos.xz); hot = floor(aCol.a); a = aCol.a - hot; c = hot > 0.5 ? aCol.rgb : aCol.rgb*(0.16 + 0.7*g.a) + aCol.rgb*g.rgb*1.1 + vec3(0.05,0.05,0.11)*(1.0-g.a);
        gl_Position = projectionMatrix*viewMatrix*vec4(aPos.xyz + vec3(1,0,0)*position.x*aPos.w + vec3(0.0,0.6,-0.8)*position.y*aPos.w*0.8, 1.0); }`,
    // Two densities only (solid core, checker rim), so a thin puff never turns into a halftone dot grid.
    fragmentShader: `${OUT} in vec2 v; in vec3 c; in float a; in float hot; uniform vec2 uWorldTexel; ${BAYER_GLSL}
      void main(){ float d = dot(v,v), k = (1.0-d)*a*1.6, b = bayer4(gl_FragCoord.xy + uWorldTexel); if (d > 1.0 || k < 0.3 || (k < 0.6 && b < 0.5)) discard; float s = v.y*0.5 - v.x*0.3; vec3 o = c*(s > 0.2 ? 1.18 : s < -0.25 ? 0.78 : 1.0); if (hot > 0.5) o *= mix(0.55, 1.0, step(0.75, k)); oA = vec4(o, hot*0.22); oN = vec4(0.5,1.0,0.5,0.15); }`,
  }));
  dust.frustumCulled = false; dust.userData.noShadow = true; pipe.scene.add(dust);
  const D = Array.from({ length: MAXD }, () => ({ on: false, hot: 0, x: 0, y: 0, z: 0, r: 1, t: 0, L: 1, c: [1, 1, 1], rise: 0.3, vx: 0, vz: 0 })); let dn = 0;

  const KIND = { glass: [0.06, 0.1, 0.5], wood: [0.06, 0.3, 0], metal: [0.1, 0.14, 0], cloth: [0.12, 0.12, 0], stone: [0.13, 0.2, 0] };
  const api = {
    mesh, dust,
    get count() { return live; },
    burst({ x, y = 0.5, z, hx = 0.5, hy = 0.5, hz = 0.3, pal = ['8a6a60'], n = 12, power = 3, up = 3, size = 1, keep = true, kind = 'stone', burnt = 0, life = 9 }) {
      const P0 = pal.map(col), k = KIND[kind] || KIND.stone;
      for (let j = 0; j < n; j++) {
        let [r, g, b] = P0[j % P0.length]; if (burnt > 0 && Math.random() < burnt) { const l = (r + g + b) / 3; r = g = b = l * 0.3; r += 0.04; }
        const s = (k[0] + Math.random() * k[1]) * size * (j < n / 5 ? 1.7 : 1), a = Math.random() * 6.283, sp = power * (0.35 + Math.random() * 0.9);
        const thin = kind === 'wood' ? 0.22 : kind === 'glass' ? 0.25 : kind === 'cloth' ? 0.3 : 0.75 + Math.random() * 0.4;
        chunk(x + (Math.random() - 0.5) * hx * 2, y + Math.random() * hy, z + (Math.random() - 0.5) * hz * 2, Math.cos(a) * sp, up * (0.5 + Math.random() * 0.8), Math.sin(a) * sp * 0.8 + power * 0.25,
          s, s * thin, kind === 'wood' ? s * 0.3 : s * (0.6 + Math.random() * 0.5), r, g, b, k[2] * (Math.random() < 0.5 ? 1 : 0), keep ? 1e9 : life * (0.6 + Math.random() * 0.6), keep && kind !== 'glass', false);
      }
    },
    shatter(x, y, z, cols, n = 12, power = 4) {
      const C = cols.map(col);
      for (let j = 0; j < n; j++) { const [r, g, b] = C[j % C.length], s = 0.1 + Math.random() * 0.14, a = Math.random() * 6.283, sp = power * (0.3 + Math.random()); chunk(x + (Math.random() - 0.5) * 0.6, y + Math.random() * 1.2, z, Math.cos(a) * sp, 1.5 + Math.random() * 3, Math.sin(a) * sp, s, s, s, r, g, b, j % 4 === 0 ? 0.7 : 0, 0.35 + Math.random() * 0.45, false, true); }
    },
    puff(x, y, z, r = 0.9, L = 2, hex = 'a89c9c', rise = 0.35, vx0 = 0, vz0 = 0, hot = 0) {
      const p = D[dn++ % MAXD]; p.hot = hot; p.on = true; p.x = x; p.y = y; p.z = z; p.r = r; p.t = 0; p.L = L * (0.75 + Math.random() * 0.5); p.c = col(hex); p.rise = rise; p.vx = vx0; p.vz = vz0;
    },
    ring(x, z, r, n, hex = 'a89c9c', L = 2.2) { for (let j = 0; j < n; j++) { const a = (j / n) * 6.283 + Math.random() * 0.4, d = r * (0.4 + Math.random() * 0.6); api.puff(x + Math.cos(a) * d, 0.3 + Math.random() * 0.4, z + Math.sin(a) * d, 0.5 + Math.random() * 0.6, L, hex, 0.25, Math.cos(a) * 1.4, Math.sin(a) * 1.4); } },
    setQuality(n) { cap = Math.min(MAXC, n.debris || 600); for (let i = cap; i < MAXC; i++) if (st[i]) { st[i] = 0; mesh.setMatrixAt(i, ZERO); dirty = true; } },
    reset() { st.fill(0); for (let i = 0; i < MAXC; i++) mesh.setMatrixAt(i, ZERO); for (const p of D) p.on = false; top = 0; dirty = true; },
    update(dt) {
      clock += dt; live = 0;
      for (let i = 0; i < top; i++) {
        const s = st[i]; if (!s) continue; live++;
        if (s === 2) continue;
        age[i] += dt;
        if (s === 1) {
          if (glitch[i] && Math.random() < 0.35) { if (age[i] > life[i]) { st[i] = 0; mesh.setMatrixAt(i, ZERO); dirty = true; } continue; }   // stutter: skip whole frames
          vy[i] -= 19 * dt; px[i] += vx[i] * dt; py[i] += vy[i] * dt; pz[i] += vz[i] * dt; rx[i] += wx[i] * dt; ry[i] += wy[i] * dt; rz[i] += wz[i] * dt;
          const h = sy[i] * 0.5;
          if (py[i] < h) {
            py[i] = h; vy[i] *= -0.3; vx[i] *= 0.55; vz[i] *= 0.55; wx[i] *= 0.4; wy[i] *= 0.4; wz[i] *= 0.4;
            if (Math.abs(vy[i]) < 1 && Math.hypot(vx[i], vz[i]) < 0.6) { rx[i] = 0; rz[i] = 0; st[i] = keep[i] ? 2 : 3; age[i] = 0; }
          }
          if (age[i] > life[i]) { st[i] = 3; age[i] = 0; }
        } else if (s === 3 && age[i] > 0.4) { st[i] = 0; mesh.setMatrixAt(i, ZERO); dirty = true; continue; }
        const k = s === 3 ? Math.max(0, 1 - age[i] / 0.4) : glitch[i] ? (age[i] > life[i] * 0.7 ? 0.6 : 1) : 1;
        M.compose(P.set(px[i], py[i], pz[i]), Q.setFromEuler(E.set(rx[i], ry[i], rz[i])), S.set(sx[i] * k, sy[i] * k, sz[i] * k)); mesh.setMatrixAt(i, M); dirty = true;
      }
      while (top > 0 && !st[top - 1]) top--;
      mesh.count = top; if (dirty) { mesh.instanceMatrix.needsUpdate = true; aCol.needsUpdate = true; dirty = false; }
      let m = 0;
      for (let i = 0; i < MAXD; i++) {
        const p = D[i]; if (!p.on) continue; p.t += dt; if (p.t > p.L) { p.on = false; continue; }
        const k = p.t / p.L; p.y += p.rise * dt; p.x += p.vx * dt; p.z += p.vz * dt; p.vx *= 1 - dt * 2; p.vz *= 1 - dt * 2;
        dPos.setXYZW(m, p.x, p.y, p.z, p.r * (0.6 + k * 0.9)); dCol.setXYZW(m, p.c[0], p.c[1], p.c[2], (p.hot ? 1 : 0) + Math.min(0.99, 0.9 * (1 - k) * Math.min(1, p.t * 8))); m++;
      }
      dg.instanceCount = m; if (m) dPos.needsUpdate = dCol.needsUpdate = true;
    },
  };
  return api;
}

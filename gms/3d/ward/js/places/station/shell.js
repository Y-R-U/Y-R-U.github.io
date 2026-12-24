// The station itself: walls, doors, bars, floors, ceilings and lamps, the walled yard, and the wet street outside. Everything that can be hit lives in props.js.
import * as THREE from 'three';
import { rbox, box, quad, lathe, cyl, ball, tube, bends, xf, rng, merge } from '../../props/geo.js';
import { sweep } from '../../room/geom.js';
import { mat, addMaterial } from '../kit.js';
import { U } from '../light/shading.js';
import { ShellKit, PAT, packLight, groundMaterial, skyMaterial, farMaterial } from '../shellkit.js';
import { ROOMS, WALLS, OPENINGS, HOUSE, MOON, H, HOOP, KEY, DOOR1 } from './plan.js';
import { SKY } from './look.js';
import { region } from './art.js';
const { PI, sin, cos, hypot } = Math, WHITE = '#e6e2d4', TRIM = { rough: 0.34 }, SAGE = '#7d9a93', BAR = '#dcd9ca';
const FACE = { 'z+': [0, 1], 'z-': [PI, -1], 'x+': [PI / 2, -1], 'x-': [-PI / 2, 1] };
const frame = (dir, plane) => { const m = new THREE.Matrix4().makeRotationY(FACE[dir][0]); return dir[0] === 'z' ? m.setPosition(0, 0, plane) : m.setPosition(plane, 0, 0); };
const LOOK = { lobby: ['#e7dfc8', SAGE], office: ['#e4e0d0', '#8a9aa3'], corridor: ['#e7dfc8', SAGE], interview: ['#d3ddd8', null], cell1: ['#e2e2d4', '#a9b9ae'], cell2: ['#e2e2d4', '#a9b9ae'], yard: ['#7f5a4a', null] };
const SKIRT = [[0, 0.11], [0.01, 0.11], [0.014, 0.1], [0.014, 0], [0, 0]].reverse(), runs = (a, b, holes) => { const out = []; let u = a; for (const [p, q] of [...holes].sort((x, y) => x[0] - y[0])) { if (p > u) out.push([u, p]); u = Math.max(u, q); } if (b > u) out.push([u, b]); return out; };
const V = a => `vec4(${a.map(v => v.toFixed(2)).join(', ')})`;

addMaterial('indoorS', () => groundMaterial('indoorS', `
  bool soft = rect(P.xz, ${V(ROOMS.office.cell)}) < 0.0 || rect(P.xz, ${V(ROOMS.interview.cell)}) < 0.0;
  if (soft) {                                                             // carpet tiles, 50 cm, the pile turned every other way
    vec2 t = P.xz / 0.5, id = floor(t); float chk = mod(id.x + id.y, 2.0), loop = texture2D(uN, P.xz * 20.0).r, rib = 0.5 + 0.5 * sin((chk > 0.5 ? P.x : P.z) * 420.0) * smoothstep(0.006, 0.002, aa); vec2 g = abs(fract(t) - 0.5) * 0.5;
    c = mix(vec3(0.115, 0.145, 0.185), vec3(0.135, 0.165, 0.20), chk) * (0.72 + 0.35 * loop + 0.12 * rib + 0.3 * (n1.b - 0.5)); c *= 1.0 - 0.25 * smoothstep(0.003 + aa, 0.0, 0.25 - max(g.x, g.y)); rough = 1.0; pBump = (vec2(texture2D(uN, P.xz * 20.0 + 0.004).r) - loop) * 0.25;
  } else {                                                                // vinyl tiles with a border, scuffed where people wait
    vec2 t = P.xz / 0.305, id = floor(t), g = abs(fract(t) - 0.5) * 0.305; float h = hash1(id), e = 0.1525 - max(g.x, g.y); bool dark = mod(id.x + id.y * 2.0, 5.0) < 0.5; c = dark ? vec3(0.17, 0.235, 0.225) : vec3(0.42, 0.40, 0.335); c *= (0.86 + 0.16 * h) * (0.86 + 0.24 * n0.r); float fleck = texture2D(uN, P.xz * 9.0).g; c *= 0.93 + 0.14 * step(0.62, fleck);
    c *= 1.0 - 0.35 * smoothstep(0.0012 + aa, 0.0003, e) * min(1.0, 0.003 / aa); c *= 1.0 - 0.12 * smoothstep(0.55, 0.75, n1.a); rough = 0.24 + 0.22 * n1.a + 0.1 * n2.b;
    if (rect(P.xz, ${V(ROOMS.lobby.cell)}) < 0.0) { float wet = smoothstep(2.3, 0.3, length((P.xz - vec2(-0.4, 10.1)) * vec2(1.0, 0.75))) * smoothstep(0.45, 0.62, n1.b + 0.18 * n0.r); c *= 1.0 - 0.35 * wet; rough = mix(rough, 0.06, wet); }
  }`));
addMaterial('tarmac', () => groundMaterial('tarmac', `
  vec2 p = P.xz; float grit = texture2D(uN, p * 6.0).r, big = n2.b * 0.6 + n1.b * 0.4; c = vec3(0.058, 0.062, 0.070) * (0.6 + 0.8 * grit) * (0.8 + 0.4 * n1.a); rough = 0.62; float edge = min(min(p.x + 6.2, 6.2 - p.x), min(p.y + 10.5, -2.84 - p.y));
  float key = min(abs(rect(p, vec4(${(KEY[0] - 1.8).toFixed(2)}, -10.5, ${(KEY[0] + 1.8).toFixed(2)}, ${KEY[1].toFixed(2)}))), max(abs(length(p - vec2(${KEY[0].toFixed(2)}, ${KEY[1].toFixed(2)})) - ${KEY[2].toFixed(2)}), ${KEY[1].toFixed(2)} - p.y)); float arc = abs(length(p - vec2(${HOOP[0].toFixed(2)}, -9.6)) - 4.9);
  float paint = smoothstep(0.03 + aa, 0.03 - aa, min(key, arc)) * smoothstep(0.30, 0.55, grit * 0.5 + n0.a * 0.55); c = mix(c, vec3(0.34, 0.35, 0.33), paint * 0.85); vec2 s = abs(fract(p / 3.1) - 0.5) * 3.1; c *= 1.0 - 0.45 * smoothstep(0.012 + aa, 0.0, 1.55 - max(s.x, s.y));
  float pool = smoothstep(0.50, 0.60, big + 0.10 * smoothstep(1.2, 0.2, edge)); c *= 1.0 - 0.5 * pool; rough = mix(rough, 0.035, pool); pBump = (vec2(texture2D(uN, p * 6.0 + vec2(0.006, 0.0)).r, texture2D(uN, p * 6.0 + vec2(0.0, 0.006)).r) - grit) * 0.22 * (1.0 - pool) + pool * 0.012 * vec2(sin(p.x * 60.0 + pT * 9.0), cos(p.y * 55.0 - pT * 8.0));`, { head: 'uniform float pT;', uniforms: { pT: U.pTime } }));
addMaterial('nightsky', () => { const m = skyMaterial({ ...SKY.dome, dir: MOON.dir }), was = m.onBeforeCompile; m.customProgramCacheKey = () => 'p-nightsky'; m.onBeforeCompile = s => { was(s); s.fragmentShader = s.fragmentShader.replace('vec3(1.7, 1.42, 1.12)', 'vec3(0.075, 0.075, 0.095)').replace('vec3(0.70, 0.66, 0.70)', 'vec3(0.016, 0.018, 0.028)').replace('6.0 * pow(s, 900.0)', '0.0'); }; return m; });
addMaterial('farnight', farMaterial);
addMaterial('mat2', () => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }); m.userData = { shell: true, noOcclude: true, place: { floor: true } }; return m; });
// rain: on glass it runs, in the air it falls. uv: metres on the pane, or a random pair and the end of the streak
addMaterial('wet', () => { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: U.pTime }, vertexShader: 'varying vec2 u; void main() { u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `varying vec2 u; uniform float t; float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float layer(vec2 p, float s, float sp) { p *= s; float col = floor(p.x), r = h(vec2(col, s)); p.y += t * sp * (0.4 + r) + r * 9.0; p.x += 0.12 * sin(p.y * 2.3 + r * 9.0); float row = floor(p.y * 0.5), k = h(vec2(col, row)); vec2 f = vec2(fract(p.x) - 0.5 - 0.25 * (k - 0.5), fract(p.y * 0.5)); float drop = smoothstep(0.16, 0.04, length(vec2(f.x, (f.y - 0.18) * 2.0))), tail = smoothstep(0.07, 0.0, abs(f.x)) * smoothstep(0.75, 0.18, f.y) * step(0.18, f.y); return step(0.45, k) * (drop + tail * 0.35); }
  void main() { float a = layer(u, 14.0, 0.55) + layer(u + 3.7, 26.0, 0.3) * 0.8; vec2 g = fract(u * 46.0) - 0.5; float d = step(0.78, h(floor(u * 46.0))) * smoothstep(0.3, 0.1, length(g)); a += d * 0.5; gl_FragColor = vec4(vec3(0.34, 0.42, 0.52), clamp(a, 0.0, 1.0) * 0.42); }` }); m.userData.noOcclude = true; return m; });
addMaterial('falling', () => { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: U.pTime }, vertexShader: 'uniform float t; varying float a; void main() { vec3 p = position; float f = fract(uv.x - t * (1.9 + 0.5 * fract(uv.x * 7.0))); p.y = f * 5.0 + uv.y; p.x -= (p.y) * 0.05; a = (uv.y > 0.0 ? 0.0 : 0.26); vec4 q = modelViewMatrix * vec4(p, 1.0); a *= smoothstep(0.4, 1.6, -q.z); gl_Position = projectionMatrix * q; }', fragmentShader: 'varying float a; void main() { gl_FragColor = vec4(0.62, 0.72, 0.86, a); }' }); m.userData.noOcclude = true; return m; });

// a leaf with its hinge edge at x = 0, thickness round z = 0
function leaf(k, w, h, kind) {
  const c = kind === 'steel' ? '#4d6470' : kind === 'glazed' ? '#2c4560' : '#80593a', y0 = 0.012, m = { rough: kind === 'panel' ? 0.42 : 0.36 };
  if (kind === 'glazed') { for (const x of [0.05, w - 0.05]) k.box(x, y0 + h / 2, 0, 0.1, h, 0.045, c, m); for (const [y, t] of [[h - 0.06, 0.12], [0.13, 0.26], [1.0, 0.07]]) k.box(w / 2, y0 + y, 0, w - 0.2, t, 0.045, c, m); for (const [a, b] of [[0.26, 0.965], [1.035, h - 0.12]]) { k.add(quad(w - 0.2, b - a), '#cfe0e6', { key: 'clear', p: [w / 2, y0 + (a + b) / 2, 0] }); k.add(wetQuad(w - 0.2, b - a), '#fff', { key: 'wet', p: [w / 2, y0 + (a + b) / 2, 0.004] }); } for (const s of [-1, 1]) k.add(tube(bends([[w - 0.05, 0.85, s * 0.02], [w - 0.05, 0.85, s * 0.07], [w - 0.05, 1.25, s * 0.07], [w - 0.05, 1.25, s * 0.02]], 0.02, 3), 0.011, { radial: 7 }), '#c2c8ca', { rough: 0.25, metal: 1 }); return; }
  k.box(w / 2, y0 + h / 2, 0, w, h, 0.042, c, m); for (const s of [-1, 1]) { k.box(w / 2, y0 + 0.13, s * 0.0222, w - 0.06, 0.22, 0.003, '#b9bfc1', { rough: 0.35, metal: 0.8 }); k.add(cyl(0.024, 0.008, 0.002, 14), '#c2c8ca', { rough: 0.28, metal: 1, p: [w - 0.07, 1.02, s * 0.021], r: [s * PI / 2, 0, 0] }); k.add(tube(bends([[w - 0.07, 1.02, s * 0.02], [w - 0.07, 1.02, s * 0.065], [w - 0.2, 1.02, s * 0.065]], 0.02, 3), 0.009, { radial: 6 }), '#c2c8ca', { rough: 0.28, metal: 1 }); if (kind === 'panel') { k.add(quad(0.16, 0.7), '#cfe0e6', { key: 'clear', p: [w - 0.2, 1.55, s * 0.024] }); k.box(w - 0.2, 1.55, s * 0.0205, 0.19, 0.73, 0.003, '#5d432b', m); } }
}
const wetQuad = (w, h) => { const g = quad(w, h), u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) + 5, p.getY(i) + 5); return g; };
// upright bars with rails, x from 0 to w, y from 0 to h
export function bars(add, w, h, door) {
  const n = Math.max(2, Math.round(w / 0.125)), st = { rough: 0.38, metal: 0.05 }; for (let i = 0; i <= n; i++) add(cyl(i % n ? 0.0135 : 0.021, h, 0.002, 8), BAR, { ...st, p: [w * i / n, 0.01, 0] }); for (const y of [0.09, 1.05, h - 0.05]) add(rbox(w + 0.02, 0.05, 0.016, 0.004), BAR, { ...st, p: [w / 2, y, 0] });
  if (door) { add(rbox(0.13, 0.2, 0.07, 0.008), '#aab2b0', { rough: 0.35, metal: 0.6, p: [w - 0.09, 1.05, 0] }); add(cyl(0.017, 0.012, 0.003, 12), '#c9a94f', { rough: 0.3, metal: 1, p: [w - 0.09, 1.07, -0.036], r: [-PI / 2, 0, 0] }); for (const y of [0.3, 1.9]) add(cyl(0.028, 0.12, 0.004, 10), '#aab2b0', { rough: 0.4, metal: 0.6, p: [0, y, 0] }); }
}

export function buildShell({ quality }) {
  const root = new THREE.Group(), k = new ShellKit(), groups = {}, add = (id, host) => { const g = new THREE.Group(); g.name = id; g.userData.lightHost = host; k.into(g); root.add(g); groups[id] = g; return g; }, flat = new THREE.Matrix4(); root.name = 'station';
  const light = [], own = (id, o, u, v, n) => { const r = { zone: id, o, u, v, n }; light.push(r); return r; }, ofWall = {};
  for (const w of WALLS) for (const [side, ids, d] of [[0, w.n, '-'], [1, w.p, '+']]) for (const id of ids) { const b = ROOMS[id].box, z = w.axis === 'z', a0 = z ? b[0] : b[1], a1 = z ? b[2] : b[3], I = side ? 0.02 : -0.02, c = w.line[side]; ofWall[w.id + id] = z ? own(id, [a0, 0, c + I], [a1 - a0, 0, 0], [0, H, 0], [0, 0, side ? 1 : -1]) : own(id, [c + I, 0, a0], [0, 0, a1 - a0], [0, H, 0], [side ? 1 : -1, 0, 0]); void d; }
  const ceil = {}; for (const [id, r] of Object.entries(ROOMS)) if (!r.open) ceil[id] = own(id, [r.box[0], H - 0.02, r.box[1]], [r.box[2] - r.box[0], 0, 0], [0, 0, r.box[3] - r.box[1]], [0, -1, 0]);
  packLight(light, 1024);

  for (const w of WALLS) {
    const here = OPENINGS.filter(o => o.wall === w.id), T = w.line[1] - w.line[0], z = w.axis === 'z';
    for (const [side, ids, d] of [[0, w.n, '-'], [1, w.p, '+']]) {
      const dir = w.axis + d, sg = FACE[dir][1], span = (a, b) => sg > 0 ? [a, b] : [-b, -a]; k.face(frame(dir, w.line[side]));
      if (!ids.length) { const [a, b] = span(w.a, w.b), hs = here.map(o => [...span(o.at - o.w / 2, o.at + o.w / 2), o]); for (const [p, q] of runs(a, b, hs)) k.lit(p, -0.1, q, H, '#7a5546', { metal: PAT.brick }); for (const [p, q, o] of hs) { k.lit(p, -0.1, q, o.y0, '#7a5546', { metal: PAT.brick }); k.lit(p, o.y1, q, H, '#7a5546', { metal: PAT.brick }); } continue; }
      for (const id of ids) {
        const b = ROOMS[id].box, A = z ? [b[0], b[2]] : [b[1], b[3]], [u0, u1] = span(...A), L = ofWall[w.id + id], [C, D] = LOOK[id], yard = id === 'yard', cell = id.startsWith('cell'), hs = here.filter(o => o.at > A[0] && o.at < A[1]).map(o => [...span(o.at - o.w / 2, o.at + o.w / 2), o]), band = 1.12;
        const face = (p, q, y0, y1) => { const o = { light: L, rough: yard ? 0.8 : 0.8, metal: yard ? PAT.brick : PAT.plaster }; if (!D) return k.lit(p, y0, q, y1, C, o); if (y0 < band) k.lit(p, y0, q, Math.min(y1, band), D, { ...o, rough: 0.42 }); if (y1 > band) k.lit(p, Math.max(y0, band), q, y1, C, o); };
        for (const [p, q] of runs(u0, u1, hs)) { face(p, q, 0, H); if (D && !cell) k.box((p + q) / 2, band, 0.004, q - p, 0.035, 0.008, '#b98a55', { rough: 0.4, sharp: true }); } for (const [p, q, o] of hs) { face(p, q, 0, o.y0); face(p, q, o.y1, H); }
        for (const [p, q, o] of hs) if (!yard && o.kind !== 'bars') { for (const s of [p - 0.03, q + 0.03]) k.box(s, (o.y0 + o.y1) / 2, 0.008, 0.06, o.y1 - o.y0, 0.018, WHITE, { ...TRIM, b: 0.005 }); k.box((p + q) / 2, o.y1 + 0.032, 0.0085, q - p + 0.12, 0.064, 0.019, WHITE, { ...TRIM, b: 0.005 }); if (o.y0 && o.kind !== 'hatch') k.box((p + q) / 2, o.y0 - 0.012, 0.03, q - p + 0.16, 0.026, 0.1, WHITE, TRIM); }
        if (yard) { k.box((u0 + u1) / 2, 0.05, 0.02, u1 - u0, 0.1, 0.04, '#4c4a48', { rough: 0.9, sharp: true }); continue; }
        for (const [p, q] of runs(u0, u1, hs.filter(h => h[2].y0 === 0).map(h => [h[0] - 0.06, h[1] + 0.06]))) k.add(sweep(SKIRT, p, q), cell ? '#8fa096' : '#3a4247', { rough: 0.5 });
        const sw = { m1office: [[-0.45, 1.1]], c1corridor: [[3.2, 1.25]], m1lobby: [[2.35, 1.25], [0.6, 0.3]], c1interview: [[0.1, 1.1]] }[w.id + id]; sw?.forEach(([x, y]) => k.box(sg * x, y, 0.005, 0.08, 0.08, 0.01, '#f1ede0', { rough: 0.3 }));
        // pipe along the ceiling, with its brackets
        if (id === 'corridor' && w.id === 'c1') { const p = sg * -2.6, q = sg * 5.34; k.add(tube([[p, 2.66, 0.09], [q, 2.66, 0.09]], 0.035, { radial: 10 }), '#c9c4b2', { rough: 0.45 }); k.add(tube([[p, 2.77, 0.07], [q, 2.77, 0.07]], 0.018, { radial: 8 }), '#b1553c', { rough: 0.45 }); for (let i = 0; i < 6; i++) k.box(p + (q - p) * (i + 0.5) / 6, 2.7, 0.05, 0.03, 0.2, 0.1, '#8d9598', { rough: 0.4, metal: 0.5 }); }
      }
    }
    k.face(flat); const L = w.b - w.a, c = (w.a + w.b) / 2, mid = (w.line[0] + w.line[1]) / 2;
    k.add(quad(z ? L : T, z ? T : L), '#554d47', { rough: 0.8, p: z ? [c, H + 0.001, mid] : [mid, H + 0.001, c], r: [-PI / 2, 0, 0] }); for (const e of [w.a, w.b]) k.add(quad(T, H), '#554d47', { rough: 0.8, p: z ? [e, H / 2, mid] : [mid, H / 2, e], r: [0, z ? PI / 2 : 0, 0] });
    for (const o of here) {
      const dir = w.axis + '+', a = FACE[dir][1] * o.at, hw = o.w / 2; k.face(frame(dir, w.line[1])); const col = o.kind === 'bars' ? '#cfd3c6' : WHITE;
      for (const s of [-1, 1]) k.add(quad(T, o.y1 - o.y0), col, { ...TRIM, p: [a + s * hw, (o.y0 + o.y1) / 2, -T / 2], r: [0, -s * PI / 2, 0] }); k.add(quad(o.w, T), col, { ...TRIM, p: [a, o.y1, -T / 2], r: [PI / 2, 0, 0] }); if (o.y0 && o.kind === 'window') k.add(quad(o.w, T), col, { ...TRIM, p: [a, o.y0, -T / 2], r: [-PI / 2, 0, 0] });
      if (o.kind === 'window') { const hgt = o.y1 - o.y0, y = (o.y0 + o.y1) / 2, zz = -T / 2, n = o.panes, high = o.id.startsWith('high'), out = w.id === 'w' || w.id === 'b' ? (w.id === 'w' ? -1 : -1) : 1; for (const s of [-1, 1]) { k.box(a + s * (hw - 0.025), y, zz, 0.05, hgt, 0.06, WHITE, TRIM); k.box(a, y + s * (hgt / 2 - 0.025), zz, o.w, 0.05, 0.06, WHITE, TRIM); } for (let i = 1; i < n; i++) k.box(a - hw + o.w * i / n, y, zz, 0.045, hgt, 0.055, WHITE, TRIM); k.add(quad(o.w - 0.1, hgt - 0.1), '#b9d0dc', { key: 'clear', p: [a, y, zz] }); k.add(wetQuad(o.w - 0.1, hgt - 0.1), '#fff', { key: 'wet', p: [a, y, zz + 0.012 * out] }); if (high) for (let i = 1; i < 8; i++) k.add(cyl(0.011, hgt, 0.002, 7), BAR, { rough: 0.4, p: [a - hw + o.w * i / 8, o.y0, zz - 0.055] }); }
      if (o.kind === 'hatch') { k.wood = true; k.add(rbox(o.w + 0.2, 0.035, 0.62, 0.012), '#a8743f', { key: 'wood', p: [a, o.y0 + 0.0175, -T / 2 + 0.03] }); k.box(a, o.y0 - 0.02, -T / 2 + 0.03, o.w + 0.1, 0.05, 0.5, '#5d432b', TRIM); k.box(a, o.y1 - 0.07, 0.01, 1.3, 0.2, 0.02, '#26394f', TRIM); k.add(quad(1.2, 0.24 * 0.75, region('sign')), '#fff', { key: 'prints', p: [a, o.y1 - 0.07, 0.0212] }); k.add(quad(0.3, 0.07, region('way')), '#fff', { key: 'prints', p: [a + 1.02, o.y0 + 0.075, 0.12], r: [-0.25, 0, 0] }); k.box(a + 1.02, o.y0 + 0.06, 0.105, 0.31, 0.05, 0.03, '#26394f', TRIM); for (const s of [-1, 1]) k.box(a + s * (hw - 0.3), (o.y0 + o.y1) / 2 + 0.02, -T / 2, 0.02, o.y1 - o.y0 - 0.05, 0.03, '#8d9598', { rough: 0.3, metal: 0.8 }); }
      if (o.kind === 'door' && o.shut === undefined) k.box(a, 0.005, -T / 2, o.w, 0.01, T, '#9a9c98', { rough: 0.35, metal: 0.8 });
      if (o.kind === 'bars') { k.face(flat); const x = mid, z0 = o.at - hw, z1 = o.at + hw, at = (from, to, yaw = -PI / 2) => { const m = k.m; k.face(new THREE.Matrix4().makeRotationY(yaw).setPosition(x, 0, from)); bars((g, c2, q) => k.add(g, c2, q), to - from, 2.27, false); k.face(m); }; at(z0 + 0.02, o.gate[0]); at(o.gate[1], z1 - 0.02); if (o.id === 'bars2') { k.face(new THREE.Matrix4().makeRotationY(0.03).setPosition(x + 0.02, 0, o.gate[0] + 0.03)); bars((g, c2, q) => k.add(g, c2, q), 1.08, 2.27, true); } }
    }
    const door = (x, z0, yaw, kind, wd, h) => { k.face(new THREE.Matrix4().makeRotationY(yaw).setPosition(x, 0, z0)); leaf(k, wd, h, kind); };
    if (w.id === 's') { door(-1.24, 10.56, 0, 'glazed', 0.835, 2.17); k.face(new THREE.Matrix4().makeRotationY(PI).setPosition(0.44, 0, 10.56)); leaf(k, 0.835, 2.17, 'glazed'); } if (w.id === 'c1') { door(0.8, 3.78, PI / 2 - 0.05, 'panel', 1.06, 2.07); door(0.56, -1.3, PI / 2 + 0.05, 'panel', 1.02, 2.07); } if (w.id === 'b') door(1.09, -2.89, PI - 0.06, 'steel', 1.08, 2.07); if (w.id === 'm2') door(-5.44, 0.555, 0, 'panel', 0.88, 2.07); if (w.id === 'c2') door(2.55, -1.06, PI / 2, 'panel', 0.88, 2.07);
    k.face(flat);
    if (['n', 'e', 'w'].includes(w.id)) { const a = z ? w.a : -10.74, b = z ? w.b : -2.84, l = b - a, m = (a + b) / 2; k.box(z ? m : mid, H + 0.03, z ? mid : m, z ? l : 0.34, 0.07, z ? 0.34 : l, '#8a8680', { rough: 0.9, sharp: true }); for (let i = 0; i <= 5; i++) { const t = a + 0.12 + (l - 0.24) * i / 5; k.add(cyl(0.02, 0.62, 0.003, 7), '#59636a', { rough: 0.5, metal: 0.6, p: z ? [t, H + 0.05, mid] : [mid, H + 0.05, t] }); } for (const y of [0.22, 0.42, 0.62]) k.add(tube(z ? [[a, H + y, mid], [b, H + y, mid]] : [[mid, H + y, a], [mid, H + y, b]], 0.004, { radial: 4 }), '#7d878c', { rough: 0.5, metal: 0.6 }); }
    add(w.id, 'walls');
  }

  const plane = (r, y, key) => { const g = quad(r[2] - r[0], r[3] - r[1]); xf(g, null, [-PI / 2, 0, 0]); xf(g, [(r[0] + r[2]) / 2, y, (r[1] + r[3]) / 2]); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(12).fill(1), 3)); const m = new THREE.Mesh(g, mat(key)); m.name = key; return m; };
  const floor = new THREE.Group(); floor.name = 'floor'; floor.userData.lightHost = 'shell'; root.add(floor); floor.add(plane([HOUSE[0], -2.72, 2.58, HOUSE[3]], 0, 'indoorS'), plane([2.58, -0.38, HOUSE[2], 5.42], 0, 'indoorS'));
  const matty = plane([-1.3, 9.35, 0.5, 10.35], 0.008, 'mat2'); matty.geometry.attributes.color.array.fill(0.035); floor.add(matty);
  const ground = new THREE.Group(); ground.name = 'ground'; ground.userData.lightHost = 'shell'; ground.add(plane([-6.44, -10.74, 6.44, -2.72], -0.001, 'tarmac')); root.add(ground);

  for (const [id, r] of Object.entries(ROOMS)) if (!r.open) { const b = r.box; k.face(new THREE.Matrix4().makeRotationX(PI / 2).setPosition(0, H, 0)); k.lit(b[0], b[1], b[2], b[3], '#e6e3d8', { light: ceil[id], rough: 0.9 }); if (id === 'office' || id === 'lobby') { for (let x = b[0] + 0.6; x < b[2] - 0.1; x += 0.6) k.lit(x - 0.006, b[1], x + 0.006, b[3], '#a9a69a', { light: ceil[id], rough: 0.7, z: 0.0006 * 1 }); for (let y = b[1] + 0.6; y < b[3] - 0.1; y += 0.6) k.lit(b[0], y - 0.006, b[2], y + 0.006, '#a9a69a', { light: ceil[id], rough: 0.7, z: 0.0006 }); } }
  k.face(flat); const tubeLamp = (x, z0, w, d, g, c = [1, 0.95, 0.84]) => { k.box(x, H - 0.022, z0, w + 0.05, 0.044, d + 0.05, '#cfccc0', { rough: 0.4 }); k.box(x, H - 0.05, z0, w, 0.03, d, new THREE.Color(...c.map(v => v * g)), { rough: 0.3, b: 0.01 }); };
  tubeLamp(-4.0, 7.9, 1.2, 0.3, 2.1); tubeLamp(0.1, 7.9, 1.2, 0.3, 2.1); tubeLamp(-2.8, 2.8, 1.2, 0.3, 1.15); tubeLamp(1.63, 4.1, 0.3, 1.2, 1.9); tubeLamp(1.63, -0.7, 0.3, 1.2, 1.7); tubeLamp(4.5, 3.95, 0.6, 0.3, 1.8); tubeLamp(4.5, 1.05, 0.6, 0.3, 1.6);
  k.add(tube([[-1.35, H, -1.1], [-1.35, 2.2, -1.1]], 0.005, { radial: 5 }), '#24282a'); k.add(lathe([[0.03, 0.2], [0.05, 0.17], [0.2, 0.02], [0.21, 0]], 24, { crease: 180 }), '#3f6a5a', { rough: 0.35, p: [-1.35, 2.02, -1.1] }); k.add(ball(0.055, 0.06, 0.055, 12), new THREE.Color(3, 2.3, 1.4), { p: [-1.35, 2.09, -1.1] });
  k.box(0, H + 0.045, (HOUSE[1] + HOUSE[3]) / 2, HOUSE[2] - HOUSE[0], 0.06, HOUSE[3] - HOUSE[1], '#4a4643', { sharp: true, rough: 0.9 });
  const ceiling = add('ceiling', 'shell');

  // the lamp over the yard door, a flood on the wall, their light on the wet ground, a drain and a pipe
  k.box(1.63, 2.42, -2.93, 0.3, 0.12, 0.12, '#3a4247'); k.box(1.63, 2.35, -2.95, 0.24, 0.03, 0.08, new THREE.Color(3, 2.1, 1.1)); k.box(-3.3, 2.7, -2.95, 0.34, 0.2, 0.1, '#3a4247'); k.box(-3.3, 2.66, -3.01, 0.28, 0.13, 0.02, new THREE.Color(2.2, 2.4, 2.6));
  const spot = (w2, d, c, p, r = [-PI / 2, 0, 0]) => k.add(quad(w2, d), new THREE.Color(...c), { key: 'glow', p, r }); spot(5.6, 5.2, [0.42, 0.26, 0.11], [1.63, 0.006, -4.3]); spot(2.6, 2.4, [0.42, 0.26, 0.11], [1.63, 1.6, -2.855], [0, PI, 0]); spot(8.0, 8.4, [0.16, 0.19, 0.24], [-2.6, 0.007, -5.4]); spot(2.4, 1.8, [0.22, 0.26, 0.32], [-3.3, 1.9, -2.856], [0, PI, 0]); k.box(5.6, 2.75, -10.44, 0.34, 0.2, 0.1, '#3a4247'); k.box(5.6, 2.71, -10.37, 0.28, 0.13, 0.02, new THREE.Color(3, 2.1, 1.1)); spot(7.4, 6.4, [0.36, 0.23, 0.10], [4.0, 0.0075, -8.2]); spot(3.6, 3.4, [0.36, 0.22, 0.095], [5.0, 1.9, -10.485], [0, 0, 0]); spot(0.9, 0.9, [0.6, 0.36, 0.15], [5.6, 2.71, -10.33], [0, 0, 0]); spot(0.9, 0.9, [0.5, 0.3, 0.13], [1.63, 2.35, -3.0], [0, PI, 0]); spot(1.0, 1.0, [0.22, 0.26, 0.32], [-3.3, 2.66, -3.05], [0, PI, 0]);
  k.add(cyl(0.05, H, 0.004, 10), '#59636a', { rough: 0.5, p: [-0.35, 0, -2.92] }); k.box(-0.35, 0.004, -3.3, 0.4, 0.012, 0.4, '#2b3034', { rough: 0.5, metal: 0.7 }); for (let i = 0; i < 7; i++) k.box(-0.5 + i * 0.05, 0.012, -3.3, 0.02, 0.006, 0.34, '#14181a', { sharp: true });
  // indoor lights: a line of warmth out of the hatch, the lobby lamps in the floor
  spot(2.4, 3.2, [0.07, 0.065, 0.055], [-4.0, 0.012, 7.9]); spot(2.4, 3.2, [0.07, 0.065, 0.055], [0.1, 0.012, 7.9]); spot(1.5, 1.1, [0.20, 0.13, 0.06], [-1.35, 0.748, -1.1]);
  const yardLight = add('yardlight', 'yard'); yardLight.removeFromParent(); ground.add(yardLight);

  root.add(night(quality)); return { root, floor, ceiling, ground, groups, light };
}

// Beyond the walls: the dome, a wet street with a lamp, the houses opposite, roofs and trees over the yard wall; and the rain in the air of the yard
function night(quality) {
  const g = new THREE.Group(); g.name = 'sky'; const dome = new THREE.Mesh(new THREE.SphereGeometry(80, 24, 12), mat('nightsky')); dome.renderOrder = -2; dome.frustumCulled = false; g.add(dome);
  const list = [], R = rng(17), put = (geo, c, fn) => { const p = geo.attributes.position, n = geo.attributes.normal, a = new Float32Array(p.count * 3), q = new THREE.Color(); q.setRGB(...c); for (let i = 0; i < p.count; i++) { const l = fn ? fn(p.getX(i), p.getY(i), p.getZ(i), n.getY(i)) : 1; a.set([q.r * l, q.g * l, q.b * l], i * 3); } geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); list.push(geo); };
  const near = (x, y, z) => 0.25 + 2.6 / (1 + 0.16 * (hypot(x + 2.6, (y - 3.8) * 0.8, z - 13.6)) ** 2);
  { const s = quad(60, 9, [0, 0, 1, 1]), nx = 40, nz = 10, pos = []; void s; void pos; const pg = new THREE.PlaneGeometry(60, 12, nx, nz).rotateX(-PI / 2).translate(0, -0.12, 16.8); pg.clearGroups?.(); put(pg, [0.055, 0.05, 0.048], (x, y, z) => near(x, 0, z) + 1.6 * Math.exp(-((x + 2.6 + (z - 13.6) * 0.15) ** 2) * 1.6) * Math.exp(-Math.abs(z - 15) * 0.28)); put(xf(box(60, 0.14, 1.7), [0, -0.09, 11.65]), [0.085, 0.08, 0.075], near); }
  put(cyl(0.05, 3.9, 0.01, 8).translate(-2.6, -0.1, 13.6), [0.03, 0.032, 0.035]); put(xf(box(0.5, 0.09, 0.2), [-2.4, 3.82, 13.6]), [3.2, 2.0, 0.85]); for (const [r, c] of [[1.4, 0.02], [0.7, 0.05]]) void r, void c;
  const house = (x, z, w, h, c, yaw = 0) => { const m = [x, h / 2, z]; put(xf(box(w, h, 5), m, [0, yaw, 0]), c, near); const roof = new THREE.CylinderGeometry(0.01, w * 0.72, 1.9, 4, 1).rotateY(PI / 4).scale(1, 1, 5.4 / w); roof.clearGroups(); put(xf(roof, [x, h + 0.9, z], [0, yaw, 0]), [0.018, 0.018, 0.022]); for (let i = 0; i < 4; i++) { const on = R() < 0.42, wx = x - w / 2 + w * (i % 2 ? 0.74 : 0.26), y = i < 2 ? 1.35 : 3.5; if (y + 0.5 < h) put(xf(box(0.95, 1.05, 0.05), [wx, y, z - 2.52]), on ? [1.05, 0.66, 0.26] : [0.02, 0.026, 0.036]); } };
  [[-13, '0'], [-7.2], [-1.4], [4.4], [10.4], [16.5]].forEach(([x], i) => house(x, 24.2 + (i % 2) * 0.4, 5.4, i % 3 ? 5.2 : 4.6, [[0.10, 0.075, 0.06], [0.085, 0.08, 0.07], [0.11, 0.07, 0.055]][i % 3]));
  for (const [x, z, h] of [[-15, 4, 4.8], [-15.5, 11, 5.4], [15, -6, 5], [-4, -21, 5.2], [6.5, -22, 6], [-13, -14, 5]]) house(x, z, 7, h, [0.022, 0.024, 0.032]); for (const [x, y, z] of [[-11.45, 1.7, 2.6], [-11.45, 3.9, 4.8]]) put(xf(box(0.05, 1.1, 1.0), [x, y, z]), [0.95, 0.6, 0.24]); for (const [x, y, z] of [[-3, 3.6, -18.4], [7.4, 4.2, -19.4]]) put(xf(box(0.9, 0.9, 0.05), [x, y, z]), [0.9, 0.56, 0.22]);
  for (let i = 0; i < 9; i++) { const a = -PI * 0.93 + i * 0.36, d = 15 + 3 * R(), r = 1.8 + R(), x = cos(a) * d, zz = sin(a) * d - 5; for (let q = 0; q < 4; q++) { const s = ball(r * (0.8 - 0.1 * q), r * 0.7, r * 0.8, 8), p = s.attributes.position; for (let j = 0; j < p.count; j++) { const X = p.getX(j), Y = p.getY(j), Z = p.getZ(j), f = 1 + 0.16 * sin(X * 3.1 + q) * cos(Z * 2.7) + 0.09 * sin(Y * 7 + X * 5); p.setXYZ(j, X * f, Y * f, Z * f); }; put(xf(s, [x + (R() - 0.5) * r * 1.6, 3.4 + q * 0.6 + R(), zz + (R() - 0.5) * r]), [0.010, 0.014, 0.017]); } }
  const disc = new THREE.CircleGeometry(79, 30).rotateX(-PI / 2).translate(0, -0.2, 0); disc.clearGroups?.(); put(disc, [0.012, 0.014, 0.018]);
  const far = new THREE.Mesh(merge(list.map(q => { for (const n of Object.keys(q.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(n)) q.deleteAttribute(n); return q; })), mat('farnight')); far.name = 'far'; far.frustumCulled = false; g.add(far);
  const n = { low: 260, medium: 500, high: 800, ultra: 1200 }[quality] || 800, P = new Float32Array(n * 6), W = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const x = -6.1 + 12.2 * R(), z = -10.4 + 7.4 * R(), s = R(); P.set([x, 0, z, x, 0, z], i * 6); W.set([s, 0, s, 0.24], i * 4); }
  const rain = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(P, 3)).setAttribute('uv', new THREE.BufferAttribute(W, 2)), mat('falling')); rain.name = 'rain'; rain.frustumCulled = false; rain.userData.dynamic = true; g.add(rain); return g;
}

// The cell door that moves: hinge at the north end of its gap, shut along +z, open flat against the wall in the corridor.
export function cellDoor() {
  const k = new ShellKit(), g = new THREE.Group(), leaf2 = new THREE.Group(); bars((q, c, o) => k.add(q, c, o), DOOR1.w - 0.02, 2.27, true); k.into(leaf2); leaf2.rotation.y = -PI / 2; leaf2.position.set(DOOR1.x, 0, DOOR1.z + 0.01); g.add(leaf2); g.name = 'celldoor'; g.userData.lightHost = 'night'; return { group: g, leaf: leaf2 };
}

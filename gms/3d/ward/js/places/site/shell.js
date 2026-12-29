// The shell of the flats: slabs, brick between the columns, barriers, the box of the stairs, the hoist, and the suburb below. Everything that can be hit lives in props.js.
import * as THREE from 'three';
import { rbox, box, quad, lathe, cyl, ball, tube, bends, surf, xf, rng, merge } from '../../props/geo.js';
import { mat, addMaterial } from '../kit.js';
import { ShellKit, PAT, packLight, groundMaterial, skyMaterial, farMaterial } from '../shellkit.js';
import { mesh } from '../road/art.js';
import { ROOMS, WALLS, OPENINGS, STAIR, LIFT, PILLAR, SEAT, SUN, C, H, STEP } from './plan.js';
import { SKY } from './look.js';
import { uv } from './art.js';
import './props.js';
const { PI, sin, cos, max, min, hypot } = Math, CON = '#a8a297', CON2 = '#958f85', BRICK = '#c08a6e', GAL = '#9aa2a3', PINE = '#b99a68', YEL = '#d9a01c', RUST = '#7a4a2c', DARK = '#24282a', STEEL = '#8f9798', R2 = -PI / 2;
const FACE = { 'z+': [0, 1], 'z-': [PI, -1], 'x+': [PI / 2, -1], 'x-': [-PI / 2, 1] };
const frame = (dir, plane) => { const m = new THREE.Matrix4().makeRotationY(FACE[dir][0]); return dir[0] === 'z' ? m.setPosition(0, 0, plane) : m.setPosition(plane, 0, 0); };
const runs = (a, b, holes) => { const out = []; let u = a; for (const [p, q] of [...holes].sort((x, y) => x[0] - y[0])) { if (p > u) out.push([u, p]); u = max(u, q); } if (b > u) out.push([u, b]); return out; };
const LOOK = { office: '#c9d2c8', store: '#a8a297', living: '#e9dfca', bed: '#cfd9d8' }, V = a => `vec4(${a.map(v => v.toFixed(2)).join(', ')})`;

addMaterial('smesh', () => { const m = new THREE.MeshLambertMaterial({ map: mesh(), vertexColors: true, side: THREE.DoubleSide, transparent: true, depthWrite: false }); m.userData.noOcclude = true; return m; });
addMaterial('floorS', () => groundMaterial('floorS', `
  vec2 p = P.xz; float grit = texture2D(uN, p * 5.0).r;
  if (rect(p, ${V(ROOMS.living.box)}) < 0.02) {                             // oak boards nobody has walked on
    float w = 0.16, row = floor(p.x / w), u = p.y / 1.9 + hash1(vec2(row, 3.0)); float h = hash1(vec2(row, floor(u))), g = texture2D(uN, vec2(p.x * 2.2 + h * 7.0, p.y * 0.13 + h)).a; c = mix(vec3(0.40, 0.255, 0.13), vec3(0.60, 0.41, 0.235), h * 0.5 + g * 0.6);
    float e = min(w * 0.5 - abs(fract(p.x / w) - 0.5) * w, 0.95 - abs(fract(u) - 0.5) * 1.9); c *= 1.0 - 0.5 * smoothstep(0.0018 + aa, 0.0006, e) * min(1.0, 0.004 / aa); rough = 0.28 + 0.1 * g;
    float ru = rect(p, vec4(4.9, 1.05, 6.75, 3.65)); if (ru < 0.0) { float t = texture2D(uN, p * 15.0).r, b = smoothstep(0.01, -0.01, abs(ru + 0.13) - 0.025); c = mix(vec3(0.46, 0.41, 0.33), vec3(0.22, 0.30, 0.33), b) * (0.7 + 0.45 * t); rough = 1.0; }
  } else if (rect(p, ${V(ROOMS.bed.box)}) < 0.02) { float t = texture2D(uN, p * 17.0).r; c = vec3(0.50, 0.46, 0.40) * (0.68 + 0.5 * t); rough = 1.0; pBump = (vec2(texture2D(uN, p * 17.0 + 0.004).r) - t) * 0.4; }
  else {
    float big = n2.b * 0.55 + n1.b * 0.45; c = vec3(0.46, 0.435, 0.395) * (0.80 + 0.30 * grit) * (0.76 + 0.46 * big); rough = 0.82;
    // joints every three metres, trowel marks, dust along the walls, grey boot prints of cement
    vec2 j = abs(fract((p - vec2(0.5, 0.4)) / vec2(2.75, 2.8)) - 0.5) * vec2(2.75, 2.8); float jd = min(1.375 - j.x, 1.4 - j.y); c *= 1.0 - 0.5 * smoothstep(0.006 + aa, 0.001, jd);
float sw = sin(length((fract(p * 0.31 + n1.rg * 0.12) - 0.5)) * 70.0 + 9.0 * n2.r); c *= 1.0 + 0.016 * sw * smoothstep(0.35, 0.7, n1.b) * smoothstep(0.02, 0.005, aa); c = mix(c, vec3(0.47, 0.445, 0.395), smoothstep(0.58, 0.78, n1.a * 0.6 + n0.b * 0.4) * 0.45);
    float st = smoothstep(0.62, 0.70, n2.a * 0.5 + n1.r * 0.5); c *= 1.0 - 0.38 * st; float fl = P.z < -8.0 ? 0.0 : P.z < 8.0 ? 1.0 : 2.0;
    if (fl < 0.5) { float mud = smoothstep(3.6, 0.4, length((p - vec2(-7.8, ${(C[0] + 3.4).toFixed(2)})) * vec2(0.62, 1.0))) * smoothstep(0.36, 0.56, n0.r * 0.5 + n1.g * 0.5); c = mix(c, vec3(0.17, 0.115, 0.07), mud * 0.8); }
    if (fl > 1.5) { float wet = smoothstep(0.555, 0.60, n2.b * 0.55 + n1.b * 0.35 + 0.1 * n0.r); c *= 1.0 - 0.45 * wet; rough = mix(rough, 0.05, wet); float fresh = rect(p, vec4(-7.8, ${(C[2] - 3.1).toFixed(2)}, -5.0, ${(C[2] + 0.7).toFixed(2)})); c = mix(c, vec3(0.41, 0.40, 0.375) * (0.9 + 0.1 * grit), smoothstep(0.02, -0.02, fresh) * 0.8); c *= 1.0 - 0.5 * smoothstep(0.02 + aa, 0.0, abs(fresh)); }
    // chalk: where walls are meant to go
    float ch = fl > 0.5 ? min(abs(p.x + 1.0) + step(${(C[2] - 8).toFixed(1)}, p.y) * 0.0, abs(p.y - (fl > 1.5 ? ${(C[2] + 1.9).toFixed(2)} : 1.9))) : 9.0; c = mix(c, vec3(0.16, 0.28, 0.46), smoothstep(0.008 + aa, 0.002, ch) * smoothstep(0.30, 0.55, grit) * 0.55 * step(p.x, 3.4));
    pBump = (vec2(texture2D(uN, p * 5.0 + vec2(0.006, 0.0)).r, texture2D(uN, p * 5.0 + vec2(0.0, 0.006)).r) - grit) * 0.10 * smoothstep(0.03, 0.005, aa);
  }`));
// behind everything, however far off
const beyond = (m, key) => { const was = m.onBeforeCompile; m.customProgramCacheKey = () => key; m.onBeforeCompile = (s, r) => { was.call(m, s, r); s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\ngl_Position.z = min(gl_Position.z, gl_Position.w * 0.99999);'); }; return m; };
addMaterial('evening', () => beyond(skyMaterial({ ...SKY.dome, dir: SUN.dir }), 'site-sky'));
// far things are drawn nearer and smaller, in the same order
addMaterial('suburb', () => { const m = farMaterial(); m.customProgramCacheKey = () => 'site-far'; m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nfloat far = length(mvPosition.xyz); if (far > 45.0) { mvPosition.xyz *= (45.0 + (far - 45.0) * 0.07) / far; gl_Position = projectionMatrix * mvPosition; }'); }; return m; });

const pipe = (k, P, r, c = GAL, seg = 6) => k.add(tube(P, r, { radial: seg }), c, { rough: 0.42, metal: 0.6 });
const net = (k, w, h, p, r, c = '#fff', s = 1) => { const g = quad(w, h), u = g.attributes.uv; for (let j = 0; j < u.count; j++) u.setXY(j, u.getX(j) * w / (0.32 * s), u.getY(j) * h / (0.64 * s)); k.add(g, c, { key: 'smesh', p, r }); };
// a barrier along x from a to b in the frame the kit stands in
function rail(k, a, b) {
  const n = max(1, Math.round((b - a) / 1.9)), w = (b - a) / n; for (let i = 0; i <= n; i++) { const x = a + w * i; pipe(k, [[x, -0.1, 0], [x, 1.12, 0]], 0.024); k.box(x, 0.02, 0, 0.12, 0.03, 0.12, YEL, { rough: 0.5 }); }
  for (const y of [0.56, 1.08]) pipe(k, [[a, y, 0], [b, y, 0]], 0.021); k.box((a + b) / 2, 0.09, 0.02, b - a, 0.17, 0.03, PINE, { rough: 0.9, sharp: true }); net(k, b - a, 0.9, [(a + b) / 2, 0.6, -0.028], null, '#e8742c', 0.6);
}
// scaffold outside a wall that runs along x: a lift of boards, standards, a brace
function scaffold(k, a, b, dir, seed) {
  const R = rng(seed), n = Math.round((b - a) / 2.3), w = (b - a) / n; for (let i = 0; i <= n; i++) for (const o of [0.55, 1.4]) pipe(k, [[a + w * i, -0.8, dir * o], [a + w * i, H + 0.9, dir * o]], 0.025, GAL, 5);
  for (const y of [0.1, 1.05, 2.1]) for (const o of [0.55, 1.4]) if (o > 1 || y === 0.1 || y === 2.1) pipe(k, [[a - 0.2, y, dir * o], [b + 0.2, y, dir * o]], 0.022, GAL, 5);
  for (let i = 0; i < n; i++) { for (let q = 0; q < 4; q++) k.box(a + w * (i + 0.5), 2.17 + 0.008 * (i % 2), dir * (0.62 + q * 0.23), w + 0.1, 0.036, 0.215, new THREE.Color(PINE).multiplyScalar(0.62 + 0.4 * R()), { rough: 0.95, sharp: true }); if (i % 2 === 0) pipe(k, [[a + w * i, 0.1, dir * 1.42], [a + w * (i + 1), 2.1, dir * 1.42]], 0.021, GAL, 5); }
}
function leaf(k, w, h, color, glass) { k.box(w / 2, 0.012 + h / 2, 0, w, h, 0.042, color, { rough: 0.45 }); for (const s of [-1, 1]) { k.add(tube(bends([[w - 0.07, 1.02, s * 0.02], [w - 0.07, 1.02, s * 0.065], [w - 0.19, 1.02, s * 0.065]], 0.02, 3), 0.009, { radial: 5 }), '#c2c8ca', { rough: 0.28, metal: 1 }); if (glass) k.add(quad(0.3, 0.5), '#cfe0e6', { key: 'clear', p: [w / 2, 1.5, s * 0.024] }); } }

export function buildShell({ quality }) {
  const root = new THREE.Group(), k = new ShellKit(), groups = {}, floors = C.map((z, i) => { const g = new THREE.Group(); g.name = 'floor' + i; root.add(g); return g; }), flat = new THREE.Matrix4(); root.name = 'site';
  const add = (id, i, host) => { const g = new THREE.Group(); g.name = id; g.userData.lightHost = host; k.into(g); floors[i].add(g); return groups[id] = g; };
  const light = [], own = (id, o, u, v, n) => { const r = { zone: id, o, u, v, n }; light.push(r); return r; }, ofWall = {}, closed = id => !ROOMS[id].open;
  for (const w of WALLS) for (const [side, ids] of [[0, w.n], [1, w.p]]) for (const id of ids) if (closed(id)) { const b = ROOMS[id].box, z = w.axis === 'z', a0 = z ? b[0] : b[1], a1 = z ? b[2] : b[3], I = side ? 0.02 : -0.02, c = w.line[side]; ofWall[w.id + id] = z ? own(id, [a0, 0, c + I], [a1 - a0, 0, 0], [0, H, 0], [0, 0, side ? 1 : -1]) : own(id, [c + I, 0, a0], [0, 0, a1 - a0], [0, H, 0], [side ? 1 : -1, 0, 0]); }
  const lid = {}; for (const [id, r] of Object.entries(ROOMS)) if (closed(id)) lid[id] = own(id, [r.box[0], H - 0.02, r.box[1]], [r.box[2] - r.box[0], 0, 0], [0, 0, r.box[3] - r.box[1]], [0, -1, 0]);
  packLight(light, 1024);

  for (const w of WALLS) {
    const here = OPENINGS.filter(o => o.wall === w.id), T = w.line[1] - w.line[0], z = w.axis === 'z', mid = (w.line[0] + w.line[1]) / 2, L = w.b - w.a, m = (w.a + w.b) / 2, letter = w.id[0];
    if (w.kind === 'rail') {
      k.face(frame(w.axis + (w.p.length ? '+' : '-'), mid)); const sg = FACE[w.axis + (w.p.length ? '+' : '-')][1], span = (a, b) => sg > 0 ? [a, b] : [-b, -a];
      for (const [p, q] of runs(...span(w.a, w.b), here.map(o => span(o.at - o.w / 2, o.at + o.w / 2)))) rail(k, p, q);
      if (w.i === 1) { for (const v of [-5.62, 0.3, 5.62]) k.box((sg > 0 ? 1 : -1) * (m + v), H / 2, 0, 0.34, H, 0.34, CON, { metal: PAT.plaster, rough: 0.92, b: 0.012 }); const [p] = span(m - 3.9, m - 3.9); net(k, 3.0, 1.75, [p + 0.4, 1.95, 0.0], null, '#6d8f78', 0.35); }
      k.box((sg > 0 ? 1 : -1) * m, -0.14, -0.06, L, 0.26, 0.3, CON2, { metal: PAT.plaster, rough: 0.92, sharp: true });
    } else for (const [side, ids, d] of [[0, w.n, '-'], [1, w.p, '+']]) {
      const dir = w.axis + d, sg = FACE[dir][1], span = (a, b) => sg > 0 ? [a, b] : [-b, -a], every = here.map(o => [...span(o.at - o.w / 2, o.at + o.w / 2), o]); k.face(frame(dir, w.line[side]));
      const paint = (p, q, y0, y1, id) => id && closed(id) ? k.lit(p, y0, q, y1, LOOK[id], { light: ofWall[w.id + id], rough: 0.8, metal: id === 'store' ? PAT.brick : PAT.plaster }) : k.lit(p, y0, q, y1, BRICK, { metal: PAT.brick, rough: 0.88 });
      const parts = ids.length ? ids.map(id => { const b = ROOMS[id].box; return [id, ...span(...(z ? [b[0], b[2]] : [b[1], b[3]]))]; }) : [[null, ...span(w.a, w.b)]];
      for (const [id, a, b] of parts) {
        const hs = every.filter(h => (h[0] + h[1]) / 2 > a && (h[0] + h[1]) / 2 < b), top = id ? H : H + 0.02; for (const [p, q] of runs(a, b, hs)) paint(p, q, id ? 0 : -0.3, top, id); for (const [p, q, o] of hs) { paint(p, q, id ? 0 : -0.3, o.y0, id); paint(p, q, o.y1, top, id); }
        if (id && closed(id) && id !== 'store') { const nice = w.i === 1, c = nice ? '#f3ecdc' : '#8f9a92'; for (const [p, q] of runs(a, b, hs.filter(h => !h[2].y0).map(h => [h[0] - 0.06, h[1] + 0.06]))) k.box((p + q) / 2, 0.05, 0.007, q - p, 0.1, 0.014, c, { rough: 0.45, sharp: true }); for (const [p, q, o] of hs) { for (const s of [p - 0.03, q + 0.03]) k.box(s, (o.y0 + o.y1) / 2, 0.008, 0.06, o.y1 - o.y0, 0.018, c, { rough: 0.4 }); k.box((p + q) / 2, o.y1 + 0.03, 0.0085, q - p + 0.12, 0.06, 0.019, c, { rough: 0.4 }); if (o.y0) k.box((p + q) / 2, o.y0 - 0.012, 0.03, q - p + 0.16, 0.026, 0.1, c, { rough: 0.4 }); } }
        else for (const [p, q, o] of hs) if (side || !z) k.box((p + q) / 2, o.y1 + 0.09, 0.004, q - p + 0.4, 0.18, 0.05, CON, { metal: PAT.plaster, rough: 0.92, sharp: true });
        // mortar that nobody has scraped off, and a column every few metres
        if (id && !closed(id) && w.kind === 'brick') { const n = Math.round((b - a) / 5.6); for (let i = 0; i <= n; i++) { const x = min(b - 0.17, max(a + 0.17, a + (b - a) * i / n)); if (!hs.some(h => x > h[0] - 0.1 && x < h[1] + 0.1)) k.box(x, H / 2, 0.03, 0.34, H, 0.14, CON, { metal: PAT.plaster, rough: 0.92, b: 0.01 }); } k.box((a + b) / 2, H - 0.14, 0.03, b - a, 0.28, 0.12, CON2, { metal: PAT.plank, rough: 0.92, sharp: true }); }
      }
      if (!ids.length) k.box((sg > 0 ? 1 : -1) * m, -0.14, 0.02, L, 0.26, 0.08, CON2, { metal: PAT.plaster, rough: 0.92, sharp: true });
    }
    k.face(flat); if (w.kind !== 'rail') { k.add(quad(z ? L : T, z ? T : L), '#554d47', { rough: 0.8, p: z ? [m, H + 0.001, mid] : [mid, H + 0.001, m], r: [R2, 0, 0] }); for (const e of [w.a, w.b]) k.add(quad(T, H), '#8d6a58', { rough: 0.8, p: z ? [e, H / 2, mid] : [mid, H / 2, e], r: [0, z ? PI / 2 : 0, 0] }); }
    if (w.kind !== 'rail') for (const o of here) {
      const dir = w.axis + '+', a = FACE[dir][1] * o.at, hw = o.w / 2, col = w.kind === 'inner' && o.id !== 'storeDoor' ? '#d9cfb8' : o.y0 ? '#9a6048' : CON; k.face(frame(dir, w.line[1]));
      for (const s of [-1, 1]) k.add(quad(T, o.y1 - o.y0), col, { rough: 0.8, p: [a + s * hw, (o.y0 + o.y1) / 2, -T / 2], r: [0, -s * PI / 2, 0] }); k.add(quad(o.w, T), col, { rough: 0.8, p: [a, o.y1, -T / 2], r: [PI / 2, 0, 0] }); if (o.y0) k.add(quad(o.w + 0.06, T + 0.06), CON, { rough: 0.9, p: [a, o.y0 + 0.004, -T / 2], r: [R2, 0, 0] });
      if (o.y0 && letter === 'e') { const y = (o.y0 + o.y1) / 2, h = o.y1 - o.y0, c = w.i ? '#efe9da' : '#5d6a70', n = o.w > 2 ? 3 : 2; k.add(quad(o.w, h), '#cfe0e6', { key: 'clear', p: [a, y, -T / 2] }); for (let i = 0; i <= n; i++) k.box(a - hw + o.w * i / n, y, -T / 2, 0.055, h, 0.06, c, { rough: 0.45 }); for (const q of [o.y0 + 0.025, o.y1 - 0.025]) k.box(a, q, -T / 2, o.w, 0.05, 0.06, c, { rough: 0.45 }); }
      // holes in the brickwork: a timber prop or a sheet of plastic that has come off at one corner
      if (o.y0 && letter !== 'e') { const h = o.y1 - o.y0; k.box(a - hw * 0.3, (o.y0 + o.y1) / 2, -T / 2, 0.07, h, 0.07, PINE, { rough: 0.9 }); if (letter === 's') k.add(surf((u, v) => [a + hw * (u * 1.25 - 0.27), o.y1 - h * v * (0.9 - 0.25 * u * v), -T / 2 - 0.05 - 0.05 * sin(u * 7 + v * 2) * v], 10, 6), '#c8d6da', { key: 'clear' }); }
    }
    // leaves that stand open, and the gate to the street
    const swing = (x, zz, yaw) => k.face(new THREE.Matrix4().makeRotationY(yaw).setPosition(x, 0, zz)); if (w.id === 'p0') { swing(3.72, C[0] - 2.92, PI / 2 + 0.06); leaf(k, 0.96, 2.06, '#5f7a86', true); }
    if (w.id === 'p1') { swing(3.72, 0.18, PI / 2 + 0.05); leaf(k, 0.96, 2.06, '#efe6d2'); } if (w.id === 'q1') { swing(4.0, -1.44, PI / 2 + 0.06); leaf(k, 0.92, 2.06, '#efe6d2'); }
    if (w.id === 'p0') { k.face(flat); const v = C[0] + 1.9; k.box(3.44, 2.42, v, 0.12, 0.26, 1.9, '#7d878a', { rough: 0.5, metal: 0.4 }); for (let i = 0; i < 4; i++) k.box(3.45, 2.22 - i * 0.07, v, 0.02, 0.06, 1.7, '#9aa2a3', { rough: 0.45, metal: 0.5 }); }
    if (w.id === 'w0') { k.face(flat); const v = C[0] + 3.4; for (const s of [-1, 1]) { const a = v + s * 0.83, b = v + s * 0.02; pipe(k, bends([[-7.9, 0.06, a], [-7.9, 2.12, a], [-7.9, 2.12, b], [-7.9, 0.06, b], [-7.9, 0.06, a]], 0.05, 2), 0.021); net(k, 0.78, 2.0, [-7.9, 1.09, (a + b) / 2], [0, PI / 2, 0]); } k.add(quad(0.72, 0.144, uv('rules')), '#fff', { key: 'siteart', p: [-7.86, 1.52, v - 0.42], r: [0, PI / 2, 0] }); }
    if (w.id === 'n0') { k.face(flat); k.add(quad(0.42, 0.27, uv('tea')), '#fff', { key: 'siteart', p: [-6.95, 1.55, w.line[1] + 0.012] }); }
    k.face(flat); if (z && w.i < 2 && w.kind === 'brick') scaffold2(w); if (letter === 's') lift(w);
    add(w.id, w.i, 'shell');
  }
  function scaffold2(w) { const out = w.p.length ? -1 : 1; k.face(new THREE.Matrix4().makeTranslation(0, 0, out < 0 ? w.line[0] : w.line[1])); if (out < 0) scaffold(k, -7.8, 7.8, -1, 3 + w.i); else scaffold(k, -3.2, 7.8, 1, 5 + w.i); k.face(flat); }
  // the builders' hoist: a cage on a mast at the south face, with a gate on every floor
  function lift(w) {
    const x = LIFT.x, z0 = C[w.i] + LIFT.v0, z1 = C[w.i] + LIFT.v1, hw = LIFT.w / 2, zg = w.line[0] + 0.06; k.box(x, -0.05, (z0 + z1) / 2, LIFT.w, 0.08, z1 - z0, '#8b8f90', { rough: 0.5, metal: 0.5 }); for (const s of [-1, 1]) for (const q of [z0 + 0.05, z1 - 0.05]) pipe(k, [[x + s * (hw - 0.04), 0, q], [x + s * (hw - 0.04), 2.35, q]], 0.028, YEL);
    for (const y of [1.1, 2.35]) pipe(k, bends([[x - hw + 0.04, y, z0], [x - hw + 0.04, y, z1 - 0.05], [x + hw - 0.04, y, z1 - 0.05], [x + hw - 0.04, y, z0]], 0.06, 2), 0.022, YEL); net(k, LIFT.w - 0.1, 2.3, [x, 1.18, z1 - 0.05]); for (const s of [-1, 1]) net(k, z1 - z0, 2.3, [x + s * (hw - 0.04), 1.18, (z0 + z1) / 2], [0, PI / 2, 0]);
    for (const s of [-0.22, 0.22]) for (const q of [z1 + 0.12, z1 + 0.5]) pipe(k, [[x + s, -4, q], [x + s, H + 3.5, q]], 0.03, '#b9612a', 5); for (let i = 0; i < 14; i++) pipe(k, [[x - 0.22, -3.4 + i * 0.7, z1 + 0.12 + 0.38 * (i % 2)], [x + 0.22, -2.7 + i * 0.7, z1 + 0.12 + 0.38 * (i % 2)]], 0.016, '#b9612a', 4);
    // gate, and the box with the buttons
    for (const y of [0.12, 0.6, 1.08]) pipe(k, [[x - hw, y, zg], [x + hw, y, zg]], 0.022, YEL); for (let i = 0; i <= 6; i++) pipe(k, [[x - hw + LIFT.w * i / 6, 0.12, zg], [x - hw + LIFT.w * i / 6, 1.08, zg]], i % 6 ? 0.012 : 0.03, YEL, 5); k.box(x + hw + 0.16, 1.3, zg, 0.2, 0.3, 0.12, YEL, { rough: 0.5 }); for (const [y, c] of [[1.37, '#2f7a3c'], [1.24, '#b3261c']]) k.add(cyl(0.028, 0.02, 0.004, 9), c, { rough: 0.35, p: [x + hw + 0.16, y, zg - 0.06], r: [R2, 0, 0] }); pipe(k, [[x + hw + 0.16, 0, zg], [x + hw + 0.16, 1.2, zg]], 0.02);
    k.add(quad(0.46, 0.32, uv('hoist')), '#fff', { key: 'siteart', p: [x - 0.3, 0.86, zg - 0.03], r: [0, PI, 0] });
  }

  // slabs. The stairs are holes in them
  const plane = (a, b, c, d, key) => { const g = quad(c - a, d - b); xf(g, null, [R2, 0, 0]); xf(g, [(a + c) / 2, 0, (b + d) / 2]); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(12).fill(1), 3)); return g; }, S = STAIR, floor = new THREE.Group(), ceiling = new THREE.Group(); floor.name = 'floor'; ceiling.name = 'ceiling'; root.add(floor, ceiling); floor.userData.lightHost = ceiling.userData.lightHost = 'shell';
  const lids = [], decks = C.map((z, i) => { const l = i ? [[-8, z - 5.8, S.x0, z + 5.8], [S.x0, z + S.v1 - 0.1, 8, z + 5.8], [S.x1, z - 5.8, 8, z + S.v1 - 0.1]] : [[-8, z - 5.8, 8, z + 5.8]], m = new THREE.Mesh(merge(l.map(r => plane(...r, 'floorS'))), mat('floorS')); m.name = 'floorS'; const g = new THREE.Group(); g.add(m); floor.add(g); return g; });
  for (const i of [0, 1]) { k.face(new THREE.Matrix4().makeRotationX(PI / 2).setPosition(0, H, 0)); const z = C[i]; for (const r of [[-8, z - 5.8, S.x0, z + 5.8], [S.x0, z + S.v1 - 0.1, 3.58, z + 5.8]]) k.lit(...r, CON, { rough: 0.92, metal: PAT.plank }); for (const id of FLOOR_ROOMS[i]) { const b = ROOMS[id].box; k.lit(b[0], b[1], b[2], b[3], id === 'store' ? CON : '#e6e0d2', { light: lid[id], rough: 0.9, metal: id === 'store' ? PAT.plank : PAT.plaster }); } k.face(flat); k.box(0, H + 0.13, z, 16, 0.2, 11.6, CON2, { rough: 0.95, sharp: true });
    // cables stapled to the soffit, a beam, bulbs on a wire
    k.box(-2.2, H - 0.13, z, 0.36, 0.26, 11.2, CON, { rough: 0.92, metal: PAT.plank, sharp: true }); pipe(k, [[-7.6, H - 0.05, z + 2.4], [0, H - 0.06, z + 2.5], [3.4, H - 0.05, z + 2.2]], 0.016, '#c9c4b8', 5); if (i) for (const v of [-2.9, -2.6]) pipe(k, [[-7.7, H - 0.16, z + v], [3.4, H - 0.16, z + v]], 0.045, v < -2.7 ? '#c77a3c' : '#dedbd2', 8);
    for (const [x, v] of i ? [[5.8, 2.3], [5.6, 4.7], [5.6, -3.6]] : [[5.7, -3.65], [5.7, 2.0]]) { const hang = i ? 0.55 : 0.3; pipe(k, [[x, H, z + v], [x, H - hang, z + v]], 0.005, DARK, 4); k.add(ball(0.05, 0.06, 0.05, 9), new THREE.Color(3.0, 2.2, 1.25), { p: [x, H - hang - 0.05, z + v] }); if (i) k.add(lathe([[0.03, 0.17], [0.05, 0.15], [0.19, 0], [0.2, -0.02]], 18, { crease: 180 }), '#d9b98a', { rough: 0.6, p: [x, H - hang - 0.06, z + v] }); } const g = new THREE.Group(); g.name = 'lid' + i; k.into(g); ceiling.add(g); lids.push(g); }

  // the box of the stairs: flights go up into the dark and down into it
  for (const i of [0, 1, 2]) {
    const z = C[i], top = i === 2 ? 2.35 : H, v0 = z + S.v0, v1 = z + S.v1, con = { rough: 0.92, metal: PAT.plaster }, way = S.ways[i].map(q => S[q]), t = S.t; k.face(flat);
    for (const [a, b] of runs(S.x0, S.x1, way.map(x => [x - S.w / 2, x + S.w / 2]))) k.box((a + b) / 2, top / 2, v1 - t / 2, b - a, top, t, CON, { ...con, sharp: true }); for (const x of way) k.box(x, (2.1 + top) / 2, v1 - t / 2, S.w, top - 2.1, t, CON, { ...con, sharp: true });
    k.box(S.x0 + t / 2, top / 2, (v0 + v1) / 2, t, top, v1 - v0, CON, { ...con, sharp: true }); if (i === 2) { k.box(S.x1 + 0.05, top / 2, (v0 + v1) / 2, t, top, v1 - v0, CON, { ...con, sharp: true }); k.box((S.x0 + S.x1) / 2, top / 2, v0 + 0.05, S.x1 - S.x0, top, t, CON, { ...con, sharp: true }); k.box((S.x0 + S.x1) / 2, top + 0.07, (v0 + v1) / 2, S.x1 - S.x0 + 0.5, 0.14, v1 - v0 + 0.45, CON2, { ...con, b: 0.01 }); }
    if (way.length > 1) k.box((S.down + S.up) / 2, top / 2 - 0.6, (v0 + v1) / 2, 0.12, top + 1.2, v1 - v0, CON2, { ...con, sharp: true }); if (i === 0) k.box(S.x0 + 0.75, 0.6, v1 - t - 0.01, 1.2, 1.2, 0.02, CON2, con);
    for (const q of S.ways[i]) { const x = S[q], up = q === 'up' ? 1 : -1; for (let j = 0; j < 8; j++) k.box(x, up * (j + (up > 0 ? 0.5 : 1)) * 0.175 - 0.1, v1 - t - 0.12 - j * 0.24, S.w + 0.1, 0.2, 0.25, new THREE.Color(CON).multiplyScalar(max(0.10, 1 - 0.15 * j)), { rough: 0.95, sharp: true }); k.box(x, up > 0 ? H + 0.4 : -0.9, v0 + 0.1, S.w + 0.2, 3.2, 0.02, '#0b0a09', { rough: 1, sharp: true }); pipe(k, [[x + S.w / 2 - 0.04, 0.95, v1 - t], [x + S.w / 2 - 0.04, 0.95 + up * 1.35, v1 - 2.0]], 0.02, YEL, 5); }
    k.add(quad(0.42, 0.52, uv('floor' + i)), '#fff', { key: 'siteart', p: [(way.length > 1 ? 2.0 : i ? 2.55 : 1.4), 1.45, v1 + 0.012] });
    const [px, pv, ps] = PILLAR; if (i < 2) { k.box(px, H / 2, z + pv, ps, H, ps, CON, { ...con, b: 0.02 }); for (const y of [0.5, 0.62]) k.box(px, y, z + pv, ps + 0.008, 0.05, ps + 0.008, y < 0.6 ? YEL : DARK, { rough: 0.6, sharp: true }); }
    if (i === 1) { k.add(quad(0.72, 0.34, uv('show')), '#fff', { key: 'siteart', p: [3.49, 1.62, z - 0.28], r: [0, R2, 0] }); k.add(quad(0.62, 0.40, uv('picture')), '#fff', { key: 'siteart', p: [3.675, 1.6, z + 2.6], r: [0, PI / 2, 0] }); } if (i === 0) k.add(quad(0.9, 0.66, uv('plan')), '#fff', { key: 'siteart', p: [5.9, 1.62, z - 5.588] });
    if (i === 2) crown(z); add('core' + i, i, 'shell');
  }
  function crown(z) {
    // what somebody has begun to pour at the west edge, with its boards still on
    const { x, r } = SEAT, sz = SEAT.z, board = (a, b, c, w, h, d, q = PINE) => k.box(a, b, c, w, h, d, q, { rough: 0.9, sharp: true }); k.box(x - 0.95, 0.27, sz, 1.7, 0.54, 1.5, CON, { metal: PAT.plank, rough: 0.92, b: 0.015 }); k.box(x - 1.65, 1.25, sz, 0.34, 2.1, 1.3, CON, { metal: PAT.plank, rough: 0.92, b: 0.015 }); for (const s of [-1, 1]) { k.box(x - 0.95, 0.72, sz + s * 0.62, 1.5, 0.4, 0.24, CON, { metal: PAT.plank, rough: 0.92, b: 0.015 }); board(x - 0.95, 0.6, sz + s * 0.77, 1.5, 0.5, 0.025, '#b98f58'); for (const q of [-1.5, -0.4]) board(x + q, 0.62, sz + s * 0.81, 0.07, 0.75, 0.05); board(x - 1.6, 1.45, sz + s * 0.68, 0.36, 1.5, 0.025, '#b98f58'); }
    for (let i = 0; i < 9; i++) { const s = (i - 4) / 4; k.add(tube([[x - 1.65, 2.2, sz + s * 0.55], [x - 1.68, 2.65, sz + s * 0.62], [x - 1.72, 3.05 + 0.18 * cos(s * 2), sz + s * 0.86]], 0.011, { radial: 5 }), RUST, { rough: 0.85, metal: 0.3 }); } void r;
    k.add(quad(0.44, 0.26, uv('wet')), '#fff', { key: 'siteart', p: [x - 0.09, 0.32, sz], r: [0, PI / 2, 0] });
    // the hook, on its cable, over the middle of the floor
    const hx = 1.0, hz = z + 1.6; pipe(k, [[hx - 0.09, 3.05, hz], [hx - 0.3, 24, hz]], 0.012, DARK, 4); pipe(k, [[hx + 0.09, 3.05, hz], [hx - 0.1, 24, hz]], 0.012, DARK, 4); k.box(hx, 2.95, hz, 0.42, 0.34, 0.16, YEL, { rough: 0.5, metal: 0.2 }); for (const s of [-1, 1]) k.add(cyl(0.13, 0.03, 0.004, 12), DARK, { rough: 0.5, metal: 0.4, p: [hx + s * 0.0, 2.98, hz + s * 0.09 - 0.015], r: [PI / 2, 0, 0] }); k.add(tube([[hx, 2.78, hz], [hx, 2.62, hz], [hx + 0.11, 2.5, hz], [hx + 0.09, 2.36, hz], [hx - 0.04, 2.33, hz], [hx - 0.11, 2.42, hz]], t => 0.036 - 0.018 * t, { radial: 7 }), STEEL, { rough: 0.35, metal: 0.8 });
  }

  // ground floor of the lot and everything beyond it
  root.add(suburb(quality)); return { root, floor, ceiling, floors, decks, lids, groups, light, outside: root.getObjectByName('outside') };
}
const FLOOR_ROOMS = [['office', 'store'], ['bed', 'living']];

// Roofs, gardens, two streets and the last light on all of it. Too far away to be lit by anything else: the light is painted on
function suburb(quality) {
  const g = new THREE.Group(), L = [], d = new THREE.Vector3(...SUN.dir).normalize(), haze = new THREE.Color(...SKY.dome.horizon).multiplyScalar(0.62), R = rng(12), col = new THREE.Color(); g.name = 'outside';
  const put = (q, c, p, r, s, glow = 0) => { q = q.clone(); if (p || r || s) xf(q, p, r, s); const P = q.attributes.position, N = q.attributes.normal, n = P.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const l = max(0, N.getX(i) * d.x + N.getY(i) * d.y + N.getZ(i) * d.z), up = 0.5 + 0.5 * N.getY(i), far = 1 - Math.exp(-hypot(P.getX(i), P.getZ(i)) / 170); col.set(c); if (!glow) { col.r *= 0.20 + 0.16 * up + 1.55 * l; col.g *= 0.19 + 0.17 * up + 0.92 * l; col.b *= 0.20 + 0.22 * up + 0.45 * l; } else col.multiplyScalar(glow); col.lerp(haze, far * (glow ? 0.4 : 1)); col.toArray(a, i * 3); } q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.deleteAttribute('k'); q.deleteAttribute('uv'); L.push(q); };
  const ground = surf((u, v) => [(u - 0.5) * 640, -0.32, (v - 0.5) * 640], 24, 24), P = ground.attributes.position; void P; put(ground, '#5d6b3a'); const low = -0.3, strip = (a, b, c, e, k) => { const nx = Math.ceil((c - a) / 30), nz = Math.ceil((e - b) / 30); const g = surf((u, v) => [a + (c - a) * u, low + 0.022, e + (b - e) * v], nx, nz), q = g.attributes.normal; for (let i = 0; i < q.count; i++) q.setXYZ(i, 0, 1, 0); put(g, k); };      // in short lengths: far points are pulled in one by one
  strip(-13, -14, 13, 15, '#8b7a5c'); strip(-220, -31, 220, -24, '#4a4a4c'); strip(-220, 30, 220, 36, '#4a4a4c'); strip(-42, -200, -36, 200, '#4a4a4c'); strip(46, -200, 52, 200, '#4a4a4c'); for (const z of [-22.8, 28.8]) strip(-220, z - 0.7, 220, z + 0.7, '#a39a88');
  const roof = (w, h, e) => { const s = new THREE.BufferGeometry(), W = w / 2 + 0.5, D = e / 2 + 0.5, A = [[-W, 0, -D], [W, 0, -D], [W, 0, D], [-W, 0, D], [-W + e * 0.42, h, 0], [W - e * 0.42, h, 0]], T = [[3, 2, 5], [3, 5, 4], [1, 0, 4], [1, 4, 5], [0, 3, 4], [2, 1, 5]]; s.setAttribute('position', new THREE.Float32BufferAttribute(T.flat().flatMap(i => A[i]), 3)); s.setIndex([...Array(18).keys()]); s.computeVertexNormals(); s.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(36).fill(0), 2)); return s; };
  const house = (x, z, turn) => { const w = 10 + 4 * R(), e = 7.5 + 2 * R(), c = ['#c9b79a', '#b98268', '#d6cdb8', '#a5614a', '#b9c0b4'][R() * 5 | 0], two = R() < 0.25 ? 5.4 : 2.9, r = [0, turn, 0]; put(box(w, two, e), c, [x, low + two / 2, z], r); const q = roof(w, 1.9 + 0.7 * R(), e); put(q, ['#7a4436', '#5b5550', '#8a5a42', '#4f5a60'][R() * 4 | 0], [x, low + two, z], r);
    for (const s of [-0.3, 0.28]) for (const f of [-1, 1]) { const a = new THREE.Vector3(s * w, 0, f * (e / 2 + 0.03)).applyAxisAngle(new THREE.Vector3(0, 1, 0), turn), on = R() < 0.34; put(box(1.7, 1.2, 0.05), on ? '#ffbe6a' : '#2a3036', [x + a.x, low + 1.6, z + a.z], r, null, on ? 1.35 : 0); } if (R() < 0.6) put(box(0.6, 1.6, 0.6), c, [x + 1.5, low + two + 1.5, z + 0.8], r); };
  const tree = (x, z, s) => { put(cyl(0.16 * s, 2 * s, 0.01, 5), '#5a4634', [x, low, z]); for (let i = 0; i < 3; i++) put(ball(1.5 * s, 1.35 * s, 1.5 * s, 7), ['#4c5c2c', '#5c6a34', '#3f5230'][i], [x + (R() - 0.5) * 1.6 * s, low + (2.4 + i * 0.9) * s, z + (R() - 0.5) * 1.6 * s]); };
  const half = quality === 'low' ? 0.6 : 1; for (const [z, n] of [[-39, 7], [-56, 7], [44, 7], [62, 7], [20, 0]]) for (let i = 0; i < n * half + 0.5 && n; i++) { const x = -100 + i * 30 + 8 * R(); if (Math.abs(x + 39) < 10 || Math.abs(x - 49) < 10) continue; house(x, z + 3 * R(), 0); tree(x + 12, z + 5 * R() - 2, 0.8 + 0.7 * R()); }
  for (const x of [-52, -28, 32, 62, -74]) for (let i = 0; i < 4; i++) { house(x + 2 * R(), -14 + i * 15 - (i > 2 ? 90 : 0), PI / 2); tree(x + (x < 0 ? 8 : -8), -8 + i * 15, 0.7 + 0.8 * R()); } for (let i = 0; i < 30 * half; i++) { const a = i * 2.4, r = 75 + 100 * R(); tree(cos(a) * r, sin(a) * r, 1.2 + R()); }
  // hills, a church spire, the water tower
  for (const [f, h, c, r] of [[0, 20, '#5a6650', 250], [2, 34, '#4d5a5c', 295]]) put(surf((u, v) => { const a = u * 2 * PI; return [cos(a) * r, low - 1 + v * h * (0.45 + 0.30 * sin(a * 3 + f) + 0.18 * sin(a * 7 + f * 2)), sin(a) * r]; }, 60, 1), c); put(box(7, 9, 15), '#a08a72', [-92, low + 4.5, 34]); put(box(4.4, 15, 4.4), '#a08a72', [-92, low + 7.5, 24]); put(lathe([[3.4, 0], [0, 11]], 4, { start: PI / 4 }), '#4f4a4a', [-92, low + 15, 24]); put(cyl(0.8, 15, 0.01, 6), '#8b9294', [88, low, -58]); put(lathe([[0, 0], [5, 1.5], [5, 6], [0, 8]], 12), '#a9b0ae', [88, low + 14, -58]);
  // fence of the lot, site hut roofs, sand, the foot of the crane and its arm above
  for (let i = 0; i < 9; i++) for (const z of [-13, 14.4]) put(box(2.5, 1.9, 0.03), '#8f9798', [-11 + i * 2.75, low + 0.95, z]); put(ball(2.6, 1.3, 2.4, 9), '#b99c66', [-3, low - 0.1, -11.4]); put(ball(1.9, 0.9, 1.8, 8), '#8f8c85', [3, low - 0.1, -11.8]); put(box(5.4, 2.5, 2.4), '#b9c0b4', [10.8, low + 1.4, -6], [0, PI / 2, 0]);
  { const x = 12.5, z = 11, c = '#d9a01c'; for (const a of [-0.8, 0.8]) for (const b of [-0.8, 0.8]) put(box(0.14, 34, 0.14), c, [x + a, low + 17, z + b]); for (let i = 0; i < 21; i++) { put(box(2.2, 0.08, 0.08), c, [x, low + 0.8 + i * 1.6, z + 0.8 * (i % 2 ? 1 : -1)], [0, 0, i % 2 ? 0.75 : -0.75]); put(box(0.08, 0.08, 2.2), c, [x + 0.8 * (i % 2 ? 1 : -1), low + 0.8 + i * 1.6, z], [i % 2 ? 0.75 : -0.75, 0, 0]); } put(box(1.7, 2.0, 1.9), '#e6e2d6', [x, low + 34, z]); const arm = [0, 0.68, 0]; for (const [y, q] of [[35.4, -0.5], [35.4, 0.5], [36.6, 0]]) put(box(38, 0.13, 0.13), c, [x - 9.5, low + y, z - 7.8 + q], arm); put(box(3.4, 1.6, 1.4), '#8b8680', [x + 6.4, low + 34.8, z + 5.2], arm); }
  const far = new THREE.Mesh(merge(L), mat('suburb')), dome = new THREE.Mesh(new THREE.IcosahedronGeometry(320, 4), mat('evening')); far.name = 'suburb'; dome.name = 'dome'; dome.renderOrder = -10; far.renderOrder = -9; for (const o of [far, dome]) o.frustumCulled = false; g.add(dome, far); g.userData.dynamic = false; return g; void STEP; void min;
}

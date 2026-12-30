// The house itself (walls, joinery, floors, ceilings, eaves) and the bare yard (ground, fence, sky). Everything that can be hit lives in props*.js.
import * as THREE from 'three';
import { rbox, box, quad, plate, rect, lathe, cyl, ball, tube, bends, surf, xf, rng, noise, merge } from '../../props/geo.js';
import { sweep } from '../../room/geom.js';
import { mat, addMaterial, originalProps } from '../kit.js';
import { ShellKit, PAT, packLight, groundMaterial, skyMaterial, farMaterial } from '../shellkit.js';
import { ROOMS, WALLS, OPENINGS, HOUSE, PATIO, BEDS, ROUNDS, STONES, PATCH, SUN, H, solids, isGrass } from './plan.js';
import { SKY, FLOOR_RUGS } from './look.js';
import { region, artMaterial } from './art.js';
import { leaves, lump } from './parts.js';

const { PI, sin, cos, abs, hypot } = Math, WHITE = '#efece2', TRIM = { rough: 0.32 };
const FACE = { 'z+': [0, 1], 'z-': [PI, -1], 'x+': [PI / 2, -1], 'x-': [-PI / 2, 1] };     // turn, and sign from world to local along the wall
const frame = (dir, plane) => { const m = new THREE.Matrix4().makeRotationY(FACE[dir][0]); return dir[0] === 'z' ? m.setPosition(0, 0, plane) : m.setPosition(plane, 0, 0); };
const WALLCOL = {
  living: { color: '#e9dfc6', pat: PAT.stripe }, kitchen: { color: '#f0e6c6', pat: PAT.plaster }, hall: { color: '#cdd6c2', pat: PAT.plaster }, bedroom: { color: '#bccfd6', pat: PAT.plaster }, yard: { color: '#8d6857', pat: PAT.brick },
};
const SKIRT = [[0, 0.135], [0.008, 0.135], [0.012, 0.122], [0.012, 0.108], [0.017, 0.1], [0.017, 0], [0, 0]].reverse(), CORNICE = [[0, H - 0.075], [0.012, H - 0.075], [0.02, H - 0.05], [0.045, H - 0.018], [0.07, H - 0.012], [0.07, H], [0, H]];
const runs = (a, b, holes) => { const out = []; let u = a; for (const [p, q] of [...holes].sort((x, y) => x[0] - y[0])) { if (p > u) out.push([u, p]); u = Math.max(u, q); } if (b > u) out.push([u, b]); return out; };

addMaterial('indoor', () => groundMaterial('indoor', `
  vec4 L = vec4(${ROOMS.living.cell.join(', ')}), Kk = vec4(${ROOMS.kitchen.cell.join(', ')}), Hh = vec4(${ROOMS.hall.cell.join(', ')});
  vec4 pile = texture2D(uN, P.xz * 7.0);
  if (rect(P.xz, Kk) < 0.0 && P.z < -1.12) {                            // sheet lino: cream and sage squares, worn where people walk
    vec2 t = P.xz / 0.32, id = floor(t); float chk = mod(id.x + id.y, 2.0); vec2 g = abs(fract(t) - 0.5) * 0.32; float e = 0.16 - max(g.x, g.y);
    c = mix(vec3(0.60, 0.53, 0.38), vec3(0.235, 0.33, 0.255), chk) * (0.84 + 0.3 * n0.r) * (0.95 + 0.1 * hash1(id)); c *= 1.0 - 0.35 * smoothstep(0.0016 + aa, 0.0004, e) * min(1.0, 0.003 / aa); rough = 0.26 + 0.2 * n1.a - 0.05 * n2.b; pBump = (vec2(texture2D(uN, P.xz * 0.37 + vec2(0.02, 0.0)).b, texture2D(uN, P.xz * 0.37 + vec2(0.0, 0.02)).b) - texture2D(uN, P.xz * 0.37).b) * 0.05;
  } else if (rect(P.xz, Hh) < 0.0) {                                       // honey-coloured boards
    float w = 0.125, row = floor(P.x / w), u = P.z / 1.7 + hash1(vec2(row, 3.0)); vec2 id = vec2(row, floor(u)); float h = hash1(id), gx = abs(fract(P.x / w) - 0.5) * w, gz = abs(fract(u) - 0.5) * 1.7;
    float grain = texture2D(uN, vec2(P.x * 2.6 + h * 7.0, P.z * 0.16 + h)).a, fine = texture2D(uN, vec2(P.x * 9.0 + h * 3.0, P.z * 0.35)).a; c = mix(vec3(0.33, 0.165, 0.062), vec3(0.52, 0.30, 0.125), h * 0.55 + grain * 0.55) * (0.84 + 0.3 * fine);
    float e = min(w * 0.5 - gx, 0.85 - gz); c *= 1.0 - 0.62 * smoothstep(0.0018 + aa, 0.0006, e) * min(1.0, 0.004 / aa); rough = 0.3 + 0.18 * fine; pBump.x = (grain - 0.5) * 0.02;
  } else {
    bool liv = rect(P.xz, L) < 0.0; c = liv ? vec3(0.43, 0.345, 0.235) : vec3(0.165, 0.215, 0.275);
    float loop = texture2D(uN, P.xz * 22.0).r; c *= 0.78 + 0.26 * loop + 0.2 * (pile.g - 0.5) + 0.34 * (n1.b - 0.5) + 0.18 * (n2.b - 0.5); rough = 1.0; pBump = (vec2(texture2D(uN, P.xz * 22.0 + 0.004).r, texture2D(uN, P.zx * 22.0 + 0.004).r) - loop) * 0.35;
  }`));
const ST = STONES.map((s, i) => `vec3(${s[0].toFixed(2)}, ${s[1].toFixed(2)}, ${(0.27 + 0.03 * sin(i * 2.3)).toFixed(3)})`);
addMaterial('ground', () => groundMaterial('ground', `
  vec2 p = P.xz; float soft = 0.05 * (texture2D(uN, p * 0.9).b - 0.5) + 0.05 * (n0.a - 0.5);
  float patio = rect(p, vec4(${PATIO.join(', ')})), bed = ${BEDS.map((b, i) => (i < BEDS.length - 1 ? 'min(' : '') + `rect(p, vec4(${b.join(', ')}))`).join(', ')}${')'.repeat(BEDS.length - 1)};
  ${ROUNDS.map(r => `bed = min(bed, length(p - vec2(${r[0]}, ${r[1]})) - ${r[2]});`).join(' ')}
  float st = 9.0, sid = 0.0; vec3 S[${STONES.length}]; ${ST.map((s, i) => `S[${i}] = ${s};`).join(' ')} for (int i = 0; i < ${STONES.length}; i++) { vec2 d = p - S[i].xy; float a = atan(d.y, d.x), r = length(d) - S[i].z * (1.0 + 0.07 * sin(a * 3.0 + float(i) * 2.0) + 0.05 * sin(a * 5.0 + float(i))); if (r < st) { st = r; sid = float(i); } }
  if (patio < 0.0) {                                                      // concrete slabs, 60 cm, weathered, moss in the joints
    vec2 t = p / 0.6 + vec2(0.4, 0.35); vec2 id = floor(t), g = abs(fract(t) - 0.5) * 0.6; float h = hash1(id), e = 0.3 - max(g.x, g.y); vec3 k = h < 0.33 ? vec3(0.36, 0.315, 0.245) : h < 0.66 ? vec3(0.335, 0.315, 0.275) : vec3(0.375, 0.30, 0.235);
    c = k * (0.76 + 0.3 * n0.r) * (0.84 + 0.36 * n2.b) * (0.9 + 0.2 * n1.a); float edge = smoothstep(0.012, 0.004, e + soft * 0.06); vec3 joint = mix(vec3(0.10, 0.085, 0.06), vec3(0.075, 0.115, 0.03), smoothstep(0.42, 0.6, n1.b)); c = mix(c, joint, edge); c *= 1.0 - 0.14 * smoothstep(0.05, 0.0, e); rough = 0.86; pBump = (vec2(texture2D(uN, p * 1.55 + vec2(0.004, 0.0)).r, texture2D(uN, p * 1.55 + vec2(0.0, 0.004)).r) - n0.r) * 0.16;
  } else {
    float mow = 0.5 + 0.5 * sin(p.x * 5.6 + 0.35 * sin(p.y * 0.4)); vec4 f = texture2D(uN, p * 3.3);
    c = mix(vec3(0.070, 0.108, 0.022), vec3(0.112, 0.156, 0.034), 0.35 * mow + 0.65 * n2.b) * (0.72 + 0.5 * f.r); c = mix(c, vec3(0.20, 0.185, 0.066), 0.42 * smoothstep(0.55, 0.8, n1.b * 0.6 + n2.a * 0.4)); rough = 0.95;
    float worn = smoothstep(1.4, 0.2, length(p - vec2(1.3, 3.0))) * 0.6; c = mix(c, vec3(0.20, 0.15, 0.085) * (0.8 + 0.4 * n0.r), worn * smoothstep(0.35, 0.7, n1.b + 0.15));
    float b = smoothstep(0.02 + aa, -0.02, bed + soft); vec3 soil = mix(vec3(0.052, 0.032, 0.019), vec3(0.135, 0.082, 0.045), texture2D(uN, p * 5.0).r) * (0.7 + 0.6 * n0.a); c = mix(c, soil, b);
    float s = smoothstep(0.008 + aa, -0.008, st + soft * 0.1); vec3 stone = mix(vec3(0.24, 0.215, 0.18), vec3(0.31, 0.275, 0.225), hash1(vec2(sid, 1.0))) * (0.72 + 0.34 * n0.r) * (0.85 + 0.3 * n1.b); c *= 1.0 - 0.45 * smoothstep(0.05, 0.0, abs(st)); c = mix(c, stone, s); rough = mix(rough, 0.85, s);
    pBump = (vec2(texture2D(uN, p * 5.0 + vec2(0.006, 0.0)).r, texture2D(uN, p * 5.0 + vec2(0.0, 0.006)).r) - texture2D(uN, p * 5.0).r) * (0.1 + 0.4 * b);
  }`));
addMaterial('rug', () => { const m = artMaterial(); m.roughness = 1; m.userData = { shell: true, noOcclude: true, place: { floor: true } }; return m; });
addMaterial('sky', () => skyMaterial({ ...SKY.dome, dir: SUN.dir }));
addMaterial('far', farMaterial);

function openingParts(k, o, w, m, sgn) {                    // everything that sits inside the hole, in the frame of the wall's high side (z = 0), wall behind it
  const T = w.line[1] - w.line[0], a = sgn * o.at, hw = o.w / 2, col = o.id === 'frontDoor' ? '#efece2' : WHITE; k.face(m);
  k.add(quad(T, o.y1 - o.y0), col, { ...TRIM, p: [a - hw, (o.y0 + o.y1) / 2, -T / 2], r: [0, PI / 2, 0] }).add(quad(T, o.y1 - o.y0), col, { ...TRIM, p: [a + hw, (o.y0 + o.y1) / 2, -T / 2], r: [0, -PI / 2, 0] }).add(quad(o.w, T), col, { ...TRIM, p: [a, o.y1, -T / 2], r: [PI / 2, 0, 0] });
  if (o.kind === 'window') {
    k.add(quad(o.w, T), col, { ...TRIM, p: [a, o.y0, -T / 2], r: [-PI / 2, 0, 0] }); const z = -T / 2, h = o.y1 - o.y0, y = (o.y0 + o.y1) / 2, n = o.panes, f = 0.055, P = '#f3f1e9';
    for (const s of [-1, 1]) { k.box(a + s * (hw - f / 2), y, z, f, h, 0.07, P, TRIM); k.box(a, y + s * (h / 2 - f / 2), z, o.w, f, 0.07, P, TRIM); }
    for (let i = 1; i < n; i++) k.box(a - hw + o.w * i / n, y, z, f * 0.9, h, 0.062, P, TRIM);
    for (let i = 0; i < n; i++) { const c = a - hw + o.w * (i + 0.5) / n, pw = o.w / n - f; for (const s of [-1, 1]) { k.box(c + s * (pw / 2 - 0.018), y, z + 0.006, 0.03, h - 2 * f, 0.045, P, TRIM); k.box(c, y + s * (h / 2 - f - 0.016), z + 0.006, pw, 0.03, 0.045, P, TRIM); } if (n > 2) k.box(c, o.y1 - 0.42, z + 0.004, pw, 0.028, 0.04, P, TRIM); k.add(quad(pw, h - 2 * f), '#dfeef0', { key: 'clear', p: [c, y, z] }); k.box(c + pw * 0.3, o.y0 + 0.1, z + 0.035, 0.09, 0.014, 0.014, '#c9b26a', { rough: 0.3, metal: 1 }); }
    return;
  }
  if (!o.shut) k.box(a, 0.006, -T / 2, o.w, 0.012, T, o.id === 'backDoor' ? '#9a9c98' : '#a9843f', { rough: 0.35, metal: 0.8 });
}
// Panelled leaf, hinge edge at x = 0, thickness around z = 0
function leaf(k, w, h, kind) {
  const inner = w - 0.22, c = kind === 'front' ? '#3f6b5c' : WHITE, st = 0.11, d = 0.04, glass = kind !== 'panel', y0 = 0.012;
  for (const x of [st / 2, w - st / 2]) k.box(x, y0 + h / 2, 0, st, h, d, c, TRIM); for (const [y, t] of [[h - 0.07, 0.14], [0.11, 0.22], [kind === 'panel' ? 0.98 : 0.88, 0.16]]) k.box(w / 2, y0 + y, 0, w - 2 * st, t, d, c, TRIM);
  const fill = (ya, yb, gl) => { const y = (ya + yb) / 2 + y0; if (gl) { k.add(quad(inner, yb - ya), kind === 'front' ? '#f4ead0' : '#dfeef0', { key: 'clear', p: [w / 2, y, 0] }); if (kind === 'glazed') for (let i = 1; i < 3; i++) k.box(w / 2, ya + (yb - ya) * i / 3 + y0, 0, inner, 0.022, 0.03, c, TRIM); if (kind === 'glazed') k.box(w / 2, y, 0, 0.022, yb - ya, 0.03, c, TRIM); }
    else for (const s of [-1, 1]) { k.box(w / 2 + s * (inner / 4 + 0.012), y, 0, inner / 2 - 0.03, yb - ya, 0.016, c, TRIM); k.box(w / 2 + s * (inner / 4 + 0.012), y, 0, inner / 2 - 0.12, yb - ya - 0.09, 0.03, c, { ...TRIM, b: 0.012 }); } };
  k.box(w / 2, y0 + 0.5, 0, 0.05, 0.62, 0.036, c, TRIM); if (kind === 'panel') k.box(w / 2, y0 + h * 0.74, 0, 0.05, h * 0.46, 0.036, c, TRIM).box(w / 2, y0 + h / 2, 0, inner, h - 0.2, 0.008, c, TRIM); if (kind === 'front') k.add(quad(inner, h - 1.1), new THREE.Color(0.85, 0.8, 0.66), { key: 'far', p: [w / 2, y0 + (0.96 + h - 0.14) / 2, -0.004] }); fill(0.22, kind === 'panel' ? 0.9 : 0.8, false); fill(kind === 'panel' ? 1.06 : 0.96, h - 0.14, glass);
  for (const s of [-1, 1]) { k.add(cyl(0.024, 0.008, 0.002, 14), '#b9a15c', { rough: 0.28, metal: 1, p: [w - 0.055, 1.02, s * 0.02], r: [s * PI / 2, 0, 0] }); k.add(tube(bends([[w - 0.055, 1.02, s * 0.02], [w - 0.055, 1.02, s * 0.062], [w - 0.17, 1.02, s * 0.062]], 0.02, 3), 0.008, { radial: 6 }), '#b9a15c', { rough: 0.28, metal: 1 }); }
}

// the front door is a piece of its own, because now and then somebody comes in by it: door.js
export function frontLeaf() { const k = new ShellKit(), g = new THREE.Group(), l = new THREE.Group(); leaf(k, 1.03, 2.09, 'front'); k.into(l); l.position.set(-0.815, 0, -11.45); g.add(l); g.name = 'frontdoor'; g.userData.lightHost = 'walls'; return { group: g, leaf: l }; }

export function buildShell({ quality }) {
  const root = new THREE.Group(), k = new ShellKit(), groups = {}, add = (id, host) => { const g = new THREE.Group(); g.name = id; g.userData.lightHost = host; k.into(g); root.add(g); groups[id] = g; return g; }; root.name = 'house';
  // surfaces that own part of the wall map
  const light = [], own = (id, o, u, v, n) => { const r = { zone: id, o, u, v, n }; light.push(r); return r; }, ofWall = {};
  for (const w of WALLS) for (const [side, ids, dir] of [[0, w.n, '-'], [1, w.p, '+']]) for (const id of ids) {
    const b = ROOMS[id].box, z = w.axis === 'z', a0 = z ? b[0] : b[1], a1 = z ? b[2] : b[3], I = side ? 0.02 : -0.02, y1 = id === 'yard' ? 2.75 : H, c = w.line[side];
    ofWall[w.id + id] = z ? own(id, [a0, 0, c + I], [a1 - a0, 0, 0], [0, y1, 0], [0, 0, side ? 1 : -1]) : own(id, [c + I, 0, a0], [0, 0, a1 - a0], [0, y1, 0], [side ? 1 : -1, 0, 0]);
    ofWall[w.id + id].dir = w.axis + dir;
  }
  const ceil = {}; for (const [id, r] of Object.entries(ROOMS)) if (!r.open) ceil[id] = own(id, [r.box[0], H - 0.02, r.box[1]], [r.box[2] - r.box[0], 0, 0], [0, 0, r.box[3] - r.box[1]], [0, -1, 0]);
  packLight(light, 1024);

  for (const w of WALLS) {
    const holesW = OPENINGS.filter(o => o.wall === w.id), T = w.line[1] - w.line[0];
    for (const [side, ids, d] of [[0, w.n, '-'], [1, w.p, '+']]) {
      const dir = w.axis + d, m = frame(dir, w.line[side]), sg = FACE[dir][1]; k.face(m);
      const span = (a, b) => sg > 0 ? [a, b] : [-b, -a];
      if (!ids.length) { const [a, b] = span(w.a, w.b); for (const [p, q] of runs(a, b, holesW.map(o => span(o.at - o.w / 2, o.at + o.w / 2)))) k.lit(p, -0.1, q, H, '#8d5a41', { metal: PAT.brick }); for (const o of holesW) { const [p, q] = span(o.at - o.w / 2, o.at + o.w / 2); k.lit(p, -0.1, q, o.y0, '#8d5a41', { metal: PAT.brick }); k.lit(p, o.y1, q, H, '#8d5a41', { metal: PAT.brick }); } continue; }
      for (const id of ids) {
        const b = ROOMS[id].box, A = w.axis === 'z' ? [b[0], b[2]] : [b[1], b[3]], [u0, u1] = span(...A), L = ofWall[w.id + id], C = WALLCOL[id], yard = id === 'yard', top = yard ? 2.75 : H, holes = holesW.filter(o => o.at > A[0] && o.at < A[1]), hs = holes.map(o => [...span(o.at - o.w / 2, o.at + o.w / 2), o]);
        const paper = (p, q, y0, y1) => k.lit(p, y0, q, y1, C.color, { metal: C.pat, light: L, rough: yard ? 0.92 : 0.84 });
        for (const [p, q] of runs(u0, u1, hs)) paper(p, q, 0, top); for (const [p, q, o] of hs) { paper(p, q, 0, o.y0); paper(p, q, o.y1, top); }
        const doors = hs.filter(h => h[2].y0 === 0), gap = yard ? 0 : 0.075;
        for (const [p, q, o] of hs) if (o.kind !== 'arch' || true) {                // architraves, sills
          if (yard) { if (o.y0) { k.box((p + q) / 2, o.y0 - 0.04, 0.03, q - p + 0.16, 0.075, 0.14, '#9b5a3c', { rough: 0.85 }); } k.box((p + q) / 2, o.y1 + 0.05, 0.004, q - p + 0.3, 0.1, 0.03, '#7f4a34', { rough: 0.85 }); continue; }
          for (const s of [p - 0.034, q + 0.034]) k.box(s, (o.y0 + o.y1) / 2 + (o.y0 ? 0 : 0.0), 0.009, 0.07, o.y1 - o.y0, 0.02, WHITE, { ...TRIM, b: 0.006 }); k.box((p + q) / 2, o.y1 + 0.036, 0.0095, q - p + 0.14, 0.072, 0.021, WHITE, { ...TRIM, b: 0.006 });
          if (o.y0) { k.box((p + q) / 2, o.y0 - 0.012, 0.03, q - p + 0.2, 0.026, 0.11, WHITE, TRIM); k.box((p + q) / 2, o.y0 - 0.05, 0.007, q - p + 0.1, 0.05, 0.014, WHITE, TRIM); }
        }
        if (yard) { k.box((u0 + u1) / 2, 0.07, 0.006, u1 - u0, 0.14, 0.012, '#70706a', { rough: 0.9 }); continue; }
        for (const [p, q] of runs(u0, u1, doors.map(h => [h[0] - gap, h[1] + gap]))) { k.add(sweep(SKIRT, p, q), WHITE, TRIM); if (id === 'hall') { k.lit(p, 0.13, q, 0.94, '#ebe8dc', { metal: PAT.panel, rough: 0.4, z: 0.006, light: L }); k.add(sweep([[0, 0.93], [0.02, 0.935], [0.03, 0.955], [0.022, 0.975], [0.012, 0.985], [0, 0.985]], p, q), WHITE, TRIM); } }
        k.add(sweep(CORNICE, u0, u1), '#f2efe6', { rough: 0.7 });
        if (id === 'kitchen' && (w.id === 's' || w.id === 'e')) { const [p, q] = w.id === 's' ? span(2.4, 7.2) : span(-3.9, -1.2); for (const [x, y] of runs(p, q, hs.map(h => [h[0] - 0.08, h[1] + 0.08]))) k.lit(x, 0.9, y, 1.5, '#ece7d6', { metal: PAT.tiles, rough: 0.16, z: 0.006, light: L }); for (const h of hs.filter(h => h[2].id === 'sinkWindow')) k.lit(h[0] - 0.08, 0.9, h[1] + 0.08, 1.02, '#ece7d6', { metal: PAT.tiles, rough: 0.16, z: 0.006, light: L }); }
        // sockets and switches
        const plate_ = (x, y, sw) => { k.box(x, y, 0.005, sw ? 0.078 : 0.12, 0.078, 0.01, '#f1ede0', { rough: 0.3 }); if (sw) k.box(x, y, 0.012, 0.02, 0.034, 0.008, '#fffdf4', { rough: 0.25 }); else for (const s of [-1, 1]) for (const q2 of [-1, 1]) k.box(x + s * 0.03 + q2 * 0.007, y + 0.004, 0.0105, 0.003, 0.011, 0.001, '#3a3a36', { sharp: true }); };
        ({ midliving: [[-5.55, 0.32], [-0.22, 1.1, 1]], i1living: [[-2.1, 0.3]], sliving: [[-6.5, 0.32]], midkitchen: [[3.6, 0.32], [0.5, 1.1, 1]], skitchen: [[2.05, 1.1, 1], [2.75, 1.16], [6.3, 1.16]], midhall: [[-0.2, 1.1, 1]], i2hall: [[-8.05, 1.1, 1]], nbedroom: [[-3.05, 0.32], [-5.2, 0.32]], i2bedroom: [[-8.05, 1.1, 1]] })[w.id + id]?.forEach(([x, y, s]) => plate_(sg * x, y, s));
      }
    }
    // tops and ends of the wall, and what fills its holes
    k.face(new THREE.Matrix4()); const L = w.b - w.a, c = (w.a + w.b) / 2, mid = (w.line[0] + w.line[1]) / 2, z = w.axis === 'z';
    k.add(quad(z ? L : T, z ? T : L), '#6b5d50', { rough: 0.8, p: z ? [c, H + 0.001, mid] : [mid, H + 0.001, c], r: [-PI / 2, 0, 0] });
    for (const e of [w.a, w.b]) k.add(quad(T, H), '#6b5d50', { rough: 0.8, p: z ? [e, H / 2, mid] : [mid, H / 2, e], r: [0, z ? PI / 2 : 0, 0] });
    const dir = w.axis + '+', m = frame(dir, w.line[1]); for (const o of holesW) openingParts(k, o, w, m, FACE[dir][1]);
    const door = (id, x, z0, yaw, kind, h) => { const o = OPENINGS.find(q => q.id === id); k.face(new THREE.Matrix4().makeRotationY(yaw).setPosition(x, 0, z0)); leaf(k, o.w - 0.02, h, kind); };
    if (w.id === 's') door('backDoor', 0.55, -0.915, PI + 0.03, 'glazed', 2.08); 
    if (w.id === 'i2') door('bedDoor', -2.02, -6.765, PI + 0.06, 'panel', 2.09); if (w.id === 'i3') { door('parentsDoor', 1.235, -8.02, -PI / 2, 'panel', 2.07); door('bathDoor', 1.235, -10.52, -PI / 2, 'panel', 2.07); }
    add(w.id, 'walls');
  }

  // floors
  const plane = (r, y, key) => { const g = quad(r[2] - r[0], r[3] - r[1]); xf(g, null, [-PI / 2, 0, 0]); xf(g, [(r[0] + r[2]) / 2, y, (r[1] + r[3]) / 2]); const n = 4, a = new Float32Array(n * 3).fill(1); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); const m = new THREE.Mesh(g, mat(key)); m.name = key; return m; };
  const floor = new THREE.Group(); floor.name = 'floor'; floor.userData.lightHost = 'shell'; root.add(floor);
  floor.add(plane([HOUSE[0], -6.28, HOUSE[2], -1.08], 0, 'indoor'), plane([HOUSE[0], HOUSE[1], 1.44, -6.28], 0, 'indoor'));
  const yardFloor = new THREE.Group(); yardFloor.userData.lightHost = 'shell'; yardFloor.add(plane([-7.44, -1.08, 7.44, 11.64], -0.001, 'ground')); root.add(yardFloor); yardFloor.name = 'ground';
  for (const [r, cell, col] of FLOOR_RUGS) { const g = quad(r[2] - r[0], r[3] - r[1], region(cell)); xf(g, null, [-PI / 2, 0, 0]); xf(g, [(r[0] + r[2]) / 2, 0.01, (r[1] + r[3]) / 2]); const a = new Float32Array(12); for (let i = 0; i < 12; i++) a[i] = col ?? 1; g.setAttribute('color', new THREE.BufferAttribute(a, 3)); const m = new THREE.Mesh(g, mat('rug')); m.name = 'rug'; floor.add(m); }

  // ceilings, lamps, and the eaves and roof one sees from the yard
  for (const [id, r] of Object.entries(ROOMS)) if (!r.open) { const b = r.box; k.face(new THREE.Matrix4().makeRotationX(PI / 2).setPosition(0, H, 0)); k.lit(b[0], b[1], b[2], b[3], '#f1eee5', { light: ceil[id], rough: 0.9 }); }
  k.face(new THREE.Matrix4());
  for (const [x, z, r] of [[-3.9, -3.7, 0.2], [3.4, -3.9, 0.17], [-0.3, -8.8, 0.15], [-4.6, -8.7, 0.18]]) { k.add(cyl(r * 0.45, 0.02, 0.004, 20), '#b49a55', { rough: 0.3, metal: 1, p: [x, H - 0.021, z] }); k.add(lathe([[0, -0.1], [r * 0.5, -0.09], [r * 0.85, -0.06], [r, -0.02], [r * 0.9, 0]], 22, { crease: 180 }), new THREE.Color(1.5, 1.42, 1.2), { rough: 0.25, p: [x, H - 0.012, z] }); }
  k.box(0, H + 0.045, -6.3, 14.9, 0.05, 10.7, '#6b5b48', { sharp: true });        // loft floor: keeps the sun out where wall and ceiling meet
  const eave = 0.55, rx = 7.95, zE = -0.96 + eave, zR = -6.3, yE = 2.86, yR = 5.1, sl = Math.atan2(yR - yE, zE - zR), len = hypot(yR - yE, zE - zR);
  k.add(quad(2 * rx, len), '#7b4334', { rough: 0.85, metal: PAT.roof, p: [0, (yE + yR) / 2 + 0.1, (zE + zR) / 2], r: [-(PI / 2 - sl), 0, 0] }).add(quad(2 * rx, len), '#7b4334', { rough: 0.85, metal: PAT.roof, p: [0, (yE + yR) / 2 + 0.1, zR - (zE - zR) / 2], r: [-(PI / 2 + sl), 0, 0] });
  k.box(0, 2.77, -0.96 + eave / 2, 2 * rx, 0.02, eave, '#e9e6db', { sharp: true }).box(0, 2.86, zE, 2 * rx, 0.18, 0.025, '#e9e4d3', TRIM); k.add(sweep([[0, 0.1], [0, 0], [0.03, -0.03], [0.09, -0.03], [0.12, 0], [0.12, 0.1], [0.11, 0.1], [0.108, 0.005], [0.085, -0.02], [0.035, -0.02], [0.012, 0.005], [0.012, 0.1]], -rx, rx), '#e4e0d0', { rough: 0.4, p: [0, 2.87, zE + 0.012] });
  for (const x of [-7.05, 7.05]) { k.add(tube(bends([[x, 2.85, zE + 0.05], [x, 2.7, zE + 0.05], [x, 2.6, -0.9], [x, 0.08, -0.9], [x, 0.03, -0.8]], 0.08, 4), 0.034, { radial: 10 }), '#e4e0d0', { rough: 0.4 }); }
  const ceiling = add('ceiling', 'shell');

  // fence: every paling a little different; bed edging and patio kerb belong to the ground
  const R = rng(5), paling = (x, z, yaw, i) => { const h = 1.78 + 0.05 * R() - 0.03, tint = new THREE.Color().setHSL(0.075 + 0.02 * R(), 0.22 + 0.1 * R(), 0.24 + 0.11 * R()); k.add(box(0.098, h, 0.018), tint, { key: 'wood', p: [x, h / 2 - 0.02, z], r: [0.004 * (R() - 0.5), yaw, 0.016 * (R() - 0.5)] }); void i; };
  const fence = (id, len2, place) => { const n = Math.round(len2 / 0.107); for (let i = 0; i < n; i++) paling(...place((i + 0.5) / n, 0), i); return id; };
  const rail = (x0, z0, x1, z1) => { const L = hypot(x1 - x0, z1 - z0), yaw = Math.atan2(-(z1 - z0), x1 - x0); for (const y of [0.42, 1.45]) k.add(box(L, 0.075, 0.04), '#7d6a55', { key: 'wood', p: [(x0 + x1) / 2, y, (z0 + z1) / 2], r: [0, yaw, 0] }); const n = Math.round(L / 2.4); for (let i = 0; i <= n; i++) k.add(box(0.09, 1.86, 0.09), '#75634f', { key: 'wood', p: [x0 + (x1 - x0) * i / n, 0.93, z0 + (z1 - z0) * i / n] }); };
  const zs = -0.96, ze = 11.44;
  fence('fw', ze - zs, t => [-7.27, zs + t * (ze - zs), PI / 2]); rail(-7.33, zs, -7.33, ze); add('fw', 'yard'); fence('fe', ze - zs, t => [7.27, zs + t * (ze - zs), PI / 2]); rail(7.33, zs, 7.33, ze); add('fe', 'yard');
  fence('fs', 14.54, t => [-7.27 + t * 14.54, ze + 0.03, 0]); rail(-7.27, ze + 0.09, 7.27, ze + 0.09); 
  // the gate to the bush: the same palings, held by a frame of their own
  { const gx = -5.2, gz = ze + 0.005, g = (w, h, d, c, x, y, z, r = 0) => k.add(box(w, h, d), c, { key: 'wood', p: [gx + x, y, z], r: [0, 0, r] }); for (const s of [-1, 1]) { g(0.12, 2.02, 0.12, '#6b5945', s * 0.6, 1.0, gz); g(0.15, 0.04, 0.15, '#5d4c3a', s * 0.6, 2.03, gz); } for (const y of [0.4, 1.42]) g(1.04, 0.1, 0.035, '#8a7258', 0, y, gz + 0.012); g(1.36, 0.09, 0.03, '#846c52', 0, 0.91, gz + 0.012, 0.79);
    for (const y of [0.4, 1.42]) { k.add(box(0.34, 0.035, 0.012), '#3b3d3f', { rough: 0.5, p: [gx - 0.36, y, gz - 0.012] }); } k.add(box(0.14, 0.03, 0.02), '#4a4d50', { rough: 0.4, p: [gx + 0.47, 1.08, gz - 0.012] }); k.add(box(0.02, 0.09, 0.03), '#4a4d50', { rough: 0.4, p: [gx + 0.42, 1.08, gz - 0.026] }); }
  add('fs', 'yard');
  const edge = (x0, z0, x1, z1, c = '#7a5f45') => { const L = hypot(x1 - x0, z1 - z0); k.add(box(L, 0.1, 0.045), c, { key: 'wood', p: [(x0 + x1) / 2, 0.035, (z0 + z1) / 2], r: [0, Math.atan2(-(z1 - z0), x1 - x0), 0] }); };
  edge(-6.23, -0.28, -6.23, 10.43); edge(-6.23, 10.43, 3.62, 10.43); edge(3.62, 10.43, 3.62, 11.4); edge(6.33, 2.98, 6.33, 8.32); edge(6.33, 2.98, 7.2, 2.98); edge(6.33, 8.32, 7.2, 8.32); edge(-6.23, -0.28, -1.62, -0.28);
  for (const [x, z, r] of ROUNDS) for (let i = 0; i < 18; i++) { const a = i / 18 * 2 * PI; k.add(rbox(0.19, 0.09, 0.09, 0.012), new THREE.Color('#9a5a40').multiplyScalar(0.8 + 0.35 * R()), { rough: 0.9, p: [x + cos(a) * r, 0.025, z + sin(a) * r], r: [0, -a + PI / 2 + 0.08 * (R() - 0.5), 0.05 * (R() - 0.5)] }); }
  const trims = add('edges', 'yard'); trims.removeFromParent(); yardFloor.add(...trims.children.map(c => (c.userData = {}, c)));

  root.add(sky()); const grass = new THREE.Mesh(lawn(quality), mat('grass')); grass.name = 'grass'; grass.userData.lightHost = 'yard'; yardFloor.add(grass);
  return { root, floor, ceiling, yardFloor, grass, groups, light };
}

// Grass: single bent blades in small tufts, two triangles each, only where there is lawn. The patch at the end of the garden is a thing of its own.
// Keep the same planting sites and coverage with two wider blades per tuft.
export function blades(points, { seed = 1, tall = 1, lite = !originalProps } = {}) {
  const R = rng(seed), pos = [], nor = [], uv = [], col = [], idx = [], c = new THREE.Color();
  for (const [x, z] of points) for (let i = 0; i < (lite ? 2 : 4); i++) {
    const a = R() * 6.28, bx = x + (R() - 0.5) * 0.09, bz = z + (R() - 0.5) * 0.09, h = (0.032 + 0.035 * R()) * tall, w = (0.0042 + 0.003 * R()) * (lite ? 1.8 : 1), lean = (0.012 + 0.03 * R()) * tall, la = R() * 6.28, dx = cos(a) * w, dz = sin(a) * w, tx = cos(la) * lean, tz = sin(la) * lean, o = pos.length / 3;
    pos.push(bx - dx, 0, bz - dz, bx + dx, 0, bz + dz, bx + tx, h, bz + tz); for (let q = 0; q < 3; q++) nor.push(tx * 6, 0.9, tz * 6); uv.push(0, 0, 0, 0, 0.25, 0.3); idx.push(o, o + 1, o + 2);
    const dry = noise(x * 0.9, z * 0.9) * 0.5 + R() * 0.5; c.setRGB(0.105 + 0.07 * R() + 0.10 * Math.max(0, dry - 0.35), 0.168 + 0.075 * R(), 0.032 + 0.02 * R()); for (const q of [0.42, 0.42, 1.12]) col.push(c.r * q, c.g * q, c.b * q);
  }
  const g = new THREE.BufferGeometry(); for (const [n, a, s] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); g.setIndex(idx); return g;
}
function lawn(quality) {
  const R = rng(9), s = { low: 0.2, medium: 0.135, high: 0.118, ultra: 0.08 }[quality] || 0.098, pts = [];
  for (let z = -0.9; z < 11.4; z += s) for (let x = -7.2; x < 7.2; x += s) { const px = x + (R() - 0.5) * s * 1.6, pz = z + (R() - 0.5) * s * 1.6; if (isGrass(px, pz, 0.01) && hypot(px - PATCH[0], pz - PATCH[1]) > PATCH[2]) pts.push([px, pz]); }
  return blades(pts, { seed: 3 });
}

function sky() {
  const lite = !originalProps;
  const g = new THREE.Group(); g.name = 'sky'; const dome = new THREE.Mesh(new THREE.SphereGeometry(80, 32, 16), mat('sky')); dome.renderOrder = -2; dome.frustumCulled = false; g.add(dome);
  // next door: lumpy trees, a roof, and ground, coloured by hand because no baked light reaches them
  const list = [], R = rng(31), sun = new THREE.Vector3(...SUN.dir).normalize(), v = new THREE.Vector3(), tone = (geo, base, fn) => { const n = geo.attributes.normal, p = geo.attributes.position, a = new Float32Array(n.count * 3), c = new THREE.Color(base); for (let i = 0; i < n.count; i++) { v.fromBufferAttribute(n, i); const l = 0.42 + 0.9 * Math.max(0, v.dot(sun)) + 0.18 * v.y, k = l * (fn ? fn(p.getX(i), p.getY(i), p.getZ(i)) : 1); a.set([c.r * k * 1.12, c.g * k, c.b * k * 0.85], i * 3); } geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); list.push(geo); };
  const tree = (x, z, r, h, c) => {                      // crowns of large loose leaves round a dark middle, like the bushes but coarser
    const l = [], blobs = Array.from({ length: 6 }, (_, i) => [x + cos(i * 2.4) * r * 0.55 * Math.sqrt(R()), h + (i / 5 - 0.42) * r * 1.25, z + sin(i * 2.4) * r * 0.55 * Math.sqrt(R()), r * (0.62 - 0.05 * i)]), k = new THREE.Color(c), D = hypot(x, z);
    // Keep the same random stream for every following tree and fence post.
    const count = lite ? 300 : 460, span = lite ? 1.15 : 1;
    for (let i = 0; i < count; i++) { const b = blobs[i % 6], a = R() * 6.283, u = R() * 2 - 1, q = Math.sqrt(1 - u * u), n = [cos(a) * q, u, sin(a) * q], m = b[3] * (0.86 + 0.2 * R()), li = 0.42 + 1.1 * Math.max(0, n[0] * sun.x + n[1] * sun.y + n[2] * sun.z) + 0.16 * u + 0.16 * R(), haze = Math.min(0.12, D / 260); const f = [k.r * li * 1.15, k.g * li, k.b * li * 0.8].map((v, j) => v + (SKY.dome.horizon[j] * 0.7 - v) * haze); l.push([b[0] + n[0] * m, b[1] + n[1] * m * 0.9, b[2] + n[2] * m, ...n, span * 0.42 * (0.7 + 0.6 * R()) * r / 2.4, span * 0.29 * r / 2.4, ...f]); }
    for (let i = count; i < 460; i++) { R(); R(); R(); R(); R(); }
    const g2 = leaves(l, i0++); g2.setAttribute('color', new THREE.Float32BufferAttribute(g2.userData.col, 3)); list.push(g2);
    for (const b of blobs) tone(xf(lump(b[3] * 0.68, i0 + b[3] * 9, 0.6, lite ? 6 : 8), [b[0], b[1], b[2]]), new THREE.Color(c).multiplyScalar(0.8)); tone(xf(cyl(0.18, h, 0.01, 7), [x, 0, z]), '#4b3a2b');
  }; let i0 = 90;
  [[-12, 3, 2.3, 3.4], [-13.5, 9, 2.8, 4.2], [-10, 16, 2.2, 3.1], [-3, 18, 2.8, 4.4], [3.5, 16.5, 2.0, 2.9], [11, 17, 3.0, 4.6], [13, 8, 2.4, 3.5], [12.5, 0.5, 2.1, 3.2], [-14, -10, 2.6, 3.9]].forEach(([x, z, r, h], i) => tree(x, z, r, h, ['#3f5f2a', '#4d6b2c', '#34552d', '#5a7034'][i % 4]));
  // a neighbour: courses of brick, a hipped roof laid in rows, gutter, windows with something behind them, a chimney. w, d: half of it, eaves included. wall: brick or boards
  const house = (x, z, w, d, yaw, c, wall, boards = false) => {
    const y0 = 2.7, y1 = 4.5, put = (geo, col, fn) => tone(xf(geo, [x, 0, z], [0, yaw, 0]), col, fn), W = w - 0.4, D = d - 0.4, tint = (col, k) => new THREE.Color(col).multiplyScalar(k), rows = 9, at = (sx, sz, t) => [sx * (w - w * 0.4 * t), y0 + (y1 - y0) * t, sz * d * (1 - t)];
    const flat4 = (l, col) => { const q = new THREE.BufferGeometry(), p = []; for (const [i, j, m, n] of l) p.push(...i, ...j, ...m, ...i, ...m, ...n); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); q.setIndex([...Array(p.length / 3).keys()]); q.computeVertexNormals(); put(q, col); };
    for (let i = 0; i < rows; i++) { const t = i / rows, u = (i + 0.86) / rows, e = (i + 1) / rows, ring = (a, b2) => [[at(-1, 1, a), at(1, 1, a), at(1, 1, b2), at(-1, 1, b2)], [at(1, -1, a), at(-1, -1, a), at(-1, -1, b2), at(1, -1, b2)], [at(1, 1, a), at(1, -1, a), at(1, -1, b2), at(1, 1, b2)], [at(-1, -1, a), at(-1, 1, a), at(-1, 1, b2), at(-1, -1, b2)]]; flat4(ring(t, u), tint(c, 0.92 + 0.16 * R())); flat4(ring(u, e), tint(c, 0.62)); }
    put(xf(box(1.24 * w, 0.12, 0.2), [0, y1 + 0.02, 0]), tint(c, 1.15)); put(xf(rbox(2 * W, y0, 2 * D, 0.01), [0, y0 / 2, 0]), wall);
    for (let y = 1.15; y < y0 - 0.2; y += boards ? 0.22 : 0.17) put(xf(box(2 * W + 0.03, 0.025, 2 * D + 0.03), [0, y, 0]), tint(wall, boards ? 0.62 : 0.8));
    put(xf(box(2 * W + 0.05, 0.3, 2 * D + 0.05), [0, y0 - 0.14, 0]), tint(wall, 0.5)); for (const s of [-1, 1]) { put(xf(box(2 * w + 0.1, 0.16, 0.1), [0, y0, s * d]), '#d9d2c2'); put(xf(box(0.1, 0.16, 2 * d + 0.1), [s * w, y0, 0]), '#d9d2c2'); }
    // At yard distance only the outward faces of the window layers are visible.
    const pane = (px, pz, wide, turn) => {
      const side = Math.sign(turn ? px : pz);
      const layer = (w, h, d, x, y, z, col) => {
        const g = lite ? quad(w, h) : box(w, h, d);
        xf(g, [x, y, z + (lite ? side * d / 2 : 0)], [0, lite && side < 0 ? PI : 0, 0]);
        put(xf(g, [px, 0, pz], [0, turn, 0]), col);
      };
      layer(wide + 0.16, 1.16, 0.08, 0, 1.86, 0, '#e8e0cf');
      layer(wide, 1, 0.10, 0, 1.86, 0, '#33424a');
      layer(wide * 0.24, 1, 0.105, -wide * 0.38, 1.86, 0, '#c9b99a');
      layer(wide * 0.20, 1, 0.105, wide * 0.4, 1.86, 0, '#c9b99a');
      layer(0.05, 1, 0.12, 0, 1.86, 0, '#e8e0cf');
      layer(wide + 0.3, 0.07, 0.2, 0, 1.31, 0.03, '#bdb29c');
    };
    for (const s of [-1, 1]) { for (const q of [-0.55, 0.18, 0.66]) pane(q * W, s * D, q > 0.5 ? 0.8 : 1.5, 0); for (const q of [-0.45, 0.4]) pane(s * W, q * D, 1.3, PI / 2); }
    put(xf(box(0.62, 1.5, 0.5), [w * 0.42, y1 - 0.25, d * 0.28]), tint(wall, 0.78)); put(xf(box(0.74, 0.12, 0.62), [w * 0.42, y1 + 0.5, d * 0.28]), tint(wall, 0.6)); put(xf(cyl(0.1, 0.3, 0.01, 7), [w * 0.42, y1 + 0.55, d * 0.28]), '#8a4a35');
    put(xf(box(0.035, 1.5, 0.035), [-w * 0.4, y1 + 0.6, 0]), '#77797a'); for (let i = 0; i < 4; i++) put(xf(box(0.9 - i * 0.14, 0.025, 0.025), [-w * 0.4, y1 + 1.3 - i * 0.13, 0]), '#77797a');
  };
  house(2, 25, 6, 4, 0.05, '#7a4b3b', '#a97a5e'); house(-19, 7, 4.5, 6, 0.1, '#62676b', '#cfc4a6', true); house(20, 3, 4.5, 6, -0.1, '#7a4d3b', '#b98f6a'); for (let i = 0; i < 74; i++) tone(xf(box(0.14, 1.75 + 0.05 * R(), 0.02), [-10.2, 0.86, -12.6 + i * 0.15], [0, PI / 2, 0]), new THREE.Color('#8a7358').multiplyScalar(0.8 + 0.35 * R())); for (let i = 0; i < 5; i++) tree(-11.6 - (i % 2), -11.5 + i * 2.6, 1.25, 2.0 + 0.5 * (i % 3), i % 2 ? '#4d6b2c' : '#3f5f2a');
  const disc = lathe([[0, -0.06], [16, -0.06], [40, -0.06], [79, -0.06]], 40), a = new Float32Array(disc.attributes.position.count * 3), c0 = new THREE.Color(0.115, 0.165, 0.045), c1 = new THREE.Color(...SKY.dome.horizon); for (let i = 0; i < a.length / 3; i++) { const r = hypot(disc.attributes.position.getX(i), disc.attributes.position.getZ(i)), k = Math.min(1, Math.max(0, (r - 18) / 50)); c0.clone().lerp(c1, k).toArray(a, i * 3); } disc.setAttribute('color', new THREE.BufferAttribute(a, 3)); list.push(disc);
  const far = new THREE.Mesh(merge(list.map(q => { for (const n of Object.keys(q.attributes)) if (!['position', 'color'].includes(n)) q.deleteAttribute(n); return q; })), mat('far')); far.name = 'far'; far.frustumCulled = false; g.add(far); return g;
}
void surf; void plate; void rect; void abs;

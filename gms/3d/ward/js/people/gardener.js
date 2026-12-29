// Merv, who has kept Jubilee Park for longer than the trees will admit. Walks his round, waters, clips and sweeps, and puts right what is broken within his sight.
// The same calls as js/people/family.js, for one person, plus: say(kind), work(id), state, warm (how he feels about the hero, 0..1, for the save), onLine(text, kind).
import { wornAsMade } from './lite.js';
import * as THREE from 'three';
import { clothOf } from './cling.js';
import { limitArms } from './limits.js';
import { makePerson } from './index.js';
import { attach } from './move/index.js';
import { measure } from './move/touch.js';
import { createBlobShadow } from '../engine/blob.js';
import { createSparing } from '../engine/sparing.js';
import { land } from '../engine/land.js';
import { createNav, boundsOf } from '../mobs/nav.js';
const { sin, cos, PI, max, min, abs, hypot, atan2, exp, sign } = Math, R = 0.24, HALF = 0.18, STARE = 6, SIGHT = 17, X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), wrap = a => atan2(sin(a), cos(a));

export const LINES = {
  cold: [
    'Lawn is for looking at. Mostly.',
    'If you want a chat, talk to the pelican. He is bronze. He listens.',
    'Forty-one years I have kept this park.',
    'Mind the edges. I cut those with scissors.',
    'You again. Wonderful.',
    'I had a quiet afternoon planned.',
  ],
  mild: [
    'Afternoon. You look like you could carry a barrow.',
    'You have come back. The roses noticed. I did not.',
    'I suppose you will be wanting the good bench.',
    'You are here more than the council is.',
    'Sit, if you like. That one only wobbles a bit.',
    'I grunt at everyone. It is not personal.',
  ],
  warm: [
    'There you are. I was about to pretend I was not waiting.',
    'Smell that red one. Go on. That is my wife, that rose.',
    'You would make a passable gardener. Do not let it go to your head.',
    'I named that hedge after you. The scruffy one.',
    'Got a thermos in the shed. Two cups, as it happens.',
    'Young people today. You, I mean. Not bad.',
  ],
  broken: [
    'Oh, for the love of compost.',
    'That was upright this morning.',
    'I see. We are doing this, are we.',
    'My poor beauty. Who did that to you?',
    'Wind, was it? Funny sort of wind.',
  ],
  mending: [
    'Hold still, you.',
    'A bit of string and some bad language. Fixes most things.',
    'There. Good as old.',
    'She will come back. They nearly always do.',
    'I have mended this one more than my own roof.',
  ],
  helped: [
    'Well. Would you look at that.',
    'You put it back the right way up and everything.',
    'Hm. Ta.',
    'That is my job you are doing. Carry on.',
    'My back thanks you. The rest of me is thinking about it.',
  ],
  water: [
    'Drink up, ladies.',
    'Water the roots, never the hat.',
    'You can hear them say thank you. No? Just me, then.',
  ],
  clip: [
    'A little off the top.',
    'The rabbit wants a trim. Do not tell him.',
    'Cut to a bud that faces out. Same as people.',
  ],
  sweep: [
    'Purple. Every blessed spring, purple.',
    'I sweep, the tree laughs. That is the arrangement.',
    'Give it an hour. It will look like I was never here.',
  ],
  birds: [
    'That ibis had half my sandwich. The good half.',
    'Ducks. All opinion, no rent.',
  ],
};
// his round: where he stands, what he turns to, what he does there and for how many seconds
export const ROUND = [
  { x: -2.6, z: 11.2, look: [-3.6, 12.7], act: 'water', t: 11 }, { x: 4.6, z: 11.2, look: [5.6, 12.7], act: 'clip', t: 10 }, { x: 10.0, z: 15.9, look: [10.75, 16.0], act: 'clip', t: 8 }, { x: 3.7, z: 15.2, look: [1, 16], act: 'look', t: 5 },
  { x: 6.6, z: 21.0, look: [6.9, 19.6], act: 'water', t: 11 }, { x: 2.0, z: 22.6, look: [2.4, 23.8], act: 'sweep', t: 10 }, { x: -4.4, z: 21.0, look: [-4.9, 19.6], act: 'clip', t: 10 }, { x: -8.1, z: 16.5, look: [-9.0, 16.0], act: 'clip', t: 9 },
  { x: -15.6, z: 3.4, look: [-17, 2.2], act: 'sweep', t: 9 }, { x: -17.4, z: -5.0, look: [-24, -4.6], act: 'look', t: 7 }, { x: -4.4, z: -14.6, look: [-3.4, -14.2], act: 'sweep', t: 10 }, { x: 1.6, z: -13.2, look: [2.2, -14.6], act: 'water', t: 8 }, { x: 14.6, z: -5.6, look: [15.6, -6.4], act: 'sweep', t: 8 }, { x: 30.3, z: -2.2, look: [31.4, -5.6], act: 'look', t: 6 },
];

const mesh = (g, color, roughness = 0.8, more = {}) => { const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness, ...more })); m.castShadow = m.receiveShadow = false; return m; }, lathe = (p, n = 24) => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), n);
function weave() { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#c9a25e'; g.fillRect(0, 0, 256, 128); for (let j = 0; j < 32; j++) for (let i = 0; i < 64; i++) { const b = (i + j) % 2, k = 0.8 + 0.35 * abs(sin(i * 12.9 + j * 78.2) * 43758.5 % 1); g.fillStyle = `rgb(${(b ? 226 : 186) * k | 0},${(b ? 188 : 146) * k | 0},${(b ? 118 : 80) * k | 0})`; g.fillRect(i * 4, j * 4, 4, 3); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 1); t.anisotropy = 4; return t; }
function canvasCloth() { const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#4d5f46'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 2600; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,230,.035)' : 'rgba(0,0,0,.05)'; const x = Math.abs(sin(i * 12.98) * 43758.5) % 256, y = Math.abs(sin(i * 78.23) * 43758.5) % 256; i % 4 < 2 ? g.fillRect(x, y, 3, 1) : g.fillRect(x, y, 1, 3); } for (const [x, y, r] of [[70, 190, 26], [180, 210, 34], [120, 120, 16], [205, 150, 14]]) { const q = g.createRadialGradient(x, y, 1, x, y, r); q.addColorStop(0, 'rgba(70,46,26,.42)'); q.addColorStop(1, 'rgba(70,46,26,0)'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); }
  g.strokeStyle = 'rgba(226,214,170,.55)'; g.lineWidth = 1.6; g.setLineDash([5, 3]); g.strokeRect(5, 5, 246, 246); g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(64, 130, 128, 52); g.strokeRect(66, 132, 124, 48); g.beginPath(); g.moveTo(128, 132); g.lineTo(128, 180); g.stroke(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

// clothes are measured on the body as it was made, then follow its bones
export function dress(person, made) {
  const body = person.meshes[0], sk = body.skeleton, B = person.rig.B, at = b => new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().copy(sk.boneInverses[sk.bones.indexOf(b)]).invert()), P = body.geometry.attributes.position, SI = body.geometry.attributes.skinIndex, SW = body.geometry.attributes.skinWeight, names = sk.bones.map(b => Object.keys(B).find(k => B[k] === b) || '');
  const head = at(B.head); let top = -9, x0 = 9, x1 = -9, z0 = 9, z1 = -9; for (const m of person.meshes) { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > head.y) top = max(top, p.getY(i)); }
  const rim = top - 0.075; for (let i = 0; i < P.count; i++) if (P.getY(i) > rim - 0.01 && P.getY(i) < rim + 0.03) { x0 = min(x0, P.getX(i)); x1 = max(x1, P.getX(i)); z0 = min(z0, P.getZ(i)); z1 = max(z1, P.getZ(i)); }
  const rx = (x1 - x0) / 2 + 0.016, rz = (z1 - z0) / 2 + 0.014, hat = new THREE.Group(), straw = weave(), H = top - rim + 0.028, crown = mesh(lathe([[1, 0], [0.985, H * 0.5], [0.93, H * 0.86], [0.80, H * 1.02], [0.45, H * 1.0], [0, H * 0.94]], 28), '#ffffff', 0.9, { map: straw, side: THREE.DoubleSide }), band = mesh(lathe([[1.012, 0.004], [1.008, 0.03]], 28), '#5a2f28', 0.8, { side: THREE.DoubleSide }); crown.scale.set(rx, 1, rz); band.scale.copy(crown.scale);
  const bp = [], bu = [], bi = [], n = 36, rows = [0, 0.03, 0.065, 0.098, 0.102]; rows.forEach((w, j) => { for (let i = 0; i <= n; i++) { const a = i / n * 2 * PI, s = sin(a), c = cos(a), dip = -0.30 * w * abs(c) + 0.16 * w * abs(s) - (w > 0.05 ? 0.006 : 0) + 0.004 * sin(a * 5) * (w / 0.1); bp.push(s * (rx + w), dip - (j === 4 ? 0.008 : 0), c * (rz + w * 1.05)); bu.push(i / n * 2, j / 4); if (i && j) { const q = j * (n + 1) + i; bi.push(q - n - 2, q - 1, q - n - 1, q - n - 1, q - 1, q); } } });
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(bu, 2)); bg.setIndex(bi); bg.computeVertexNormals(); const brim = mesh(bg, '#ffffff', 0.9, { map: straw, side: THREE.DoubleSide }); hat.add(crown, band, brim); hat.position.set((x0 + x1) / 2 - head.x, rim - head.y, (z0 + z1) / 2 - head.z); hat.rotation.x = -0.09; B.head.add(hat); made.push(crown, band, brim);
  // apron: rings of points round the trunk, skinned like the cloth under them
  const arm = /arm|hand|clavicle|index|middle|ring|pinky|thumb/, trunk = []; for (let i = 0; i < P.count; i++) { let b = 0, w = -1; for (let j = 0; j < 4; j++) { const q = SW.getComponent(i, j); if (q > w) { w = q; b = SI.getComponent(i, j); } } if (!arm.test(names[b])) trunk.push(i); }
  const hip = at(B.thigh_l).y, chest = at(B.spine_03).y, knee = at(B.calf_l).y, waist = at(B.spine_01).y + 0.03, cz = at(B.spine_01).z, level = y => trunk.filter(i => abs(P.getY(i) - y) <= 0.035), find = (a, y, l) => { let r = 0, near = -1, d0 = 9; const s = sin(a), c = cos(a); for (const i of l) { const dy = P.getY(i) - y, x = P.getX(i), z = P.getZ(i) - cz, q = x * s + z * c, off = abs(x * c - z * s); if (q <= 0 || off > 0.05) continue; if (q > r) r = q; const d = off + abs(dy) * 0.5 - q * 0.2; if (d < d0) { d0 = d; near = i; } } return { r, near }; };
  const sheet = (ys, half, cols, uv, lift) => { const pos = [], u = [], si = [], sw = [], idx = []; let prev = null; ys.forEach((y, j) => { const w = half(y), l = level(y), row = Array.from({ length: cols + 1 }, (_, i) => { const a = -w + 2 * w * i / cols; return { a, ...find(a, y, l) }; }); for (let k = 0; k < 2; k++) for (let i = 0; i <= cols; i++) { const q = [row[i], row[max(0, i - 1)], row[min(cols, i + 1)]]; row[i].m = max(row[i].r, (q[1].r + q[2].r) / 2); if (k === 1) row[i].r = row[i].m; } row.forEach((q, i) => { let r = q.r || prev?.[i].r || 0.12; if (prev && y < hip) r = max(r, prev[i].r - 0.004); q.r = r; const near = q.near < 0 ? prev?.[i].near ?? trunk[0] : q.near; q.near = near; const f = y < hip ? 0.006 * sin(i * 2.2) * min(1, (hip - y) / 0.2) : 0; pos.push(sin(q.a) * (r + lift + f), y, cz + cos(q.a) * (r + lift + f)); u.push(i / cols, uv(j / (ys.length - 1))); const both = y < hip - 0.02 && abs(q.a) < 0.4; for (let c = 0; c < 4; c++) { si.push(SI.getComponent(near, c)); sw.push(SW.getComponent(near, c)); } if (both) { const o = si.length - 4, l = sk.bones.indexOf(B.thigh_l), rr = sk.bones.indexOf(B.thigh_r), t = 0.5 + q.a / 0.8; si.splice(o, 4, l, rr, 0, 0); sw.splice(o, 4, t, 1 - t, 0, 0); } if (i && j) { const e = j * (cols + 1) + i; idx.push(e - cols - 2, e - 1, e - cols - 1, e - cols - 1, e - 1, e); } }); prev = row; });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(idx); g.computeVertexNormals(); return g; };
  const skin = (g, mat) => { const m = new THREE.SkinnedMesh(g, mat); m.frustumCulled = false; m.castShadow = m.receiveShadow = false; m.bind(sk, new THREE.Matrix4()); body.parent.add(m); made.push(m); return m; }, steps = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n), bib = chest + 0.10, hem = knee + 0.10;
  skin(sheet(steps(bib, hem, 15), y => y > waist ? 0.50 + 0.85 * min(1, (bib - y) / (bib - waist)) ** 2.2 : 1.35, 16, t => 1 - t, 0.015), new THREE.MeshStandardMaterial({ map: canvasCloth(), roughness: 0.95, side: THREE.DoubleSide }));
  skin(sheet([waist + 0.014, waist - 0.014], () => PI, 28, t => t, 0.019), new THREE.MeshStandardMaterial({ color: '#3b4a36', roughness: 0.95, side: THREE.DoubleSide }));
  // neck strap, over the shoulders
  { const on = clothOf(person), o = new THREE.Vector3(), arm0 = at(B.upperarm_l), pts = [], U = [], I = []; for (const s of [-1, 1]) { const x = s * arm0.x * 0.66, peak = (() => { let y = -9, z = 0; for (const i of trunk) if (abs(P.getX(i) - x) < 0.02 && P.getY(i) < arm0.y + 0.13 && P.getY(i) > y && abs(P.getZ(i) - arm0.z) < 0.08) { y = P.getY(i); z = P.getZ(i); } return [y, z]; })(), edge = (y, d) => { let z = -9; for (const i of trunk) if (abs(P.getX(i) - x) < 0.026 && abs(P.getY(i) - y) < 0.026) z = max(z, P.getZ(i) * d); return z < -8 ? peak[1] : z * d; }, l = []; for (let y = bib - 0.01; y < peak[0] - 0.045; y += 0.035) if (edge(y, 1) > peak[1] + 0.03) l.push([y, edge(y, 1) + 0.012]); l.push([peak[0] + 0.012, peak[1] + 0.01]); for (const d of [0.03, 0.07]) l.push([peak[0] - d, edge(peak[0] - d, -1) - 0.012]); const b0 = pts.length / 3; const k = on.band(l.map(([y, z], j) => new THREE.Vector3(x * (1 - 0.1 * j / l.length), y, z)), 0.026, 0.006), kp = k.attributes.position.array; for (const c of kp) pts.push(c); for (let i = 0; i < kp.length / 3; i++) U.push(0, 0); for (const i of k.index.array) I.push(b0 + i); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const m = mesh(g, '#3b4a36', 0.95, { side: THREE.DoubleSide }); made.push(on.cling(m)); }
}
function tools(person, made) {
  const G = {}, o = person.object, add = (n, ...l) => { const g = new THREE.Group(); g.add(...l); g.visible = false; o.add(g); made.push(...l); G[n] = g; return g; }, tube = (p, r, n = 14) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(q => new THREE.Vector3(...q))), n, r, 6);
  add('water', mesh(lathe([[0, -0.36], [0.085, -0.36], [0.09, -0.35], [0.082, -0.16], [0.045, -0.145], [0.05, -0.14]], 18), '#587a5c', 0.45, { metalness: 0.4 }), mesh(tube([[0, -0.16, 0.05], [0, -0.03, 0.05], [0, 0, 0], [0, -0.03, -0.06], [0, -0.2, -0.085]], 0.008), '#4a684d', 0.45, { metalness: 0.4 }), mesh(tube([[0, -0.32, 0.07], [0, -0.24, 0.16], [0, -0.12, 0.27]], 0.011), '#587a5c', 0.45, { metalness: 0.4 }), mesh(lathe([[0.012, -0.02], [0.034, 0.012], [0, 0.014]], 14).rotateX(PI * 0.28).translate(0, -0.115, 0.275), '#a98a4a', 0.35, { metalness: 0.7 }));
  const drops = new THREE.BufferGeometry(), D = []; for (let i = 0; i < 26; i++) D.push(i * 0.618 % 1, i * 0.383 % 1, i * 0.271 % 1); drops.setAttribute('position', new THREE.Float32BufferAttribute(D, 3)); const spray = new THREE.Points(drops, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 } }, vertexShader: 'uniform float t; void main() { float k = fract(position.x + t * 1.7); vec3 p = vec3((position.y - 0.5) * (0.05 + 0.16 * k), -0.11 - 0.85 * k * k - 0.05 * k, 0.29 + 0.26 * k + (position.z - 0.5) * 0.10 * k); vec4 q = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * q; gl_PointSize = 9.0 / max(0.6, -q.z); }', fragmentShader: 'void main() { gl_FragColor = vec4(0.86, 0.93, 1.0, 0.6); }' })); spray.frustumCulled = false; G.spray = spray; const holder = new THREE.Group(); holder.add(spray); holder.visible = false; o.add(holder); G.rain = holder; made.push(spray);
  add('clip', mesh(tube([[-0.012, -0.07, 0], [-0.018, 0, 0], [-0.004, 0.05, 0]], 0.0065, 6), '#a8332b', 0.5), mesh(tube([[0.016, -0.07, 0], [0.02, 0, 0], [0.004, 0.05, 0]], 0.0065, 6), '#a8332b', 0.5), mesh(new THREE.ConeGeometry(0.012, 0.07, 4).translate(0, 0.085, 0), '#c9cdd0', 0.25, { metalness: 0.9 }));
  add('sweep', mesh(new THREE.CylinderGeometry(0.0125, 0.0125, 1.32, 8).translate(0, 0.24, 0), '#a87b4b', 0.8), mesh(new THREE.CylinderGeometry(0.03, 0.115, 0.36, 12, 1).scale(1, 1, 0.42).translate(0, -0.58, 0), '#c7a45c', 0.95), mesh(new THREE.CylinderGeometry(0.036, 0.055, 0.05, 12, 1).scale(1, 1, 0.5).translate(0, -0.46, 0), '#8d2f28', 0.8));
  return G;
}

export const GARDENER = { id: 'gardener', label: 'Gardener', x: 3.7, z: 15.0, yaw: PI, who: { sex: 'man', outfit: 'visitor', seed: 29, skin: 'fair', hair: 'short01', hairColor: 'white', age: 'old', top: '#8a9db0', build: 0.15 } };
export async function createGardener({ scene, camera, surface, world, player, adopt, quality, labels, turn, prepare, twin = null, warm = 0, random = Math.random }) {
  const facing = () => typeof def.yaw === 'function' ? def.yaw() : def.yaw;
  const def = { ...GARDENER };
  const { person } = await makePerson('blend', { ...def.who, quality, turn }, false); await turn?.(true); await (await person.faced()).age(-0.12); await turn?.(true);
  await measure(person, turn); await turn?.(true); const o = person.object, shadow = createBlobShadow(), made = [], v = new THREE.Vector3(), w = new THREE.Vector3(), q = new THREE.Quaternion(), a = new THREE.Quaternion(), ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), box = new THREE.Box3(), hit = new THREE.Vector3(), off = new AbortController(), taps = new Map(), sparing = createSparing(camera); attach(person, { ground: land.at, age: 'old' }); await turn?.(true); const m = person.move; dress(person, made); wornAsMade(person); await turn?.(true); const T = tools(person, made);
  o.userData.who = def.id; o.position.set(def.x, land.at(def.x, def.z), def.z); o.rotation.y = def.yaw; o.userData.dynamic = true; o.name = 'gardener'; const nets = [...made].filter(m => m.isPoints), kept = nets.map(m => m.material); adopt(o); nets.forEach((m, i) => { m.material = kept[i]; }); if (prepare) { o.visible = false; await prepare(o); await prepare(shadow); o.visible = true; } scene.add(o, shadow);
  const tag = document.createElement('div'); tag.className = 'npc-tag'; tag.textContent = def.label; tag.hidden = true; labels.append(tag);
  const n = { id: 'gardener', def, person, o, shadow, tag, label: def.label, stare: 0, solid: false, rect: null, path: [], pace: 1, speed: 0, here: true, still: false, gaze: null, mouth: null, lids: null, act: null, k: { water: 0, clip: 0, sweep: 0, mend: 0 }, come: prepare ? 0 : 1 };
  let nav = null, t = 0, stop = 3, job = null, rest = 2, said = {}, bubble = 0, quietFor = 0, talk = 0, saw = 0, seen = false, met = -99;
  const clear = () => { n.solid = false; if (n.rect) n.rect.x = n.rect.z = 999; }, settle = () => { if (hypot(player.pos.x - def.x, player.pos.z - def.z) > HALF * 1.5 + world.radius) { n.rect ||= world.add({ x: 999, z: 999, hw: HALF, hd: HALF, s: 0, c: 1, tag: 'npc' }); n.rect.x = def.x; n.rect.z = def.z; n.solid = true; } };
  const alone = f => { const was = n.rect && [n.rect.x, n.rect.z]; if (n.rect) n.rect.x = n.rect.z = 999; nav ||= createNav({ world, ...boundsOf(world) }); f(); if (was) [n.rect.x, n.rect.z] = was; };
  // before he sets out the ground is looked over a little every frame: all of it at once is too much for one
  let over = false; const looked = () => { alone(() => { if (!over) { over = true; nav.check(); } nav.tick(); }); if (nav.dirty) return false; over = false; return true; };
  const maps = () => { alone(() => nav.ready()); return nav; }, near = () => hypot(player.pos.x - def.x, player.pos.z - def.z), warmer = d => { api.warm = min(1, max(0, api.warm + d)); };
  function pick(x, y) { const r = surface.getBoundingClientRect(); ndc.set((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2); ray.setFromCamera(ndc, camera); const y0 = o.position.y; box.min.set(def.x - 0.36, y0, def.z - 0.36); box.max.set(def.x + 0.36, y0 + 1.95, def.z + 0.36); return n.here && ray.ray.intersectBox(box, hit) ? n : null; }
  surface.addEventListener('pointerdown', e => taps.set(e.pointerId, { x: e.clientX, y: e.clientY, t: performance.now() }), { signal: off.signal }); surface.addEventListener('pointercancel', e => taps.delete(e.pointerId), { signal: off.signal });
  surface.addEventListener('pointerup', e => { const p = taps.get(e.pointerId); taps.delete(e.pointerId); if (!p || performance.now() - p.t > 350 || hypot(e.clientX - p.x, e.clientY - p.y) > 12) return; const g = pick(e.clientX, e.clientY); if (g && !api.quiet && !api.busy?.(e)) { api.stare(g); if (api.onTap) api.onTap(g); else api.say('greet', true); } }, { signal: off.signal });
  const unsub = twin?.sim.on(e => { if (e.type === 'repair' && e.entity?.place === 'park' && (e.by ?? e.who) === 'player' && near() < 26) { warmer(0.06); api.stare(n); api.say('helped'); } });
  // the nearest broken thing that he can see and get to
  const spot = e => { const m = maps(), d = hypot(def.x - e.x, def.z - e.z) || 1; for (const r of [0.95, 1.35, 1.8]) { const p = m.nearestFree(e.x + (def.x - e.x) / d * r, e.z + (def.z - e.z) / d * r, R); if (p && hypot(p.x - e.x, p.z - e.z) < 2.6) return p; } return null; };
  function look() { if (!twin) return null; let best = null, d0 = SIGHT; for (const e of twin.sim.list()) { if (!e.step || e.place !== 'park' || e.state === 'away' || (e.shy || 0) > t || skip.get(e.id) > t) continue; const d = hypot(e.x - def.x, e.z - def.z); if (d < d0) { d0 = d; best = e; } } return best; }
  const skip = new Map(), start = j => { job = j; const r = j.act === 'mend' ? spot(j.e) : null, x = r ? r.x : j.x, z = r ? r.z : j.z; if (j.act === 'mend' && !r || !api.walk(n, x, z, { pace: j.act === 'mend' ? 1.15 : 0.92 })) { if (j.e) skip.set(j.e.id, t + 40); job = null; rest = 1; } };
  const next = () => { const e = look(); if (e) { if (quietFor <= 0) api.say('broken'); start({ act: 'mend', e, t: 3.4 + 0.8 * e.step, look: [e.x, e.z] }); } else start({ ...ROUND[stop = (stop + 1) % ROUND.length] }); };

  const api = {
    list: [n], pick, quiet: false, busy: null, onTap: null, onLine: null, warm, of: id => id === n.id ? n : undefined, get state() { return job ? n.path.length ? 'walk' : job.act : 'rest'; }, get job() { return job; },
    stare(g = n) { g.stare = STARE; },
    // a line of the kind asked for, never the same twice running. greet: whatever suits how well he knows the hero
    say(kind = 'greet', force = false) { const k = kind === 'greet' ? api.warm < 0.25 ? 'cold' : api.warm < 0.6 ? 'mild' : 'warm' : kind, l = LINES[k]; if (!l || !force && quietFor > 0) return null; let i = random() * l.length | 0; if (i === said[k]) i = (i + 1) % l.length; said[k] = i; quietFor = 7; bubble = 1.6 + l[i].length * 0.055; talk = bubble - 0.5; if (api.onLine) { api.onLine(l[i], k); bubble = 0; } else tag.textContent = l[i]; return l[i]; },
    work(id) { const e = twin?.sim.get(id); if (e) { n.path = []; start({ act: 'mend', e, t: 3.5, look: [e.x, e.z] }); } return !!job; }, skip() { n.path = []; job = null; rest = 0; },
    walk(g, x, z, { yaw = null, pace = 1 } = {}) { const s = maps().path(def.x, def.z, x, z, R); if (!s.path?.length) return null; api.go(n, s.path.slice(1), { yaw, pace }); const e = n.path.at(-1) || [def.x, def.z]; return { x: e[0], z: e[1], reached: !!s.reached, metres: n.path.reduce((l, p, i) => l + hypot(p[0] - (i ? n.path[i - 1][0] : def.x), p[1] - (i ? n.path[i - 1][1] : def.z)), 0) }; },
    free(x, z, r = R) { return maps().nearestFree(x, z, r) || { x, z }; }, sees(...p) { return maps().sees(...p); }, way(x0, z0, x1, z1) { return maps().path(x0, z0, x1, z1, 0.25); },
    go(g, path, { pace = 1, yaw = null } = {}) { n.path = path.map(p => [...p]); n.pace = pace; if (yaw !== null) def.yaw = yaw; if (n.still) api.pose(n, 'stand'); clear(); },
    place(g, x, z, yaw) { n.path = []; job = null; rest = 1; n.speed = 0; def.x = x; def.z = z; if (yaw !== undefined && yaw !== null) def.yaw = o.rotation.y = yaw; clear(); api.show(n, true); o.position.set(x, land.at(x, z), z); m.snap(); },
    show(g, on) { if (on && !n.here) m.snap(); n.here = on; o.visible = on; shadow.visible = on && !n.still; n.come = on ? 1 : 0; person.setOpacity(on ? 1 : 0); if (!on) tag.hidden = true; clear(); },
    pose(g, name, opts, now) { n.still = name === 'sit' || name === 'lie'; person.setPose(name, opts, now); shadow.visible = n.here && !n.still; clear(); },
    bodies: () => n.here ? [{ x: def.x, z: def.z, r: 0.3 }] : [],
    dispose() { off.abort(); unsub?.(); tag.remove(); o.removeFromParent(); shadow.removeFromParent(); if (n.rect) world.remove(n.rect); for (const m of made) { m.geometry.dispose(); m.material.map?.dispose(); m.material.dispose(); } shadow.material.map?.dispose(); shadow.material.dispose(); shadow.geometry.dispose(); person.dispose(); api.list.length = 0; },
    update(dt) {
      if (!n.here) return; t += dt; quietFor -= dt; talk -= dt; if (n.come < 1) { n.come = min(1, n.come + dt * 1.8); person.setOpacity(n.come); }
      const dist = near(); if (dist < 3.4 && !seen) { seen = true; if (t - met > 45) { met = t; warmer(0.02); api.stare(n); api.say('greet'); } } else if (dist > 8) seen = false;
      if (!job && (rest -= dt) < 0 && !api.quiet && !n.still && looked()) next(); if (job && (saw -= dt) < 0) { saw = 1.5; if (job.act !== 'mend') { const e = look(); if (e) { n.path = []; if (quietFor <= 0) { api.say('broken'); api.stare(n); } start({ act: 'mend', e, t: 3.4 + 0.8 * e.step, look: [e.x, e.z] }); } } else if (!job.e.step) { job = null; rest = 0.6; n.path = []; } }
      let busy = null; if (job && !n.path.length) { busy = job.act; def.yaw = atan2(job.look[0] - def.x, job.look[1] - def.z); const facing = abs(wrap(def.yaw - o.rotation.y)) < 0.5; if (facing) { job.t -= dt; if (!job.told && job.t < 3 && dist < 9) { job.told = true; if (random() < 0.7) api.say(job.act === 'mend' ? 'mending' : job.act === 'look' ? 'birds' : job.act); } } if (job.t <= 0) { if (job.act === 'mend' && !twin.repair(job.e.id, 'gardener')) skip.set(job.e.id, t + 20); rest = job.act === 'mend' ? 0.5 : 1.2; job = null; } }
      let left = dt * n.pace * m.pull; n.speed = 0;
      if (n.path.length) { const [px, pz] = n.path[0], dx = player.pos.x - def.x, dz = player.pos.z - def.z, d = hypot(dx, dz), l = hypot(px - def.x, pz - def.z) || 1; if (d < 0.7 && (dx * (px - def.x) + dz * (pz - def.z)) / (d * l || 1) > 0.35) { left = 0; n.wait = (n.wait || 0) + dt; if (n.wait > 1.6) { n.wait = 0; const s = sign(dx * (pz - def.z) - dz * (px - def.x)) || 1, p = api.free(def.x + s * -(pz - def.z) / l * -0.8, def.z + s * (px - def.x) / l * -0.8); n.path.unshift([p.x, p.z]); n.pass = 1.2; } } else n.wait = 0; if (n.pass > 0) { n.pass -= dt; left = dt * n.pace; } }
      while (n.path.length && left > 0) { const [px, pz] = n.path[0], dx = px - def.x, dz = pz - def.z, d = hypot(dx, dz), k = min(1, left / (d || 1)); if (d > 0.01) n.heading = atan2(dx, dz); def.x += dx * k; def.z += dz * k; n.speed = n.pace; left -= d; if (k === 1) n.path.shift(); }
      const walking = n.speed > 0 || n.path.length > 0 && !n.wait; o.position.set(def.x, land.at(def.x, def.z), def.z); shadow.position.set(def.x, o.position.y + 0.014, def.z); if (!n.solid && !walking) settle(); n.stare = max(0, n.stare - dt);
      const want = m.rising ? o.rotation.y : walking ? n.heading ?? o.rotation.y : busy || n.still ? facing() : n.stare > 0 ? atan2(player.pos.x - def.x, player.pos.z - def.z) : facing(), dy = wrap(want - o.rotation.y); o.rotation.y += sign(dy) * min(abs(dy) * (1 - exp(-dt * 5)), dt * 3);
      sparing.begin(); const step = sparing.due(n, dt, !walking && !busy && abs(dy) < 0.02 && !m.busy && !n.gaze && !n.mouth && talk <= 0, api.quiet || talk > 0); if (step) {
      const gaze = n.gaze?.(); if (gaze) person.look(gaze); else if (n.stare > 0) person.look(v.copy(camera.position).setY(min(camera.position.y, o.position.y + 1.75))); else person.look(busy && busy !== 'look' ? v.set(job?.look[0] ?? def.x, o.position.y + 0.5, job?.look[1] ?? def.z) : null); person.update(step, n.speed); person.mouth?.(n.mouth?.() || (talk > 0 ? 0.35 + 0.35 * sin(t * 17) * sin(t * 5.1) : 0)); const lids = n.lids?.(); if (lids) person.lids?.(lids);
      hands(step, busy, job); }
      shadow.position.set(m.x, land.at(m.x, m.z) + 0.014, m.z); tag.hidden = api.quiet || !(bubble > 0 || n.stare > 0); bubble -= dt; if (bubble <= 0 && bubble > -9) { tag.textContent = def.label; bubble = -10; } if (!tag.hidden) { v.set(def.x, o.position.y + 2.02, def.z).project(camera); tag.hidden = v.z > 1 || abs(v.x) > 1.1 || dist > 16; tag.style.transform = `translate(-50%,-100%) translate(${((v.x + 1) / 2 * surface.clientWidth).toFixed(1)}px,${max(30, (1 - v.y) / 2 * surface.clientHeight).toFixed(1)}px)`; }
    },
  };
  // arms and tools: weights ease in and out, the pose under them stays the rig's own
  const arm = (s, up, out, low, twist, k) => { const B = person.rig.B, g = s === 'l' ? 1 : -1; B['upperarm_' + s].quaternion.slerp(a.setFromAxisAngle(X, up).premultiply(q.setFromAxisAngle(Z, g * out)), k); B['lowerarm_' + s].quaternion.slerp(a.setFromAxisAngle(X, low).multiply(q.setFromAxisAngle(Y, -g * twist)), k); }, grip = (s, k) => { const g = s === 'l' ? 1 : -1; for (const f of ['index', 'middle', 'ring', 'pinky']) for (const j of ['_01_', '_02_']) { const b = person.rig.B[f + j + s]; if (b) b.quaternion.slerp(a.setFromAxisAngle(Z, -g * 0.85), k); } }, palm = (s, to) => { const B = person.rig.B; B['middle_01_' + s].updateWorldMatrix(true, false); to.setFromMatrixPosition(B['middle_01_' + s].matrixWorld); return o.worldToLocal(to); };
  // brings a palm to a point given in his own space, elbow down and out
  const c = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Vector3(), W = new THREE.Vector3(), N = new THREE.Vector3(), G = new THREE.Vector3(), pq = new THREE.Quaternion(), swing = (b, from, to, k) => { q.setFromUnitVectors(from.normalize(), to.normalize()); b.parent.getWorldQuaternion(pq); b.getWorldQuaternion(a); a.premultiply(q).premultiply(pq.invert()); b.quaternion.slerp(a, k); b.updateWorldMatrix(false, true); };
  function reach(s, p, k) { const B = person.rig.B, up = B['upperarm_' + s], lo = B['lowerarm_' + s], end = B['middle_01_' + s]; o.updateWorldMatrix(true, true); S.setFromMatrixPosition(up.matrixWorld); E.setFromMatrixPosition(lo.matrixWorld); W.setFromMatrixPosition(end.matrixWorld); G.copy(p); o.localToWorld(G); const l1 = S.distanceTo(E), l2 = E.distanceTo(W); N.copy(G).sub(S); const d = min(N.length(), (l1 + l2) * 0.98), h = (l1 * l1 - l2 * l2 + d * d) / (2 * d), r = Math.sqrt(max(0, l1 * l1 - h * h)); N.normalize(); const pole = new THREE.Vector3(s === 'l' ? 0.6 : -0.6, -1, -0.2).applyQuaternion(o.quaternion); pole.addScaledVector(N, -pole.dot(N)).normalize(); const el = S.clone().addScaledVector(N, h).addScaledVector(pole, r); swing(up, E.clone().sub(S), el.clone().sub(S), k); E.setFromMatrixPosition(lo.matrixWorld); W.setFromMatrixPosition(end.matrixWorld); swing(lo, W.sub(E), G.sub(E), k); }
  function hands(dt, busy, j) {
    const B = person.rig.B, K = n.k, ease = 1 - exp(-dt * 4); for (const k in K) K[k] += ((busy === k ? 1 : 0) - K[k]) * ease; const lift = busy === 'water' ? min(1, max(0, 11 - (j?.t ?? 0)) * 0.7) : 0;
    const stoop = (x, k) => { B.spine_01.quaternion.multiply(q.setFromAxisAngle(X, x * 0.55 * k)); B.spine_03.quaternion.multiply(q.setFromAxisAngle(X, x * 0.45 * k)); };
    if (K.water > 0.01) { stoop(0.24, K.water); arm('r', -0.62 + 0.05 * sin(t * 1.4), -0.10, -0.62, 0.2, K.water); grip('r', K.water); }
    if (K.clip > 0.01) { stoop(0.42, K.clip); const s = sin(t * 5.2), r = sin(t * 0.8); arm('r', -0.85 + 0.12 * r, -0.05, -0.55 + 0.05 * s, 0.4, K.clip); arm('l', -0.78 - 0.1 * r, -0.05, -0.62, 0.4, K.clip); grip('r', K.clip * (0.7 + 0.3 * s)); }
    if (K.sweep > 0.01) { const s = sin(t * 2.6); stoop(0.20, K.sweep); B.spine_02.quaternion.multiply(q.setFromAxisAngle(Y, 0.20 * s * K.sweep)); arm('r', -0.50 + 0.05 * s, -0.22, -1.62, 0.35, K.sweep); arm('l', -0.62 + 0.05 * s, -0.26, -0.16, 0.3, K.sweep); grip('r', K.sweep); grip('l', K.sweep); }
    if (K.mend > 0.01) { const s = sin(t * 6); stoop(0.75, K.mend); arm('r', -1.0 + 0.10 * s, 0, -0.35 + 0.1 * s, 0.3, K.mend); arm('l', -1.0 - 0.10 * s, 0, -0.35, 0.3, K.mend); }
    T.water.visible = K.water > 0.35; T.clip.visible = K.clip > 0.35; T.sweep.visible = K.sweep > 0.35; T.rain.visible = T.water.visible && lift > 0.9;
    if (T.water.visible) { palm('r', v); T.water.position.set(v.x, v.y + 0.0, v.z); T.water.rotation.x = 0.62 * lift; T.rain.position.copy(T.water.position); T.rain.rotation.x = 0.0; T.rain.position.y -= 0.17; T.rain.position.z -= 0.05; T.spray.material.uniforms.t.value = t; }
    if (T.clip.visible) { palm('r', v); T.clip.position.set(v.x, v.y - 0.01, v.z + 0.02); T.clip.rotation.set(1.25, 0, 0.2); T.clip.children[1].rotation.z = 0.12 + 0.12 * sin(t * 5.2); }
    if (K.sweep > 0.01) { palm('l', w); c.set(w.x - 0.02 + 0.26 * sin(t * 2.6), 0, w.z + 0.42).sub(w).normalize().negate(); v.copy(w).addScaledVector(c, 0.40); reach('r', v, K.sweep); T.sweep.quaternion.setFromUnitVectors(Y, c); T.sweep.position.copy(w).addScaledVector(c, 0.76 - w.y / c.y); }
    limitArms(B);
  }
  return api;
}

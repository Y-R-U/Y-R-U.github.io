import * as THREE from 'three';
import { box, cyl } from './geo.js';
import { canvasTexture, makeCanvas } from './textures.js';
import { lightPools, cable } from './p4_props.js';
import { HOLO_ART, createHoloMaterial } from './holo.js';
import { createBreakables } from './breakables.js';
import { sandboxEnv } from './capsule.js';
import { venueShell, venueAmbience } from './venue.js';

// H4 human places (Sandbox only, on foot): the Rest Clinic (Quietlight measures the Lock-ins; cold) and the Boiler Room
// (the Livers' basement gym; warm). Same cutaway venue shells as the Glasshouse, no new asset files.
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const C = (r, g, b) => new THREE.Color(r, g, b);

function posterCanvas(lines, bg, fg, w = 512, h = 320) {
  const c = makeCanvas(w, h), g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  lines.forEach(([t, size, col, y]) => { g.fillStyle = col || fg; g.font = `bold ${size}px sans-serif`; g.fillText(t, 26, y); });
  return c;
}
const chairAt = (ctx, mat, x, z, yaw, color) => {
  const { batch, col } = ctx, fx = Math.sin(yaw), fz = Math.cos(yaw), cx = x - fx * 0.2, cz = z - fz * 0.2;
  batch.put(box(0.46, 0.05, 0.44), mat, V(cx, 0.43, cz), yaw, null, { cast: false, color });
  batch.put(box(0.46, 0.44, 0.04), mat, V(cx - fx * 0.22, 0.66, cz - fz * 0.22), yaw, null, { cast: false, color });
  batch.put(box(0.04, 0.42, 0.04), mat, V(cx, 0.21, cz), yaw, null, { cast: false, color: C(0.6, 0.62, 0.66) });
  col.box(cx, cz, 0.24, 0.24, yaw, 'chair');
};

// ---------------------------------------------------------------- the Rest Clinic (1F, Quietlight)
const KX = 5.4, KZ = 3.8, KH = 3.0;
export const CLINIC_LAYOUT = {
  bounds: { x0: -KX + 0.35, x1: KX - 0.35, z0: -KZ + 0.35, z1: KZ - 0.25 },
  spawn: { x: -KX + 1.3, z: 2.4 }, door: { x: -KX + 0.7, z: 2.4 },
  kiosk: { x: 0, z: 0 }, pad: { x: 0, z: 0 }, relay: { x: -KX + 1.3, z: 2.4 },
  cam: { x0: -KX + 2.2, x1: KX - 2.2, z0: -KZ + 1.2, z1: KZ - 2.0 }, anchor: { x: 0, z: 0, k: 0.3, kp: 0.6 }, dist: 0.8, distP: 1.0, pitch: -18, pitchP: -12,
};
export const CLINIC_SPOTS = {
  desk: { x: -3.0, z: -1.45, yaw: 0 },
  wait: { x: 4.6, z: 1.0, yaw: -Math.PI / 2 },
  scan: { x: 3.0, z: -1.9, yaw: 0 },
  bars: { x0: -2.0, x1: 0.4, z: 1.35 },
  physio: { x: -2.0, z: 1.35, yaw: Math.PI / 2 },
};

function buildClinic(ctx) {
  const { batch, M, col, scene } = ctx;
  const L = CLINIC_LAYOUT, S = CLINIC_SPOTS;
  const sh = venueShell(ctx, {
    RX: KX, RZ: KZ, RH: KH, win: [-4.6, -1.6, 1.3, 2.7], view: 'stacks', haze: [0.06, 0.08, 0.1], hazeDay: [0.34, 0.38, 0.42], mull: 3,
    wall: ['#dfe6ea', '#c8d2d8', 'panel'], floor: ['#c9d0d4', 0.04], floorRough: 0.18, trim: C(0.7, 0.76, 0.8), base: [0.3, 0.9, 1.2],
    doorZ: L.door.z, exitLabel: 'LIFT · CORRIDOR', exitId: 'c_exit', exitText: 'Lift back up to the corridor', seed: 41, spillDay: 6, frameC: C(0.7, 0.74, 0.78),
  });
  const white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, envMapIntensity: 1.0 }); white.userData.uber = true;
  const fabric = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92 }); fabric.userData.uber = true;
  ctx.disposers.push(() => { white.dispose(); fabric.dispose(); });
  // ceiling light panels, cold
  for (const x of [-3, 0, 3]) for (const z of [-1.8, 0.6]) batch.put(box(1.4, 0.04, 0.6), M.blueGlow, V(x, KH - 0.03, z), 0, null, { cast: false, color: C(1.4, 1.6, 1.8) });
  // reception desk: Sena's console, a vitals screen, a biscuit tin
  const d = S.desk;
  batch.put(box(2.0, 1.0, 0.6), white, V(d.x, 0.5, d.z + 0.75), 0, null, { color: C(0.92, 0.95, 0.97) });
  batch.put(box(2.1, 0.05, 0.7), white, V(d.x, 1.02, d.z + 0.75), 0, null, { cast: false, color: C(0.55, 0.8, 0.85) });
  batch.put(cyl(0.09, 0.09, 0.12, d.x + 0.7, 1.1, d.z + 0.75, 12), M.chrome, V(0, 0, 0), 0, null, { cast: false });
  col.box(d.x, d.z + 0.75, 1.0, 0.3, 0, 'desk');
  const cons = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.4), createHoloMaterial(HOLO_ART.sign('POD 2209 · STABLE', 1024, 300), { bright: 1.8, alpha: 0.85, time: ctx.time, tint: [0.5, 1.0, 1.1] }));
  cons.position.set(d.x - 0.3, 1.35, d.z + 0.55); cons.rotation.x = -0.25; scene.add(cons);
  // Wren's bed with a half-drawn curtain
  const bx = -0.2, bz = -2.65, mTop = 0.72;
  batch.put(box(2.2, 0.6, 0.95), white, V(bx, 0.3, bz), 0, null, { cast: false, color: C(0.86, 0.9, 0.92) });
  batch.put(box(2.0, 0.12, 0.85), fabric, V(bx, 0.66, bz), 0, null, { cast: false, color: C(0.82, 0.9, 0.95) });
  batch.put(box(0.36, 0.06, 0.55), fabric, V(bx - 0.82, mTop + 0.03, bz), 0, null, { cast: false, color: C(0.95, 0.96, 0.97) });
  col.box(bx, bz, 1.1, 0.5, 0, 'bed');
  ctx.clinicBed = { x: bx, y: mTop, z: bz, head: { x: bx - 0.8, z: bz }, yaw: Math.PI / 2 };
  batch.put(box(2.6, 0.03, 0.03), M.chrome, V(bx + 0.2, 2.4, bz + 0.7), 0, null, { cast: false });
  for (let i = 0; i < 6; i++) batch.put(box(0.18, 2.0, 0.03), fabric, V(bx + 0.9 + i * 0.16, 1.38, bz + 0.7 + (i % 2) * 0.05), 0, null, { cast: false, color: C(0.62, 0.8, 0.82) });
  const iv = cyl(0.015, 0.015, 1.7, bx - 1.25, 0.85, bz + 0.45, 6); batch.put(iv, M.chrome, V(0, 0, 0), 0, null, { cast: false });
  batch.put(box(0.12, 0.18, 0.05), M.glassDark, V(bx - 1.25, 1.7, bz + 0.45), 0, null, { cast: false, color: C(0.9, 0.95, 0.8) });
  // the body scanner: a platform, two posts, a ring that sweeps you head to foot
  const s = S.scan;
  batch.put(cyl(0.62, 0.66, 0.08, s.x, 0.04, s.z, 28), white, V(0, 0, 0), 0, null, { cast: false, color: C(0.8, 0.86, 0.9) });
  batch.put(cyl(0.5, 0.5, 0.01, s.x, 0.085, s.z, 28), M.blueGlow, V(0, 0, 0), 0, null, { cast: false });
  for (const sx of [-1, 1]) batch.put(box(0.1, 2.3, 0.1), white, V(s.x + sx * 0.7, 1.15, s.z), 0, null, { color: C(0.86, 0.9, 0.93) });
  batch.put(box(1.5, 0.12, 0.14), white, V(s.x, 2.3, s.z), 0, null, { cast: false, color: C(0.86, 0.9, 0.93) });
  col.circle(s.x - 0.7, s.z, 0.08, 'post'); col.circle(s.x + 0.7, s.z, 0.08, 'post');
  const ringM = new THREE.MeshBasicMaterial({ color: 0x7fe8ff, transparent: true, opacity: 0.75 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.025, 6, 40), ringM);
  ring.rotation.x = Math.PI / 2; ring.position.set(s.x, 1.9, s.z); scene.add(ring);
  const sweep = new THREE.Mesh(new THREE.CircleGeometry(0.58, 32), new THREE.MeshBasicMaterial({ color: 0x7fe8ff, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false }));
  sweep.rotation.x = Math.PI / 2; ring.add(sweep); sweep.rotation.x = 0;
  ctx.disposers.push(() => { ringM.dispose(); ring.geometry.dispose(); sweep.geometry.dispose(); sweep.material.dispose(); });
  const scanner = { on: 0, t: 0 };
  ctx.scanner = scanner;
  // the walking bars
  const B = S.bars;
  for (const sz of [-0.36, 0.36]) {
    batch.put(cyl(0.025, 0.025, B.x1 - B.x0, 0, 0, 0, 8).rotateZ(Math.PI / 2), M.chrome, V((B.x0 + B.x1) / 2, 0.95, B.z + sz), 0, null, { cast: false });
    for (const x of [B.x0, (B.x0 + B.x1) / 2, B.x1]) batch.put(cyl(0.03, 0.03, 0.95, x, 0.475, B.z + sz, 8), M.chrome, V(0, 0, 0), 0, null, { cast: false });
  }
  batch.put(box(B.x1 - B.x0 + 0.4, 0.02, 0.9), fabric, V((B.x0 + B.x1) / 2, 0.01, B.z), 0, null, { cast: false, color: C(0.3, 0.55, 0.6) });
  for (const x of [B.x0, B.x1]) for (const sz of [-0.36, 0.36]) col.circle(x, B.z + sz, 0.05, 'bar');
  // waiting chairs along the east wall, a water cooler
  for (let i = 0; i < 4; i++) chairAt(ctx, white, S.wait.x, 0.3 + i * 0.7, S.wait.yaw, C(0.55, 0.75, 0.8));
  batch.put(box(0.36, 1.1, 0.32), white, V(KX - 0.3, 0.55, -1.1), 0, null, { color: C(0.9, 0.92, 0.94) });
  col.box(KX - 0.3, -1.1, 0.2, 0.18, 0, 'cooler');
  // Quietlight on the walls: the logo, the Linger Index for the building, a poster
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.5), createHoloMaterial(HOLO_ART.sign('QUIETLIGHT · HUMAN FACTORS'), { bright: 2.0, alpha: 0.9, time: ctx.time, tint: [0.6, 1.05, 1.2] }));
  logo.position.set(1.3, 2.55, -KZ + 0.04); scene.add(logo);
  const chart = makeCanvas(512, 256), g = chart.getContext('2d');
  g.fillStyle = '#0e1a22'; g.fillRect(0, 0, 512, 256); g.fillStyle = '#7fe8ff'; g.font = 'bold 24px sans-serif'; g.fillText('LINGER INDEX · LULLABY REST', 18, 34);
  g.strokeStyle = '#7fe8ff'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i < 24; i++) g.lineTo(18 + i * 20, 220 - (i * 6 + Math.sin(i * 1.7) * 10)); g.stroke();
  g.fillStyle = '#ff9a6a'; g.font = '18px sans-serif'; g.fillText('outliers: 6 (bodies leaving rigs)', 18, 246);
  const ch = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.7), new THREE.MeshBasicMaterial({ map: canvasTexture(chart) }));
  ch.position.set(1.3, 1.65, -KZ + 0.03); scene.add(ch);
  const pst = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.1), new THREE.MeshStandardMaterial({ map: canvasTexture(posterCanvas([['MAINTENANCE', 44, '#0e4a5a', 80], ['KEEPS YOU', 44, '#0e4a5a', 132], ['LINKED', 60, '#0a8aa0', 200], ['your body is in good hands', 20, '#567', 270]], '#eef4f6', '#123', 360, 500)), roughness: 0.7 }));
  pst.position.set(KX - 0.03, 1.6, -2.4); pst.rotation.y = -Math.PI / 2; scene.add(pst);
  const cold = new THREE.PointLight(0xe4f2ff, 6, 9, 2); cold.position.set(0, 2.6, -0.6); scene.add(cold);
  const cold2 = new THREE.PointLight(0xd8ecff, 6, 7, 2); cold2.position.set(3, 2.5, -1.4); scene.add(cold2);
  sh.onNight((n) => { cold.intensity = 5.5 + n * 2; });
  lightPools(ctx, [[s.x, s.z, 1.0, [0.2, 0.5, 0.6]], [bx, bz + 0.3, 1.6, [0.3, 0.36, 0.4]], [d.x, d.z + 0.8, 1.4, [0.3, 0.36, 0.4]]]);
  ctx.updaters.push((dt, t) => {
    if (scanner.on) { scanner.t += dt; ring.position.y = 0.15 + 1.85 * (0.5 + 0.5 * Math.cos(scanner.t * 1.4)); ringM.color.setHex(0xa8ffe0); }
    else { ring.position.y = 1.9 + Math.sin(t * 0.8) * 0.04; ringM.color.setHex(0x7fe8ff); }
    sweep.material.opacity = scanner.on ? 0.22 : 0.08;
  });
  ctx.interactables.push({ id: 'c_scan', label: 'Body scan · 10 min', x: s.x, z: s.z + 0.9, r: 0.85 });
  ctx.interactables.push({ id: 'c_physio', label: 'The walking bars · 25 min', x: B.x0 - 0.5, z: B.z, r: 0.8 });
  ctx.breakables = createBreakables(ctx, []);
  ctx.sites = [['cl_door', 'relay', L.door.x + 0.6, L.door.z, 1.2]].map(([id, tag, x, z, r]) => ({ id, tag, x, z, r, y: 0, district: 'clinic', indoor: true }));
}

export const CLINIC = {
  id: 'clinic', name: 'Rest Clinic · 1F', batchCell: 32, layout: CLINIC_LAYOUT, bounds: CLINIC_LAYOUT.bounds, mirror: false,
  build: buildClinic, crowd: { loops: [[[0, 0], [1, 1]]], talk: [], count: 0 }, farCrowd: 0, adCount: 0, adOrigins: [],
  env: (r, tier) => sandboxEnv(r, { ...tier, room: 'studio' }),
  ambience: venueAmbience([0.06, 0.08, 0.1], { sunI: 0.6, hemiSky: 0xd8e8f0, hemiGround: 0x5a6670, hemiI: 1.15, sat: 0.92, contrast: 1.06, gain: [0.97, 1.0, 1.04] }),
  spawnPoints: (L) => ({ player: [L.spawn.x, L.spawn.z], relay: [L.relay.x, L.relay.z], door: [L.door.x, L.door.z], kiosk: [0, 0], pad: [0, 0] }),
};

// ---------------------------------------------------------------- the Boiler Room (basement, the Livers' gym)
const YX = 6.0, YZ = 4.2, YH = 3.4;
export const GYM_LAYOUT = {
  bounds: { x0: -YX + 0.35, x1: YX - 0.35, z0: -YZ + 0.35, z1: YZ - 0.25 },
  spawn: { x: -YX + 1.3, z: 2.8 }, door: { x: -YX + 0.7, z: 2.8 },
  kiosk: { x: 0, z: 0 }, pad: { x: 0, z: 0 }, relay: { x: -YX + 1.3, z: 2.8 },
  cam: { x0: -YX + 2.2, x1: YX - 2.2, z0: -YZ + 1.2, z1: YZ - 2.0 }, anchor: { x: 0, z: 0, k: 0.3, kp: 0.6 }, dist: 0.8, distP: 1.0, pitch: -18, pitchP: -12,
};
export const GYM_SPOTS = {
  ivo: { x: -2.6, z: 0.2, yaw: 0.5 },
  rosa: { x: 3.4, z: -2.55, yaw: 0 },
  tam: { x: -0.6, z: -1.9, yaw: 0.15 },
  treadmill: { x: 1.8, z: -2.55, yaw: 0 },
  lift: { x: 0.9, z: -0.5, yaw: -0.2 },
};

function buildGym(ctx) {
  const { batch, M, col, scene } = ctx;
  const L = GYM_LAYOUT, S = GYM_SPOTS;
  const sh = venueShell(ctx, {
    RX: YX, RZ: YZ, RH: YH, win: [0.6, 5.0, YH - 0.75, YH - 0.2], view: 'stacks', haze: [0.08, 0.06, 0.05], hazeDay: [0.3, 0.3, 0.3], mull: 5,
    wall: ['#9a5e44', '#7a4632', 'concrete'], floor: ['#8a8078', 0.12], floorRough: 0.75, trim: C(0.3, 0.2, 0.14), base: [1.2, 0.55, 0.2],
    doorZ: L.door.z, exitLabel: 'STAIRS · GLASSHOUSE', exitId: 'y_exit', exitText: 'Up the back stairs', seed: 53, spillDay: 4, frameC: C(0.2, 0.16, 0.12),
  });
  const wood = sh.wood;
  const rubber = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 }); rubber.userData.uber = true;
  ctx.disposers.push(() => rubber.dispose());
  // two old boilers along the north wall, copper pipes overhead, gauges
  for (const [x, r] of [[-4.5, 0.75], [-2.7, 0.6]]) {
    batch.put(cyl(r, r, 2.6, x, 1.3, -YZ + r + 0.15, 22), M.chrome, V(0, 0, 0), 0, null, { color: C(0.62, 0.36, 0.2) });
    batch.put(cyl(r + 0.04, r + 0.04, 0.08, x, 0.5, -YZ + r + 0.15, 22), M.darkMetal, V(0, 0, 0), 0, null, { cast: false });
    batch.put(cyl(r + 0.04, r + 0.04, 0.08, x, 2.2, -YZ + r + 0.15, 22), M.darkMetal, V(0, 0, 0), 0, null, { cast: false });
    batch.put(cyl(0.12, 0.12, 0.03, 0, 0, 0, 14).rotateX(Math.PI / 2), M.warmGlow, V(x + 0.2, 1.5, -YZ + 2 * r + 0.17), 0, null, { cast: false, color: C(1.4, 0.9, 0.4) });
    col.circle(x, -YZ + r + 0.15, r + 0.05, 'boiler');
  }
  for (const z of [-YZ + 0.4, -YZ + 0.7]) batch.put(cyl(0.07, 0.07, YX * 2 - 0.4, 0, 0, 0, 10).rotateZ(Math.PI / 2), M.chrome, V(0, YH - 0.35 - (z + YZ) * 0.4, z), 0, null, { cast: false, color: C(0.7, 0.42, 0.24) });
  // treadmills: belt textures scroll while someone runs
  const beltC = makeCanvas(64, 256), bg = beltC.getContext('2d');
  bg.fillStyle = '#1c1c1e'; bg.fillRect(0, 0, 64, 256); bg.fillStyle = '#2c2c30'; for (let y = 0; y < 256; y += 32) bg.fillRect(0, y, 64, 6);
  ctx.belts = {};
  for (const [id, sp] of [['you', S.treadmill], ['rosa', S.rosa]]) {
    const t = canvasTexture(beltC); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 2);
    const belt = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 1.6), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }));
    belt.rotation.x = -Math.PI / 2; belt.position.set(sp.x, 0.062, sp.z); scene.add(belt);
    batch.put(box(0.8, 0.06, 1.9), M.darkMetal, V(sp.x, 0.03, sp.z), 0, null, { color: C(0.2, 0.2, 0.22) });
    for (const sx of [-1, 1]) {
      batch.put(box(0.05, 1.1, 0.05), M.darkMetal, V(sp.x + sx * 0.38, 0.7, sp.z + 0.7), 0, null, { cast: false, color: C(0.3, 0.3, 0.32) });
      batch.put(box(0.04, 0.04, 0.6), M.chrome, V(sp.x + sx * 0.38, 1.0, sp.z + 0.45), 0, null, { cast: false });
    }
    batch.put(box(0.8, 0.3, 0.08), M.darkMetal, V(sp.x, 1.25, sp.z + 0.72), -0.3, null, { cast: false, color: C(0.25, 0.25, 0.27) });
    batch.put(box(0.5, 0.12, 0.02), M.warmGlow, V(sp.x, 1.28, sp.z + 0.67), 0, null, { cast: false, color: C(1.4, 0.4, 0.15) });
    col.box(sp.x, sp.z + 0.75, 0.42, 0.08, 0, 'tm');
    for (const sx of [-1, 1]) col.box(sp.x + sx * 0.42, sp.z, 0.05, 0.9, 0, 'tm');
    ctx.belts[id] = { tex: t, on: id === 'rosa' ? 1 : 0, dispose: () => { t.dispose(); belt.geometry.dispose(); belt.material.dispose(); } };
  }
  ctx.disposers.push(() => { for (const b of Object.values(ctx.belts)) b.dispose(); });
  // weights: a rack on the east wall, a bench, plates, Tam's mat
  batch.put(box(0.4, 1.4, 2.4), M.darkMetal, V(YX - 0.3, 0.7, -0.4), 0, null, { color: C(0.18, 0.18, 0.2) });
  for (let i = 0; i < 5; i++) for (const sz of [-1, 1]) batch.put(cyl(0.18 - i * 0.02, 0.18 - i * 0.02, 0.05, 0, 0, 0, 16).rotateZ(Math.PI / 2), rubber, V(YX - 0.52, 0.3 + i * 0.25, -0.4 + sz * 0.7), 0, null, { cast: false, color: i % 2 ? C(0.75, 0.15, 0.1) : C(0.12, 0.12, 0.13) });
  col.box(YX - 0.3, -0.4, 0.22, 1.2, 0, 'rack');
  batch.put(box(2.0, 0.02, 1.4), rubber, V(S.tam.x + 0.7, 0.01, S.tam.z + 0.3), 0, null, { cast: false, color: C(0.2, 0.32, 0.22) });
  batch.put(box(0.36, 0.42, 1.2), rubber, V(2.8, 0.21, 1.2), 0.3, null, { color: C(0.45, 0.1, 0.08) });
  col.box(2.8, 1.2, 0.2, 0.6, 0.3, 'bench');
  // the punch bag, the radio, the hand-painted sign, towels
  batch.put(cyl(0.22, 0.22, 1.1, -4.6, 1.05, 0.8, 16), rubber, V(0, 0, 0), 0, null, { color: C(0.55, 0.12, 0.08) });
  cable(ctx, [-4.6, 1.6, 0.8], [-4.6, YH, 0.8], 0.01, 0.015, M.darkMetal);
  col.circle(-4.6, 0.8, 0.25, 'bag');
  batch.put(box(0.42, 0.24, 0.16), wood, V(-YX + 0.4, 1.0, -0.8), 0, null, { color: C(0.85, 0.75, 0.3) });
  batch.put(box(0.7, 0.9, 0.4), wood, V(-YX + 0.4, 0.45, -0.8), 0, null, { color: C(0.4, 0.28, 0.2) });
  col.box(-YX + 0.4, -0.8, 0.22, 0.36, 0, 'crate');
  for (let i = 0; i < 4; i++) batch.put(box(0.34, 0.05, 0.26), rubber, V(-YX + 0.4, 0.93 + i * 0.05, -0.2), 0.1 * i, null, { cast: false, color: [C(1, 0.5, 0.6), C(0.3, 0.7, 1), C(1, 0.85, 0.2), C(0.4, 0.9, 0.5)][i] });
  const signC = makeCanvas(512, 200), sg = signC.getContext('2d');
  sg.fillStyle = 'rgba(0,0,0,0)'; sg.clearRect(0, 0, 512, 200); sg.fillStyle = '#ffe3a0'; sg.font = 'bold 66px sans-serif'; sg.fillText('BOILER ROOM', 20, 90);
  sg.fillStyle = '#ff7a50'; sg.font = 'bold 34px sans-serif'; sg.fillText('bodies only · no frames', 26, 150);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.94), new THREE.MeshStandardMaterial({ map: canvasTexture(signC), transparent: true, roughness: 0.9 }));
  sign.position.set(0.9, 1.85, -YZ + 0.03); scene.add(sign);
  // caged bulbs + the boilers' glow
  for (const x of [-3.5, 0, 3.5]) { batch.put(new THREE.SphereGeometry(0.08, 8, 6), M.warmGlow, V(x, YH - 0.5, -0.4), 0, null, { cast: false, color: C(1.8, 1.1, 0.5) }); cable(ctx, [x, YH - 0.42, -0.4], [x, YH, -0.4], 0.01, 0.01, M.darkMetal); }
  const glow = new THREE.PointLight(0xff8a3a, 9, 8, 2); glow.position.set(-3.6, 1.6, -2.4); scene.add(glow);
  const warm = new THREE.PointLight(0xffd6a8, 16, 11, 2); warm.position.set(0.6, 2.8, 0.2); scene.add(warm);
  const warm2 = new THREE.PointLight(0xffc890, 10, 8, 2); warm2.position.set(3.4, 2.4, -1.4); scene.add(warm2);
  sh.onNight((n) => { warm.intensity = 14 + n * 4; });
  lightPools(ctx, [[-3.6, -2.0, 2.2, [0.7, 0.3, 0.1]], [0.6, -0.6, 2.4, [0.55, 0.36, 0.2]], [S.treadmill.x + 0.8, S.treadmill.z, 1.6, [0.5, 0.3, 0.15]]]);
  ctx.updaters.push((dt, t) => {
    for (const b of Object.values(ctx.belts)) if (b.on) b.tex.offset.y = (b.tex.offset.y + dt * 1.6 * b.on) % 1;
    glow.intensity = 8 + Math.sin(t * 2.1) * 0.8 + Math.sin(t * 5.3) * 0.4;
  });
  ctx.interactables.push({ id: 'y_treadmill', label: 'The old treadmill · 30 min', x: S.treadmill.x, z: S.treadmill.z + 1.3, r: 0.8 });
  ctx.interactables.push({ id: 'y_lift', label: 'The bar with Tam · 20 min', x: S.lift.x, z: S.lift.z + 0.3, r: 0.8 });
  ctx.breakables = createBreakables(ctx, []);
  ctx.sites = [['gy_door', 'relay', L.door.x + 0.6, L.door.z, 1.2]].map(([id, tag, x, z, r]) => ({ id, tag, x, z, r, y: 0, district: 'gym', indoor: true }));
}

export const GYM = {
  id: 'gym', name: 'The Boiler Room', batchCell: 32, layout: GYM_LAYOUT, bounds: GYM_LAYOUT.bounds, mirror: false,
  build: buildGym, crowd: { loops: [[[0, 0], [1, 1]]], talk: [], count: 0 }, farCrowd: 0, adCount: 0, adOrigins: [],
  env: (r, tier) => sandboxEnv(r, { ...tier, room: 'loft' }),
  ambience: venueAmbience([0.08, 0.06, 0.05], { sunI: 0.7, hemiSky: 0xe0c0a0, hemiGround: 0x6a5040, hemiI: 1.45, sat: 1.12, gain: [1.06, 1.0, 0.94], exposure: 1.12 }),
  spawnPoints: (L) => ({ player: [L.spawn.x, L.spawn.z], relay: [L.relay.x, L.relay.z], door: [L.door.x, L.door.z], kiosk: [0, 0], pad: [0, 0] }),
};

import * as THREE from 'three';
import { box, cyl } from './geo.js';
import { canvasTexture, makeCanvas, rng } from './textures.js';
import { lightPools, cable } from './p4_props.js';
import { HOLO_ART, createHoloMaterial } from './holo.js';
import { createBreakables } from './breakables.js';
import { sandboxEnv, wallCanvas, floorCanvas, wallSegs } from './capsule.js';
import { venueShell, venueAmbience } from './venue.js';

// H3 human places (Sandbox only, reached on foot in your own body): the Lullaby Rest corridor and the Glasshouse,
// the Livers' quiet-glass garden on the roof. Small cutaway scenes like the rooms and venues; no shadows on the humans.
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const C = (r, g, b) => new THREE.Color(r, g, b);

// ---------------------------------------------------------------- the corridor
const HX = 8.2, HZ = 1.35, HH = 2.7;
// pods you can see into: 2209 sticks open (Pell), 2211 ajar (Ottilie), 2213 has a frosted wellness window (Tobin)
export const CELLS = {
  2209: { x0: -3.7, x1: -1.1, door: [-3.0, -1.7], light: 0xb8d0ff },
  2211: { x0: 0.15, x1: 2.75, door: [1.0, 1.72], leaf: true, light: 0xa8c8ff },
  2213: { x0: 3.75, x1: 6.0, door: null, win: [5.12, 5.86, 0.85, 1.95], light: 0xc8d8ff },
};
export const PELL_CELL = { ...CELLS[2209], z0: -HZ - 2.5 };
export const HALL_LAYOUT = {
  bounds: { x0: -HX + 0.35, x1: HX - 0.35, z0: -HZ + 0.3, z1: HZ - 0.1 },
  spawn: { x: -6.2, z: 0.1 }, door: { x: -6.2, z: -0.5 }, roof: { x: HX - 1.0, z: 0.1 }, lift: { x: -HX + 0.9, z: 0.55 },
  kiosk: { x: 0, z: 0 }, pad: { x: 0, z: 0 }, relay: { x: -6.2, z: 0.1 },
  cam: { x0: -HX + 3.2, x1: HX - 3.2, z0: -0.4, z1: 0.2 }, anchor: null, dist: 0.95, distP: 1.5,
  pell: { x: (PELL_CELL.x0 + PELL_CELL.x1) / 2, z: -HZ - 1.25 },
  wash: { x: -4.55, z: -HZ + 0.25 }, d2215: { x: 6.75, z: -HZ + 0.25 }, doorZ: -HZ,
};

function noticeCanvas() {
  const c = makeCanvas(512, 320), g = c.getContext('2d');
  g.fillStyle = '#efe8d8'; g.fillRect(0, 0, 512, 320);
  g.fillStyle = '#3a1d5e'; g.fillRect(0, 0, 512, 64);
  g.fillStyle = '#fff'; g.font = 'bold 34px sans-serif'; g.fillText('LULLABY REST', 24, 44);
  g.fillStyle = '#222'; g.font = 'bold 26px sans-serif'; g.fillText('SLEEP WELL · LINK WELL', 24, 112);
  g.font = '21px sans-serif';
  ['Quiet hours: always.', 'Please keep your body in its rig.', 'Rent is due at 06:00. Thank you!', 'FREE body check · Rest Clinic, lift to 1F', '08:00-18:00 · with thanks to Quietlight'].forEach((t, i) => g.fillText(t, 24, 160 + i * 36));
  return c;
}
function plate(text, sub, bg = '#1a2030') {
  const c = makeCanvas(256, 128), g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, 256, 128);
  g.fillStyle = '#ffd98a'; g.font = 'bold 54px sans-serif'; g.textAlign = 'center'; g.fillText(text, 128, 66);
  g.fillStyle = '#9fd8ff'; g.font = '22px sans-serif'; g.fillText(sub, 128, 106);
  return c;
}

function buildHall(ctx) {
  const { batch, M, col, scene } = ctx;
  const L = HALL_LAYOUT;
  const wood = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 }); wood.userData.uber = true;
  const fabric = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92 }); fabric.userData.uber = true;
  const floorTex = canvasTexture(floorCanvas(['#5d6064', 0.08], 44)); floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(HX * 2 / 2.4, 1.2);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(HX * 2, HZ * 2), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.35, metalness: 0.05 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  batch.put(box(HX * 2 + 0.5, 0.5, HZ * 2 + 0.3), M.darkMetal, V(0, -0.26, 0), 0, null, { cast: false, color: C(0.07, 0.07, 0.09) });

  const wallTex = canvasTexture(wallCanvas(['#b9ab95', '#a29580', 'panel'], 23)); wallTex.wrapS = wallTex.wrapT = THREE.RepeatWrapping;
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.8, envMapIntensity: 0.6 });
  const DOORS = [[-6.2, '2207'], [-4.55, 'WASH'], [-2.35, '2209'], [1.4, '2211'], [4.4, '2213'], [6.75, '2215']];
  const holes = [];
  for (const c of Object.values(CELLS)) { if (c.door) holes.push([c.door[0], c.door[1], 0, 2.15]); if (c.win) holes.push(c.win); }
  const panel = (len, h, u, v) => { const g = new THREE.PlaneGeometry(len, h); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (u + uv.getX(i) * len) / 1.6, (v + uv.getY(i) * h) / 1.6); return g; };
  for (const [a, b, y0, y1] of wallSegs(-HX, HX, 0, HH, holes)) {
    const g = panel(b - a, y1 - y0, a, y0); g.translate((a + b) / 2, (y0 + y1) / 2, -HZ);
    const m = new THREE.Mesh(g, wallMat); m.receiveShadow = true; scene.add(m);
    batch.add(box(b - a, y1 - y0, 0.2, (a + b) / 2, (y0 + y1) / 2, -HZ - 0.105), M.stone, { cast: false, color: C(0.1, 0.1, 0.12) });
  }
  for (const sx of [-1, 1]) {
    const g = panel(HZ * 2, HH, 0, 0); g.rotateY(-sx * Math.PI / 2); g.translate(sx * HX, HH / 2, 0);
    scene.add(new THREE.Mesh(g, wallMat));
    batch.add(box(0.2, HH, HZ * 2, sx * (HX + 0.1), HH / 2, 0), M.stone, { cast: false, color: C(0.1, 0.1, 0.12) });
  }
  batch.put(box(HX * 2, 0.12, 0.03), wood, V(0, 0.06, -HZ + 0.015), 0, null, { cast: false, color: C(0.3, 0.24, 0.2) });
  batch.put(box(HX * 2, 0.06, 0.2), wood, V(0, HH + 0.03, -HZ - 0.08), 0, null, { cast: false, color: C(0.3, 0.24, 0.2) });
  // ceiling strip lights hung over the cutaway, warm, every 3.2 m
  for (let x = -HX + 1.6; x < HX; x += 3.2) {
    batch.put(box(1.2, 0.05, 0.16), M.warmGlow, V(x, HH - 0.05, -0.2), 0, null, { cast: false, color: C(1.0, 0.72, 0.45) });
    batch.put(box(1.3, 0.03, 0.22), M.darkMetal, V(x, HH - 0.01, -0.2), 0, null, { cast: false });
  }
  const frameC = C(0.22, 0.2, 0.24);
  for (const [x, n] of DOORS) {
    const cell = CELLS[n], d = cell?.door;
    if (d) {
      for (const ex of [d[0] - 0.04, d[1] + 0.04]) batch.put(box(0.08, 2.24, 0.1), M.darkMetal, V(ex, 1.12, -HZ), 0, null, { cast: false, color: frameC });
      batch.put(box(d[1] - d[0] + 0.16, 0.1, 0.1), M.darkMetal, V((d[0] + d[1]) / 2, 2.2, -HZ), 0, null, { cast: false, color: frameC });
      if (cell.leaf) batch.put(box(0.05, 2.1, 0.72), M.stone, V(d[0] + 0.1, 1.05, -HZ - 0.36), 0.3, null, { cast: false, color: C(0.42, 0.44, 0.48) });
      else batch.put(box(0.55, 2.1, 0.05), M.stone, V(d[0] + 0.27, 1.05, -HZ + 0.06), 0, null, { cast: false, color: C(0.42, 0.44, 0.48) });
    } else {
      batch.put(box(1.36, 2.24, 0.06), M.darkMetal, V(x, 1.12, -HZ + 0.02), 0, null, { cast: false, color: frameC });
      batch.put(box(1.2, 2.1, 0.05), M.stone, V(x, 1.05, -HZ + 0.05), 0, null, { cast: false, color: n === '2207' ? C(0.62, 0.5, 0.36) : n === 'WASH' ? C(0.5, 0.56, 0.58) : C(0.42, 0.44, 0.48) });
    }
    batch.put(box(1.1, 0.03, 0.03), M.warmGlow, V(d ? (d[0] + d[1]) / 2 : x, 0.02, -HZ + 0.09), 0, null, { cast: false, color: n === '2211' || n === '2213' ? C(0.4, 0.8, 1.6) : C(0.5, 0.35, 0.2) });
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.21), new THREE.MeshStandardMaterial({ map: canvasTexture(n === 'WASH' ? plate('WC', 'shared', '#20302c') : plate(n, n === '2207' ? 'you' : 'occupied')), emissive: 0xffffff, emissiveIntensity: 0.35, emissiveMap: null, roughness: 0.6 }));
    pl.material.emissiveMap = pl.material.map;
    pl.position.set((d ? d[1] + 0.3 : x + 0.9), 1.55, -HZ + 0.03); scene.add(pl);
  }
  // the pods behind: cell, rig bed, dim cool light. ctx.podBeds[n] = where a Lock-in lies
  ctx.podBeds = {};
  const frost = new THREE.MeshStandardMaterial({ color: 0xdfe8f0, roughness: 0.2, transparent: true, opacity: 0.62, depthWrite: false, emissive: 0x6a7c8c, emissiveIntensity: 0.25 });
  ctx.disposers.push(() => frost.dispose());
  for (const [n, P] of Object.entries(CELLS)) {
    const z0 = -HZ - 2.5, cx = (P.x0 + P.x1) / 2, cz = (z0 - HZ) / 2;
    const cellFloor = new THREE.Mesh(new THREE.PlaneGeometry(P.x1 - P.x0, -HZ - z0), new THREE.MeshStandardMaterial({ color: 0x3a3c44, roughness: 0.6 }));
    cellFloor.rotation.x = -Math.PI / 2; cellFloor.position.set(cx, 0.002, cz); scene.add(cellFloor);
    batch.put(box(P.x1 - P.x0, HH, 0.1), M.stone, V(cx, HH / 2, z0), 0, null, { cast: false, color: C(0.5, 0.52, 0.58) });
    for (const x of [P.x0, P.x1]) batch.put(box(0.1, HH, -HZ - z0), M.stone, V(x, HH / 2, cz), 0, null, { cast: false, color: C(0.46, 0.48, 0.54) });
    const bedX = cx, bedZ = cz - 0.05, bedLen = 2.1, mTop = 0.62;
    batch.put(box(bedLen + 0.1, 0.5, 1.0), M.stone, V(bedX, 0.25, bedZ), 0, null, { cast: false, color: C(0.8, 0.8, 0.82) });
    batch.put(box(bedLen - 0.1, 0.12, 0.86), fabric, V(bedX, 0.56, bedZ), 0, null, { cast: false, color: C(0.62, 0.66, 0.72) });
    batch.put(box(0.36, 0.07, 0.58), fabric, V(P.x0 + 0.35, mTop + 0.035, bedZ), 0, null, { cast: false, color: C(0.9, 0.9, 0.92) });
    batch.put(new THREE.TorusGeometry(0.17, 0.03, 6, 20, Math.PI), M.chrome, V(P.x0 + 0.5, mTop + 0.3, bedZ), 0, null, { cast: false });
    batch.put(box(0.04, 0.04, 0.2), M.blueGlow, V(P.x0 + 0.5, mTop + 0.45, bedZ), 0, null, { cast: false });
    for (const k of [0, 1]) cable(ctx, [P.x0 + 0.45, mTop + 0.4, bedZ - 0.1 + k * 0.2], [P.x0 + 0.1, HH - 0.2, z0 + 0.3 + k * 0.3], 0.25, 0.02, M.darkMetal);
    const days = { 2209: 412, 2211: 1290, 2213: 77 }[n];
    const vit = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.24), createHoloMaterial(HOLO_ART.sign(`HR ${n === '2213' ? 71 : 52} • LINKED ${days} d`, 1024, 300), { bright: 2.0, alpha: 0.9, time: ctx.time, tint: [0.6, 1.0, 1.2] }));
    vit.position.set(P.x1 - 0.06, 1.4, bedZ); vit.rotation.y = -Math.PI / 2; scene.add(vit);
    const blue = new THREE.PointLight(P.light, 9, 4.5, 2); blue.position.set(cx, 2.2, bedZ + 0.2); scene.add(blue);
    col.box(cx, cz, (P.x1 - P.x0) / 2, (-HZ - z0) / 2, 0, 'cell');
    ctx.podBeds[n] = { x: bedX, y: mTop, z: bedZ, head: { x: P.x0 + 0.38, z: bedZ }, yaw: Math.PI / 2 };
    if (P.win) {
      const [a, b, y0, y1] = P.win, g = new THREE.Mesh(new THREE.PlaneGeometry(b - a, y1 - y0), frost);
      g.position.set((a + b) / 2, (y0 + y1) / 2, -HZ + 0.01); g.renderOrder = 3; scene.add(g);
      batch.put(box(b - a + 0.08, 0.06, 0.14), M.darkMetal, V((a + b) / 2, y0 - 0.03, -HZ), 0, null, { cast: false, color: frameC });
      batch.put(box(b - a + 0.08, 0.06, 0.14), M.darkMetal, V((a + b) / 2, y1 + 0.03, -HZ), 0, null, { cast: false, color: frameC });
    }
  }
  ctx.pellBed = ctx.podBeds[2209];
  // nutrient packs left at a couple of doors
  for (const x of [1.95, 7.3]) batch.put(box(0.32, 0.2, 0.24), M.stone, V(x, 0.1, -HZ + 0.25), 0.2, null, { color: C(0.85, 0.88, 0.9) });
  // the lift down to the Rest Clinic (west end wall)
  const lz = HALL_LAYOUT.lift.z;
  batch.put(box(0.06, 2.24, 1.3), M.darkMetal, V(-HX + 0.03, 1.12, lz), 0, null, { cast: false, color: C(0.6, 0.64, 0.68) });
  batch.put(box(0.04, 2.1, 0.02), M.darkMetal, V(-HX + 0.06, 1.05, lz), 0, null, { cast: false, color: C(0.2, 0.22, 0.24) });
  batch.put(box(0.05, 0.08, 1.3), M.blueGlow, V(-HX + 0.05, 2.3, lz), 0, null, { cast: false });
  const ls = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.3), createHoloMaterial(HOLO_ART.sign('LIFT · REST CLINIC 1F'), { bright: 2.0, alpha: 0.9, time: ctx.time, tint: [0.7, 1.1, 1.3] }));
  ls.position.set(-HX + 0.06, 2.55, lz); ls.rotation.y = Math.PI / 2; scene.add(ls);
  // the roof door (east end wall): maintenance, a stair sign
  batch.put(box(0.06, 2.24, 1.2), M.darkMetal, V(HX - 0.03, 1.12, 0), 0, null, { cast: false, color: C(0.5, 0.18, 0.12) });
  batch.put(box(0.05, 0.08, 1.3), M.warmGlow, V(HX - 0.05, 2.3, 0), 0, null, { cast: false, color: C(1.4, 0.4, 0.15) });
  const rs = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.3), createHoloMaterial(HOLO_ART.sign('ROOF · MAINTENANCE'), { bright: 2.0, alpha: 0.9, time: ctx.time, tint: [1.2, 0.8, 0.6] }));
  rs.position.set(HX - 0.06, 2.55, 0); rs.rotation.y = -Math.PI / 2; scene.add(rs);
  // notice board, a water dispenser, a cleaning bot dock
  const nb = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.69), new THREE.MeshStandardMaterial({ map: canvasTexture(noticeCanvas()), roughness: 0.8 }));
  nb.position.set(3.2, 1.55, -HZ + 0.03); scene.add(nb);
  batch.put(box(0.38, 1.1, 0.34), M.stone, V(-HX + 0.3, 0.55, -0.75), 0, null, { color: C(0.85, 0.86, 0.88) });
  batch.put(cyl(0.12, 0.12, 0.34, -HX + 0.3, 1.1, -0.75, 12), M.glassDark, V(0, 0, 0), 0, null, { cast: false });
  col.box(-HX + 0.3, -0.75, 0.22, 0.2, 0, 'water');
  lightPools(ctx, [[-6.2, -0.4, 1.6, [0.5, 0.38, 0.25]], [-2.35, -0.6, 1.4, [0.2, 0.3, 0.55]], [1.36, -0.5, 1.2, [0.22, 0.36, 0.66]], [5.4, -0.6, 1.2, [0.3, 0.4, 0.6]], [HX - 1, 0, 1.5, [0.6, 0.25, 0.12]], [3.2, -0.5, 1.2, [0.35, 0.3, 0.22]], [-HX + 0.9, 0.5, 1.1, [0.2, 0.45, 0.6]]]);
  for (const x of [-5.5, -1.8, 1.8, 5.5]) { const l = new THREE.PointLight(0xffd2a0, 5.5, 6, 2); l.position.set(x, 2.3, 0.2); scene.add(l); }
  ctx.interactables.push({ id: 'h_home', label: 'Pod 2207 · back to your room', x: -6.2, z: -0.45, r: 1.0 });
  ctx.interactables.push({ id: 'h_pell', label: 'Pod 2209 · the door sticks open', x: -2.35, z: -0.5, r: 1.0 });
  ctx.interactables.push({ id: 'h_ottilie', label: 'Pod 2211 · ajar, a feed jingle', x: 1.36, z: -0.5, r: 0.9 });
  ctx.interactables.push({ id: 'h_tobin', label: 'Pod 2213 · the wellness window', x: 5.3, z: -0.55, r: 0.85 });
  ctx.interactables.push({ id: 'h_lift', label: 'Lift · Rest Clinic 1F', x: HALL_LAYOUT.lift.x, z: HALL_LAYOUT.lift.z, r: 0.95 });
  ctx.interactables.push({ id: 'h_notice', label: 'Notice board', x: 3.2, z: -0.5, r: 0.7 });
  ctx.interactables.push({ id: 'h_roof', label: 'Maintenance · staff only', x: HX - 0.9, z: 0, r: 1.0 });
  ctx.breakables = createBreakables(ctx, []);
  ctx.sites = [['hl_door', 'relay', -6.2, 0.1, 1], ['hl_roof', 'relay', HX - 1, 0, 1]].map(([id, tag, x, z, r]) => ({ id, tag, x, z, r, y: 0, district: 'hall', indoor: true }));
}

export const HALL = {
  id: 'hall', name: 'Lullaby Rest · corridor', batchCell: 32, layout: HALL_LAYOUT, bounds: HALL_LAYOUT.bounds, mirror: false,
  build: buildHall, crowd: { loops: [[[0, 0], [1, 1]]], talk: [], count: 0 }, farCrowd: 0, adCount: 0, adOrigins: [],
  env: (r, tier) => sandboxEnv(r, { ...tier, room: 'capsule' }),
  ambience: venueAmbience([0.05, 0.05, 0.07], { sunI: 0.5, hemiI: 1.1, hemiSky: 0x9a8f80, sat: 1.05, contrast: 1.08, exposure: 1.0 }),
  spawnPoints: (L) => ({ player: [L.spawn.x, L.spawn.z], relay: [L.relay.x, L.relay.z], door: [L.door.x, L.door.z], roof: [L.roof.x, L.roof.z], lift: [L.lift.x, L.lift.z], kiosk: [0, 0], pad: [0, 0] }),
};

// ---------------------------------------------------------------- the Glasshouse
const GX = 6.6, GZ = 4.6, GH = 3.7;
export const GARDEN_LAYOUT = {
  bounds: { x0: -GX + 0.35, x1: GX - 0.35, z0: -GZ + 0.35, z1: GZ - 0.25 },
  spawn: { x: -GX + 1.3, z: GZ - 1.2 }, door: { x: -GX + 0.7, z: GZ - 1.2 },
  kiosk: { x: 0, z: 0 }, pad: { x: 0, z: 0 }, relay: { x: -GX + 1.3, z: GZ - 1.2 },
  cam: { x0: -GX + 2.2, x1: GX - 2.2, z0: -GZ + 1.2, z1: GZ - 2.0 }, anchor: { x: 0, z: 0.2, k: 0.3, kp: 0.6 }, dist: 0.78, distP: 1.0, pitch: -20, pitchP: -12,
  stairs: { x: GX - 0.9, z: -2.55 },
};
// where the Livers stand or sit (x, z, facing yaw, seat height for sitters)
export const GARDEN_SPOTS = {
  beds: { x: 4.35, z: 1.0, yaw: Math.PI / 2 },
  grill: { x: 3.0, z: -2.1, yaw: -0.3 },
  floor: { x: -3.6, z: -2.0, yaw: 0.25 },
  bench: { x: -5.1, z: -0.4, yaw: Math.PI / 2, seat: 0.45 },
  table: { x: 1.0, z: -0.35, yaw: 0, seat: 0.45 },
  // the player's places for each activity
  meal: { x: -0.4, z: 1.3, yaw: Math.PI, seat: 0.45 },
  dance: { x: -2.6, z: -1.3, yaw: -0.6 },
  garden: { x: 3.9, z: 2.4, yaw: Math.PI / 2 },
  stretch: { x: 0.3, z: -3.2, yaw: Math.PI },
};

function buildGarden(ctx) {
  const { batch, M, col, scene } = ctx;
  const L = GARDEN_LAYOUT, S = GARDEN_SPOTS;
  ctx.gather ||= [];
  const sh = venueShell(ctx, {
    RX: GX, RZ: GZ, RH: GH, win: [-GX + 0.25, GX - 0.25, 0.12, GH - 0.15], view: 'stacks', haze: [0.05, 0.07, 0.12], hazeDay: [0.3, 0.36, 0.42], mull: 8,
    wall: ['#9a6a4e', '#7e5440', 'concrete'], floor: ['#7a5638', 0.2], floorRough: 0.55, trim: C(0.32, 0.4, 0.26), base: [0.9, 0.6, 0.3],
    doorZ: L.door.z, exitLabel: 'STAIRS · CORRIDOR', exitId: 'g_exit', exitText: 'Down to the corridor', seed: 31, spillDay: 10, frameC: C(0.16, 0.22, 0.16),
  });
  const wood = sh.wood;
  const fabric = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }); fabric.userData.uber = true;
  const ceramic = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, envMapIntensity: 1.1 }); ceramic.userData.uber = true;
  const R = rng(77);
  const leafy = (x, y, z, n, s, tint = [0.5, 0.85, 0.45], spread = 0.3) => {
    for (let i = 0; i < n; i++) {
      const a = i * 2.39 + R(), r = spread * (0.3 + R() * 0.7), lf = new THREE.SphereGeometry(s * (0.7 + R() * 0.5), 7, 5); lf.scale(1, 0.55, 0.85);
      const k = 0.8 + R() * 0.4;
      batch.put(lf, M.foliage, V(x + Math.cos(a) * r, y + R() * s * 1.6, z + Math.sin(a) * r), a, null, { cast: false, color: C(tint[0] * k, tint[1] * k, tint[2] * k) });
    }
  };
  // quiet-glass: green-bronze mullions on the side walls too, and vines up the brick
  for (let z = -GZ + 0.6; z < GZ - 0.4; z += 1.2) for (const sx of [-1, 1]) {
    if (sx < 0 && Math.abs(z - L.door.z) < 1.1) continue;
    batch.put(box(0.05, GH - 0.3, 0.05), wood, V(sx * (GX - 0.06), GH / 2, z), 0, null, { cast: false, color: C(0.25, 0.32, 0.2) });
    leafy(sx * (GX - 0.18), 0.4 + R() * 1.6, z + 0.3, 6, 0.16, [0.42, 0.75, 0.38], 0.25);
  }
  // raised beds along the east wall: soil, greens, tomatoes and peppers
  for (const [z0, z1] of [[-1.6, 0.4], [1.5, 3.5]]) {
    const bz = (z0 + z1) / 2, bx = GX - 0.85, d = z1 - z0;
    batch.put(box(1.1, 0.55, d), wood, V(bx, 0.275, bz), 0, null, { color: C(0.46, 0.32, 0.2) });
    batch.put(box(0.98, 0.04, d - 0.12), M.soil, V(bx, 0.55, bz), 0, null, { cast: false });
    for (let z = z0 + 0.25; z < z1 - 0.1; z += 0.42) {
      leafy(bx + (R() - 0.5) * 0.4, 0.6, z, 5, 0.13, [0.45, 0.9, 0.4], 0.18);
      for (let k = 0; k < 3; k++) batch.put(new THREE.SphereGeometry(0.035, 6, 4), M.stone, V(bx + (R() - 0.5) * 0.6, 0.72 + R() * 0.25, z + (R() - 0.5) * 0.3), 0, null, { cast: false, color: R() < 0.6 ? C(0.85, 0.12, 0.06) : C(1.0, 0.65, 0.05) });
    }
    col.box(bx, bz, 0.55, d / 2, 0, 'bed');
  }
  // the long table + benches + food
  const tx = 0.3, tz = 0.5, tl = 3.4;
  batch.put(box(tl, 0.06, 1.0), wood, V(tx, 0.76, tz), 0, null, { color: C(0.62, 0.44, 0.28) });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) batch.put(box(0.08, 0.76, 0.08), wood, V(tx + sx * (tl / 2 - 0.15), 0.38, tz + sz * 0.38), 0, null, { cast: false, color: C(0.4, 0.28, 0.18) });
  for (const sz of [-1, 1]) {
    batch.put(box(tl, 0.06, 0.36), wood, V(tx, 0.43, tz + sz * 0.85), 0, null, { color: C(0.56, 0.4, 0.26) });
    for (const sx of [-1, 1]) batch.put(box(0.07, 0.43, 0.3), wood, V(tx + sx * (tl / 2 - 0.2), 0.215, tz + sz * 0.85), 0, null, { cast: false, color: C(0.4, 0.28, 0.18) });
  }
  const runner = [[0.9, 0.3, 0.2], [0.95, 0.75, 0.2], [0.3, 0.6, 0.35]];
  for (let i = 0; i < 7; i++) {
    const x = tx - tl / 2 + 0.35 + i * 0.45, z = tz + (i % 2 ? 0.22 : -0.22);
    batch.put(cyl(0.12, 0.1, 0.025, x, 0.79, z, 14), ceramic, V(0, 0, 0), 0, null, { cast: false, color: C(0.95, 0.93, 0.88) });
    batch.put(new THREE.SphereGeometry(0.06, 7, 5), M.stone, V(x + 0.02, 0.81, z), 0, null, { cast: false, color: C(...runner[i % 3]) });
  }
  batch.put(cyl(0.2, 0.14, 0.12, tx, 0.79, tz, 16), ceramic, V(0, 0, 0), 0, null, { cast: false, color: C(0.82, 0.4, 0.22) });
  leafy(tx, 0.88, tz, 6, 0.07, [0.9, 0.5, 0.2], 0.1);
  for (const dx of [-1.1, 1.2]) { batch.put(cyl(0.035, 0.035, 0.16, tx + dx, 0.79, tz, 8), ceramic, V(0, 0, 0), 0, null, { cast: false, color: C(0.95, 0.92, 0.85) }); batch.put(new THREE.SphereGeometry(0.03, 6, 4), M.warmGlow, V(tx + dx, 0.99, tz), 0, null, { cast: false, color: C(1.6, 0.9, 0.35) }); }
  col.box(tx, tz, tl / 2, 0.5, 0, 'table');
  for (const sz of [-1, 1]) col.box(tx, tz + sz * 0.85, tl / 2, 0.16, 0, 'bench');
  // Bram's grill by the glass: a drum on legs, embers, a pot
  const gx = 3.0, gz = -3.1;
  batch.put(cyl(0.42, 0.38, 0.5, gx, 0.55, gz, 18), M.darkMetal, V(0, 0, 0), 0, null, { color: C(0.18, 0.16, 0.15) });
  for (const a of [0.5, 2.6, 4.7]) batch.put(box(0.04, 0.6, 0.04), M.darkMetal, V(gx + Math.cos(a) * 0.3, 0.3, gz + Math.sin(a) * 0.3), 0, null, { cast: false });
  batch.put(cyl(0.38, 0.38, 0.02, gx, 1.06, gz, 18), M.warmGlow, V(0, 0, 0), 0, null, { cast: false, color: C(1.8, 0.5, 0.12) });
  batch.put(cyl(0.18, 0.16, 0.2, gx + 0.1, 1.08, gz, 14), M.chrome, V(0, 0, 0), 0, null, { cast: false });
  batch.put(box(0.7, 0.05, 0.4), wood, V(gx - 0.8, 0.9, gz), 0, null, { color: C(0.5, 0.36, 0.24) });
  col.circle(gx, gz, 0.5, 'grill'); col.box(gx - 0.8, gz, 0.36, 0.22, 0, 'prep');
  const ember = new THREE.PointLight(0xff7a30, 4, 4.5, 2); ember.position.set(gx, 1.5, gz + 0.3); scene.add(ember);
  const steam = new THREE.Group(); scene.add(steam);
  const steamM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.12, depthWrite: false });
  const puffs = [0, 1, 2, 3].map((i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), steamM); m.userData.p = i / 4; steam.add(m); return m; });
  // the dance floor: a patterned rug, a speaker, a coloured light
  const fx = -3.6, fz = -2.1;
  const rugC = makeCanvas(256, 256), rg = rugC.getContext('2d');
  for (let r = 128; r > 0; r -= 16) { rg.fillStyle = ['#7c3a8c', '#e0507a', '#f2a03c', '#2f8f8a', '#3a4ab0'][(r / 16) % 5]; rg.beginPath(); rg.arc(128, 128, r, 0, 7); rg.fill(); }
  const rug = new THREE.Mesh(new THREE.CircleGeometry(1.5, 40), new THREE.MeshStandardMaterial({ map: canvasTexture(rugC), roughness: 0.95 }));
  rug.rotation.x = -Math.PI / 2; rug.position.set(fx, 0.008, fz); scene.add(rug);
  batch.put(box(0.42, 0.75, 0.36), wood, V(fx - 1.75, 0.375, fz - 0.9), 0.4, null, { color: C(0.12, 0.1, 0.1) });
  for (const y of [0.25, 0.55]) batch.put(cyl(0.12, 0.12, 0.02, 0, 0, 0, 14).rotateX(Math.PI / 2), M.darkMetal, V(fx - 1.68, y, fz - 0.72), 0.4, null, { cast: false });
  col.box(fx - 1.75, fz - 0.9, 0.24, 0.22, 0.4, 'speaker');
  const disco = new THREE.PointLight(0xff4fd8, 3.5, 5, 2); disco.position.set(fx, 2.6, fz); scene.add(disco);
  // Kesh's bench by the west wall, a lemon tree and big pots
  batch.put(box(0.42, 0.45, 1.5), wood, V(S.bench.x - 0.2, 0.225, S.bench.z), 0, null, { color: C(0.5, 0.36, 0.24) });
  col.box(S.bench.x - 0.2, S.bench.z, 0.22, 0.75, 0, 'kbench');
  for (const [x, z, s, kind] of [[-GX + 0.7, -GZ + 0.7, 1, 'lemon'], [GX - 0.7, -GZ + 0.7, 0.9, 'palm'], [-1.5, -GZ + 0.6, 0.6, 'herb'], [1.6, -GZ + 0.6, 0.6, 'herb'], [-GX + 0.7, 1.6, 0.7, 'herb'], [GX - 0.7, GZ - 0.6, 0.8, 'palm']]) {
    batch.put(cyl(0.3 * s, 0.24 * s, 0.5 * s, x, 0, z, 14), ceramic, V(0, 0, 0), 0, null, { color: kind === 'lemon' ? C(0.75, 0.38, 0.22) : C(0.85, 0.82, 0.76) });
    if (kind === 'lemon') {
      batch.put(cyl(0.04, 0.06, 1.2, x, 0.5, z, 8), M.bark, V(0, 0, 0), 0, null, { cast: false });
      leafy(x, 1.55, z, 18, 0.2, [0.4, 0.75, 0.35], 0.45);
      for (let k = 0; k < 9; k++) batch.put(new THREE.SphereGeometry(0.05, 6, 4), M.stone, V(x + (R() - 0.5) * 0.8, 1.5 + R() * 0.6, z + (R() - 0.5) * 0.8), 0, null, { cast: false, color: C(1.0, 0.85, 0.1) });
    } else leafy(x, 0.5 * s, z, kind === 'palm' ? 14 : 8, kind === 'palm' ? 0.26 : 0.12, [0.45, 0.85, 0.4], kind === 'palm' ? 0.45 : 0.2);
    col.circle(x, z, 0.32 * s, 'pot');
  }
  // string lights: catenaries across the roof, warm bulbs
  for (const z of [-2.6, -0.4, 1.8]) {
    cable(ctx, [-GX + 0.1, GH - 0.15, z], [GX - 0.1, GH - 0.15, z + 0.5], 0.55, 0.008, M.darkMetal);
    for (let i = 1; i < 14; i++) {
      const t = i / 14, x = -GX + 0.1 + (GX * 2 - 0.2) * t, y = GH - 0.15 - 0.55 * 4 * t * (1 - t) - 0.06;
      batch.put(new THREE.SphereGeometry(0.045, 6, 4), M.warmGlow, V(x, y, z + 0.5 * t), 0, null, { cast: false, color: i % 4 === 0 ? C(1.6, 0.5, 0.9) : C(1.6, 1.05, 0.5) });
    }
  }
  const warm = new THREE.PointLight(0xffc27a, 7, 8, 2); warm.position.set(tx, 2.6, tz); scene.add(warm);
  const green = new THREE.PointLight(0xffe0a0, 3.5, 6, 2); green.position.set(GX - 1.4, 2.4, 1.0); scene.add(green);
  sh.onNight((n) => { warm.intensity = 5 + n * 4; disco.intensity = 1.5 + n * 3; });
  lightPools(ctx, [[tx, tz, 2.6, [0.6, 0.42, 0.24]], [fx, fz, 1.9, [0.5, 0.18, 0.45]], [gx, gz + 0.4, 1.6, [0.6, 0.25, 0.08]], [GX - 1.2, 1.0, 2.2, [0.35, 0.4, 0.2]], [L.door.x + 0.8, L.door.z, 1.3, [0.2, 0.5, 0.6]]]);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.6), createHoloMaterial(HOLO_ART.sign('THE GLASSHOUSE'), { bright: 2.4, alpha: 0.92, time: ctx.time, tint: [1.2, 1.0, 0.6] }));
  sign.position.set(-GX + 0.06, 2.9, 0.2); sign.rotation.y = Math.PI / 2; scene.add(sign);
  ctx.updaters.push((dt, t) => {
    for (const m of puffs) { const p = (m.userData.p + t * 0.25) % 1; m.position.set(gx + 0.1 + Math.sin(t + m.userData.p * 9) * 0.06, 1.25 + p * 1.1, gz + p * 0.15); m.scale.setScalar(0.6 + p * 1.6); }
    steamM.opacity = 0.1;
    disco.color.setHSL((t * 0.07) % 1, 0.8, 0.6);
  });
  ctx.disposers.push(() => { steamM.dispose(); for (const m of puffs) m.geometry.dispose(); });
  // the back stairs down to the Boiler Room (east wall, by the grill)
  const sz = GARDEN_LAYOUT.stairs.z;
  batch.put(box(0.08, 2.2, 1.1), M.darkMetal, V(GX - 0.04, 1.1, sz), 0, null, { cast: false, color: C(0.2, 0.24, 0.2) });
  batch.put(box(0.06, 2.06, 0.96), M.darkMetal, V(GX - 0.08, 1.03, sz), 0, null, { cast: false, color: C(0.36, 0.28, 0.2) });
  batch.put(box(0.06, 0.1, 0.07), M.gold, V(GX - 0.12, 1.0, sz - 0.35), 0, null, { cast: false });
  const bs = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.26), createHoloMaterial(HOLO_ART.sign('BACK STAIRS ↓'), { bright: 1.8, alpha: 0.85, time: ctx.time, tint: [1.2, 0.8, 0.5] }));
  bs.position.set(GX - 0.1, 2.45, sz); bs.rotation.y = -Math.PI / 2; scene.add(bs);
  ctx.interactables.push({ id: 'g_stairs', label: 'Back stairs · down', x: GX - 0.8, z: sz, r: 0.85 });
  ctx.interactables.push({ id: 'g_meal', label: 'Eat with them · 45 min', x: S.meal.x, z: S.meal.z + 0.6, r: 0.9 });
  ctx.interactables.push({ id: 'g_dance', label: 'Dance with June · 30 min', x: S.dance.x, z: S.dance.z, r: 0.8 });
  ctx.interactables.push({ id: 'g_garden', label: 'Work the beds · 40 min', x: S.garden.x, z: S.garden.z, r: 0.8 });
  ctx.interactables.push({ id: 'g_stretch', label: 'Stretch by the glass · 15 min', x: S.stretch.x, z: S.stretch.z, r: 0.8 });
  ctx.breakables = createBreakables(ctx, []);
  ctx.sites = [['gd_door', 'relay', L.door.x + 0.6, L.door.z, 1.2], ['gd_table', 'interior', tx, tz, 2]].map(([id, tag, x, z, r]) => ({ id, tag, x, z, r, y: 0, district: 'garden', indoor: true }));
}

export const GARDEN = {
  id: 'garden', name: 'The Glasshouse', batchCell: 32, layout: GARDEN_LAYOUT, bounds: GARDEN_LAYOUT.bounds, mirror: false,
  build: buildGarden, crowd: { loops: [[[0, 0], [1, 1]]], talk: [], count: 0 }, farCrowd: 0, adCount: 0, adOrigins: [],
  env: (r, tier) => sandboxEnv(r, { ...tier, room: 'loft' }),
  ambience: venueAmbience([0.05, 0.07, 0.11], { sunI: 0.8, hemiSky: 0xb8a888, hemiGround: 0x4a3a2a, hemiI: 1.05, sat: 1.16, gain: [1.05, 1.0, 0.95] }),
  spawnPoints: (L) => ({ player: [L.spawn.x, L.spawn.z], relay: [L.relay.x, L.relay.z], door: [L.door.x, L.door.z], kiosk: [0, 0], pad: [0, 0] }),
};

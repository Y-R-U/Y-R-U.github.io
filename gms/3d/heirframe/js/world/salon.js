import * as THREE from 'three';
import { box, cyl } from './geo.js';
import { lightPools, cable } from './p4_props.js';
import { createHoloMaterial } from './holo.js';
import { createBreakables } from './breakables.js';
import { sandboxEnv } from './capsule.js';
import { venueFront, venueShell, venueAmbience, neonSign, plateCanvas, ownerPlaque } from './venue.js';
import { COLOURS, DECALS, salonOpenAt } from '../data/salon.js';
import { decalCanvas } from '../actors/livery.js';

// Lacquer (S9): a frame salon off Brightline's west arcade. Turntable under a ring light (the signature), a swatch wall,
// a decal board, the stylist's desk, a window on the boulevard towers with the monorail. Sandbox only.
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const C = (r, g, b) => new THREE.Color(r, g, b);
const RX = 6.4, RZ = 4.4, RH = 3.9;
const HAZE = [0.08, 0.07, 0.14];
export const SALON_DOOR = { x: -24, z: 62 };
export const TURNTABLE = { x: -1.0, z: -0.9, y: 0.2 };

export const SALON_LAYOUT = {
  bounds: { x0: -RX + 0.35, x1: RX - 0.35, z0: -RZ + 0.35, z1: RZ - 0.25 },
  spawn: { x: -RX + 1.4, z: RZ - 1.1 }, door: { x: -RX + 0.7, z: RZ - 1.1 },
  kiosk: { x: 4.2, z: 0.4 }, pad: { x: TURNTABLE.x + 1.8, z: TURNTABLE.z + 1.4 }, relay: { x: -RX + 1.4, z: RZ - 1.1 },
  cam: { x0: -RX + 2.8, x1: RX - 2.8, z0: -RZ + 1.4, z1: RZ - 2.6 }, anchor: { x: 0.0, z: 0.0, k: 0.75, kp: 0.97 }, dist: 1.6, distP: 2.6,
};

export function buildSalonFront(ctx, clock) {
  venueFront(ctx, {
    x: SALON_DOOR.x, z: SALON_DOOR.z, ry: Math.PI / 2, id: 'salon', label: 'Lacquer · frame salon',
    sign: neonSign('Lacquer', 'FRAME SALON · PAINT · DECALS · FACES', [255, 110, 190], [255, 220, 150]),
    plate: plateCanvas('OPEN 10–22', 'PAINT · DECALS'), open: () => salonOpenAt(clock?.()?.minute ?? 720),
    frame: [0.2, 0.12, 0.18], glow: [1.5, 0.45, 1.0], top: [1.6, 1.2, 0.6], pool: [0.7, 0.25, 0.55],
  });
}

function decalBoard() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#1a0f22'); gr.addColorStop(1, '#0a0c18');
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  g.fillStyle = '#ffb0dc'; g.font = 'bold 46px sans-serif'; g.fillText('DECALS', 36, 62);
  g.fillStyle = '#9fe8ff'; g.font = 'italic 24px sans-serif'; g.fillText('cut to fit · any frame · same day', 240, 62);
  const accs = [0x5fe8ff, 0xff4fb4, 0xffa830, 0x9dff4a, 0xa070ff];
  DECALS.slice(0, 10).forEach((d, i) => {
    const x = 40 + (i % 5) * 196, y = 96 + Math.floor(i / 5) * 204;
    g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(x, y, 176, 186);
    g.drawImage(decalCanvas(d.id, { acc: accs[i % 5] }, 256), x + 18, y + 8, 140, 140);
    g.fillStyle = '#e8e2f0'; g.font = '18px sans-serif'; g.fillText(d.name.replace('LINKDAY plate · ', 'LINKDAY '), x + 8, y + 172);
  });
  return c;
}

function buildSalon(ctx) {
  const { batch, M, col, scene } = ctx;
  const L = SALON_LAYOUT;
  ctx.gather ||= [];
  const S = venueShell(ctx, {
    RX, RZ, RH, win: [0.4, 6.0, 0.35, 3.45], view: 'brightline', haze: HAZE, hazeDay: [0.42, 0.52, 0.72],
    wall: ['#e7dde3', '#d6c7d0', 'panel'], floor: ['#c9c2c6', 0.06], floorRough: 0.16, trim: C(0.82, 0.7, 0.74), base: [1.5, 0.4, 1.0],
    doorZ: L.door.z, exitLabel: 'EXIT · BRIGHTLINE', exitId: 'salon_exit', exitText: 'Out to Brightline', seed: 19, spillDay: 11,
  });
  const fabric = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0 }); fabric.userData.uber = true;
  const gloss = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.18, metalness: 0.1, envMapIntensity: 1.3 }); gloss.userData.uber = true;
  const T = TURNTABLE;

  // turntable + ring light: the stand turns (the robot on it is the game's preview frame)
  batch.put(cyl(1.25, 1.3, 0.12, T.x, 0, T.z, 40), gloss, V(0, 0, 0), 0, null, { color: C(0.14, 0.12, 0.16) });
  const rimG = new THREE.TorusGeometry(1.27, 0.025, 6, 64); rimG.rotateX(Math.PI / 2);
  batch.put(rimG, M.warmGlow, V(T.x, 0.12, T.z), 0, null, { cast: false, color: C(1.6, 0.45, 1.1) });
  const stand = new THREE.Group(); stand.position.set(T.x, 0.12, T.z); scene.add(stand);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.02, 0.08, 40), new THREE.MeshStandardMaterial({ color: 0xdedbe2, roughness: 0.12, metalness: 0.3, envMapIntensity: 1.4 }));
  disc.position.y = 0.04; disc.receiveShadow = true; stand.add(disc);
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const d = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.012, 0.18), M.warmGlow); d.position.set(Math.cos(a) * 0.9, 0.085, Math.sin(a) * 0.9); d.rotation.y = -a; stand.add(d); }
  col.circle(T.x, T.z, 1.2, 'turntable');
  const ringG = new THREE.TorusGeometry(1.35, 0.06, 10, 72); ringG.rotateX(Math.PI / 2);
  const ringM = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xfff0f6, emissiveIntensity: 2.4, roughness: 0.4 });
  const ring = new THREE.Mesh(ringG, ringM); ring.position.set(T.x, 3.25, T.z); scene.add(ring);
  const ringHousing = new THREE.TorusGeometry(1.35, 0.1, 8, 72, Math.PI * 2); ringHousing.rotateX(Math.PI / 2);
  batch.put(ringHousing, M.darkMetal, V(T.x, 3.34, T.z), 0, null, { cast: false, color: C(0.85, 0.82, 0.86) });
  for (const a of [0.4, 2.5, 4.6]) cable(ctx, [T.x + Math.cos(a) * 1.35, RH, T.z + Math.sin(a) * 1.35], [T.x + Math.cos(a) * 1.35, 3.38, T.z + Math.sin(a) * 1.35], 0, 0.01, M.darkMetal);
  // spray arms either side of the stand
  for (const sd of [-1, 1]) {
    const ax = T.x + sd * 1.75, az = T.z - 0.5;
    batch.put(cyl(0.16, 0.2, 0.08, ax, 0, az, 14), M.chrome, V(0, 0, 0), 0, null, { cast: false });
    batch.put(cyl(0.05, 0.05, 2.1, ax, 0, az, 8), M.chrome, V(0, 0, 0), 0, null, { cast: false });
    const arm = box(0.07, 0.07, 0.6); arm.rotateY(sd * 0.7);
    batch.put(arm, M.darkMetal, V(ax - sd * 0.18, 1.9, az + 0.2), 0, null, { cast: false, color: C(0.9, 0.88, 0.92) });
    batch.put(cyl(0.05, 0.03, 0.16, 0, 0, 0, 8).rotateX(Math.PI / 2), M.warmGlow, V(ax - sd * 0.36, 1.9, az + 0.42), 0, null, { cast: false, color: C(1.4, 0.4, 0.9) });
    col.circle(ax, az, 0.22, 'arm');
  }

  // swatch wall (west, behind the stand): every salon colour as a lit chip
  const sw0 = -3.9, sw1 = 0.6;
  batch.put(box(0.06, 2.3, sw1 - sw0 + 0.3), M.darkMetal, V(-RX + 0.03, 1.75, (sw0 + sw1) / 2), 0, null, { cast: false, color: C(0.06, 0.05, 0.08) });
  COLOURS.forEach((c, i) => {
    const row = Math.floor(i / 4), k = i % 4;
    for (let j = 0; j < 2; j++) {
      const z = sw0 + 0.25 + (k * 2 + j) * ((sw1 - sw0 - 0.3) / 8), y = 0.95 + row * 0.5;
      const col3 = new THREE.Color(c.hex).multiplyScalar(j ? 0.75 : 1.25);
      batch.put(box(0.03, 0.36, 0.42), M.warmGlow, V(-RX + 0.075, y, z), 0, null, { cast: false, color: col3 });
    }
  });
  batch.put(box(0.05, 0.05, sw1 - sw0 + 0.3), M.warmGlow, V(-RX + 0.08, 2.95, (sw0 + sw1) / 2), 0, null, { cast: false, color: C(1.6, 1.3, 1.4) });

  // decal board + worktop on the back wall, left of the window
  const dec = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.8), createHoloMaterial(decalBoard(), { bright: 1.9, alpha: 0.97, time: ctx.time, tint: [1.0, 1.0, 1.05] }));
  dec.position.set(-3.6, 2.3, -RZ + 0.03); scene.add(dec);
  batch.put(box(3.8, 0.06, 0.7), gloss, V(-3.6, 0.95, -RZ + 0.4), 0, null, { color: C(0.9, 0.88, 0.9) });
  batch.put(box(3.7, 0.9, 0.62), fabric, V(-3.6, 0.46, -RZ + 0.4), 0, null, { color: C(0.2, 0.16, 0.22) });
  batch.put(box(3.7, 0.03, 0.03), M.warmGlow, V(-3.6, 0.92, -RZ + 0.72), 0, null, { cast: false, color: C(1.5, 0.5, 1.0) });
  for (let i = 0; i < 9; i++) batch.put(cyl(0.05, 0.05, 0.22 + (i % 3) * 0.05, -5.2 + i * 0.36, 0.98, -RZ + 0.35, 10), M.warmGlow, V(0, 0, 0), 0, null, { cast: false, color: new THREE.Color(COLOURS[(i * 5) % COLOURS.length].hex).multiplyScalar(0.9) });
  col.box(-3.6, -RZ + 0.4, 1.9, 0.36, 0, 'worktop');

  // the stylist's desk and the neon (east)
  const dx = RX - 1.3, dz = 0.4;
  const deskG = new THREE.CylinderGeometry(1.1, 1.1, 1.0, 28, 1, false, Math.PI, Math.PI);
  batch.put(deskG, gloss, V(dx + 0.4, 0.5, dz), 0, null, { color: C(0.95, 0.92, 0.95) });
  const lipG = new THREE.TorusGeometry(1.1, 0.02, 4, 40, Math.PI); lipG.rotateX(Math.PI / 2); lipG.rotateY(Math.PI);
  batch.put(lipG, M.warmGlow, V(dx + 0.4, 0.98, dz), 0, null, { cast: false, color: C(1.6, 0.5, 1.1) });
  col.box(dx + 0.1, dz, 0.75, 1.1, 0, 'desk');
  ctx.interactables.push({ id: 'salon_desk', label: 'Stylist · book a look', x: dx - 1.2, z: dz, r: 1.5 });
  const neon = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.8), createHoloMaterial(neonSign('Lacquer', 'PAINT · DECALS · FACE PLATES'), { bright: 3.0, alpha: 0.96, time: ctx.time, tint: [1.0, 1.0, 1.1] }));
  neon.position.set(RX - 0.04, 2.75, dz); neon.rotation.y = -Math.PI / 2; scene.add(neon);
  // waiting bench + plants
  batch.put(box(0.6, 0.42, 2.0), fabric, V(RX - 0.55, 0.21, -2.7), 0, null, { color: C(0.62, 0.2, 0.36) });
  batch.put(box(0.18, 0.7, 2.0), fabric, V(RX - 0.18, 0.62, -2.7), 0, null, { color: C(0.62, 0.2, 0.36) });
  col.box(RX - 0.45, -2.7, 0.4, 1.0, 0, 'bench');
  for (const [x, z] of [[RX - 0.55, -RZ + 0.5], [0.0, -RZ + 0.55], [RX - 0.5, RZ - 0.6]]) {
    batch.put(cyl(0.24, 0.2, 0.45, x, 0, z, 14), gloss, V(0, 0, 0), 0, null, { color: C(0.92, 0.9, 0.92) });
    for (let i = 0; i < 11; i++) {
      const a = i * 2.39, r = 0.12 + (i % 4) * 0.08, leaf = new THREE.SphereGeometry(0.22, 8, 6); leaf.scale(1, 0.25, 0.6);
      batch.put(leaf, M.foliage, V(x + Math.cos(a) * r, 0.7 + (i % 5) * 0.2, z + Math.sin(a) * r * 0.7), a, null, { cast: false, color: C(0.5, 0.85, 0.5) });
    }
    col.circle(x, z, 0.3, 'plant');
  }
  ctx.interactables.push({ id: 'salon_stand', label: 'Turntable · style your frame', x: L.pad.x, z: L.pad.z, r: 1.4 });

  const poolMesh = lightPools(ctx, [
    [T.x, T.z, 2.6, [0.75, 0.6, 0.7]], [T.x, T.z, 1.4, [0.5, 0.35, 0.45]],
    [-RX + 1.0, (sw0 + sw1) / 2, 2.2, [0.35, 0.3, 0.4]], [-3.6, -RZ + 1.2, 2.0, [0.5, 0.25, 0.45]],
    [dx - 0.6, dz, 2.0, [0.6, 0.25, 0.45]], [3.2, -RZ + 1.4, 3.2, [0.3, 0.35, 0.55]], [L.door.x + 0.6, L.door.z, 1.4, [0.2, 0.6, 0.8]],
    [RX - 1.0, -2.7, 1.4, [0.4, 0.2, 0.3]],
  ]);
  const key = new THREE.PointLight(0xfff0f6, 11, 7, 2); key.position.set(T.x, 3.0, T.z + 0.4); scene.add(key);
  const pink = new THREE.PointLight(0xff5ab0, 6, 7, 2); pink.position.set(dx - 0.8, 2.4, dz); scene.add(pink);
  S.onNight((n) => { ringM.emissiveIntensity = 2.0 + n * 0.8; key.intensity = 9 + n * 4; });
  ctx.homeLights = { key, pink, spill: S.spill, night: S.night, poolMesh };
  ctx.breakables = createBreakables(ctx, []);
  ctx.turntable = { x: T.x, z: T.z, y: 0.2, stand };
  ctx.updaters.push((dt) => { stand.rotation.y += dt * 0.35; });
  ownerPlaque(ctx, 'salon', RX, RZ);
  ctx.sites = [
    ['sl_stylist', 'interior', dx - 0.25, dz, 0.5], ['sl_bench', 'interior', RX - 0.62, -2.3, 0.5],
    ['sl_browse', 'interior', -RX + 1.0, -2.2, 0.5], ['sl_worktop', 'interior', -4.4, -RZ + 1.05, 0.5],
    ['sl_lounge', 'interior', 0, 0, 3], ['sl_door', 'relay', L.door.x + 0.6, L.door.z, 1.2],
  ].map(([id, tag, x, z, r]) => ({ id, tag, x, z, r, y: 0, district: 'salon', indoor: true }));
}

export const SALON = {
  id: 'salon', name: 'Lacquer', batchCell: 32, layout: SALON_LAYOUT, bounds: SALON_LAYOUT.bounds, mirror: false,
  build: buildSalon, crowd: { loops: [[[0, 0], [1, 1]]], talk: [], count: 0 }, farCrowd: 0, adCount: 0, adOrigins: [],
  env: (r, tier) => sandboxEnv(r, { ...tier, room: 'apartment' }),
  ambience: venueAmbience(HAZE, { sat: 1.12, gain: [1.04, 1.0, 1.02] }),
  spawnPoints: (L) => ({ player: [L.spawn.x, L.spawn.z], kiosk: [L.kiosk.x, L.kiosk.z], pad: [L.pad.x, L.pad.z], relay: [L.relay.x, L.relay.z], door: [L.door.x, L.door.z] }),
};

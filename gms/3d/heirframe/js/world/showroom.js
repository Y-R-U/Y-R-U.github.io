import * as THREE from 'three';
import { box, cyl } from './geo.js';
import { lightPools, cable } from './p4_props.js';
import { createHoloMaterial } from './holo.js';
import { createBreakables } from './breakables.js';
import { sandboxEnv } from './capsule.js';
import { venueFront, venueShell, venueAmbience, neonSign, plateCanvas, ownerPlaque } from './venue.js';
import { showroomOpenAt } from '../data/salon.js';

// Nexus Frames showroom + parts bazaar (S9), Aurum Plaza north-west block. Right half: three frames on lit plinths
// in front of a window over the gold plaza and the statue. Left half: Sal's parts counter. Both open the existing
// Warehouse frames / market tabs, so the economy is the game's own. Sandbox only.
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const C = (r, g, b) => new THREE.Color(r, g, b);
const RX = 7.2, RZ = 4.6, RH = 4.2;
const HAZE = [0.06, 0.05, 0.09];
export const SHOWROOM_DOOR = { x: -22.5, z: -66 };
export const PLINTHS = [[0.9, -2.0, 'brawler'], [3.2, -2.5, 'gunner'], [5.5, -2.0, 'ghost']];

export const SHOWROOM_LAYOUT = {
  bounds: { x0: -RX + 0.35, x1: RX - 0.35, z0: -RZ + 0.35, z1: RZ - 0.25 },
  spawn: { x: -RX + 1.4, z: RZ - 1.1 }, door: { x: -RX + 0.7, z: RZ - 1.1 },
  kiosk: { x: -3.6, z: -0.8 }, pad: { x: 3.2, z: 0.2 }, relay: { x: -RX + 1.4, z: RZ - 1.1 },
  cam: { x0: -RX + 3.0, x1: RX - 3.0, z0: -RZ + 1.4, z1: RZ - 2.6 }, anchor: { x: 0.6, z: -0.4, k: 0.75, kp: 0.97 }, dist: 1.7, distP: 2.75,
};

export function buildShowroomFront(ctx, clock) {
  venueFront(ctx, {
    x: SHOWROOM_DOOR.x, z: SHOWROOM_DOOR.z, id: 'showroom', label: 'Nexus Frames · showroom & parts',
    sign: neonSign('Nexus Frames', 'SHOWROOM · PARTS BAZAAR', [120, 220, 255], [255, 210, 120]),
    plate: plateCanvas('OPEN 08–20', 'FRAMES · PARTS'), open: () => showroomOpenAt(clock?.()?.minute ?? 720),
    frame: [0.1, 0.12, 0.16], glow: [0.4, 1.2, 1.6], top: [1.6, 1.2, 0.5], pool: [0.25, 0.5, 0.7], signW: 4.4,
  });
}

function stockBoard() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#08142a'); gr.addColorStop(1, '#050a14');
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  g.fillStyle = '#ffd98a'; g.font = 'bold 60px sans-serif'; g.fillText('PARTS BAZAAR', 40, 80);
  g.fillStyle = '#8fe8ff'; g.font = 'italic 28px sans-serif'; g.fillText("Sal's stock · new every shift · supplies", 40, 124);
  const rows = [['CHASSIS', '#c8d4e0'], ['CORES', '#ffb84a'], ['WEAPONS', '#ff6a6a'], ['OPTICS', '#7fe0ff'], ['MOBILITY', '#9dff6a'], ['CHIPS', '#c08aff']];
  rows.forEach(([t, col], i) => {
    const x = 40 + (i % 3) * 320, y = 190 + Math.floor(i / 3) * 150;
    g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillRect(x, y, 300, 128);
    g.fillStyle = col; g.fillRect(x, y, 8, 128);
    g.font = 'bold 34px sans-serif'; g.fillText(t, x + 26, y + 52);
    g.fillStyle = '#9fb3c8'; g.font = '22px sans-serif'; g.fillText('Standard → Prototype', x + 26, y + 92);
  });
  return c;
}

function buildShowroom(ctx) {
  const { batch, M, col, scene } = ctx;
  const L = SHOWROOM_LAYOUT;
  ctx.gather ||= [];
  const S = venueShell(ctx, {
    RX, RZ, RH, win: [-0.6, 6.8, 0.3, 3.9], view: 'aurum', haze: HAZE, hazeDay: [0.62, 0.68, 0.78], mull: 6, lux: true,
    wall: ['#22262f', '#3a3426', 'lux'], floor: ['marble'], floorRough: 0.12, trim: C(0.95, 0.72, 0.36), base: [0.4, 1.1, 1.6],
    doorZ: L.door.z, exitLabel: 'EXIT · AURUM PLAZA', exitId: 'showroom_exit', exitText: 'Out to Aurum Plaza', seed: 23, spillDay: 14,
  });
  const gloss = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.16, metalness: 0.2, envMapIntensity: 1.4 }); gloss.userData.uber = true;
  const fabric = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0 }); fabric.userData.uber = true;

  // plinths with spot cones (the signature): frames stand in front of the window over the gold plaza
  const coneM = new THREE.MeshBasicMaterial({ color: C(0.55, 0.62, 0.75), transparent: true, opacity: 0.09, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const spots = [];
  for (const [x, z] of PLINTHS) {
    batch.put(cyl(0.72, 0.8, 0.32, x, 0, z, 36), gloss, V(0, 0, 0), 0, null, { color: C(0.1, 0.1, 0.12) });
    batch.put(cyl(0.74, 0.74, 0.03, x, 0.32, z, 36), M.gold, V(0, 0, 0), 0, null, { cast: false });
    const rim = new THREE.TorusGeometry(0.79, 0.018, 6, 48); rim.rotateX(Math.PI / 2);
    batch.put(rim, M.warmGlow, V(x, 0.1, z), 0, null, { cast: false, color: C(0.4, 1.2, 1.7) });
    col.circle(x, z, 0.78, 'plinth');
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.85, RH - 0.5, 24, 1, true), coneM);
    cone.position.set(x, (RH - 0.5) / 2 + 0.3, z); scene.add(cone); spots.push(cone);
    batch.put(cyl(0.14, 0.1, 0.22, x, RH - 0.42, z, 12), M.darkMetal, V(0, 0, 0), 0, null, { cast: false, color: C(0.15, 0.15, 0.17) });
    batch.put(cyl(0.1, 0.1, 0.02, x, RH - 0.44, z, 12), M.warmGlow, V(0, 0, 0), 0, null, { cast: false, color: C(1.6, 1.5, 1.3) });
  }
  ctx.interactables.push({ id: 'showroom_frames', label: 'Showroom · frames & Mk upgrades', x: L.pad.x, z: L.pad.z, r: 1.8 });
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.9), createHoloMaterial(neonSign('Nexus Frames', 'OWN YOUR FRAME · MK I–VI'), { bright: 2.6, alpha: 0.95, time: ctx.time, tint: [0.95, 1.0, 1.1] }));
  logo.position.set(3.2, RH - 0.25, -1.0); scene.add(logo);
  for (const sx of [-1.4, 1.4]) cable(ctx, [3.2 + sx, RH, -1.0], [3.2 + sx, RH - 0.05, -1.0], 0, 0.01, M.darkMetal);

  // parts bazaar: counter + lit shelving on the west half
  const cx = -3.8, cz = -1.3;
  batch.put(box(3.4, 1.0, 0.7), gloss, V(cx, 0.5, cz), 0, null, { color: C(0.16, 0.14, 0.12) });
  batch.put(box(3.5, 0.06, 0.82), M.stone, V(cx, 1.03, cz), 0, null, { cast: false, color: C(0.9, 0.86, 0.78) });
  batch.put(box(3.4, 0.04, 0.04), M.warmGlow, V(cx, 0.96, cz + 0.37), 0, null, { cast: false, color: C(1.6, 1.1, 0.5) });
  for (let i = 0; i < 4; i++) batch.put(box(0.03, 0.82, 0.02), M.gold, V(cx - 1.5 + i, 0.5, cz + 0.37), 0, null, { cast: false });
  col.box(cx, cz, 1.75, 0.38, 0, 'counter');
  ctx.interactables.push({ id: 'bazaar', label: 'Parts bazaar · Sal\'s stock', x: cx + 0.2, z: cz + 1.3, r: 1.6 });
  const RAR = [C(0.75, 0.8, 0.85), C(0.3, 1.2, 0.5), C(0.3, 0.8, 1.6), C(1.2, 0.4, 1.6), C(1.7, 1.0, 0.3)];
  const shelfX0 = -RX + 0.3, shelfX1 = -1.2;
  for (const [y, k0] of [[1.15, 0], [1.65, 1], [2.15, 2]]) {
    batch.put(box(shelfX1 - shelfX0, 0.04, 0.38), M.darkMetal, V((shelfX0 + shelfX1) / 2, y, -RZ + 0.22), 0, null, { cast: false, color: C(0.2, 0.18, 0.15) });
    batch.put(box(shelfX1 - shelfX0, 0.02, 0.02), M.warmGlow, V((shelfX0 + shelfX1) / 2, y - 0.03, -RZ + 0.41), 0, null, { cast: false, color: C(1.1, 0.8, 0.45) });
    let k = k0;
    for (let x = shelfX0 + 0.25; x < shelfX1 - 0.15; x += 0.42) {
      const c = RAR[k % RAR.length], kind = k % 3;
      const g = kind === 0 ? box(0.24, 0.16, 0.2) : kind === 1 ? cyl(0.08, 0.08, 0.24, 0, 0, 0, 10) : new THREE.OctahedronGeometry(0.11);
      batch.put(g, M.darkMetal, V(x, y + (kind === 1 ? 0.02 : kind === 2 ? 0.14 : 0.1), -RZ + 0.22), k * 0.7, null, { cast: false, color: C(0.5, 0.52, 0.56) });
      batch.put(box(0.2, 0.012, 0.012), M.warmGlow, V(x, y + 0.025, -RZ + 0.36), 0, null, { cast: false, color: c });
      k++;
    }
  }
  const board = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.7), createHoloMaterial(stockBoard(), { bright: 2.0, alpha: 0.96, time: ctx.time }));
  board.position.set(-RX + 0.04, 2.0, 0.9); board.rotation.y = Math.PI / 2; scene.add(board);
  // seating for the browsing crowd
  batch.put(box(2.2, 0.42, 0.7), fabric, V(-1.0, 0.21, 2.2), 0, null, { color: C(0.12, 0.2, 0.28) });
  col.box(-1.0, 2.2, 1.1, 0.35, 0, 'sofa');
  for (const [x, z] of [[RX - 0.5, RZ - 0.6], [-RX + 0.6, -RZ + 0.6]]) {
    batch.put(cyl(0.26, 0.22, 0.5, x, 0, z, 14), M.gold, V(0, 0, 0), 0, null, { cast: false });
    for (let i = 0; i < 11; i++) {
      const a = i * 2.39, r = 0.12 + (i % 4) * 0.08, leaf = new THREE.SphereGeometry(0.22, 8, 6); leaf.scale(1, 0.25, 0.6);
      batch.put(leaf, M.foliage, V(x + Math.cos(a) * r, 0.75 + (i % 5) * 0.2, z + Math.sin(a) * r * 0.7), a, null, { cast: false, color: C(0.5, 0.85, 0.5) });
    }
    col.circle(x, z, 0.3, 'plant');
  }

  const poolMesh = lightPools(ctx, [
    ...PLINTHS.map(([x, z]) => [x, z, 1.5, [0.55, 0.55, 0.5]]), [3.2, -1.2, 3.6, [0.25, 0.3, 0.4]],
    [cx, cz + 0.7, 2.4, [0.6, 0.42, 0.22]], [-4.2, -RZ + 0.8, 2.6, [0.5, 0.35, 0.18]], [L.door.x + 0.6, L.door.z, 1.4, [0.2, 0.6, 0.8]], [-1.0, 2.2, 2.0, [0.2, 0.25, 0.35]],
  ]);
  const spot = new THREE.PointLight(0xfff2dc, 12, 9, 2); spot.position.set(3.2, 3.4, -1.4); scene.add(spot);
  const warm = new THREE.PointLight(0xffb060, 8, 7, 2); warm.position.set(cx, 2.6, cz + 0.6); scene.add(warm);
  S.onNight((n) => { coneM.opacity = 0.05 + n * 0.07; spot.intensity = 10 + n * 4; });
  ctx.homeLights = { spot, warm, spill: S.spill, night: S.night, poolMesh };
  ctx.breakables = createBreakables(ctx, []);
  ownerPlaque(ctx, 'showroom', RX, RZ);
  ctx.sites = [
    ['sr_clerk', 'interior', cx + 0.2, cz - 0.75, 0.5], ['sr_browse', 'interior', 2.1, -0.4, 0.5], ['sr_sofa', 'interior', -1.4, 2.25, 0.5],
    ...PLINTHS.map(([x, z, k]) => ['sr_plinth_' + k, 'interior', x, z, 0.5]),
    ['sr_lounge', 'interior', 0, 0, 3], ['sr_door', 'relay', L.door.x + 0.6, L.door.z, 1.2],
  ].map(([id, tag, x, z, r]) => ({ id, tag, x, z, r, y: 0, district: 'showroom', indoor: true }));
}

export const SHOWROOM = {
  id: 'showroom', name: 'Nexus Frames', batchCell: 32, layout: SHOWROOM_LAYOUT, bounds: SHOWROOM_LAYOUT.bounds, mirror: false,
  build: buildShowroom, crowd: { loops: [[[0, 0], [1, 1]]], talk: [], count: 0 }, farCrowd: 0, adCount: 0, adOrigins: [],
  env: (r, tier) => sandboxEnv(r, { ...tier, room: 'penthouse' }),
  ambience: venueAmbience(HAZE, { hemiSky: 0x9aa0b8, hemiGround: 0x5a4a36, sat: 1.12 }),
  spawnPoints: (L) => ({ player: [L.spawn.x, L.spawn.z], kiosk: [L.kiosk.x, L.kiosk.z], pad: [L.pad.x, L.pad.z], relay: [L.relay.x, L.relay.z], door: [L.door.x, L.door.z] }),
};

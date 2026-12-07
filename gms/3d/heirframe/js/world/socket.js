import * as THREE from 'three';
import { box, cyl } from './geo.js';
import { makeCanvas, canvasTexture } from './textures.js';
import { lightPools, cable } from './p4_props.js';
import { HOLO_ART, createHoloMaterial, faceCamera } from './holo.js';
import { createBreakables } from './breakables.js';
import { buildView, glassMaterial, wallSegs, wallCanvas, floorCanvas, addPlane, nightOf, sandboxEnv } from './capsule.js';
import { FEEDS, socketOpenAt } from '../data/socket.js';
import { HOME } from './home.js';
import { ownerPlaque } from './venue.js';

// The Socket (docs/SANDBOX.md §7, S5): a charging lounge forty floors over Aurum. Cutaway room like capsule.js,
// window view from buildView (glass towers + monorail) tied to the sandbox clock. Sandbox only.
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const C = (r, g, b) => new THREE.Color(r, g, b);
const RX = 6.6, RZ = 4.2, RH = 3.6, WIN = [-2.5, 6.0, 0.3, 3.3];
const SPEC = { RX, RZ, view: 'brightline', rain: 0, haze: [0.07, 0.08, 0.18], hazeDay: [0.42, 0.5, 0.7] };
export const SOCKET_DOOR = { x: 20, z: -66 };
export const BOOTHS = [-2.7, -0.55, 1.6];

export const SOCKET_LAYOUT = {
  bounds: { x0: -RX + 0.35, x1: RX - 0.35, z0: -RZ + 0.35, z1: RZ - 0.25 },
  spawn: { x: -RX + 1.4, z: RZ - 1.1 }, door: { x: -RX + 0.7, z: RZ - 1.1 },
  kiosk: { x: -4.6, z: -1.2 }, pad: { x: RX - 1.6, z: BOOTHS[1] }, relay: { x: -RX + 1.4, z: RZ - 1.1 },
  cam: { x0: -RX + 2.8, x1: RX - 2.8, z0: -RZ + 1.4, z1: RZ - 2.6 }, anchor: { x: 0.3, z: 0.0, k: 0.75, kp: 0.97 }, dist: 1.6, distP: 2.55,
};

function neonCanvas() {
  const c = makeCanvas(1024, 256), g = c.getContext('2d');
  g.fillStyle = '#0c0410'; g.fillRect(0, 0, 1024, 256);
  g.textAlign = 'center'; g.lineJoin = 'round';
  g.font = 'italic bold 150px sans-serif';
  for (const [w, a] of [[30, 0.16], [16, 0.38], [7, 1]]) { g.strokeStyle = `rgba(90,230,255,${a})`; g.lineWidth = w; g.strokeText('Socket', 600, 186); }
  g.strokeStyle = '#e6fbff'; g.lineWidth = 3; g.strokeText('Socket', 600, 186);
  g.font = 'bold 54px sans-serif';
  for (const [w, a] of [[16, 0.2], [6, 0.5], [2, 1]]) { g.strokeStyle = `rgba(255,80,170,${a})`; g.lineWidth = w; g.strokeText('the', 210, 96); }
  // plug glyph
  g.strokeStyle = 'rgba(255,90,180,0.9)'; g.lineWidth = 8;
  g.beginPath(); g.roundRect(120, 128, 120, 86, 18); g.stroke();
  g.beginPath(); g.moveTo(150, 128); g.lineTo(150, 102); g.moveTo(210, 128); g.lineTo(210, 102); g.moveTo(180, 214); g.lineTo(180, 244); g.stroke();
  return c;
}

function menuCanvas() {
  const c = makeCanvas(512, 640), g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 640); gr.addColorStop(0, '#120a22'); gr.addColorStop(1, '#06101e');
  g.fillStyle = gr; g.fillRect(0, 0, 512, 640);
  g.fillStyle = '#8fe8ff'; g.font = 'bold 44px sans-serif'; g.fillText('TASTE-FEEDS', 34, 70);
  g.fillStyle = '#ff7ac0'; g.font = 'italic 22px sans-serif'; g.fillText('sent down the Link, served warm', 36, 104);
  FEEDS.forEach((f, i) => {
    const y = 170 + i * 76;
    g.fillStyle = f.color; g.beginPath(); g.arc(48, y - 10, 11, 0, 7); g.fill();
    g.fillStyle = '#f2ecff'; g.font = 'bold 29px sans-serif'; g.fillText(f.name, 72, y);
    g.fillStyle = '#9fb3c8'; g.font = '20px sans-serif'; g.fillText(f.tag, 72, y + 28);
  });
  g.strokeStyle = 'rgba(143,232,255,.5)'; g.lineWidth = 4; g.strokeRect(12, 12, 488, 616);
  return c;
}

function plateCanvas(text, sub) {
  const c = makeCanvas(512, 192), g = c.getContext('2d');
  g.fillStyle = '#05080f'; g.fillRect(0, 0, 512, 192);
  g.fillStyle = '#ffd98a'; g.font = 'bold 56px sans-serif'; g.textAlign = 'center'; g.fillText(text, 256, 84);
  g.fillStyle = '#8fe8ff'; g.font = '34px sans-serif'; g.fillText(sub, 256, 146);
  return c;
}

// sliding glass door pair; returns an updater driven by distance to the player
export function slidingDoor(ctx, { x, y = 0, z, w = 1.5, h = 2.5, ry = 0, tint = [0.35, 0.85, 1.2], open = () => true }) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; ctx.scene.add(g);
  const glass = new THREE.MeshStandardMaterial({ color: 0x10202c, roughness: 0.12, metalness: 0.6, transparent: true, opacity: 0.78, envMapIntensity: 1.4 });
  const edge = new THREE.MeshBasicMaterial({ color: C(...tint) });
  const pg = new THREE.BoxGeometry(w / 2, h, 0.05), eg = new THREE.BoxGeometry(0.03, h, 0.06);
  const panels = [-1, 1].map((s) => {
    const p = new THREE.Group();
    const m = new THREE.Mesh(pg, glass); p.add(m);
    const e = new THREE.Mesh(eg, edge); e.position.x = -s * (w / 4 - 0.02); p.add(e);
    p.position.set(s * w / 4, h / 2, 0); g.add(p);
    return { p, s };
  });
  let k = 0;
  return (dt, near) => {
    const want = near && open() ? 1 : 0;
    k += (want - k) * Math.min(1, dt * 7);
    for (const { p, s } of panels) p.position.x = s * (w / 4 + k * w * 0.46);
  };
}

// Aurum street front: lit sign, sliding doors, hours plate. Called from buildAurum in sandbox only.
export function buildSocketFront(ctx, clock) {
  const { batch, M, scene, interactables } = ctx;
  const { x, z } = SOCKET_DOOR, zf = z + 0.06;
  batch.put(box(3.2, 3.3, 0.3), M.darkMetal, V(x, 1.65, zf + 0.1), 0, null, { cast: false, color: C(0.16, 0.12, 0.2) });
  batch.put(box(2.0, 2.7, 0.06), M.warmGlow, V(x, 1.35, zf + 0.22), 0, null, { cast: false, color: C(0.22, 0.06, 0.2) });
  for (const sx of [-1, 1]) batch.put(box(0.08, 2.8, 0.1), M.warmGlow, V(x + sx * 1.05, 1.4, zf + 0.28), 0, null, { cast: false, color: C(0.3, 1.1, 1.5) });
  batch.put(box(2.18, 0.08, 0.1), M.warmGlow, V(x, 2.82, zf + 0.28), 0, null, { cast: false, color: C(1.6, 0.35, 0.9) });
  const tick = slidingDoor(ctx, { x, z: zf + 0.3, w: 1.9, h: 2.7, open: () => socketOpenAt(clock?.()?.minute ?? 1200) });
  const neonM = createHoloMaterial(neonCanvas(), { bright: 3.4, alpha: 0.97, time: ctx.time, tint: [1.0, 1.0, 1.1] });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 1.0), neonM);
  sign.position.set(x, 3.3, zf + 2.6); scene.add(sign); faceCamera(ctx, sign);
  ctx.updaters.push((dt, t) => { sign.position.y = 3.3 + Math.sin(t * 1.3) * 0.05; });
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.34), createHoloMaterial(plateCanvas('OPEN 16–04', 'CHARGE · FEEDS'), { bright: 2.2, alpha: 0.95, time: ctx.time }));
  plate.position.set(x + 1.75, 1.6, zf + 0.3); scene.add(plate);
  const ring = ctx.makePadRing(1.2, [1.0, 0.4, 0.8], true); ring.position.set(x, 0.03, z + 1.6); scene.add(ring);
  lightPools(ctx, [[x, z + 1.6, 3.2, [0.6, 0.25, 0.7]], [x, z + 0.8, 2.0, [0.2, 0.6, 0.9]]]);
  interactables.push({ id: 'socket', label: 'The Socket · lounge', x, z: z + 1.6, r: 2.2 });
  let ct = 0, isOpen = true;
  ctx.updaters.push((dt) => {
    const f = ctx.focus, near = f && Math.hypot(f.x - x, f.z - (z + 1.6)) < 3.6;
    tick(dt, near);
    if ((ct -= dt) > 0) return;
    ct = 1;
    const o = socketOpenAt(clock?.()?.minute ?? 1200);
    if (o !== isOpen) { isOpen = o; neonM.uniforms.uBright.value = o ? 3.4 : 0.55; }
  });
}

export function socketAmbience() {
  return {
    interior: true, background: new THREE.Color(...SPEC.haze).getHex(), sunDir: [0.25, 0.85, -0.6],
    sun: [0.75, 0.7, 0.95], sunI: 0.55, hemiSky: 0x8a7ab8, hemiGround: 0x5a3a36, hemiI: 0.95,
    fog: SPEC.haze, fogDensity: 0.002, env: 0.8, exposure: 1.0,
    gain: [1.04, 0.99, 1.0], lift: [0.012, 0.006, 0.016], sat: 1.16, contrast: 1.1,
  };
}

function buildSocket(ctx) {
  const { batch, M, col, scene } = ctx;
  const L = SOCKET_LAYOUT, clock = HOME.sandbox?.clock;
  const night = { value: nightOf(clock?.()?.minute ?? 1260) };
  ctx.gather ||= [];
  const fabric = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0 }); fabric.userData.uber = true;
  const wood = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45, metalness: 0 }); wood.userData.uber = true;
  const shell = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.2, side: THREE.DoubleSide, envMapIntensity: 1.2 });
  const [w0, w1, wy0, wy1] = WIN;

  const floorTex = canvasTexture(floorCanvas(['#4a3024', 0.2], 61)); floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(RX * 2 / 2.4, RZ * 2 / 2.4);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(RX * 2, RZ * 2), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.28, metalness: 0.05, envMapIntensity: 1.1 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  batch.put(box(RX * 2 + 0.5, 0.5, RZ * 2 + 0.25), M.darkMetal, V(0, -0.26, -0.12), 0, null, { cast: false, color: C(0.08, 0.07, 0.1) });
  batch.put(box(RX * 2 + 0.5, 0.06, 0.06), M.warmGlow, V(0, -0.04, RZ + 0.02), 0, null, { cast: false, color: C(1.4, 0.3, 0.9) });

  const wallTex = canvasTexture(wallCanvas(['#3b2a44', '#2a1d33', 'panel'], 9)); wallTex.wrapS = wallTex.wrapT = THREE.RepeatWrapping;
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.7, metalness: 0.05, envMapIntensity: 0.7 });
  const panel = (len, h, uOff, vOff) => { const g = new THREE.PlaneGeometry(len, h); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uOff + uv.getX(i) * len) / 1.8, (vOff + uv.getY(i) * h) / 1.8); return g; };
  const T = 0.22, doorZ = L.door.z, doorW = 1.5, doorH = 2.5;
  const walls = [
    { axis: 'x', at: -RZ, a0: -RX, a1: RX, holes: [[w0, w1, wy0, wy1]] },
    { axis: 'z', at: -RX, a0: -RZ, a1: RZ, holes: [[doorZ - doorW / 2, doorZ + doorW / 2, 0, doorH]] },
    { axis: 'z', at: RX, a0: -RZ, a1: RZ, holes: [] },
  ];
  const trim = C(0.55, 0.42, 0.24);
  for (const w of walls) {
    for (const [a, b, y0, y1] of wallSegs(w.a0, w.a1, 0, RH, w.holes)) {
      const g = panel(b - a, y1 - y0, a, y0), cx = (a + b) / 2, cy = (y0 + y1) / 2;
      if (w.axis === 'x') g.translate(cx, cy, w.at);
      else { g.rotateY(w.at < 0 ? Math.PI / 2 : -Math.PI / 2); g.translate(w.at, cy, cx); }
      const m = new THREE.Mesh(g, wallMat); m.receiveShadow = true; scene.add(m);
      const sh = w.axis === 'x' ? box(b - a, y1 - y0, T, cx, cy, w.at - T / 2 - 0.005) : box(T, y1 - y0, b - a, w.at + Math.sign(w.at) * (T / 2 + 0.005), cy, cx);
      batch.add(sh, M.stone, { cast: false, color: C(0.08, 0.07, 0.1) });
    }
    const capLen = w.a1 - w.a0 + T * 2, cap = w.axis === 'x' ? box(capLen, 0.08, T + 0.04, 0, RH + 0.04, w.at - T / 2) : box(T + 0.04, 0.08, capLen - T, w.at + Math.sign(w.at) * T / 2, RH + 0.04, (w.a0 + w.a1) / 2 - T / 2);
    batch.add(cap, wood, { cast: false, color: trim });
    const base = w.axis === 'x' ? box(w.a1 - w.a0, 0.1, 0.04, 0, 0.05, w.at + 0.02) : box(0.04, 0.1, w.a1 - w.a0, w.at - Math.sign(w.at) * 0.02, 0.05, 0);
    batch.add(base, M.warmGlow, { cast: false, color: C(0.9, 0.25, 0.7) });
  }

  // the window
  const ww = w1 - w0, wc = (w0 + w1) / 2, wh = wy1 - wy0, wyc = (wy0 + wy1) / 2;
  for (const x of [w0, w1]) batch.put(box(0.12, wh + 0.1, T + 0.06), M.darkMetal, V(x, wyc, -RZ - T / 2), 0, null, { cast: false, color: C(0.12, 0.1, 0.12) });
  batch.put(box(ww + 0.2, 0.1, T + 0.06), M.darkMetal, V(wc, wy1, -RZ - T / 2), 0, null, { cast: false, color: C(0.12, 0.1, 0.12) });
  batch.put(box(ww + 0.3, 0.08, T + 0.36), wood, V(wc, wy0 - 0.03, -RZ + 0.05), 0, null, { cast: false, color: trim });
  for (let i = 1; i < 4; i++) batch.put(box(0.05, wh, 0.06), M.darkMetal, V(w0 + ww * i / 4, wyc, -RZ - 0.04), 0, null, { cast: false, color: C(0.12, 0.1, 0.12) });
  const glass = addPlane(ctx, glassMaterial(ctx, 0, night), ww, wh, wc, wyc, -RZ - 0.06);
  glass.renderOrder = 2;
  const movers = buildView(ctx, SPEC, night);

  // bar: counter facing the room, backbar of glowing bottles, the neon sign above
  const bx0 = -RX + 0.3, bx1 = w0 - 0.35, bcx = (bx0 + bx1) / 2, blen = bx1 - bx0, bz = -RZ + 1.75;
  batch.put(box(blen, 1.0, 0.6), wood, V(bcx, 0.5, bz), 0, null, { color: C(0.2, 0.12, 0.1) });
  batch.put(box(blen + 0.12, 0.06, 0.76), M.stone, V(bcx, 1.03, bz), 0, null, { cast: false, color: C(0.85, 0.8, 0.74) });
  batch.put(box(blen, 0.04, 0.04), M.warmGlow, V(bcx, 0.96, bz + 0.31), 0, null, { cast: false, color: C(1.5, 0.75, 0.35) });
  batch.put(box(blen, 0.04, 0.04), M.warmGlow, V(bcx, 0.08, bz + 0.31), 0, null, { cast: false, color: C(1.3, 0.25, 0.9) });
  for (let i = 0; i < 5; i++) batch.put(box(0.03, 0.82, 0.02), M.gold, V(bx0 + 0.2 + i * (blen - 0.4) / 4, 0.5, bz + 0.31), 0, null, { cast: false });
  col.box(bcx, bz, blen / 2, 0.32, 0, 'bar');
  const bottleCols = [C(1.6, 0.6, 0.2), C(0.3, 1.2, 1.6), C(1.5, 0.3, 0.8), C(0.6, 1.5, 0.4), C(1.6, 1.2, 0.4)];
  let k = 0;
  for (const y of [1.25, 1.7, 2.15]) {
    batch.put(box(blen, 0.04, 0.3), wood, V(bcx, y, -RZ + 0.17), 0, null, { cast: false, color: trim });
    batch.put(box(blen, 0.02, 0.02), M.warmGlow, V(bcx, y - 0.03, -RZ + 0.31), 0, null, { cast: false, color: C(1.0, 0.65, 0.35) });
    for (let x = bx0 + 0.15; x < bx1 - 0.1; x += 0.17 + (k % 3) * 0.04) {
      const h = 0.2 + (k * 37 % 10) / 50;
      batch.put(cyl(0.045, 0.05, h, 0, 0, 0, 8), M.warmGlow, V(x, y + 0.02, -RZ + 0.17), 0, null, { cast: false, color: bottleCols[k % 5].clone().multiplyScalar(0.55) });
      k++;
    }
  }
  const neon = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 0.68), createHoloMaterial(neonCanvas(), { bright: 3.2, alpha: 0.96, time: ctx.time, tint: [1.0, 1.0, 1.1] }));
  neon.position.set(bcx, 2.95, -RZ + 0.04); scene.add(neon);
  const menu = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.25), createHoloMaterial(menuCanvas(), { bright: 2.3, alpha: 0.97, time: ctx.time, tint: [0.95, 1.0, 1.1] }));
  menu.position.set(-RX + 0.03, 1.75, -0.6); menu.rotation.y = Math.PI / 2; scene.add(menu);
  batch.put(box(0.04, 1.33, 1.08), M.darkMetal, V(-RX + 0.01, 1.75, -0.6), 0, null, { cast: false });
  for (const x of [bx0 + 0.6, bcx, bx1 - 0.6]) {
    cable(ctx, [x, RH, bz - 0.1], [x, 2.3, bz - 0.1], 0, 0.01, M.darkMetal);
    batch.put(new THREE.ConeGeometry(0.16, 0.2, 14, 1, true), M.darkMetal, V(x, 2.25, bz - 0.1), 0, null, { cast: false, color: C(0.6, 0.45, 0.2) });
    batch.put(new THREE.SphereGeometry(0.07, 8, 6), M.warmGlow, V(x, 2.15, bz - 0.1), 0, null, { cast: false, color: C(1.6, 1.0, 0.5) });
  }
  const stools = [];
  for (let i = 0; i < 4; i++) {
    const x = bx0 + 0.55 + i * (blen - 1.1) / 3, z = bz + 0.72;
    batch.put(cyl(0.03, 0.03, 0.68, x, 0, z, 6), M.chrome, V(0, 0, 0), 0, null, { cast: false });
    batch.put(cyl(0.2, 0.2, 0.02, x, 0, z, 14), M.chrome, V(0, 0, 0), 0, null, { cast: false });
    batch.put(cyl(0.21, 0.19, 0.08, x, 0.68, z, 14), fabric, V(0, 0, 0), 0, null, { cast: false, color: C(0.55, 0.12, 0.2) });
    stools.push([x, z]);
  }
  ctx.interactables.push({ id: 'bar', label: 'Bar · taste-feeds', x: bcx, z: bz + 1.35, r: 1.7 });

  // charging booths on the east wall
  const boothCol = [C(0.4, 1.2, 1.7), C(1.5, 0.35, 1.1), C(0.5, 1.5, 0.7)];
  BOOTHS.forEach((z, i) => {
    const x = RX - 0.7;
    const sh = new THREE.CylinderGeometry(0.9, 0.9, 2.3, 22, 1, true, 0, Math.PI);
    batch.put(sh, shell, V(x, 1.15, z), 0, null, { color: C(0.34, 0.24, 0.4) });
    batch.put(box(0.62, 0.42, 1.5), fabric, V(x + 0.18, 0.21, z), 0, null, { color: C(0.12, 0.28, 0.34) });
    batch.put(box(0.18, 0.75, 1.5), fabric, V(x + 0.55, 0.75, z), 0, null, { color: C(0.12, 0.28, 0.34) });
    const halo = new THREE.TorusGeometry(0.5, 0.03, 6, 36); halo.rotateX(Math.PI / 2);
    batch.put(halo, M.warmGlow, V(x - 0.05, 2.28, z), 0, null, { cast: false, color: boothCol[i] });
    for (const s of [-1, 1]) batch.put(box(0.05, 2.2, 0.05), M.warmGlow, V(x, 1.15, z + s * 0.88), 0, null, { cast: false, color: boothCol[i].clone().multiplyScalar(0.7) });
    batch.put(box(0.04, 0.5, 0.06), M.warmGlow, V(RX - 0.03, 1.4, z + 0.5), 0, null, { cast: false, color: C(0.4, 1.6, 0.6) });
    col.box(x + 0.25, z, 0.45, 0.85, 0, 'booth');
  });
  ctx.interactables.push({ id: 'booth', label: 'Charging booth', x: RX - 1.55, z: BOOTHS[1], r: 1.2 });

  // high tables
  const tables = [[0.9, -2.75], [-0.2, 1.0], [2.6, 0.6]];
  for (const [x, z] of tables) {
    batch.put(cyl(0.05, 0.07, 1.05, x, 0, z, 8), M.chrome, V(0, 0, 0), 0, null, { cast: false });
    batch.put(cyl(0.28, 0.3, 0.03, x, 0, z, 16), M.chrome, V(0, 0, 0), 0, null, { cast: false });
    batch.put(cyl(0.42, 0.42, 0.04, x, 1.05, z, 20), M.stone, V(0, 0, 0), 0, null, { cast: false, color: C(0.12, 0.1, 0.14) });
    const rim = new THREE.TorusGeometry(0.42, 0.012, 4, 32); rim.rotateX(Math.PI / 2);
    batch.put(rim, M.warmGlow, V(x, 1.07, z), 0, null, { cast: false, color: C(1.4, 0.9, 0.45) });
    batch.put(cyl(0.03, 0.03, 0.1, x + 0.1, 1.07, z, 6), M.warmGlow, V(0, 0, 0), 0, null, { cast: false, color: C(0.3, 1.0, 1.4) });
    col.circle(x, z, 0.36, 'table');
  }
  for (const [x, z] of [[w0 + 0.4, -RZ + 0.55], [w1 - 0.4, -RZ + 0.55], [RX - 0.5, RZ - 0.6]]) {
    batch.put(cyl(0.24, 0.2, 0.45, x, 0, z, 14), M.stone, V(0, 0, 0), 0, null, { color: C(0.2, 0.18, 0.22) });
    for (let i = 0; i < 11; i++) {
      const a = i * 2.39, r = 0.12 + (i % 4) * 0.08, leaf = new THREE.SphereGeometry(0.22, 8, 6); leaf.scale(1, 0.25, 0.6);
      batch.put(leaf, M.foliage, V(x + Math.cos(a) * r, 0.7 + (i % 5) * 0.2, z + Math.sin(a) * r * 0.7), a, null, { cast: false, color: C(0.5, 0.85, 0.5) });
    }
    col.circle(x, z, 0.3, 'plant');
  }

  // door out (west wall, front)
  batch.put(box(0.08, 0.1, doorW + 0.2), M.warmGlow, V(-RX + 0.03, doorH + 0.06, doorZ), 0, null, { cast: false, color: C(0.3, 1.1, 1.5) });
  for (const s of [-1, 1]) batch.put(box(0.1, doorH + 0.1, 0.08), M.darkMetal, V(-RX + 0.02, doorH / 2, doorZ + s * (doorW / 2 + 0.03)), 0, null, { cast: false, color: trim });
  batch.put(box(0.05, doorH, doorW), M.darkMetal, V(-RX - 0.35, doorH / 2, doorZ), 0, null, { cast: false, color: C(0.05, 0.05, 0.08) });
  const doorTick = slidingDoor(ctx, { x: -RX - 0.04, z: doorZ, w: doorW, h: doorH, ry: Math.PI / 2 });
  const exitSign = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.3), createHoloMaterial(HOLO_ART.sign('EXIT · AURUM PLAZA'), { bright: 2.2, alpha: 0.92, time: ctx.time, tint: [0.7, 1.2, 0.9] }));
  exitSign.position.set(-RX + 0.04, doorH + 0.4, doorZ); exitSign.rotation.y = Math.PI / 2; scene.add(exitSign);
  ctx.interactables.push({ id: 'socket_exit', label: 'Out to Aurum Plaza', x: L.door.x, z: L.door.z, r: 1.2 });

  const poolMesh = lightPools(ctx, [
    [bcx, bz + 0.9, 2.6, [0.9, 0.55, 0.25]], [bcx, -RZ + 0.6, 2.0, [0.6, 0.3, 0.12]],
    ...BOOTHS.map((z, i) => [RX - 1.2, z, 1.3, boothCol[i].toArray().map((v) => v * 0.35)]),
    ...tables.map(([x, z]) => [x, z, 1.1, [0.7, 0.45, 0.25]]),
    [wc, -RZ + 1.4, 3.4, [0.3, 0.35, 0.6]], [L.door.x + 0.6, L.door.z, 1.4, [0.2, 0.6, 0.8]], [1.2, 0.4, 3.6, [0.32, 0.18, 0.3]], [-2.2, 1.6, 2.4, [0.4, 0.22, 0.12]],
  ]);

  const barLight = new THREE.PointLight(0xffa860, 9, 7.5, 2); barLight.position.set(bcx, 2.5, bz + 0.6); scene.add(barLight);
  const boothLight = new THREE.PointLight(0xd070ff, 7, 7, 2); boothLight.position.set(RX - 1.7, 2.4, BOOTHS[1]); scene.add(boothLight);
  const spill = new THREE.PointLight(0x8aa0ff, 8, 12, 2); spill.position.set(wc, wyc + 0.2, -RZ + 1.4); scene.add(spill);
  const DAY = C(1.0, 0.95, 0.88), NITE = C(0.5, 0.55, 1.0);
  const applyNight = () => { const n = night.value; spill.color.copy(DAY).lerp(NITE, n); spill.intensity = 13 * (1 - n) + 6 * n; };
  applyNight();
  let clockT = 0;
  ctx.updaters.push((dt, t) => {
    for (const f of movers) f(t);
    const fo = ctx.focus;
    doorTick(dt, fo && Math.hypot(fo.x - L.door.x, fo.z - L.door.z) < 1.8);
    if ((clockT -= dt) > 0) return;
    clockT = 0.5;
    const m = clock?.()?.minute;
    if (m == null) return;
    const n = nightOf(m);
    if (Math.abs(n - night.value) > 0.002) { night.value = n; applyNight(); }
  });
  ctx.homeLights = { barLight, boothLight, spill, night, poolMesh };
  ctx.breakables = createBreakables(ctx, []);
  const [s0, s1, s2, s3] = stools;
  ownerPlaque(ctx, 'socket', RX, RZ);
  ctx.sites = [
    ['sk_lounge', 'interior', 0, 0, 3], ['sk_bartender', 'interior', bcx + 0.3, -RZ + 0.95, 0.5], ['sk_stool', 'interior', s3[0], s3[1], 0.5],
    ['sk_stool2', 'interior', s1[0], s1[1], 0.5], ['sk_booth1', 'interior', RX - 0.5, BOOTHS[0], 0.5], ['sk_booth3', 'interior', RX - 0.5, BOOTHS[2], 0.5],
    ['sk_table_a', 'interior', tables[0][0] - 0.75, tables[0][1] + 0.2, 0.5], ['sk_table_b', 'interior', tables[0][0] + 0.7, tables[0][1] + 0.3, 0.5],
    ['sk_table_c', 'interior', tables[2][0] + 0.7, tables[2][1] + 0.1, 0.5], ['sk_door', 'relay', L.door.x + 0.6, L.door.z, 1.2],
  ].map(([id, tag, x, z, r]) => ({ id, tag, x, z, r, y: 0, district: 'socket', indoor: true }));
  void s0; void s2;
}

export const SOCKET = {
  id: 'socket', name: 'The Socket', batchCell: 32, layout: SOCKET_LAYOUT, bounds: SOCKET_LAYOUT.bounds, mirror: false,
  build: buildSocket, crowd: { loops: [[[0, 0], [1, 1]]], talk: [], count: 0 }, farCrowd: 0, adCount: 0, adOrigins: [],
  env: (r, tier) => sandboxEnv(r, { ...tier, room: 'apartment' }),
  ambience: socketAmbience(),
  spawnPoints: (L) => ({ player: [L.spawn.x, L.spawn.z], kiosk: [L.kiosk.x, L.kiosk.z], pad: [L.pad.x, L.pad.z], relay: [L.relay.x, L.relay.z], door: [L.door.x, L.door.z] }),
};

import * as THREE from 'three';
import { box, cyl } from './geo.js';
import { makeCanvas, canvasTexture, rng } from './textures.js';
import { lightPools, cable } from './p4_props.js';
import { HOLO_ART, createHoloMaterial } from './holo.js';
import { createBreakables } from './breakables.js';
import { buildVistaView, sunOf } from './capsule_views.js';
import { shuttle } from './p4_props.js';

// Sandbox homes (docs/SANDBOX.md §4): one builder, three tiers. Cutaway room (no south wall) hanging in its canyon;
// the window view is real geometry behind the back wall, so it parallaxes as the camera moves.
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const C = (r, g, b) => new THREE.Color(r, g, b);

export const ROOM_SPECS = {
  capsule: {
    RX: 4.6, RZ: 3.2, RH: 2.9, win: [-2.3, 2.3, 0.7, 2.5], view: 'stacks', rain: 0, door: 'POD 2207',
    wall: ['#d8c9ae', '#c4b394', 'panel'], floor: ['#9a6844', 0.15], trim: C(0.32, 0.24, 0.18), shell: C(0.1, 0.11, 0.13),
    haze: [0.06, 0.1, 0.16], hazeDay: [0.3, 0.36, 0.42],
  },
  studio: {
    RX: 5.4, RZ: 3.6, RH: 3.2, win: [-3.2, 3.0, 0.45, 2.85], view: 'stacks', rain: 1, door: 'KESSLER 6C',
    wall: ['#6f7b86', '#5d6873', 'plaster'], floor: ['#6a4a34', 0.18], trim: C(0.16, 0.17, 0.19), shell: C(0.09, 0.1, 0.12),
    haze: [0.05, 0.08, 0.14], hazeDay: [0.26, 0.3, 0.36],
  },
  apartment: {
    RX: 6.2, RZ: 4.0, RH: 3.4, win: [-4.6, 4.4, 0.12, 3.3], view: 'brightline', rain: 0, door: 'BRIGHTLINE 31F',
    wall: ['#ebe6dc', '#ddd6c8', 'plaster'], floor: ['#b48a5c', 0.15], trim: C(0.75, 0.6, 0.38), shell: C(0.16, 0.18, 0.22),
    haze: [0.07, 0.1, 0.2], hazeDay: [0.3, 0.42, 0.62],
  },
  loft: {
    RX: 7.0, RZ: 4.4, RH: 3.7, win: [-5.0, 4.4, 0.05, 3.35], view: 'terraces', rain: 0, door: 'CLIFF WALK 4', mull: 4, dais: 0.3, balcony: true,
    wall: ['#d9ccb4', '#c6b698', 'plaster'], floor: ['#a5774c', 0.14], trim: C(0.42, 0.3, 0.19), shell: C(0.3, 0.27, 0.22),
    haze: [0.04, 0.06, 0.1], hazeDay: [0.34, 0.46, 0.54], spill: [[1.0, 0.95, 0.82], [1.0, 0.55, 0.3], [0.5, 0.6, 1.0], 13],
  },
  penthouse: {
    RX: 7.8, RZ: 4.8, RH: 4.1, win: [-6.4, 6.0, 0.05, 3.85], view: 'aurum', rain: 0, door: 'CROWN PH', mull: 6, dais: 0.36, lux: true,
    wall: ['#2d2620', '#4a3a28', 'lux'], floor: ['marble'], trim: C(0.95, 0.72, 0.36), shell: C(0.12, 0.1, 0.09),
    haze: [0.05, 0.04, 0.08], hazeDay: [0.62, 0.68, 0.78], spill: [[1.0, 0.94, 0.85], [1.0, 0.5, 0.24], [0.6, 0.55, 0.9], 15],
  },
  skysuite: {
    RX: 8.4, RZ: 5.0, RH: 4.4, win: [-7.0, 6.6, 0.05, 4.15], view: 'portside', rain: 0, door: 'TOWER 9 · SKY', mull: 5, dais: 0.36, lux: true, steel: true,
    wall: ['#6b6763', '#4a4744', 'concrete'], floor: ['#77716a', 0.06], trim: C(0.78, 0.52, 0.26), shell: C(0.12, 0.12, 0.13), sofa: C(0.5, 0.27, 0.13),
    haze: [0.05, 0.04, 0.07], hazeDay: [0.6, 0.66, 0.76], spill: [[1.0, 0.9, 0.78], [1.0, 0.46, 0.2], [0.55, 0.55, 0.95], 16],
  },
  observatory: {
    RX: 7.6, RZ: 5.0, RH: 4.4, win: [-6.2, 6.2, 0.05, 4.15], view: 'starwell', rain: 0, door: 'STARWELL', mull: 5, dais: 0.3, lux: true, dome: true,
    wall: ['#1e2433', '#2e3850', 'lux'], floor: ['#2a2f3c', 0.08], trim: C(0.85, 0.66, 0.34), shell: C(0.07, 0.08, 0.11), sofa: C(0.17, 0.21, 0.4),
    haze: [0.02, 0.03, 0.07], hazeDay: [0.62, 0.72, 0.9], spill: [[0.95, 0.97, 1.0], [1.0, 0.55, 0.32], [0.45, 0.52, 1.0], 14],
  },
};
const VISTA = { terraces: 1, aurum: 1, portside: 1, starwell: 1 };

export function roomLayout(tier) {
  const s = ROOM_SPECS[tier] || ROOM_SPECS.capsule, { RX, RZ } = s;
  return {
    bounds: { x0: -RX + 0.35, x1: RX - 0.35, z0: -RZ + 0.35, z1: RZ - 0.25 },
    spawn: { x: RX - 1.7, z: RZ - 1.0 }, door: { x: RX - 0.9, z: RZ - 1.0 },
    kiosk: { x: -RX + 1.4, z: RZ - 1.4 }, pad: { x: -RX + 1.5, z: -RZ + 1.6 }, relay: { x: RX - 1.7, z: RZ - 1.0 },
    cam: { x0: -RX + 2.6, x1: RX - 2.6, z0: -RZ + 1.4, z1: RZ - 2.6 }, anchor: { x: 0, z: 0.2, k: 0.6, kp: 0.85 }, dist: { capsule: 1.05, studio: 1.2, apartment: 1.36, loft: 1.5, penthouse: 1.62, skysuite: 1.74, observatory: 1.68 }[tier] || 1.05,
    distP: { capsule: 1.6, studio: 1.8, apartment: 2.0, loft: 2.2, penthouse: 2.35, skysuite: 2.5, observatory: 2.45 }[tier] || 1.6,
  };
}

// bot dock pads along the window wall (S6): one per fleet slot
export function dockSlots(tier, n) {
  const s = ROOM_SPECS[tier] || ROOM_SPECS.capsule, wc = (s.win[0] + s.win[1]) / 2, gap = 0.62;
  return Array.from({ length: n }, (_, i) => ({ x: wc + (i - (n - 1) / 2) * gap, z: -s.RZ + 0.5 }));
}

export function nightOf(min) {
  const h = (min ?? 600) / 60;
  return h < 5 ? 1 : h < 7 ? 1 - (h - 5) / 2 : h < 18.5 ? 0 : h < 20.5 ? (h - 18.5) / 2 : 1;
}

export function sandboxAmbience(tier) {
  const s = ROOM_SPECS[tier] || ROOM_SPECS.capsule;
  return {
    interior: true, background: new THREE.Color(...s.haze).getHex(), sunDir: s.spill ? [0.35, 0.8, 0.45] : [0.25, 0.85, -0.6],
    sun: s.spill || tier === 'apartment' ? [0.95, 0.9, 0.85] : [0.7, 0.78, 1.0], sunI: s.spill ? 1.2 : tier === 'apartment' ? 1.1 : 0.7,
    hemiSky: 0x8a96b8, hemiGround: 0x6a4a34, hemiI: s.spill ? 1.15 : tier === 'apartment' ? 1.1 : 0.95,
    fog: s.haze, fogDensity: 0.002, env: 0.8, exposure: 1.0,
    gain: [1.03, 1.0, 0.98], lift: [0.01, 0.008, 0.014], sat: 1.12, contrast: 1.08,
  };
}

export function sandboxEnv(renderer, tier) {
  const s = new THREE.Scene(), sp = ROOM_SPECS[tier.room] || ROOM_SPECS.capsule;
  const room = new THREE.Mesh(new THREE.BoxGeometry(12, 5, 9), new THREE.MeshBasicMaterial({ color: C(0.16, 0.12, 0.09), side: THREE.BackSide }));
  room.position.y = 1.5; s.add(room);
  const add = (w, h, c, x, y, z, ry = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.y = ry; s.add(m); };
  add(sp.spill ? 9 : 6, 2.4, sp.view === 'aurum' || sp.view === 'portside' ? C(1.8, 1.4, 1.0) : sp.view === 'starwell' ? C(1.0, 1.2, 1.8) : sp.view === 'terraces' ? C(1.3, 1.5, 1.4) : sp.view === 'brightline' ? C(1.2, 1.4, 1.8) : C(0.5, 0.6, 1.3), 0, 1.6, -4.4);
  add(2.5, 0.4, C(2.4, 1.5, 0.8), 0, 3.9, 0);
  add(1.2, 1.0, C(1.6, 0.9, 0.5), 5.8, 1.6, -2, Math.PI / 2);
  add(10, 8, C(0.25, 0.18, 0.12), 0, -0.9, 0);
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(s, 0, 0.1, 50, { size: Math.min(128, tier.envSize || 128) });
  pm.dispose();
  s.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
  rt.texture.userData.rt = rt;
  return rt.texture;
}

export function wallCanvas([base, seam, kind], seed) {
  const c = makeCanvas(512, 512), g = c.getContext('2d'), R = rng(seed);
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1800; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '0,0,0' : '255,255,255'},${0.015 + R() * 0.03})`; g.fillRect(R() * 512, R() * 512, 2 + R() * 6, 2 + R() * 6); }
  if (kind === 'panel') {
    g.strokeStyle = seam; g.lineWidth = 6;
    for (let x = 0; x <= 512; x += 256) for (let y = 0; y <= 512; y += 256) { g.beginPath(); g.roundRect(x + 8, y + 8, 240, 240, 26); g.stroke(); }
    g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 2;
    for (let x = 0; x <= 512; x += 256) for (let y = 0; y <= 512; y += 256) { g.beginPath(); g.roundRect(x + 13, y + 13, 230, 230, 22); g.stroke(); }
  } else if (kind === 'lux') {
    for (let x = 0; x < 512; x += 128) {
      const gr = g.createLinearGradient(x, 0, x + 128, 0); gr.addColorStop(0, 'rgba(0,0,0,0.18)'); gr.addColorStop(0.5, 'rgba(255,220,170,0.06)'); gr.addColorStop(1, 'rgba(0,0,0,0.18)');
      g.fillStyle = gr; g.fillRect(x, 0, 128, 512);
      for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(${R() < 0.5 ? '20,12,6' : '120,90,55'},0.25)`; g.lineWidth = 1 + R() * 2; g.beginPath(); const gx = x + R() * 128; g.moveTo(gx, 0); g.bezierCurveTo(gx + (R() - 0.5) * 20, 170, gx + (R() - 0.5) * 20, 340, gx + (R() - 0.5) * 14, 512); g.stroke(); }
      g.fillStyle = seam; g.fillRect(x, 0, 3, 512);
      g.fillStyle = '#d8a850'; g.fillRect(x + 1, 0, 1, 512);
    }
  } else if (kind === 'concrete') {
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${R() < 0.6 ? '20,18,16' : '230,225,215'},${0.03 + R() * 0.05})`; g.beginPath(); g.arc(R() * 512, R() * 512, 0.6 + R() * 2.2, 0, 7); g.fill(); }
    g.strokeStyle = seam; g.lineWidth = 3;
    for (const y of [0, 256]) { g.beginPath(); g.moveTo(0, y + 1); g.lineTo(512, y + 1); g.stroke(); }
    g.beginPath(); g.moveTo(256, 0); g.lineTo(256, 512); g.stroke();
    g.fillStyle = 'rgba(30,28,26,0.55)';
    for (const x of [64, 192, 320, 448]) for (const y of [64, 192, 320, 448]) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
  } else {
    const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, 'rgba(255,255,255,0.06)'); gr.addColorStop(1, 'rgba(0,0,0,0.08)');
    g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  }
  return c;
}

function marbleCanvas(seed) {
  const c = makeCanvas(512, 512), g = c.getContext('2d'), R = rng(seed);
  for (let x = 0; x < 512; x += 256) for (let y = 0; y < 512; y += 256) {
    const k = R() * 14; g.fillStyle = `rgb(${232 - k},${226 - k},${214 - k})`; g.fillRect(x, y, 256, 256);
    for (let i = 0; i < 22; i++) {
      g.strokeStyle = `rgba(${R() < 0.75 ? '120,110,100' : '190,150,90'},${0.08 + R() * 0.2})`; g.lineWidth = 0.6 + R() * 2.2;
      g.beginPath(); let px = x + R() * 256, py = y + R() * 256; g.moveTo(px, py);
      for (let s = 0; s < 6; s++) { px += (R() - 0.3) * 70; py += (R() - 0.5) * 50; g.lineTo(px, py); }
      g.stroke();
    }
  }
  g.fillStyle = '#b68a3e'; for (const v of [0, 256]) { g.fillRect(v, 0, 3, 512); g.fillRect(0, v, 512, 3); }
  return c;
}

export function floorCanvas([col, jitter], seed) {
  if (col === 'marble') return marbleCanvas(seed);
  const c = makeCanvas(512, 512), g = c.getContext('2d'), R = rng(seed), base = new THREE.Color(col);
  const pw = 64;
  for (let x = 0; x < 512; x += pw) {
    let y = -R() * 300;
    while (y < 512) {
      const L = 180 + R() * 220, k = 1 + (R() - 0.5) * jitter * 2;
      g.fillStyle = `rgb(${Math.min(255, base.r * 255 * k)},${Math.min(255, base.g * 255 * k)},${Math.min(255, base.b * 255 * k)})`;
      g.fillRect(x, y, pw, L);
      for (let i = 0; i < 14; i++) { g.strokeStyle = `rgba(0,0,0,${0.05 + R() * 0.07})`; g.lineWidth = 1 + R() * 1.5; g.beginPath(); const gx = x + 4 + R() * (pw - 8); g.moveTo(gx, y); g.bezierCurveTo(gx + (R() - 0.5) * 8, y + L / 3, gx + (R() - 0.5) * 8, y + L * 0.66, gx + (R() - 0.5) * 6, y + L); g.stroke(); }
      g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(x, y, pw, 2); y += L;
    }
    g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(x, 0, 2, 512);
  }
  return c;
}

function pinboardCanvas() {
  const c = makeCanvas(512, 384), g = c.getContext('2d'), R = rng(12);
  g.fillStyle = '#8a6a48'; g.fillRect(0, 0, 512, 384);
  for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '60,40,20' : '190,160,120'},${0.12 + R() * 0.15})`; g.fillRect(R() * 512, R() * 384, 2 + R() * 3, 2 + R() * 3); }
  const note = (x, y, w, h, col, rot, draw) => { g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(-w / 2 + 4, -h / 2 + 5, w, h); g.fillStyle = col; g.fillRect(-w / 2, -h / 2, w, h); draw(w, h); g.fillStyle = '#d03030'; g.beginPath(); g.arc(0, -h / 2 + 8, 6, 0, 7); g.fill(); g.restore(); };
  note(140, 130, 210, 150, '#f4ead4', -0.05, (w, h) => {
    const gr = g.createLinearGradient(0, -h / 2, 0, 20); gr.addColorStop(0, '#f6a35b'); gr.addColorStop(1, '#7b3f8c');
    g.fillStyle = gr; g.fillRect(-w / 2 + 10, -h / 2 + 18, w - 20, 80);
    g.fillStyle = '#222'; g.font = 'bold 19px serif'; g.fillText('HAPPY LINKDAY', -w / 2 + 14, h / 2 - 26);
    g.font = 'italic 13px serif'; g.fillText('spend it slow. love, home', -w / 2 + 14, h / 2 - 8);
  });
  note(380, 110, 190, 120, '#fff2a8', 0.06, (w, h) => {
    g.fillStyle = '#333'; g.font = 'bold 18px sans-serif'; g.fillText('TO DO', -w / 2 + 14, -h / 2 + 40);
    g.font = '15px sans-serif'; g.fillText('☑ survive day 1', -w / 2 + 14, -h / 2 + 66); g.fillText('☐ call home', -w / 2 + 14, -h / 2 + 90);
  });
  note(270, 290, 220, 130, '#e9f0f4', 0.03, (w, h) => {
    g.strokeStyle = '#3a6a9a'; g.lineWidth = 4;
    const pts = [[-80, 30], [-35, -10], [10, 15], [55, -25], [85, 5]];
    g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
    g.fillStyle = '#123'; for (const [x, y] of pts) { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); }
    g.font = 'bold 13px sans-serif'; g.fillText('NEXUS TRANSIT', -w / 2 + 12, -h / 2 + 26);
  });
  return c;
}

function printCanvas() {
  const c = makeCanvas(512, 340), g = c.getContext('2d'), R = rng(4);
  const gr = g.createLinearGradient(0, 0, 0, 340);
  gr.addColorStop(0, '#2b1b4d'); gr.addColorStop(0.45, '#c2507a'); gr.addColorStop(0.75, '#f7a35c'); gr.addColorStop(1, '#ffd98a');
  g.fillStyle = gr; g.fillRect(0, 0, 512, 340);
  g.fillStyle = 'rgba(255,240,200,0.9)'; g.beginPath(); g.arc(300, 250, 46, 0, 7); g.fill();
  for (let i = 0; i < 16; i++) {
    const x = i * 34 + R() * 10, w = 18 + R() * 22, h = 60 + R() * 200;
    g.fillStyle = '#1b1030'; g.fillRect(x, 340 - h, w, h);
    g.beginPath(); g.moveTo(x, 340 - h); g.lineTo(x + w / 2, 340 - h - 30 * R()); g.lineTo(x + w, 340 - h); g.fill();
    g.fillStyle = 'rgba(255,200,120,0.7)'; for (let k = 0; k < 6; k++) g.fillRect(x + 3 + R() * (w - 6), 340 - h + 10 + R() * (h - 20), 2, 3);
  }
  return c;
}

function aquariumCanvas() {
  const c = makeCanvas(512, 256), g = c.getContext('2d'), R = rng(21);
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#0b4a7a'); gr.addColorStop(1, '#031a30');
  g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(80,220,160,${0.3 + R() * 0.3})`; const x = R() * 512; g.fillRect(x, 150 + R() * 60, 4, 256); for (let k = 0; k < 8; k++) { g.beginPath(); g.ellipse(x + (k % 2 ? 6 : -6), 160 + k * 12 + R() * 20, 8, 3, 0.6, 0, 7); g.fill(); } }
  for (let i = 0; i < 14; i++) {
    const x = R() * 480 + 16, y = 30 + R() * 160, s = 6 + R() * 10, col = ['#ffb347', '#ff6fa8', '#7ef9ff', '#fff36b'][i % 4];
    g.fillStyle = col; g.beginPath(); g.ellipse(x, y, s, s * 0.5, 0, 0, 7); g.fill();
    g.beginPath(); g.moveTo(x - s, y); g.lineTo(x - s * 1.7, y - s * 0.5); g.lineTo(x - s * 1.7, y + s * 0.5); g.fill();
  }
  g.fillStyle = 'rgba(255,255,255,0.5)'; for (let i = 0; i < 40; i++) { g.beginPath(); g.arc(R() * 512, R() * 256, 1 + R() * 2, 0, 7); g.fill(); }
  g.fillStyle = '#c9b48a'; g.fillRect(0, 236, 512, 20);
  return c;
}

function terminalCanvas(tier) {
  const c = makeCanvas(512, 320), g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 512, 320); gr.addColorStop(0, '#0b2140'); gr.addColorStop(1, '#2a1240');
  g.fillStyle = gr; g.fillRect(0, 0, 512, 320);
  g.fillStyle = '#8fe8ff'; g.font = 'bold 34px sans-serif'; g.fillText('ROOM', 30, 64);
  g.fillStyle = '#ffd36b'; g.font = '22px sans-serif'; g.fillText({ capsule: 'Lullaby Rest', studio: 'Kessler Walk', apartment: 'Brightline 31F', loft: 'Cliff Walk loft', penthouse: 'Crown penthouse', skysuite: 'Tower 9 sky suite', observatory: 'Starwell' }[tier] || '', 30, 98);
  const rows = ['◆ Upgrades', '◆ Letting', '◆ Rent'];
  g.fillStyle = '#e8f4ff'; g.font = '24px sans-serif'; rows.forEach((r, i) => g.fillText(r, 40, 160 + i * 44));
  g.strokeStyle = 'rgba(143,232,255,0.5)'; g.lineWidth = 3; g.strokeRect(14, 14, 484, 292);
  return c;
}

const VIEW_GLSL = /* glsl */`
uniform float uTime, uNight, uMode, uSeed, uRain, uAxis, uLayer;
uniform vec3 uHaze, uHazeDay;
varying vec3 vW;
float h1(float n){ return fract(sin(n * 127.1 + uSeed * 31.7) * 43758.5453); }
float h2(vec2 p){ return fract(sin(dot(p + uSeed, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 neonCol(float k){ return k < 0.3 ? vec3(1.0, 0.18, 0.55) : k < 0.55 ? vec3(0.2, 0.9, 1.0) : k < 0.8 ? vec3(1.0, 0.6, 0.15) : vec3(0.45, 1.0, 0.4); }
vec3 hazeAt(float d, float y){
  vec3 hz = mix(uHaze, uHazeDay, 1.0 - uNight);
  vec3 glow = uMode < 0.5 ? mix(vec3(0.28, 0.1, 0.26), vec3(0.3, 0.34, 0.38), 1.0 - uNight) : mix(vec3(0.2, 0.24, 0.45), vec3(0.62, 0.72, 0.86), 1.0 - uNight);
  return mix(hz, glow, smoothstep(-8.0, -60.0, y) * 0.55);
}
vec3 facade(float u, float y, out float keep){
  keep = 1.0;
  float bw = (uMode < 0.5 ? 8.0 : 13.0) + uLayer * 6.0, bi = floor(u / bw), bu = fract(u / bw), hb = h1(bi + uLayer * 17.0);
  float roof = (uMode < 0.5 ? mix(4.0, 26.0, hb) : mix(-14.0, 30.0, hb)) + uLayer * (uMode < 0.5 ? 25.0 : 45.0);
  float gap = uMode < 0.5 ? 0.06 + 0.12 * h1(bi + 3.1) : 0.15 + 0.25 * h1(bi + 3.1);
  if ((uLayer < 0.5 && bu < gap) || y > roof) { keep = 0.0; return vec3(0.0); }
  float n = uNight;
  vec3 col;
  if (uMode < 0.5) {
    float tone = 0.75 + 0.5 * hb;
    col = mix(vec3(0.03, 0.035, 0.05), vec3(0.16, 0.17, 0.19), 1.0 - n) * tone;
    float fl = fract(y / 3.2);
    col *= 0.85 + 0.25 * step(0.93, fl);
    vec2 cs = vec2(0.75, 1.1), cid = floor(vec2(u, y) / cs), cf = fract(vec2(u, y) / cs);
    float win = step(0.2, cf.x) * step(cf.x, 0.8) * step(0.28, cf.y) * step(cf.y, 0.82);
    float r = h2(cid * 1.31 + vec2(bi * 3.7, 0.5)), lit = step(r, mix(0.1, 0.34, n));
    vec3 lc = r < 0.18 ? vec3(1.0, 0.6, 0.28) : r < 0.27 ? vec3(0.55, 0.8, 1.1) : vec3(1.0, 0.3, 0.6);
    float blind = step(0.5, h2(cid + 7.0)) * step(0.5, fract(cf.y * 6.0));
    float fk = h2(cid + floor(uTime * 0.7)) > 0.99 ? 0.2 : 1.0;
    col = mix(col, vec3(0.012, 0.015, 0.022), win * 0.7) + lc * win * lit * fk * (1.0 - blind * 0.5) * mix(0.5, 1.25, n);
    float band = floor(y / 4.4), pc = band * 4.4 + 0.5, pr = 0.08 + 0.14 * h1(band + bi);
    float pd = abs(y - pc) / pr;
    if (h1(band * 3.0 + bi * 7.0) < 0.45 && pd < 1.0) col = mix(vec3(0.12, 0.11, 0.11), vec3(0.4, 0.37, 0.33), 1.0 - n) * (0.3 + 0.7 * sqrt(1.0 - pd * pd)) + vec3(0.9, 0.4, 0.6) * n * 0.18 * smoothstep(0.35, 0.0, abs(pd + 0.55));
    float vp = abs(bu - 0.9) / 0.018;
    if (vp < 1.0 && hb > 0.35) col = mix(vec3(0.1), vec3(0.3), 1.0 - n) * (0.35 + 0.65 * sqrt(1.0 - vp * vp));
    float ac = step(0.86, h2(cid + 19.0)) * step(0.05, cf.y) * step(cf.y, 0.25) * step(0.25, cf.x) * step(cf.x, 0.75);
    col = mix(col, vec3(0.08, 0.085, 0.09) * (1.0 + (1.0 - n)), ac);
    float sk = h1(bi * 5.0 + 2.0), sy0 = -16.0 + 18.0 * h1(bi + 9.0), sh = 4.0 + 6.0 * h1(bi + 4.0);
    float sx = abs(bu - 0.55) / 0.055, syy = (y - sy0) / sh;
    if (sk > 0.2 && sx < 1.0 && syy > 0.0 && syy < 1.0) {
      vec3 nc = neonCol(h1(bi + 13.0));
      float rim = step(0.8, sx) + step(syy, 0.03) + step(0.97, syy);
      float glyph = step(0.5, h2(vec2(floor(sx * 2.5), floor(syy * sh * 1.4)) + bi)) * step(sx, 0.6) * step(0.06, syy) * step(syy, 0.94) * step(0.25, fract(syy * sh * 1.4));
      float flick = h1(floor(uTime * 8.0) + bi) > 0.97 ? 0.3 : 1.0;
      col = mix(vec3(0.015, 0.012, 0.02), nc * (0.6 + 2.2 * n) * flick, clamp(rim + glyph, 0.0, 1.0)) + nc * 0.06 * n;
    }
    float edge = smoothstep(0.012, 0.0, abs(bu - gap - 0.004)) * step(0.5, h1(bi + 51.0));
    col += neonCol(h1(bi + 61.0)) * edge * (0.3 + 1.6 * n);
    float hx = abs(bu - 0.28) / 0.13, hy = (y - (-6.0 + 12.0 * h1(bi + 21.0))) / 1.1;
    if (h1(bi + 31.0) > 0.45 && hx < 1.0 && hy > 0.0 && hy < 1.0) {
      vec3 nc = neonCol(h1(bi + 41.0));
      float frame = step(0.9, max(hx, abs(hy - 0.5) * 2.0));
      float txt = step(0.45, h2(vec2(floor(hx * 9.0), bi))) * step(abs(hy - 0.5), 0.22) * step(hx, 0.8) * step(0.3, fract(hx * 9.0));
      col = mix(col, nc * (0.5 + 2.0 * n), clamp(frame + txt, 0.0, 1.0));
    }
  } else {
    float tk = h1(bi + 71.0);
    vec3 tint = tk < 0.3 ? vec3(0.1, 0.28, 0.4) : tk < 0.55 ? vec3(0.38, 0.44, 0.52) : tk < 0.75 ? vec3(0.48, 0.36, 0.2) : vec3(0.07, 0.15, 0.32);
    vec2 cs = vec2(1.25, 3.2), cid = floor(vec2(u, y) / cs), cf = fract(vec2(u, y) / cs);
    float spandrel = step(0.86, cf.y), mull = smoothstep(0.035, 0.0, cf.x);
    float sky = clamp(y / 90.0 + 0.55, 0.0, 1.0);
    vec3 refl = tint * (0.16 + 0.62 * sky) + vec3(0.1, 0.12, 0.16) * (h2(cid) - 0.5);
    float glint = smoothstep(0.05, 0.0, abs(fract((u + y * 0.6) * 0.03 + bi * 0.37) - 0.5)) * 0.45;
    float pane = step(0.1, cf.x) * step(cf.x, 0.9) * step(0.12, cf.y) * step(cf.y, 0.78);
    vec3 day = mix(refl * 0.55, refl, smoothstep(0.1, 0.8, cf.y)) * mix(1.0, 0.7 + 0.5 * h2(cid + 9.0), pane) + vec3(1.0, 0.95, 0.85) * glint;
    day *= 0.6 + 0.6 * h1(bi + 83.0);
    day = pow(max(day, 0.0), vec3(1.45)) * 1.3;
    float r = h2(cid + bi * 5.0), lit = step(r, mix(0.1, 0.5, n)) * step(0.2, h2(vec2(cid.y, bi)));
    vec3 lc = r < 0.3 ? vec3(1.0, 0.78, 0.5) : vec3(0.75, 0.88, 1.05);
    float inner = step(0.1, cf.x) * step(cf.x, 0.9) * step(0.12, cf.y) * step(cf.y, 0.78);
    vec3 nite = tint * 0.1 + lc * lit * inner * (0.35 + 0.5 * h2(cid + 3.0)) * (0.6 + 0.4 * smoothstep(0.1, 0.7, cf.y));
    col = mix(day, nite, n);
    col = mix(col, mix(tint * 0.12 + 0.015, vec3(0.03, 0.035, 0.05), n), spandrel);
    col = mix(col, mix(vec3(0.2, 0.22, 0.26), vec3(0.12, 0.13, 0.16), n), mull * 0.7);
    if (abs(bu - 0.5) < 0.01 && hb > 0.5) col += vec3(0.3, 0.8, 1.2) * (0.2 + 1.6 * n);
    if (abs(y - roof + 1.2) < 0.4) col += vec3(1.0, 0.8, 0.5) * 1.5 * n;
  }
  return col;
}
`;

function viewMaterial(ctx, o) {
  const m = new THREE.ShaderMaterial({
    uniforms: {
      uTime: ctx.time, uNight: o.night, uMode: { value: o.mode }, uSeed: { value: o.seed }, uRain: { value: o.rain || 0 },
      uAxis: { value: o.axis || 0 }, uLayer: { value: o.layer || 0 }, uHaze: { value: new THREE.Vector3(...o.haze) }, uHazeDay: { value: new THREE.Vector3(...o.hazeDay) },
    },
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: VIEW_GLSL + `
      void main(){
        float keep; float u = uAxis < 0.5 ? vW.x : vW.z;
        vec3 col = facade(u, vW.y, keep);
        if (keep < 0.5) discard;
        float d = distance(cameraPosition, vW);
        col = mix(col, hazeAt(d, vW.y), clamp(1.0 - exp(-d * (uMode < 0.5 ? 0.022 : mix(0.0036, 0.006, uNight))) + smoothstep(uMode < 0.5 ? -10.0 : -25.0, -70.0, vW.y) * (uMode < 0.5 ? 0.5 : mix(0.38, 0.5, uNight)), 0.0, 0.92));
        if (uRain > 0.5) { float s = step(0.992, h2(vec2(floor(u * 9.0), 0.0))) * step(0.6, fract(vW.y * 0.08 + uTime * 1.6 + h2(vec2(floor(u * 9.0), 1.0)))); col += vec3(0.25, 0.3, 0.38) * s * 0.5; }
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  return m;
}

function skyMaterial(ctx, o) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: ctx.time, uNight: o.night, uMode: { value: o.mode }, uHaze: { value: new THREE.Vector3(...o.haze) }, uHazeDay: { value: new THREE.Vector3(...o.hazeDay) } },
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uTime, uNight, uMode; uniform vec3 uHaze, uHazeDay; varying vec3 vW;
      void main(){
        float t = clamp((vW.y + 40.0) / 160.0, 0.0, 1.0), n = uNight, dusk = 1.0 - abs(n * 2.0 - 1.0);
        vec3 dayC = uMode < 0.5 ? mix(vec3(0.55, 0.6, 0.62), vec3(0.32, 0.45, 0.6), t) : mix(vec3(0.7, 0.8, 0.92), vec3(0.18, 0.4, 0.85), t);
        vec3 nightC = mix(uMode < 0.5 ? vec3(0.32, 0.08, 0.22) : vec3(0.18, 0.16, 0.32), vec3(0.01, 0.015, 0.04), t);
        vec3 c = mix(dayC, nightC, n) + vec3(1.0, 0.45, 0.2) * dusk * (1.0 - t) * 0.8;
        if (vW.y < -10.0) c = mix(c, mix(uHaze, uHazeDay, 1.0 - n) * 1.4, smoothstep(-10.0, -40.0, vW.y));
        gl_FragColor = vec4(c, 1.0);
      }`,
    side: THREE.DoubleSide, depthWrite: false,
  });
}

export function glassMaterial(ctx, rain, night) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: ctx.time, uRain: { value: rain }, uNight: night },
    vertexShader: 'varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uTime, uRain, uNight; varying vec2 vUv; varying vec3 vW;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){
        vec3 V = normalize(vW - cameraPosition);
        float fres = pow(1.0 - abs(V.z), 3.0);
        vec3 c = mix(vec3(0.6, 0.75, 0.9), vec3(0.9, 0.6, 0.5), uNight * 0.4) * 0.08;
        float a = 0.06 + fres * 0.25;
        float streak = smoothstep(0.03, 0.0, abs(fract(vUv.x * 1.3 - vUv.y * 0.6 + 0.1) - 0.5)) * 0.08;
        c += vec3(0.9, 0.95, 1.0) * streak; a += streak;
        if (uRain > 0.5) {
          vec2 g = vec2(vW.x * 14.0, vW.y * 9.0); vec2 id = floor(g); float r = h(id);
          vec2 f = fract(g) - 0.5; f.y += fract(uTime * (0.2 + r * 0.5) + r) * (r > 0.8 ? 3.0 : 0.0);
          float drop = smoothstep(0.22, 0.12, length(f * vec2(1.0, 0.7))) * step(0.55, r);
          float trail = smoothstep(0.06, 0.0, abs(fract(vW.x * 6.0 + h(vec2(floor(vW.x * 6.0), 2.0))) - 0.5)) * step(0.85, h(vec2(floor(vW.x * 6.0), 3.0)))
                      * smoothstep(0.0, 1.0, fract(vW.y * 0.4 + uTime * 0.6 + h(vec2(floor(vW.x * 6.0), 4.0))));
          c += vec3(0.7, 0.8, 1.0) * (drop * 0.5 + trail * 0.25); a += drop * 0.35 + trail * 0.15;
        }
        gl_FragColor = vec4(c, a);
      }`,
    transparent: true, depthWrite: false,
  });
}

export function addPlane(ctx, mat, w, h, x, y, z, ry = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.position.set(x, y, z); m.rotation.y = ry; m.frustumCulled = false;
  ctx.scene.add(m);
  return m;
}

export function buildView(ctx, s, night) {
  const { RX, RZ } = s, mode = s.view === 'brightline' ? 1 : 0;
  const o = { night, mode, haze: s.haze, hazeDay: s.hazeDay, rain: s.rain };
  const back = RZ + (mode ? 26 : 13);
  addPlane(ctx, skyMaterial(ctx, o), 400, 300, 0, 40, -RZ - 120);
  addPlane(ctx, viewMaterial(ctx, { ...o, seed: 5, layer: 1 }), 260, 170, 0, 15, -back - (mode ? 40 : 22));
  addPlane(ctx, viewMaterial(ctx, { ...o, seed: 2 }), 180, 120, 0, -40, -back);
  for (const sx of [-1, 1]) {
    addPlane(ctx, viewMaterial(ctx, { ...o, seed: 7 + sx, axis: 1 }), 80, 110, sx * (RX + (mode ? 22 : 11)), -35, -back + 40, -sx * Math.PI / 2);
  }
  const abyss = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), skyMaterial(ctx, o));
  abyss.rotation.x = -Math.PI / 2; abyss.position.y = -70; ctx.scene.add(abyss);
  const { batch, M } = ctx;
  const movers = [];
  if (!mode) {
    for (const [y, z, r] of [[-2.4, -RZ - 5, 0.2], [-2.05, -RZ - 5.4, 0.13], [-6.5, -RZ - 4.2, 0.3]]) {
      const g = new THREE.CylinderGeometry(r, r, 120, 10); g.rotateZ(Math.PI / 2);
      batch.put(g, M.stone, V(0, y, z), 0, null, { cast: false, color: C(0.42, 0.42, 0.46) });
      for (let x = -30; x < 30; x += 7.5) batch.put(box(0.2, r * 2.5, r * 2.5), M.stone, V(x - z * 0.3, y, z), 0, null, { cast: false, color: C(0.2, 0.2, 0.21) });
    }
    batch.put(box(60, 0.25, 2.2), M.stone, V(0, -9, -RZ - 7), 0, null, { cast: false, color: C(0.22, 0.22, 0.24) });
    for (let x = -28; x < 30; x += 4) batch.put(box(0.5, 0.08, 0.12), M.warmGlow, V(x, -8.85, -RZ - 6), 0, null, { cast: false, color: C(1.2, 0.5, 0.8) });
    for (let x = -28; x < 30; x += 3.2) batch.put(new THREE.SphereGeometry(0.08, 6, 4), M.warmGlow, V(x, -2.4 - 0.4, -RZ - 5), 0, null, { cast: false, color: C(1.0, 0.7, 0.4) });
  } else {
    const ty = -2.2, tz = -RZ - 5.5;
    batch.put(box(220, 0.7, 1.3), M.stone, V(0, ty, tz), 0, null, { cast: false, color: C(0.36, 0.38, 0.42) });
    batch.put(box(220, 0.08, 0.3), M.blueGlow, V(0, ty - 0.38, tz), 0, null, { cast: false });
    for (let x = -60; x <= 60; x += 20) batch.put(box(1.2, 40, 1.2), M.stone, V(x, ty - 20.3, tz), 0, null, { cast: false, color: C(0.78, 0.8, 0.84) });
    const train = new THREE.Group(), body = new THREE.MeshStandardMaterial({ color: 0xeef2f6, roughness: 0.25, metalness: 0.6 });
    const glow = new THREE.MeshBasicMaterial({ color: C(1.6, 1.25, 0.8) }), nose = new THREE.MeshBasicMaterial({ color: C(0.4, 1.0, 1.6) });
    for (let i = 0; i < 4; i++) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(7.4, 1.9, 1.8), body); b.position.set(i * 7.8, ty + 1.35, tz); train.add(b);
      const w = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.45, 1.84), glow); w.position.set(i * 7.8, ty + 1.55, tz); train.add(w);
    }
    const nz = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 1.86), nose); nz.position.set(3 * 7.8 + 3.8, ty + 1.0, tz); train.add(nz);
    ctx.scene.add(train);
    movers.push((t) => { const p = (t % 26) / 26; train.position.x = -90 + p * 200; train.visible = p > 0.05 && p < 0.95; });
  }
  const pods = new THREE.InstancedMesh(new THREE.BoxGeometry(1.2, 0.35, 0.6), new THREE.MeshBasicMaterial({ color: 0xffffff }), 7);
  const R = rng(9), lanes = [];
  for (let i = 0; i < 7; i++) {
    lanes.push({ y: (mode ? -2 : -6) + R() * (mode ? 18 : 14), z: -RZ - 9 - R() * (mode ? 30 : 14), v: (R() < 0.5 ? -1 : 1) * (5 + R() * 9), x0: R() * 160 });
    pods.setColorAt(i, mode ? C(1.4, 1.2, 0.9) : [C(1.6, 0.3, 0.6), C(0.4, 1.4, 1.8), C(1.6, 1.0, 0.4)][i % 3]);
  }
  const mtx = new THREE.Matrix4();
  pods.frustumCulled = false; ctx.scene.add(pods);
  movers.push((t) => {
    lanes.forEach((L, i) => { mtx.makeTranslation(((L.x0 + t * L.v) % 160 + 160) % 160 - 80, L.y + Math.sin(t * 0.7 + i) * 0.3, L.z); pods.setMatrixAt(i, mtx); });
    pods.instanceMatrix.needsUpdate = true;
  });
  if (s.rain) {
    const rainM = new THREE.ShaderMaterial({
      uniforms: { uTime: ctx.time },
      vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform float uTime; varying vec3 vW; float h(float n){ return fract(sin(n * 91.7) * 43758.5); }
        void main(){ float c = floor(vW.x * 5.0), r = h(c); float s = step(0.82, r) * smoothstep(0.75, 1.0, fract(vW.y * 0.25 + uTime * (2.4 + r) + r * 7.0));
          gl_FragColor = vec4(vec3(0.6, 0.7, 0.85) * s * 0.35, 1.0); }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    addPlane(ctx, rainM, 60, 40, 0, -6, -RZ - 3);
    addPlane(ctx, rainM, 60, 40, 0.7, -6, -RZ - 6.5);
  }
  return movers;
}

export function wallSegs(a0, a1, y0, y1, holes) {
  const out = [];
  const hs = holes.slice().sort((p, q) => p[0] - q[0]);
  let a = a0;
  for (const [h0, h1, hy0, hy1] of hs) {
    if (h0 > a) out.push([a, h0, y0, y1]);
    if (hy0 > y0) out.push([h0, h1, y0, hy0]);
    if (hy1 < y1) out.push([h0, h1, hy1, y1]);
    a = h1;
  }
  if (a < a1) out.push([a, a1, y0, y1]);
  return out;
}

// split level: the bed sits on a raised dais with a lit step edge
function dais(ctx, s, bx, bz, bl, by, wood) {
  const { batch, M, col } = ctx, w = 2.3, d = bl + 0.9, x = s.RX - w / 2, z = bz + 0.2;
  batch.put(box(w, by, d), wood, V(x, by / 2, z), 0, null, { color: s.lux ? C(0.16, 0.12, 0.1) : s.trim.clone().multiplyScalar(1.5) });
  batch.put(box(w, by / 2, 0.42), wood, V(x, by / 4, z + d / 2 + 0.21), 0, null, { color: s.lux ? C(0.2, 0.15, 0.12) : s.trim.clone().multiplyScalar(1.3) });
  batch.put(box(0.04, 0.03, d), s.lux ? M.gold : M.warmGlow, V(s.RX - w + 0.02, by + 0.01, z), 0, null, { cast: false, color: s.lux ? undefined : C(1.0, 0.62, 0.32) });
  batch.put(box(w, 0.03, 0.04), M.warmGlow, V(x, by / 2 - 0.02, z + d / 2 + 0.43), 0, null, { cast: false, color: C(1.0, 0.62, 0.32) });
  col.box(x, z, w / 2, d / 2 + 0.2, 0, 'dais');
}

// the loft's terrace balcony past the glass doors: deck, glass rail, planters
function balcony(ctx, s, wood, ceramic) {
  const { batch, M } = ctx, { RZ } = s, [w0, w1] = s.win, bw = (w1 - w0) * 0.78, bx = w0 + bw / 2 + 0.2, bd = 2.4, bz = -RZ - 0.11 - bd / 2;
  batch.put(box(bw, 0.24, bd), M.stone, V(bx, -0.12, bz), 0, null, { cast: false, color: C(0.62, 0.56, 0.48) });
  for (let x = bx - bw / 2 + 0.3; x < bx + bw / 2; x += 0.3) batch.put(box(0.26, 0.03, bd - 0.1), wood, V(x, 0.015, bz), 0, null, { cast: false, color: C(0.5, 0.36, 0.24) });
  batch.put(box(bw, 0.4, 0.3), M.stone, V(bx, -0.4, bz), 0, null, { cast: false, color: C(0.42, 0.38, 0.33) });
  const rail = new THREE.MeshStandardMaterial({ color: 0xbfd8e0, transparent: true, opacity: 0.22, roughness: 0.1, metalness: 0.2, depthWrite: false });
  const rg = new THREE.PlaneGeometry(bw, 0.95); rg.translate(bx, 0.5, bz - bd / 2 + 0.05);
  const rm = new THREE.Mesh(rg, rail); rm.renderOrder = 2; ctx.scene.add(rm);
  batch.put(box(bw, 0.05, 0.08), M.chrome, V(bx, 1.0, bz - bd / 2 + 0.05), 0, null, { cast: false });
  const R = rng(57);
  for (const [px, pz] of [[bx - bw / 2 + 0.45, bz - 0.4], [bx + bw / 2 - 0.45, bz - 0.5], [bx - 0.6, bz - bd / 2 + 0.35]]) {
    batch.put(box(0.7, 0.5, 0.5), ceramic, V(px, 0.25, pz), 0, null, { cast: false, color: C(0.84, 0.8, 0.74) });
    for (let i = 0; i < 7; i++) {
      const leaf = new THREE.SphereGeometry(0.22 + R() * 0.12, 7, 5); leaf.scale(1, 0.7, 1);
      batch.put(leaf, M.foliage, V(px + (R() - 0.5) * 0.6, 0.6 + R() * 0.35, pz + (R() - 0.5) * 0.35), R() * 6, null, { cast: false, color: C(0.4 + R() * 0.2, 0.68 + R() * 0.2, 0.3) });
    }
  }
  batch.put(box(1.6, 0.08, 0.6), wood, V(bx + 0.8, 0.35, bz + 0.1), -0.2, null, { cast: false, color: C(0.55, 0.4, 0.27) });
  batch.put(box(1.5, 0.14, 0.55), M.foliage, V(bx + 0.8, 0.45, bz + 0.1), -0.2, null, { cast: false, color: C(0.9, 0.86, 0.78) });
}

// tiers 4–5: a sofa facing the view, a low table and a floor lamp (penthouse: gold legs, a bar cart and a palm)
function lounge(ctx, s, { wood, fabric, ceramic, pools, L, bx }) {
  const { batch, M, col } = ctx, sx = -0.6, sz = 1.2, lux = s.lux;
  const sofa = s.sofa || (lux ? C(0.82, 0.76, 0.66) : C(0.36, 0.46, 0.42));
  batch.put(box(2.6, 0.38, 0.95), fabric, V(sx, 0.24, sz), 0, null, { color: sofa });
  batch.put(box(2.6, 0.55, 0.22), fabric, V(sx, 0.6, sz + 0.38), 0, null, { color: sofa.clone().multiplyScalar(0.92) });
  for (const k of [-1, 1]) batch.put(box(0.22, 0.52, 0.95), fabric, V(sx + k * 1.3, 0.34, sz), 0, null, { color: sofa.clone().multiplyScalar(0.9) });
  for (let i = 0; i < 3; i++) batch.put(box(0.78, 0.14, 0.72), fabric, V(sx - 0.82 + i * 0.82, 0.48, sz - 0.05), 0, null, { color: sofa.clone().multiplyScalar(1.06) });
  batch.put(box(0.42, 0.36, 0.12), fabric, V(sx - 0.9, 0.7, sz + 0.2), 0.2, null, { color: lux ? C(0.75, 0.5, 0.2) : C(0.85, 0.6, 0.35) });
  batch.put(box(0.42, 0.36, 0.12), fabric, V(sx + 0.95, 0.7, sz + 0.2), -0.25, null, { color: lux ? C(0.2, 0.22, 0.3) : C(0.9, 0.85, 0.75) });
  col.box(sx, sz, 1.42, 0.5, 0, 'sofa');
  const tz = sz - 1.25;
  batch.put(box(1.3, 0.05, 0.7), lux ? ceramic : wood, V(sx, 0.4, tz), 0, null, { color: lux ? C(0.12, 0.12, 0.13) : s.trim.clone().multiplyScalar(1.4) });
  for (const [ax, az] of [[-0.58, -0.28], [0.58, -0.28], [-0.58, 0.28], [0.58, 0.28]]) batch.put(box(0.04, 0.38, 0.04), lux ? M.gold : wood, V(sx + ax, 0.19, tz + az), 0, null, { cast: false, color: lux ? undefined : s.trim });
  batch.put(cyl(0.06, 0.05, 0.16, sx + 0.3, 0.43, tz, 10), ceramic, V(0, 0, 0), 0, null, { color: C(0.9, 0.88, 0.84) });
  batch.put(box(0.3, 0.05, 0.22), fabric, V(sx - 0.25, 0.45, tz + 0.05), 0.3, null, { color: C(0.7, 0.25, 0.25) });
  col.box(sx, tz, 0.66, 0.36, 0, 'table');
  const lx = sx + 1.75, lz = sz + 0.2;
  batch.put(cyl(0.16, 0.18, 0.04, lx, 0, lz, 14), M.darkMetal, V(0, 0, 0), 0, null, { cast: false });
  batch.put(box(0.03, 1.55, 0.03), lux ? M.gold : M.darkMetal, V(lx, 0.8, lz), 0, null, { cast: false });
  batch.put(cyl(0.2, 0.26, 0.28, lx, 1.5, lz, 14), fabric, V(0, 0, 0), 0, null, { cast: false, color: C(1.4, 1.1, 0.75) });
  pools.push([sx, sz - 0.3, 2.6, lux ? [0.75, 0.5, 0.25] : [0.6, 0.45, 0.28]], [lx, lz, 1.5, [0.9, 0.6, 0.35]]);
  const dx = 2.7, dz = 2.0;
  batch.put(box(1.8, 0.06, 0.95), lux ? ceramic : wood, V(dx, 0.76, dz), 0, null, { color: lux ? C(0.92, 0.9, 0.86) : s.trim.clone().multiplyScalar(1.5) });
  batch.put(box(0.12, 0.74, 0.5), lux ? M.gold : wood, V(dx - 0.6, 0.37, dz), 0, null, { cast: false, color: lux ? undefined : s.trim });
  batch.put(box(0.12, 0.74, 0.5), lux ? M.gold : wood, V(dx + 0.6, 0.37, dz), 0, null, { cast: false, color: lux ? undefined : s.trim });
  for (const [cx, cz, r] of [[dx - 0.45, dz - 0.72, 0], [dx + 0.45, dz - 0.72, 0], [dx - 0.45, dz + 0.72, Math.PI], [dx + 0.45, dz + 0.72, Math.PI]]) {
    batch.put(box(0.44, 0.07, 0.44), fabric, V(cx, 0.46, cz), r, null, { color: lux ? C(0.24, 0.2, 0.18) : C(0.75, 0.62, 0.45) });
    batch.put(box(0.44, 0.5, 0.06), fabric, V(cx, 0.72, cz + (r ? 0.2 : -0.2)), r, null, { color: lux ? C(0.24, 0.2, 0.18) : C(0.75, 0.62, 0.45) });
    batch.put(box(0.04, 0.44, 0.04), M.darkMetal, V(cx, 0.22, cz), 0, null, { cast: false });
  }
  batch.put(cyl(0.12, 0.08, 0.1, dx, 0.84, dz, 12), ceramic, V(0, 0, 0), 0, null, { color: lux ? C(0.95, 0.75, 0.35) : C(0.85, 0.85, 0.8) });
  for (const k of [-0.45, 0.45]) {
    batch.put(box(0.01, s.RH - 2.1, 0.01), M.darkMetal, V(dx + k, 2.1 + (s.RH - 2.1) / 2, dz), 0, null, { cast: false });
    batch.put(new THREE.SphereGeometry(0.14, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), lux ? M.gold : M.darkMetal, V(dx + k, 2.12, dz), 0, null, { cast: false, color: lux ? undefined : C(0.2, 0.2, 0.22) });
    batch.put(new THREE.SphereGeometry(0.06, 8, 6), M.warmGlow, V(dx + k, 2.07, dz), 0, null, { cast: false, color: C(1.4, 0.95, 0.55) });
  }
  col.box(dx, dz, 0.95, 0.85, 0, 'dining');
  pools.push([dx, dz, 1.7, [0.85, 0.58, 0.32]]);
  if (lux && !s.dome) {
    const c = makeCanvas(512, 320), g = c.getContext('2d');
    g.fillStyle = '#1c1a22'; g.fillRect(0, 0, 512, 320);
    g.strokeStyle = '#c8973e'; g.lineWidth = 10; g.strokeRect(18, 18, 476, 284); g.lineWidth = 3; g.strokeRect(38, 38, 436, 244);
    g.strokeStyle = 'rgba(200,151,62,0.5)'; g.lineWidth = 2;
    for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(256, 160, 30 + i * 22, 14 + i * 13, 0, 0, 7); g.stroke(); }
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.8), new THREE.MeshStandardMaterial({ map: canvasTexture(c), roughness: 0.95 }));
    rug.rotation.x = -Math.PI / 2; rug.position.set(sx, 0.011, sz - 0.6); rug.receiveShadow = true; ctx.scene.add(rug);
  }
  if (lux) {
    const cx = bx - 1.9, cz = -s.RZ + 3.6;
    batch.put(box(0.8, 0.04, 0.42), M.gold, V(cx, 0.85, cz), 0, null, { cast: false });
    batch.put(box(0.8, 0.04, 0.42), M.gold, V(cx, 0.35, cz), 0, null, { cast: false });
    for (const [ax, az] of [[-0.38, -0.19], [0.38, -0.19], [-0.38, 0.19], [0.38, 0.19]]) batch.put(box(0.03, 0.85, 0.03), M.gold, V(cx + ax, 0.43, cz + az), 0, null, { cast: false });
    const R = rng(8);
    for (let i = 0; i < 6; i++) batch.put(cyl(0.035, 0.045, 0.24 + R() * 0.1, cx - 0.3 + i * 0.12, 0.87, cz + (R() - 0.5) * 0.2, 8), M.warmGlow, V(0, 0, 0), 0, null, { cast: false, color: C(...[[1.0, 0.6, 0.2], [0.4, 0.9, 0.5], [0.9, 0.3, 0.5], [1.0, 0.85, 0.5]][i % 4]) });
    col.box(cx, cz, 0.45, 0.26, 0, 'cart');
    const px = s.RX - 0.6, pz = -s.RZ + 4.3;
    batch.put(cyl(0.3, 0.24, 0.6, px, 0, pz, 16), ceramic, V(0, 0, 0), 0, null, { color: C(0.15, 0.14, 0.13) });
    batch.put(box(0.62, 0.03, 0.62), M.gold, V(px, 0.6, pz), Math.PI / 4, null, { cast: false });
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * Math.PI * 2, f = new THREE.ConeGeometry(0.16, 1.2, 4); f.rotateZ(Math.PI / 2 - 0.5); f.translate(0.5, 0, 0); f.rotateY(a);
      batch.put(f, M.foliage, V(px, 1.6 + R() * 0.4, pz), 0, null, { cast: false, color: C(0.35, 0.6 + R() * 0.2, 0.3) });
    }
    batch.put(cyl(0.05, 0.07, 1.6, px, 0.6, pz, 8), wood, V(0, 0, 0), 0, null, { cast: false, color: C(0.45, 0.35, 0.22) });
    col.circle(px, pz, 0.4, 'palm');
  }
}

// tier 6: steel and brass — a launch board, cable-hung pendants, a model shuttle on a plinth
function skysuiteExtras(ctx, s, pools) {
  const { batch, M, col, scene } = ctx, { RX, RZ, RH } = s;
  const c = makeCanvas(768, 384), g = c.getContext('2d');
  g.fillStyle = '#0a0d12'; g.fillRect(0, 0, 768, 384);
  g.fillStyle = '#ffb347'; g.font = 'bold 40px monospace'; g.fillText('PORTSIDE · DEPARTURES', 30, 60);
  const rows = [['21:40', 'PAD 3', 'ORBIT RING', 'BOARDING'], ['22:15', 'PAD 1', 'LUNA GATE', 'ON TIME'], ['23:05', 'PAD 3', 'FREIGHT 9', 'ON TIME'], ['00:30', 'PAD 2', 'HIGH DOCK', 'DELAYED']];
  g.font = '30px monospace';
  rows.forEach((r, i) => { g.fillStyle = i ? '#cfe6ff' : '#7dffb0'; r.forEach((t, k) => g.fillText(t, 30 + [0, 130, 260, 530][k], 130 + i * 62)); });
  const board = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.0), createHoloMaterial(c, { bright: 2.2, alpha: 0.95, time: ctx.time, tint: [1.0, 1.0, 1.05] }));
  board.position.set(-RX + 0.09, 2.55, -0.6); board.rotation.y = Math.PI / 2; scene.add(board);
  batch.put(box(0.05, 1.1, 2.1), M.darkMetal, V(-RX + 0.02, 2.55, -0.6), 0, null, { cast: false });
  for (const z of [-RZ + 0.2]) batch.put(box(RX * 2, 0.3, 0.16), M.darkMetal, V(0, RH - 0.2, z), 0, null, { cast: false, color: C(0.22, 0.22, 0.24) });
  for (const x of [-RX + 0.1, RX - 0.1]) batch.put(box(0.16, 0.3, RZ * 2), M.darkMetal, V(x, RH - 0.2, 0), 0, null, { cast: false, color: C(0.22, 0.22, 0.24) });
  const mx = -4.2, mz = -RZ + 2.9;
  batch.put(cyl(0.38, 0.42, 0.9, mx, 0, mz, 16), M.darkMetal, V(0, 0, 0), 0, null, { color: C(0.16, 0.16, 0.18) });
  batch.put(cyl(0.44, 0.44, 0.04, mx, 0.9, mz, 16), M.gold, V(0, 0, 0), 0, null, { cast: false });
  const model = shuttle(0.06); model.position.set(mx, 1.22, mz); model.rotation.set(-0.5, 0.7, 0, 'YXZ'); scene.add(model);
  col.circle(mx, mz, 0.45, 'plinth');
  pools.push([mx, mz, 1.2, [0.9, 0.6, 0.3]]);
  // a painted landing pad on the floor and runway edge lights toward the glass: reads as Portside from the room camera
  const p = makeCanvas(512, 512), q = p.getContext('2d');
  q.translate(256, 256); q.strokeStyle = '#ffb347'; q.lineWidth = 14; q.beginPath(); q.arc(0, 0, 236, 0, 7); q.stroke();
  q.lineWidth = 5; q.setLineDash([26, 18]); q.beginPath(); q.arc(0, 0, 196, 0, 7); q.stroke(); q.setLineDash([]);
  q.fillStyle = '#ffb347';
  for (let k = 0; k < 4; k++) { q.save(); q.rotate(k * Math.PI / 2); q.beginPath(); q.moveTo(-26, -170); q.lineTo(0, -140); q.lineTo(26, -170); q.lineTo(26, -150); q.lineTo(0, -120); q.lineTo(-26, -150); q.fill(); q.restore(); }
  q.font = 'bold 150px monospace'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = 'rgba(255,179,71,0.9)'; q.fillText('T9', 0, 8);
  const pt = canvasTexture(p);
  const pad = new THREE.Mesh(new THREE.CircleGeometry(1.45, 40), new THREE.MeshStandardMaterial({ map: pt, emissiveMap: pt, emissive: new THREE.Color(0.7, 0.42, 0.16), transparent: true, depthWrite: false, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 }));
  pad.rotation.x = -Math.PI / 2; pad.position.set(2.1, 0.012, 2.9); pad.receiveShadow = true; scene.add(pad);
  for (const x of [-RX + 0.55, RX - 0.55]) for (let z = -RZ + 1.6; z < RZ - 0.3; z += 0.9) batch.put(box(0.16, 0.025, 0.07), M.warmGlow, V(x, 0.012, z), 0, null, { cast: false, color: C(1.0, 0.62, 0.25) });
}

// tier 7: a brass-ribbed dome over the room and a telescope that slowly tracks the sky
function observatoryExtras(ctx, s, { pools, movers, ceramic }) {
  const { batch, M, col, scene } = ctx, { RX, RZ, RH } = s, R = RX - 0.1, sy = 0.42;
  for (let k = 0; k <= 8; k++) {
    const a = -Math.PI / 2 + k * Math.PI / 8;
    const g = new THREE.TorusGeometry(R, 0.06, 5, 36, Math.PI / 2); g.scale(1, sy, 1); g.rotateY(Math.PI / 2 + a);
    batch.put(g, M.gold, V(0, RH, 0), 0, null, { cast: false });
  }
  const rim = new THREE.TorusGeometry(R, 0.09, 6, 48, Math.PI); rim.rotateX(Math.PI / 2); rim.rotateY(Math.PI);
  batch.put(rim, M.gold, V(0, RH, 0), 0, null, { cast: false });
  const oc = new THREE.TorusGeometry(0.9, 0.08, 6, 24, Math.PI); oc.rotateX(Math.PI / 2); oc.rotateY(Math.PI);
  batch.put(oc, M.gold, V(0, RH + R * sy - 0.05, 0), 0, null, { cast: false });
  const tx = -3.2, tz = -RZ + 2.4;
  batch.put(cyl(1.3, 1.4, 0.22, tx, 0, tz, 28), ceramic, V(0, 0, 0), 0, null, { color: C(0.2, 0.22, 0.28) });
  batch.put(new THREE.TorusGeometry(1.32, 0.03, 4, 40).rotateX(Math.PI / 2), M.gold, V(tx, 0.23, tz), 0, null, { cast: false });
  batch.put(cyl(0.22, 0.32, 1.3, tx, 0.22, tz, 14), M.darkMetal, V(0, 0, 0), 0, null, { color: C(0.18, 0.18, 0.2) });
  const head = new THREE.Group(); head.position.set(tx, 1.6, tz); scene.add(head);
  const brass = new THREE.MeshStandardMaterial({ color: 0xc89a48, roughness: 0.3, metalness: 1, envMapIntensity: 1.1 });
  const tubeM = new THREE.MeshStandardMaterial({ color: 0xe8e4da, roughness: 0.35, metalness: 0.2, envMapIntensity: 0.9 });
  const fork = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 0.18), brass); fork.position.y = -0.05; head.add(fork);
  const tilt = new THREE.Group(); tilt.position.y = 0.2; head.add(tilt);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.26, 3.0, 20).rotateX(Math.PI / 2).translate(0, 0, -0.5), tubeM); tilt.add(tube);
  for (const z of [-1.9, -0.6, 0.85]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.035, 6, 24), brass); r.position.z = z; tilt.add(r); }
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.27, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.3, 0.5, 1.0).multiplyScalar(1.6) })); lens.position.z = -2.0; lens.rotation.y = Math.PI; tilt.add(lens);
  const ep = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.3, 8), brass); ep.position.set(0.25, 0.12, 0.9); ep.rotation.z = Math.PI / 2; tilt.add(ep);
  col.circle(tx, tz, 1.4, 'telescope');
  ctx.interactables.push({ id: 'window', label: 'Telescope', x: tx + 1.6, z: tz + 0.8, r: 1.1 });
  pools.push([tx, tz, 2.2, [0.35, 0.45, 0.9]]);
  movers.push((t) => { head.rotation.y = 0.35 + Math.sin(t * 0.05) * 0.25; tilt.rotation.x = 0.55 + Math.sin(t * 0.037) * 0.08; });
  const c = makeCanvas(512, 512), g = c.getContext('2d');
  g.fillStyle = '#0b1020'; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = '#c8973e'; g.lineWidth = 6; g.beginPath(); g.arc(256, 256, 236, 0, 7); g.stroke();
  g.lineWidth = 1.5; g.strokeStyle = 'rgba(200,151,62,0.6)';
  for (let r = 60; r < 236; r += 44) { g.beginPath(); g.arc(256, 256, r, 0, 7); g.stroke(); }
  for (let a = 0; a < 12; a++) { g.beginPath(); g.moveTo(256, 256); g.lineTo(256 + Math.cos(a * Math.PI / 6) * 236, 256 + Math.sin(a * Math.PI / 6) * 236); g.stroke(); }
  const RR = rng(77); g.fillStyle = '#ffe9b0';
  for (let i = 0; i < 140; i++) { const a = RR() * 7, r = Math.sqrt(RR()) * 230; g.beginPath(); g.arc(256 + Math.cos(a) * r, 256 + Math.sin(a) * r, 0.8 + RR() * 2.2, 0, 7); g.fill(); }
  const mt = canvasTexture(c);
  const map = new THREE.Mesh(new THREE.CircleGeometry(2.5, 64), new THREE.MeshStandardMaterial({ map: mt, emissiveMap: mt, emissive: new THREE.Color(0.75, 0.62, 0.4), roughness: 0.6 }));
  map.rotation.x = -Math.PI / 2; map.position.set(-0.6, 0.012, 0.6); map.receiveShadow = true; scene.add(map);
  // the dome's footprint traced in cyan on the floor
  const fr = new THREE.TorusGeometry(RX - 0.6, 0.03, 4, 96); fr.rotateX(Math.PI / 2); fr.scale(1, 1, (RZ - 0.45) / (RX - 0.6));
  batch.put(fr, M.blueGlow, V(0, 0.02, 0), 0, null, { cast: false, color: C(0.12, 0.3, 0.55) });
}

export function buildSandboxHome(ctx, sb) {
  const tier = ROOM_SPECS[sb.tier] ? sb.tier : 'capsule', s = ROOM_SPECS[tier], look = sb.look || {};
  const { batch, M, col, scene } = ctx;
  const { RX, RZ, RH } = s, [w0, w1, wy0, wy1] = s.win;
  const L = roomLayout(tier);
  const min0 = sb.clock?.()?.minute, sun0 = sunOf(min0);
  const night = { value: nightOf(min0) }, dusk = { value: sun0.dusk }, sunY = { value: sun0.sunY };
  ctx.gather ||= [];
  const fabric = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, metalness: 0 }); fabric.userData.uber = true;
  const wood = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, metalness: 0 }); wood.userData.uber = true;
  const ceramic = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, metalness: 0, envMapIntensity: 1.1 }); ceramic.userData.uber = true;

  const floorTex = canvasTexture(floorCanvas(s.floor, 30)); floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(RX * 2 / 2.4, RZ * 2 / 2.4);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(RX * 2, RZ * 2), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.42, metalness: 0, envMapIntensity: 0.9 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  batch.put(box(RX * 2 + 0.5, 0.5, RZ * 2 + 0.25), M.darkMetal, V(0, -0.26, -0.12), 0, null, { cast: false, color: s.shell });
  batch.put(box(RX * 2 + 0.5, 0.06, 0.06), M.warmGlow, V(0, -0.04, RZ + 0.02), 0, null, { cast: false, color: C(0.9, 0.55, 0.3) });

  const wallTex = canvasTexture(wallCanvas(s.wall, 7)); wallTex.wrapS = wallTex.wrapT = THREE.RepeatWrapping;
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.85, metalness: 0, envMapIntensity: 0.6 });
  const panel = (len, h, uOff, vOff) => { const g = new THREE.PlaneGeometry(len, h); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uOff + uv.getX(i) * len) / 1.6, (vOff + uv.getY(i) * h) / 1.6); return g; };
  const T = 0.22;
  const doorZ = L.door.z, doorW = 1.15, doorH = 2.25;
  const walls = [
    { axis: 'x', at: -RZ, a0: -RX, a1: RX, holes: [[w0, w1, wy0, wy1]] },
    { axis: 'z', at: -RX, a0: -RZ, a1: RZ, holes: [] },
    { axis: 'z', at: RX, a0: -RZ, a1: RZ, holes: [[doorZ - doorW / 2, doorZ + doorW / 2, 0, doorH]] },
  ];
  for (const w of walls) {
    for (const [a, b, y0, y1] of wallSegs(w.a0, w.a1, 0, RH, w.holes)) {
      const g = panel(b - a, y1 - y0, a, y0), cx = (a + b) / 2, cy = (y0 + y1) / 2;
      if (w.axis === 'x') g.translate(cx, cy, w.at);
      else { g.rotateY(w.at < 0 ? Math.PI / 2 : -Math.PI / 2); g.translate(w.at, cy, cx); }
      const m = new THREE.Mesh(g, wallMat); m.receiveShadow = true; scene.add(m);
      const sh = w.axis === 'x' ? box(b - a, y1 - y0, T, cx, cy, w.at - T / 2 - 0.005) : box(T, y1 - y0, b - a, w.at + Math.sign(w.at) * (T / 2 + 0.005), cy, cx);
      batch.add(sh, M.stone, { cast: false, color: s.shell });
    }
    const capLen = w.a1 - w.a0 + T * 2, cap = w.axis === 'x' ? box(capLen, 0.08, T + 0.04, 0, RH + 0.04, w.at - T / 2) : box(T + 0.04, 0.08, capLen - T, w.at + Math.sign(w.at) * T / 2, RH + 0.04, (w.a0 + w.a1) / 2 - T / 2);
    batch.add(cap, wood, { cast: false, color: s.trim });
    const base = w.axis === 'x' ? box(w.a1 - w.a0, 0.12, 0.03, 0, 0.06, w.at + 0.015) : box(0.03, 0.12, w.a1 - w.a0, w.at - Math.sign(w.at) * 0.015, 0.06, 0);
    batch.add(base, wood, { cast: false, color: s.trim });
  }
  batch.put(box(RX * 2, 0.05, 0.08), M.warmGlow, V(0, RH - 0.06, -RZ + 0.05), 0, null, { cast: false, color: C(1.0, 0.62, 0.32) });

  // window: frame, sill, glass, the view
  const ww = w1 - w0, wc = (w0 + w1) / 2, wh = wy1 - wy0, wyc = (wy0 + wy1) / 2;
  for (const x of [w0, w1]) batch.put(box(0.1, wh + 0.1, T + 0.06), wood, V(x, wyc, -RZ - T / 2), 0, null, { cast: false, color: s.trim });
  batch.put(box(ww + 0.2, 0.1, T + 0.06), wood, V(wc, wy1, -RZ - T / 2), 0, null, { cast: false, color: s.trim });
  batch.put(box(ww + 0.3, 0.07, T + 0.3), wood, V(wc, wy0 - 0.03, -RZ + 0.02), 0, null, { cast: false, color: s.trim.clone().multiplyScalar(1.4) });
  const mull = s.mull || (tier === 'capsule' ? 2 : tier === 'studio' ? 3 : 4);
  if (s.steel) for (let i = 1; i < mull; i++) { const x = w0 + ww * i / mull; batch.put(box(0.06, s.RH, 0.26), M.darkMetal, V(x, s.RH / 2, -RZ - 0.02), 0, null, { cast: false, color: C(0.34, 0.33, 0.32) }); for (const dz of [-0.12, 0.12]) batch.put(box(0.12, s.RH, 0.03), M.darkMetal, V(x, s.RH / 2, -RZ - 0.02 + dz), 0, null, { cast: false, color: C(0.4, 0.38, 0.36) }); for (const y of [wy0 + 0.03, s.RH - 0.3]) batch.put(box(0.24, 0.05, 0.3), M.gold, V(x, y, -RZ - 0.02), 0, null, { cast: false }); }
  else for (let i = 1; i < mull; i++) batch.put(box(s.lux ? 0.07 : 0.05, wh, 0.06), s.lux ? M.gold : wood, V(w0 + ww * i / mull, wyc, -RZ - 0.04), 0, null, { cast: false, color: s.lux ? undefined : s.trim });
  if (tier !== 'apartment' && !s.spill) batch.put(box(ww, 0.04, 0.05), wood, V(wc, wy0 + wh * 0.62, -RZ - 0.04), 0, null, { cast: false, color: s.trim });
  const glass = addPlane(ctx, glassMaterial(ctx, s.rain, night), ww, wh, wc, wyc, -RZ - 0.06);
  glass.renderOrder = 2;
  const vu = { night, dusk, sunY };
  const vista = VISTA[s.view] ? buildVistaView(ctx, s, vu) : null;
  const movers = vista ? vista.movers : buildView(ctx, s, night);
  if (s.balcony) balcony(ctx, s, wood, ceramic);

  // bed: the body lies in its rig
  const bx = RX - 0.85, bz = -RZ + 1.35, bed = look.bed, bl = 2.3, by = s.dais || 0;
  if (by) dais(ctx, s, bx, bz, bl, by, wood);
  if (tier === 'capsule' && bed !== 'rigbed') {
    batch.put(box(1.4, 0.55, bl + 0.1), ceramic, V(bx, 0.28 + by, bz), 0, null, { color: C(0.88, 0.86, 0.82) });
    batch.put(box(1.4, 1.2, 0.12), ceramic, V(bx, 0.9 + by, bz - bl / 2), 0, null, { color: C(0.88, 0.86, 0.82) });
    const hood = new THREE.CylinderGeometry(0.7, 0.7, 0.9, 16, 1, true, Math.PI / 2, Math.PI); hood.rotateX(Math.PI / 2);
    batch.put(hood, ceramic, V(bx, 0.55 + by, bz - bl / 2 + 0.5), 0, null, { color: C(0.85, 0.83, 0.8) });
    batch.put(box(1.36, 0.04, 0.04), M.warmGlow, V(bx, 1.22 + by, bz - bl / 2 + 0.95), 0, null, { cast: false, color: C(1.1, 0.7, 0.4) });
  } else {
    batch.put(box(1.5, 0.3, bl + 0.1), wood, V(bx, 0.15 + by, bz), 0, null, { color: s.trim.clone().multiplyScalar(1.2) });
    batch.put(box(1.6, 1.0, 0.1), bed === 'rigbed' ? fabric : wood, V(bx, 0.7 + by, bz - bl / 2 - 0.02), 0, null, { color: bed === 'rigbed' ? C(0.26, 0.3, 0.42) : s.trim });
  }
  const mattress = bed ? C(0.93, 0.9, 0.84) : C(0.55, 0.57, 0.6);
  batch.put(box(1.25, bed ? 0.24 : 0.12, bl - 0.15), fabric, V(bx, 0.62 - (tier === 'capsule' && bed !== 'rigbed' ? 0 : 0.22) + by, bz), 0, null, { color: mattress });
  const top = tier === 'capsule' && bed !== 'rigbed' ? 0.75 : 0.55;
  // the sleeper stand-in (pillow, head, blanket) shows until the real body (js/game/body.js, Sandbox) has loaded
  const sleeper = new THREE.Group(), bodyProps = new THREE.Group(), blanketCol = bed ? C(0.62, 0.32, 0.3) : C(0.35, 0.42, 0.55);
  const part = (grp, g, m, col, x, y, z) => { const o = new THREE.Mesh(g, m.clone()); o.material.color.copy(col); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; grp.add(o); return o; };
  part(sleeper, new THREE.CapsuleGeometry(0.2, 0.3, 4, 10).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), fabric, C(0.96, 0.94, 0.9), bx, top + 0.08 + by, bz - bl / 2 + 0.35);
  part(sleeper, new THREE.SphereGeometry(0.13, 12, 10), ceramic, C(0.78, 0.6, 0.5), bx, top + 0.18 + by, bz - bl / 2 + 0.55);
  part(sleeper, new THREE.SphereGeometry(0.14, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), fabric, C(0.14, 0.09, 0.07), bx, top + 0.2 + by, bz - bl / 2 + 0.52);
  const blanket = new THREE.CapsuleGeometry(0.34, 1.0, 4, 12); blanket.rotateX(Math.PI / 2); blanket.scale(1.45, 0.45, 1);
  part(sleeper, blanket, fabric, blanketCol, bx, top + 0.1 + by, bz + 0.25);
  const mTop = 0.62 - (tier === 'capsule' && bed !== 'rigbed' ? 0 : 0.22) + by + (bed ? 0.12 : 0.06);
  part(bodyProps, new THREE.BoxGeometry(0.62, 0.07, 0.36), fabric, C(0.96, 0.94, 0.9), bx, mTop + 0.035, bz - bl / 2 + 0.3);
  part(bodyProps, new THREE.BoxGeometry(1.18, 0.07, 0.42), fabric, blanketCol, bx, mTop + 0.035, bz + bl / 2 - 0.34);
  bodyProps.visible = false;
  scene.add(sleeper, bodyProps);
  ctx.homeBed = { x: bx, y: mTop, z: bz, head: { x: bx, y: mTop + 0.17, z: bz - bl / 2 + 0.36 }, len: bl, sleeper, props: bodyProps, tier };
  batch.put(new THREE.TorusGeometry(0.17, 0.03, 6, 20, Math.PI), M.chrome, V(bx, top + 0.3 + by, bz - bl / 2 + 0.55), Math.PI / 2, null, { cast: false });
  batch.put(box(0.18, 0.04, 0.04), M.blueGlow, V(bx, top + 0.44 + by, bz - bl / 2 + 0.55), Math.PI / 2, null, { cast: false });
  for (const k of [0, 1]) cable(ctx, [bx - 0.1 + k * 0.2, top + 0.35 + by, bz - bl / 2 + 0.5], [bx - 0.3 + k * 0.5, RH - 0.3, -RZ + 0.05], 0.3, 0.02, M.darkMetal);
  if (bed === 'rigbed') {
    batch.put(box(0.06, 1.2, 0.06), M.chrome, V(bx - 0.65, 1.1 + by, bz - bl / 2 + 0.2), 0, null, { cast: false });
    batch.put(new THREE.SphereGeometry(0.12, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.warmGlow, V(bx - 0.5, 1.68 + by, bz - bl / 2 + 0.3), 0, null, { cast: false, color: C(1.2, 0.8, 0.45) });
    for (const sx of [-1, 1]) batch.put(box(0.12, 0.5, bl), fabric, V(bx + sx * 0.72, 0.42 + by, bz), 0, null, { color: C(0.26, 0.3, 0.42) });
  }
  const vit = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.3), createHoloMaterial(HOLO_ART.sign('HR 58 • LINK OK', 1024, 300), { bright: 2.2, alpha: 0.9, time: ctx.time, tint: [0.6, 1.1, 0.8] }));
  vit.position.set(RX - 0.02, 1.5 + by, bz + 0.2); vit.rotation.y = -Math.PI / 2; scene.add(vit);
  col.box(bx, bz, 0.78, bl / 2 + 0.05, 0, 'bed');
  ctx.interactables.push({ id: 'bed', label: 'Sleep till morning', x: bx - 1.1, z: bz + 0.4, r: 1.3 });

  // frame cradle
  const fx = L.pad.x, fz = L.pad.z;
  const ring = ctx.makePadRing(0.85, [0.45, 0.85, 1.0], true); ring.position.set(fx, 0.03, fz); scene.add(ring);
  if (look.cradle) {
    const arch = new THREE.TorusGeometry(1.05, 0.07, 8, 28, Math.PI);
    batch.put(arch, M.chrome, V(fx, 0.05, fz - 0.55), 0, null, { cast: false });
    const halo = new THREE.TorusGeometry(0.6, 0.025, 6, 40); halo.rotateX(Math.PI / 2);
    batch.put(halo, M.blueGlow, V(fx, 2.05, fz), 0, null, { cast: false });
    batch.put(cyl(1.0, 1.05, 0.08, 0, 0, 0, 28), M.stone, V(fx, 0, fz), 0, null, { cast: false, color: C(0.62, 0.64, 0.68) });
  } else {
    batch.put(cyl(0.95, 1.0, 0.06, 0, 0, 0, 28), M.stone, V(fx, 0, fz), 0, null, { cast: false, color: C(0.45, 0.47, 0.5) });
    batch.put(box(1.3, 1.1, 0.16), M.stone, V(fx, 0.55, fz - 0.65), 0, null, { color: C(0.5, 0.52, 0.56) });
    batch.put(box(1.1, 0.05, 0.03), M.blueGlow, V(fx, 0.95, fz - 0.56), 0, null, { cast: false });
  }
  col.box(fx, fz - 0.65, 0.68, 0.1, 0, 'rack');
  ctx.interactables.push({ id: 'warehouse', label: 'Frame cradle', x: fx, z: fz, r: 1.3 });

  const slots = dockSlots(tier, sb.dock?.() || 2);
  for (const d of slots) {
    batch.put(cyl(0.24, 0.26, 0.04, 0, 0, 0, 18), M.darkMetal, V(d.x, 0, d.z), 0, null, { cast: false, color: C(0.24, 0.26, 0.3) });
    const ring = new THREE.TorusGeometry(0.2, 0.012, 4, 24); ring.rotateX(Math.PI / 2);
    batch.put(ring, M.blueGlow, V(d.x, 0.045, d.z), 0, null, { cast: false });
    if (!s.spill) {
      batch.put(box(0.07, 0.55, 0.05), M.darkMetal, V(d.x, 0.3, -RZ + 0.05), 0, null, { cast: false, color: C(0.3, 0.32, 0.36) });
      batch.put(box(0.035, 0.06, 0.03), M.blueGlow, V(d.x, 0.52, -RZ + 0.085), 0, null, { cast: false });
    } else batch.put(box(0.3, 0.05, 0.05), M.blueGlow, V(d.x, 0.06, -RZ + 0.22), 0, null, { cast: false });
  }
  if (slots.length) col.box((slots[0].x + slots[slots.length - 1].x) / 2, slots[0].z - 0.05, (slots.length - 1) * 0.31 + 0.26, 0.3, 0, 'dock');

  // terminal desk (west wall, front)
  const tx = -RX + 0.38, tz = L.kiosk.z;
  batch.put(box(0.7, 0.05, 1.5), wood, V(tx, 0.76, tz), 0, null, { color: s.trim.clone().multiplyScalar(1.5) });
  for (const dz of [-0.68, 0.68]) batch.put(box(0.6, 0.76, 0.05), wood, V(tx, 0.38, tz + dz), 0, null, { color: s.trim });
  batch.put(box(0.42, 0.42, 0.42), fabric, V(tx + 0.75, 0.25, tz), 0.3, null, { color: C(0.3, 0.3, 0.34) });
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.78), createHoloMaterial(terminalCanvas(tier), { bright: 2.6, alpha: 0.96, time: ctx.time, tint: [0.9, 1.0, 1.1] }));
  scr.position.set(-RX + 0.03, 1.5, tz); scr.rotation.y = Math.PI / 2; scene.add(scr);
  batch.put(box(0.04, 0.86, 1.33), M.darkMetal, V(-RX + 0.01, 1.5, tz), 0, null, { cast: false });
  batch.put(cyl(0.05, 0.09, 0.35, tx + 0.1, 0.79, tz - 0.55, 10), M.darkMetal, V(0, 0, 0), 0, null, { cast: false });
  batch.put(new THREE.SphereGeometry(0.11, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), M.warmGlow, V(tx + 0.1, 1.15, tz - 0.55), 0, null, { cast: false, color: C(1.1, 0.75, 0.45) });
  col.box(tx, tz, 0.36, 0.76, 0, 'desk');
  ctx.interactables.push({ id: 'terminal', label: 'Room terminal', x: tx + 1.0, z: tz, r: 1.3 });

  // door (east wall, front)
  batch.put(box(0.08, doorH, doorW), M.darkMetal, V(RX + 0.06, doorH / 2, doorZ), 0, null, { cast: false, color: C(0.35, 0.37, 0.4) });
  batch.put(box(0.06, doorH + 0.12, 0.08), M.darkMetal, V(RX - 0.02, doorH / 2, doorZ - doorW / 2 - 0.02), 0, null, { cast: false, color: s.trim });
  batch.put(box(0.06, doorH + 0.12, 0.08), M.darkMetal, V(RX - 0.02, doorH / 2, doorZ + doorW / 2 + 0.02), 0, null, { cast: false, color: s.trim });
  batch.put(box(0.06, 0.08, doorW + 0.12), M.warmGlow, V(RX - 0.02, doorH + 0.05, doorZ), 0, null, { cast: false, color: C(1.0, 0.6, 0.3) });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.2), createHoloMaterial(HOLO_ART.sign(s.door), { bright: 2.2, alpha: 0.9, time: ctx.time }));
  sign.position.set(RX - 0.03, doorH + 0.32, doorZ); sign.rotation.y = -Math.PI / 2; scene.add(sign);
  ctx.interactables.push({ id: 'door', to: 'out', label: 'Head out', x: L.door.x, z: L.door.z, r: 1.2 });

  // keepsakes + art
  const leftRoom = w0 + RX > 1.6;
  const pin = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.98), new THREE.MeshStandardMaterial({ map: canvasTexture(pinboardCanvas()), roughness: 0.85 }));
  if (leftRoom) { pin.position.set((-RX + w0) / 2, 1.65, -RZ + 0.03); }
  else { pin.position.set(-RX + 0.03, 1.65, -0.2); pin.rotation.y = Math.PI / 2; }
  scene.add(pin);
  const artZ = leftRoom ? -0.4 : 0.9;
  if (look.art === 'print') {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.8), new THREE.MeshStandardMaterial({ map: canvasTexture(printCanvas()), roughness: 0.5, emissive: 0x332211, emissiveIntensity: 0.4 }));
    p.position.set(-RX + 0.05, 1.7, artZ); p.rotation.y = Math.PI / 2; scene.add(p);
    batch.put(box(0.05, 0.9, 1.3), wood, V(-RX + 0.02, 1.7, artZ), 0, null, { cast: false, color: C(0.12, 0.1, 0.09) });
  } else if (look.art === 'aquarium') {
    const tex = canvasTexture(aquariumCanvas()); tex.wrapS = THREE.RepeatWrapping;
    const tank = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.8), new THREE.MeshBasicMaterial({ map: tex, color: C(1.3, 1.3, 1.3) }));
    tank.position.set(-RX + 0.14, 1.65, artZ); tank.rotation.y = Math.PI / 2; scene.add(tank);
    batch.put(box(0.16, 0.92, 1.72), M.darkMetal, V(-RX + 0.04, 1.65, artZ), 0, null, { cast: false });
    batch.put(box(0.05, 0.04, 1.6), M.blueGlow, V(-RX + 0.15, 2.08, artZ), 0, null, { cast: false });
    movers.push((t) => { tex.offset.x = (t * 0.015) % 1; });
  }

  // furniture items
  if (look.rug) {
    const c = makeCanvas(384, 256), g = c.getContext('2d'), R = rng(44);
    g.fillStyle = '#7a2e2a'; g.fillRect(0, 0, 384, 256);
    g.fillStyle = '#e8d5b0'; g.fillRect(14, 14, 356, 228); g.fillStyle = '#2d4a5a'; g.fillRect(26, 26, 332, 204);
    for (let i = 0; i < 5; i++) { const x = 64 + i * 64; g.fillStyle = i % 2 ? '#d98a4a' : '#e8d5b0'; g.beginPath(); g.moveTo(x, 70); g.lineTo(x + 26, 128); g.lineTo(x, 186); g.lineTo(x - 26, 128); g.fill(); g.fillStyle = '#7a2e2a'; g.beginPath(); g.arc(x, 128, 7, 0, 7); g.fill(); }
    for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '0,0,0' : '255,240,220'},0.06)`; g.fillRect(R() * 384, R() * 256, 2, 1); }
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.7), new THREE.MeshStandardMaterial({ map: canvasTexture(c), roughness: 0.95 }));
    rug.rotation.x = -Math.PI / 2; rug.position.set(-0.3, 0.012, 0.3); rug.receiveShadow = true; scene.add(rug);
  }
  if (look.shelves) {
    const sx0 = Math.max(w1 + 0.35, bx - 0.9), sx1 = RX - 0.15, sw = sx1 - sx0, scx = (sx0 + sx1) / 2, R = rng(17);
    for (const y of [1.55, 2.0]) {
      batch.put(box(sw, 0.04, 0.26), wood, V(scx, y, -RZ + 0.14), 0, null, { cast: false, color: s.trim.clone().multiplyScalar(1.6) });
      let x = sx0 + 0.08;
      while (x < sx1 - 0.15) {
        const bw = 0.04 + R() * 0.05, bh = 0.18 + R() * 0.12;
        batch.put(box(bw, bh, 0.18), fabric, V(x, y + 0.02 + bh / 2, -RZ + 0.14), 0, null, { cast: false, color: C(...[[0.7, 0.2, 0.2], [0.2, 0.35, 0.6], [0.85, 0.7, 0.3], [0.25, 0.5, 0.35], [0.9, 0.9, 0.85]][(R() * 5) | 0]) });
        x += bw + 0.01 + (R() < 0.15 ? 0.2 : 0);
      }
    }
    batch.put(box(0.16, 0.22, 0.16), M.darkMetal, V(sx1 - 0.15, 2.13, -RZ + 0.14), 0, null, { cast: false });
    batch.put(new THREE.SphereGeometry(0.05, 8, 6), M.blueGlow, V(sx1 - 0.15, 2.16, -RZ + 0.23), 0, null, { cast: false });
  }
  if (look.plant === 'pothos' || look.plant === 'monstera') {
    const big = look.plant === 'monstera', px = big ? w0 + 0.15 : w1 - 0.35, pz = big ? -RZ + 0.65 : -RZ + 0.08, py = big ? 0 : wy0;
    batch.put(cyl(big ? 0.28 : 0.12, big ? 0.22 : 0.1, big ? 0.5 : 0.18, px, py, pz, 14), ceramic, V(0, 0, 0), 0, null, { color: big ? C(0.85, 0.82, 0.76) : C(0.6, 0.62, 0.64) });
    const R = rng(big ? 3 : 5), n = big ? 14 : 9;
    for (let i = 0; i < n; i++) {
      const a = R() * Math.PI * 2, r = big ? 0.2 + R() * 0.45 : 0.05 + R() * 0.2, hy = big ? 0.6 + R() * 1.1 : 0.1 + R() * 0.15 - (R() < 0.4 ? 0.35 : 0);
      const leaf = new THREE.SphereGeometry(big ? 0.26 : 0.08, 8, 6); leaf.scale(1, 0.25, 0.7);
      batch.put(leaf, M.foliage, V(px + Math.cos(a) * r, py + (big ? 0.5 : 0.18) + hy, pz + Math.sin(a) * r * 0.6 + (big ? 0 : 0.12)), a, null, { cast: big, color: C(0.55 + R() * 0.2, 0.85 + R() * 0.2, 0.45) });
    }
    if (big) {
      batch.put(box(0.04, 2.0, 0.04), M.darkMetal, V(px - 0.45, 1.0, pz - 0.3), 0, null, { cast: false });
      batch.put(box(0.5, 0.05, 0.12), M.warmGlow, V(px - 0.25, 2.0, pz - 0.2), 0, null, { cast: false, color: C(0.9, 0.35, 1.4) });
      col.circle(px, pz, 0.45, 'plant');
    }
  }
  if (look.blinds) {
    for (let y = wy1 - 0.12; y > wy0 + wh * 0.6; y -= 0.11) batch.put(box(ww - 0.1, 0.012, 0.07), ceramic, V(wc, y, -RZ + 0.05), 0, null, { cast: false, color: C(0.92, 0.9, 0.85) });
    batch.put(box(ww, 0.08, 0.1), M.darkMetal, V(wc, wy1 - 0.04, -RZ + 0.05), 0, null, { cast: false, color: s.trim });
  }
  const pools = [[0, 0.2, RX * 0.75, [0.3, 0.2, 0.12]], [tx + 0.4, tz - 0.4, 1.4, [1.0, 0.7, 0.4]], [bx - 0.6, bz, 1.8, [0.9, 0.6, 0.38]], [wc, -RZ + 1.2, Math.min(3.2, ww * 0.6), s.view === 'brightline' ? [0.35, 0.4, 0.55] : [0.25, 0.2, 0.45]], [fx, fz, 1.2, [0.15, 0.3, 0.5]]];
  if (look.lights === 'strings' || look.lights === 'neon') {
    const R = rng(31), bulbs = [];
    const run = (a, b, sag) => { cable(ctx, a, b, sag, 0.008, M.darkMetal); for (let t = 0.04; t < 1; t += 0.065) bulbs.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t) - 0.05, a[2] + (b[2] - a[2]) * t]); };
    run([-RX + 0.1, RH - 0.15, -RZ + 0.1], [0, RH - 0.15, -RZ + 0.1], 0.35);
    run([0, RH - 0.15, -RZ + 0.1], [RX - 0.1, RH - 0.15, -RZ + 0.1], 0.35);
    run([-RX + 0.1, RH - 0.15, -RZ + 0.1], [-RX + 0.1, RH - 0.15, RZ - 0.3], 0.4);
    for (const p of bulbs) batch.put(new THREE.SphereGeometry(0.04, 6, 4), M.warmGlow, V(...p), 0, null, { cast: false, color: C(1.3, 0.85 + R() * 0.2, 0.45) });
    pools.push([-RX + 0.8, -0.5, 2.2, [0.6, 0.4, 0.22]], [0, -RZ + 0.6, 2.0, [0.5, 0.33, 0.18]]);
  }
  if (look.lights === 'neon') {
    const c = makeCanvas(512, 160), g = c.getContext('2d');
    g.fillStyle = '#100410'; g.fillRect(0, 0, 512, 160);
    g.font = 'italic bold 104px sans-serif'; g.textAlign = 'center'; g.lineJoin = 'round';
    for (const [w, a] of [[26, 0.18], [14, 0.4], [6, 1]]) { g.strokeStyle = `rgba(255,80,170,${a})`; g.lineWidth = w; g.strokeText('home', 256, 118); }
    g.strokeStyle = '#ffd6ee'; g.lineWidth = 2.5; g.strokeText('home', 256, 118);
    const neon = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.39), createHoloMaterial(c, { bright: 3.2, alpha: 0.95, time: ctx.time, tint: [1.2, 0.8, 1.0] }));
    const nx = Math.max(w1 + 0.9, bx - 0.15);
    neon.position.set(Math.min(nx, RX - 0.7), RH - 0.42, -RZ + 0.04); scene.add(neon);
    pools.push([neon.position.x, -RZ + 1.0, 1.9, [0.9, 0.2, 0.55]]);
  }
  if (look.plant === 'monstera') pools.push([w0 + 0.15, -RZ + 0.9, 1.3, [0.5, 0.2, 0.8]]);
  if (look.art === 'aquarium') pools.push([-RX + 0.9, artZ, 1.4, [0.15, 0.45, 0.8]]);
  if (look.cradle) pools.push([fx, fz, 1.8, [0.3, 0.7, 1.2]]);
  if (s.spill) lounge(ctx, s, { wood, fabric, ceramic, pools, L, bx });
  if (s.steel) skysuiteExtras(ctx, s, pools);
  if (s.dome) observatoryExtras(ctx, s, { pools, movers, ceramic });
  const poolMesh = lightPools(ctx, pools);
  let sunPatch = null;
  if (s.spill) {
    const sm = new THREE.ShaderMaterial({
      uniforms: { uA: { value: 0 }, uC: { value: new THREE.Color(1.0, 0.55, 0.25) } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uA; uniform vec3 uC; varying vec2 vUv;
        void main(){ float a = smoothstep(0.0, 0.25, vUv.x) * smoothstep(1.0, 0.7, vUv.x) * smoothstep(1.0, 0.0, vUv.y) * (0.75 + 0.25 * step(0.5, fract(vUv.x * ${s.mull || 4}.0))); gl_FragColor = vec4(uC * a * uA, 1.0); }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    sunPatch = new THREE.Mesh(new THREE.PlaneGeometry(ww * 0.8, RZ * 1.3), sm);
    sunPatch.rotation.x = -Math.PI / 2; sunPatch.position.set(wc - ww * 0.12, 0.02, -RZ + RZ * 0.65); sunPatch.renderOrder = 1;
    sunPatch.geometry.translate(0, 0, 0); scene.add(sunPatch);
  }

  const lamp = new THREE.PointLight(0xffb070, look.bed === 'rigbed' ? 7 : 5, 7, 2);
  lamp.position.set(bx - 0.6, 1.9, bz + 0.2); scene.add(lamp);
  const spill = new THREE.PointLight(0x8aa0ff, 6, Math.max(8, RX * 1.8), 2);
  spill.position.set(wc, wyc + 0.2, -RZ + 1.2); scene.add(spill); vu.spill = spill;
  const desk = new THREE.PointLight(0xffc890, look.lights ? 4.5 : 3.5, 5, 2);
  desk.position.set(tx + 0.5, 1.6, tz - 0.2); scene.add(desk);
  const DAY = s.spill ? C(...s.spill[0]) : s.view === 'brightline' ? C(1.0, 0.96, 0.9) : C(0.75, 0.82, 1.0), NITE = s.spill ? C(...s.spill[2]) : s.view === 'brightline' ? C(0.55, 0.6, 1.0) : C(0.95, 0.45, 0.9);
  const DUSK = s.spill ? C(...s.spill[1]) : null;
  let clockT = 0;
  const applyNight = () => {
    const n = night.value, d = dusk.value;
    spill.color.copy(DAY); if (DUSK) spill.color.lerp(DUSK, d * 0.85); spill.color.lerp(NITE, n);
    spill.intensity = spill.userData.base = (s.spill ? s.spill[3] * (1 + 0.25 * d) : s.view === 'brightline' ? 14 : 8) * (1 - n) + 6 * n;
    if (sunPatch) sunPatch.material.uniforms.uA.value = Math.max(0.12 * (1 - n), d * (1 - n) * 1.7);
    vista?.onClock(n, d);
    lamp.intensity = (look.bed === 'rigbed' ? 7 : 5) * (0.55 + 0.45 * n);
    if (poolMesh) poolMesh.material.opacity = 1;
  };
  applyNight();
  ctx.updaters.push((dt, t) => {
    for (const f of movers) f(t, dt);
    if ((clockT -= dt) > 0) return;
    clockT = 0.5;
    const m = sb.clock?.()?.minute;
    if (m == null) return;
    const n = nightOf(m), su = sunOf(m);
    sunY.value = su.sunY;
    if (Math.abs(n - night.value) > 0.002 || Math.abs(su.dusk - dusk.value) > 0.002) { night.value = n; dusk.value = su.dusk; applyNight(); }
  });
  ctx.homeLights = { lamp, spill, desk, night, dusk };

  ctx.interactables.push({ id: 'window', label: 'Look out', x: wc, z: -RZ + 1.15, r: 1.0 });
  ctx.breakables = createBreakables(ctx, []);
  ctx.sites = [
    ['hm_home', 'home', 0, 0, 3], ['hm_pod', 'interior', bx - 1, bz, 1.2], ['hm_rack', 'link_pad', fx, fz, 1.4],
    ['hm_door', 'relay', L.door.x - 0.6, L.door.z, 1.2], ['hm_window', 'vantage', wc, -RZ + 1, 1.2],
  ].map(([id, tag, x, z, r]) => ({ id, tag, x, z, r, y: 0, district: 'home', indoor: true }));
}

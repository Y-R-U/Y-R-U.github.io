import * as THREE from '../../../../lib/three/0.180.0/three.module.js';
import { BI } from './rig.js';
import { COLOURS, ACCENTS, FINISHES } from '../data/salon.js';

// S9 salon looks on a robot: colours/finish become a `paint` object for createRobot, then dressRobot() hangs the chest +
// shoulder decal and the face plate on the bones. Anchors are measured from the bind-pose mesh, so it fits every frame kind.
const hexOf = (list, id) => list.find((c) => c.id === id)?.hex;
const SEC_SLOT = { rental: 'paint' };

export function lookPaint(kind, look) {
  if (!look) return null;
  const fin = FINISHES.find((f) => f.id === look.finish);
  const part = (hex, k = 1) => (hex == null && !fin ? undefined : {
    inherit: true, color: hex ?? undefined, metal: fin ? fin.metal * k : undefined, rough: fin ? Math.min(0.9, fin.rough + (1 - k) * 0.2) : undefined,
    coat: fin?.coat ? fin.coat * k : undefined, iri: fin?.iri ? fin.iri * k : undefined,
  });
  const out = {};
  const pri = part(hexOf(COLOURS, look.pri)), sec = part(hexOf(COLOURS, look.sec), 0.8);
  if (pri) out.body = pri;
  if (sec) out[SEC_SLOT[kind] || 'trim'] = sec;
  const acc = hexOf(ACCENTS, look.acc);
  if (acc != null) { out.glow = acc; if (kind !== 'rental') out.eye = acc; }
  return Object.keys(out).length ? out : null;
}

const anchorCache = new WeakMap();
function anchors(mesh) {
  const g = mesh.geometry;
  if (anchorCache.has(g)) return anchorCache.get(g);
  const P = g.attributes.position, SI = g.attributes.skinIndex, inv = mesh.skeleton.boneInverses;
  const rest = (b) => new THREE.Vector3().setFromMatrixPosition(inv[b]).negate();
  const pts = (b) => { const o = []; for (let i = 0; i < P.count; i++) if (SI.getX(i) === b) o.push([P.getX(i), P.getY(i), P.getZ(i)]); return o; };
  const bbox = (a) => a.reduce((r, [x, y, z]) => ({ x0: Math.min(r.x0, x), x1: Math.max(r.x1, x), y0: Math.min(r.y0, y), y1: Math.max(r.y1, y), z0: Math.min(r.z0, z), z1: Math.max(r.z1, z) }), { x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9, z0: 1e9, z1: -1e9 });
  const front = (a, bx, yLo, yHi) => {
    const c = a.filter(([x, y]) => Math.abs(x) < bx && y >= yLo && y <= yHi);
    if (!c.length) return null;
    const z = Math.max(...c.map((p) => p[2]));
    const f = c.filter((p) => p[2] > z - 0.025);
    const ys = f.map((p) => p[1]); return { z, y: (Math.min(...ys) + Math.max(...ys)) / 2 };
  };
  const ch = pts(BI.chest), cb = bbox(ch), cw = cb.x1 - cb.x0, ch_h = cb.y1 - cb.y0;
  // plates often hang off the spine or aux bones, so the torso front is measured over those too
  const torso = ch.concat(pts(BI.spine), pts(BI.aux0));
  const cf = front(torso, cw * 0.36, cb.y0 + ch_h * 0.35, cb.y1 - ch_h * 0.1) || { z: cb.z1, y: (cb.y0 + cb.y1) / 2 };
  const hd = pts(BI.head).concat(pts(BI.aux1)), hb = hd.length ? bbox(hd) : null;
  const hf = hb ? front(hd, (hb.x1 - hb.x0) * 0.2, hb.y0, hb.y1) : null;
  const arm = pts(BI.upArmL).concat(pts(BI.clavL)), ab = arm.length ? bbox(arm) : null;
  const top = ab ? arm.filter((p) => p[1] > ab.y1 - (ab.y1 - ab.y0) * 0.45) : [];
  const sx = top.length ? Math.max(...top.map((p) => p[0])) : null;
  const out = {
    chest: { bone: BI.chest, rest: rest(BI.chest), pos: new THREE.Vector3(0, cf.y, cf.z + 0.006), size: Math.min(0.22, Math.max(0.1, cw * 0.42)) },
    head: hb && hf ? { bone: BI.head, rest: rest(BI.head), w: hb.x1 - hb.x0, h: hb.y1 - hb.y0, cy: (hb.y0 + hb.y1) / 2, cz: (hb.z0 + hb.z1) / 2, top: hb.y1, front: hf.z, fy: hf.y } : null,
    shoulder: sx != null ? { bone: top.length && SI ? BI.upArmL : BI.clavL, rest: rest(BI.upArmL), pos: new THREE.Vector3(sx + 0.006, top.reduce((s, p) => s + p[1], 0) / top.length, top.reduce((s, p) => s + p[2], 0) / top.length), size: 0.09 } : null,
  };
  anchorCache.set(g, out);
  return out;
}

// ---- decal art (canvas, cached per decal + colours) ----
const texCache = new Map();
const css = (hex) => '#' + (hex >>> 0).toString(16).padStart(6, '0');
export function decalCanvas(id, { pri = 0xeef1f4, acc = 0x5fe8ff } = {}, size = 256) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'), s = size / 256, A = css(acc), P = css(pri);
  g.scale(s, s); g.lineJoin = 'round'; g.lineCap = 'round';
  const ink = '#f4f6f8', dark = '#121418';
  if (id === 'stripes') { g.fillStyle = A; g.fillRect(78, 0, 34, 256); g.fillRect(144, 0, 34, 256); g.fillStyle = ink; g.fillRect(118, 0, 20, 256); }
  else if (id === 'num07' || id === 'num88') {
    g.fillStyle = ink; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.fill();
    g.strokeStyle = A; g.lineWidth = 14; g.stroke();
    g.fillStyle = dark; g.font = 'italic bold 150px Arial, Helvetica, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(id === 'num07' ? '07' : '88', 128, 136);
  } else if (id === 'bolt') {
    g.fillStyle = A; g.strokeStyle = ink; g.lineWidth = 10;
    g.beginPath(); g.moveTo(150, 10); g.lineTo(62, 140); g.lineTo(122, 140); g.lineTo(96, 246); g.lineTo(196, 104); g.lineTo(136, 104); g.closePath(); g.stroke(); g.fill();
  } else if (id === 'wings') {
    g.fillStyle = ink; g.strokeStyle = A; g.lineWidth = 6;
    for (const sd of [-1, 1]) {
      g.beginPath(); g.moveTo(128, 120);
      for (let i = 0; i < 4; i++) { g.lineTo(128 + sd * (40 + i * 26), 70 + i * 14); g.lineTo(128 + sd * (30 + i * 24), 112 + i * 12); }
      g.lineTo(128, 170); g.closePath(); g.fill(); g.stroke();
    }
    g.fillStyle = A; g.beginPath(); g.arc(128, 136, 22, 0, 7); g.fill();
  } else if (id === 'comet') {
    const gr = g.createLinearGradient(20, 220, 170, 80); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, A);
    g.strokeStyle = gr; for (const [o, w] of [[-26, 10], [0, 22], [26, 10]]) { g.lineWidth = w; g.beginPath(); g.moveTo(20 + o, 230 - o); g.lineTo(170 + o * 0.3, 86 - o * 0.3); g.stroke(); }
    g.fillStyle = ink; g.beginPath(); g.arc(178, 78, 40, 0, 7); g.fill(); g.strokeStyle = A; g.lineWidth = 10; g.stroke();
  } else if (id === 'paw') {
    g.fillStyle = A; g.strokeStyle = ink; g.lineWidth = 8;
    const blob = (x, y, rx, ry) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.stroke(); g.fill(); };
    blob(128, 160, 58, 48); blob(62, 92, 22, 30); blob(104, 58, 22, 30); blob(152, 58, 22, 30); blob(194, 92, 22, 30);
  } else if (id === 'checker') {
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? dark : ink; g.fillRect(x * 32, y * 32, 32, 32); }
    g.strokeStyle = A; g.lineWidth = 12; g.strokeRect(6, 6, 244, 244);
  } else if (id?.startsWith('ld_')) {
    const [band, base, text] = id === 'ld_sunset' ? ['#ff7a3a', '#2a1a2e', '#ffe2c8'] : id === 'ld_mono' ? ['#101214', '#e9ebee', '#101214'] : ['#1f8f9a', '#e4e8ea', '#1b1b1d'];
    g.fillStyle = base; g.fillRect(0, 40, 256, 176);
    g.fillStyle = band; g.fillRect(0, 40, 256, 46);
    g.fillStyle = id === 'ld_mono' ? '#f4f6f8' : '#f4f7f8'; g.font = 'bold 34px Arial, Helvetica, sans-serif'; g.textBaseline = 'middle'; g.fillText('LINKDAY', 16, 64);
    g.fillStyle = text; g.font = 'bold 70px Arial, Helvetica, sans-serif'; g.fillText('R-1', 16, 142);
    g.font = 'bold 18px Arial, Helvetica, sans-serif'; g.fillText('PRIVATE · NOT LEASED', 16, 192);
    g.strokeStyle = band; g.lineWidth = 9; g.beginPath(); g.arc(208, 142, 30, 0, 7); g.stroke();
  }
  void P;
  return c;
}
function decalMat(id, look) {
  const pri = COLOURS.find((c) => c.id === look.pri)?.hex, acc = ACCENTS.find((c) => c.id === look.acc)?.hex ?? 0x5fe8ff;
  const key = [id, acc].join('|');
  let m = texCache.get(key);
  if (!m) {
    const t = new THREE.CanvasTexture(decalCanvas(id, { pri, acc })); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    m = new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.35, roughness: 0.45, metalness: 0.1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    m.name = 'decal:' + key;
    texCache.set(key, m);
  }
  return m;
}

const faceMats = new Map();
function faceMat(kind, hex) {
  const k = kind + hex;
  if (!faceMats.has(k)) faceMats.set(k, kind === 'glow' ? new THREE.MeshStandardMaterial({ color: 0x000000, emissive: hex, emissiveIntensity: 2.6, roughness: 0.3 })
    : new THREE.MeshStandardMaterial({ color: hex, metalness: 0.7, roughness: 0.25 }));
  return faceMats.get(k);
}

function faceGroup(id, H, look) {
  const acc = ACCENTS.find((c) => c.id === look.acc)?.hex ?? 0x5fe8ff;
  const plateC = COLOURS.find((c) => c.id === look.sec)?.hex ?? 0x16181c;
  const glowM = faceMat('glow', acc), plateM = faceMat('plate', plateC), darkM = faceMat('plate', 0x0b0c0f);
  const g = new THREE.Group(), w = H.w, z = H.front, y = H.fy;
  const add = (geo, m, x, yy, zz, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, yy, zz); o.rotation.set(rx, ry, rz); o.castShadow = false; g.add(o); return o; };
  const r = Math.max(0.05, w * 0.55), depth = Math.max(0.03, z - H.cz);
  if (id === 'visor') {
    const band = new THREE.CylinderGeometry(r, r, Math.max(0.03, H.h * 0.2), 20, 1, true, -1.15, 2.3);
    add(band, darkM, 0, y, z - r + 0.012, 0, 0, 0).scale.set(1, 1, depth / r + 0.25);
    add(new THREE.CylinderGeometry(r + 0.004, r + 0.004, H.h * 0.06, 20, 1, true, -1.0, 2.0), glowM, 0, y, z - r + 0.016).scale.set(1, 1, depth / r + 0.25);
  } else if (id === 'slit') {
    add(new THREE.BoxGeometry(w * 0.78, H.h * 0.5, 0.022), plateM, 0, y, z + 0.008);
    add(new THREE.BoxGeometry(w * 0.6, H.h * 0.045, 0.01), glowM, 0, y + H.h * 0.06, z + 0.021);
  } else if (id === 'twin') {
    add(new THREE.BoxGeometry(w * 0.82, H.h * 0.34, 0.02), darkM, 0, y + H.h * 0.04, z + 0.008);
    for (const s of [-1, 1]) {
      add(new THREE.CylinderGeometry(w * 0.13, w * 0.13, 0.02, 14), plateM, s * w * 0.2, y + H.h * 0.04, z + 0.02, Math.PI / 2);
      add(new THREE.CylinderGeometry(w * 0.08, w * 0.08, 0.012, 14), glowM, s * w * 0.2, y + H.h * 0.04, z + 0.03, Math.PI / 2);
    }
  } else if (id === 'grille') {
    add(new THREE.BoxGeometry(w * 0.7, H.h * 0.36, 0.024), plateM, 0, y - H.h * 0.14, z + 0.008);
    for (let i = 0; i < 4; i++) add(new THREE.BoxGeometry(w * 0.56, H.h * 0.03, 0.012), darkM, 0, y - H.h * (0.04 + i * 0.07), z + 0.022);
    add(new THREE.BoxGeometry(w * 0.62, H.h * 0.04, 0.012), glowM, 0, y + H.h * 0.12, z + 0.012);
  } else if (id === 'halo') {
    const t = new THREE.TorusGeometry(Math.max(0.08, w * 0.62), 0.008, 6, 36); t.rotateX(Math.PI / 2);
    add(t, glowM, 0, H.top + 0.07, H.cz);
    add(new THREE.BoxGeometry(w * 0.6, H.h * 0.05, 0.01), glowM, 0, y, z + 0.008);
  }
  return g;
}

export function dressRobot(api, look) {
  if (!look || !api?.mesh?.skeleton) return api;
  const A = anchors(api.mesh), bones = api.mesh.skeleton.bones, added = [];
  const hang = (o, a) => { o.position.sub(a.rest); bones[a.bone].add(o); added.push(o); };
  if (look.decal && A.chest) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(A.chest.size, A.chest.size), decalMat(look.decal, look));
    m.position.copy(A.chest.pos); m.castShadow = false; m.renderOrder = 1; hang(m, A.chest);
    if (A.shoulder) {
      const s = new THREE.Mesh(new THREE.PlaneGeometry(A.shoulder.size, A.shoulder.size), m.material);
      s.position.copy(A.shoulder.pos); s.rotation.y = Math.PI / 2; s.castShadow = false; hang(s, A.shoulder);
    }
  }
  if (look.face && A.head) { const f = faceGroup(look.face, A.head, look); hang(f, { bone: A.head.bone, rest: A.head.rest }); }
  const dispose = api.dispose;
  api.dispose = () => { for (const o of added) o.traverse((x) => x.geometry?.dispose()); dispose(); };
  return api;
}

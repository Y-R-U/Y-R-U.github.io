import * as THREE from 'three';
import { box } from './geo.js';
import { canvasTexture } from './textures.js';
import { lightPools } from './p4_props.js';
import { HOLO_ART, createHoloMaterial, faceCamera } from './holo.js';
import { buildView, glassMaterial, wallSegs, wallCanvas, floorCanvas, addPlane, nightOf } from './capsule.js';
import { buildVistaView, sunOf } from './capsule_views.js';
import { slidingDoor } from './socket.js';
import { HOME } from './home.js';

// S9 venues share this: a street front (lit portal, sliding doors, hours plate, sign) and a cutaway interior shell
// (floor, three walls, a window with a clock-tied view, the exit door on the west wall). Sandbox only.
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const C = (r, g, b) => new THREE.Color(r, g, b);

export function venueFront(ctx, { x, z, ry = 0, id, label, sign, plate, open, frame = [0.16, 0.12, 0.2], glow = [0.3, 1.1, 1.5], top = [1.6, 0.35, 0.9], pool = [0.6, 0.25, 0.7], signY = 3.3, signW = 4.0 }) {
  const { batch, M, scene, interactables } = ctx;
  const c = Math.cos(ry), s = Math.sin(ry);
  const P = (lx, y, lz) => V(x + lx * c + lz * s, y, z - lx * s + lz * c);
  batch.put(box(3.2, 3.3, 0.3), M.darkMetal, P(0, 1.65, 0.16), ry, null, { cast: false, color: C(...frame) });
  batch.put(box(2.0, 2.7, 0.06), M.warmGlow, P(0, 1.35, 0.28), ry, null, { cast: false, color: C(0.22, 0.06, 0.2) });
  for (const sx of [-1, 1]) batch.put(box(0.08, 2.8, 0.1), M.warmGlow, P(sx * 1.05, 1.4, 0.34), ry, null, { cast: false, color: C(...glow) });
  batch.put(box(2.18, 0.08, 0.1), M.warmGlow, P(0, 2.82, 0.34), ry, null, { cast: false, color: C(...top) });
  const dp = P(0, 0, 0.36);
  const tick = slidingDoor(ctx, { x: dp.x, z: dp.z, w: 1.9, h: 2.7, ry, open });
  const signM = createHoloMaterial(sign, { bright: 3.2, alpha: 0.97, time: ctx.time, tint: [1.0, 1.0, 1.1] });
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(signW, signW / 4), signM);
  sg.position.copy(P(0, signY, 2.6)); scene.add(sg); faceCamera(ctx, sg);
  ctx.updaters.push((dt, t) => { sg.position.y = signY + Math.sin(t * 1.3 + x) * 0.05; });
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.34), createHoloMaterial(plate, { bright: 2.2, alpha: 0.95, time: ctx.time }));
  pl.position.copy(P(1.75, 1.6, 0.36)); pl.rotation.y = ry; scene.add(pl);
  const rp = P(0, 0, 1.6);
  const ring = ctx.makePadRing(1.2, pool.map((v) => Math.min(1.2, v * 1.6)), true); ring.position.set(rp.x, 0.03, rp.z); scene.add(ring);
  const lp = P(0, 0, 0.8);
  lightPools(ctx, [[rp.x, rp.z, 3.2, pool], [lp.x, lp.z, 2.0, glow.map((v) => v * 0.6)]]);
  interactables.push({ id, label, x: rp.x, z: rp.z, r: 2.2 });
  let ct = 0, isOpen = true;
  ctx.updaters.push((dt) => {
    const f = ctx.focus;
    tick(dt, f && Math.hypot(f.x - rp.x, f.z - rp.z) < 3.6);
    if ((ct -= dt) > 0) return;
    ct = 1;
    const o = open();
    if (o !== isOpen) { isOpen = o; signM.uniforms.uBright.value = o ? 3.2 : 0.55; }
  });
  return { spawn: P(0, 0, 3.0) };
}

// sign canvas: big script word + small kicker, neon strokes
export function neonSign(word, kicker, [r, g, b] = [255, 120, 200], [kr, kg, kb] = [120, 230, 255]) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#0c0410'; x.fillRect(0, 0, 1024, 256);
  x.textAlign = 'center'; x.lineJoin = 'round';
  x.font = 'italic bold 140px sans-serif';
  for (const [w, a] of [[30, 0.16], [16, 0.38], [7, 1]]) { x.strokeStyle = `rgba(${r},${g},${b},${a})`; x.lineWidth = w; x.strokeText(word, 560, 176); }
  x.strokeStyle = '#fff4fb'; x.lineWidth = 3; x.strokeText(word, 560, 176);
  x.font = 'bold 40px sans-serif';
  for (const [w, a] of [[14, 0.22], [5, 0.55], [2, 1]]) { x.strokeStyle = `rgba(${kr},${kg},${kb},${a})`; x.lineWidth = w; x.strokeText(kicker, 560, 236); }
  return c;
}
export function plateCanvas(text, sub) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 192;
  const g = c.getContext('2d');
  g.fillStyle = '#05080f'; g.fillRect(0, 0, 512, 192);
  g.fillStyle = '#ffd98a'; g.font = 'bold 56px sans-serif'; g.textAlign = 'center'; g.fillText(text, 256, 84);
  g.fillStyle = '#8fe8ff'; g.font = '34px sans-serif'; g.fillText(sub, 256, 146);
  return c;
}

// cutaway shell. spec: {RX, RZ, RH, win:[x0,x1,y0,y1], view, haze, hazeDay, wall:[base,seam,kind], floor:[col,jit], trim, base, doorZ, exitLabel, exitId}
export function venueShell(ctx, spec) {
  const { batch, M, scene } = ctx;
  const { RX, RZ, RH } = spec, [w0, w1, wy0, wy1] = spec.win;
  const clock = HOME.sandbox?.clock, min0 = clock?.()?.minute ?? 1260, sun0 = sunOf(min0);
  const night = { value: nightOf(min0) }, dusk = { value: sun0.dusk }, sunY = { value: sun0.sunY };
  const wood = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45, metalness: 0 }); wood.userData.uber = true;

  const floorTex = canvasTexture(floorCanvas(spec.floor, spec.seed || 61)); floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(RX * 2 / 2.4, RZ * 2 / 2.4);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(RX * 2, RZ * 2), new THREE.MeshStandardMaterial({ map: floorTex, roughness: spec.floorRough ?? 0.28, metalness: 0.05, envMapIntensity: 1.1 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  batch.put(box(RX * 2 + 0.5, 0.5, RZ * 2 + 0.25), M.darkMetal, V(0, -0.26, -0.12), 0, null, { cast: false, color: C(0.08, 0.07, 0.1) });
  batch.put(box(RX * 2 + 0.5, 0.06, 0.06), M.warmGlow, V(0, -0.04, RZ + 0.02), 0, null, { cast: false, color: C(...spec.base) });

  const wallTex = canvasTexture(wallCanvas(spec.wall, spec.seed || 9)); wallTex.wrapS = wallTex.wrapT = THREE.RepeatWrapping;
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.7, metalness: 0.05, envMapIntensity: 0.7 });
  const panel = (len, h, uOff, vOff) => { const g = new THREE.PlaneGeometry(len, h); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uOff + uv.getX(i) * len) / 1.8, (vOff + uv.getY(i) * h) / 1.8); return g; };
  const T = 0.22, doorZ = spec.doorZ, doorW = 1.5, doorH = 2.5;
  const walls = [
    { axis: 'x', at: -RZ, a0: -RX, a1: RX, holes: [[w0, w1, wy0, wy1]] },
    { axis: 'z', at: -RX, a0: -RZ, a1: RZ, holes: [[doorZ - doorW / 2, doorZ + doorW / 2, 0, doorH]] },
    { axis: 'z', at: RX, a0: -RZ, a1: RZ, holes: [] },
  ];
  const trim = spec.trim;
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
    batch.add(base, M.warmGlow, { cast: false, color: C(...spec.base) });
  }

  const ww = w1 - w0, wc = (w0 + w1) / 2, wh = wy1 - wy0, wyc = (wy0 + wy1) / 2, mull = spec.mull || 4;
  const frameC = spec.frameC || C(0.12, 0.1, 0.12);
  for (const xx of [w0, w1]) batch.put(box(0.12, wh + 0.1, T + 0.06), M.darkMetal, V(xx, wyc, -RZ - T / 2), 0, null, { cast: false, color: frameC });
  batch.put(box(ww + 0.2, 0.1, T + 0.06), M.darkMetal, V(wc, wy1, -RZ - T / 2), 0, null, { cast: false, color: frameC });
  batch.put(box(ww + 0.3, 0.08, T + 0.36), wood, V(wc, wy0 - 0.03, -RZ + 0.05), 0, null, { cast: false, color: trim });
  for (let i = 1; i < mull; i++) batch.put(box(0.05, wh, 0.06), spec.lux ? M.gold : M.darkMetal, V(w0 + ww * i / mull, wyc, -RZ - 0.04), 0, null, { cast: false, color: spec.lux ? undefined : frameC });
  const glass = addPlane(ctx, glassMaterial(ctx, 0, night), ww, wh, wc, wyc, -RZ - 0.06);
  glass.renderOrder = 2;
  const vs = { RX, RZ, view: spec.view, rain: 0, haze: spec.haze, hazeDay: spec.hazeDay, win: spec.win, RH };
  const vista = spec.view === 'aurum' || spec.view === 'terraces' ? buildVistaView(ctx, vs, { night, dusk, sunY }) : null;
  const movers = vista ? vista.movers : buildView(ctx, vs, night);

  // door out (west wall)
  batch.put(box(0.08, 0.1, doorW + 0.2), M.warmGlow, V(-RX + 0.03, doorH + 0.06, doorZ), 0, null, { cast: false, color: C(0.3, 1.1, 1.5) });
  for (const sd of [-1, 1]) batch.put(box(0.1, doorH + 0.1, 0.08), M.darkMetal, V(-RX + 0.02, doorH / 2, doorZ + sd * (doorW / 2 + 0.03)), 0, null, { cast: false, color: trim });
  batch.put(box(0.05, doorH, doorW), M.darkMetal, V(-RX - 0.35, doorH / 2, doorZ), 0, null, { cast: false, color: C(0.05, 0.05, 0.08) });
  const doorTick = slidingDoor(ctx, { x: -RX - 0.04, z: doorZ, w: doorW, h: doorH, ry: Math.PI / 2 });
  const exitSign = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.3), createHoloMaterial(HOLO_ART.sign(spec.exitLabel), { bright: 2.2, alpha: 0.92, time: ctx.time, tint: [0.7, 1.2, 0.9] }));
  exitSign.position.set(-RX + 0.04, doorH + 0.4, doorZ); exitSign.rotation.y = Math.PI / 2; scene.add(exitSign);
  const door = { x: -RX + 0.7, z: doorZ };
  ctx.interactables.push({ id: spec.exitId, label: spec.exitText, x: door.x, z: door.z, r: 1.2 });

  const spill = new THREE.PointLight(0x8aa0ff, 8, 12, 2); spill.position.set(wc, wyc + 0.2, -RZ + 1.4); scene.add(spill);
  const DAY = C(1.0, 0.95, 0.88), NITE = C(0.5, 0.55, 1.0);
  const hooks = [];
  const applyNight = () => { const n = night.value; spill.color.copy(DAY).lerp(NITE, n); spill.intensity = (spec.spillDay ?? 12) * (1 - n) + 5 * n; vista?.onClock(n, dusk.value); for (const h of hooks) h(n); };
  applyNight();
  let clockT = 0;
  ctx.updaters.push((dt, t) => {
    for (const f of movers) f(t);
    const fo = ctx.focus;
    doorTick(dt, fo && Math.hypot(fo.x - door.x, fo.z - door.z) < 1.8);
    if ((clockT -= dt) > 0) return;
    clockT = 0.5;
    const m = clock?.()?.minute;
    if (m == null) return;
    const su = sunOf(m), n = nightOf(m);
    sunY.value = su.sunY;
    if (Math.abs(n - night.value) > 0.002 || Math.abs(su.dusk - dusk.value) > 0.002) { night.value = n; dusk.value = su.dusk; applyNight(); }
  });
  return { wood, trim, night, spill, onNight: (f) => { hooks.push(f); f(night.value); }, door, win: { w0, w1, wy0, wy1, wc, wyc } };
}

export function venueAmbience(haze, o = {}) {
  return {
    interior: true, background: new THREE.Color(...haze).getHex(), sunDir: [0.25, 0.85, -0.6],
    sun: [0.85, 0.82, 0.95], sunI: 0.7, hemiSky: 0x9a8ab8, hemiGround: 0x5a4a46, hemiI: 1.0,
    fog: haze, fogDensity: 0.002, env: 0.85, exposure: 1.0,
    gain: [1.03, 1.0, 1.0], lift: [0.012, 0.008, 0.014], sat: 1.14, contrast: 1.1, ...o,
  };
}

// S14: a brass owner's plaque on a stand beside the door, only in venues you hold shares in (Sandbox)
const PLAQUE_NAME = { socket: 'The Socket', salon: 'Lacquer', showroom: 'Nexus Frames' };
export function ownerPlaque(ctx, id, RX, RZ) {
  const own = HOME.sandbox?.shares?.()?.[id];
  if (!own) return;
  const { batch, M, col, scene } = ctx, x = -RX + 0.6, z = RZ - 2.45;
  const c = document.createElement('canvas'); c.width = 512; c.height = 320;
  const g = c.getContext('2d');
  const bg = g.createLinearGradient(0, 0, 0, 320); bg.addColorStop(0, '#3a2a14'); bg.addColorStop(1, '#1c140a');
  g.fillStyle = bg; g.fillRect(0, 0, 512, 320);
  g.strokeStyle = '#e9b960'; g.lineWidth = 10; g.strokeRect(12, 12, 488, 296); g.lineWidth = 2; g.strokeRect(28, 28, 456, 264);
  g.textAlign = 'center'; g.fillStyle = '#e9b960';
  g.font = 'bold 34px sans-serif'; g.fillText(own >= 0.3 ? 'PRINCIPAL OWNER' : 'PART-OWNER', 256, 82);
  const name = String(HOME.sandbox?.owner?.() || 'You').slice(0, 18);
  g.font = `bold ${name.length > 12 ? 52 : 66}px sans-serif`; g.fillStyle = '#ffe2a0'; g.fillText(name, 256, 168);
  g.font = '34px sans-serif'; g.fillStyle = '#e9b960'; g.fillText(`${Math.round(own * 100)}% · ${PLAQUE_NAME[id] || ''}`, 256, 236);
  g.font = '22px sans-serif'; g.fillStyle = 'rgba(233,185,96,0.7)'; g.fillText('HALCYON VENUE REGISTER', 256, 276);
  const tex = canvasTexture(c);
  const plaque = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.56), new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: new THREE.Color(0.85, 0.66, 0.4), roughness: 0.35, metalness: 0.6, envMapIntensity: 1.2 }));
  plaque.position.set(x + 0.03, 1.27, z + 0.03); plaque.rotation.set(-0.85, Math.PI / 4.5, 0, 'YXZ'); scene.add(plaque);
  const nrm = new THREE.Vector3(0, 0, 1).applyEuler(plaque.rotation).multiplyScalar(-0.026);
  const back = box(0.96, 0.62, 0.04); back.rotateX(-0.85); back.rotateY(Math.PI / 4.5); back.translate(plaque.position.x + nrm.x, plaque.position.y + nrm.y, plaque.position.z + nrm.z);
  batch.add(back, M.gold, { cast: false });
  batch.put(box(0.3, 1.0, 0.3), M.darkMetal, V(x, 0.5, z), Math.PI / 4.5, null, { color: new THREE.Color(0.14, 0.12, 0.1) });
  batch.put(box(0.36, 0.05, 0.36), M.gold, V(x, 1.0, z), Math.PI / 4.5, null, { cast: false });
  batch.put(box(0.36, 0.04, 0.36), M.gold, V(x, 0.02, z), Math.PI / 4.5, null, { cast: false });
  batch.put(box(0.31, 0.03, 0.31), M.warmGlow, V(x, 0.08, z), Math.PI / 4.5, null, { cast: false, color: new THREE.Color(1.2, 0.8, 0.35) });
  col.circle(x, z, 0.3, 'plaque');
}

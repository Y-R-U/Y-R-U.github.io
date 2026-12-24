// Contact sheets of one creature. ?kind=mouse&do=idle:groom,swipe&n=8&light=bright&cam=side|front|q|back|face&variant=0&lvl=5
import * as THREE from 'three';
import { createView } from '../../js/mobs/view.js';
import { setMobLight, LIGHT, LIGHTS } from '../../js/mobs/material.js';
const q = new URLSearchParams(location.search), g = (k, d) => q.get(k) ?? d, n = +g('n', 6), W = +g('w', 300), H = +g('h', 260), list = g('do', 'idle:sniff').split(','), cams = g('cam', 'q').split(',');
const renderer = new THREE.WebGLRenderer({ canvas: document.querySelector('#c'), antialias: true, preserveDrawingBuffer: true }); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.setPixelRatio(+g('dpr', 1)); renderer.setSize(W * n, H * list.length * cams.length); renderer.autoClear = false; renderer.setScissorTest(true);
const light = g('light', 'bright'), scene = new THREE.Scene(), L = LIGHTS[light]; setMobLight(light); LIGHT.mbWorld.value = 0; scene.background = new THREE.Color(light === 'dark' ? '#07080f' : '#a9b0ae');
const grid = new THREE.GridHelper(12, 48, '#667', '#889'); grid.material.transparent = true; grid.material.opacity = light === 'dark' ? 0.12 : 0.5; scene.add(grid); void L;
const S = +g('size', 1), cam = new THREE.PerspectiveCamera(30, W / H, 0.05, 60), C = { side: [3.6, 0.9, 0], front: [0, 0.95, 3.7], q: [2.5, 1.2, 2.7], back: [-1.8, 1.4, -3.2], face: [0.55, 1.0, 1.9], top: [0.01, 5, 0.4], eye: [0.9, 1.62, 2.4] }, look = g('cam', 'q') === 'face' ? [0, 0.78, 0.5] : [0, 0.62, 0];
const view = await createView({ scene, kinds: [g('kind', 'mouse')] });
let row = 0;
for (const what of list) for (const c of cams) {
  const m = view.make(g('kind', 'mouse'), { seed: +g('seed', 1), level: +g('lvl', 5), variant: +g('variant', 0) }), [name, sub] = what.split(':');
  const D = { idle: 3.6, move: 1.0, walk: 1.0, run: 0.7, notice: 1.5, hit: 0.5, stagger: 1.8, defeat: m.def.defeat, shift: 2.8,  arrive: 1.4, wait: 2, taunt: 1.6, ...m.def.times }, brain = { x: 0, z: 0, yaw: 0, vx: 0, vz: 0, spin: 0, speed: 0, air: 0, state: name, act: name, sub, u: 0, face: 0, hitB: g('dir', 'b') === 'b' ? -1 : 0, hitS: g('dir', 'b') === 'l' ? 1 : g('dir', 'b') === 'r' ? -1 : 0, id: +g('id', 1), sneak: q.has('sneak'), stage: +g('stage', 1),  hp: +g('hp', 1), player: { x: 0, y: 1.5, z: 3 } };
  let t = 0; const dt = 1 / 60, play = (act, sub, dur, frames, from = 0) => { };void play;
  const segs = m.def.attacks?.[name] ? (a => [['wind', a.wind], ['strike', a.strike], ['recover', a.recover]])(m.def.attacks[name]) : [[null, name === 'idle' ? m.idleTime(sub) : D[name] || 1.5]]; const total = segs.reduce((a, b) => a + b[1], 0), sp = name === 'walk' ? +g('speed', 0.7) : name === 'run' ? +g('speed', 3.4) : 0;
  brain.act = sp ? 'move' : name; for (let i = 0; i < 90; i++) { brain.speed = sp; brain.vz = sp; brain.z += sp * dt; brain.u = 0; brain.phase = segs[0][0]; brain.act = sp ? 'move' : m.def.attacks?.[name] ? 'wait' : name === 'defeat' || name === 'hit' || name === 'notice' ? 'wait' : name; m.update(dt, brain); }
  brain.act = sp ? 'move' : name; let shot = 0;
  for (let i = 0; i <= Math.ceil(total / dt); i++) {
    t = i * dt; let a = 0, k = 0; while (k < segs.length - 1 && t >= a + segs[k][1]) a += segs[k++][1]; brain.phase = segs[k][0]; brain.u = Math.min(1, (t - a) / segs[k][1]); const lunge = m.def.attacks?.[name]?.lunge; brain.air = 0; brain.vz = sp; if (lunge && brain.phase === 'strike') { brain.air = Math.sin(brain.u * Math.PI) * (m.def.attacks[name].hop || 0.4); brain.vz = lunge / segs[1][1]; } brain.speed = brain.vz; brain.z += brain.vz * dt; m.update(dt, brain); view.update(dt, cam);
    if (t >= shot * total / (n - 1) - 1e-6 && shot < n) { const o = C[c].map(v => v * S); cam.position.set(o[0], o[1], o[2] + brain.z); cam.lookAt(look[0], look[1] * S, look[2] * S + brain.z); view.update(0, cam); const y = H * (list.length * cams.length - 1 - row); renderer.setViewport(shot * W, y, W, H); renderer.setScissor(shot * W, y, W, H); renderer.clear(); renderer.render(scene, cam); shot++; }
  }
  window.__m = m; m.remove(); row++;
}
window.__info = renderer.info.render; window.__ready = true;

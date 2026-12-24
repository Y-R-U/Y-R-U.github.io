// Playground for dev_spells.html. Nothing in the game imports this.
import * as THREE from 'three';
import { createFx } from '../fx/index.js';
import { createSpells, SPELLS } from './index.js';
import { createTool, FORM_NAMES, holdInView, warmForms } from './tool.js';
import { setMobLight } from '../mobs/material.js';
import { ROOM, PLACEMENTS, WALL_MOUNTED } from '../layout.js';
const q = new URLSearchParams(location.search), $ = s => document.querySelector(s), quality = q.get('q') || 'high';
const boot = t => { $('#boot').textContent = t; return new Promise(r => setTimeout(r)); };
const V = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), clamp = THREE.MathUtils.clamp;

await boot('Warming up the wand');
const box = $('#stage'), canvas = $('#c'), renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.info.autoReset = false; renderer.setPixelRatio(Math.min(devicePixelRatio, +(q.get('dpr') || 2)));
const camera = new THREE.PerspectiveCamera(48, 1, 0.06, 90);
const saved = () => { try { return localStorage.getItem('ward.spells.style'); } catch { return null; } }, first = (q.get('style') || saved()) === 'real' ? 'real' : 'toon';
const t0 = performance.now(), fx = createFx({ quality, styles: [first] }), spells = createSpells(fx, { style: first }); warmForms(); const buildMs = Math.round(performance.now() - t0);
const tool = createTool({ fx, style: first }), scenes = {}, BOX = { min: { x: -ROOM.w / 2, z: -ROOM.d / 2 }, max: { x: ROOM.w / 2, y: ROOM.h, z: ROOM.d / 2 } }, WIDE = { min: { x: -6, z: -6 }, max: { x: 6, y: 5, z: 6 } };

function dummy() {
  const g = new THREE.Group(), body = new THREE.Group(), m = (c, r = 0.9) => new THREE.MeshStandardMaterial({ color: c, roughness: r }), sack = m('#c9a368'), wood = m('#7a5236', 0.7), red = m('#b8483c'), pale = m('#efe3c8');
  const add = (geo, mt, x, y, z, rx = 0, rz = 0) => { const o = new THREE.Mesh(geo, mt); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); body.add(o); return o; };
  add(new THREE.CylinderGeometry(0.03, 0.035, 0.75, 10), wood, 0, 0.375, 0); add(new THREE.CylinderGeometry(0.22, 0.25, 0.05, 20), wood, 0, 0.025, 0);
  add(new THREE.LatheGeometry([[0, 0.7], [0.12, 0.7], [0.19, 0.8], [0.2, 1.0], [0.21, 1.2], [0.15, 1.34], [0.05, 1.38], [0, 1.38]].map(p => new THREE.Vector2(...p)), 20), sack, 0, 0, 0);
  add(new THREE.CylinderGeometry(0.035, 0.035, 0.86, 10), wood, 0, 1.2, 0, 0, Math.PI / 2); add(new THREE.SphereGeometry(0.135, 20, 14).scale(1, 1.12, 1), sack, 0, 1.54, 0); add(new THREE.TorusGeometry(0.06, 0.018, 8, 18), red, 0, 1.39, 0, Math.PI / 2);
  for (const [r, mt, z] of [[0.13, red, 0], [0.09, pale, 0.004], [0.045, red, 0.008]]) add(new THREE.CylinderGeometry(r, r, 0.02, 22), mt, 0, 1.04, 0.2 + z, Math.PI / 2);
  for (const s of [-1, 1]) for (const r of [0.7, -0.7]) add(new THREE.BoxGeometry(0.055, 0.012, 0.012), wood, s * 0.05, 1.57, 0.128, 0, r);
  g.add(body); g.userData.dynamic = true; g.userData.body = body; return g;
}
const caster = new THREE.Vector3(0, 0, 1.5), home = new THREE.Vector3(0, 0, -1.6), hand = new THREE.Vector3(), aim = new THREE.Vector3(), D = { x: 0, z: -1.6, lean: 0, vl: 0, yaw: 0, stun: 0, pull: 0, flash: 0 };
let hero = null;

async function ward() {
  const [{ buildRoom, setupLighting }, { buildProp }, { mergeStatic }] = await Promise.all([import('../room/index.js'), import('../props/index.js'), import('../engine/merge.js')]);
  const scene = new THREE.Scene(), room = buildRoom({ renderer, quality }), props = new THREE.Group(); scene.add(room.group, props);
  const side = p => ROOM.w / 2 - Math.abs(p.x) < ROOM.d / 2 - Math.abs(p.z) ? (p.x < 0 ? 'w' : 'e') : (p.z < 0 ? 'n' : 's');
  for (const p of PLACEMENTS) { const { object } = buildProp(p.type, { variant: p.variant, quality }); object.position.set(p.x, 0, p.z); object.rotation.y = p.rot; scene.add(object); object.updateMatrixWorld(true); (WALL_MOUNTED.has(p.type) ? room.walls[side(p)] : props).attach(object); }
  [...Object.values(room.walls), room.ceiling, props].forEach(mergeStatic);
  fx.lights.patch(scene); const L = setupLighting({ renderer, scene, room, props, quality }); await L.finalize();
  return { scene, bright: 1, lit: o => { fx.lights.patch(o); L.adopt(o); }, update: dt => L.update(dt) };
}
function stone(dark) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.fillStyle = dark ? '#191a24' : '#c9c9c6'; g.fillRect(0, 0, 512, 512); let s = 5; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  if (dark) for (let y = 0; y < 8; y++) for (let x = -1; x < 5; x++) { const w = 120, X = x * 128 + (y % 2) * 64, l = 26 + r() * 16; g.fillStyle = `hsl(${235 + r() * 40},14%,${l}%)`; g.fillRect(X + 4, y * 64 + 4, w, 56); g.fillStyle = `hsla(240,20%,60%,.10)`; g.fillRect(X + 4, y * 64 + 4, w, 4); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2.4, 2.4); t.anisotropy = 4; return t;
}
function plain(dark) {
  const scene = new THREE.Scene(), t = stone(dark), m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }), back = new THREE.Mesh(new THREE.BoxGeometry(12, 5, 12), Object.assign(m.clone(), { side: THREE.BackSide })); back.position.y = 2.5; scene.add(back);
  if (dark) for (let i = 0; i < 6; i++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 5, 10), m); p.position.set(i % 2 ? 3.4 : -3.4, 2.5, -4 + Math.floor(i / 2) * 3.6); scene.add(p); }
  scene.add(new THREE.HemisphereLight(dark ? '#6a74b0' : '#ffffff', dark ? '#1a1420' : '#b8b4ae', dark ? 2.4 : 2.6)); const k = new THREE.DirectionalLight(dark ? '#7f8fd8' : '#fff4e2', dark ? 1.4 : 1.3); k.position.set(2, 5, 3); scene.add(k); fx.lights.patch(scene);
  return { scene, bright: dark ? 0 : 0.7, lit: o => fx.lights.patch(o), update() {} };
}
async function person() { try { const { createHero } = await import('../people/index.js'); const h = await createHero(); h.setOpacity?.(1); return h; } catch (e) { console.warn('no person:', e.message); return null; } }

const S = { bg: '', power: 0.5, view: 'side', tab: 'spells', yaw: 0.98, pitch: 0.2, dist: 4.3, stress: false, paused: false, solo: false, both: false, slow: 1 };
async function setBg(name) {
  if (!scenes[name]) { await boot(name === 'ward' ? 'Unlocking the ward' : 'Lighting no torches'); const s = scenes[name] = name === 'ward' ? await ward() : plain(name === 'dungeon'); s.dummy = dummy(); s.scene.add(s.dummy); s.lit(s.dummy); s.hero = await person(); if (s.hero) { s.scene.add(s.hero.object); s.lit(s.hero.object); } $('#boot').textContent = ''; }
  const s = scenes[name]; S.bg = name; s.scene.add(fx.group, tool.object); fx.setAmbient(s.bright); setMobLight(name === 'ward' ? 'home' : name === 'dungeon' ? 'bush' : 'bright'); hero = s.hero; for (const k of ['toon', 'real']) if (k === spells.style || spells.ready(k)) await ready(k); sync();
}
async function ready(style) {
  const s = scenes[S.bg]; if (!spells.ready(style)) await boot(style === 'real' ? 'Lighting a real match' : 'Lighting a candle');
  await spells.prepare(style, { renderer, scene: s.scene, camera, room: S.bg === 'ward' ? BOX : WIDE, extras: [tool.object] }); await tool.prepare(style, renderer, camera); s.scene.add(tool.object); $('#boot').textContent = '';
}
async function setStyle(style) { if (!spells.ready(style)) await ready(style); await spells.setStyle(style); tool.setStyle(style); try { localStorage.setItem('ward.spells.style', style); } catch {} sync(); }
const hooks = {
  trace(a, b, r) {
    const dx = b.x - D.x, dz = b.z - D.z; if (b.y < 1.75 && dx * dx + dz * dz < (0.2 + r) ** 2) { const l = Math.hypot(dx, dz) || 1; V.set(dx / l, 0, dz / l); return { point: new THREE.Vector3(D.x + V.x * 0.23, b.y, D.z + V.z * 0.23), normal: V.clone(), info: { surface: 'dummy' } }; }
    if (Math.abs(b.z) > 4.5 || Math.abs(b.x) > 4.3) { const x = Math.abs(b.x) > 4.3; return { point: new THREE.Vector3(clamp(b.x, -4.37, 4.37), b.y, clamp(b.z, -4.57, 4.57)), normal: new THREE.Vector3(x ? -Math.sign(b.x) : 0, 0, x ? 0 : -Math.sign(b.z)) }; } return null;
  },
  onHit(p, n, i) {
    log.push({ spell: i.spell, phase: i.phase, effect: i.effect, amount: +i.amount.toFixed(1), at: [p.x, p.y, p.z].map(v => v.toFixed(2)).join(' ') }); if (log.length > 200) log.shift(); const near = Math.hypot(p.x - D.x, p.z - D.z) < i.radius + 0.5;
    if (i.effect === 'move' && i.phase === 'impact') { caster.set(p.x, 0, p.z); setTimeout(() => { if (!S.paused) caster.set(0, 0, 1.5); }, 1500); }
    if (!near || i.phase === 'end') return;
    if (i.effect === 'damage' || i.effect === 'knockback' || i.effect === 'chill') D.vl += i.phase === 'impact' ? 3 + 5 * i.power : 0.7; if (i.effect === 'pull') D.pull = 0.5; if (i.effect === 'freeze') D.stun = i.seconds;
  },
};
const log = [], AHEAD = new THREE.Vector3(0, 0, -1);
function cast(id, power = S.power, style = spells.style) {
  const s = SPELLS.find(x => x.id === id), blink = id === 'blink_step', ground = id === 'thorn_wall';
  if (blink) { caster.set(0, 0, 1.5); placeHand(); aim.set(1.5, 0, -0.4); } else if (id === 'thorn_wall') aim.set(0, 0, -0.55); else if (id === 'mend_object') aim.set(D.x, 0.95, D.z + 0.1); else aim.set(D.x, 1.05, D.z);
  if (id === 'ground_slam' || id === 'frost_ring' || id === 'arc_slash') { D.z = -0.35; }
  const h = spells.cast(id, { style, origin: hand, self: caster, look: AHEAD, target: s.shape === 'self' || s.shape === 'arc' || s.shape === 'wave' ? null : id === 'vine_pull' ? dummyMid : aim, dir: s.shape === 'bolt' || s.shape === 'point' ? null : V.set(0, 0, -1), power, hooks, view: S.view === 'eyes' ? 'first' : 'third' });
  if (S.view === 'eyes') tool.swing(); if (id === 'bubble_shield' && h) for (const t of [900, 1700]) setTimeout(() => { if (!S.paused && h.on) spells.strike(h, Math.random() - 0.5, 0.3, -1); }, t);
  $('#blurb').innerHTML = `<b>${s.name}</b> ${s.blurb}`; return h;
}
async function press(id) {
  if (!S.both) return cast(id); const other = spells.style === 'toon' ? 'real' : 'toon'; await ready(other); const h = cast(id), T = h ? h.T : null; S.queue = { id, style: other, h, name: other };
}
const dummyMid = new THREE.Vector3(); function placeHand() { S.view === 'eyes' ? hand.set(caster.x + 0.24, 1.28, caster.z - 0.45) : hand.set(caster.x + 0.12, 1.18, caster.z - 0.42); }

function step(dt) {
  S.dt = dt;  placeHand(); D.stun = Math.max(0, D.stun - dt); if (D.pull > 0) { D.pull -= dt; D.z += (caster.z - 1.1 - D.z) * (1 - Math.exp(-dt * 7)); } else if (spells.active === 0 && !D.stun) D.z += (home.z - D.z) * (1 - Math.exp(-dt * 3));
  if (!D.stun) { D.vl += (-D.lean * 120 - D.vl * 5) * dt; D.lean += D.vl * dt * 0.35; } dummyMid.set(D.x, 1.05, D.z);
  const s = scenes[S.bg]; s.dummy.position.set(D.x, 0, D.z); s.dummy.userData.body.rotation.x = -D.lean; s.dummy.visible = !S.solo;
  if (hero) { hero.object.position.set(caster.x, 0, caster.z); hero.object.rotation.y = Math.PI; hero.object.visible = S.view === 'side' && !S.solo; hero.update?.(dt, 0); }
  if (S.stress && !S.paused && (S.next = (S.next || 0) - dt) < 0) { S.next = 0.28; cast(SPELLS[S.n = ((S.n || 0) + 1) % SPELLS.length].id, 1); }
  if (S.queue && !S.queue.h?.on) { S.queue.wait = (S.queue.wait ?? 0.9) - dt; if (S.queue.wait < 0) { const { id, style } = S.queue; S.queue = null; cast(id, S.power, style); } } if (S.queue?.h?.phase === 'linger' && S.queue.h.age > 2.2) spells.release(S.queue.h);
  spells.update(dt); tool.update(dt); fx.update(dt); s.update(dt); place();
}
const look = new THREE.Vector3(), M = new THREE.Matrix4();
function place() {
  const k = fx.shake, wide = camera.aspect, w = tool.object;
  if (S.view === 'eyes') { camera.position.set(caster.x, 1.62, caster.z); camera.rotation.set(-0.1 + (S.pitch - 0.2), -(S.yaw - 0.98), 0, 'YXZ'); camera.fov = clamp(2 * Math.atan(Math.tan(0.7) / wide) * 57.3, 56, 80); }
  else { const T = S.solo ? S.focus || home : look.set(caster.x * 0.5 + 0.0, 0.9, (caster.z + home.z) / 2 + 0.1), d = S.dist * (S.solo ? 1 : Math.max(1, 1.2 / wide)); camera.position.set(T.x + Math.sin(S.yaw) * Math.cos(S.pitch) * d, T.y + Math.sin(S.pitch) * d, T.z + Math.cos(S.yaw) * Math.cos(S.pitch) * d); const c = camera.position; c.set(clamp(c.x, -4.1, 4.1), clamp(c.y, 0.15, 3.9), clamp(c.z, -4.3, 4.3)); camera.lookAt(T); camera.fov = S.solo || wide > 1 ? 48 : 66; }
  camera.fov += k.fov; camera.updateProjectionMatrix(); camera.translateX(k.x); camera.translateY(k.y); camera.rotateZ(k.roll); camera.updateMatrixWorld();
  w.visible = S.view === 'eyes' || S.tab === 'tool';
  if (S.view === 'eyes') holdInView(tool, camera, S.dt);
  else if (S.solo) { w.position.set(0, 1.2, 0); w.rotation.set(0, S.turn ?? fx.time * 0.5, 0); } else { w.position.copy(hand); w.rotation.set(0.5, Math.PI, 0); }
}
let calls = 0, tris = 0; function render() { renderer.info.reset(); renderer.render(scenes[S.bg].scene, camera); calls = renderer.info.render.calls; tris = renderer.info.render.triangles; }
function resize() { const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }

// ---- controls
const btn = (host, label, sub, fn, cls = '') => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.innerHTML = `<span>${label}</span>${sub ? `<small>${sub}</small>` : ''}`; b.addEventListener('click', fn); host.append(b); return b; };
for (const s of SPELLS) btn($('#spells'), s.name, `${s.skill}, level ${s.level}`, () => press(s.id), s.skill).dataset.id = s.id;
for (const f of FORM_NAMES) btn($('#forms'), f === 'rod' ? 'fishing rod' : f, '', () => { tool.become(f); sync(); }).dataset.form = f;
btn($('#forms'), 'Swing', '', () => { const s = tool.swing(); S.solo || setTimeout(() => fx.jolt(0.2), s.hitAt * 1000); }, 'go');
const seg = (host, items, get, set) => { for (const [v, l] of items) btn($(host), l, '', async () => { await set(v); sync(); }).dataset.v = v; rows.push(() => { for (const b of $(host).children) b.setAttribute('aria-pressed', String(get()) === b.dataset.v); }); }, rows = [];
seg('#looks', [['toon', 'Magical world'], ['real', 'Realistic']], () => spells.style, setStyle);
seg('#both', [['true', 'Both, one after the other']], () => S.both, () => { S.both = !S.both; });
seg('#tabs', [['spells', 'Spells'], ['tool', 'Tool'], ['scene', 'Scene']], () => S.tab, v => { S.tab = v; S.solo = false; });
seg('#bgs', [['ward', 'Ward'], ['dungeon', 'Dungeon'], ['neutral', 'Neutral']], () => S.bg, setBg);
seg('#views', [['side', 'Side'], ['eyes', 'Eyes'], ['close', 'Tool close-up']], () => S.solo ? 'close' : S.view, v => { S.solo = v === 'close'; S.view = v === 'eyes' ? 'eyes' : 'side'; S.focus = new THREE.Vector3(0, 1.35, 0); S.dist = S.solo ? 1.5 : 4.3; if (S.solo) S.tab = 'tool'; });
seg('#stress', [['true', 'Stress on'], ['false', 'Stress off']], () => S.stress, v => { S.stress = v === 'true'; });
function sync() { rows.forEach(f => f()); for (const t of ['spells', 'tool', 'scene']) $('#p_' + t).hidden = S.tab !== t; for (const b of $('#forms').children) if (b.dataset.form) b.setAttribute('aria-pressed', b.dataset.form === tool.form); $('#pow').value = S.power * 100; $('#powv').textContent = Math.round(S.power * 100) + '%'; $('#tier').value = tool.tier; $('#tierv').textContent = tool.tier + 1 + ' of 5'; $('#slow').value = S.slow * 100; $('#slowv').textContent = Math.round(S.slow * 100) + '%'; }
$('#slow').addEventListener('input', e => { S.slow = e.target.value / 100; sync(); });
$('#pow').addEventListener('input', e => { S.power = e.target.value / 100; sync(); }); $('#tier').addEventListener('input', e => { tool.setTier(+e.target.value); sync(); });
const touch = new Map(); let gap = 0; canvas.addEventListener('pointerdown', e => { touch.set(e.pointerId, [e.clientX, e.clientY]); canvas.setPointerCapture(e.pointerId); gap = 0; }); for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => { touch.delete(e.pointerId); gap = 0; });
canvas.addEventListener('pointermove', e => { const p = touch.get(e.pointerId); if (!p) return; if (touch.size === 1) { S.yaw -= (e.clientX - p[0]) * 0.007; S.pitch = clamp(S.pitch + (e.clientY - p[1]) * 0.005, -0.25, 1.4); } p[0] = e.clientX; p[1] = e.clientY; if (touch.size === 2) { const [a, b] = [...touch.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) S.dist = clamp(S.dist * gap / g, 0.5, 8); gap = g; } });
canvas.addEventListener('wheel', e => { S.dist = clamp(S.dist * Math.exp(e.deltaY * 0.001), 0.5, 8); }, { passive: true });

let last = 0, n = 0, acc = 0, worst = 0;
function frame(now) {
  requestAnimationFrame(frame); if (S.paused || !scenes[S.bg]) return; const ms = last ? now - last : 16; last = now; step(Math.min(0.05, ms / 1000) * S.slow); render(); n++; acc += ms; worst = Math.max(worst, ms);
  if (acc > 500) { const f = fx.stats(); $('#hud').textContent = `${(n * 1000 / acc).toFixed(0)} fps  worst ${worst.toFixed(0)} ms\n${calls} draws (effects ${f.calls})\n${(tris / 1000).toFixed(0)}k tris (effects ${(f.tris / 1000).toFixed(1)}k)\n${f.live} / ${f.cap} particles`; window.__fps = n * 1000 / acc; n = acc = worst = 0; }
}
new ResizeObserver(resize).observe(box); resize();

// ---- test hooks: runs in fixed steps, several moments per page
const run = s => { for (let i = Math.round(s * 60); i > 0; i--) step(1 / 60); };
function reset() { spells.clear(); fx.clear(); fx.reseed(77); fx.update(0.001); caster.set(0, 0, 1.5); Object.assign(D, { x: 0, z: home.z, lean: 0, vl: 0, stun: 0, pull: 0 }); run(0.05); }
const MOMENTS = [['cast', 0.75], ['travel', 0.55], ['impact', 0.03], ['impact', 0.12], ['impact', 0.3], ['impact', 0.92], ['linger', 0.12], ['after', 0.08]];
async function sheet({ style, ids, powers = [1], w = 400, h = 300, moments = MOMENTS, view, yaw, pitch, dist }) {
  if (style) await setStyle(style); S.paused = true; Object.assign(S, JSON.parse(JSON.stringify({ view, yaw, pitch, dist }))); const out = document.createElement('canvas'), g = out.getContext('2d'); out.width = w * moments.length; out.height = h * ids.length * powers.length; g.font = '14px sans-serif';
  renderer.setPixelRatio(1); renderer.setSize(w, h, false); camera.aspect = w / h; let y = 0; const peak = {};
  for (const id of ids) for (const p of powers) { reset(); const c = cast(id, p); let x = 0, since = -1, k = 0, lastPhase = 'cast', age = 0; peak[id] = { calls: 0, tris: 0, live: 0 };
    for (let f = 0; f < 1600 && x < moments.length; f++) { step(1 / 60); const st = fx.stats(); for (const m in peak[id]) peak[id][m] = Math.max(peak[id][m], st[m]); const ph = c.on ? c.phase : 'after'; if (ph !== lastPhase) { lastPhase = ph; since = 0; } else since += 1 / 60;
      const order = ['cast', 'travel', 'impact', 'linger', 'after']; age = ph === 'after' || ph === 'impact' ? since : c.u;
      while (x < moments.length && (order.indexOf(moments[x][0]) < order.indexOf(ph) || moments[x][0] === ph && age >= moments[x][1])) { const late = moments[x][0] !== ph; if (!late || true) { render(); g.drawImage(canvas, x * w, y * h); g.fillStyle = '#000a'; g.fillRect(x * w, y * h, 190, 18); g.fillStyle = '#fff'; g.fillText(`${id} ${p} ${late ? '(' + ph + ')' : ph} ${age.toFixed(2)}`, x * w + 4, y * h + 13); } x++; } }
    y++; }
  reset(); window.__peak = peak; return out.toDataURL('image/jpeg', 0.9);
}
async function toolSheet({ style, forms = FORM_NAMES, tiers = [0, 1, 2, 3, 4], w = 260, h = 340, turn = 0.9, morph = null, eyes = false }) {
  if (style) await setStyle(style); S.paused = true; S.tab = 'tool'; S.solo = !eyes; S.view = eyes ? 'eyes' : 'side'; S.turn = turn; const cols = morph ? morph.length : tiers.length, out = document.createElement('canvas'), g = out.getContext('2d'); out.width = w * cols; out.height = h * forms.length; renderer.setPixelRatio(1); renderer.setSize(w, h, false); camera.aspect = w / h; reset(); S.yaw = eyes ? 0.98 : 0; S.pitch = eyes ? 0.2 : 0.12;
  for (let y = 0; y < forms.length; y++) for (let x = 0; x < cols; x++) {
    const f = forms[y], big = { rod: [0.6, 2.3], broom: [-0.1, 2.2], sword: [0.32, 1.4], shield: [0, 1.15], lantern: [-0.12, 0.72], key: [0.12, 0.75], lump: [0, 0.4] }[f] || [0.2, 1.0]; S.focus = new THREE.Vector3(0, 1.2 + big[0], 0); S.dist = big[1];
    if (morph) { if (x === 0) { tool.setTier(tiers[0], { instant: true }); tool.become(y ? forms[y - 1] : 'lump', { seconds: 0.05 }); run(0.4); tool.become(f, { seconds: 1 }); run(morph[0]); } else run(morph[x] - morph[x - 1]); } else { tool.setTier(tiers[x], { instant: true }); tool.become(f, { seconds: 0.05 }); run(0.35); }
    render(); g.drawImage(canvas, x * w, y * h);
  }
  return out.toDataURL('image/jpeg', 0.9);
}
// How many times each pixel is covered by see-through effect layers, averaged over the picture, plus the worst tenth of it.
let odRT = null; const odMats = new Map();
function overdraw(w = 192, h = Math.round(192 / camera.aspect)) {
  odRT ||= new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType }); odRT.setSize(w, h); const s = new THREE.Scene(), home = fx.group.parent, swap = [];
  for (const m of fx.group.children) { if (!m.visible || !m.material.transparent) { swap.push([m, m.material, m.visible]); m.visible = false; continue; } let k = odMats.get(m.material); if (!k) { k = new THREE.ShaderMaterial({ uniforms: m.material.uniforms, defines: m.material.defines, vertexShader: m.material.vertexShader, fragmentShader: m.material.fragmentShader, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending }); k.blendDst = THREE.OneFactor; k.blendSrc = THREE.OneFactor; k.depthTest = false; k.fragmentShader = k.fragmentShader.replace(/discard;/g, '{ gl_FragColor = vec4(1.0); return; }').replace(/}\s*$/, ' gl_FragColor = vec4(1.0); }'); odMats.set(m.material, k); } swap.push([m, m.material, true]); m.material = k; }
  s.add(fx.group); const rt = renderer.getRenderTarget(), c = renderer.getClearColor(new THREE.Color()).clone(), a = renderer.getClearAlpha(); renderer.setClearColor(0, 0); renderer.setRenderTarget(odRT); renderer.clear(); renderer.render(s, camera); const px = new Uint16Array(w * h * 4); renderer.readRenderTargetPixels(odRT, 0, 0, w, h, px); renderer.setRenderTarget(rt); renderer.setClearColor(c, a);
  for (const [m, mt, v] of swap) { m.material = mt; m.visible = v; } home.add(fx.group); const v = []; for (let i = 0; i < px.length; i += 4) v.push(THREE.DataUtils.fromHalfFloat(px[i])); v.sort((x, y) => x - y); return { mean: +(v.reduce((x, y) => x + y, 0) / v.length).toFixed(2), p90: v[Math.floor(v.length * 0.9)] };
}
window.__fx = { setStyle, ready, press, overdraw, fx, spells, tool, scenes, S, D, log, hooks, camera, renderer, cast, step, run, reset, render, sheet, toolSheet, setBg, resize, place, SPELLS, FORM_NAMES, buildMs, stats: () => ({ calls, tris, fps: window.__fps, ...fx.stats() }) };
await spells.load(first); await tool.setStyle(first); await setBg(q.get('bg') || 'ward'); step(0.016); render(); sync(); requestAnimationFrame(frame); window.__ready = true;

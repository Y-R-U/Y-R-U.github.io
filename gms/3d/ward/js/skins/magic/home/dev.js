// dev_home_magic.html: the home, already in the magical world. ?world=real ?state=aftermath ?quality=low|medium|high|ultra ?spawn=yard ?ui=0 ?mobs=1. Tap a thing to hit it.
import * as THREE from 'three';
import { skin, setFeet } from './index.js';
import { EYE_HEIGHT, PLAYER_RADIUS } from '../../../layout.js';
import { createSettings, createResolution } from '../../../engine/settings.js';
import { createCamera } from '../../../engine/camera.js';
import { createPlayer } from '../../../engine/player.js';
import { createInput } from '../../../engine/input.js';
import { createHud } from '../../../engine/hud.js';
import { loadPlace } from '../../../places/index.js';
import { T } from '../../../twin/look.js';
import { mountPlace } from '../../../places/stage.js';

const q = new URLSearchParams(location.search), $ = s => document.querySelector(s);
async function start() {
  const t0 = performance.now(), canvas = $('#c'), surface = $('#view'), place = { ...await loadPlace('home', { state: 'tidy' }), skin: async () => skin, first: null };
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1; renderer.info.autoReset = false;
  const settings = createSettings(renderer.getContext()), quality = settings.level(), scene = new THREE.Scene(), rig = createCamera(place.bounds, EYE_HEIGHT), camera = rig.camera;
  const stage = await mountPlace({ place, scene, renderer, quality, radius: PLAYER_RADIUS, progress: () => new Promise(r => setTimeout(r)) }), { twin, lighting, cutaway, world } = stage, first = place.spawns[q.get('spawn')] || place.spawns.patio;
  const player = createPlayer(); player.enter(scene, world, first); await player.embody(scene); rig.yaw = first.yaw; twin.paintPerson(player.character.object, true); lighting.setPlayer(player.character.object);
  let mobs = null; twin.start({ scene, renderer, camera, physics: world, player, cutaway, people: () => [{ x: player.pos.x, z: player.pos.z, r: PLAYER_RADIUS + 0.03 }, ...(mobs?.bodies?.() || [])], relight: place.relight });
  if (q.has('mobs')) { const m = await import('../../../mobs/index.js'); mobs = m.createMobs({ world, sim: twin.sim, scene, hooks: {} }); setFeet(() => mobs.bodies().map(b => ({ x: b.x, z: b.z, r: 0.3 }))); }
  if (await stage.grow()) twin.setOpen(); stage.wake();
  const tiny = new THREE.WebGLRenderTarget(4, 4), once = async () => { await renderer.compileAsync(scene, camera); renderer.setRenderTarget(tiny); renderer.render(scene, camera); renderer.setRenderTarget(null); };
  cutaway.refresh(); player.character.object.visible = true; const all = async () => { await once(); for (const on of [true, false]) { cutaway.allVariants(on); await cutaway.whole(once); } };
  await all(); cutaway.refresh();

  let third = false, state = 'tidy', hud = null, input = null, ratio = 1; const size = { w: 0, h: 0 }, resolution = createResolution(settings, r => { ratio = r; });
  const meter = { t: 0, n: 0, sum: 0, max: 0, fps: 0, ms: 0, worst: 0, calls: 0, triangles: 0 }, stats = () => ({ ...meter, world: twin.world, programs: renderer.info.programs.length, textures: renderer.info.memory.textures, view: rig.view, seen: [...stage.seen], loadMs });
  function resize() { const w = surface.clientWidth, h = surface.clientHeight; if (!w || w === size.w && h === size.h) return; size.w = w; size.h = h; renderer.setSize(w, h, false); rig.resize(w, h); twin.resize?.(h * renderer.getPixelRatio()); hud?.relayout(); }
  function setView(v) { if (v === rig.view) return; if (v === 'third') { rig.tilt = 0; if (rig.blend === 0) player.face(rig.yaw); } else rig.pitch = 0; rig.setView(v); input.viewChanged(); hud.setView(v); lighting.setView(v); third = v === 'third'; }
  const act = a => { if (a === 'view') setView(rig.view === 'first' ? 'third' : 'first'); else if (a === 'autorun') { player.autorun = !player.autorun; hud.setAutorun(player.autorun); } else if (a === 'fullscreen') hud.fullscreen(); else if (a === 'settings') hud.openPanel(); else if (a === 'close') hud.openPanel(false); };
  hud = createHud({ settings, act, supports: new Set(lighting.supports), builtLevel: quality, stats }); input = createInput(surface, { isThird: () => rig.view === 'third', onStick: s => hud.stick(s), onAction: act });
  const applyFx = () => { const f = settings.fx(); lighting.applySettings({ shadows: f.shadows, reflections: f.reflections, ao: f.ao }); player.blob = f.shadows === 'off'; }; applyFx(); settings.onChange(k => { applyFx(); if (k === 'preset' || k === 'scale') resolution.restart(); });
  new ResizeObserver(resize).observe(surface); resolution.restart(); resize();

  const bar = $('#dev'), button = (t, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.addEventListener('pointerdown', e => e.stopPropagation()); b.addEventListener('click', () => fn(b)); bar.append(b); return b; };
  const other = () => twin.world === 'real' ? 'magic' : 'real', near = f => twin.sim.list().filter(f).sort((a, b) => Math.hypot(a.x - player.pos.x, a.z - player.pos.z) - Math.hypot(b.x - player.pos.x, b.z - player.pos.z))[0], blow = (e, k = 0.34) => twin.hit(e.id, e.max * k, { x: e.x - player.pos.x, z: e.z - player.pos.z });
  button('Switch world', () => twin.switchWorld(other())); button('Half way', b => { half = !half; b.setAttribute('aria-pressed', half); if (half && !stopped()) twin.switchWorld(other()); }); button('View', () => act('view')); const sb = button('Aftermath', () => setState(state === 'tidy' ? 'aftermath' : 'tidy')); const spots = Object.keys(place.spawns); let at = 0; button('Go to', () => pose({ ...place.spawns[spots[at = (at + 1) % spots.length]] }));
  const pick = document.createElement('select'); pick.setAttribute('aria-label', 'Object'); pick.innerHTML = twin.sim.list().map(e => `<option>${e.id}</option>`).join(''); bar.append(pick); pick.onchange = () => face(twin.sim.get(pick.value));
  button('Hit', () => { const e = twin.sim.get(pick.value); face(e); blow(e); }); button('Repair', () => twin.repair(pick.value)); button('Hit all', () => twin.sim.list().forEach(e => blow(e))); button('Repair all', () => twin.repairAll()); button('Repair nearest', () => { const e = near(e => e.step); if (e) twin.repair(e.id); });
  const out = document.createElement('output'); bar.append(out); setInterval(() => { out.textContent = `${twin.world} ${meter.fps.toFixed(0)} fps, ${meter.calls} draws, ${Math.round(meter.triangles / 1000)}k`; }, 300);
  function face(e) { const p = player.pos, d = Math.hypot(e.x - p.x, e.z - p.z); if (d < 1 || d > 2.6) { let best = null; for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12, x = e.x + Math.cos(a) * 1.8, z = e.z + Math.sin(a) * 1.8; if (place.roomAt(x, z) !== place.roomAt(e.x + (e.base.length ? 0 : Math.sin(e.rot) * 0.3), e.z + (e.base.length ? 0 : Math.cos(e.rot) * 0.3)) || !world.free(x, z)) continue; const s = Math.sin(e.rot) * Math.cos(a) + Math.cos(e.rot) * Math.sin(a); if (!best || s > best.s) best = { x, z, s }; } if (best) pose({ x: best.x, z: best.z, view: 'first' }); } pose({ yaw: Math.atan2(player.pos.x - e.x, player.pos.z - e.z), pitch: e.base.length ? -0.35 : 0 }); }
  async function setState(s) { state = await stage.setState(s); sb.setAttribute('aria-pressed', s !== 'tidy'); cutaway.refresh(); const p = player.pos; if (!world.free(p.x, p.z)) Object.assign(p, world.nearestFree(p.x, p.z)); }
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let tap = null; surface.addEventListener('pointerdown', e => { tap = tap ? { many: true } : { x: e.clientX, y: e.clientY, at: performance.now(), id: e.pointerId }; }); surface.addEventListener('pointercancel', () => { tap = null; });
  surface.addEventListener('pointerup', e => { const t = tap; tap = null; if (!t || t.many || t.id !== e.pointerId || performance.now() - t.at > 350 || Math.hypot(e.clientX - t.x, e.clientY - t.y) > 12) return; const r = surface.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(ndc, camera); const h = twin.pick(ray.ray); if (h) blow(twin.sim.get(h.id)); });

  let last = 0, snap = true, half = false; const stopped = () => T.twMix.value.z > 0 && T.twWave.value.w > 2.6 && T.twWave.value.w < 4.2;
  function step(dt) {
    renderer.info.reset(); if (ratio !== renderer.getPixelRatio()) { renderer.setPixelRatio(ratio); twin.resize?.(size.h * ratio); } const look = input.takeLook(); if (look.x || look.y) rig.look(look.x, look.y, settings.raw.sens); const z = input.takeZoom(); if (z && third) rig.zoomBy(z);
    player.update(dt, input.movement(), rig.yaw); rig.update(dt, player.pos, player.bob); player.show(camera, rig.blend); cutaway.update(camera.position, rig.focus, rig.blend, rig.dist, dt, snap); snap = false; twin.update(half && stopped() ? 1e-6 : dt); mobs?.update(dt, player, camera); stage.update(dt, camera, player.pos, rig.blend > 0); hud.onDark(true);
  }
  const draw = () => { renderer.render(scene, camera); meter.calls = renderer.info.render.calls; meter.triangles = renderer.info.render.triangles; };
  function frame(now) { requestAnimationFrame(frame); const ms = last ? now - last : 16.7, lim = settings.raw.fps; if (last && lim && ms < 1000 / lim - 2.5) return; last = now; step(Math.min(0.1, ms / 1000)); draw(); resolution.sample(ms); meter.n++; meter.sum += ms; meter.max = Math.max(meter.max, ms); if (now - meter.t > 500) { meter.ms = meter.sum / meter.n; meter.fps = 1000 / meter.ms; meter.worst = meter.max; meter.t = now; meter.n = meter.sum = meter.max = 0; } }
  function pose({ x, z, yaw, pitch, zoom, view, tilt } = {}) { if (x !== undefined || z !== undefined) player.teleport(x ?? player.pos.x, z ?? player.pos.z); if (view) setView(view); if (yaw !== undefined) { rig.yaw = yaw; player.face(yaw); } if (pitch !== undefined) rig.pitch = pitch; if (tilt !== undefined) rig.tilt = tilt; if (zoom !== undefined) rig.setZoom(zoom); rig.snap(); snap = true; step(0); draw(); }
  if (q.get('state') === 'aftermath') await setState('aftermath'); step(0); draw();
  const loadMs = Math.round(performance.now() - t0); if (q.get('ui') === '0') $('#hud').style.display = 'none'; $('#wait').remove(); requestAnimationFrame(frame);
  if (q.get('world') !== 'real') await twin.switchWorld('magic');
  window.__home = { THREE, scene, camera, renderer, player, rig, world, stage, twin, lighting, cutaway, settings, mobs, step, draw, pose, setState, setView, stats, face }; setTimeout(() => { window.__ready = true; }, 50);
}
start().catch(e => { console.error(e); $('#wait').textContent = String(e.stack || e); });

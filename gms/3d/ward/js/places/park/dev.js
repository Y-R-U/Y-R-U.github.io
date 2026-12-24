// dev_park.html: the park with the game's own controls. ?state=aftermath ?quality=low|medium|high|ultra ?spawn=lawn ?ui=0 ?life=0 ?gardener=0

import * as THREE from 'three';
import { EYE_HEIGHT, PLAYER_RADIUS } from '../../layout.js';
import { createSettings, createResolution } from '../../engine/settings.js';
import { createCamera } from '../../engine/camera.js';
import { createPlayer } from '../../engine/player.js';
import { createInput } from '../../engine/input.js';
import { createHud } from '../../engine/hud.js';
import { loadPlace } from '../index.js';
import { mountPlace } from '../stage.js';
import { createParkLife } from './life.js';
import { createGardener } from '../../people/gardener.js';

const q = new URLSearchParams(location.search), $ = s => document.querySelector(s);
// nothing here may write over the game's save
const get = Storage.prototype.getItem, set = Storage.prototype.setItem, own = k => k === 'ward.world' ? 'ward.dev.park' : k;
Storage.prototype.getItem = function (k) { return get.call(this, own(k)); }; Storage.prototype.setItem = function (k, v) { return set.call(this, own(k), v); };

let gardenerRef = null;
async function start() {
  const t0 = performance.now(), canvas = $('#c'), surface = $('#view'), place = await loadPlace(q.get('place') || 'park', { state: q.get('state') || 'tidy' });
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1; renderer.info.autoReset = false;
  const settings = createSettings(renderer.getContext()), quality = settings.level(), scene = new THREE.Scene(), rig = createCamera(place.bounds, EYE_HEIGHT), camera = rig.camera;
  const stage = await mountPlace({ place, scene, renderer, quality, radius: PLAYER_RADIUS, state: { first: null }, progress: t => { $('#wait').textContent = { rooms: 'Letting the grass grow', things: 'Setting out the benches', light: 'Waiting for the evening', ready: 'Nearly there' }[t]; return new Promise(r => setTimeout(r)); } });
  const { twin, lighting, cutaway, world } = stage, first = place.spawns[q.get('spawn')] || place.spawns.start;
  const player = createPlayer(); player.enter(scene, world, first); await player.embody(scene); rig.setPlace(place.bounds); rig.yaw = first.yaw; twin.paintPerson(player.character.object, true); lighting.setPlayer(player.character.object);
  twin.start({ scene, renderer, camera, physics: world, player, cutaway, people: () => [{ x: player.pos.x, z: player.pos.z, r: PLAYER_RADIUS + 0.03 }, ...(gardenerRef?.bodies() || [])] });
  if (await stage.grow()) twin.setOpen(); stage.wake();
  const tiny = new THREE.WebGLRenderTarget(4, 4), once = async () => { await renderer.compileAsync(scene, camera); renderer.setRenderTarget(tiny); renderer.render(scene, camera); renderer.setRenderTarget(null); };
  cutaway.refresh(); player.character.object.visible = true; await once(); for (const on of [true, false]) { cutaway.allVariants(on); await cutaway.whole(once); }
  if (twin.air) twin.air.points.visible = twin.air.edge.visible = false;

  const life = q.get('life') === '0' ? null : await createParkLife({ scene, world, lighting, quality, paint: o => twin.paintPerson(o, true) });
  const labels = document.createElement('div'); $('#hud').append(labels); const gardener = q.get('gardener') === '0' ? null : await createGardener({ scene, camera, surface, world, player, twin, quality, labels, adopt: o => { twin.paintPerson(o, true); lighting.adopt(o); }, warm: +q.get('warm') || 0 });
  await once();
  gardenerRef = gardener;
  let third = false, state = 'tidy', hud = null, input = null; const size = { w: 0, h: 0 }; let ratio = 1; const resolution = createResolution(settings, r => { ratio = r; });
  const meter = { t: 0, n: 0, sum: 0, max: 0, fps: 0, ms: 0, worst: 0, calls: 0, triangles: 0 }, stats = () => ({ ...meter, width: canvas.width, height: canvas.height, programs: renderer.info.programs.length, textures: renderer.info.memory.textures, view: rig.view, seen: [...stage.seen], bake: lighting.info, loadMs });
  function resize() { const w = surface.clientWidth, h = surface.clientHeight; if (!w || w === size.w && h === size.h) return; size.w = w; size.h = h; renderer.setSize(w, h, false); rig.resize(w, h); hud?.relayout(); }
  function setView(v) { if (v === rig.view) return; if (v === 'third') { rig.tilt = 0; if (rig.blend === 0) player.face(rig.yaw); } else rig.pitch = 0; rig.setView(v); input.viewChanged(); hud.setView(v); lighting.setView(v); third = v === 'third'; }
  const act = a => { if (a === 'view') setView(rig.view === 'first' ? 'third' : 'first'); else if (a === 'autorun') { player.autorun = !player.autorun; hud.setAutorun(player.autorun); } else if (a === 'fullscreen') hud.fullscreen(); else if (a === 'settings') hud.openPanel(); else if (a === 'close') hud.openPanel(false); };
  hud = createHud({ settings, act, supports: new Set(lighting.supports), builtLevel: quality, stats }); input = createInput(surface, { isThird: () => rig.view === 'third', onStick: s => hud.stick(s), onAction: act });
  const applyFx = () => { const f = settings.fx(); lighting.applySettings({ shadows: f.shadows, reflections: f.reflections, ao: f.ao }); player.blob = f.shadows === 'off'; }; applyFx(); settings.onChange(k => { applyFx(); if (k === 'preset' || k === 'scale') resolution.restart(); });
  new ResizeObserver(resize).observe(surface); resolution.restart(); resize();

  const bar = document.createElement('div'); bar.id = 'dev'; $('#hud').append(bar);
  const button = (t, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.addEventListener('pointerdown', e => e.stopPropagation()); b.addEventListener('click', () => fn(b)); bar.append(b); return b; };
  const sb = button('Aftermath', () => setState(state === 'tidy' ? 'aftermath' : 'tidy')); button('Tidy one', () => { const e = twin.sim.list().filter(e => e.step).sort((a, b) => Math.hypot(a.x - player.pos.x, a.z - player.pos.z) - Math.hypot(b.x - player.pos.x, b.z - player.pos.z))[0]; if (e) twin.repair(e.id); });
  const spots = Object.keys(place.spawns); let at = 0; 
  button('Go to', () => { const s = place.spawns[spots[at = (at + 1) % spots.length]]; pose({ ...s }); });
  if (gardener) { const MOOD = ['cold', 'mild', 'warm']; let m = 0; button('Say', () => { gardener.stare(); gardener.say('greet', true); }); button('Mood: cold', b => { m = (m + 1) % 3; gardener.warm = [0, 0.4, 0.9][m]; b.textContent = 'Mood: ' + MOOD[m]; gardener.say('greet', true); }); button('Next job', () => gardener.skip()); button('Find him', () => { const { x, z } = gardener.of('gardener').def, p = world.nearestFree(x + 1.5, z + 1.5) || { x, z }; pose({ x: p.x, z: p.z, yaw: Math.atan2(p.x - x, p.z - z) }); }); }
  async function setState(s) { state = await stage.setState(s); sb.setAttribute('aria-pressed', s !== 'tidy'); cutaway.refresh(); const p = player.pos; if (!world.free(p.x, p.z)) Object.assign(p, world.nearestFree(p.x, p.z)); }
  // tap to hit
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let tap = null;
  surface.addEventListener('pointerdown', e => { tap = tap ? { many: true } : { x: e.clientX, y: e.clientY, at: performance.now(), id: e.pointerId }; }); surface.addEventListener('pointercancel', () => { tap = null; });
  surface.addEventListener('pointerup', e => { const t = tap; tap = null; if (!t || t.many || t.id !== e.pointerId || performance.now() - t.at > 350 || Math.hypot(e.clientX - t.x, e.clientY - t.y) > 12) return; const r = surface.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(ndc, camera); const h = twin.pick(ray.ray); if (h) { const en = twin.sim.get(h.id); twin.hit(h.id, en.max * 0.34, { x: en.x - player.pos.x, z: en.z - player.pos.z }); } });

  let last = 0, snap = true;
  function step(dt) {
    renderer.info.reset(); if (ratio !== renderer.getPixelRatio()) renderer.setPixelRatio(ratio);
    const look = input.takeLook(); if (look.x || look.y) rig.look(look.x, look.y, settings.raw.sens); const z = input.takeZoom(); if (z && third) rig.zoomBy(z);
    player.update(dt, input.movement(), rig.yaw); rig.update(dt, player.pos, player.bob); player.show(camera, rig.blend); life?.update(dt, { x: player.pos.x, z: player.pos.z, loud: player.speed > 2.6 }, camera); gardener?.update(dt); cutaway.update(camera.position, rig.focus, rig.blend, rig.dist, dt, snap); snap = false;
    twin.update(dt); stage.update(dt, camera, player.pos, rig.blend > 0); hud.onDark(third && rig.zoom > 0.78);
  }
  const draw = () => { renderer.render(scene, camera); meter.calls = renderer.info.render.calls; meter.triangles = renderer.info.render.triangles; };
  function frame(now) { requestAnimationFrame(frame); const ms = last ? now - last : 16.7, lim = settings.raw.fps; if (last && lim && ms < 1000 / lim - 2.5) return; last = now; step(Math.min(0.1, ms / 1000)); draw(); resolution.sample(ms); meter.n++; meter.sum += ms; meter.max = Math.max(meter.max, ms); if (now - meter.t > 500) { meter.ms = meter.sum / meter.n; meter.fps = 1000 / meter.ms; meter.worst = meter.max; meter.t = now; meter.n = meter.sum = meter.max = 0; } }
  function pose({ x, z, yaw, pitch, zoom, view, tilt } = {}) { if (x !== undefined || z !== undefined) player.teleport(x ?? player.pos.x, z ?? player.pos.z); if (view) setView(view); if (yaw !== undefined) { rig.yaw = yaw; player.face(yaw); } if (pitch !== undefined) rig.pitch = pitch; if (tilt !== undefined) rig.tilt = tilt; if (zoom !== undefined) rig.setZoom(zoom); rig.snap(); snap = true; step(0); draw(); }
  if (place.state !== 'tidy') await setState(place.state); else { step(0); draw(); }
  const loadMs = Math.round(performance.now() - t0);
  window.__home = { THREE, scene, camera, renderer, player, rig, world, stage, life, gardener, twin, lighting, cutaway, settings, step, draw, pose, setState, setView, stats };
  if (q.get('ui') === '0') { $('#hud').style.display = 'none'; } $('#wait').remove(); requestAnimationFrame(frame); setTimeout(() => { window.__ready = true; }, 50);
}
start().catch(e => { console.error(e); $('#wait').textContent = String(e.stack || e); });

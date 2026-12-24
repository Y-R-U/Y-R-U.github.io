// dev_bush_magic.html: the bush walk, already in the magical world. ?world=real ?state=aftermath ?quality=low|medium|high|ultra ?spawn=arena ?ui=0 ?bear=0 ?mobs=1. Tap a thing to hit it.
// HEIGHT marks what js/engine has to know about hills; if the shared engine can do it by itself these lines step back.
import * as THREE from 'three';
import { skin, wake, state as look } from './skin.js';
import { EYE_HEIGHT, PLAYER_RADIUS } from '../../../layout.js';
import { createSettings, createResolution } from '../../../engine/settings.js';
import { createCamera } from '../../../engine/camera.js';
import { createPlayer } from '../../../engine/player.js';
import { createInput } from '../../../engine/input.js';
import { createHud } from '../../../engine/hud.js';
import { loadPlace } from '../../../places/index.js';
import { mountPlace } from '../../../places/stage.js';

const q = new URLSearchParams(location.search), $ = s => document.querySelector(s);
const get = Storage.prototype.getItem, set = Storage.prototype.setItem, own = k => k === 'ward.world' ? 'ward.dev.bushmagic' : k; Storage.prototype.getItem = function (k) { return get.call(this, own(k)); }; Storage.prototype.setItem = function (k, v) { return set.call(this, own(k), v); };
async function start() {
  const t0 = performance.now(), canvas = $('#c'), surface = $('#view'), place = { ...await loadPlace('bush', { state: 'tidy' }), skin: async () => skin, first: null };
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1; renderer.info.autoReset = false; renderer.domElement.style.background = '#000';
  const settings = createSettings(renderer.getContext()), quality = settings.level(), scene = new THREE.Scene(), rig = createCamera(place.bounds, EYE_HEIGHT), camera = rig.camera, WORDS = { rooms: 'Waking the trees', things: 'Asking everybody to stand still', light: 'Hanging up the moon', ready: 'Nearly there' };
  const stage = await mountPlace({ place, scene, renderer, quality, radius: PLAYER_RADIUS, state: { first: null }, progress: t => { if (WORDS[t] && $('#wait')) $('#wait').textContent = WORDS[t]; return new Promise(r => setTimeout(r)); } });
  const { twin, lighting, cutaway, world } = stage, groundAt = place.groundAt, first = place.spawns[q.get('spawn')] || place.spawns.start;
  const player = createPlayer(); player.enter(scene, world, first); await player.embody(scene); const blob = scene.getObjectByName('playerShadow'); rig.setPlace(place.bounds); rig.yaw = first.yaw; twin.paintPerson(player.character.object, true); lighting.setPlayer(player.character.object);
  let mobs = null, bear = null; twin.start({ scene, renderer, camera, physics: world, player, cutaway, relight: place.relight, people: () => [{ x: player.pos.x, z: player.pos.z, r: PLAYER_RADIUS + 0.03 }, ...(bear?.bodies() || []), ...(mobs?.bodies?.() || [])] });
  if (await stage.grow()) twin.setOpen(); stage.wake();
  if (q.get('bear') !== '0') { const m = await import('../../../mobs/bear/index.js'), { MOON } = await import('./moon.js'); bear = m.createGuardian({ scene, world, groundAt, ...skin.keeper, light: skin.mobLight, shade: MOON, things: id => !!twin.sim.get(id), hooks: { onAttackPlayer: i => trial?.attack(i), onDamageEntity: (id, a, d) => twin.hit(id, a, d, 'bear'), onEvent: e => { if (e.type === 'wake') wake(1); if (e.type === 'sleep' || e.type === 'pass') wake(0); trial?.event(e); } } }); lighting.addBody?.(bear.object); }
  if (q.has('mobs')) { const m = await import('../../../mobs/index.js'); mobs = m.createMobs({ world, sim: twin.sim, scene, groundAt, hooks: { onAttackPlayer() {} } }); mobs.setLight(skin.mobLight); }
  const tiny = new THREE.WebGLRenderTarget(4, 4), once = async () => { await renderer.compileAsync(scene, camera); renderer.setRenderTarget(tiny); renderer.render(scene, camera); renderer.setRenderTarget(null); };
  cutaway.refresh(); player.character.object.visible = true; const all = async () => { await once(); for (const on of [true, false]) { cutaway.allVariants(on); await cutaway.whole(once); } }; await all(); cutaway.refresh(); if (twin.air) twin.air.points.visible = twin.air.edge.visible = false; if (mobs) await mobs.warm(renderer, camera, { mouse: 2, rat: 2, thorn: 2, king: 0 });

  // HEIGHT
  let eyeY = groundAt(first.x, first.z); const knows = () => !!rig.groundAt;
  function lift(dt) { const y = groundAt(player.pos.x, player.pos.z); eyeY += (y - eyeY) * (dt > 0 ? 1 - Math.exp(-dt * 14) : 1); if (Math.abs(eyeY - y) > 0.6) eyeY = y; if (knows()) return; player.character.object.position.y = y; blob.position.y = y + 0.02; const c = camera.position; c.y += eyeY; const low = groundAt(c.x, c.z) + 0.35; if (c.y < low) { c.y = low; if (rig.blend > 0) camera.lookAt(player.pos.x, y + 1.0, player.pos.z); } camera.updateMatrixWorld(); }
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
  button('Switch world', () => twin.switchWorld(other())); button('View', () => act('view')); const sb = button('Aftermath', () => setState(state === 'tidy' ? 'aftermath' : 'tidy')); const spots = Object.keys(place.spawns); let at = 0; button('Go to', () => pose({ ...place.spawns[spots[at = (at + 1) % spots.length]] }));
  button('Hit nearest', () => { const e = near(e => e.step < 3); if (e) blow(e); }); button('Repair nearest', () => { const e = near(e => e.step); if (e) twin.repair(e.id); }); button('Repair all', () => twin.repairAll()); button('Wake ring', b => { ringOn = !ringOn; b.setAttribute('aria-pressed', ringOn); wake(ringOn ? 1 : 0); });
  const out = document.createElement('output'); bar.append(out); setInterval(() => { out.textContent = `${twin.world} ${meter.fps.toFixed(0)} fps, ${meter.calls} draws, ${Math.round(meter.triangles / 1000)}k`; }, 300); let ringOn = false, trial = null;
  if (bear) trial = (await import('./trial.js')).createTrial({ bear, player, rig, place, world, button, pose: p => pose(p), camera, surface });
  async function setState(s) { state = await stage.setState(s); sb.setAttribute('aria-pressed', s !== 'tidy'); cutaway.refresh(); const p = player.pos; if (!world.free(p.x, p.z)) Object.assign(p, world.nearestFree(p.x, p.z)); }
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let tap = null; surface.addEventListener('pointerdown', e => { tap = tap ? { many: true } : { x: e.clientX, y: e.clientY, at: performance.now(), id: e.pointerId }; }); surface.addEventListener('pointercancel', () => { tap = null; });
  surface.addEventListener('pointerup', e => { const t = tap; tap = null; if (!t || t.many || t.id !== e.pointerId || performance.now() - t.at > 350 || Math.hypot(e.clientX - t.x, e.clientY - t.y) > 12) return; if (trial?.tap()) return; const r = surface.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(ndc, camera); const h = twin.pick(ray.ray); if (h) blow(twin.sim.get(h.id)); });

  let last = 0, snap = true, frozen = false;
  function step(dt) {
    renderer.info.reset(); if (ratio !== renderer.getPixelRatio()) { renderer.setPixelRatio(ratio); twin.resize?.(size.h * ratio); } const look = input.takeLook(); if (look.x || look.y) rig.look(look.x, look.y, settings.raw.sens); const z = input.takeZoom(); if (z && third) rig.zoomBy(z);
    player.update(dt, input.movement(), rig.yaw); trial?.before(dt); rig.update(dt, player.pos, player.bob); player.show(camera, rig.blend); lift(snap ? 0 : dt); cutaway.update(camera.position, rig.focus, rig.blend, rig.dist, dt, snap); snap = false; twin.update(dt); mobs?.update(dt, player, camera); if (trial) { trial.step(dt, trial.hero()); trial.after(dt); } stage.update(dt, camera, player.pos, rig.blend > 0); hud.onDark(true);
  }
  const draw = () => { renderer.render(scene, camera); meter.calls = renderer.info.render.calls; meter.triangles = renderer.info.render.triangles; };
  function frame(now) { requestAnimationFrame(frame); if (frozen) return; const ms = last ? now - last : 16.7, lim = settings.raw.fps; if (last && lim && ms < 1000 / lim - 2.5) return; last = now; step(Math.min(0.1, ms / 1000)); draw(); resolution.sample(ms); meter.n++; meter.sum += ms; meter.max = Math.max(meter.max, ms); if (now - meter.t > 500) { meter.ms = meter.sum / meter.n; meter.fps = 1000 / meter.ms; meter.worst = meter.max; meter.t = now; meter.n = meter.sum = meter.max = 0; } }
  function pose({ x, z, yaw, pitch, zoom, view, tilt } = {}) { if (x !== undefined || z !== undefined) player.teleport(x ?? player.pos.x, z ?? player.pos.z); if (view) setView(view); if (yaw !== undefined) { rig.yaw = yaw; player.face(yaw); } if (pitch !== undefined) rig.pitch = pitch; if (tilt !== undefined) rig.tilt = tilt; if (zoom !== undefined) rig.setZoom(zoom); rig.snap(); snap = true; step(0); draw(); }
  if (q.get('state') === 'aftermath') await setState('aftermath'); step(0); draw(); const loadMs = Math.round(performance.now() - t0); if (q.get('ui') === '0') $('#hud').style.display = 'none'; $('#wait').remove(); requestAnimationFrame(frame);
  if (q.get('world') !== 'real') await twin.switchWorld('magic', { seconds: 1.5 });
  window.__home = { THREE, scene, camera, renderer, player, rig, world, stage, twin, lighting, cutaway, settings, mobs, bear, trial, wake, look, step, draw, pose, setState, setView, stats, freeze(v) { frozen = v; last = 0; } }; setTimeout(() => { window.__ready = true; }, 50);
}
start().catch(e => { console.error(e); const w = $('#wait'); if (w) w.textContent = String(e.stack || e); });

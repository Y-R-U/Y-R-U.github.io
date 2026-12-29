import { takeProps } from './prefetch.js';
import { placeSheets } from './sheets.js';
// Puts a loaded place into a scene of its own: shell, things, twin system, light, cutaway, and what is drawn from where. Every place goes through here.
import { land } from '../engine/land.js';
import * as THREE from 'three';
import { createWorld, toWorldRect } from '../engine/collide.js';
import { createTwin } from '../twin/index.js';
import { useLook, newLook } from '../twin/look.js';
import { register, loadForms } from '../twin/skins.js';
import { turn as coveredTurn } from '../engine/turn.js';
import { setupPlaceLighting } from './light/lighting.js';
import { createPlaceCutaway } from './cutaway.js';
import { linkSupports } from './links.js';
import { applyState } from './state.js';
import { track } from './free.js';
import { paint } from '../skins/magic/texture.js';

// What comes back is the place in reality, ready to be drawn. Its other world follows with grow(), once twin.start() has been called; until then nobody can switch.
// compile(): called as soon as every material is known, before the light is baked.   skin: 'later' (default) or false for none
export async function mountPlace({ place, scene, renderer, quality, radius, store = null, state = {}, compile = null, turn = coveredTurn, progress = () => {} }) {
  const soon = place.prepare?.() || {}; await soon.rooms;
  land.set(place.groundAt); const ledger = track(renderer, scene), breathe = () => turn(), built = place.build({ renderer, quality }); scene.add(built.group);
  newLook(); let skin = null, undo = [];
  await progress('rooms', 0.25); await breathe();
  await soon.things; const twin = createTwin({ room: place.bounds, place: place.id, store }), props = new THREE.Group(), registry = []; props.name = 'props'; scene.add(props);
  for (const h of Object.values(built.hosts)) props.add(h);
  const prepared = takeProps(place, quality);
  for (const p of place.placements) {
    await turn();
    const { object, colliders } = prepared.get(p) || built.buildProp(p.type, { variant: p.variant, quality }); object.position.set(p.x, land.at(p.x, p.z), p.z); object.rotation.y = p.rot; scene.add(object); object.updateMatrixWorld(true); built.placed?.(p, object);
    twin.place(p, object, colliders, built.hostOf(p)); registry.push({ ...p, colliders });
  }
  await progress('things', 0.42); await breathe();
  const rects = built.solids.map(c => toWorldRect(c, undefined, c.tag || 'room')), world = built.world?.space?.world || createWorld(rects, place.bounds.w / 2, place.bounds.d / 2, radius);
  await twin.merge(built.merge || [...built.cutWalls.map(w => w.group), built.ceiling, ...Object.values(built.hosts)], { fixed: [...rects], seed: place.seed ?? 7, turn });
  const sim = twin.sim, placeOf = new Map(place.placements.map(p => [p.type + (p.bay || ''), p.place])); for (const e of sim.list()) e.place = placeOf.get(e.id) || place.id;       // who tidies up differs between house and yard
  const links = linkSupports(sim); twin.paint(scene);
  // The ward's bake wants everything in its first place and is corrected afterwards; the others are baked as they are found.
  const first = place.first && place.states[place.first].length ? s => applyState(s, place.states[place.first]) : null, own = !!built.light; if (!own) twin.restore({ first, ...state });
  const sheets = built.labels ? null : placeSheets(scene);
  const lighting = built.light ? built.light({ renderer, scene, quality }) : setupPlaceLighting({ renderer, scene, place, built, quality });
  // The bake draws the place hundreds of times. Progress is counted from real renders, so a stalled GPU stops the bar and lets the watchdog speak up.
  const passes = place.passes?.[quality] || 260, from = renderer.info.render.frame; let seenF = from;
  const watch = setInterval(() => { const f = renderer.info.render.frame; if (f !== seenF) { seenF = f; progress('light', 0.5 + 0.3 * Math.min(1, (f - from) / passes), Math.min(1, (f - from) / passes)); } }, 60);
  await soon.light; await progress('light', 0.5, 0); try { await lighting.finalize({ compile, turn }); } finally { clearInterval(watch); } await progress('ready', 0.82);
  const cutaway = built.cutaway ? built.cutaway(props) : createPlaceCutaway({ walls: built.cutWalls, ceiling: built.ceiling, dims: place.bounds, free: props });

  // What can be seen: in first person only rooms reached through a doorway or window that is in the picture; from above everything.
  const pm = new THREE.Matrix4(), v = new THREE.Vector4(), portals = (place.portals || []).map(p => ({ ...p, box: built.portalBox(p.id) })), seen = new Set(), FULL = [-1, -1, 1, 1];
  // the part of the picture a hole covers, cut down to the part `r` it is looked at through; null if nothing is left
  function through(b, r) {
    let x0 = 9, y0 = 9, x1 = -9, y1 = -9, behind = 0;
    for (let i = 0; i < 8; i++) { v.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z, 1).applyMatrix4(pm); if (v.w < 0.05) { behind++; continue; } const x = v.x / v.w, y = v.y / v.w; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    if (behind === 8) return null; if (behind) return r;
    const q = [Math.max(x0, r[0]), Math.max(y0, r[1]), Math.min(x1, r[2]), Math.min(y1, r[3])]; return q[2] > q[0] && q[3] > q[1] ? q : null;
  }
  function look(camera, pos, third) {
    seen.clear(); const here = place.roomAt(pos.x, pos.z); pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    const path = [], go = (room, rect) => { seen.add(room); path.push(room); for (const p of portals) { const o = p.a === room ? p.b : p.b === room && !p.out ? p.a : null; if (!o || path.includes(o) || path.length > 2) continue; const q = through(p.box, rect); if (q) go(o, q); } path.pop(); };
    if (third || !here) for (const r in place.rooms) seen.add(r); else go(here, FULL);
    for (const [h, g] of Object.entries(built.hosts)) g.visible = [...seen].some(r => place.rooms[r].host === h);
    built.update?.({ here, seen, third, camera });
    sheets?.update(camera);
  }
  // damage and repair change the light a moment later, when things have come to rest
  const touched = new Set(); sim.on(ev => { if (ev.entity && (ev.changed || ev.type === 'repair')) touched.add(ev.entity); if (ev.type === 'load') sim.list().forEach(e => { if (e.step) touched.add(e); }); });
  function update(dt, camera, pos, third) { look(camera, pos, third); const calm = !twin.stats().active && !twin.stats().later; if (calm && touched.size) { touched.forEach(e => lighting.moved?.(e)); touched.clear(); } lighting.update(dt, camera, calm); }
  // as if one thing had moved, so that the pass which corrects the light has run before play
  function nudge() { const e = sim.list().find(q => q.footprint?.length); if (e) touched.add(e); }
  function settle() { twin.settle(); touched.forEach(e => lighting.moved?.(e)); touched.clear(); lighting.finishLight?.(); }
  // A story leaves the whole place changed, so the light is baked afresh (about a second on a phone; do it behind a dark screen).
  async function setState(name, light = true) { sim.repairAll('story'); const s = place.states[name]; if (s.length) applyState(sim, s); else sim.log.length = 0; twin.settle(); touched.clear(); if (light) await lighting.finalize(); return name; }
  // Gives back every byte on the graphics card. `keep`: objects that travel with the player.
  function dispose(keep = [], done) { links.off(); skin?.leave?.(); undo.forEach(f => f()); sheets?.dispose(); built.dispose?.(); lighting.dispose?.(); return ledger.free(keep, done); }
  // Left standing for later: js/places/kept.js. mark(): the place itself stands; guests who come later do not stay.
  function mark() { twin.mark(); world.mark(); ledger.building(false); }
  // stay: other objects that belong to it, skip: those that travel with the player. Answers the materials of the guests
  function sleep(stay, skip) { undo.splice(0).forEach(f => f()); twin.sleep(); sheets?.sleep(); built.sleep?.(); world.trim(); return ledger.sleep(stay, skip); }
  function back(o) { land.set(place.groundAt); ledger.wake(); twin.resume(o); settle(); }
  // the place as it was left. Only the ward was not told before its light was baked
  const wake = () => twin.wake(own ? { first, ...state } : null);
  // The other world: fetched, shaped, and dressed over the building. dress(scene): lets others into the new materials before their shaders are built. False if there is none.
  async function grow(turn = coveredTurn, dress = null) {
    if (!place.skin) { twin.close(); return false; }
    await paint(); try { [skin] = await Promise.all([place.skin(), loadForms()]); } catch (e) { console.warn('part of', place.id, 'did not load', e); twin.close(); return false; }
    await turn(true); ledger.building(true); useLook(skin); undo = Object.entries(skin?.forms || {}).map(([k, f]) => register(k, f)); skin?.enter?.({ scene, built, place, quality });
    await twin.grow(turn, { air: skin?.air || built.air, scene }); await turn(true); dress?.(scene); lighting.include(scene); (cutaway.forget || cutaway.refresh).call(cutaway); ledger.building(false); return true;
  }
  return { prepared: prepared.size, get skin() { return skin; }, mark, sleep, back, weigh: skip => ledger.weigh(skip), wake, grow, place, built, twin, sim, scene, world, lighting, cutaway, props, registry, links, update, settle, nudge, setState, dispose, seen };
}

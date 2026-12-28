import { land } from './land.js';
import * as THREE from 'three';
import { CAST, NPCS, makePerson } from '../people/index.js';
import { attach } from '../people/move/index.js';
import { measure } from '../people/move/touch.js';
import { createBlobShadow } from './blob.js';
import { createSparing } from './sparing.js';
import { pool } from './pool.js';

import { work, turn as pauseTurn, CANCELLED } from './turn.js';

const STARE = 10, TAP_MS = 350, TAP_PX = 12, R = 0.34, TALL = 1.85, HALF = 0.17;

// The people of a place. Tap one and they look at the player for ten seconds. A scene moves them through go, place, pose, gaze, mouth and lids; see js/story.
//   api.of('nurse') -> n     n.gaze: () => Vector3 | null    n.mouth, n.lids: () => 0..1 | null    n.path: metres still to walk, empty when there
export function createNpcs({ scene, camera, surface, world, player, lighting, quality, labels, contest = false, turn = null, prepare = null }) {
  const list = [], v = new THREE.Vector3(), ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), box = new THREE.Box3(), hit = new THREE.Vector3(), sparing = createSparing(camera);
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  let near = null;
  // counted from the live meshes, so it is what the phone really draws
  const triangles = root => { let t = 0; root.traverseVisible(o => { if (o.isMesh) { const g = o.geometry; t += Math.min(g.drawRange.count, (g.index || g.attributes.position).count) / 3; } }); return Math.round(t); };

  async function add(def) {
    const key = pool.key('npc', def.id, def.by, def.who, def.dress, quality), had = pool.take(key), { person, label } = had || await makePerson(def.by, { ...def.who, quality, turn }, null, def.dress); def = { ...def };
    if (had) pool.fresh(person); else { if (off.signal.aborted) { person.dispose?.(); return; } await turn?.(true); if (def.by === 'blend') { await measure(person, turn); attach(person, { ground: land.at, age: def.who.age }); await turn?.(true); } }
    const o = person.object, shadow = had?.shadow || createBlobShadow(); shadow.visible = true;
    o.position.set(def.x, land.at(def.x, def.z), def.z); o.rotation.y = def.yaw; o.userData.dynamic = true; o.name = 'npc'; o.userData.who = def.id;
    shadow.position.set(def.x, land.at(def.x, def.z) + 0.012, def.z);
    lighting.adopt?.(o); if (had) person.move?.snap(); else { await prepare?.(o); await prepare?.(shadow); } if (off.signal.aborted) { person.dispose?.(); return; } scene.add(o, shadow);
    const tag = document.createElement('div'); tag.className = 'npc-tag'; tag.textContent = label; tag.hidden = true; labels.append(tag);
    const n = { kin: key, by: label, id: def.id, def, person, o, shadow, tag, come: work.covered ? 1 : 0, label: contest ? label : def.label, stare: 0, solid: false, rect: null, path: [], pace: 1.05, speed: 0, here: true, gaze: null, mouth: null, lids: null, still: false };
    if (def.pose) { person.setPose(def.pose, def.opts, true); n.still = true; shadow.visible = false; }
    list.push(n); return n;
  }
  // They become obstacles only once the player is clear of the spot, so nobody gets stuck inside a new arrival.
  const settle = n => { if (n.still || !n.here) { n.solid = true; return; } if (Math.hypot(player.pos.x - n.def.x, player.pos.z - n.def.z) > HALF * 1.5 + world.radius) { n.rect ||= world.add({ x: 999, z: 999, hw: HALF, hd: HALF, s: 0, c: 1, tag: 'npc' }); n.rect.x = n.def.x; n.rect.z = n.def.z; n.solid = true; } };

  function pick(x, y) {
    const r = surface.getBoundingClientRect();
    ndc.set((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2); ray.setFromCamera(ndc, camera);
    let best = null, d0 = Infinity;
    for (const n of list) {
      if (!n.here) continue;
      const y = land.at(n.def.x, n.def.z); box.min.set(n.def.x - R, y, n.def.z - R); box.max.set(n.def.x + R, y + TALL, n.def.z + R);
      const d = ray.ray.intersectBox(box, hit) ? hit.distanceTo(ray.ray.origin) : Infinity;
      if (d < d0) { d0 = d; best = n; }
    }
    return best;
  }
  const taps = new Map(), off = new AbortController(), here = { signal: off.signal };
  surface.addEventListener('pointerdown', e => taps.set(e.pointerId, { x: e.clientX, y: e.clientY, t: performance.now(), alone: taps.size === 0 }), here);
  surface.addEventListener('pointercancel', e => taps.delete(e.pointerId), here);
  surface.addEventListener('pointerup', e => {
    const t = taps.get(e.pointerId); taps.delete(e.pointerId);
    if (!t || performance.now() - t.t > TAP_MS || Math.hypot(e.clientX - t.x, e.clientY - t.y) > TAP_PX) return;
    const n = pick(e.clientX, e.clientY); if (n && !api.quiet && !api.busy?.(e)) { api.stare(n); api.onTap?.(n); }
  }, here);

  const api = {
    list, pick,
    stare(n) { if (near && near !== n) near.stare = 0; near = n; n.stare = STARE; n.tag.textContent = contest ? `${n.label} · ${triangles(n.o).toLocaleString('en')} triangles` : n.label; },
    async load() { for (const d of contest ? NPCS : CAST) { if (off.signal.aborted) return; try { await add(d); } catch (e) { if (e === CANCELLED) throw e; console.error('ward: person not loaded', d.by, e); } await (turn || pauseTurn)(); } },
    quiet: false, onTap: null, of: id => list.find(n => n.id === id),
    // walk along points [[x, z], ...] at `pace` metres a second, then face `yaw`
    go(n, path, { pace = 1.05, yaw = null } = {}) { n.path = path.map(p => [...p]); n.pace = pace; n.solid = false; if (n.rect) n.rect.x = n.rect.z = 999; if (yaw !== null) n.def.yaw = yaw; },
    // be there at once
    place(n, x, z, yaw) { n.path = []; n.speed = 0; n.def.x = x; n.def.z = z; if (yaw !== undefined) n.def.yaw = n.o.rotation.y = yaw; n.solid = false; if (n.rect) n.rect.x = n.rect.z = 999; api.show(n, true); n.o.position.set(x, land.at(x, z), z); n.person.move?.snap(); },
    show(n, on) { if (on && !n.here) n.person.move?.snap(); n.here = on; n.o.visible = on; n.shadow.visible = on && !n.still; n.person.setOpacity(on ? 1 : 0); if (!on) { if (n.rect) n.rect.x = n.rect.z = 999; n.stare = 0; n.tag.hidden = true; } n.solid = false; },
    pose(n, name, opts, now) { n.still = name === 'sit' || name === 'lie'; n.person.setPose(name, opts, now); n.shadow.visible = n.here && !n.still; n.solid = false; if (n.rect) n.rect.x = n.rect.z = 999; },
    busy: null,       // set by the game: true if a tap has already meant something else
    dispose() { off.abort(); for (const n of list) { n.tag.remove(); n.o.removeFromParent(); n.shadow.removeFromParent(); if (n.rect) world.remove(n.rect); pool.put(n.kin, { person: n.person, shadow: n.shadow, label: n.by }, () => { n.shadow.geometry.dispose(); n.shadow.material.map?.dispose(); n.shadow.material.dispose(); n.person.dispose?.(); }); } list.length = 0; },
    update(dt) {
      sparing.begin(); for (const n of list) {
        if (!n.here) continue; if (n.come < 1) { n.come = Math.min(1, n.come + dt * 2.2); n.person.setOpacity(n.come); }      // somebody who was not here yet when the picture opened
        const m = n.person.move; let left = dt * n.pace * (m?.pull ?? 1); n.speed = 0;      // the body follows on its own feet: at a corner and while somebody gets up the way waits
        while (n.path.length && left > 0) { const [px, pz] = n.path[0], dx = px - n.def.x, dz = pz - n.def.z, d = Math.hypot(dx, dz), k = Math.min(1, left / (d || 1)); n.heading = d > 0.01 ? Math.atan2(dx, dz) : n.heading; n.def.x += dx * k; n.def.z += dz * k; n.speed = n.pace; left -= d; if (k === 1) n.path.shift(); }
        const walking = n.speed > 0 || n.path.length > 0; n.o.position.x = n.shadow.position.x = n.def.x; n.o.position.z = n.shadow.position.z = n.def.z; if (walking && !land.flat) { n.o.position.y = land.at(n.def.x, n.def.z); n.shadow.position.y = n.o.position.y + 0.03; }
        if (!n.solid && !walking) settle(n);
        n.stare = Math.max(0, n.stare - dt);
        const want = m?.rising ? n.o.rotation.y : walking ? n.heading ?? n.def.yaw : n.still ? n.def.yaw : n.stare > 0 ? Math.atan2(player.pos.x - n.def.x, player.pos.z - n.def.z) : n.def.yaw, d = wrap(want - n.o.rotation.y);
        n.o.rotation.y += Math.sign(d) * Math.min(Math.abs(d) * (1 - Math.exp(-dt * 5)), dt * 3.2);
        const step = sparing.due(n, dt, !walking && Math.abs(d) < 0.02 && !m?.busy && !n.gaze && !n.mouth, api.quiet); if (step) {
        const gaze = n.gaze?.(); n.person.look?.(gaze || (n.stare > 0 ? v.set(camera.position.x, Math.min(camera.position.y, 1.75), camera.position.z) : null));
        n.person.update(step, n.speed); const lids = n.lids?.(), mouth = n.mouth?.(); if (n.person.mouth && !contest) n.person.mouth(mouth || 0); if (lids) n.person.lids?.(lids); if (n.def.toes) n.person.toes?.(); }
        if (m) { n.shadow.position.x = m.x; n.shadow.position.z = m.z; if (!land.flat) n.shadow.position.y = land.at(m.x, m.z) + 0.03; }
        n.tag.hidden = !(n.stare > 0) || api.quiet;
        if (!n.tag.hidden) {
          v.set(n.def.x, n.still ? 1.35 : 1.92, n.def.z).project(camera);
          n.tag.hidden = v.z > 1 || Math.abs(v.x) > 1.1;
          n.tag.style.transform = `translate(-50%,-100%) translate(${((v.x + 1) / 2 * surface.clientWidth).toFixed(1)}px,${Math.max(30, (1 - v.y) / 2 * surface.clientHeight).toFixed(1)}px)`;
        }
      }
    },
  };
  return api;
}

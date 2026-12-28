// One world, two looks. Calls, in this order: place() for every prop, merge(), paint() before the light is baked, start(), wake(), then update() each frame.
// All that is reality. The other look follows when there is time: grow(turn) makes it, open() allows the switch; whoever asks for a switch earlier waits.
import * as THREE from 'three';
import { lowOf, createSim, itemsFrom, placeRect } from './sim.js';
import { KINDS } from './kinds.js';
import { skin, hasMagic } from './skins.js';
import { trackedSteps, putLast, write, apart } from './batch.js';
import { mergeSteps } from '../engine/merge.js';
import { hook, hookAll, dressAll, waveMaterial, markRing, T, GLOWS } from './look.js';
import { createRelight } from './relight.js';

const LEAST = 13, NO_RELIGHT = { shadows() {}, floorMap() {}, wallMap() {}, warm() {} };
// store: { read() -> saved text or data | null, write(sim), clear() }; without one nothing is kept.   air: see js/twin/air.js
export function createTwin({ room, place = 'ward', store = null }) {
  const placed = [], hosts = new Map(), skins = { real: new Map(), magic: new Map() }, handles = { real: new Map(), magic: new Map() }, groups = { real: [], magic: [] };
  const later = [], active = new Set(), listeners = [], slots = new Map(), blow = new Map(), onWall = new Map(), box = new THREE.Box3(), v = new THREE.Vector3(), veiled = new Map();
  let sim = null, ctx = null, world = 'real', relight = null, stale = false, sw = null, unease = null, glowAt = 0, waves = [], lamps = [], leaning = 0, saveAt = 0, air = null, high = 800, state = 'closed', opened = null, wanted = false, base = 0; const splits = [], whenOpen = new Promise(r => { opened = r; });
  const floorFree = id => (x, z, r) => {
    if (Math.abs(x) > room.w / 2 - r || Math.abs(z) > room.d / 2 - r) return false;
    for (const e of sim.entities.values()) for (const q of e.id === id ? [] : sim.rectsOf(e, true)) { const dx = x - q.x, dz = z - q.z; if (Math.abs(dx * q.c - dz * q.s) < q.hw + r && Math.abs(dx * q.s + dz * q.c) < q.hd + r) return false; }
    return true;
  };

  const twin = {
    get sim() { return sim; }, get world() { return world; }, get switching() { return !!sw; }, get unease() { return T.twMix.value.w; }, skins, handles, groups, get air() { return air; },
    // open: the other world stands ready. never: this place has none. whenOpen resolves true or false. wanted: somebody waits for it
    get open() { return state === 'open'; }, get never() { return state === 'never'; }, get whenOpen() { wanted = true; return whenOpen; }, get wanted() { return wanted; }, close() { state = 'never'; opened(false); }, setOpen() { state = 'open'; opened(true); },
    // host: the group this object is drawn with, so that walls still take their things along when they hide
    place(p, object, colliders, host) { placed.push({ p, object, colliders, host }); if (!hosts.has(host)) hosts.set(host, []); },

    async merge(all, { seed = 1, fixed = [], turn = async () => {} } = {}) {
      const rects = new Map(placed.map(q => [q.p, q.colliders]));
      sim = createSim({ items: itemsFrom(placed.map(q => q.p), place, p => rects.get(p)), bounds: room, fixed, seed, avoid: () => ctx?.people() || [] });
      const list = sim.list(), byHost = new Map([...hosts.keys()].map(h => [h, new Map()]));
      for (const [i, { object, host }] of placed.entries()) {
        await turn(); const e = list[i], gapX = room.w / 2 - Math.abs(e.x), gapZ = room.d / 2 - Math.abs(e.z); if (['drop', 'topple'].includes(KINDS[e.kind]?.mode) && Math.min(gapX, gapZ) < 0.5) { box.setFromObject(object); const side = gapX < gapZ ? (e.x < 0 ? 'w' : 'e') : e.z < 0 ? 'n' : 's', k = side === 'n' || side === 's' ? 'x' : 'z'; onWall.set(e.id, { side, a0: box.min[k], a1: box.max[k], y0: box.min.y, y1: box.max.y }); }
        const s = skin.real(e, { object, floorFree: floorFree(e.id) }); skins.real.set(e.id, s);
        host.attach(object); object.rotation.set(0, e.rot, 0); byHost.get(host).set(e.id, object);       // attach may leave it as a half turn about x and z
      }
      const steps = async it => { for (;;) { const r = it.next(); if (r.done) return r.value; await turn(); } };
      for (const g of all) if (byHost.has(g)) for (const [id, h] of await steps(trackedSteps(g, byHost.get(g)))) { await turn(); handles.real.set(id, h); if (skins.real.get(id).attach(h)) write(h); } else await steps(mergeSteps(g));
      sim.on(changed);
    },
    // The other look of everything, in slices. After start(); air: see js/twin/air.js. dressed(): called once the skins have changed the building too.
    async grow(turn, { air: airOf = {}, scene }) {
      const forms = new Map(), list = sim.list(), kept = new Map(), made = [];
      for (let i = 0; i < placed.length; i++) { const e = list[i], { host } = placed[i]; if (!hasMagic(e.kind)) continue; await turn(); const at = [e.x, e.z, e.rot]; Object.assign(e, { x: e.home.x, z: e.home.z, rot: e.home.rot }); const m = skin.magic(e, { floorFree: floorFree(e.id) }); [e.x, e.z, e.rot] = at; forms.set(e.id, m); if (!kept.has(host)) kept.set(host, { real: new THREE.Group(), magic: new THREE.Group(), map: new Map() }); const h = kept.get(host); h.magic.add(m.object); h.map.set(e.id, m.object); }
      for (const h of kept.values()) { const it = trackedSteps(h.magic, h.map); for (;;) { const r = it.next(); if (r.done) { h.handles = r.value; break; } await turn(); } for (const [id, q] of h.handles) { await turn(); if (forms.get(id).attach(q)) write(q); } }
      const { createAir } = await import('./air.js'); await turn(true); air = createAir({ room, ...airOf }); air.size(high);
      // from here on nothing waits until reality knows its counterpart
      kept.forEach((h, host) => {
        // Things that look different in the other world go last, so one draw range leaves them out: no extra draw calls.
        const own = [], rest = []; for (const [id, q] of handles.real) (h.map.has(id) ? own : rest).push(...q.chunks); const from = putLast(own, rest);
        for (const [mesh, at] of from) {                    // during a switch those last ones are drawn by themselves, cut off at the ring
          const g = mesh.geometry, o = new THREE.BufferGeometry(); for (const n in g.attributes) o.setAttribute(n, g.attributes[n]); o.setIndex(g.index); o.setDrawRange(at, g.index.count - at); o.boundingSphere = g.boundingSphere; o.boundingBox = g.boundingBox;
          const m = new THREE.Mesh(o, mesh.material); m.name = mesh.name; m.renderOrder = mesh.renderOrder; h.real.add(m); splits.push({ mesh, at });
        }
        for (const [id, q] of h.handles) { handles.magic.set(id, q); skins.magic.set(id, forms.get(id)); } for (const m of [...h.magic.children]) if (m.isMesh) { const l = apart(m, [...h.handles.values()].flatMap(q => q.chunks.filter(c => c.mesh === m))); if (l[0] !== m) { m.removeFromParent(); h.magic.add(...l); } } h.real.name = 'only:real'; h.magic.name = 'only:magic'; h.real.visible = h.magic.visible = false; host.add(h.real, h.magic); groups.real.push(h.real); groups.magic.push(h.magic);
      });
      for (const e of list) if (e.step && skins.magic.has(e.id)) later.push({ e, w: 'magic' });
      for (const [id, s] of skins.magic) { const l = s.light, e = sim.get(id); if (!l) continue; const at = l.from ? l.from(e) : l.at; lamps.push({ id, at, node: s.rig.body, color: l.color, steps: l.power, size: 0.42, pos: new THREE.Vector3(), power: l.power[e.step] }); }
      for (const [id, s] of skins.magic) if (s.object && s.object.name === 'magic:ivstand') for (let i = 0; i < 2; i++) lamps.push({ id, at: [0, 1.7, 0.09], node: s.rig.body, color: [0.25, 0.65, 1], steps: [1, 1, 0, 0], size: 0.03, fall: 1.65, phase: i * 0.5, pos: new THREE.Vector3(), power: 1 });
      await turn(true); placeLamps(); air.points.visible = air.edge.visible = false; air.build(lamps); await turn(true); scene.add(air.points, air.edge);
      await dressAll(scene, turn); await turn(); hookAll(scene);
      for (const w of ['real', 'magic']) for (const g of groups[w]) for (const m of g.children) {
        if (!m.isMesh) continue;
        markRing(m.material);
        waves.push({ m, side: w === 'real' ? 1 : 2, plain: m.material });
      }
    },
    // the meshes and materials drawn only while the ring runs, for building their shaders in advance
    waves: () => waves.map(w => ({ o: w.m, m: waveMaterial(w.plain, w.side) })),
    // finding the pieces now keeps the first blow smooth
    async pieces(turn) { for (const s of skins.real.values()) { await turn(); s.prepare(); } await turn(true); relight.warm(); },
    // every material learns about the two worlds; must happen before the first shader is compiled
    paint(scene) { hookAll(scene); },
    paintPerson: (o, hero) => hookAll(o, hero ? 'plain' : 'spirit'),
    hook,

    // c: { scene, renderer, camera, physics, player, cutaway, people() }
    start(c) {
      ctx = c; relight = c.relight === false ? NO_RELIGHT : createRelight(c);
      // Colliders keep their places in the list; reach is fixed when a rect is added, so it is added at its largest.
      for (const e of sim.list()) { const l = e.base.concat(e.base.length ? [] : [0]).concat(0).map(() => { const r = { x: 0, z: 0, hw: 1.7, hd: 1.7, s: 0, c: 1, tag: e.id }; c.physics.add(r); return r; }); slots.set(e.id, l); collide(e); }
    },
    // Brings back what was saved, or first(sim) if nothing was. world: the one to wake up in, whatever the save says. away: seconds since anyone
    // was here, in which helpers went on tidying. Possible before start(), so that a light bake can see the place as it really is.
    restore({ world: start = null, away = 0, first = null } = {}) {
      const saved = store?.read(); if (!(saved && sim.load(saved))) first?.(sim);
      for (let i = 0; i < Math.min(3600, away); i++) sim.tick(1); if (start && sim.world !== start) sim.setWorld(start);
      rest();
    },
    // The place is left standing and comes back later. In between, helpers went on tidying for `away` seconds.
    mark() { base = listeners.length; sim.mark(); },
    sleep() { relight.sleep?.(); listeners.length = Math.min(listeners.length, base); sim.trim(); unease = null; leaning = 0; wanted = false; for (const id of [...veiled.keys()]) { const own = skins.magic.has(id); (own ? skins.magic : skins.real).get(id).object.scale.setScalar(1); write((own ? handles.magic : handles.real).get(id)); veiled.delete(id); collide(sim.get(id)); } T.twMix.value.w = 0; },
    resume({ world: start, away = 0 }) { for (let i = 0; i < Math.min(3600, away); i++) sim.tick(1); if (sim.world !== start) sim.setWorld(start); rest(); world = sim.world; glowAt = 0; show(); refreshLight(); },
    // The place as it was left, and the world it was left in; that one has to be grown first if it is the other one.
    wake(state) {
      if (state) twin.restore(state); refreshLight();
      if (sim.world !== world) { world = sim.world; show(); refreshLight(); }
    },

    hit: (id, amount, dir, by = 'player') => sim.hit(id, amount, dir, by),
    repair: (id, by = 'player', force = false) => sim.repair(id, by, force), repairAll: by => sim.repairAll(by),
    on(f) { listeners.push(f); return () => listeners.splice(listeners.indexOf(f), 1); },

    // Changes the world around the player. Resolves when it is over; a second call during a switch waits for the first.
    async switchWorld(to, { reason = 'story', seconds = 2.1, blind = false } = {}) {      // blind: behind a dark screen, as quick as may be
      while (sw) await sw.done;
      if (to !== 'real' && to !== 'magic') throw new Error('no such world: ' + to);
      if (to === world || !await twin.whenOpen || to === world) return false; while (sw) await sw.done; if (to === world) return false;
      let end; sw = { to, from: world, reason, t: 0, seconds: blind ? 0.25 : Math.min(2.5, Math.max(1.5, seconds)), half: false, ready: false, done: new Promise(r => { end = r; }) }; sw.end = end;
      if (unease) unease.fade = 0.9;
      tell({ type: 'switch', to, reason, phase: 'start' });
      await sw.done; return true;
    },
    // The feeling that it is coming. Builds over `seconds` up to `strength` (0..1) and stays until switchWorld or cancel().
    // opts.then: 'magic' | 'real' goes straight on into that switch. opts.curve: 1 builds evenly, more starts softer
    foreshadow(seconds = 12, strength = 0.7, { then = null, reason = 'episode', curve = 1.6 } = {}) {
      const u = unease = { from: T.twMix.value.w, t: 0, seconds: Math.max(0.2, seconds), strength: Math.min(1, Math.max(0, strength)), fade: 0, then, reason, curve };
      return { cancel(fade = 2) { if (unease === u) { u.fade = fade; u.then = null; } }, get active() { return unease === u && !u.fade; } };
    },

    // a feeling that depends on where the hero stands, 0..1; set anew every frame
    lean(k) { leaning = k; },
    update(dt) {
      if (!ctx) return;
      T.twTime.value = (T.twTime.value + dt) % 3600;
      sim.tick(dt, seen); feel(dt); if (sw) advance(dt);
      for (const a of [...active]) { const moving = a.s.update(dt); if (moving) write(a.h); if (!moving || !a.s.rig.moving && !a.s.busy) { active.delete(a); stale = true; } }
      if (!active.size) { if (later.length) work(); else if (stale && (!sw || sw.half)) refreshLight(); }
      if (world === 'magic' || sw) { glowAt -= dt; if (glowAt < 0) { glowAt = 0.2; glows(); } }
      veils(dt); if (saveAt && sim.t > saveAt) { saveAt = 0; store?.write(sim); }
    },
    resize(h) { high = h; air?.size(h); },
    stats: () => ({ world, active: active.size, later: later.length }),
    // where both looks stand, for tests: { id: { step, x, z, rot, box } }
    describe(w) {
      const out = {};
      for (const e of sim.list()) {
        const h = handles[w].get(e.id) || handles.real.get(e.id), s = skins[w].get(e.id) || skins.real.get(e.id); box.makeEmpty();
        for (const c of h.chunks) for (const g of c.groups) { const part = s.rig.parts.get(g.node.name); if (part && (part.loose || part.hidden)) continue; const P = c.mesh.geometry.attributes.position.array, n = g.idx ? g.idx.length : c.count; for (let i = 0; i < n; i++) { const o = (c.start + (g.idx ? g.idx[i] : i)) * 3; box.expandByPoint(v.set(P[o], P[o + 1], P[o + 2])); } }
        const o = s.object.position; out[e.id] = { kind: e.kind, step: s.rig.step || 0, x: o.x, z: o.z, rot: s.object.rotation.y, own: skins[w].has(e.id), box: [...box.min.toArray(), ...box.max.toArray()] };
      }
      return out;
    },
    settle() { let n = 0; while ((active.size || later.length) && n++ < 500) twin.update(0.05); if (stale) refreshLight(); },
    // first thing a ray meets, by its bounding box
    pick(ray) {
      let best = null, d0 = Infinity; const hit = new THREE.Vector3();
      for (const [id, h] of handles[world].size ? [...handles.real, ...(world === 'magic' ? handles.magic : [])] : []) for (const c of h.chunks) for (const g of c.groups) {
        if (world === 'magic' && skins.magic.has(id) && !handles.magic.get(id).chunks.includes(c)) continue;
        box.makeEmpty(); const P = c.mesh.geometry.attributes.position.array, n = g.idx ? g.idx.length : c.count; for (let i = 0; i < n; i += 3) { const o = (c.start + (g.idx ? g.idx[i] : i)) * 3; box.expandByPoint(v.set(P[o], P[o + 1], P[o + 2])); }
        const d = ray.intersectBox(box, hit) ? hit.distanceTo(ray.origin) : Infinity; if (d < d0) { d0 = d; best = id; }
      }
      return best && { id: best, distance: d0 };
    },
    clearSave() { store?.clear(); }, save: () => store?.write(sim),
    // A thing whose creature is up and about is not drawn and not in the way, but only in the magical world. on = false puts it back, wrecked or not.
    veil(id, on) { const v = veiled.get(id); if (on) { if (v) v.on = true; else if (sim.get(id)) veiled.set(id, { on: true, k: 1 }); } else if (v) v.on = false; },
    isVeiled: id => world === 'magic' && !!veiled.get(id)?.on,
  };

  const tell = ev => listeners.forEach(f => f(ev));
  function collide(e) { const l = slots.get(e.id); if (!l) return; const r = twin.isVeiled(e.id) ? [] : e.footprint; l.forEach((s, i) => Object.assign(s, r[i] ? placeRect(r[i], e) : { x: 999, z: 999, hw: 0, hd: 0 }, { low: r[i] ? lowOf(e, r[i], i) : 0 })); }
  function changed(ev) {
    if (ev.type === 'load') { for (const e of sim.list()) { if (slots.has(e.id)) collide(e); later.push({ e, w: 'real' }); if (skins.magic.has(e.id)) later.push({ e, w: 'magic' }); } return; }
    if (ev.entity && (ev.type === 'repair' || ev.changed)) {
      const e = ev.entity; if (ev.dir) blow.set(e.id, ev.dir); collide(e); free(); saveAt = sim.t + 1;
      const now = skins[world].has(e.id) ? world : 'real', s = skins[now].get(e.id); s.setStep(e.step, { dir: blow.get(e.id) }); active.add({ s, h: handles[now].get(e.id) });
      const other = now === 'real' ? 'magic' : 'real'; if (skins[other].has(e.id) && !(other === 'magic' && !skins.magic.has(e.id))) { const i = later.findIndex(j => j.e === e && j.w === other); if (i >= 0) later.splice(i, 1); later.push({ e, w: other }); }
      glowAt = 0;
    }
    if (ev.type === 'world') saveAt = sim.t + 1;
    tell(ev);
  }
  function veils(dt) {
    for (const [id, v] of veiled) {
      const e = sim.get(id), on = twin.isVeiled(id), own = skins.magic.has(id); if (on !== v.was) { v.was = on; collide(e); if (!on) free(); }
      // a thing with a form of its own can shrink out of sight; one shared by both worlds has to be back before reality is
      const to = v.on && (own || on) ? 0 : 1; if (v.k !== to) { v.k = sw && !own && to ? 1 : to > v.k ? Math.min(1, v.k + dt * 4) : Math.max(0, v.k - dt * 4); const s = (own ? skins.magic : skins.real).get(id); s.object.scale.setScalar(Math.max(1e-4, v.k * v.k * (3 - 2 * v.k))); write((own ? handles.magic : handles.real).get(id)); if (v.k === to) stale = true; }
      else if (!v.on) veiled.delete(id);
    }
  }
  // something now lies where the player stood: step aside
  function rest() { later.sort((a, b) => a.e.step - b.e.step); while (later.length) work(); for (const a of [...active]) { a.s.update(9); a.s.update(9); write(a.h); active.delete(a); } }
  function free() { if (!ctx) return; const p = ctx.player.pos; if (ctx.physics.open(p.x, p.z, 0.002)) return; const q = ctx.physics.nearestFree(p.x, p.z); p.x = q.x; p.z = q.z; }
  // the look you cannot see right now follows when there is time, one object a frame
  function work() { const { e, w } = later.shift(), s = skins[w].get(e.id); s.setStep(e.step, { dir: blow.get(e.id), animate: false }); s.update(0); write(handles[w].get(e.id)); stale = true; }
  function refreshLight() { stale = false; if (air) { placeLamps(); air.lampsMoved(); } if (sw) stage(false); relight.shadows(); if (sw) stage(true); relight.floorMap(sim.list()); relight.wallMap(sim.list().filter(e => e.step >= 2 && onWall.has(e.id) && (e.fall >= 0 || KINDS[e.kind].mode === 'drop')).map(e => onWall.get(e.id))); }
  // what is drawn: shared things always; the rest of the merged meshes in reality; the groups cut at the ring during a switch
  function stage(both) { const m = world === 'magic'; for (const s of splits) { s.mesh.visible = !(both || m) || s.at > 0; s.mesh.geometry.setDrawRange(0, both || m ? s.at : Infinity); } groups.real.forEach(g => { g.visible = both; }); groups.magic.forEach(g => { g.visible = both || m; }); }
  function show() { const m = world === 'magic', both = !!sw; stage(both); if (air) air.points.visible = both || m; if (!sw) { T.twMix.value.x = T.twMix.value.y = m ? 1 : 0; T.twMix.value.z = 0; } }
  function wavesOn(on) { for (const w of waves) w.m.material = on ? waveMaterial(w.plain, w.side) : w.plain; if (!on) ctx.cutaway.refresh(); }
  function advance(dt) {
    if (!sw.ready) {                                       // catch up first, a little per frame
      for (let i = 0; i < 2 && later.length; i++) work(); if (later.length || active.size) return;
      // the ring has to get past the farthest corner
      { const p = ctx.player.pos; sw.reach = Math.max(LEAST, Math.hypot(room.w / 2 + Math.abs(p.x), room.d / 2 + Math.abs(p.z)) + 1); }
      sw.ready = true; T.twMix.value.set(1, 0, 0, T.twMix.value.w); T.twWave.value.w = sw.to === 'magic' ? 0 : sw.reach; show(); return;
    }
    sw.t = Math.min(1, sw.t + Math.min(dt, 0.05) / sw.seconds); const t = sw.t, p = ctx.player.pos, out = sw.to === 'magic', k = out ? t : 1 - t;
    wavesSet(); T.twWave.value.set(p.x, 0.9, p.z, sw.reach * k ** 1.7 - (k < 0.02 ? 1 : 0)); T.twMix.value.z = Math.min(1, t * 8, (1 - t) * 8);
    if (!sw.half && t > 0.5) { sw.half = true; world = sw.to; sim.setWorld(world); stale = true; }
    if (t === 1) { const s = sw; sw = null; show(); wavesOn(false); tell({ type: 'switch', to: s.to, reason: s.reason, phase: 'end' }); s.end(); }
  }
  // set every frame: turning to third person during a switch would otherwise put the ordinary materials back
  function wavesSet() { for (const w of waves) w.m.material = waveMaterial(w.plain, w.side); }
  function feel(dt) {
    const u = unease, m = T.twMix.value; if (!u) { if (leaning > 0 || m.w > 0) { m.w += (leaning - m.w) * (1 - Math.exp(-dt * 4)); if (leaning <= 0 && m.w < 0.004) m.w = 0; } if (air) air.edge.visible = m.w > 0.01; return; }
    if (u.fade) { m.w = Math.max(0, m.w - dt * Math.max(0.05, u.peak ?? (u.peak = m.w)) / u.fade); if (m.w <= 0) unease = null; }
    else { u.t += dt; const k = Math.min(1, u.t / u.seconds), breath = 0.93 + 0.07 * Math.sin(T.twTime.value * 1.9); m.w = (u.from + (u.strength - u.from) * k ** u.curve) * breath; if (k === 1 && u.then) { const to = u.then; u.then = null; twin.switchWorld(to, { reason: u.reason }); } }
    m.w = Math.max(m.w, sw ? 0 : leaning); if (air) air.edge.visible = m.w > 0.01;
  }
  function placeLamps() { for (const l of lamps) { const e = sim.get(l.id); l.node.updateWorldMatrix(true, false); l.pos.set(...l.at).applyMatrix4(l.node.matrixWorld); l.power = veiled.get(l.id)?.on ? 0 : l.steps[e.step]; } }
  // the nearest few lamps really light the room; the last ones are faded so none pops
  function glows() {
    const p = ctx.player.pos, d = lamps.filter(l => !l.fall && l.power > 0.02).map(l => ({ l, d: Math.hypot(l.pos.x - p.x, l.pos.z - p.z) })).sort((a, b) => a.d - b.d), far = d[GLOWS]?.d ?? 99;
    for (let i = 0; i < GLOWS; i++) { const q = d[i]; if (!q) { T.twGlowC.value[i].set(0, 0, 0); continue; } T.twGlowP.value[i].set(q.l.pos.x, q.l.pos.y, q.l.pos.z, q.l.power); T.twGlowC.value[i].fromArray(q.l.color).multiplyScalar(Math.min(1, Math.max(0, (far - q.d) / 0.8))); }
  }
  const frustum = new THREE.Frustum(), pm = new THREE.Matrix4(), ball = new THREE.Sphere();
  function seen(e) { frustum.setFromProjectionMatrix(pm.multiplyMatrices(ctx.camera.projectionMatrix, ctx.camera.matrixWorldInverse)); ball.center.set(e.x, 0.7, e.z); ball.radius = 1; return frustum.intersectsSphere(ball); }
  return twin;
}

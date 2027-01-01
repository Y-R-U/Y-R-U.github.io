// Somebody who lives in a place and is away for a while after he was beaten. What a place says about him: `lair` in js/places/road/index.js:
//   { id, thing: what stands there while he is away (or none), lamp: the thing that shows how long, leaves: the thing he leaves behind, minutes: 20, blink: async () => what shows it in reality }
// and its keeper has to know stay(here, level) and candle: { on, left 0..1, here } (js/mobs/foreman), unless the place has a `candle` of its own. on(data): has anybody met him yet. over: what the fight has knocked down in any case. A keeper who is somebody else tonight is left alone. Kept in the save: data.lairs[id] = { back: hour of the game's clock, won: how often he was beaten }. The clock runs in every place and in both worlds, not while the book is open.
import * as THREE from 'three';
import { land } from '../engine/land.js';
import { write } from '../twin/batch.js';
import { TUNE } from './tuning.js';
// gone: the thing is not there at all while he is away. creep: the same thing on its way back, folded first and nearly up last; one of them stands there at a time, and that changes when nobody looks
// no page, no three.js from here to `createLair`: Node can test it
export function createTimer(data, id, minutes = TUNE.lair.minutes) {
  const all = data.lairs ||= {}, r = all[id] ||= { back: 0, won: 0 }, long = minutes * 60; if (!(r.back <= data.clock + long)) r.back = 0;
  return { get won() { return r.won; }, get lay() { return r.lay || 0; }, set lay(v) { if (v !== undefined) r.lay = v; }, get told() { return r.told || 0; }, set told(v) { r.told = v; }, get from() { return r.from; }, set from(v) { r.from = v; }, get left() { return Math.max(0, r.back - data.clock); }, get here() { return r.back <= data.clock; }, get share() { return Math.min(1, Math.max(0, (r.back - data.clock) / long)); },
    get says() { return this.here ? 'Here' : this.left <= TUNE.lair.soon * 60 ? 'Any minute' : 'Back soon'; }, beaten() { r.won++; r.back = data.clock + long; }, set(seconds) { r.back = data.clock + seconds; } };
}
export function createLair({ data, hud, fight, player, hero = () => 1, tell = () => {}, busy = () => false }) {
  const tag = document.createElement('div'), v = new THREE.Vector3(); tag.id = 'lair'; tag.hidden = true; hud.append(tag); let stage = null, twin = null, L = null, timer = null, blink = null, wax = null, told = '', at = '', arrived = false, due = 0, wait = 0, shown = null;
  const far = o => Math.hypot(o.x - player.pos.x, o.z - player.pos.z), leaves = () => typeof L.leaves === 'function' ? L.leaves(timer) : L.leaves, boss = () => { const f = fight(), b = L?.on || L?.rest || L?.yet ? f.bossOf?.(L.id) : f.keeper?.boss; return b && b.stay ? b : null; }, whole = e => !!e && e.step < 2 && e.fall < 0, level = q => stage.place.storey?.(q.x, q.z), level_ = q => level(q) === level(player.pos);
  const there = (id, on) => { const e = twin.sim.get(id); if (!e) return; if (!on && e.state === 'here') { if (e.step) twin.repair(id, 'time', true); twin.sim.send(id, 9e8); } if (on && e.state === 'away') e.back = 0; for (const w of ['real', 'magic']) { const o = twin.skins[w].get(id)?.object, h = twin.handles[w].get(id), k = on ? 1 : 1e-4; if (o && h && o.scale.x !== k) { o.scale.setScalar(k); write(h); } } };
  function creep(here, camera) {
    if (!L.creep) return; const mess = twin.sim.get(leaves()), k = Math.min(L.creep.length - 1, Math.floor(L.creep.length * (1 - timer.share))), want = here ? L.thing : mess?.step && !k ? '' : L.creep[k]; if (want === shown) return;
    if (camera && shown !== null && twin.world === 'real' && !twin.switching && level_(mess) && !(shown === '' && k === 0 && !here)) { camera.getWorldDirection(v); const e = twin.sim.get(L.thing), x = e.x - camera.position.x, z = e.z - camera.position.z; if (v.x * x + v.z * z > -0.2 * Math.hypot(x, z)) return; }
    if (want && mess?.step) twin.repair(mess.id, 'time', true); shown = want; for (const id of [L.thing, ...L.creep]) there(id, id === want);
  }
  const api = {
    get timer() { return timer; }, get blink() { return blink; }, get shown() { return shown; },
    enter(s) { stage = s; twin = s.twin; L = s.place.lair || null; timer = L && createTimer(data, L.id, L.minutes); arrived = true; shown = null; if (L?.creep) creep(timer.here && (!L.yet || L.yet(data))); },
    async grow(forge, turn) { if (L?.candle && !wax) { const s = stage, c = await L.candle(); await forge.build(s.scene, forge.meshes(c.object), turn); if (stage !== s) { c.dispose(); return; } c.object.visible = false; wax = c; s.scene.add(c.object); } if (!L?.blink || blink) return; const s = stage, b = await L.blink(); if (b.lit) s.lighting.adopt(b.object); await forge.build(s.scene, forge.meshes(b.object), turn); if (stage !== s) { b.dispose(); return; } blink = b; s.scene.add(b.object); },
    on(e) {
      if (!L || (L.on || L.rest || L.yet) && e.at?.kind !== L.id) return; const away = { x: Math.sin(player.heading), z: Math.cos(player.heading) };
      if (e.type === 'bare') { timer.beaten(); timer.lay = e.i; if (L.thing && !L.gone) twin.hit(L.thing, 999, away, 'player'); for (const id of L.over || []) if (!twin.sim.get(id)?.step) twin.hit(id, 30, away, 'player'); }
      if (L.leaves && e.type === (L.over || L.rest ? 'bare' : 'fled')) { const q = twin.sim.get(leaves()), at = L.rest || e; if (q) { if (q.step) twin.repair(q.id, 'time', true); q.x = at.x; q.z = at.z; if (L.rest) q.rot = at.yaw - Math.PI / 2; twin.hit(q.id, 999, away, 'player'); if (L.rest) q.due = twin.sim.t + timer.left + 60; } }
    },
    update(dt, camera, w, h) {
      if (!L || !stage) return; const over = twin.world === 'magic', b = boss(), lamp = L.marker || twin.sim.get(L.lamp), yet = !L.yet || L.yet(data), here = timer.here && yet, e = L.thing && twin.sim.get(L.thing), ok = (!!L.marker || whole(lamp)) && yet && (!L.on || L.on(data));
      // somebody puts his things straight while nobody looks
      if (here && (due -= dt) < 0) { due = 1; for (const q of [e, twin.sim.get(leaves())]) if (q?.step && (arrived || far(q) > 15)) twin.repair(q.id, 'time', true); arrived = false; }
      creep(here, camera);
      if (b && L.veil && over) for (const id of L.veil) if (twin.isVeiled(id) !== (b.state !== 'fled')) twin.veil(id, b.state !== 'fled');
      if (b?.b.state === 'lie' && (!over || here) && !twin.switching) b.clear();
      if (b) { if (L.on && !timer.won && !b.b.up) timer.from = hero(); b.stay(here, b.levelOf(timer.won, timer.from), timer.won); }
      if (over && (L.on || L.hush) && !twin.isVeiled(leaves())) twin.veil(leaves(), true); if (wax || b) { const c = wax || b.candle || {}; c.on = ok; c.left = timer.share; c.here = here && !(wax && !b); wax?.update(dt, (over || twin.switching) && level_(wax.object.position)); if (b && L.thing && over && twin.isVeiled(L.thing) !== (b.state !== 'fled')) twin.veil(L.thing, b.state !== 'fled'); }
      blink?.update(dt, over || twin.switching ? null : L.rest ? timer.won && twin.sim.get(leaves()) : ok ? lamp : null, here ? 0 : 1 - timer.share, here, twin.sim.get(leaves()));
      // somebody at home will have noticed, once each time
      if (L.tell && timer.won > timer.told && !over && !twin.switching && twin.sim.get(leaves())?.step && !busy()) { if ((wait += dt) > 14) { wait = 0; timer.told = timer.won; tell('today:' + L.tell); } } else wait = 0;
      let show = ''; if (over && (b || wax) && ok && !twin.switching && !b?.b.up && far(lamp) < TUNE.lair.close) { v.set(lamp.x, land.at(lamp.x, lamp.z) + 1.32, lamp.z).project(camera); if (v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1.1) show = b?.b.state === 'sit' ? 'Listening' : here && !b ? 'Any minute' : timer.says; }
      if (show !== told) { tag.hidden = !show; tag.textContent = told = show; tag.classList.toggle('here', here); } if (show) { const p = `translate(-50%,-100%) translate(${((v.x + 1) / 2 * w).toFixed(0)}px,${Math.max(120, (1 - v.y) / 2 * h).toFixed(0)}px)`; if (p !== at) tag.style.transform = at = p; }
    },
    leave() { if (blink) { blink.object.removeFromParent(); blink.dispose(); } blink = null; if (wax) { wax.object.removeFromParent(); wax.dispose(); } wax = null; stage = twin = L = timer = null; tag.hidden = true; told = ''; },
  };
  return api;
}

import * as THREE from 'three';
import { botWhere } from '../sim/bots.js';
import { dockSlots } from '../world/capsule.js';
import { HOME } from '../world/home.js';
import { LAYOUT } from '../world/world.js';

// Sandbox worker bots in 3D (S6): docked/charging or broken on the home dock pads, and up to three couriers
// walking loops round Aurum Plaza while any bot is out working. Merged far-LOD robots: one draw call each.
const LOOK = {
  skitter: { kind: 'scrap_rat', scale: 1.6, speed: 1.7, paint: { body: 0xff9a3c, trim: 0x3a3d42 } },
  dash: { kind: 'civ_worker', scale: 0.52, speed: 2.4, paint: { body: 0x4fd6ff } },
  mule: { kind: 'brawler', scale: 0.46, speed: 1.3, paint: { body: 0xb490ef } },
};
const RING = Array.from({ length: 10 }, (_, i) => { const a = i / 10 * Math.PI * 2; return { x: Math.sin(a) * 17, z: Math.cos(a) * 17 }; });
const LANES = [[-5.5, -34], [-5.5, -50], [-5.5, -68], [5.5, -68], [5.5, -50], [5.5, -34]].map(([x, z]) => ({ x, z }));

export function createBotViz(G, { world, robots, tier, player, crowd }) {
  const sim = G.sim, list = [];
  let t = 0, sig = '', sparkGeo = null, sparkMat = null;

  function make(model, seed) {
    const L = LOOK[model] || LOOK.skitter;
    let bot;
    try { bot = robots.createRobot({ kind: L.kind, seed, quality: tier.name === 'low' ? 'low' : 'med', lod: 'far', merged: true, paint: L.paint }); } catch (e) { return null; }
    bot.root.scale.setScalar(L.scale);
    bot.root.traverse((o) => { o.castShadow = false; });
    world.scene.add(bot.root);
    return { bot, L };
  }
  function clear() {
    for (const e of list) { world.scene.remove(e.bot.root); e.bot.dispose?.(); if (e.spark) world.scene.remove(e.spark); }
    list.length = 0;
  }
  function spark(x, y, z) {
    sparkGeo ||= new THREE.OctahedronGeometry(0.05, 0);
    sparkMat ||= new THREE.MeshBasicMaterial({ color: 0xbff4ff, toneMapped: false });
    const m = new THREE.Mesh(sparkGeo, sparkMat);
    m.position.set(x, y, z);
    world.scene.add(m);
    return m;
  }

  function home() {
    const bots = sim.botsState()?.bots || [];
    const slots = dockSlots(HOME.sandbox?.tier || 'capsule', sim.botsState()?.slots || 2);
    bots.forEach((b, i) => {
      const w = botWhere(b), d = slots[i];
      if (w === 'out' || !d) return;
      const e = make(b.model, 300 + b.uid);
      if (!e) return;
      e.bot.root.position.set(d.x, world.groundAt(d.x, d.z) + 0.04, d.z);
      e.bot.root.rotation.y = (i % 2 ? -0.25 : 0.25);
      if (w === 'broken') {
        e.bot.play('die', { fade: 0 }); e.bot.update(3);
        e.spark = spark(d.x + 0.08, 0.18 * e.L.scale + 0.08, d.z + 0.1);
      } else e.bot.play('idle', { loop: true, fade: 0 });
      list.push(e);
    });
  }

  function street() {
    const out = (sim.botsState()?.bots || []).filter((b) => botWhere(b) === 'out').slice(0, 3);
    out.forEach((b, i) => {
      const e = make(b.model, 500 + b.uid);
      if (!e) return;
      e.route = i === 1 ? LANES : RING;
      e.dir = i === 2 ? -1 : 1;
      e.k = (i * 4 + (b.uid * 3)) % e.route.length;
      const p = G.nav?.nearest?.(e.route[e.k].x, e.route[e.k].z) || e.route[e.k];
      e.pos = new THREE.Vector3(p.x, 0, p.z);
      e.path = [];
      e.bot.play('walk', { loop: true, fade: 0 });
      list.push(e);
    });
  }

  // S8: riders queueing at your contract kiosk; the front one heads off with a job now and then and rejoins at the back
  const RIDER_KINDS = ['civ_worker', 'civ_chrome', 'civ_black', 'civ_gold'];
  const OFF = [{ x: 27, z: 31.5 }, { x: -40, z: 30 }, { x: 0, z: 46 }];
  let queue = [], qT = 8;
  function riders() {
    queue = []; qT = 8;
    const k = sim.kioskState?.();
    if (!k?.leased) return;
    const K = LAYOUT.ckiosk, fx = Math.sin(K.rot), fz = Math.cos(K.rot), n = 2 + Math.min(2, k.posted.filter((j) => j.phase === 'wait').length);
    queue = Array.from({ length: n }, (_, i) => ({ x: K.x + fx * (2.2 + i * 0.95), z: K.z + fz * (2.2 + i * 0.95) }));
    const face = Math.atan2(-fx, -fz);
    for (let i = 0; i < n; i++) {
      let bot;
      try { bot = robots.createRobot({ kind: RIDER_KINDS[i % RIDER_KINDS.length], seed: 700 + i * 13, quality: tier.name === 'low' ? 'low' : 'med', lod: 'far', merged: true }); } catch (e) { continue; }
      bot.root.traverse((o) => { o.castShadow = false; });
      world.scene.add(bot.root);
      const q = queue[i], e = { bot, rider: i, face, pos: new THREE.Vector3(q.x, 0, q.z), path: [], speed: 2.2 };
      bot.root.position.set(q.x, world.groundAt(q.x, q.z), q.z); bot.root.rotation.y = face;
      bot.play('idle', { loop: true, fade: 0 });
      list.push(e);
    }
  }
  function riderStep(e, to, dt) {
    const dx = to.x - e.pos.x, dz = to.z - e.pos.z, d = Math.hypot(dx, dz), step = e.speed * dt;
    if (d <= step) { e.pos.x = to.x; e.pos.z = to.z; } else { e.pos.x += dx / d * step; e.pos.z += dz / d * step; }
    e.bot.root.position.set(e.pos.x, world.groundAt(e.pos.x, e.pos.z), e.pos.z);
    if (d > 0.05) e.bot.root.rotation.y = Math.atan2(dx, dz);
    return d <= step;
  }
  function ridersUpdate(dt) {
    const rs = list.filter((e) => e.rider != null);
    if (!rs.length) return;
    if ((qT -= dt) <= 0) {
      qT = 10 + Math.random() * 8;
      const f = rs.find((e) => e.rider === 0 && !e.away);
      if (f) {
        const to = OFF[Math.floor(Math.random() * OFF.length)];
        f.away = true; f.path = G.nav?.route?.({ x: f.pos.x, z: f.pos.z }, to) || [to];
        f.bot.play('walk', { loop: true });
        for (const o of rs) if (o !== f) o.rider--;
        f.rider = rs.length - 1;
      }
    }
    for (const e of rs) {
      if (e.away) {
        e.bot.setMove(e.speed / (e.bot.runSpeed || 4), e.speed);
        if (e.path.length && riderStep(e, e.path[0], dt)) e.path.shift();
        if (!e.path.length) {
          // out of sight: back in at the end of the line
          const q = queue[e.rider]; e.away = false; e.pos.set(q.x + 3, 0, q.z + 3); e.walking = true;
        }
        continue;
      }
      const q = queue[e.rider], moving = Math.hypot(q.x - e.pos.x, q.z - e.pos.z) > 0.05;
      if (moving) { if (!e.walking) { e.walking = true; e.bot.play('walk', { loop: true }); } riderStep(e, q, dt); e.bot.setMove(e.speed / (e.bot.runSpeed || 4), e.speed); }
      else if (e.walking) { e.walking = false; e.bot.play('idle', { loop: true }); e.bot.root.rotation.y = e.face; }
    }
  }

  const signature = () => {
    const id = world.district?.id;
    if (id !== 'home' && id !== 'aurum_plaza') return id || '';
    const k = id === 'aurum_plaza' ? sim.kioskState?.() : null;
    return id + ':' + (sim.botsState()?.bots || []).map((b) => `${b.uid}${botWhere(b)}`).join(',') + (id === 'home' ? `:${HOME.sandbox?.tier}` : '') + (k?.leased ? `:k${Math.min(2, k.posted.filter((j) => j.phase === 'wait').length)}` : '');
  };
  function sync() {
    const s = signature();
    if (s === sig) return;
    sig = s;
    clear();
    if (world.district?.id === 'home') home();
    else if (world.district?.id === 'aurum_plaza') { street(); riders(); }
  }
  const off = world.onDistrict?.(() => { sig = ''; sync(); });

  function walk(e, dt) {
    if (!e.path.length) {
      e.k = (e.k + e.dir + e.route.length) % e.route.length;
      const to = e.route[e.k];
      e.path = G.nav?.route?.({ x: e.pos.x, z: e.pos.z }, to) || [to];
    }
    const to = e.path[0], dx = to.x - e.pos.x, dz = to.z - e.pos.z, d = Math.hypot(dx, dz);
    // give way: slow and sidestep around the player, crowd and other couriers in front
    let ax = 0, az = 0, slow = 1;
    const shy = (p, r) => {
      const ox = e.pos.x - p.x, oz = e.pos.z - p.z, od = Math.hypot(ox, oz);
      if (od > r || od < 1e-3 || (d > 1e-3 && (dx * -ox + dz * -oz) / d < -0.3 * od)) return;
      const k = 1 - od / r; ax += ox / od * k; az += oz / od * k;
      if (d > 1e-3) { const sx = -dz / d, sz = dx / d, side = sx * ox + sz * oz >= 0 ? 1 : -1; ax += sx * side * k * 2.4; az += sz * side * k * 2.4; }
      slow = Math.min(slow, 0.6 + 0.4 * od / r);
    };
    if (player?.pos) shy(player.pos, 1.8);
    for (const m of crowd?.members || []) if (Math.abs(m.pos.x - e.pos.x) < 1.4 && Math.abs(m.pos.z - e.pos.z) < 1.4) shy(m.pos, 1.3);
    for (const o of list) if (o !== e && o.pos && o.route) shy(o.pos, 1.0);
    const step = e.L.speed * dt * slow;
    if (d <= step) { e.pos.x = to.x; e.pos.z = to.z; e.path.shift(); }
    else {
      let ux = dx / d + ax, uz = dz / d + az; const ul = Math.hypot(ux, uz) || 1;
      const nx = e.pos.x + ux / ul * step, nz = e.pos.z + uz / ul * step;
      if (!(ax || az) || !G.nav?.blocked?.(nx, nz)) { e.pos.x = nx; e.pos.z = nz; }
      else { e.pos.x += dx / d * step; e.pos.z += dz / d * step; }
    }
    const r = e.bot.root;
    r.position.set(e.pos.x, world.groundAt(e.pos.x, e.pos.z), e.pos.z);
    if (d > 1e-3) { const want = Math.atan2(dx, dz); r.rotation.y += Math.atan2(Math.sin(want - r.rotation.y), Math.cos(want - r.rotation.y)) * Math.min(1, dt * 8); }
    e.bot.setMove(e.L.speed / (e.bot.runSpeed || 4) / e.L.scale, e.L.speed / e.L.scale);
  }

  function update(dt) {
    if ((t -= dt) <= 0) { t = 2; sync(); }
    ridersUpdate(dt);
    for (const e of list) {
      if (e.route) walk(e, dt);
      if (e.spark) { const on = Math.random() < 0.18; e.spark.visible = on; if (on) e.spark.scale.setScalar(0.6 + Math.random() * 1.4); }
      e.bot.update(dt);
    }
  }

  return { update, get list() { return list; }, dispose: () => { off?.(); clear(); } };
}

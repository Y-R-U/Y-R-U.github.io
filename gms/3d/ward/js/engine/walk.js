// Touch a place, a thing or somebody, and the hero walks there, round whatever is in the way. Works in both views; the stick takes over at once.
// The touched spot is worked out from the same rectangles that block the way, not from the picture: a ray through every mesh costs a phone too much.
import * as THREE from 'three';
import { land } from './land.js';
import { KINDS } from '../twin/kinds.js';
import { createNav, boundsOf, rectDistance } from '../mobs/nav.js';
// LOOSE: people, who are found in people(), and a door of bars, which one sees through. Neither is a wall
const TAP_MS = 350, TAP_PX = 12, FAR = 26, WALL = 2.4, CELL = 0.24, LOOSE = new Set(['npc', 'celldoor']), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

// stage() place, world and twin   people() [{ x, z, r }]   foe(e) what a tap on a creature means: null, 'chosen' or the creature to walk up to   thin() a spot to stand on exactly
export function createWalk({ surface, hud, rig, player, input, stage, people, foe, thin, blocked }) {
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), v = new THREE.Vector3(), navs = new WeakMap(), taps = new Map(), mark = document.createElement('div');
  mark.id = 'goal'; mark.setAttribute('aria-hidden', 'true'); hud.append(mark); let go = null, shown = null, turn = null;
  const navOf = world => { if (world.nav) return world.nav(world.bare, player.pos); let n = navs.get(world); if (!n) { const b = boundsOf(world); n = createNav({ world, ...b, cell: Math.min(CELL, Math.max(0.15, Math.sqrt(b.halfW * b.halfD) / 100)) }); navs.set(world, n); } n.ready(); return n; };
  // the same place without what can be stepped over
  const bare = new WeakMap(), overOf = world => { let q = bare.get(world); if (!q) { q = { rects: [], radius: world.radius, depth: world.depth, nav: world.nav, bare: true }; bare.set(world, q); } q.rects.length = 0; for (const r of world.rects) if (!r.low) q.rects.push(r); return navOf(q); }, long = (s, x, z) => s.path?.reduce((m, [a, b]) => { const l = m + Math.hypot(a - x, b - z); x = a; z = b; return l; }, 0) ?? 1e9;

  // What lies under the finger: { x, z } and, if it is a thing or a person, the middle of it to look at and how near to go
  function touched(px, py) {
    const s = stage(), box = surface.getBoundingClientRect(), crowd = people(), p = player.pos, room = s.place.roomAt?.(p.x, p.z), indoors = !s.place.rooms[room]?.open; ndc.set((px - box.left) / box.width * 2 - 1, 1 - (py - box.top) / box.height * 2); ray.setFromCamera(ndc, rig.camera);
    const { origin: o, direction: d } = ray.ray, flat = Math.hypot(d.x, d.z), solid = s.world.rects.filter(r => r.x < 900 && r.hw > 0 && !LOOSE.has(r.tag)).map(r => { const e = s.twin.sim.get(r.tag); return { r, e, h: e ? KINDS[e.kind]?.h || 0.9 : r.h || WALL }; }).filter(q => q.e || indoors || q.r.h > 0.4 && (rig.blend < 0.5 || q.r.h < 2));
    const b = s.place.rooms[room]?.box || [-99, -99, 99, 99]; let inside = false, x = o.x, z = o.z; if (d.y > 0.16) return null;
    for (let t = 0; t < 90; t += 0.06) {
      const nx = o.x + d.x * t, nz = o.z + d.z * t, y = o.y + d.y * t - land.at(nx, nz); if (y > WALL && d.y >= 0) return null; if (flat * t > FAR && rig.blend < 0.5) return { x, z };
      if (y < WALL) {
        for (const c of crowd) if (y < (c.h || 1.85) && y > 0 && Math.hypot(nx - c.x, nz - c.z) < c.r) return { x: c.x, z: c.z, at: c, near: 0.75 + c.r };
        // a wall between the eyes and the hero has been cut away, so only those behind the hero's own room count
        let wall = false; for (const q of solid) if (y < q.h && rectDistance(q.r, nx, nz) <= 0) { if (!q.e) wall = true; if (!q.e && !inside && !q.r.h) continue; if (q.e && rectDistance(q.r, p.x, p.z) < s.world.radius * 0.5) continue; return { x, z, at: q.e ? { x: q.r.x, z: q.r.z } : null }; }
        inside ||= !wall && indoors && nx > b[0] && nx < b[2] && nz > b[1] && nz < b[3];
      }
      x = nx; z = nz; if (y <= 0) return { x, z };
    }
    return null;
  }
  // the nearest spot to stand on, on the hero's side of what was touched
  function stand(nav, q, R) {
    const p = player.pos, dx = p.x - q.x, dz = p.z - q.z, l = Math.hypot(dx, dz) || 1; for (let k = Math.min(q.near || 0, l); k <= Math.min(l, 2.6); k += 0.08) { const x = q.x + dx / l * k, z = q.z + dz / l * k; if (nav.room(x, z) >= R) return { x, z }; }
    return nav.nearestFree(q.x, q.z, R);
  }
  // In a corner tighter than the paths are drawn the nearest cell of the grid may lie behind a hedge. Way out: the nearest roomy spot in a straight line that the goal can be reached from
  const lane = (w, x0, z0, x1, z1) => { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.05); for (let i = 1; i <= n; i++) if (!w.open(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n, 0)) return false; return true; };
  function outOf(nav, w, p, to, R) {
    if (nav.room(p.x, p.z) >= R) return p; const ok = nav.reach(to.x, to.z, R);
    for (let r = 0.06; r < 2.4; r += 0.06) for (let a = 0, n = Math.max(12, r * 40 | 0); a < n; a++) { const x = p.x + Math.cos(a / n * 6.2832) * r, z = p.z + Math.sin(a / n * 6.2832) * r; if (nav.room(x, z) >= R + 0.005 && ok(x, z) && lane(w, p.x, p.z, x, z)) return { x, z, first: true }; }
    return p;
  }
  const search = (nav, w, p, to, R) => { const o = outOf(nav, w, p, to, R), s = nav.path(o.x, o.z, to.x, to.z, R); if (s.path) s.path = o.first ? [[p.x, p.z], [o.x, o.z], ...s.path.slice(1)] : s.path; return s; };
  function plan(g) {
    const w = stage().world, nav = navOf(w), R = w.radius + 0.03, q = g.follow ? { x: g.follow.x, z: g.follow.z, near: g.near } : g.q, to = stand(nav, q, R); if (!to) return false;
    const p = player.pos, round = search(nav, w, p, to, R), across = search(overOf(w), w, p, to, R), s = round.reached && w.free(p.x, p.z, 0.01) && (!across.reached || long(round, p.x, p.z) < long(across, p.x, p.z) + 0.7) ? round : across; if (!s.path?.length) return false;
    // the way was open and is not any more: somebody has stopped in it
    if (g.sure && !s.reached && !g.follow) return false;
    g.path = s.path.slice(1); if (!g.path.length && s.reached) g.path = [[to.x, to.z]]; if (!g.path.length) return false; g.sure ||= s.reached; [g.x, g.z] = g.path.at(-1); return true;
  }
  // Whoever stands in the way gets a moment, then the hero squeezes past; they are solid again as soon as he is clear of them
  const past = new Map();
  function squeeze(g) {
    const w = stage().world, p = player.pos, l = w.rects.filter(r => r.tag === 'npc' && r.x < 900 && (rectDistance(r, p.x, p.z) < 1.1 || g.path.some(([x, z]) => rectDistance(r, x, z) < 1))); if (!l.length) return false;
    for (const r of l) { past.set(r, { x: r.x, z: r.z, w }); r.x = r.z = 999; } return true;
  }
  // the only way there may lead past somebody
  function throughFolk(g) { const had = !!g.path, l = stage().world.rects.filter(r => r.tag === 'npc' && r.x < 900).map(r => [r, r.x, r.z]); if (!l.length) return had; for (const [r] of l) r.x = r.z = 999; const h = { ...g }, ok = plan(h) && h.sure; for (const [r, x, z] of l) { r.x = x; r.z = z; } if (ok) Object.assign(g, h); return ok || had; }
  function solidAgain() {
    if (!past.size) return; const w = stage()?.world, p = player.pos;
    for (const [r, o] of past) { if (r.x < 900 || o.w !== w || !w.rects.includes(r) || !people().some(q => Math.hypot(q.x - o.x, q.z - o.z) < 0.05)) { past.delete(r); continue; } if (Math.hypot(p.x - o.x, p.z - o.z) > w.radius + r.hw * 1.5 + 0.02 && (!go || Math.hypot(p.x - o.x, p.z - o.z) > 0.9)) { r.x = o.x; r.z = o.z; past.delete(r); } }
  }
  function start(q) { const g = { q, follow: q.follow, near: q.near, t: 0, quiet: 0, tries: 0, lx: player.pos.x, lz: player.pos.z, world: stage().twin.world }; plan(g); if (!g.sure && !throughFolk(g)) return false; go = g; player.autorun = false; shown = { x: g.x, z: g.z, k: 1 }; mark.className = ''; void mark.offsetWidth; mark.className = 'on'; return true; }
  function stop() { if (go && shown) mark.className = 'gone'; go = null; input.drive(null); }

  surface.addEventListener('pointerdown', e => { for (const t of taps.values()) t.alone = false; taps.set(e.pointerId, { x: e.clientX, y: e.clientY, t: performance.now(), alone: !taps.size, foe: foe.before() }); });
  surface.addEventListener('pointercancel', e => taps.delete(e.pointerId)); addEventListener('blur', () => taps.clear());
  surface.addEventListener('pointerup', e => {
    const t = taps.get(e.pointerId); taps.delete(e.pointerId); if (!t?.alone || performance.now() - t.t > TAP_MS || Math.hypot(e.clientX - t.x, e.clientY - t.y) > TAP_PX || !stage() || blocked()) return;
    const f = foe.of(e, t.foe); if (f === 'chosen') return; if (f) { start({ follow: f, near: 1.15 }); return; }
    const q = touched(e.clientX, e.clientY); if (!q) return; const w = thin(); if (w && !q.at && Math.hypot(w.x - q.x, w.z - q.z) < 0.9) Object.assign(q, { x: w.x, z: w.z }); start(q);
  });

  return {
    stop, touched, get going() { return go; },
    // before the player moves: which way the stick would have to point
    update(dt, looking) {
      solidAgain(); if (!go) return; const s = stage(), p = player.pos; if (input.pushed() || player.autorun || blocked() || s.twin.world !== go.world || go.follow && !foe.still(go.follow)) { stop(); return; }
      go.t += dt; if (go.follow && (go.again = (go.again || 0) + dt) > 0.4) { go.again = 0; if (Math.hypot(go.follow.x - p.x, go.follow.z - p.z) < go.near + 0.15 || !plan(go)) { stop(); return; } shown.x = go.x; shown.z = go.z; }
      // held up by something that was not there before: find another way, and give up in the end
      if ((go.quiet += dt) > 0.6) { const far = Math.hypot(p.x - go.lx, p.z - go.lz); go.quiet = 0; go.lx = p.x; go.lz = p.z; if (far > 0.5) go.tries = 0; else if (far < 0.12 && (go.tries++ > 5 || !plan(go) && !(go.tries > 1 && squeeze(go) && plan(go)) && go.tries > 3)) { stop(); return; } }
      while (go.path.length && Math.hypot(go.path[0][0] - p.x, go.path[0][1] - p.z) < (go.path.length > 1 ? 0.2 : 0.07)) go.path.shift();
      if (!go.path.length) { const at = go.q?.at; if (at) { const yaw = Math.atan2(p.x - at.x, p.z - at.z); player.aim(yaw, 0.5); if (rig.view === 'first' && !looking) turn = { to: yaw, t: 0.6 }; } stop(); return; }
      const [x, z] = go.path[0], dx = x - p.x, dz = z - p.z, l = Math.hypot(dx, dz) || 1, m = go.path.length > 1 ? 1 : Math.min(1, Math.max(0.25, l / 0.4)); if (looking) go.eyes = true;
      if (rig.view === 'first' && !go.eyes && l > 0.25) ease(Math.atan2(-dx, -dz), dt, 5);
      const S = Math.sin(rig.yaw), C = Math.cos(rig.yaw), a = dx / l * m, b = dz / l * m; input.drive({ x: a * C - b * S, y: -a * S - b * C });
    },
    // the ring on the ground, and the last turn of the head on arriving
    draw(dt, w, h, looking) {
      if (turn) { if (looking || go || (turn.t -= dt) <= 0) turn = null; else ease(turn.to, dt, 7); } if (!shown) return; if (!go && (shown.k -= dt * 3) <= 0) { shown = null; mark.className = ''; return; }
      const y = land.at(shown.x, shown.z) + 0.02; v.set(shown.x, y, shown.z); const far = v.distanceTo(rig.camera.position), low = Math.max(0.16, Math.min(1, (rig.camera.position.y - y) / far)); v.project(rig.camera); const off = v.z > 1 || Math.abs(v.x) > 1.2; mark.style.visibility = off ? 'hidden' : 'visible'; if (off) return;
      const size = Math.min(150, 0.62 * rig.camera.projectionMatrix.elements[5] * h / 2 / far) / 100; mark.style.transform = `translate(${((v.x + 1) / 2 * w).toFixed(1)}px,${((1 - v.y) / 2 * h).toFixed(1)}px) scale(${size.toFixed(3)},${(size * low).toFixed(3)})`;
    },
  };
  function ease(to, dt, k) { const d = wrap(to - rig.yaw); rig.yaw += Math.sign(d) * Math.min(Math.abs(d) * (1 - Math.exp(-dt * k)), dt * 3.4); }
}

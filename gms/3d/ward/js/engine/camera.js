// One camera for both views: `blend` 0 = eyes, 1 = high follow camera, everything between is continuous.
import { land } from './land.js';
import * as THREE from 'three';
const { lerp, clamp, degToRad, smoothstep } = THREE.MathUtils;
const NEAR_DIST = 1.9, FOCUS_H = 0.95;
const basePitch = z => lerp(0.24, 0.98, smoothstep(z, -0.12, 0.62));
// under the open sky: flat enough to see where the way leads
const flatPitch = z => lerp(0.16, 0.66, smoothstep(z, 0.1, 1));

export function createCamera(room, eye) {
  let sky = 0, upright = 0, out = null, fresh = true;       // that holds here; the phone upright; out: a place with both, how much of it at (x, z)
  let big = false;       // too big to be framed whole: the far end of the zoom stays with the player
  const camera = new THREE.PerspectiveCamera(70, 1, 0.06, 90);
  camera.rotation.order = 'YXZ';
  let zoom = 0.48, zoomTo = 0.48, blend = 0, view = 'first', far = 20, fovFirst = 70, fovThird = 40;
  let eyes = 0; const follow = new THREE.Vector3(), focus = new THREE.Vector3();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  // Distance and vertical shift at which the whole room just fills the screen from a given angle.
  function fit(yaw, down) {
    const sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(down), cp = Math.cos(down), t = Math.tan(degToRad(fovThird / 2)) * 0.95;
    let side = 0, up = 0, low = 0;
    for (const x of [-1, 1]) for (const z of [-1, 1]) for (const y of [-FOCUS_H, room.h - FOCUS_H]) {
      const X = x * (room.w / 2 + room.wall), Z = z * (room.d / 2 + room.wall), flat = X * sy + Z * cy, back = flat * cp + y * sp, h = y * cp - flat * sp;
      side = Math.max(side, Math.abs(X * cy - Z * sy) / (t * camera.aspect) + back); up = Math.max(up, h / t + back); low = Math.max(low, back - h / t);
    }
    return { dist: Math.max(side, (up + low) / 2), shift: t * (up - low) / 2 };
  }
  // a fight: whom to keep in the picture, eased in and out. dip: how far the eyes drop to someone small and close
  const fight = { on: false, k: 0, x: 0, z: 0, h: 1, dip: 0, rise: 0 };      // rise: how far they lift to somebody much taller
  // Both in the clear part of the picture (the part no button lies on) with the camera moved as little as possible. The answer is a shift along the camera's own axes, eased, so nothing swings.
  // pts: right, up, back of the corners of both bodies, seen from the hero's feet. free: a pinch lets go of it for a while
  let broad = false, count = 24; const pts = new Float32Array(36), clear = { l: -0.8, r: 0.8, b: -0.3, t: 0.7 }, shift = { x: 0, y: 0, d: 0, vx: 0, vy: 0, vd: 0 }; let free = 9, thumb = 9, height = 1;
  function corner(i, x, y, z, r, sy, cy, sp, cp) { const X = x * cy - z * sy, flat = x * sy + z * cy, up = y * cp - flat * sp, back = flat * cp + y * sp; for (const s of [-r, r]) { pts[i++] = X + s; pts[i++] = up; pts[i++] = back; } return i; }
  // the nearest place to `at` along one axis from which every corner is inside a..b, or the best for the hero (the first four) if there is none
  function middle(axis, a, b, d, at) { let lo = -1e9, hi = 1e9, l4 = 0, h4 = 0; for (let i = 0; i < count; i += 3) { const q = d - pts[i + 2]; lo = Math.max(lo, pts[i + axis] - b * q); hi = Math.min(hi, pts[i + axis] - a * q); if (i === 9) { l4 = lo; h4 = hi; } } return lo <= hi ? clamp(at, lo, hi) : l4 <= h4 ? clamp((lo + hi) / 2, l4, h4) : (l4 + h4) / 2; }
  function need(axis, a, b) { let d = 0; for (let i = 0; i < count; i += 3) for (let j = 0; j < count; j += 3) d = Math.max(d, (pts[i + axis] - pts[j + axis] + b * pts[i + 2] - a * pts[j + 2]) / (b - a)); return d; }
  // critically damped: starts and ends softly, whatever the goal does
  function follows(k, to, dt, w) { const v = 'v' + k, a = w * w * (to - shift[k]) - 2 * w * shift[v]; shift[v] += a * dt; if (broad) shift[v] = clamp(shift[v], -9, 9); shift[k] += shift[v] * dt; }
  // something to watch from the third-person view: the camera comes down to `to` (radians below level) while nobody turns it up or down by hand
  const watch = { on: false, to: 0, off: 0, moved: 0, own: false };
  const flat = () => sky * (1 - fight.k), pitchAt = z => lerp(basePitch(z), flatPitch(z) - 0.05 * (1 - upright), flat());
  const was = { x: 0, z: 0 };
  const rig = {
    get sky() { return sky; },
    get groundAt() { return land.flat ? null : land.at; }, camera, yaw: 0, pitch: 0, tilt: 0, focus, dist: 0,
    roof: 0,      // words at the top of the picture: how far down it is taken, in pixels
    get blend() { return blend; }, get view() { return view; }, get zoom() { return zoomTo; },
    setView(v) { view = v; },
    // open: nothing but sky over the whole place, or (x, z) => 0..1 where only a part of it is
    setPlace(r, open = false) { out = typeof open === 'function' ? open : null; sky = open && !out ? 1 : 0; fresh = true; room = r; big = Math.max(r.w, r.d) > 12; far = big ? 15 : fit(0, basePitch(1)).dist; },
    // log scale: a pinch that doubles the finger gap halves the distance
    zoomBy(d) { free = 0; zoomTo = clamp(zoomTo + d / Math.log(far / NEAR_DIST), 0, 1); },
    // t: { x, z, h } to keep in view, null to let go
    frame(t) { fight.on = !!t; if (t) { fight.r = t.r || 0.3; fight.help = t.help !== false; const far = fight.k < 0.02; fight.x = far ? t.x : fight.x; fight.z = far ? t.z : fight.z; fight.tx = t.x; fight.tz = t.z; fight.h = t.h; fight.also = t.also || null; } },
    get dip() { return fight.dip; },
    // to: null lets go
    watch(to) { const on = to !== null; if (on !== watch.on) { watch.moved = 0; watch.own = false; } watch.on = on; if (on) watch.to = to; }, get watching() { return watch.off; },
    setZoom(z) { zoomTo = clamp(z, 0, 1); },
    snap() { fresh = true; zoom = zoomTo; blend = view === 'third' ? 1 : 0; follow.x = eyes = NaN; shift.x = shift.y = shift.d = shift.vx = shift.vy = shift.vd = 0; if (!fight.on) fight.k = fight.dip = fight.rise = 0; },
    look(dx, dy, sens) {
      const k = 0.0046 * sens * (view === 'third' ? 1 : camera.fov / 72);
      rig.yaw -= dx * k; thumb = 0; if (watch.on && !watch.own && (watch.moved += Math.abs(dy)) > 40) { watch.own = true; rig.tilt += watch.off; watch.off = 0; }
      if (view === 'first') rig.pitch = clamp(rig.pitch - dy * k, -1.35, 1.3);
      else { const b = pitchAt(zoomTo); rig.tilt = clamp(rig.tilt + dy * k, 0.1 - b, 1.45 - b); }
    },
    resize(w, h) {
      const a = w / h; camera.aspect = a; height = h;
      fovFirst = clamp(2 * Math.atan(Math.tan(degToRad(40)) / a) * 57.2958, 56, 82);
      fovThird = lerp(54, 38, smoothstep(a, 0.5, 1.6));
      if (!big) far = fit(0, basePitch(1)).dist; upright = 1 - smoothstep(a, 0.7, 1.2);
      const tall = h > w; broad = !tall; const px = (left, right) => [left / w * 2 - 1, 1 - right / w * 2]; [clear.l, clear.r] = tall ? px(30, 30) : px(150, 230); clear.t = 1 - (tall ? 104 : 62) / h * 2; clear.b = (tall ? 226 : 34) / h * 2 - 1;
    },
    update(dt, p, bob) {
      if (out) { const q = out(p.x, p.z); if (fresh || !(Math.hypot(p.x - was.x, p.z - was.z) < 2)) sky = q; sky += (q - sky) * (1 - Math.exp(-dt * 1.8)); was.x = p.x; was.z = p.z; fresh = false; }
      zoom += (zoomTo - zoom) * (1 - Math.exp(-dt * 12)); if (Math.abs(zoom - zoomTo) < 1e-4) zoom = zoomTo;
      blend = clamp(blend + (view === 'third' ? 1 : -1) * dt / 0.75, 0, 1);
      const e = blend * blend * blend * (blend * (blend * 6 - 15) + 10);
      const wide = big ? 0 : smoothstep(zoom, 0.55, 1), near = 1 - smoothstep(zoom, 0, 0.35);
      fight.k += ((fight.on ? 1 : 0) - fight.k) * (1 - Math.exp(-dt * (fight.on ? 4 : 2))); if (fight.on) { const q = 1 - Math.exp(-dt * 9); fight.x += (fight.tx - fight.x) * q; fight.z += (fight.tz - fight.z) * q; }
      const apart = Math.hypot(fight.x - p.x, fight.z - p.z), fov1 = fovFirst + fight.k * 9 * smoothstep(camera.aspect, 0.7, 1.6), low1 = eye - 0.10 * fight.k;
      { const a = fight.on ? Math.max(0, Math.atan2(low1 - fight.h * 0.70, Math.max(0.9, apart)) - degToRad(fov1) * 0.12) * (1 - smoothstep(apart, 3.5, 7)) : 0; fight.dip += (a - fight.dip) * (1 - Math.exp(-dt * 5));
        const b = fight.on && fight.h > 2.2 ? Math.max(0, Math.atan2(fight.h * 1.08 - low1, Math.max(0.9, apart)) - degToRad(fov1) * 0.32) : 0; fight.rise += (Math.min(b, 0.45) - fight.rise) * (1 - Math.exp(-dt * 4)); }
      { const b = clamp(pitchAt(zoom) + rig.tilt, 0.1, 1.45), on = watch.on && !watch.own && !fight.on && view === 'third'; watch.off += ((on ? Math.min(0, watch.to - b) : 0) - watch.off) * (1 - Math.exp(-dt * 1.4)); if (!on && Math.abs(watch.off) < 1e-3) watch.off = 0; }
      const down = lerp(-rig.pitch + Math.max(0, fight.dip - Math.max(0, -rig.pitch)) - Math.max(0, fight.rise - Math.abs(rig.pitch)), clamp(pitchAt(zoom) + rig.tilt + watch.off, 0.1, 1.45), e);
      const whole = fit(rig.yaw, down), lift = whole.shift * wide * e;
      rig.dist = NEAR_DIST * (far / NEAR_DIST) ** zoom * lerp(1, whole.dist / far, wide) * e;
      const sy = Math.sin(rig.yaw), cy = Math.cos(rig.yaw), sp = Math.sin(down), cp = Math.cos(down);
      // the far end of the zoom frames the whole room instead of the player
      const tx = p.x * (1 - wide * e), tz = p.z * (1 - wide * e);
      if (!(Math.abs(follow.x - tx) < 3) || blend < 1) follow.set(tx, 0, tz);
      else { const k = 1 - Math.exp(-dt * 14); follow.x += (tx - follow.x) * k; follow.z += (tz - follow.z) * k; }
      const side = 0.42 * near * e, h = lerp(low1, lerp(1.45, FOCUS_H + lerp(0.25, 0.5, upright) * flat(), smoothstep(zoom, 0, 0.4)), e);
      focus.set(p.x, 1.0, p.z);
      camera.position.set(follow.x + cy * side + sy * (cp * rig.dist - sp * lift), h + sp * rig.dist + cp * lift, follow.z - sy * side + cy * (cp * rig.dist - sp * lift));
      help(Math.min(dt, 0.05), p, e, sy, cy, sp, cp);
      if (blend < 1 && !reduced.matches) camera.position.y += Math.cos(bob.phase * Math.PI * 4) * 0.014 * bob.amp * (1 - e);
      camera.position.y = Math.max(0.2, camera.position.y);
      // the land under the feet, eased so that steps do not jolt the eyes; never under the land from behind
      if (land.flat) eyes = 0; else { const y = land.at(p.x, p.z); if (!(Math.abs(eyes - y) < 0.6)) eyes = y; eyes += (y - eyes) * (1 - Math.exp(-dt * 14)); focus.y += eyes; camera.position.y = Math.max(camera.position.y + eyes, land.at(camera.position.x, camera.position.z) + 0.35); }
      camera.position.y += (p.lift || 0) * (1 - 0.75 * e);
      camera.rotation.set(-down, rig.yaw, 0);
      camera.fov = lerp(fov1, fovThird, e); camera.near = clamp(rig.dist * 0.08, 0.06, 0.6);
      camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    },
  };
  // no time to run after somebody who passes by: a quarter of a second ahead of him, seen from the hero. Another one all of a sudden starts from rest
  const lead = { x: 0, z: 0, vx: 0, vz: 0 };
  function ahead(dt, x, z) { const k = 1 - Math.exp(-dt * 10), jump = Math.hypot(x - lead.x, z - lead.z) > 0.8 || !(dt > 0); lead.vx = jump ? 0 : lead.vx + ((x - lead.x) / dt - lead.vx) * k; lead.vz = jump ? 0 : lead.vz + ((z - lead.z) / dt - lead.vz) * k; lead.x = x; lead.z = z; const v = Math.hypot(lead.vx, lead.vz), q = 0.25 * Math.min(1, 6 / (v || 1)); return [x + lead.vx * q, z + lead.vz * q]; }
  function help(dt, p, e, sy, cy, sp, cp) {
    free += dt; thumb += dt; const c = camera.position, on = fight.on && fight.help && e > 0.98; let x = 0, y = 0, d = 0;
    if (on) {
      const t = Math.tan(degToRad(fovThird / 2)), s = t * camera.aspect, [dx, dz] = ahead(dt, fight.tx - p.x, fight.tz - p.z), lift = land.flat ? 0 : clamp(land.at(fight.x, fight.z) - land.at(p.x, p.z), -2, 2), r = Math.min(fight.r, 1.2);
      let i = corner(0, 0, 0, 0, 0.3, sy, cy, sp, cp); i = corner(i, 0, 1.8, 0, 0.3, sy, cy, sp, cp); i = corner(i, dx, lift, dz, r, sy, cy, sp, cp); i = corner(i, dx, lift + fight.h * 1.12, dz, r, sy, cy, sp, cp); count = i;
      const a = c.x - p.x, b = c.z - p.z, flat = a * sy + b * cy, x0 = a * cy - b * sy, y0 = c.y * cp - flat * sp, d0 = flat * cp + c.y * sp, most = Math.max(d0, (broad ? 12.6 : 9.4) + fight.h * 0.8), l = clear.l * s, r1 = clear.r * s, b1 = clear.b * t, t1 = Math.min(clear.t, 1 - rig.roof / height * 2) * t;
      const near = () => Math.max(d0, need(0, l, r1), need(1, b1, t1)); let d1 = near();
      // a second one after the hero comes along where there is room for him
      const o = fight.also; if (o) { const x2 = o.x - p.x, z2 = o.z - p.z, y2 = land.flat ? 0 : clamp(land.at(o.x, o.z) - land.at(p.x, p.z), -2, 2); i = corner(i, x2, y2, z2, 0.3, sy, cy, sp, cp); corner(i, x2, y2 + 1, z2, 0.3, sy, cy, sp, cp); count = 36; const d2 = near(); if (d2 <= most * 0.85) d1 = d2; else count = 24; } d1 = Math.min(most, d1);
      const k = smoothstep(free, 1.2, 2.6) * (1 - smoothstep(Math.hypot(dx, dz), 8.6, 10)); d = (d1 - d0) * k; x = (middle(0, l, r1, d1, x0) - x0) * k; y = (middle(1, b1, t1, d1, y0) - y0) * k;
    }
    if (!on && Math.abs(shift.x) + Math.abs(shift.y) + Math.abs(shift.d) < 1e-3) { shift.x = shift.y = shift.d = 0; return; }
    // no hurry while a finger turns the view
    const quick = thumb > 0.35, w = !on ? 2.5 : quick ? 8 : 6; follows('x', x, dt, w); follows('y', y, dt, w); follows('d', d, dt, d > shift.d ? quick ? 8 : 6 : 2.2);
    const X = shift.x * e, Y = shift.y * e, D = shift.d * e; c.x += cy * X + sy * (cp * D - sp * Y); c.y += cp * Y + sp * D; c.z += -sy * X + cy * (cp * D - sp * Y); rig.dist += D;
  }
  return rig;
}

// One camera for both views: `blend` 0 = eyes, 1 = high follow camera, everything between is continuous.
import { land } from './land.js';
import * as THREE from 'three';
const { lerp, clamp, degToRad, smoothstep } = THREE.MathUtils;
const NEAR_DIST = 1.9, FOCUS_H = 0.95;
const basePitch = z => lerp(0.24, 0.98, smoothstep(z, -0.12, 0.62));

export function createCamera(room, eye) {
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
  const rig = {
    get groundAt() { return land.flat ? null : land.at; }, camera, yaw: 0, pitch: 0, tilt: 0, focus, dist: 0,
    get blend() { return blend; }, get view() { return view; }, get zoom() { return zoomTo; },
    setView(v) { view = v; },
    setPlace(r) { room = r; big = Math.max(r.w, r.d) > 12; far = big ? 15 : fit(0, basePitch(1)).dist; },
    // log scale: a pinch that doubles the finger gap halves the distance
    zoomBy(d) { zoomTo = clamp(zoomTo + d / Math.log(far / NEAR_DIST), 0, 1); },
    // t: { x, z, h } to keep in view, null to let go
    frame(t) { fight.on = !!t; if (t) { const far = fight.k < 0.02; fight.x = far ? t.x : fight.x; fight.z = far ? t.z : fight.z; fight.tx = t.x; fight.tz = t.z; fight.h = t.h; } },
    get dip() { return fight.dip; },
    setZoom(z) { zoomTo = clamp(z, 0, 1); },
    snap() { zoom = zoomTo; blend = view === 'third' ? 1 : 0; follow.x = eyes = NaN; if (!fight.on) fight.k = fight.dip = fight.rise = 0; },
    look(dx, dy, sens) {
      const k = 0.0046 * sens * (view === 'third' ? 1 : camera.fov / 72);
      rig.yaw -= dx * k;
      if (view === 'first') rig.pitch = clamp(rig.pitch - dy * k, -1.35, 1.3);
      else { const b = basePitch(zoomTo); rig.tilt = clamp(rig.tilt + dy * k, 0.1 - b, 1.45 - b); }
    },
    resize(w, h) {
      const a = w / h; camera.aspect = a;
      fovFirst = clamp(2 * Math.atan(Math.tan(degToRad(40)) / a) * 57.2958, 56, 82);
      fovThird = lerp(54, 38, smoothstep(a, 0.5, 1.6));
      if (!big) far = fit(0, basePitch(1)).dist;
    },
    update(dt, p, bob) {
      zoom += (zoomTo - zoom) * (1 - Math.exp(-dt * 12)); if (Math.abs(zoom - zoomTo) < 1e-4) zoom = zoomTo;
      blend = clamp(blend + (view === 'third' ? 1 : -1) * dt / 0.75, 0, 1);
      const e = blend * blend * blend * (blend * (blend * 6 - 15) + 10);
      const wide = big ? 0 : smoothstep(zoom, 0.55, 1), near = 1 - smoothstep(zoom, 0, 0.35);
      fight.k += ((fight.on ? 1 : 0) - fight.k) * (1 - Math.exp(-dt * (fight.on ? 4 : 2))); if (fight.on) { const q = 1 - Math.exp(-dt * 9); fight.x += (fight.tx - fight.x) * q; fight.z += (fight.tz - fight.z) * q; }
      const apart = Math.hypot(fight.x - p.x, fight.z - p.z), fov1 = fovFirst + fight.k * 9 * smoothstep(camera.aspect, 0.7, 1.6), low1 = eye - 0.10 * fight.k;
      { const a = fight.on ? Math.max(0, Math.atan2(low1 - fight.h * 0.70, Math.max(0.9, apart)) - degToRad(fov1) * 0.12) * (1 - smoothstep(apart, 3.5, 7)) : 0; fight.dip += (a - fight.dip) * (1 - Math.exp(-dt * 5));
        const b = fight.on && fight.h > 2.2 ? Math.max(0, Math.atan2(fight.h * 1.08 - low1, Math.max(0.9, apart)) - degToRad(fov1) * 0.32) : 0; fight.rise += (Math.min(b, 0.45) - fight.rise) * (1 - Math.exp(-dt * 4)); }
      const down = lerp(-rig.pitch + Math.max(0, fight.dip - Math.max(0, -rig.pitch)) - Math.max(0, fight.rise - Math.abs(rig.pitch)), clamp(basePitch(zoom) + rig.tilt, 0.1, 1.45), e);
      const whole = fit(rig.yaw, down), lift = whole.shift * wide * e;
      rig.dist = NEAR_DIST * (far / NEAR_DIST) ** zoom * lerp(1, whole.dist / far, wide) * e;
      const k3 = fight.k * e * (1 - smoothstep(apart, 5, 9)); if (k3 > 0.001) rig.dist = lerp(rig.dist, Math.max(rig.dist, (1.1 + apart * 0.5 + fight.h * 0.95) / (2 * Math.tan(degToRad(fovThird / 2)) * Math.min(1, camera.aspect * 1.5))), k3);
      const sy = Math.sin(rig.yaw), cy = Math.cos(rig.yaw), sp = Math.sin(down), cp = Math.cos(down);
      // the far end of the zoom frames the whole room instead of the player
      const lead = 0.4 * k3 * (1 - wide), tx = (p.x + (fight.x - p.x) * lead) * (1 - wide * e), tz = (p.z + (fight.z - p.z) * lead) * (1 - wide * e);
      if (!(Math.abs(follow.x - tx) < 3) || blend < 1) follow.set(tx, 0, tz);
      else { const k = 1 - Math.exp(-dt * 14); follow.x += (tx - follow.x) * k; follow.z += (tz - follow.z) * k; }
      const side = 0.42 * near * e, h = lerp(low1, lerp(1.45, FOCUS_H, smoothstep(zoom, 0, 0.4)), e);
      focus.set(p.x, 1.0, p.z);
      camera.position.set(follow.x + cy * side + sy * (cp * rig.dist - sp * lift), h + sp * rig.dist + cp * lift, follow.z - sy * side + cy * (cp * rig.dist - sp * lift));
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
  return rig;
}

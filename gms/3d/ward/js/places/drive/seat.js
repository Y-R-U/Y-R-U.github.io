// Where the picture is taken from: eyes in the seat, which turn freely and move a little with the car, or a camera that follows outside.
import * as THREE from 'three';
const { sin, cos, PI, exp, max, min } = Math;
export function createSeat({ car, ride, EYE }) {
  const st = { yaw: 0, pitch: 0, dist: 7, down: 0.28, third: 0, near: true, far: 0, fov: 70 }, q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), eye = new THREE.Vector3(), goal = new THREE.Vector3(), out = new THREE.Vector3(), look = new THREE.Matrix4(), up = new THREE.Vector3(0, 1, 0), lag = { yaw: null, x: 0, y: 0, z: 0, a: 0, lat: 0 }; let cam = null, was = 90;
  const api = { state: st, free: null, force: 0, look: null, snap: false,       // the last four are for tools
    // the game's own camera tells which way the player looks; read before it is moved
    from(camera, third) { if (cam !== camera) { cam = camera; was = camera.far; } const d = camera.rotation; st.yaw = d.y; st.pitch = d.x; st.third = third ? 1 : 0; st.dist = Math.hypot(camera.position.x, camera.position.z, camera.position.y - 1); st.fov = camera.fov; },
    place(camera, dt) {
      if (api.look) { [st.yaw, st.pitch] = api.look; st.third = api.force; if (api.force) st.dist = 6; } if (api.snap) { lag.yaw = ride.yaw; api.snap = false; }
      const first = st.third === 0, k = v => 1 - exp(-dt * v); if (lag.yaw === null || dt === 0) { lag.yaw = ride.yaw; } let d = ride.yaw - lag.yaw; d = Math.atan2(sin(d), cos(d)); lag.yaw += d * k(first ? 9 : 2.6); lag.a += (ride.a - lag.a) * k(5); lag.lat += (ride.v * ride.v * ride.bend - lag.lat) * k(4);
      if (first) { const over = max(-2.5, min(2.5, Math.atan2(sin(st.yaw), cos(st.yaw)))), side = max(-1, min(1, over / 1.6)); const tall = max(0, min(1, (0.95 - camera.aspect) / 0.35)); eye.set(EYE.x + 0.05 * side - lag.lat * 0.006, EYE.y + ride.heave * 0.4, EYE.z + 0.17 * tall * max(0, cos(over)) + 0.07 * Math.abs(side) * (Math.abs(over) < 1.8 ? 1 : 0.3) - lag.a * 0.010); car.body.localToWorld(eye); camera.position.copy(eye); e.set(st.pitch + ride.pitch * -0.5 - ride.slope, ride.yaw + PI + over, ride.roll * 0.35 * cos(over)); camera.quaternion.setFromEuler(e); camera.near = 0.10; }
      else { const y = lag.yaw + PI + st.yaw, p = max(0.05, min(1.2, -st.pitch - (api.look ? 0 : 0.55))), r = max(5.4, min(16, st.dist * 1.15 + 2.6)); goal.set(ride.x, ride.y + 1.15, ride.z); out.set(goal.x + sin(y) * cos(p) * r, goal.y + sin(p) * r, goal.z + cos(y) * cos(p) * r); camera.position.copy(out); look.lookAt(out, goal, up); camera.quaternion.setFromRotationMatrix(look); camera.near = 0.3; }
      if (api.free) { const [x, y, z, a, b] = api.free; camera.position.set(x, y, z); e.set(b, a, 0); camera.quaternion.setFromEuler(e); camera.fov = 60; camera.near = 0.3; }
      camera.far = 640; camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); car.seenFrom(first); void q;
    },
    dispose() { if (cam) { cam.far = was; cam.near = 0.06; cam.updateProjectionMatrix(); } },
  }; return api;
}

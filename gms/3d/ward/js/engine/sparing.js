// Who is far away is drawn with fewer triangles, and nobody who speaks or is looked at. A narrow view brings people nearer: metres count as in the hero's own view.
// People nobody looks at move with fewer steps a second, but as fast. Whoever comes into the picture is brought up to date in that very frame.
import * as THREE from 'three';
import { FAR as FEW, AWAY, BACK } from '../people/lite.js';
const FAR = 9, OUT = 4, LONG = 0.07, ball = new THREE.Sphere(new THREE.Vector3(), 1.35);

export function createSparing(camera) {
  const view = new THREE.Frustum(), m = new THREE.Matrix4(); let near = 1; const EYES = Math.tan(35 * Math.PI / 180);
  return {
    begin() { view.setFromProjectionMatrix(m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); near = Math.min(1, Math.tan(camera.fov * Math.PI / 360) / EYES); },
    // the seconds this one has to catch up with, or 0: leave him as he is. still: only breathes, so that from afar every second frame will do
    due(n, dt, still, close = false) {
      ball.center.copy(n.o.position).y += 0.9;
      const seen = camera.userData.glass || view.intersectsSphere(ball);
      const distance = ball.center.distanceTo(camera.position) * near;
      const engaged = close || n.mouth || n.stare > 0 || n.talk > 0 || n.person.move?.line;
      const lite = n.person.lite;
      if (lite) lite.show(engaged || distance < (lite.now === FEW ? BACK : AWAY) ? lite.level : FEW);
      // Only throttle pose evaluation. Paths, interactions and timers still
      // advance each frame. A returning or speaking character catches up now.
      const every = engaged || (seen && !n.wasSeen) ? 1 : !seen ? OUT :
        still && distance > FAR * 2 ? 3 : distance > FAR && (still || distance > FAR * 2) ? 2 : 1;
      n.wasSeen = seen;
      n.owed = (n.owed || 0) + dt; n.skipped = (n.skipped || 0) + 1; if (n.skipped < every && n.owed < LONG && n.come >= 1) return 0; const t = n.owed; n.owed = n.skipped = 0; return t;
    },
  };
}

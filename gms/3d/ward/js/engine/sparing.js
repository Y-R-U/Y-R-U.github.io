// People nobody looks at move with fewer steps a second, but as fast. Whoever comes into the picture is brought up to date in that very frame.
import * as THREE from 'three';
const FAR = 9, OUT = 4, LONG = 0.07, ball = new THREE.Sphere(new THREE.Vector3(), 1.35);

export function createSparing(camera) {
  const view = new THREE.Frustum(), m = new THREE.Matrix4(); let turn = 0;
  return {
    begin() { turn++; view.setFromProjectionMatrix(m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); },
    // the seconds this one has to catch up with, or 0: leave him as he is. still: only breathes, so that from afar every second frame will do
    due(n, dt, still) {
      ball.center.copy(n.o.position).y += 0.9; const seen = camera.userData.glass || view.intersectsSphere(ball), every = !seen ? OUT : still && ball.center.distanceToSquared(camera.position) > FAR * FAR ? 2 : 1;
      n.owed = (n.owed || 0) + dt; n.skipped = (n.skipped || 0) + 1; if (n.skipped < every && n.owed < LONG && n.come >= 1) return 0; const t = n.owed; n.owed = n.skipped = 0; return t;
    },
  };
}

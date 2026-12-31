import { land } from './land.js';
import { Group } from 'three';
import { createBlobShadow } from './blob.js';
import { createHero } from '../people/index.js';
const WALK = 1.9, RUN = 4.1;

// One player for the whole game. The body is made anew for each place, because its materials are built into that place's light.
// Moves and nods like a body until the real one has been made.
function createStandIn() {
  const object = new Group(); let phase = 0; object.userData.dynamic = true;
  return { object, height: 1.75, get phase() { return phase; }, setOpacity() {}, update(dt, speed) { phase = speed > 0.05 ? (phase + dt * (0.55 + 0.28 * speed)) % 1 : 0; } };
}
export function createPlayer() {
  const pos = { x: 0, z: 0, lift: 0 }, bob = { phase: 0, amp: 0 }, shove = { x: 0, z: 0 };
  let world = null, character = null, shadow = null, vx = 0, vz = 0, heading = 0, speed = 0, turn = null;
  const angle = a => Math.atan2(Math.sin(a), Math.cos(a));
  return {
    pos, bob, autorun: false, sprint: false, blob: true, hold: false, pace: 1,
    get character() { return character; }, get heading() { return heading; }, get speed() { return speed; }, get world() { return world; },
    // at: { x, z, yaw }. Returns the body so that light and skins can be told about it.
    enter(scene, w, at) {
      character?.dispose?.(); character = createStandIn(); shadow = createBlobShadow(); scene.add(character.object, shadow); return this.stand(w, at);
    },
    // the body stays with a place that is kept, and is there again when the player comes back
    leave() { const b = { character, shadow }; character = null; return b; },
    back(b, w, at) { ({ character, shadow } = b); character.setPose?.('stand', undefined, true); return this.stand(w, at); },
    stand(w, at) { world = w; const p = world.free(at.x, at.z) ? at : world.nearestFree(at.x, at.z); this.teleport(p.x, p.z); this.face(at.yaw ?? 0); this.autorun = false; return character; },
    // The real body takes over. prepare(object): light, looks and shaders, before anybody can see it. Null if the player has left meanwhile.
    async embody(scene, prepare = null, turn = null, quality) {
      const old = character, body = await createHero(turn, quality); await prepare?.(body.object); if (character !== old) { body.dispose?.(); return null; }
      body.setOpacity(0); body.update(0, 0); body.object.position.copy(old.object.position); body.object.rotation.copy(old.object.rotation); old.object.removeFromParent(); scene.add(body.object); return character = body;
    },
    teleport(x, z) { pos.x = x; pos.z = z; vx = vz = speed = shove.x = shove.z = pos.lift = 0; },
    face(yaw) { heading = yaw + Math.PI; turn = null; },
    // turn the body towards a camera yaw for a while, whichever way the feet go
    aim(yaw, seconds = 0.5) { turn = { to: yaw + Math.PI, t: seconds }; },
    // knocked back: metres it will slide
    push(x, z) { shove.x += x * 7; shove.z += z * 7; },
    update(dt, move, yaw) {
      let mx = move.x, my = move.y, low = world.under(pos.x, pos.z), high = low.h, top = (this.sprint || move.run ? RUN : WALK) * this.pace * (1 - Math.min(0.45, high * 1.3));
      if (this.autorun) { if (move.active) { const l = Math.hypot(mx, my); mx /= l; my /= l; } else my = 1; }
      if (this.hold) mx = my = 0;
      const s = Math.sin(yaw), c = Math.cos(yaw), tx = (mx * c - my * s) * top, tz = (-mx * s - my * c) * top;
      const k = 1 - Math.exp(-dt * (mx || my ? 12 : 16));
      vx += (tx - vx) * k; vz += (tz - vz) * k;
      if (Math.hypot(vx, vz) < 0.01) vx = vz = 0;
      const x0 = pos.x, z0 = pos.z;
      if (high > 0.05 && low.d < 0.16 && !mx && !my && !this.hold) world.move(pos, low.nx * dt * 0.7, low.nz * dt * 0.7);
      world.move(pos, vx * dt, vz * dt);
      const dx = pos.x - x0, dz = pos.z - z0;
      speed = dt > 0 ? Math.hypot(dx, dz) / dt : 0;
      if (shove.x || shove.z) { const f = Math.exp(-dt * 7); world.move(pos, shove.x * (1 - f) / 7, shove.z * (1 - f) / 7); shove.x *= f; shove.z *= f; if (Math.hypot(shove.x, shove.z) < 0.02) shove.x = shove.z = 0; }
      if (turn) { heading += angle(turn.to - heading) * (1 - Math.exp(-dt * 16)); if ((turn.t -= dt) <= 0) turn = null; }
      else if (speed > 0.08) heading += angle(Math.atan2(dx, dz) - heading) * (1 - Math.exp(-dt * 13));
      character.update(dt, speed);
      bob.phase = character.phase; pos.lift += (Math.min(0.24, high * 0.6) * (low.d < 0 ? 1 : Math.min(1, speed / 0.5)) - pos.lift) * (1 - Math.exp(-dt * 9)); if (pos.lift < 1e-4) pos.lift = 0; bob.amp += (Math.min(1, speed / WALK) * (1 + 4 * pos.lift) - bob.amp) * (1 - Math.exp(-dt * 8));
      const y = land.at(pos.x, pos.z); character.object.position.set(pos.x, y + pos.lift, pos.z); character.object.rotation.y = heading;
      shadow.position.set(pos.x, y + (land.flat ? 0.012 : 0.03), pos.z);
    },
    // hidden in first person, dissolving in as the camera backs away from the head
    show(camera, blend) {
      const p = camera.position, d = Math.hypot(p.x - pos.x, Math.max(0, p.y - land.at(pos.x, pos.z) - 1.6), p.z - pos.z);
      character.setOpacity(blend === 0 ? 0 : Math.min(1, Math.max(0, (d - 0.65) / 0.7)));
      shadow.visible = this.blob && blend > 0; shadow.material.opacity = blend;
    },
  };
}

// Things to do and to find in a place where people live and work: what is said about them, one after the other, and small scenes that go on round the hero while he is free to walk off.
//   steps: [who, text] | { wait } | { go: [who, spot] } | { act: [who, gesture] } | { noise } | { run }     who: somebody of the place, 'hero', or a name for a voice from elsewhere
export function createDoings({ talk, crew, player, rig, custody, sound = () => {}, go = () => {}, hush = () => false, run = () => {} }) {
  const A = custody?.state || {}, made = A.made ||= {}; let queue = null, at = 0, t = 0, done = null, stare = 0, key = null; const did = {};
  const times = () => custody?.visits || 1, turn = l => l[(times() - 1) % l.length];
  return {
    did, made, times, turn, get busy() { return !!queue; },
    play(steps, then = null) { queue = [...steps]; done = then; at = t + 0.15; },
    stop() { queue = null; done = null; },
    // the eyes have rested on it, from near by
    sees(id, x, y, z, near = 2.3, dt = 0) {
      const c = rig.camera.position, p = player.pos, d = Math.hypot(p.x - x, p.z - z); let ok = d < near; if (ok && rig.view === 'first') { const dx = x - c.x, dy = y - c.y, dz = z - c.z, l = Math.hypot(dx, dy, dz), e = rig.camera.matrixWorld.elements; ok = -(dx * e[8] + dy * e[9] + dz * e[10]) / l > 0.955; } else if (ok) ok = d < 1.25;
      if (!ok) { if (key === id) { key = null; stare = 0; } return false; } if (key !== id) { key = id; stare = 0; } stare += dt; return stare > 0.7;
    },
    update(dt) {
      t += dt; if (!queue || t < at) return; if (hush()) { at = t + 1; return; } const s = queue.shift(); if (!s) { queue = null; const f = done; done = null; f?.(); return; }
      if (Array.isArray(s)) { talk(s[0], s[1]); at = t + Math.max(2.6, 1.4 + s[1].length * 0.06) + 0.25; return; }
      if (s.go) go(...s.go); if (s.act) { const n = crew.of(s.act[0]); n?.person.move?.gesture?.(s.act[1], s.act[2] ?? 1, s.act[3] ?? 0); } if (s.hush) crew.of(s.hush)?.person.move?.hush?.(); if (s.noise) sound(s.noise, s); if (s.run) run(s.run); at = t + (s.wait || 0);
    },
  };
}

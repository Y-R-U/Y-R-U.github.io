import { Model } from '../model.js';
import { STYLE } from '../overlay.js';
import { KIND } from '../chibi.js';

// What Qettarak and the Mimic do to the world: the folding edge, city walls hinging up out of the floor, the mirror line,
// the reveal's glitches and peel, and the sliver of real sky when the fold lets go. Owns no rules.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), R = Math.random, sm = (k) => k * k * (3 - 2 * k);
const rig = { slots: { p: { at: [0, 0, 0] } }, animate(J, s) { J.p.ry = s.ry; J.p.rx = s.rx || 0; } };
// [wall, trim, window, roof] per city, in the same order as the sim's KINDS.
const CITY = { ashfall: ['5c3c34', '8c5848', 'ff9a4c', '3c2420'], drowned: ['2c4844', '46695c', '8cfff0', '1c2c2c'], neon: ['2c1c3c', '4c2c5c', 'ff4fd8', '141024'], overgrowth: ['4c5c34', '6c7c44', 'd8ff6c', '2c3c1c'],
  frost: ['8c9cb0', 'c8dcf0', 'a8e0ff', '46546c'], slag: ['4c3430', '7c4428', 'ffb040', '2c2420'], vesper: ['4c4454', '6c6478', 'ffd040', '2c2834'], carnival: ['8c2028', 'e8d8b0', 'ffd040', '3c1c20'], heights: ['b8b4a0', 'e0dcc8', '6c8cc8', '6c6c80'] };
export function createLtViewC({ fx, lights, over, ring, dust, shake, getSim, big, views, fling }) {
  const M = (fn) => { const m = new Model({ full: true, core: '141014' }); fn(m); return m; };
  for (const k in CITY) {
    const [w, t, win, roof] = CITY[k];
    big.definePart('lc.wall.' + k, M((m) => {
      m.box(-16, 0, -6, 32, 46, 12, { c: w, topC: t }).box(-17, 44, -7, 34, 4, 14, { c: roof, topC: t }).box(-17, 0, -7, 34, 3, 14, { c: t, topC: t });
      for (const y of [10, 24, 36]) for (const x of [-11, 3]) { const lit = (x + y + k.length) % 3 !== 0; m.box(x, y, 6, 8, 7, 1, lit ? { c: win, e: 0.7 } : { c: roof }); m.box(x, y, -7, 8, 7, 1, { c: roof }); }
      m.box(-16, 0, 6, 32, 1, 0.6, { c: 'f0d070', e: 0.4 });
    }));
  }
  big.definePart('lc.shard', M((m) => { m.box(-3, 0, -1, 6, 10, 2, { c: 'b88c30', topC: 'f0d070', e: 0.3 }).box(-2, 10, -1, 3, 4, 2, { c: 'f0d070' }); }));
  big.definePart('lc.sky', M((m) => { for (let i = 0; i < 14; i++) { const w = 5 + Math.abs(7 - i) * -0.3 + 4; m.box(-w / 2 + Math.sin(i) * 1.5, i * 14, 0, w, 14, 1, { c: i % 3 ? 'a8d8ff' : 'e8f4ff', e: 1 }); } m.box(-1, 0, 0.6, 2, 196, 0.6, { c: 'ffffff', e: 1 }); }));
  const pool = [], st = { x: 0, y: 0, z: 0, yaw: 0, tilt: 0.1, ry: 0, rx: 0, smooth: true, scale: 1, flash: 0, burnt: 0 };
  const put = (part, x, y, z, ry = 0, rx = 0, sc = 1) => { let a = pool.find((q) => !q.on && q.part === part); if (!a) { if (pool.length > 72) return; a = { part, a: big.spawn({ rig, parts: { p: part } }) }; pool.push(a); } a.on = true; st.x = x; st.y = y; st.z = z; st.ry = ry; st.rx = rx; st.scale = sc; a.a.scale = sc; a.a.dissolve = 0; a.a.pose(st); };
  let grade = 0, fold = null, mirror = null, sky = null, skyL = -1, reveal = null, foldL = -1;
  const B = () => getSim().state.boss;
  const ON = {
    fold(e) { if (e.on) { fold = { x: e.x, z: e.z, t: 0 }; shake(0.5); lights.flash({ x: e.x, z: e.z, r: 30, color: 'a87cff', i: 0.6, life: 0.8 }); } else { if (fold) ring(fold.x, fold.z, 12, 'f0d070', 0.6, 0.6); fold = null; } },
    foldWall(e) { const s = Math.sin(e.yaw), c = Math.cos(e.yaw); for (let d = 0; d <= e.len; d += 2) dust(e.x + s * d, e.z + c * d, 6, 0.8, CITY[e.kind]?.[1] || 'c8c0b0'); },
    mirror(e) { mirror = e.on ? { cx: e.cx, cz: e.cz, t: 0 } : null; if (e.on) { ring(e.cx, e.cz, 3, 'f0d070', 0.6, 0.2); lights.flash({ x: e.cx, z: e.cz, r: 10, color: 'f0d070', i: 1, life: 0.5 }); } },
    court(e) { ring(e.x, e.z, 6, 'f0d070', 0.6, 0.3); fx.burst({ x: e.x, y: 4, z: e.z, n: 30, color: 'f0d070', speed: 4, up: 3, size: 1, life: 0.8, grav: 4, e: 0.8 }); },
    reveal(e) { reveal = e.on ? { x: e.x, z: e.z, t: 0 } : null; if (e.on) { shake(1); lights.flash({ x: e.x, z: e.z, r: 18, color: 'ffffff', i: 2, life: 0.4 }); } },
    glitch(e) { for (let i = 0; i < 3; i++) { const y = 1 + R() * 9, x = e.x + (R() - 0.5) * 6; over.bolt(x - 3, e.z + 1, x + 3, e.z + 1, R() < 0.5 ? 'a87cff' : 'ff4fd8', { jag: 0, w: 3 + R() * 4, life: 0.12, y0: y, y1: y }); }
      fx.burst({ x: e.x, y: 5, z: e.z + 1, n: 10, color: R() < 0.5 ? 'a87cff' : 'ffffff', speed: 5, up: 1, size: 2, life: 0.25, grav: 0, e: 1 }); shake(0.25); },
    peel(e) { shake(1.3); grade = 0.5; ring(e.x, e.z, 8, 'a87cff', 0.8, 0.3); ring(e.x, e.z, 4, 'f0d070', 0.5, 0.2); lights.flash({ x: e.x, z: e.z + 1, r: 16, color: 'a87cff', i: 2.2, life: 0.9 });
      fx.burst({ x: e.x, y: 5, z: e.z + 1, n: 80, color: 'f0d070', speed: 7, up: 6, size: 2, life: 1.2, grav: 10, e: 0.6 }); fx.burst({ x: e.x, y: 4, z: e.z + 1, n: 50, color: 'c8a8ff', speed: 3, up: 5, size: 1, life: 1.6, grav: -1, e: 1 });
      for (let i = 0; i < 8; i++) fling('lc.shard', e.x + (R() - 0.5) * 4, 6 + R() * 4, e.z + 1, (R() - 0.5) * 10, 6 + R() * 6, 2 + R() * 5, { life: 2.4, scale: 0.8 + R() * 0.6 }); },
    mimicRise(e) { ring(e.x, e.z, 3, 'a87cff', 1, 0.2); fx.burst({ x: e.x, y: 0.5, z: e.z, n: 40, color: 'c8a8ff', speed: 2, up: 7, size: 2, life: 1.2, grav: 1, e: 1 }); },
    revealSkip() { },
    mimicCopy(e) { fx.burst({ x: e.x, y: 2, z: e.z, n: 12, color: 'c8a8ff', speed: 3, up: 2, size: 1, life: 0.4, grav: 0, e: 1 }); },
    mimicEcho(e) { ring(e.x, e.z, 2.5, 'a87cff', 0.5, 0.3); },
    mimicSkill(e) { lights.flash({ x: e.x, z: e.z, r: 8, color: 'a87cff', i: 1.2, life: 0.4 }); ring(e.x, e.z, 5, 'c8a8ff', 0.5); },
    unfold(e) { sky = { x: e.x, z: e.z - 3, t: 0 }; shake(1.4); grade = 0.7; ring(e.x, e.z, 24, 'a8d8ff', 1.6, 0.4); ring(e.x, e.z, 12, 'ffffff', 1, 0.2); lights.flash({ x: e.x, z: e.z, r: 30, color: 'cfe8ff', i: 2.4, life: 1.6 }); },
    land(e) {
      if (e.team !== 'foe') return; const h = getSim().state.hazards.find((q) => q.id === e.id); if (!h) return;
      if (h.fx === 'scepter' || h.fx === 'mirror') { const x1 = e.x + Math.sin(e.yaw) * (e.len || 0), z1 = e.z + Math.cos(e.yaw) * (e.len || 0); if (h.shape === 'line') { over.bolt(e.x, e.z, x1, z1, 'f0d070', { jag: 0.2, w: 6, life: 0.3, y0: 1.2, y1: 0.3 }); over.bolt(e.x, e.z, x1, z1, 'ffffff', { jag: 0, w: 2, life: 0.2, y0: 1.3, y1: 0.4 }); }
        else for (const a of [0, 1.571, 3.142, 4.712]) over.bolt(e.x, e.z, e.x + Math.sin(a + e.yaw) * e.len, e.z + Math.cos(a + e.yaw) * e.len, 'f0d070', { jag: 0.3, w: 3, life: 0.3, y0: 0.4, y1: 0.4 }); fx.burst({ x: e.x, y: 0.5, z: e.z, n: 14, color: 'f0d070', speed: 4, up: 3, size: 1, life: 0.5, grav: 8, e: 0.8 }); }
      else if (h.fx === 'copy' || h.fx === 'echo') { fx.burst({ x: e.x, y: 0.6, z: e.z, n: 16, color: R() < 0.5 ? 'a87cff' : 'ffffff', speed: 4, up: 3, size: 1, life: 0.4, grav: 6, e: 1 }); }
      else if (h.fx === 'wall') { shake(0.4); }
    },
  };
  function foe(v, e, dt, now) {
    if (e.body === 'mimic10') { v.gt = (v.gt || 0) - dt; if (v.gt <= 0 && R() < dt * 1.2) v.gt = 0.1 + R() * 0.12; v.a.tint = v.gt > 0 && e.act !== 'dying' ? KIND.ghost2 : KIND.anomaly; }
    if (e.kind === 'lt10' && e.act === 'husk' && R() < dt * 10) fx.burst({ x: v.x + (R() - 0.5) * 4, y: 2 + R() * 6, z: v.z + 1, n: 1, color: 'a87cff', speed: 0.4, up: 1, size: 1, life: 0.6, grav: -1, e: 1 });
  }
  function update(dt) {
    const sim = getSim(), S = sim.state, P = S.player, now = S.time, b = B(); grade *= Math.exp(-dt * 2); for (const p of pool) p.on = false;
    const f = S.fold;
    if (f) {
      const close = clamp(f.t / f.wind, 0, 1), n = 64;
      over.shape({ shape: 'ring', x: f.x, z: f.z, yaw: 0, r: f.r, w: 0.4 }, 0, STYLE.danger, close < 1 && Math.floor(now * 8) % 2 ? 'ffffff' : 'a87cff', 0.9);
      over.shape({ shape: 'ring', x: f.x, z: f.z, yaw: 0, r: f.r + 1.6, w: 3 }, 0, STYLE.pool, '140a1c', 0.85);
      if (close < 1) over.shape({ shape: 'ring', x: f.x, z: f.z, yaw: 0, r: f.r1, w: 0.2 }, 0, STYLE.shock, 'f0d070', 0.35 + 0.3 * Math.abs(Math.sin(now * 6)));
      for (let i = 0; i < n; i++) if (R() < dt * 2.5) { const a = (i / n) * 6.283, r = f.r + R() * 1.4; fx.burst({ x: f.x + Math.cos(a) * r, y: 0.4 + R() * 3, z: f.z + Math.sin(a) * r, n: 1, color: R() < 0.6 ? '3c1c6c' : 'a87cff', speed: 0.6, up: 1.2, size: 3, life: 0.7, grav: -0.6, e: 0.5 }); }
      if (foldL < 0) foldL = lights.add({ x: f.x, z: f.z, r: 6, color: 'a87cff', i: 0, flicker: 0.1 }); lights.set(foldL, { x: P.x, z: P.z, i: 0.6 * close });
      grade = Math.max(grade, 0.25 * close);
    } else if (foldL >= 0) { lights.remove(foldL); foldL = -1; }
    for (const w of S.walls || []) {
      const k = sm(clamp(w.t / w.wind, 0, 1)), sink = clamp((w.live - w.t) / 0.6, 0, 1), s = Math.sin(w.yaw), c = Math.cos(w.yaw), n = Math.max(1, Math.round(w.len / 2));
      for (let i = 0; i < n; i++) { const d = (i + 0.5) * w.len / n; put('lc.wall.' + w.kind, w.x + s * d, -3.2 * (1 - sink), w.z + c * d, w.yaw - Math.PI / 2, (1 - k) * -1.5, 1); }
      if (k < 1) over.shape({ shape: 'line', x: w.x, z: w.z, yaw: w.yaw, len: w.len, w: w.w }, 0, STYLE.danger, Math.floor(now * 10) % 2 ? 'ffffff' : 'f0d070', 0.5);
    }
    if (mirror && b?.kind === 'lt10' && b.mirror) {
      mirror.t += dt; over.bolt(P.x, P.z, b.x, b.z, 'f0d070', { jag: 0, w: 1, life: 0.05, y0: 0.15, y1: 0.15 });
      over.shape({ shape: 'circle', x: mirror.cx, z: mirror.cz, yaw: 0, r: 0.8 + 0.2 * Math.sin(now * 8) }, 0, STYLE.friend, 'f0d070', 0.8);
      over.shape({ shape: 'ring', x: mirror.cx, z: mirror.cz, yaw: 0, r: 2.4, w: 0.12 }, 0, STYLE.shock, 'f0d070', 0.6);
      if (R() < dt * 20) fx.burst({ x: b.x, y: 1 + R() * 6, z: b.z, n: 1, color: 'f0d070', speed: 0.3, up: 0.5, size: 1, life: 0.4, grav: 0, e: 1 });
    }
    if (reveal) { reveal.t += dt; grade = Math.max(grade, 0.35); }
    if (sky) {
      sky.t += dt; const k = sm(clamp(sky.t / 2, 0, 1));
      put('lc.sky', sky.x, 0, sky.z, 0, 0, 0.3 + 0.9 * k);
      if (skyL < 0) skyL = lights.add({ x: sky.x, z: sky.z + 2, r: 10, color: 'cfe8ff', i: 0, flicker: 0.02 }); lights.set(skyL, { i: 1.4 * k, r: 6 + 10 * k });
      if (R() < dt * 16) fx.burst({ x: sky.x + (R() - 0.5) * 2, y: R() * 10, z: sky.z + 0.5, n: 1, color: R() < 0.5 ? 'ffffff' : 'a8d8ff', speed: 0.6, up: 0.4, size: 1, life: 1.2, grav: -0.4, e: 1 });
    }
    for (const p of pool) if (!p.on) p.a.hide();
    return grade;
  }
  return { ON, foe, update, reset() { fold = mirror = sky = reveal = null; grade = 0; if (skyL >= 0) lights.remove(skyL); if (foldL >= 0) lights.remove(foldL); skyL = foldL = -1; for (const p of pool) { p.on = false; p.a.hide(); } } };
}

import { Model } from '../model.js';
import { STYLE } from '../overlay.js';

// What the Dimension 8-9 lieutenants do to the world: shadows and the spotlight, fire hoops, the big top, mirrors and the
// clown car; ledger columns, the stamp, the shredder wall, frozen coins and the inverted controls. Owns no rules.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), R = Math.random, TAU = Math.PI * 2;
const rig = { slots: { p: { at: [0, 0, 0] } }, animate(J, s) { J.p.ry = s.ry; J.p.rx = s.rx || 0; J.p.rz = s.rz || 0; } };
const BOOK = ['8c2c34', '2c5c3c', 'c8a040', '3c4c7c', 'e8e0cc'];
export function createLtViewD({ fx, lights, over, ring, dust, shake, getSim, big, views }) {
  const M = (fn) => { const m = new Model({ full: true, core: '140c10' }); fn(m); return m; };
  big.definePart('rd.hoop', M((m) => { for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, x = Math.cos(a) * 15, y = Math.sin(a) * 15 + 17; m.box(x - 2, y - 2, -2, 4, 4, 4, { c: i % 2 ? 'ff8a2c' : 'ffd060', e: 1 }); m.box(x * 1.15 - 1, y * 1.05 + (i % 3), -1, 2, 3, 2, { c: 'fff0a0', e: 1 }); } m.box(-3, 0, -3, 6, 2, 6, { c: '3c2018' }); }));
  big.definePart('rd.tent', M((m) => {
    for (let i = 0; i < 6; i++) { const w = 250 - i * 42, d = 200 - i * 34, y = i * 7, n = 8; for (let j = 0; j < n; j++) m.box(-w / 2 + j * w / n, y, -d / 2, w / n, 7, d, { c: j % 2 ? 'c8243c' : 'f0e4c8', topC: j % 2 ? 'e04858' : 'fff4dc' }); }
    m.box(-128, -2, -103, 256, 4, 4, { c: 'd8a838', topC: 'ffe080' }).box(-128, -2, 99, 256, 4, 4, { c: 'd8a838', topC: 'ffe080' });
    for (let x = -120; x <= 120; x += 20) m.box(x, -8, 100, 10, 8, 2, { c: x % 40 ? 'f0e4c8' : 'c8243c' });
    m.box(-3, 42, -3, 6, 20, 6, { c: 'd8a838', topC: 'ffe080' }).box(3, 56, -1, 14, 8, 1, { c: 'c8243c', e: 0.3 });
  }));
  big.definePart('rd.mirror', M((m) => { m.box(-17, 0, -3, 34, 66, 6, { c: 'b88c30', topC: 'f0d070' }).box(-14, 3, 3, 28, 60, 1, { c: 'a8c8f0', e: 0.55 }); for (let y = 8; y < 60; y += 9) m.box(-12 + (y % 5), y, 3.8, 6, 2, 0.5, { c: 'ffffff', e: 0.9 }); m.box(-20, 62, -3, 40, 8, 6, { c: 'c8243c', topC: 'f0d070' }); }));
  big.definePart('rd.car', M((m) => { m.box(-14, 4, -10, 28, 12, 20, { c: 'f0c838', topC: 'ffe060' }).box(-9, 16, -6, 18, 8, 12, { c: 'c8243c', topC: 'e04858' }).box(-7, 17, 6, 14, 6, 1, { c: 'a8e0ff', e: 0.3 }); for (const [x, z] of [[-14, -8], [10, -8], [-14, 6], [10, 6]]) m.box(x, 0, z, 4, 7, 4, { c: '1c1418' }); m.box(-3, 10, 10, 6, 4, 1, { c: 'ffffff', e: 0.8 }); }));
  big.definePart('rd.column', M((m) => { for (let i = 0; i < 14; i++) { const c = BOOK[(i * 3) % 5]; m.box(-17 + (i % 3) - 1, i * 7, -13, 34, 7, 26, { c, topC: 'e8e0cc' }); m.box(-12, i * 7 + 2, 13.2, 24, 2, 0.6, { c: 'f0d070' }); } m.box(-19, 98, -15, 38, 4, 30, { c: '1c1c1c', topC: '9cffb0', e: 0.4 }); }));
  big.definePart('rd.stamp', M((m) => { m.box(-48, 0, -40, 96, 12, 80, { c: 'b01c2c', topC: 'd83040' }).box(-44, 12, -36, 88, 22, 72, { c: '5c3c24', topC: '8c5c34' }).box(-12, 34, -10, 24, 14, 20, { c: '8c5c34', topC: 'b07c48' }).box(-6, 48, -5, 12, 44, 10, { c: '6c4428', topC: '9c6c40' }).box(-14, 90, -12, 28, 12, 24, { c: '8c5c34', topC: 'c08850' }); }));
  big.definePart('rd.ink', M((m) => { m.box(-44, 0, -36, 88, 0.6, 72, { c: '9c1424', topC: 'c01c2c', e: 0.25 }); for (const [x, z, w, d] of [[-34, -26, 68, 6], [-34, 20, 68, 6], [-34, -26, 6, 52], [28, -26, 6, 52], [-20, -8, 40, 14]]) m.box(x, 0.6, z, w, 0.6, d, { c: 'ff4a5c', topC: 'ff6c7c', e: 0.6 }); }, { full: true }));
  big.definePart('rd.ice', M((m) => { m.box(-6, 0, -5, 12, 12, 10, { c: 'a8e0ff', topC: 'e8f8ff', e: 0.35 }).box(-3, 3, 5, 6, 6, 0.6, { c: 'ffe27a', e: 0.9 }); }));
  const pool = [], st = { x: 0, y: 0, z: 0, yaw: 0, tilt: 0.1, ry: 0, rx: 0, rz: 0, smooth: true, scale: 1, flash: 0, burnt: 0 };
  const put = (part, x, y, z, ry = 0, sc = 1, rx = 0, rz = 0) => { let a = pool.find((q) => !q.on && q.part === part); if (!a) { if (pool.length > 110) return; a = { part, a: big.spawn({ rig, parts: { p: part } }) }; pool.push(a); } a.on = true; st.x = x; st.y = y; st.z = z; st.ry = ry; st.rx = rx; st.rz = rz; st.scale = sc; a.a.pose(st); };
  const B = () => getSim().state.boss;
  let spot = null, tents = [], mirrorsAt = null, car = null, adjust = null, grade = 0, shLights = [], spotL = -1, stamps = [], invOn = 0;
  const confetti = (x, z, n = 18) => { for (let i = 0; i < n; i += 3) fx.burst({ x, y: 1.4, z, n: 3, color: ['ff4a5c', 'ffe27a', '6ffcff', 'c890ff', 'ffffff'][i % 5], speed: 4, up: 5, size: 1, life: 0.9, grav: 7, e: 0.8 }); };
  const ON = {
    shadows(e) { ring(e.x, e.z, 6, 'c890ff', 0.7, 0.2); shake(0.4); },
    spotlight(e) { spot = { id: e.id, t: 0, dur: e.dur }; },
    swap(e) { const L = getSim().state.foes; for (const id of [e.a, e.b]) { const f = L.find((q) => q.id === id); if (f) fx.burst({ x: f.x, y: 0.3, z: f.z, n: 6, color: 'c890ff', speed: 2, up: 1, size: 2, life: 0.4, grav: 0, e: 0.7 }); } },
    shuffle(e) { if (e.on) ring(e.x, e.z, 7, 'ffe080', 0.5, 0.3); },
    honk(e) { confetti(e.x, e.z); ring(e.x, e.z, 1.6, 'ff7cc8', 0.3, 0.2); },
    hoops(e) { lights.flash({ x: e.x, z: e.z, r: 9, color: 'ff9a3c', i: 1, life: 0.4 }); },
    canopy(e) { tents.push({ x: e.x, z: e.z, t: 0, wind: e.wind, r: e.r }); if (tents.length > 3) tents.shift(); },
    clownCar(e) { car = { x: e.x, z: e.z + 2.4, t: 0 }; confetti(e.x, e.z + 2.4, 30); dust(e.x, e.z + 2.4, 16, 1.2, 'f0e4c8'); },
    mirrors(e) { mirrorsAt = e.on ? { at: e.at, t: 0 } : mirrorsAt && { ...mirrorsAt, out: 0 }; if (e.on) for (const m of e.at) dust(m.x, m.z, 14, 1, 'b8c8e0'); },
    audit(e) { const b = B(); if (b) { over.number(b.x, b.h * 0.9, b.z + 1, e.n, '9cffb0', 3); ring(b.x, b.z, 6, '9cffb0', 0.6, 0.3); } },
    paperStorm(e) { for (let i = 0; i < 4; i++) fx.burst({ x: e.x, y: 6, z: e.z + 1, n: 3, color: i % 2 ? 'fffaea' : 'ece4cc', speed: 6, up: 2, size: 2, life: 0.6, grav: 2, e: 0.2 }); },
    fine(e) { if (e.amount) { over.number(e.x, 2.6, e.z, e.amount, 'ffe27a', 2); ring(e.x, e.z, 3.5, 'a8e0ff', 0.6, 0.2); for (let i = 0; i < 20; i++) fx.burst({ x: e.x, y: 1, z: e.z, n: 1, color: i % 2 ? 'ffe27a' : 'c8f4ff', speed: 5, up: 4, size: 1, life: 0.6, grav: 8, e: 0.7 }); } },
    fineLost(e) { fx.burst({ x: e.x, y: 0.6, z: e.z, n: 12, color: 'c8f4ff', speed: 3, up: 3, size: 1, life: 0.5, grav: 9, e: 0.5 }); ring(e.x, e.z, 1, 'a8e0ff', 0.3, 0.2); },
    shred(e) { ring(e.x, e.z, 2, 'ffe27a', 0.5, 0.3); },
    adjust(e) { adjust = { n: e.n, t: 0 }; const P = getSim().state.player; over.number(P.x, 3.2, P.z, e.n, 'ff7cc8', 3); ring(P.x, P.z, 1.2 + e.n * 0.8, 'ff7cc8', 0.6, 1); },
    invert(e) { invOn = e.on ? 1 : 0; adjust = null; const P = getSim().state.player; ring(P.x, P.z, 2.2, e.on ? 'ff4fd8' : '9cffb0', 0.5, 0.2); if (e.on) { grade = 0.35; shake(0.4); } },
    land(e) {
      if (e.team !== 'foe') return; const h = getSim().state.hazards.find((q) => q.id === e.id); if (!h) return;
      const x1 = e.x + Math.sin(e.yaw) * e.len, z1 = e.z + Math.cos(e.yaw) * e.len;
      if (h.fx === 'whip') { over.bolt(e.x, e.z, x1, z1, 'ffe080', { jag: 0.5, w: 3, life: 0.22, y0: 4, y1: 0.3 }); over.bolt(e.x, e.z, x1, z1, 'ffffff', { jag: 0.2, w: 1, life: 0.12, y0: 4, y1: 0.3 }); fx.burst({ x: x1, y: 0.4, z: z1, n: 14, color: 'fff0c0', speed: 6, up: 2, size: 1, life: 0.3, grav: 4, e: 1 }); lights.flash({ x: x1, z: z1, r: 4, color: 'ffe0a0', i: 1.6, life: 0.15 }); }
      else if (h.fx === 'glint') { over.bolt(e.x, e.z, x1, z1, 'c8e8ff', { jag: 0, w: 4, life: 0.2, y0: 2.6, y1: 0.6 }); over.bolt(e.x, e.z, x1, z1, 'ffffff', { jag: 0, w: 1, life: 0.15, y0: 2.6, y1: 0.6 }); lights.flash({ x: e.x, z: e.z, r: 5, color: 'e0f0ff', i: 1.4, life: 0.25 }); }
      else if (h.fx === 'canopy') { dust(e.x, e.z, 90, 6, 'f0e4c8'); ring(e.x, e.z, 9, 'f0e4c8', 0.6, 0.6); }
      else if (h.fx === 'column') { for (let d = 1; d < e.len; d += 3) fx.burst({ x: e.x, y: 0.4, z: e.z + d, n: 4, color: R() < 0.5 ? 'fffaea' : 'c8a040', speed: 4, up: 3, size: 2, life: 0.6, grav: 9, e: 0.1 }); }
      else if (h.fx === 'stamp' || h.fx === 'fine') { stamps.push({ x: e.x, z: e.z, t: 0, r: e.r }); if (stamps.length > 5) stamps.shift(); dust(e.x, e.z, 40, e.r * 0.8, 'c8c0b0'); lights.flash({ x: e.x, z: e.z, r: e.r * 2, color: 'ff6c7c', i: 1.2, life: 0.3 }); }
    },
  };
  function foe() {}
  function update(dt) {
    const sim = getSim(), S = sim.state, b = S.boss, now = S.time, P = S.player; grade *= Math.exp(-dt * 3); for (const p of pool) p.on = false;
    // shadows: rim lights, and the spotlit one swaps to its gold rim
    if (spot) { spot.t += dt; if (spot.t > spot.dur) spot = null; }
    let si = 0;
    for (const v of views.values()) {
      if (v.e.kind !== 'nshadow' || v.e.dead) continue; const lit = !!spot && spot.id === v.e.id; if (lit !== !!v.lit) { v.lit = lit; v.a.setPart('p', lit ? 'rn.shadowLit' : 'rn.shadow'); }
      if (si >= shLights.length && shLights.length < 7) shLights.push(lights.add({ x: 0, z: 0, r: 3, color: 'a060ff', i: 0, flicker: 0.15 }));
      if (si < shLights.length) lights.set(shLights[si++], { x: v.x, z: v.z, i: 0.55 });
      if (R() < dt * 3) fx.burst({ x: v.x + (R() - 0.5) * 2, y: 0.2, z: v.z + (R() - 0.5) * 2, n: 1, color: '8c3cff', speed: 0.2, up: 0.8, size: 2, life: 0.8, grav: -0.5, e: 0.6 });
      if (lit && b) { over.bolt(b.x, b.z, v.x, v.z, 'ffe080', { jag: 0, w: 5, life: 0.05, y0: 13, y1: 0.4 }); over.shape({ shape: 'circle', x: v.x, z: v.z, yaw: 0, r: 2.2 }, 0, STYLE.friend, 'ffe080', 0.6); }
    }
    for (; si < shLights.length; si++) lights.set(shLights[si], { i: 0 });
    const realSh = spot && S.foes.find((q) => q.id === spot.id); if (realSh) { if (spotL < 0) spotL = lights.add({ x: realSh.x, z: realSh.z, r: 5, color: 'ffe0a0', i: 1.6, flicker: 0.05 }); lights.set(spotL, { x: realSh.x, z: realSh.z, i: 1.6 }); } else if (spotL >= 0) { lights.remove(spotL); spotL = -1; }
    for (const h of S.hazards) {
      if (h.off) continue; const age = h.t - h.wind;
      if (h.fx === 'hoop' && h.fired) { put('rd.hoop', h.x, 0, h.z, Math.atan2(h.vx, h.vz) + Math.PI / 2, 1.3, 0, now * 9 * Math.sign(h.vx || 1)); if (R() < dt * 30) fx.burst({ x: h.x, y: 1 + R() * 2, z: h.z, n: 2, color: R() < 0.5 ? 'ffd060' : 'ff7a2c', speed: 1, up: 2, size: 2, life: 0.5, grav: -1, e: 1 }); }
      else if (h.fx === 'track' && !h.fired) { const k = clamp(h.t / h.wind, 0, 1); for (let d = (now * 6) % 3; d < h.len; d += 3) { const x = h.x + Math.sin(h.yaw) * d, z = h.z + Math.cos(h.yaw) * d; over.shape({ shape: 'cone', x, z, yaw: h.yaw, r: 0.9, arc: 1.2 }, 0, STYLE.shock, 'ffb040', 0.4 + 0.5 * k); } }
      else if (h.fx === 'column' && !h.fired) { const k = clamp(h.t / h.wind, 0, 1); if (k > 0.35) { const y = 16 * (1 - ((k - 0.35) / 0.65) ** 2); for (let d = 1.5; d < h.len; d += 4.2) put('rd.column', h.x, y, h.z + d, (h.id + d) * 0.3 % 0.4 - 0.2, 0.95); } }
      else if (h.fx === 'column' && age < 0.5) { for (let d = 1.5; d < h.len; d += 4.2) put('rd.column', h.x, -age * 10, h.z + d, 0, 0.95, 0.4 * age, 0.3 * age); }
      else if ((h.fx === 'stamp' || h.fx === 'fine') && !h.fired) { const k = clamp(h.t / h.wind, 0, 1); put('rd.stamp', h.x, 12 * (1 - k * k), h.z, 0, h.r / 3.2 * (h.fx === 'fine' ? 0.8 : 1)); }
      else if ((h.fx === 'stamp' || h.fx === 'fine') && age < 0.35) put('rd.stamp', h.x, age * 8, h.z, 0, h.r / 3.2 * (h.fx === 'fine' ? 0.8 : 1));
      else if (h.fx === 'shred' && h.fired) {
        over.shape(h, 0, STYLE.danger, 'ff3c48', 0.9); const s = Math.sin(h.yaw), c = Math.cos(h.yaw);
        for (let d = (now * 9) % 0.8; d < h.len; d += 0.8) { const x = h.x + s * d, z = h.z + c * d; over.bolt(x - c * 0.6, z + s * 0.6, x + c * 0.6 + s * 0.4, z - s * 0.6 + c * 0.4, 'e8f0ff', { jag: 0, w: 1, life: 0.05, y0: 0.9, y1: 0.2 }); }
        if (R() < dt * 30) fx.burst({ x: h.x + s * R() * h.len, y: 0.5, z: h.z, n: 2, color: R() < 0.5 ? 'fffaea' : 'ffe27a', speed: 4, up: 3, size: 1, life: 0.4, grav: 8, e: 0.6 });
      } else if (h.fx === 'shred' && !h.fired) { const k = clamp(h.t / h.wind, 0, 1), dir = Math.sign(h.vz || 1); over.shape({ shape: 'line', x: h.x, z: h.z + dir * 1.2, yaw: h.yaw, len: h.len, w: 0.5 }, 0, STYLE.shock, Math.floor(now * 10) % 2 ? 'ffffff' : 'ff3c48', 0.5 + 0.5 * k); }
    }
    // the gap in each shredder wall, lit gold
    for (const h of S.hazards) if (h.fx === 'shred' && !h.off && h.x > -60) { const g = S.hazards.find((q) => q !== h && q.fx === 'shred' && !q.off && Math.abs(q.z - h.z) < 0.01 && q.x > h.x); if (g) { const x0 = h.x + h.len, x1 = g.x; over.shape({ shape: 'line', x: x0, z: h.z, yaw: Math.PI / 2, len: x1 - x0, w: 2.4 }, 0, STYLE.friend, 'ffe27a', 1); over.shape({ shape: 'ring', x: (x0 + x1) / 2, z: h.z, yaw: 0, r: 1.3 + 0.15 * Math.sin(now * 10), w: 0.3 }, 0, STYLE.shock, 'fff2a0', 1); } }
    for (let i = tents.length - 1; i >= 0; i--) { const q = tents[i]; q.t += dt; const k = clamp(q.t / q.wind, 0, 1), after = q.t - q.wind; if (after > 2.8) { tents.splice(i, 1); continue; }
      if (k < 1) { if (k > 0.25) put('rd.tent', q.x, 14 * (1 - ((k - 0.25) / 0.75) ** 2), q.z, 0, 1); over.shape({ shape: 'circle', x: q.x, z: q.z, yaw: 0, r: 1.8 }, 0, STYLE.friend, 'ffe9a0', 0.8 + 0.2 * Math.sin(now * 12)); }
      else put('rd.tent', q.x, -Math.min(1.4, after * 0.6), q.z, 0, 1 + after * 0.03); }
    if (mirrorsAt) { mirrorsAt.t += dt; if (mirrorsAt.out !== undefined && (mirrorsAt.out += dt) > 0.8) mirrorsAt = null; else for (const m of mirrorsAt.at) { const k = mirrorsAt.out !== undefined ? 1 - mirrorsAt.out / 0.8 : clamp(mirrorsAt.t / 0.5, 0, 1); put('rd.mirror', m.x, -7 * (1 - k), m.z, Math.atan2(P.x - m.x, P.z - m.z), 1.2); } }
    if (car) { car.t += dt; if (car.t > 2.2) car = null; else put('rd.car', car.x, car.t < 0.3 ? -2 + car.t * 6.6 : 0, car.z, Math.sin(now * 20) * 0.1, 1.1); }
    for (let i = stamps.length - 1; i >= 0; i--) { const q = stamps[i]; q.t += dt; if (q.t > 2.2) { stamps.splice(i, 1); continue; } put('rd.ink', q.x, 0.02, q.z, 0, q.r / 3.2 * (1 - Math.max(0, q.t - 1.6) / 0.6)); }
    for (const p of S.pickups) if (p.ice && !p.off && !p.pull) { const left = 1 - p.t / p.ice; put('rd.ice', p.x, 0, p.z, p.id, 1); over.bar(p.x, 1.6, p.z, 14, left, left < 0.3 ? 'ff5a68' : 'a8e0ff'); }
    if (S.invert > 0) { const a = now * 3; over.shape({ shape: 'ring', x: P.x, z: P.z, yaw: 0, r: 2.2, w: 0.45 }, 0, STYLE.shock, 'ff4fd8', 1); for (const k of [0, Math.PI * 2 / 3, Math.PI * 4 / 3]) over.shape({ shape: 'cone', x: P.x + Math.sin(a + k) * 2.2, z: P.z + Math.cos(a + k) * 2.2, yaw: a + k + Math.PI / 2, r: 1, arc: 1 }, 0, STYLE.shock, 'ff4fd8', 1); if (R() < dt * 6) over.number(P.x, 3, P.z, Math.ceil(S.invert), 'ff4fd8', 2); }
    if (adjust) { adjust.t += dt; const k = adjust.t / 0.7; over.shape({ shape: 'ring', x: P.x, z: P.z, yaw: 0, r: 1.2 + (adjust.n - k) * 0.8, w: 0.2 }, 0, STYLE.shock, 'ff7cc8', 0.8); }
    if (b?.kind === 'lt9' && R() < dt * 3) fx.burst({ x: b.x + (R() - 0.5) * 6, y: 3 + R() * 8, z: b.z, n: 1, color: 'fffaea', speed: 0.5, up: 0.4, size: 2, life: 1.4, grav: 0.6, e: 0.1 });
    if (b?.kind === 'lt8' && b.act !== 'dying' && R() < dt * 4) fx.burst({ x: b.x + (R() - 0.5) * 3, y: 9 + R() * 3, z: b.z, n: 1, color: ['ffe080', 'ff5a68', 'ffffff'][(R() * 3) | 0], speed: 0.5, up: 1, size: 1, life: 0.9, grav: 1, e: 1 });
    for (const p of pool) if (!p.on) p.a.hide();
    return grade * (invOn ? 1 : 0.5);
  }
  return { ON, foe, update, reset() { spot = null; tents = []; mirrorsAt = null; car = null; adjust = null; stamps = []; invOn = 0; for (const l of shLights) lights.remove(l); shLights = []; if (spotL >= 0) lights.remove(spotL); spotL = -1; for (const p of pool) { p.on = false; p.a.hide(); } } };
}

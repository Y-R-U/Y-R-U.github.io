import { Model } from '../model.js';
import { STYLE } from '../overlay.js';

// What the Dimension 5-7 lieutenants do to the world: rails and expresses, the departure board, carriages; slag pools,
// belts, the crane hook, moulds and molten channels; threads, pins, gurneys and the stained-glass beam. Owns no rules.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), R = Math.random;
const rig = { slots: { p: { at: [0, 0, 0] } }, animate(J, s) { J.p.ry = s.ry; J.p.rx = 0; } };
const GLASS = ['ff3c48', '3c7cff', 'ffd040', '48d878', 'b048ff'];
export function createLtViewB({ fx, lights, over, ring, dust, shake, getSim, big, views }) {
  const M = (fn) => { const m = new Model({ full: true, core: '1c1810' }); fn(m); return m; };
  big.definePart('lb.pin', M((m) => { m.box(-2, 0, -2, 4, 40, 4, { c: 'c8d0d8', topC: 'ffffff' }).box(-4, 38, -4, 8, 8, 8, { c: 'c82c3c', topC: 'ff5a68', e: 0.5 }).box(-6, 0, -6, 12, 2, 12, { c: '3c2c34' }); }));
  big.definePart('lb.press', M((m) => { m.box(-20, 0, -16, 40, 10, 32, { c: '4c4038', topC: '6c5c50' }).box(-6, 10, -6, 12, 70, 12, { c: '3c3430', topC: '5c524c' }).box(-22, 0, 16, 44, 4, 1, { c: 'ffb040', e: 0.6 }); }));
  const pool = [], used = [], st = { x: 0, y: 0, z: 0, yaw: 0, tilt: 0.1, ry: 0, smooth: true, scale: 1, flash: 0, burnt: 0 };
  const put = (part, x, y, z, ry = 0, sc = 1) => { let a = pool.find((q) => !q.on && q.part === part); if (!a) { if (pool.length > 40) return; a = { part, a: big.spawn({ rig, parts: { p: part } }) }; pool.push(a); } a.on = true; used.push(a); st.x = x; st.y = y; st.z = z; st.ry = ry; st.scale = sc; a.a.pose(st); };
  let board = null, count = -1, melt = null, tether = null, beamL = -1, grade = 0, glows = [];
  const B = () => getSim().state.boss;
  const streak = (x0, z0, x1, z1, c, w = 4) => { over.bolt(x0, z0, x1, z1, c, { jag: 0, w, life: 0.35, y0: 1.2, y1: 1.2 }); over.bolt(x0, z0, x1, z1, 'ffffff', { jag: 0, w: 1, life: 0.2, y0: 1.4, y1: 1.4 }); };
  const ON = {
    rail(e) { ring(e.x, e.z, 4, 'a8e0ff', 0.5, 0.3); },
    board(e) { board = e.on ? { ...e, t: 0 } : null; if (!e.on) count = -1; },
    countdown(e) { count = e.n; const b = B(); if (b) over.number(b.x, b.h * 0.8, b.z + 2, '00:0' + e.n, e.n ? 'ffb060' : 'ffffff', 3); if (b) ring(b.x, b.z, 5 + (5 - e.n), e.n ? 'ffb060' : 'ffffff', 0.4, 0.6); if (!e.n) { shake(0.9); grade = 0.4; } },
    uncouple(e) { shake(0.5); dust(e.x, e.z, 40, 3, 'c8dcf0'); },
    whistle(e) { for (let i = 0; i < 26; i++) { const a = e.yaw + (R() - 0.5) * 1.2, d = 2 + R() * 8; fx.burst({ x: e.x + Math.sin(a) * d, y: 1 + R() * 3, z: e.z + Math.cos(a) * d, n: 2, color: R() < 0.5 ? 'e8f8ff' : 'a8e0ff', speed: 3, up: 1, size: 2, life: 0.9, grav: 1, e: 0.4 }); } lights.flash({ x: e.x, z: e.z, r: 10, color: 'a8e0ff', i: 0.9, life: 0.5 }); },
    pour(e) { lights.flash({ x: e.x + Math.sin(e.yaw) * 6, z: e.z + Math.cos(e.yaw) * 6, r: 12, color: 'ff8a2c', i: 1.4, life: 0.6 }); },
    belt(e) { if (e.on) ring(e.x, e.z, 3, 'ffb040', 0.4); },
    melt(e) { melt = { x: e.x, z: e.z, to: e.to, t: 0 }; shake(0.6); fx.burst({ x: e.x, y: 2, z: e.z, n: 40, color: 'ff8a2c', speed: 5, up: 6, size: 2, life: 0.9, grav: 10, e: 0.9 }); },
    reform(e) { melt = null; shake(1); ring(e.x, e.z, 6, e.n ? 'ff8a2c' : 'ffffff', 0.7, 0.2); fx.burst({ x: e.x, y: 1, z: e.z, n: 60, color: 'ffb040', speed: 7, up: 8, size: 2, life: 1, grav: 12, e: 0.9 }); lights.flash({ x: e.x, z: e.z, r: 14, color: 'ff9a3c', i: 2, life: 0.7 }); },
    tether(e) { tether = e.on ? { x: e.x, z: e.z, len: e.len, t: 0 } : null; ring(e.x, e.z, e.on ? 3 : 1.5, 'ff5a68', 0.4, 0.2); },
    beam(e) { if (e.on) lights.flash({ x: e.x, z: e.z, r: 10, color: 'fff0e0', i: 1.4, life: 0.5 }); },
    unstitch(e) { shake(0.5); fx.burst({ x: e.x, y: 7, z: e.z, n: 30, color: 'ff5a68', speed: 5, up: 4, size: 1, life: 0.8, grav: 6, e: 0.6 }); },
    suture(e) { const b = B(); if (b) fx.burst({ x: b.x, y: 6, z: b.z + 1, n: 6, color: 'ff8c9c', speed: 1, up: 1.5, size: 1, life: 0.6, grav: -1, e: 0.9 }); },
    gurney(e) { for (const p of e.at) dust(p.x, p.z, 12, 1.2, 'e8e0d0'); },
    land(e) {
      if (e.team !== 'foe') return; const h = getSim().state.hazards.find((q) => q.id === e.id); if (!h) return;
      if (h.fx === 'express' || h.fx === 'rail') { const x1 = e.x + Math.sin(e.yaw) * e.len, z1 = e.z + Math.cos(e.yaw) * e.len, cs = Math.cos(e.yaw), sn = Math.sin(e.yaw); for (const o of e.w > 5 ? [-e.w * 0.32, 0, e.w * 0.32] : [0]) streak(e.x + cs * o, e.z - sn * o, x1 + cs * o, z1 - sn * o, h.fx === 'express' ? 'a8e0ff' : 'ffd890', h.fx === 'express' ? 7 : 4); if (e.w > 5) { lights.flash({ x: (e.x + x1) / 2, z: (e.z + z1) / 2, r: 14, color: 'c8ecff', i: 1.6, life: 0.4 }); for (let i = 0; i < 10; i++) fx.burst({ x: e.x + cs * (R() - 0.5) * e.w, y: 1, z: e.z + R() * e.len, n: 4, color: 'e8f8ff', speed: 6, up: 2, size: 2, life: 0.6, grav: 4, e: 0.5 }); } for (let i = 0; i <= 6; i++) { const k = i / 6; fx.burst({ x: e.x + (x1 - e.x) * k, y: 0.4, z: e.z + (z1 - e.z) * k, n: 4, color: R() < 0.5 ? 'e8f8ff' : 'ffd890', speed: 3, up: 3, size: 2, life: 0.5, grav: 8, e: 0.6 }); } }
      else if (h.fx === 'pour') { for (let i = 1; i <= 7; i++) { const d = e.len * i / 7; fx.burst({ x: e.x + Math.sin(e.yaw) * d, y: 0.3, z: e.z + Math.cos(e.yaw) * d, n: 6, color: R() < 0.5 ? 'ffd070' : 'ff7a1c', speed: 2.5, up: 4, size: 2, life: 0.6, grav: 10, e: 1 }); } }
      else if (h.fx === 'press' || h.fx === 'hook') { dust(e.x, e.z, 30, 1.6, h.fx === 'press' ? '8c7060' : 'a89080'); fx.burst({ x: e.x, y: 0.4, z: e.z, n: 12, color: 'ffb040', speed: 5, up: 3, size: 1, life: 0.4, grav: 6, e: 1 }); }
      else if (h.fx === 'leg') { fx.burst({ x: e.x, y: 0.3, z: e.z, n: 16, color: 'd8f0ff', speed: 4, up: 4, size: 2, life: 0.5, grav: 10, e: 0.3 }); }
      else if (h.fx === 'thread' || h.fx === 'pin') { for (const a of h.shape === 'cross' ? [0, 1.571, 3.142, 4.712] : []) over.bolt(e.x, e.z, e.x + Math.sin(a + e.yaw) * e.len, e.z + Math.cos(a + e.yaw) * e.len, 'ff5a68', { jag: 0.15, w: 2, life: 0.3, y0: 0.3, y1: 0.3 }); }
    },
  };
  function foe(v, e) {
    if (e.kind !== 'lt7' || !v.b.borrowed) return; const out = (e.mending || 0) > 0;
    if (out !== !!v.out) { v.out = out; for (const s of v.b.borrowed) if (!v.lost?.has(s)) v.a.setPart(s, out ? null : v.b.parts[s]); }
  }
  function update(dt) {
    const sim = getSim(), S = sim.state, a = sim.W.zd.arena, b = S.boss, now = S.time; grade *= Math.exp(-dt * 3); used.length = 0; for (const p of pool) p.on = false;
    let gl = 0;
    for (const h of S.hazards) {
      if (h.off) continue; const age = h.t - h.wind;
      if ((h.fx === 'rail' || h.fx === 'express') && !h.fired) {
        const k = clamp(h.t / h.wind, 0, 1), s = Math.sin(h.yaw), c = Math.cos(h.yaw), q = { x: 0, z: 0, yaw: h.yaw, shape: 'line', len: h.len, w: 0.22 };
        for (const o of [-0.75, 0.75]) { q.x = h.x + c * o; q.z = h.z - s * o; over.shape(q, 0, STYLE.shock, k > 0.6 && Math.floor(now * 12) % 2 ? 'ffffff' : 'a8e0ff', 0.5 + 0.5 * k); }
        if (h.fx === 'express' && k > 0.5 && R() < dt * 20) { const d = R() * h.len; fx.burst({ x: h.x + s * d, y: 0.2, z: h.z + c * d, n: 1, color: 'a8e0ff', speed: 0.3, up: 1, size: 1, life: 0.4, grav: 0, e: 1 }); }
      } else if (h.fx === 'slag' && h.fired) {
        const k = clamp(age / 0.3, 0, 1) * clamp((h.live - age) / 1.2, 0, 1); over.shape(h, 0, STYLE.pool, '3c1c10', 0.85 * k); over.shape({ shape: 'circle', x: h.x, z: h.z, yaw: 0, r: h.r * 0.7 }, 0, STYLE.pool, 'ff7a1c', k); over.shape({ shape: 'ring', x: h.x, z: h.z, yaw: 0, r: h.r * 0.85, w: 0.25 }, 0, STYLE.shock, 'ffd070', 0.6 * k);
        if (R() < dt * 2) fx.burst({ x: h.x + (R() - 0.5) * h.r, y: 0.1, z: h.z + (R() - 0.5) * h.r, n: 1, color: 'ffb040', speed: 0.2, up: 1.4, size: 1, life: 0.5, grav: -1, e: 1 }); gl++;
      } else if (h.fx === 'belt' && (h.fired || h.t > 0)) {
        const k = h.fired ? 1 : clamp(h.t / h.wind, 0, 1), s = Math.sin(h.yaw), c = Math.cos(h.yaw); over.shape(h, 0, STYLE.pool, '2c2420', 0.7 * k);
        const off = (now * 5.2) % 1.6; for (let d = off; d < h.len; d += 1.6) for (const o of [-0.7, 0.7]) { const x = h.x + s * d + c * o, z = h.z + c * d - s * o; over.shape({ shape: 'cone', x, z, yaw: h.yaw + Math.PI, r: 0.8, arc: 1.4 }, 0, STYLE.shock, 'ffb040', 0.55 * k); }
      } else if (h.fx === 'press' && !h.fired) put('lb.press', h.x, 7 * (1 - clamp(h.t / h.wind, 0, 1) ** 2), h.z, 0, 1);
      else if (h.fx === 'press' && age < 0.4) put('lb.press', h.x, age * 6, h.z, 0, 1);
      else if (h.fx === 'hook' && !h.fired) put('fc.crane', h.x, 10 * (1 - clamp(h.t / h.wind, 0, 1) ** 2), h.z, h.id, 1);
      else if (h.fx === 'hook' && age < 0.7) put('fc.crane', h.x, 0, h.z, h.id, 1);
      else if (h.fx === 'pin') put('lb.pin', h.x, h.fired ? 0 : 6 * (1 - clamp(h.t / h.wind, 0, 1)), h.z, 0, 1);
      else if (h.fx === 'gurney' && (!h.fired || age < 1.5)) put('ss.gurney', h.x, 0, h.z, h.id * 1.3, 1);
      else if (h.fx === 'beam' && h.fired) {
        const s = Math.sin(h.yaw), c = Math.cos(h.yaw), n = 5; for (let i = 0; i < n; i++) { const d0 = h.len * i / n, d1 = h.len * (i + 1) / n; over.bolt(h.x + s * d0, h.z + c * d0, h.x + s * d1, h.z + c * d1, GLASS[(i + Math.floor(now * 6)) % 5], { jag: 0, w: 9, life: 0.05, y0: 7.5 - 7 * Math.sqrt(i / n), y1: 7.5 - 7 * Math.sqrt((i + 1) / n) }); }
        over.shape(h, 0, STYLE.pool, 'fff0d8', 0.55); over.bolt(h.x, h.z, h.x + s * h.len, h.z + c * h.len, 'ffffff', { jag: 0, w: 3, life: 0.05, y0: 7.5, y1: 0.4 });
        if (beamL < 0) beamL = lights.add({ x: h.x, z: h.z, r: 9, color: 'ffe8d0', i: 1.6, flicker: 0.05 }); lights.set(beamL, { x: h.x + s * h.len * 0.6, z: h.z + c * h.len * 0.6 });
        if (R() < dt * 30) { const d = R() * h.len; fx.burst({ x: h.x + s * d, y: 0.3, z: h.z + c * d, n: 2, color: GLASS[(R() * 5) | 0], speed: 1, up: 2, size: 1, life: 0.5, grav: 0, e: 1 }); }
      }
    }
    if (!S.hazards.some((h) => h.fx === 'beam' && h.fired && !h.off) && beamL >= 0) { lights.remove(beamL); beamL = -1; }
    for (const p of pool) if (!p.on) p.a.hide();
    while (glows.length < Math.min(6, gl)) glows.push(lights.add({ x: 0, z: 0, r: 3.5, color: 'ff7a1c', i: 0, flicker: 0.25 }));
    let gi = 0; for (const h of S.hazards) if (h.fx === 'slag' && h.fired && !h.off && gi < glows.length) lights.set(glows[gi++], { x: h.x, z: h.z, i: 0.8 }); for (; gi < glows.length; gi++) lights.set(glows[gi], { i: 0 });
    if (board && b) { board.t += dt; const blink = Math.floor(now * 4) % 2; over.shape({ shape: 'line', x: board.x0 + board.w * (board.lane + 0.5), z: a.z0, yaw: 0, len: a.z1 - a.z0, w: board.w - 1.2 }, 0, STYLE.friend, 'ffe9a0', 0.55 + 0.3 * blink); for (let i = 0; i < board.lanes; i++) if (i !== board.lane) over.shape({ shape: 'line', x: board.x0 + board.w * (i + 0.5), z: a.z0 - 2, yaw: 0, len: a.z1 - a.z0 + 4, w: 0.3 }, 0, STYLE.shock, blink ? 'ff5a3c' : 'ffb060', 0.8); }
    if (melt) { melt.t += dt; for (const m of melt.to) { const e = S.foes.find((q) => q.id === m.id); if (!e || e.dead) continue; const k = clamp(melt.t / 0.8, 0, 1); over.bolt(melt.x, melt.z, melt.x + (e.x - melt.x) * k, melt.z + (e.z - melt.z) * k, 'e0601c', { jag: 0.25, w: 3, life: 0.05, y0: 0.2, y1: 0.2 }); over.bar(e.x, 2.2, e.z, 24, e.hp / e.maxHp, 'ffb040'); if (R() < dt * 8) fx.burst({ x: e.x, y: 1.2, z: e.z, n: 2, color: 'ffb040', speed: 0.5, up: 2, size: 1, life: 0.5, grav: -1, e: 1 }); } }
    if (tether) { const P = S.player, d = Math.hypot(P.x - tether.x, P.z - tether.z), taut = d > tether.len; over.bolt(tether.x, tether.z, P.x, P.z, taut ? 'ff3c48' : 'ff8c9c', { jag: taut ? 0 : 0.35, w: taut ? 3 : 2, life: 0.05, y0: 2.4, y1: 1 }); over.shape({ shape: 'ring', x: tether.x, z: tether.z, yaw: 0, r: tether.len, w: 0.15 }, 0, STYLE.shock, 'ff5a68', 0.5); put('lb.pin', tether.x, 0, tether.z, 0, 1.2); }
    if (b?.kind === 'lt7') for (const e of S.foes) if (e.suture === b && !e.dead && e.hp > 0) { over.bolt(b.x, b.z, e.x, e.z, 'ff5a68', { jag: 0.2, w: 2, life: 0.05, y0: 7, y1: 1.2 }); if (R() < dt * 4) fx.burst({ x: e.x, y: 1.4, z: e.z, n: 2, color: 'ff8c9c', speed: 0.4, up: 1.5, size: 1, life: 0.5, grav: -1, e: 0.9 }); }
    if (b?.kind === 'lt6' && b.melt) { if (R() < dt * 12) fx.burst({ x: b.x + (R() - 0.5) * 3, y: 0.2, z: b.z + (R() - 0.5) * 2, n: 2, color: 'ff8a2c', speed: 1, up: 2, size: 2, life: 0.6, grav: 3, e: 1 }); over.shape({ shape: 'circle', x: b.x, z: b.z, yaw: 0, r: 2.6 }, 0, STYLE.pool, 'ff7a1c', 0.9); }
    if (b?.kind === 'lt5' && b.lift && R() < dt * 40) fx.burst({ x: b.x + (R() - 0.5) * 3, y: 0.2, z: b.z + (R() - 0.5) * 3, n: 2, color: R() < 0.5 ? 'ffd890' : 'e8f8ff', speed: 4, up: 3, size: 1, life: 0.4, grav: 8, e: 1 });
    return grade;
  }
  return { ON, foe, update, reset() { board = null; count = -1; melt = null; tether = null; if (beamL >= 0) lights.remove(beamL); beamL = -1; for (const g of glows) lights.remove(g); glows = []; for (const p of pool) { p.on = false; p.a.hide(); } } };
}

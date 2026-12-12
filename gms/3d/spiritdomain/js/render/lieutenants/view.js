import { Model } from '../model.js';
import { STYLE } from '../overlay.js';

// What the Dimension 2-4 lieutenants do to the world around them: the tide, the current, the strobe and the beat, the
// bass drop, thorn walls, drowned hands and grafts. Called by combatview; owns no rules.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rig = { slots: { p: { at: [0, 0, 0] } }, animate(J, s) { J.p.ry = s.ry; J.p.rx = s.rx || 0; } };
export function createLtView({ fx, lights, over, ring, dust, shake, getSim, big, views }) {
  const R = Math.random, M = (fn) => { const m = new Model({ full: true, core: '2c2418' }); fn(m); return m; };
  big.definePart('lt.spike', M((m) => { m.box(-3, 0, -3, 6, 22, 6, { c: '4c3828', topC: '6c5438' }).box(-7, 0, -2, 4, 12, 4, { c: '5c4430', topC: '7c6040' }).box(3, 0, -1, 4, 15, 4, { c: '3c2c20', topC: '6c5438' }).box(-1, 21, -1, 2, 6, 2, { c: 'd8c8a0' }).box(-6, 11, 1, 3, 3, 3, { c: 'b8ff5c', e: 0.8 }).box(4, 14, -2, 3, 2, 3, { c: 'd8c8a0' }); }));
  big.definePart('lt.hand', M((m) => { m.box(-5, 0, -4, 10, 16, 8, { c: '34544c', topC: '4c7066' }); for (let i = 0; i < 4; i++) m.box(-5 + i * 2.7, 16, -1, 2, 8 + (i % 2) * 2, 3, { c: '5c8c80', topC: '8cbcb0' }); m.box(-8, 10, -1, 3, 6, 3, { c: '5c8c80' }); m.box(-6, 0, -6, 12, 1, 12, { c: '6cd8c8', topC: '8cfff0', e: 0.5 }); }));
  const pool = [], used = [], st = { x: 0, y: 0, z: 0, yaw: 0, tilt: 0.1, ry: 0, rx: 0, smooth: true, scale: 1, flash: 0, burnt: 0 };
  const put = (part, x, y, z, ry, sc) => { let a = pool.find((q) => !q.on && q.part === part); if (!a) { if (pool.length > 90) return; a = { part, a: big.spawn({ rig, parts: { p: part } }) }; pool.push(a); } a.on = true; used.push(a); st.x = x; st.y = y; st.z = z; st.ry = ry; st.scale = sc; a.a.pose(st); };
  const glow = new Map(); let flood = null, tideOn = 0, current = null, strobe = 0, flashK = 0, riser = null, beatHit = 0, grade = 0;
  const blobs = [];
  const B = () => getSim().state.boss;
  const ON = {
    tide(e) { if (e.on) { flood = { t: 0, wind: e.wind, islands: e.islands, x: e.x, z: e.z }; tideOn = 1; for (const s of e.islands) ring(s.x, s.z, s.r, 'ffe9a0', 0.6, 0.2); } else { tideOn = 0; if (flood) flood.out = 0; } },
    flood(e) { shake(0.6); const a = getSim().W.zd.arena; for (let i = 0; i < 14; i++) fx.burst({ x: a.x0 + R() * (a.x1 - a.x0), y: 0.2, z: a.z0 + R() * (a.z1 - a.z0), n: 6, color: i & 1 ? '8cfff0' : '3c9cb0', speed: 3, up: 5, size: 2, life: 0.7, grav: 9, e: 0.3 }); lights.flash({ x: e.x, z: e.z, r: 22, color: '5cd0c8', i: 1.2, life: 0.8 }); },
    splash(e) { ring(e.x, e.z, e.r * 1.2, '8cfff0', 0.5, 0.3); ring(e.x, e.z, e.r * 0.6, 'ffffff', 0.3, 0.2); dust(e.x, e.z, 60, e.r * 0.8, '5cb0b0'); fx.burst({ x: e.x, y: 0.3, z: e.z, n: 40, color: '8cfff0', speed: 6, up: 7, size: 2, life: 0.8, grav: 12, e: 0.4 }); shake(0.8); },
    current(e) { current = e.on ? { x: e.x, z: e.z } : null; },
    beat(e) { beatHit = 1; if (strobe) flashK = 1; const b = B(); if (b && !strobe && e.bar) ring(b.x, b.z, b.r + 1.2, 'ff4fd8', 0.3, 0.6); },
    strobe(e) { strobe = e.on ? 1 : 0; if (!e.on) { flashK = 0; ring(e.x, e.z, 5, 'ff4fd8', 0.5, 0.1); } },
    riser(e) { riser = { x: e.x, z: e.z, t: 0, dur: e.dur }; },
    bassDrop(e) { riser = null; shake(1.1); for (const [r, c, l] of [[22, 'ff4fd8', 1], [15, 'a8f8ff', 0.8], [9, 'ffffff', 0.5]]) ring(e.x, e.z, r, c, l, 0.15); lights.flash({ x: e.x, z: e.z, r: 24, color: 'ff6ce0', i: 1.5, life: 0.5 }); dust(e.x, e.z, 120, 7, '8c6ca8'); grade = 0.45; },
    graftCall(e) { ring(e.x, e.z, 5, 'c8ff6c', 0.6, 0.9); },
    graft(e) { blobs.push({ x: e.x, z: e.z, x1: e.bx, z1: e.bz, t: 0 }); ring(e.x, e.z, 1.4, 'b070ff', 0.4, 0.3); },
    land(e) {
      if (e.team !== 'foe') return; const h = getSim().state.hazards.find((q) => q.id === e.id); if (!h) return;
      if (h.fx === 'hose') { for (let i = 1; i < 6; i++) { const k = i / 5; fx.burst({ x: e.x + Math.sin(e.yaw) * e.len * k, y: 0.6, z: e.z + Math.cos(e.yaw) * e.len * k, n: 4, color: '8cfff0', speed: 2.5, up: 2.5, size: 2, life: 0.45, grav: 8, e: 0.4 }); } }
      else if (h.fx === 'laser') over.bolt(e.x, e.z, e.x + Math.sin(e.yaw) * e.len, e.z + Math.cos(e.yaw) * e.len, 'ff6ce0', { jag: 0, w: 3, life: 0.16, y0: 0.4, y1: 0.4 });
      else if (h.fx === 'scratch') { over.bolt(e.x, e.z, e.x + Math.sin(e.yaw) * e.len, e.z + Math.cos(e.yaw) * e.len, 'a8f8ff', { jag: 0.5, w: 2, life: 0.18, y0: 0.3, y1: 0.3 }); }
      else if (h.fx === 'drop') return;
      else if (h.fx === 'shears') fx.slash(e.x, e.z, e.yaw, 0, 'e8f0ff', e.r, e.arc, true);
      if (h.hand) { fx.burst({ x: e.x, y: 0.2, z: e.z, n: 14, color: '8cfff0', speed: 3, up: 5, size: 2, life: 0.6, grav: 10, e: 0.3 }); h.handAt = 0; }
      if (h.fx === 'root' || h.root) { dust(e.x, e.z, 20, 1.4, '6c5438'); if (h.shape === 'line') for (let i = 0; i < 5; i++) dust(e.x + Math.sin(e.yaw) * e.len * i / 4, e.z + Math.cos(e.yaw) * e.len * i / 4, 8, 0.8, '6c5438'); }
    },
  };
  function foe(v, e, dt, now) {
    const b = v.b; if (!b.glow || !e.boss) return;
    let g = glow.get(v.id); if (!g) { g = { id: lights.add({ x: v.x, z: v.z, r: 8, color: b.glow, i: 1, flicker: 0.1 }), tell: -1, grafts: 0, v }; glow.set(v.id, g); }
    const L = e.sc || 1, tellK = e.act === 'move' ? clamp(1 - e.t / (0.9 * L), 0, 1) : e.act === 'intro' && e.t > 2.4 ? 1 : 0, dying = e.act === 'dying';
    let i = dying ? Math.max(0, 1 - e.t / 2) : 1 + 1.8 * tellK; if (b.beat) { i += beatHit * 1.1; }
    lights.set(g.id, { x: v.x, z: v.z + 0.6, r: 7 + tellK * 3 + (e.phase || 0) * 0.5, i: i * (e.kind === 'lt4' ? 0.45 : 0.75) });
    const want = dying ? 0 : tellK > 0.25 || (b.beat && beatHit > 0.55) ? 2 : 1; if (want !== g.tell && b.tell && !v.lost?.has(b.tell)) { g.tell = want; v.a.setPart(b.tell, b.glass[want]); }
    if (b.grafts && (e.grafts || 0) !== g.grafts) { g.grafts = e.grafts || 0; b.grafts.forEach((s, k) => v.a.setPart(s, k < g.grafts ? 'gd.graft' : null)); }
    if (e.kind === 'lt2' && !dying && R() < dt * 6) fx.burst({ x: v.x + (R() - 0.5) * 6, y: 0.1, z: v.z + (R() - 0.2) * 3, n: 1, color: '8cfff0', speed: 0.5, up: 1.2, size: 1, life: 0.6, grav: 2, e: 0.5 });
    if (e.kind === 'lt4' && !dying && R() < dt * 5) fx.burst({ x: v.x + (R() - 0.5) * 5, y: 2 + R() * 6, z: v.z, n: 1, color: R() < 0.5 ? 'd8ff6c' : 'b8e05c', speed: 0.3, up: 0.6, size: 2, life: 1.6, grav: -0.4, e: 0.7 });
    if (e.kind === 'lt3' && !dying && beatHit > 0.95) fx.burst({ x: v.x, y: 5, z: v.z + 1.4, n: 3, color: R() < 0.5 ? 'ff4fd8' : 'a8f8ff', speed: 3, up: 2, size: 1, life: 0.4, grav: 3, e: 1 });
    void now;
  }
  const after = (v, e) => { if (e.hidden && flashK < 0.5) v.a.hide(); };
  function update(dt) {
    const S = getSim().state, a = getSim().W.zd.arena;
    for (const [id, g] of glow) if (!views.has(id) || g.v.e.dead && g.v.e.act !== 'dying') { lights.remove(g.id); glow.delete(id); }
    beatHit = Math.max(0, beatHit - dt * 4.5); flashK = Math.max(0, flashK - dt * 3.2); grade *= Math.exp(-dt * 3);
    if (flood) {
      flood.t += dt; if (!tideOn) flood.out = (flood.out || 0) + dt; const rise = clamp(flood.t / flood.wind, 0, 1), k = tideOn ? rise : 1 - clamp(flood.out / 0.8, 0, 1);
      if (k <= 0 && !tideOn) flood = null; else {
        over.shape({ shape: 'line', x: a.x0 - 3, z: (a.z0 + a.z1) / 2, yaw: Math.PI / 2, len: a.x1 - a.x0 + 6, w: (a.z1 - a.z0 + 6) * (rise < 1 && tideOn ? 0.2 + 0.8 * rise : 1) }, 0.5, STYLE.pool, rise >= 1 || !tideOn ? '1c6c74' : '2c5c70', 0.22 + 0.3 * k);
        if (rise >= 1 && tideOn) for (const q of flood.islands) { over.shape({ shape: 'circle', x: q.x, z: q.z, yaw: 0, r: q.r }, 0, STYLE.friend, 'ffe9a0', 1); over.shape({ shape: 'ring', x: q.x, z: q.z, yaw: 0, r: q.r + 0.2, w: 0.35 }, 0, STYLE.shock, 'fff4c0', 1); }
        if (rise < 1 && tideOn && R() < dt * 30) fx.burst({ x: a.x0 + R() * (a.x1 - a.x0), y: 0.1, z: a.z1 + 1, n: 2, color: '8cfff0', speed: 1, up: 1.5, size: 2, life: 0.5, grav: 4, e: 0.3 });
        if (k > 0.8 && R() < dt * 18) { const x = a.x0 + R() * (a.x1 - a.x0), z = a.z0 + R() * (a.z1 - a.z0); ring(x, z, 0.7, '8cfff0', 0.6, 0.3); }
      }
    }
    if (current && S.boss && R() < dt * 40) { const bb = S.boss, ang = R() * 6.283, d = 6 + R() * 9; fx.burst({ x: bb.x + Math.cos(ang) * d, y: 0.15, z: bb.z + Math.sin(ang) * d, n: 1, color: '8cfff0', speed: 0, up: 0.3, size: 2, life: 0.5, grav: 0, e: 0.3 }); over.bolt(bb.x + Math.cos(ang) * d, bb.z + Math.sin(ang) * d, bb.x + Math.cos(ang) * (d - 2.2), bb.z + Math.sin(ang) * (d - 2.2), '5cd0c8', { jag: 0.3, w: 1, life: 0.25, y0: 0.1, y1: 0.1 }); }
    if (riser) { riser.t += dt; const k = clamp(riser.t / riser.dur, 0, 1); if (R() < dt * (10 + 50 * k)) { const ang = R() * 6.283, d = 9.5 * R(); fx.burst({ x: riser.x + Math.cos(ang) * d, y: 0.1, z: riser.z + Math.sin(ang) * d, n: 1, color: R() < 0.5 ? 'ff4fd8' : 'a8f8ff', speed: 0.2, up: 3 + 6 * k, size: 1, life: 0.5, grav: -2, e: 1 }); } grade = Math.max(grade, 0.25 * k * (0.6 + 0.4 * beatHit)); }
    // strobe: the dark eats the scene and only the flash on the beat shows what is coming
    const g2 = strobe ? -0.7 + flashK * 1.2 : 0;
    used.length = 0; for (const p of pool) p.on = false;
    for (const h of S.hazards) {
      if (h.off || !h.fired) continue; const age = h.t - h.wind;
      if (h.fx === 'root' && h.live > 0) {
        const k = clamp(age / 0.25, 0, 1) * clamp((h.wind + h.live - h.t) / 0.4, 0, 1); over.shape(h, 0, STYLE.pool, '6c4c2c', 0.7);
        const segs = h.shape === 'cross' ? [[0, h.len], [1.571, h.len], [3.142, h.len], [4.712, h.len]] : [[h.yaw, h.len, true]];
        for (const [yaw, len, from] of segs) for (let d = from ? 0.6 : 1.2; d < len; d += 1.5) put('lt.spike', h.x + Math.sin(yaw) * d, -1.6 * (1 - k), h.z + Math.cos(yaw) * d, (h.id * 7 + d * 3) % 6.28, 0.9 + ((h.id + d * 5) % 3) * 0.15);
      } else if (h.root && age < 0.9) put('lt.spike', h.x, -1.6 * Math.max(0, (age - 0.6) / 0.3), h.z, h.id % 6.28, 1.3);
      else if (h.hand && age < 1) put('lt.hand', h.x, age < 0.15 ? -1.4 + age / 0.15 * 1.4 : -1.4 * Math.max(0, (age - 0.6) / 0.4), h.z, h.id % 6.28, 1.6);
    }
    for (const p of pool) if (!p.on) p.a.hide();
    for (let n = blobs.length - 1; n >= 0; n--) { const o = blobs[n]; o.t += dt * 1.8; if (o.t >= 1) { blobs.splice(n, 1); ring(o.x1, o.z1, 2.5, 'b070ff', 0.4, 0.4); continue; } const x = o.x + (o.x1 - o.x) * o.t, z = o.z + (o.z1 - o.z) * o.t; fx.burst({ x, y: 1 + Math.sin(o.t * 3.14) * 4, z, n: 2, color: R() < 0.5 ? '8c5cc0' : 'ff4fd8', speed: 0.5, up: 0.5, size: 2, life: 0.3, grav: 0, e: 0.8 }); }
    return grade + g2;
  }
  return { ON, foe, after, update, get flash() { return flashK > 0.5 || !strobe; }, reset() { for (const g of glow.values()) lights.remove(g.id); glow.clear(); flood = null; current = null; strobe = 0; riser = null; blobs.length = 0; for (const p of pool) { p.on = false; p.a.hide(); } } };
}

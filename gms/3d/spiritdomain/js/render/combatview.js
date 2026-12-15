import { FLAG } from '../config.js';
import { createActors, KIND, TINT } from './chibi.js';
import { BODIES } from './foes.js';
import { landlordBody, FURNITURE } from './landlord.js';
import { createSprites } from './sprites.js';
import { createOverlay, STYLE } from './overlay.js';
import { createBestiaryView } from './bestiary/view.js';
import { FOES } from '../data/foes.js';
import { BOSSES } from '../data/bosses.js';
import { undertowBody } from './lieutenants/undertow.js';
import { flatlineBody } from './lieutenants/flatline.js';
import { gardenerBody } from './lieutenants/gardener.js';
import { createLtView } from './lieutenants/view.js';
import { zerozeroBody } from './lieutenants/zerozero.js';
import { crucibleBody, mouldBody } from './lieutenants/crucible.js';
import { sutureBody } from './lieutenants/suture.js';
import { createLtViewB } from './lieutenants/viewB.js';
import { ringmasterBody, shadowBody } from './lieutenants/ringmaster.js';
import { auditorBody } from './lieutenants/auditor.js';
import { createLtViewD } from './lieutenants/viewD.js';
import { chorochBody } from './lieutenants/choroch.js';
import { createLtViewC } from './lieutenants/viewC.js';
import { heroParts } from './hero.js';
import { REVEAL } from '../data/choroch.js';

// Everything alive or thrown. Reads sim state and events, owns no rules. Anomalies are redrawn at their own frame rate
// (BODIES[b].fps), which is most of why they look wrong; being hit snaps them back to full rate.
const EL = { burn: 'ff9440', chill: '8ae4ff', shock: 'd8a0ff', bleed: 'ff5478', light: 'ffe9a0', steam: 'e8f4ff', spin: 'c8f0ff' };
const GOO = { anomaly: ['8474cc', 'ff4fd8'], swift: ['2c8c98', '8ff4e4'], brute: ['8c5868', 'ff4a3c'], lodger: ['34504e', 'f4ecdc'], stoker: ['5c5878', 'ffa040'], floorplan: ['3c6cd0', 'e4f0ff'], scrap: ['8474cc', '9dff5a'], bailiff: ['4c4070', 'f0c058'], landlord: ['b05a48', 'd8c4a0'] };
const DANGER = 'ff2a50', clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function createCombatView({ pipe, lights, fx, actors, world, cam, sim, opts, debris }) {
  const sprites = createSprites(pipe), over = createOverlay(pipe), bodies = {}, views = new Map(), ghosts = [], flung = [], fires = new Map();
  const big = createActors(pipe, { capacity: 380, verts: 260000, atlas: world.atlas, tex: world.atlasTex, flag: FLAG.LIT });
  for (const k in BODIES) if (BODIES[k].goo) GOO[k] ??= BODIES[k].goo;
  for (const k in FOES) GOO[k] ??= GOO[FOES[k].body];
  for (const k in BODIES) bodies[k] = { ...BODIES[k], wear: BODIES[k].parts(actors), rig: { slots: BODIES[k].slots, animate: BODIES[k].animate } };
  const LL = landlordBody(big), LLPART = { armL: 'll.arm', armR: 'll.arm', browL: 'll.brow', leafR: 'll.leafR', roofL: 'll.rafL', roofR: 'll.rafR', upL: 'll.upLx', upR: 'll.upRx' };
  bodies.landlord = { wear: LL.parts, rig: LL.rig, tilt: LL.tilt, fps: 0, big: true, breaks: LL.breaks, death: LL.death.map(([t, slot]) => [t, slot, LLPART[slot]]), gone: Array.from({ length: 12 }, (_, i) => (i % 3 ? 'fu.bricks' : 'fu.' + FURNITURE[i % 4])), drop: ['b05a48', '8c4438', '3c5c9c', 'd8c4a0', '5c3a38'] };
  for (const [k, f, drop] of [['lt2', undertowBody, ['2c4844', '46695c', 'b08038', '8cfff0', '4c3c30']], ['lt3', flatlineBody, ['1c1824', '34303c', 'e8e0d0', 'ff4fd8', 'a8f8ff']], ['lt4', gardenerBody, ['3c4c2c', '5c4c34', 'e8dcc0', 'd8ff6c', '8cac44']],
    ['lt5', zerozeroBody, ['2c3448', '46546c', 'c8dcf0', 'a8e0ff', 'ffb060']], ['lt6', crucibleBody, ['3c3430', '7c4428', 'ff8a2c', 'ffd070', '2c2420']], ['lt7', sutureBody, ['3c3444', 'e8e0d0', 'c82c3c', 'ffd040', '3c7cff']],
    ['lt8', ringmasterBody, ['b8243c', '1c1420', 'd8a838', 'ffe080', 'e8e0d8']], ['lt9', auditorBody, ['2c3034', '6c7470', 'ece4cc', '9cffb0', 'c83040']]]) { const D = f(big); bodies[k] = { wear: D.parts, rig: D.rig, fps: 0, big: true, drop, ...D }; }
  { const D = chorochBody(big); bodies.lt10 = { wear: D.parts, rig: D.rig, fps: 0, big: true, drop: ['141014', '3c343c', 'b88c30', 'f0d070', 'a87cff'], ...D }; }
  bodies.mimic10 = { wear: { ...heroParts.last }, rig: 'biped', fps: 0, scale: 2.3, mimic: true };
  { const D = mouldBody(big); bodies.mould = { wear: D.parts, rig: D.rig, fps: 0, big: true, ...D }; }
  { const D = shadowBody(big); bodies.nshadow = { wear: D.parts, rig: D.rig, fps: 0, big: true, ...D }; }
  const kids = (b, slot, out = []) => { for (const k in b.rig.slots) if (b.rig.slots[k].parent === slot) { out.push(k); kids(b, k, out); } return out; };
  const drop = (v, slot, rep = null) => { v.a.setPart(slot, rep); (v.lost ??= new Set()).add(slot); if (!rep) for (const k of kids(v.b, slot)) { v.a.setPart(k, null); v.lost.add(k); } };
  const st = { x: 0, y: 0, z: 0, yaw: 0, time: 0, act: '', k: 0, t: 0, speed: 0, seed: 0, seen: false, flash: 0, burnt: 0, scale: 1, tilt: 0.4, move: null, mt: 0, phase: 0, swing: 0, foot: 0, look: 0, wide: 1, tall: 1, smooth: false };
  const tumble = { slots: { p: { at: [0, 0, 0] } }, animate(J, s) { J.p.rx = s.rx; J.p.ry = s.ry; J.p.rz = s.rz; } };
  let now = 0, stamp = 0, calm = 0;
  const near = (x, z) => Math.abs(x - cam.x) < opts.halfW() + 3 && Math.abs(z - cam.z) < opts.halfH() + 4;

  const tintOf = (e) => (e.frozen > 0 ? TINT.frozen : e.st.burn.t > 0 ? TINT.burn : e.st.shock.t > 0 ? TINT.shock : e.st.chill.t > 0 ? TINT.chill : e.st.bleed.t > 0 ? TINT.bleed : 0);
  const make = (e) => {
    const b = bodies[e.body], a = (b.big ? big : actors).spawn({ rig: b.rig, parts: b.wear, scale: b.scale || e.scale }); a.tint = b.big ? 1 : b.mimic ? KIND.anomaly : e.elite ? KIND[e.eliteId] : KIND.anomaly;
    return { id: e.id, b, a, e, next: 0, x: e.x, z: e.z, yaw: e.yaw, stamp: 0, dying: 0, dur: 0.55, y: 0, act: '', crack: 0, burnt: 0, vx: 0, vz: 0, maw: false };
  };
  function pose(v, e, t) {
    st.x = v.x; st.y = v.y; st.z = v.z; st.yaw = v.yaw; st.time = t; st.act = e.act; st.t = e.t; st.k = e.dur ? clamp(e.t / e.dur, 0, 1) : 0; st.speed = e.moved || 0; st.seed = e.seed; st.seen = !!e.seen; st.flash = Math.min(1, e.flash * (e.def?.shell ? 0.35 : 0.9));
    st.burnt = v.b.big ? v.burnt : tintOf(e); st.tilt = v.b.tilt; st.move = e.move || null; st.mt = e.t; st.phase = e.phase || 0; st.swing = e.swing || 0; st.foot = e.foot || 0; st.smooth = !!v.b.big; st.wide = st.tall = 1; st.scale = 1; st.e = e;
    if (e.act === 'spawn' && !v.from) { const k = st.k; st.tall = 0.15 + 0.85 * k; st.wide = 1.5 - 0.5 * k; v.a.dissolve = v.b.big ? v.crack : 0.75 * (1 - k); } else if (!v.dying) v.a.dissolve = v.b.big ? v.crack : v.gd || 0;
    if (v.b.big && e.act === 'intro') { const k = e.t - 0.85; if (k > 0 && k < 0.4) { const q = Math.sin(k / 0.4 * 3.14) * (1 - k / 0.4); st.tall = 1 - 0.28 * q; st.wide = 1 + 0.16 * q; } }
    if (v.b.big) { const p = sim.state.player; st.look = Math.sin(Math.atan2(p.x - e.x, p.z - e.z) - e.yaw); }
    if (e.body === 'lt10') {
      const R = sim.state.reveal, rt = R ? R.t : 99, x = (v.ex ??= {});
      x.seated = e.seated; x.swing = e.swing; x.lift = e.lift; x.peelT = e.peeled ? rt - REVEAL.peel : -1; x.glitch = e.act === 'husk' && rt > REVEAL.glitch[0] && rt < REVEAL.peel + 0.6 ? (Math.floor(t * 9) % 3 ? 0.25 : 1) : 0; st.e = x;
    }
    if (v.b.mimic) { st.action = e.act === 'move' && e.pose === 'idle' ? 'idle' : e.pose || 'idle'; st.t = e.pt || 0; st.dur = e.pdur || 0; st.combo = e.combo || 0; st.shape = e.shape; st.wind = e.pwind; st.phase = e.walk || 0; st.speed = (e.moved || 0) * 1.3; st.scale = 1; st.burnt = e.flash > 0 ? 0 : TINT.shock; }
    v.a.pose(st);
  }
  const ghost = (v, x, z, kind) => {
    let g = ghosts.find((q) => !q.on && q.body === v.e.body); if (!g) { if (ghosts.length > 48) return; g = { body: v.e.body, a: actors.spawn({ rig: v.b.rig, parts: v.b.wear, scale: 1 }), on: false }; ghosts.push(g); }
    g.on = true; g.t = 0; g.L = 0.3; g.a.scale = v.e.scale; g.a.tint = kind; g.a.dissolve = 0; const ox = v.x, oz = v.z; v.x = x; v.z = z; const keep = v.a; v.a = g.a; pose(v, v.e, now); v.a = keep; v.x = ox; v.z = oz;
  };
  const fling = (part, x, y, z, vx, vy, vz, o = {}) => {
    let f = flung.find((q) => !q.on); if (!f) { if (flung.length > 48) return null; f = { a: big.spawn({ rig: tumble, parts: { p: part } }) }; flung.push(f); } else f.a.setPart('p', part);
    Object.assign(f, { on: true, keep: !!o.keep, x, y, z, vx, vy, vz, t: 0, L: o.life || 2.6, rx: 0, ry: o.ry || 0, rz: 0, wx: o.wx ?? (Math.random() - 0.5) * 7, wy: (Math.random() - 0.5) * 4, wz: o.wz ?? (Math.random() - 0.5) * 7, held: !!o.held, s: o.scale || 1, dust: o.dust !== false }); f.a.scale = f.s; f.a.dissolve = 0; return f;
  };
  const dust = (x, z, n, r = 1, c = 'a898a0') => { for (let i = 0; i < n; i += 6) { const a = Math.random() * 6.283; fx.burst({ x: x + Math.cos(a) * r * Math.random(), z: z + Math.sin(a) * r * Math.random(), y: 0.1, n: 6, color: i % 12 ? c : 'd8c8c0', speed: 2.6 + r * 0.7, up: 2.4, size: 2, life: 0.7, grav: 5 }); } };
  const shake = (k) => { cam.shake = Math.min(1.1, Math.max(cam.shake, k * opts.shake)); };
  const kick = (yaw, k) => { cam.kx += Math.sin(yaw) * k * opts.shake; cam.kz += Math.cos(yaw) * k * opts.shake; };
  const rings = []; const ring = (x, z, r, color, life = 0.35, from = 0.3) => { if (rings.length > 40) rings.shift(); rings.push({ shape: 'circle', x, z, yaw: 0, r, r1: r, from, color, t: 0, L: life }); };

  let bx = null;
  const ON = {
    hit(e) {
      const c = e.crit ? 'ffd23c' : EL[e.el] || 'fff4dc'; if (near(e.x, e.z)) over.number(e.x, Math.min(e.h || 1.7, 5), e.z, e.dmg, c, e.crit ? 2 : 1, e.src === 'dot' ? -e.id - 9999 : e.id + 1);
      if (e.src === 'dot') return; const v = views.get(e.id), g = GOO[v?.e.kind] || GOO.anomaly, p = sim.state.player, d = Math.hypot(p.x - e.x, p.z - e.z) || 1, x = e.x + (p.x - e.x) / d * e.r * 0.8, z = e.z + (p.z - e.z) / d * e.r * 0.8;
      fx.burst({ x, y: 0.9, z, n: e.crit ? 12 : 6, color: g[0], speed: e.crit ? 6 : 4, up: 3, size: 2, life: 0.4, grav: 12 }); fx.burst({ x, y: 1, z, n: e.crit ? 8 : 3, color: EL[e.el] || g[1], speed: 6, up: 2.5, size: 1, life: 0.3, grav: 6, e: 0.8 });
      if (e.src === 'hit') { kick(Math.atan2(e.x - p.x, e.z - p.z), e.crit || e.heavy ? 0.16 : 0.07); if (e.crit || e.heavy) shake(0.14); ring(x, z, 0.55 + (e.heavy ? 0.3 : 0), e.crit ? 'fff4c0' : EL[e.el] || 'fff0e0', 0.14, 0.4); }
      if (e.crit) { ring(x, z, 1.25, 'ffffff', 0.2, 0.2); ring(x, z, 0.8, 'ffd23c', 0.3, 0.1); lights.flash({ x, z, r: 3.4, color: 'fff4d8', i: 2.2, life: 0.12 }); fx.burst({ x, y: 1, z, n: 14, color: 'ffffff', speed: 8, up: 1.5, size: 1, life: 0.18, grav: 0, e: 1 }); }
    },
    kill(e) {
      const v = views.get(e.id), g = GOO[e.kind] || GOO.anomaly; if (!near(e.x, e.z)) return; if (v) { v.dying = 1e-3; v.dur = e.purify ? 0.75 : e.big ? 0.8 : 0.5; v.rise = e.purify ? 2.2 : 0; const p = sim.state.player, d = Math.hypot(e.x - p.x, e.z - p.z) || 1, k = e.purify ? 1 : 5; v.vx = (e.x - p.x) / d * k; v.vz = (e.z - p.z) / d * k; }
      debris.shatter(e.x, 0.4, e.z, e.purify ? ['ffe9a0', 'fff8e0', g[0]] : [g[0], g[1], 'ff4fd8', '58f0ff'], e.big ? 22 : 11, e.purify ? 2.5 : 4.5);
      fx.burst({ x: e.x, y: 0.8, z: e.z, n: e.big ? 16 : 6, color: g[0], speed: 4.5, up: 4.5, size: e.big ? 3 : 2, life: 0.6, grav: 11 }); fx.burst({ x: e.x, y: 0.8, z: e.z, n: e.big ? 18 : 8, color: e.purify ? 'ffe9a0' : g[1], speed: 2.4, up: 5, size: 1, life: 0.9, grav: -1.5, e: 0.9 });
      bx.kill(e, v);
      lights.flash({ x: e.x, z: e.z, r: e.big ? 5 : 2.8, color: e.purify ? 'ffe0a0' : g[1], i: e.big ? 1.4 : 0.7, life: 0.3 }); if (e.big) { ring(e.x, e.z, 2.6, g[1], 0.4); shake(0.25); }
    },
    hop(e) { const v = views.get(e.id); if (!v || e.q || !near(e.x, e.z)) return; const n = Math.hypot(e.x - e.x0, e.z - e.z0) > 3 ? 4 : 1; for (let i = 0; i < n; i++) ghost(v, e.x0 + (e.x - e.x0) * i / n, e.z0 + (e.z - e.z0) * i / n, (i + (v.e.id & 1)) & 1 ? KIND.ghost2 : KIND.ghost); v.next = 0; },
    spawn(e) { if (!near(e.x, e.z)) return; const g = GOO[e.kind] || GOO.anomaly; ring(e.x, e.z, 1.1, e.elite ? 'ff6cc8' : '7c50e0', 0.5); fx.burst({ x: e.x, y: 0.1, z: e.z, n: 6, color: g[0], speed: 1.4, up: 3.5, size: 2, life: 0.5, grav: 7 }); if (e.from) { const v = { x0: e.from.x, z0: e.from.z, y0: e.from.y }; pend.set(e.id, v); } },
    slash(e) {
      const c = e.color || '8fe8ff', p = sim.state.player;
      if (e.shape === 'arc') { fx.slash(p.x, p.z, e.yaw, e.combo, c, e.range, e.arc, e.heavy, e.cls); if (e.cls === 'daggers') fx.slash(p.x, p.z, e.yaw + (e.combo & 1 ? 0.25 : -0.25), e.combo + 1, 'f4ffe0', e.range * 0.82, e.arc * 0.8, false, 'daggers'); if (e.cls === 'scythe') for (let i = 0; i < 6; i++) { const a = e.yaw + (i / 5 - 0.5) * e.arc; fx.burst({ x: p.x + Math.sin(a) * e.range * 0.9, y: 1, z: p.z + Math.cos(a) * e.range * 0.9, n: 2, color: '6c3c9c', speed: 0.6, up: 0.8, size: 2, life: 0.6, grav: -1 }); } if (e.cls === 'greatsword' && e.heavy) for (let i = 0; i < 5; i++) { const a = e.yaw + (i / 4 - 0.5) * e.arc; fx.burst({ x: p.x + Math.sin(a) * e.range, y: 0.9, z: p.z + Math.cos(a) * e.range, n: 3, color: 'ffd890', speed: 2, up: 2, size: 1, life: 0.35, grav: 6, e: 1 }); } }
      else if (e.shape === 'thrust') { const tx = p.x + Math.sin(e.yaw) * e.range, tz = p.z + Math.cos(e.yaw) * e.range; over.bolt(p.x, p.z, tx, tz, 'ffffff', { jag: 0, w: 2, life: 0.1, y0: 0.85, y1: 0.85 }); fx.burst({ x: tx, y: 0.85, z: tz, n: 6, color: 'f0f8ff', speed: 3, up: 1, size: 1, life: 0.16, grav: 0, e: 1 }); }
      if (e.shape === 'thrust') over.bolt(p.x, p.z, p.x + Math.sin(e.yaw) * e.range, p.z + Math.cos(e.yaw) * e.range, c, { jag: 0, w: 4, life: 0.14, y0: 0.8, y1: 0.8 });
      else if (e.shape === 'slam') { const x = p.x + Math.sin(e.yaw) * e.fwd, z = p.z + Math.cos(e.yaw) * e.fwd; ring(x, z, e.range, c, 0.35); ring(x, z, e.range * 0.5, 'ffffff', 0.18); dust(x, z, 18, e.range * 0.6); debris.burst({ x, y: 0.1, z, hx: e.range * 0.4, hy: 0.1, hz: e.range * 0.3, pal: ['6c6478', '8a8094', 'a89ca8'], n: 10, power: 3.5, up: 4, size: 0.8, keep: false, life: 1.6 }); debris.ring(x, z, e.range * 0.8, 6); shake(e.heavy ? 0.4 : 0.3); }
      if (e.heavy) kick(e.yaw, 0.08);
    },
    blast(e) { const c = EL[e.el] || 'fff0c0'; ring(e.x, e.z, e.r, c, 0.36 + e.r * 0.025); lights.flash({ x: e.x, z: e.z, r: e.r * 1.3, color: c, i: 0.75, life: 0.3 }); fx.burst({ x: e.x, y: 0.4, z: e.z, n: 14, color: c, speed: e.r * 2.2, up: 2.5, size: 2, life: 0.45, grav: 5, e: 0.7 }); if (e.el === 'spin') fx.slash(e.x, e.z, sim.state.player.yaw, 0, 'c8f0ff', e.r, 6.2, true); shake(Math.min(0.3, e.r * 0.05)); },
    strike(e) { over.bolt(e.x + 0.6, e.z - 1.5, e.x, e.z, 'c890ff', { y0: 13, y1: 0.4, w: 4, life: 0.2, jag: 1.4 }); ring(e.x, e.z, 1.5 + e.r, 'd8a0ff', 0.28); lights.flash({ x: e.x, z: e.z, r: 5, color: 'c890ff', i: 1.6, life: 0.2 }); fx.burst({ x: e.x, y: 0.4, z: e.z, n: 8, color: 'f0d8ff', speed: 5, up: 4, size: 1, life: 0.3, e: 0.9 }); },
    bolt(e) { over.bolt(e.x0, e.z0, e.x1, e.z1, e.color); lights.flash({ x: e.x1, z: e.z1, r: 3, color: e.color, i: 0.7, life: 0.15 }); },
    sever(e) { over.bolt(e.x0, e.z0, e.x1, e.z1, 'ffffff', { jag: 0, w: 7, life: 0.3, y0: 0.9, y1: 0.9 }); over.bolt(e.x0, e.z0, e.x1, e.z1, '8fe8ff', { jag: 0.6, w: 3, life: 0.4 }); for (let i = 0; i < 6; i++) { const k = i / 5; fx.burst({ x: e.x0 + (e.x1 - e.x0) * k, y: 0.8, z: e.z0 + (e.z1 - e.z0) * k, n: 4, color: 'c8f8ff', speed: 2, up: 2, size: 2, life: 0.5, grav: 2, e: 0.8 }); } shake(0.25); },
    land(e) {
      const foe = e.team === 'foe', c = foe ? (e.lob === 'ember' ? 'ff9440' : 'ffd8b0') : EL[e.el] || 'fff0c0'; if (e.shape === 'ring' || !near(e.x, e.z)) return;
      if (e.shape === 'circle') { ring(e.x, e.z, e.r * 1.1, c, 0.32); if (foe) dust(e.x, e.z, Math.min(48, 10 + e.r * 9), e.r * 0.7, e.lob === 'ember' ? 'ff9440' : 'a898a0'); }
      else if (e.shape === 'line') { const n = Math.ceil(e.len / 1.6); for (let i = 0; i < n; i++) dust(e.x + Math.sin(e.yaw) * e.len * i / n, e.z + Math.cos(e.yaw) * e.len * i / n, 6, e.w * 0.4); }
      else if (e.shape === 'cross') { for (const a of [0, 1.571, 3.142, 4.712]) over.bolt(e.x, e.z, e.x + Math.sin(a) * e.len, e.z + Math.cos(a) * e.len, '3c64a0', { jag: 0, w: 3, life: 0.18, y0: 0.15, y1: 0.15 }); }   // dim and thin: wide bright bolts bloom into a white bar
      if (e.lob && e.lob !== 'ember' && e.lob !== 'meteor') { for (let i = 0; i < 2; i++) fling('fu.bricks', e.x, 0.4, e.z, (Math.random() - 0.5) * 6, 4 + Math.random() * 3, (Math.random() - 0.5) * 6, { scale: 0.4, life: 0.8, dust: false }); lights.flash({ x: e.x, z: e.z, r: 4, color: 'ffd8a0', i: 0.8, life: 0.2 }); } else if (e.lob) lights.flash({ x: e.x, z: e.z, r: 4.5, color: 'ff8a3c', i: 1.4, life: 0.3 });
      if (e.shake) shake(e.shake);
    },
    foeStrike(e) { const v = views.get(e.id); if (v) v.next = 0; if (e.kind === 'anomaly' || e.kind === 'scrap') fx.slash(e.x, e.z, e.yaw, e.id & 1, 'ff5c8c', e.kind === 'scrap' ? 1.6 : 2.3, 1.6); },
    hurt(e) { over.number(e.x, 1.9, e.z, e.dmg, 'ff4058', 2); fx.burst({ x: e.x, y: 1, z: e.z, n: 14, color: 'ff5068', speed: 5, up: 4, size: 2, life: 0.45, e: 0.3 }); shake(e.big ? 0.75 : 0.42); calm = 0; },
    heal(e) { const p = sim.state.player; if (e.n >= 1) over.number(p.x, 2, p.z, '+' + Math.round(e.n), '8cf07c', 1); },
    dash(e) { dust(e.x, e.z, 10, 0.4); dashT = 0.22; dashN = 0; },
    dodge(e) { over.number(e.x, 2.1, e.z, '!', '8fe8ff', 2); },
    pick(e) { if (e.kind === 'coin' || e.kind === 'heart') fx.burst({ x: e.x, y: 1.2, z: e.z, n: 5, color: e.kind === 'coin' ? 'ffe27a' : 'ff7090', speed: 1.6, up: 2.6, size: 1, life: 0.4, e: 0.6 }); },
    level(e) { ring(e.x, e.z, 3.4, 'ffe27a', 0.7); fx.burst({ x: e.x, y: 0.2, z: e.z, n: 36, color: 'ffe9a0', speed: 2.2, up: 7, size: 2, life: 1, grav: 3, e: 0.9 }); lights.flash({ x: e.x, z: e.z, r: 7, color: 'ffe0a0', i: 1.1, life: 0.7 }); },
    stand(e) { ring(e.x, e.z, 6, 'ffe9a0', 0.8); shake(0.6); }, freeze(e) { fx.burst({ x: e.x, y: 1, z: e.z, n: 10, color: 'd8f8ff', speed: 2.5, up: 2.5, size: 2, life: 0.5, e: 0.4 }); },
    crush(e) { world.setStage(e.id, 3); dust(e.x, e.z, 12, 0.8); },
    quake(e) { shake(1.1); ring(e.x, e.z, 11, 'ffd8b0', 0.8); dust(e.x, e.z, 90, 5); lights.flash({ x: e.x, z: e.z, r: 16, color: 'ffb070', i: 1.4, life: 0.5 }); },
    doorSlam(e) { shake(0.8); const x = e.x + Math.sin(e.yaw) * 3, z = e.z + Math.cos(e.yaw) * 3; ring(x, z, 5, 'ffb0a0', 0.4); for (let i = 1; i < 6; i++) dust(x + Math.sin(e.yaw) * i, z + Math.cos(e.yaw) * i, 8, i * 0.5); },
    bossPhase(e) {
      shake(1); ring(e.x, e.z, 9, 'ffb070', 0.7); dust(e.x, e.z, 60, 4); const v = [...views.values()].find((q) => q.e.kind === e.id); if (!v || !v.b.big) return; v.crack = 1;
      for (const [slot, rep, part] of v.b.breaks?.[e.phase] || []) { const p = v.a.point(slot, 0, 0, 0, tmpV); if (part) fling(part, p.x, Math.max(1, p.y), p.z, (Math.random() - 0.5) * 9, 9 + Math.random() * 4, 3 + Math.random() * 4, { life: 2.8, ry: v.yaw, keep: true }); drop(v, slot, rep); } v.burnt = e.phase === 2 ? 0.45 : 0;
      if (e.id === 'landlord') for (let i = 0; i < 7; i++) fling('fu.bricks', e.x + (Math.random() - 0.5) * 5, 6, e.z + 2, (Math.random() - 0.5) * 12, 6 + Math.random() * 5, (Math.random() - 0.2) * 8, { scale: 0.5 + Math.random() * 0.4, life: 1.8 });
    },
    bossDying(e) { const v = [...views.values()].find((q) => q.e.kind === e.id); if (v) { v.script = 0; v.boom = 0; } shake(1); },
    bossGone(e) { const r = e.mini ? 6 : 20; ring(e.x, e.z, r, 'ffe9a0', 1.1); ring(e.x, e.z, r * 0.6, 'ffffff', 0.7); shake(1.1); dust(e.x, e.z, e.mini ? 40 : 120, e.mini ? 2 : 6); fx.burst({ x: e.x, y: 2, z: e.z, n: e.mini ? 40 : 110, color: 'ffe9a0', speed: 7, up: 11, size: 2, life: 2, grav: 2, e: 0.9 }); lights.flash({ x: e.x, z: e.z, r: r * 1.5, color: 'ffe0a0', i: 3, life: 1.2 }); const gb = bodies[BOSSES[e.id]?.body || e.id]; if (!e.mini && gb?.big) { gb.gone.forEach((part, i) => fling(part, e.x, 3, e.z, (Math.random() - 0.5) * 16, 8 + Math.random() * 8, (Math.random() - 0.5) * 14, { scale: 0.7, life: 3.4, keep: true, ry: i })); debris.burst({ x: e.x, y: 1.5, z: e.z, hx: 2.4, hy: 3, hz: 2, pal: gb.drop, n: 150, power: 7, up: 7, size: 1.5, keep: true }); } },
    skill(e) { if (e.id === 'pulse') { lights.flash({ x: e.x, z: e.z, r: 9, color: 'ffe9a0', i: 1, life: 0.4 }); ring(e.x, e.z, 6.5, 'fff4d0', 0.5); } },
    shotEnd(e) { if (e.kind === 'ice' || e.kind === 'spark' || e.kind === 'bolt') fx.burst({ x: e.x, y: 0.8, z: e.z, n: 4, color: e.kind === 'ice' ? 'c8f4ff' : 'ffd080', speed: 2, up: 1.5, size: 1, life: 0.25, e: 0.6 }); },
    orbFull() { const p = sim.state.player; ring(p.x, p.z, 4, 'ffe9a0', 0.6); lights.flash({ x: p.x, z: p.z, r: 7, color: 'ffe0a0', i: 0.9, life: 0.5 }); },
    shield(e) { const p = sim.state.player; fx.burst({ x: p.x, y: 1, z: p.z, n: e.on ? 8 : 18, color: 'c8f4ff', speed: e.on ? 1.5 : 5, up: 2, size: 2, life: 0.5, e: 0.5 }); },
  };
  bx = createBestiaryView({ fx, lights, over, ring, ghost, dust, shake, views, sim }); for (const k in bx.ON) ON[k] ??= bx.ON[k];
  const ltv = createLtView({ fx, lights, over, ring, dust, shake, getSim: () => sim, big, views }), ltb = createLtViewB({ fx, lights, over, ring, dust, shake, getSim: () => sim, big, views }), ltc = createLtViewC({ fx, lights, over, ring, dust, shake, getSim: () => sim, big, views, fling, cam, world }), ltd = createLtViewD({ fx, lights, over, ring, dust, shake, getSim: () => sim, big, views });
  const pend = new Map(), tmpV = new THREE_V3(); let dashT = 0, dashN = 0, lamp = -1, inhale = 0;

  return {
    big, over, views, ring, onEvent(e) { if (e.t === 'inhale') inhale = e.on ? 1 : 0; ON[e.t]?.(e); ltv.ON[e.t]?.(e); ltb.ON[e.t]?.(e); ltc.ON[e.t]?.(e); ltd.ON[e.t]?.(e); },
    heroPart(k, n) { bodies.mimic10.wear[k] = n; for (const v of views.values()) if (v.b.mimic) v.a.setPart(k, n); }, grade: 0,
    // hero afterimages while dashing: the renderer supplies a ghost of itself
    get dashing() { return dashT > 0; },
    update(alpha, dt, time) {
      now = time; stamp++; calm += dt; const S = sim.state, P = S.player; over.begin(); sprites.begin();
      for (const e of S.foes) {
        let v = views.get(e.id); if (!v) { v = make(e); views.set(e.id, v); const f = pend.get(e.id); if (f) { v.from = f; pend.delete(e.id); } } v.stamp = stamp; v.e = e;
        const X = e.px + (e.x - e.px) * alpha, Z = e.pz + (e.z - e.pz) * alpha;
        if (!near(X, Z) && !e.boss) { if (!v.off) { v.a.hide(); v.off = true; } continue; } v.off = false;
        if (e.boss && e.act === 'dying') this.dying(v, e, dt);
        bx.foe(v, e, dt, now); if (e.boss) { ltv.foe(v, e, dt, now); ltb.foe(v, e); ltc.foe(v, e, dt, now); }
        if (v.b.fps && e.flash <= 0 && e.act === v.act && now < v.next && !v.from && Math.abs(e.kx) + Math.abs(e.kz) < 1) { /* hold the last frame */ }
        else {
          if (now >= v.next) v.next = now + 1 / (v.b.fps || 60) * (0.85 + 0.3 * e.seed);
          v.act = e.act; v.x = X; v.z = Z; v.yaw = e.yaw; v.y = e.y || 0;
          if (v.from) { const k = e.act === 'spawn' ? clamp(e.t / e.dur, 0, 1) : 1; v.x = v.from.x0 + (X - v.from.x0) * k; v.z = v.from.z0 + (Z - v.from.z0) * k; v.y = v.from.y0 * (1 - k) + Math.sin(k * 3.14) * 2; if (k >= 1) v.from = null; }
          if (e.body === 'lodger') { const maw = !e.seen || e.act === 'wind' || e.act === 'rec'; if (maw !== v.maw) { v.maw = maw; v.a.setPart('head', maw ? 'lo.maw' : 'lo.head'); } }
          pose(v, e, now); if (e.boss) ltv.after(v, e);
        }
        if (e.eliteId === 'burning' && Math.random() < dt * 14) fx.burst({ x: v.x + Math.random() - 0.5, y: 1 + Math.random(), z: v.z, n: 1, color: 'ffb050', speed: 0.5, up: 2.5, size: 2, life: 0.6, grav: -1, e: 0.9 });
        if (e.eliteId === 'glitched' && Math.random() < dt * 5) ghost(v, v.x + (Math.random() - 0.5) * 1.2, v.z + (Math.random() - 0.5) * 0.4, Math.random() < 0.5 ? KIND.ghost : KIND.ghost2);
        if (!e.boss && e.hp < e.maxHp && (e.elite || e.maxHp > 60) && now - e.hitAt < 4 || e.elite && e.act !== 'spawn') over.bar(v.x, e.h * e.scale + 0.5, v.z, e.mass > 3 ? 30 : 20, e.hp / e.maxHp, e.elite ? e.elite.color : 'ff5a6c');
      }
      for (const [id, v] of views) {
        if (v.stamp === stamp) continue;
        if (!v.dying) { v.a.remove(); views.delete(id); continue; }
        v.dying += dt; const k = v.dying / v.dur; if (k >= 1 || v.off) { v.a.remove(); views.delete(id); continue; }
        v.x += v.vx * dt; v.z += v.vz * dt; v.vx *= 1 - dt * 5; v.vz *= 1 - dt * 5; v.y += (v.rise || 0) * dt; v.a.dissolve = v.b.big ? 0 : k * 1.02; v.e.flash = k < 0.12 ? 1 : 0; v.e.act = 'dead'; const t = Math.floor(now * 14) / 14; st.tall = 1; pose(v, v.e, t); if (v.b.death) { bx.dying(v, k, st); v.a.pose(st); }
      }
      for (const g of ghosts) if (g.on) { g.t += dt; if (g.t > g.L) { g.on = false; g.a.hide(); } }

      for (const h of S.hazards) {
        if (h.off) continue; const foe = h.team === 'foe';
        if (!h.fired && h.wind > 0) {
          const k = h.t / h.wind; if (!h.quiet) over.shape(h, k, foe ? STYLE.danger : STYLE.friend, foe ? DANGER : 'ffe28a', h.strobe && !ltv.flash ? 0.28 : 1);
          if (h.lob) {
            const f = h.from, sky = !f, x = sky ? h.x + (1 - k) * 5 : f.x + (h.x - f.x) * k, z = sky ? h.z - (1 - k) * 2 : f.z + (h.z - f.z) * k, y = sky ? (1 - k) * 13 : (f.y || 1.4) * (1 - k) + Math.sin(k * 3.1416) * (4 + Math.hypot(h.x - f.x, h.z - f.z) * 0.18);
            over.shape(shadeOf(h, k), 1, STYLE.shade, '000000', 0.7);
            if (h.lob === 'ember' || h.lob === 'meteor') { sprites.add('ember', x, y + 0.3, z, now * 12, h.r > 1.9 ? 3 : 2); if (Math.random() < dt * 40) fx.burst({ x, y: y + 0.3, z, n: 1, color: 'ff9440', speed: 0.4, up: 0.6, size: 2, life: 0.4, grav: 1, e: 0.9 }); }
            else if (LOBSPR[h.lob]) sprites.add(LOBSPR[h.lob], x, y + 0.3, z, now * 8, h.lob === 'slab' ? 2.4 : 1.8, now * 5);
            else { let q = lobs.get(h.id); if (!q) { q = fling(h.lob === 'bricks' ? 'fu.bricks' : 'fu.' + h.lob, x, y, z, 0, 0, 0, { held: true, life: 9, wx: 5 + (h.id % 3), wz: 3 }); if (q) lobs.set(h.id, q); } if (q) { q.x = x; q.y = y; q.z = z; q.keep = stamp; q.hid = h.id; } }
          }
        }
        bx.pool(h);
        if (h.grow) over.shape(h, 0.45, STYLE.danger, 'ff5a3c', 1);
        if (h.fired && h.live > 0 && h.fx === 'fire') {
          over.shape(h, Math.max(0, (h.t - h.wind) / h.live), STYLE.pool, 'ff6420', 0.9); let f = fires.get(h.id);
          if (!f && fires.size < 22 && h.live > 1.5 && near(h.x, h.z)) { f = fx.addFire({ x: h.x, z: h.z, y: 0, s: Math.min(0.75, h.r * 0.45) }); fires.set(h.id, f); } if (f) f.stamp = stamp;
        }
      }
      for (const [id, f] of fires) if (f.stamp !== stamp) { fx.removeFire(f); fires.delete(id); }
      for (const [id, q] of lobs) if (q.keep !== stamp) { q.on = false; q.a.hide(); q.held = false; lobs.delete(id); }
      for (const f of flung) {
        if (!f.on) continue; f.t += dt; f.rx += f.wx * dt; f.ry += f.wy * dt; f.rz += f.wz * dt;
        if (!f.held) { f.vy -= 22 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; if (f.y < 0.1 && f.vy < 0) { f.y = 0.1; if (f.vy < -5 && f.dust) dust(f.x, f.z, 12, 1.2 * f.s); f.vy *= -0.28; f.vx *= 0.5; f.vz *= 0.5; f.wx *= 0.3; f.wy *= 0.3; f.wz *= 0.3; } if (f.t > f.L && !f.keep) { f.on = false; f.a.hide(); continue; } }
        const s = f.s * (f.held || f.keep ? 1 : Math.min(1, (f.L - f.t) / 0.3)); ts.x = f.x; ts.y = f.y; ts.z = f.z; ts.rx = f.rx; ts.ry = f.ry; ts.rz = f.rz; f.a.scale = Math.max(0.01, s); f.a.pose(ts);
      }
      for (let i = rings.length - 1; i >= 0; i--) { const r = rings[i]; r.t += dt; const k = r.t / r.L; if (k >= 1) { rings.splice(i, 1); continue; } r.r = r.r1 * (r.from + (1 - r.from) * (1 - (1 - k) ** 3)); over.shape(r, k, STYLE.shock, r.color, 1); }

      for (const s of S.shots) { const x = s.px + (s.x - s.px) * alpha, z = s.pz + (s.z - s.pz) * alpha, rot = Math.round(Math.atan2(Math.sin(s.yaw), -Math.cos(s.yaw) * 0.8) / 0.3927) * 0.3927; sprites.add(s.kind === 'wave' && s.el === 'burn' ? 'fwave' : SHOTSPR[s.kind] || s.kind, x, 0.8, z, now * 14, s.kind === 'wave' ? 2.2 * s.r : s.kind === 'blade' ? 1.5 : 1.3, rot); if ((s.kind === 'spark' || s.kind === 'bolt' || s.kind === 'blade') && Math.random() < dt * 30) fx.burst({ x, y: 0.8, z, n: 1, color: s.kind === 'blade' ? 'c8f0ff' : 'ffc060', speed: 0.3, up: 0.4, size: 1, life: 0.3, grav: 0, e: 0.8 }); }
      for (const p of S.pickups) if (p.kind !== 'item' && near(p.x, p.z)) sprites.add(p.kind, p.x, p.y + (p.pull ? 0.2 : 0.12 * Math.sin(now * 4 + p.id)), p.z, now * (p.kind === 'coin' ? 9 : 6) + p.id, p.kind === 'heart' ? 1.4 : 1);
      const orb = sim.W.flag('orbit', 0); for (let i = 0; i < orb; i++) { const a = S.time * 2.6 + (i / orb) * 6.283, x = P.x + Math.cos(a) * 2.7, z = P.z + Math.sin(a) * 2.7; sprites.add('ember', x, 0.9, z, now * 12 + i, 1.4); if (Math.random() < dt * 12) fx.burst({ x, y: 0.9, z, n: 1, color: 'ff9440', speed: 0.2, up: 0.5, size: 1, life: 0.4, grav: 0, e: 0.9 }); }
      if (S.decoy) { const d = S.decoy; sprites.add('lamp', d.x, 0.75 + 0.1 * Math.sin(now * 6), d.z, 0, 1.6); if (lamp < 0) lamp = lights.add({ x: d.x, z: d.z, r: 7, color: 'ffe0a0', i: 1.3, flicker: 0.1 }); } else if (lamp >= 0) { lights.remove(lamp); lamp = -1; }
      if (P.hp > 0 && !S.over && sim.W.foesIn(P.x, P.z, 3.2).length >= 5) over.mark(P.x, 2.3, P.z, 'ffd84c', Math.round(Math.sin(time * 6) * 1.5));
      if (P.shield > 0) over.shape({ shape: 'circle', x: P.x, z: P.z, yaw: 0, r: 0.95 }, 0, STYLE.friend, '8ae4ff', 1);
      if (inhale && S.boss) { const b = S.boss, a = b.yaw + (Math.random() - 0.5) * 1.1, d = 4 + Math.random() * 6; fx.burst({ x: b.x + Math.sin(a) * d, y: 0.4, z: b.z + Math.cos(a) * d, n: 1, color: 'd8c8c0', speed: 0.4, up: 1, size: 2, life: 0.4, grav: 0 }); }
      this.grade = ltv.update(dt) + ltb.update(dt) + ltc.update(dt) + ltd.update(dt); dashT -= dt; sprites.end(); over.end(dt);
    },
    // The big death: pieces let go one at a time, each with its own little explosion.
    dying(v, e, dt) {
      if ((v.boom -= dt) <= 0) { v.boom = e.mini ? 0.16 : 0.2; const x = e.x + (Math.random() - 0.5) * e.r * 2, z = e.z + e.r * 0.7 + Math.random(), y = Math.random() * e.h * 0.7; fx.burst({ x, y, z, n: 14, color: Math.random() < 0.5 ? (v.b.goo?.[1] || 'ffb050') : 'd8c8c0', speed: 5, up: 4, size: 3, life: 0.5, grav: 8, e: 0.5 }); lights.flash({ x, z, r: 5, color: 'ff9a50', i: 1.2, life: 0.2 }); shake(0.35); if (!e.mini && v.b === bodies.landlord) fling('fu.bricks', x, y + 1, z, (Math.random() - 0.5) * 9, 5 + Math.random() * 5, 2 + Math.random() * 6, { scale: 0.4 + Math.random() * 0.4, life: 1.5 }); }
      if (!v.b.big) { v.a.dissolve = Math.max(0, e.t / e.dur); return; } v.burnt = Math.min(1, v.burnt + dt * 0.25);
      const DS = v.b.death || []; while (v.script < DS.length && e.t >= DS[v.script][0]) { const [, slot, part, rep] = DS[v.script++]; if (v.lost?.has(slot)) continue; const p = v.a.point(slot, 0, 0, 0, tmpV); if (part) fling(part, p.x, Math.max(1, p.y), p.z, (slot.endsWith('L') ? 1 : -1) * (3 + Math.random() * 4), 8, 2 + Math.random() * 4, { life: 2.6, ry: v.yaw, keep: true }); if (v.b === bodies.landlord) { v.a.setPart(slot, null); if (slot === 'upL') v.a.setPart('pupL', null); if (slot === 'upR') v.a.setPart('pupR', null), v.a.setPart('browR', null); } else drop(v, slot, rep || null); shake(0.7); dust(p.x, p.z, 24, 2); }
    },
    reset() { ltv.reset(); ltb.reset(); ltc.reset(); ltd.reset(); for (const v of views.values()) v.a.remove(); views.clear(); for (const g of ghosts) { g.on = false; g.a.hide(); } for (const f of flung) { f.on = false; f.a.hide(); } lobs.clear(); rings.length = 0; for (const f of fires.values()) fx.removeFire(f); fires.clear(); pend.clear(); inhale = 0; if (lamp >= 0) { lights.remove(lamp); lamp = -1; } },
    setSim(s) { sim = s; },
  };
}
import { Vector3 as THREE_V3 } from 'three';
const LOBSPR = { blade: 'blade', anchor: 'anchor', seed: 'seed', cannon: 'cannon', slab: 'brick' }, SHOTSPR = { spark2: 'spark' };
const lobs = new Map(), ts = { x: 0, y: 0, z: 0, yaw: 0, tilt: 0, rx: 0, ry: 0, rz: 0, flash: 0, burnt: 0 }, sh = { shape: 'circle', x: 0, z: 0, yaw: 0, r: 1 };
const shadeOf = (h, k) => { sh.x = h.x; sh.z = h.z; sh.r = h.r * (0.3 + 0.6 * k); return sh; };

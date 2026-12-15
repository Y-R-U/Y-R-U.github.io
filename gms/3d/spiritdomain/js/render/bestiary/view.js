import { KIND } from '../chibi.js';
import { STYLE } from '../overlay.js';

// What the Dimension 2-10 anomalies and the new elites look like while they do their tricks: sinking, popping, rewinding,
// elite auras, and the different ways they die. Called by combatview; owns no rules.
const HOW = { water: '6cc8c0', neon: 'ff4fd8', hoist: 'a8b0c8' };
const POOL = { water: '3c9cb0', spore: 'b8e05c', ice: 'a8e8ff', wax: 'f0d8a0', chain: 'c890ff' };
export function createBestiaryView({ fx, lights, over, ring, ghost, dust, shake, views, sim }) {
  const R = Math.random, burst = (x, z, n, color, o = {}) => fx.burst({ x, z, y: o.y ?? 0.6, n, color, speed: o.speed ?? 2.5, up: o.up ?? 3, size: o.size ?? 2, life: o.life ?? 0.5, grav: o.grav ?? 6, e: o.e ?? 0.5 });
  const ON = {
    sink(e) { const c = HOW[e.how] || 'c8c0d8'; ring(e.x, e.z, 1, c, 0.4, 0.5); burst(e.x, e.z, 8, c, { y: 0.1, up: 2 }); },
    surface(e) { const c = HOW[e.how] || 'c8c0d8'; ring(e.x, e.z, 1.4, c, 0.45, 0.2); burst(e.x, e.z, 14, c, { y: 0.1, up: 4.5, speed: 3 }); const v = views.get(e.id); if (v) v.next = 0; },
    pop(e) { const v = views.get(e.id); ring(e.x, e.z, e.big ? 1.8 : 1, e.big ? 'ffffff' : 'ff9cb0', 0.25, 0.6); if (v) v.next = 0; if (v?.e.kind === 'balloon') { shake(0.2); burst(e.x, e.z, 22, 'ff8c9c', { speed: 6, up: 4 }); } },
    hoist(e) { const v = views.get(e.id); if (v) ghost(v, e.x, e.z, KIND.ghost); },
    wake(e) { ring(e.x, e.z, 2, 'ffd870', 0.3, 0.3); burst(e.x, e.z, 10, 'ffd870', { up: 4 }); shake(0.15); },
    shut(e) { const v = views.get(e.id); if (v) burst(v.x, v.z, 6, 'b07c48', { y: 0.2 }); },
    fold(e) { const v = views.get(e.id); if (v) { v.next = 0; ghost(v, e.x, e.z, KIND.ghost2); } },
    rewind(e) { const v = views.get(e.id); ring(e.x, e.z, 1.4, '7cffd8', 0.5, 1); lights.flash({ x: e.x, z: e.z, r: 3, color: '7cffd8', i: 0.8, life: 0.3 }); if (v) v.rw = 0.6; },
    mend(e) { ring(e.x, e.z, e.r, e.r > 2 ? 'ffd870' : '8cf07c', 0.6, e.r > 2 ? 0.1 : 0.4); burst(e.x, e.z, e.r > 2 ? 18 : 8, '8cf07c', { up: 3.5, grav: -1, e: 0.8 }); },
    rally(e) { ring(e.x, e.z, 7, 'ffe9a0', 0.7, 0.1); lights.flash({ x: e.x, z: e.z, r: 7, color: 'ffe0a0', i: 0.8, life: 0.4 }); },
    block(e) { burst(e.x, e.z, 8, '9cd0ff', { y: 1, speed: 5, up: 1.5, size: 1, e: 0.9 }); over.number(e.x, 2, e.z, 'BLOCK', '9cd0ff', 1); },
    yank(e) { const v = views.get(e.id); if (v) { v.next = 0; ghost(v, v.x, v.z, KIND.ghost2); } },
    gridStep(e) { const v = views.get(e.id); if (v) v.next = 0; },
  };
  // per foe, after its pose
  // PLACEHOLDER lieutenants (js/data/minibosses.js) are the Landlord standing in his dimension's coloured light.
  const STANDIN = { 2: '5cd0ff', 3: 'ff4fd8', 4: 'b8ff5c', 5: 'a8e8ff', 6: 'ff7a28', 7: 'ff3c48', 8: 'ffd23c', 9: 'c890ff', 10: 'ffd870' };
  function foe(v, e, dt, now) {
    const si = e.def?.standin; if (si) { if (e.act === 'dying' || e.hp <= 0) { if (v.glow >= 0) lights.remove(v.glow); v.glow = -1; } else if (v.glow === undefined) v.glow = lights.add({ x: v.x, z: v.z, r: 7, color: STANDIN[si], i: 1.1, flicker: 0.35 }); else if (v.glow >= 0) lights.set(v.glow, { x: v.x, z: v.z }); }
    const s = (v.b.scale || e.scale) * (e.size || 1); if (v.a.scale !== s) v.a.scale = s;
    v.gd = 0; if (!!e.ghost !== !!v.wasG) { v.wasG = e.ghost; v.next = 0; }
    if (e.ghost && !v.b.big) {
      if (e.body === 'claw' || e.body === 'hanged') { if (R() < dt * 3) ghost(v, v.x + (R() - 0.5) * 0.25, v.z, R() < 0.5 ? KIND.ghost : KIND.ghost2); }
      else if (e.body === 'shade') v.gd = 0.25 + 0.2 * Math.sin(now * 9);
      else { v.gd = e.eliteId === 'phasing' ? 0.55 : 0.86; if (R() < dt * 4) burst(v.x, v.z, 1, HOW[e.body === 'flicker' ? 'neon' : 'water'], { y: 0.05, up: 1, life: 0.4 }); }
    }
    if (v.rw > 0) { v.rw -= dt; if (R() < dt * 8) ghost(v, v.x, v.z, KIND.ghost); }
    if (e.rw > 0 && R() < dt * 6) ghost(v, v.x, v.z, KIND.ghost);
    if (!e.elite) return;
    const id = e.eliteId, c = e.elite.color;
    if (id === 'haunted' && R() < dt * 1.2) ghost(v, v.x + (R() - 0.5) * 0.8, v.z + 0.3, KIND.ghost);
    else if (id === 'echoing' && R() < dt * 3) ghost(v, v.px ?? v.x, v.pz ?? v.z, KIND.ghost2);
    else if (id === 'mirrored' && R() < dt * 1.5) ghost(v, v.x + (R() < 0.5 ? 0.35 : -0.35), v.z, KIND.ghost2);
    else if (id === 'vampiric' && R() < dt * 8) burst(v.x + (R() - 0.5) * 0.8, v.z, 1, 'ff2848', { y: 0.3 + R(), up: 1.5, grav: -1, size: 1, e: 0.8, life: 0.6 });
    else if (id === 'volatile' && R() < dt * 10) burst(v.x + (R() - 0.5) * 0.6, v.z, 1, R() < 0.5 ? 'ffd23c' : 'fff4c0', { y: 0.6 + R(), speed: 3, up: 2, size: 1, e: 1, life: 0.25 });
    else if (id === 'frenzied' && e.frenzy && R() < dt * 12) burst(v.x, v.z, 1, 'ff5020', { y: 0.4, speed: 1, up: 0.5, life: 0.3 });
    else if (id === 'commanding' && R() < dt * 0.8) ring(v.x, v.z, 2.2, c, 0.6, 0.9);
    else if (id === 'rewinding' && R() < dt * 2) ghost(v, v.x, v.z, KIND.ghost);
    if (id === 'shielded') over.shape({ shape: 'cone', x: v.x, z: v.z, yaw: e.yaw, r: e.r * e.scale + 0.45, arc: 1.6 }, 0, STYLE.friend, '5cb0ff', 1);
    v.px = v.x; v.pz = v.z;
  }
  // how each body dies (k 0..1); combatview applies dissolve after this
  function dying(v, k, st) {
    const how = v.b.death;
    if (how === 'sink') { v.y = -1.6 * k; st.y = v.y; }
    else if (how === 'flat') { st.tall = Math.max(0.05, 1 - k * 1.4); st.wide = 1 + k * 0.6; }
    else if (how === 'melt') { st.tall = Math.max(0.1, 1 - k); st.wide = 1 + k * 0.8; }
    else if (how === 'flicker') { if ((k * 14 | 0) & 1) v.a.dissolve = 0.97; }
    else if (how === 'pop') { st.wide = st.tall = 1 + k * 0.8; }
    else if (how === 'spores' && R() < 0.4) burst(v.x, v.z, 1, v.b.goo?.[1] || 'd8ff6c', { y: 0.6, up: 2, grav: -1.5, size: 2, life: 1, e: 0.7 });
  }
  function kill(e, v) {
    const how = v?.b.death; if (!how) return;
    if (how === 'pop') { ring(e.x, e.z, 1.6, 'ffffff', 0.2, 0.5); shake(0.15); if (v) v.dur = 0.18; }
    else if (how === 'sink') { ring(e.x, e.z, 1.3, '6cc8c0', 0.6, 0.3); if (v) v.vx = v.vz = 0; }
    else if (how === 'spores') burst(e.x, e.z, 18, v.b.goo?.[1] || 'd8ff6c', { up: 3, grav: -1, life: 1.4, size: 2 });
    else if (how === 'melt') burst(e.x, e.z, 10, v.b.goo?.[1] || 'ffa040', { y: 0.1, up: 1.5, grav: 4, e: 0.8 });
    else if (how === 'flat' && v) { v.vx *= 0.3; v.vz *= 0.3; v.dur = 0.7; }
  }
  // hazards that linger after they land (pools that are not fire)
  function pool(h) { if (h.fired && h.live > 0 && POOL[h.fx]) over.shape(h, Math.max(0, (h.t - h.wind) / h.live), STYLE.pool, POOL[h.fx], 0.8); }
  return { ON, foe, dying, kill, pool };
}

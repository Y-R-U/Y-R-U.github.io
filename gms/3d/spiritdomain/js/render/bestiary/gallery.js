import { FOES, ELITE_ORDER, ELITES } from '../../data/foes.js';
import { ROSTER } from '../../data/zones.js';
import { BOSSES } from '../../data/bosses.js';

// ?shot=gallery&dims=2,3,4 : every anomaly of those dimensions on a turntable in the real renderer, cycling walk, wind-up
// and strike, with its name. &mini=1 adds the mini-bosses. &elite=heavy puts an elite modifier on all of them. &t=2.4 freezes.
const Q = new URLSearchParams(location.search), ACTS = [['move', 1.6], ['wind', 0.9], ['rec', 0.6]];
export function gallery(c) {
  const dims = (Q.get('dims') || '2,3,4').split(',').map(Number), S = c.sim.state, W = c.sim.W, P = S.player, list = [];
  for (const d of dims) { if (Q.get('only') === 'mini') continue; for (const k of ROSTER[d].kinds) list.push({ k, d }); if (Q.get('helpers') !== '0') for (const k in FOES) if (FOES[k].zone === d && !ROSTER[d].kinds.includes(k) && k !== 'reflection') list.push({ k, d }); }
  if (Q.get('mini')) for (const d of dims) list.push({ k: ROSTER[d].mini, d, boss: true });
  S.calm = true; W.god = true; P.x = P.px = 2; P.z = P.pz = 2.6; P.yaw = 0; S.foes.length = 0;
  const small = list.filter((o) => !o.boss).length, cols = Math.max(1, Math.min(6, Math.ceil(Math.sqrt(small * 1.8)))), gap = 3.4, rowH = 4.4, x0 = 2 - (cols - 1) * gap / 2, z0 = 6, mr = Math.ceil(small / cols), nb = list.length - small;
  const labels = document.createElement('div'); labels.style.cssText = 'position:fixed;inset:0;pointer-events:none;font:600 13px/1.15 system-ui,sans-serif;color:#fff;z-index:50';
  document.body.appendChild(labels); const tag = [];
  list.forEach((o, i) => {
    const j = i - small, x = o.boss ? 2 + ((j % 5) - (Math.min(5, nb) - 1) / 2) * gap * 2.4 : x0 + (i % cols) * gap, z = o.boss ? z0 + mr * rowH + 2.6 + Math.floor(j / 5) * rowH * 1.9 : z0 + Math.floor(i / cols) * rowH;
    const e = o.boss ? { id: 9000 + i, kind: o.k, def: BOSSES[o.k], body: BOSSES[o.k].body || o.k, boss: true, mini: true, scale: BOSSES[o.k].scale || 1, hp: 1, maxHp: 1, r: BOSSES[o.k].r, h: BOSSES[o.k].h, st: { burn: {}, shock: {}, chill: {}, bleed: {} } } : W.spawnFoe(o.k, x, z, { elite: Q.get('elite') === 'all' ? ELITE_ORDER[i % ELITE_ORDER.length] : Q.get('elite') || null });
    if (!e) return; Object.assign(e, { x, z, px: x, pz: z, kx: 0, kz: 0, flash: 0, seed: (i * 0.37) % 1, ghost: false, moved: 0, act: 'move', t: 0, dur: 1, hitAt: -9 });
    if (o.boss) S.foes.push(e); o.e = e;
    const el = document.createElement('div'); el.style.cssText = 'position:absolute;transform:translate(-50%,0);text-align:center;text-shadow:0 1px 2px #000,0 0 6px #000;white-space:nowrap';
    el.innerHTML = `${(o.boss ? BOSSES[o.k] : FOES[o.k]).name}<br><span style="opacity:.7;font-weight:400;font-size:11px">D${o.d} · ${o.boss ? 'mini-boss' : e.elite ? ELITES[e.eliteId].name : FOES[o.k].role || ''}</span>`; labels.appendChild(el); tag.push([el, x, z]);
  });
  const fixT = Q.get('t'), rows = mr + Math.ceil(nb / 5) * 2; c.R.cam.x = 2; c.R.cam.z = z0 + (rows - 1) * rowH / 2; c.R.fix({ x: 2, z: z0 + (rows - 1) * rowH / 2 + 0.3, zoom: +(Q.get('zoom') || Math.max(0.62, rows * 0.25)) });
  const ui = document.getElementById('ui'); if (ui && Q.get('hud') !== '1') ui.style.visibility = 'hidden';
  c.sim.step = () => { S.time += 1 / 60; S.tick++; }; c.game.paused = false; let t0 = performance.now();
  const pa = { x: 0, y: 0 };
  const tick = (now) => {
    const t = fixT ? +fixT : (now - t0) / 1000;
    for (const o of list) { const e = o.e; if (!e) continue; e.hp = e.maxHp; e.yaw = t * 0.9 + e.seed * 6.28; let k = (t + e.seed * 3.1) % 3.1, a = 0; while (k > ACTS[a][1]) k -= ACTS[a++][1];
      e.act = ACTS[a][0]; e.dur = ACTS[a][1]; e.t = k; e.moved = a === 0 ? 2.5 : 0; if (o.boss) { e.move = a ? 'x' : null; e.mt = a === 1 ? k : a === 2 ? 0.75 + k : 0; }
      if (e.kind === 'balloon') e.size = 1 + 0.6 * ((t * 0.3 + e.seed) % 1); if (e.kind === 'folded') e.flat = (t % 4) < 2; if (e.kind === 'claw' || e.kind === 'hanged') e.up = (t % 5) < 3.5; if (e.kind === 'mimic') e.awake = (t % 6) < 3 ? 1 : 0; e.st ??= { burn: {}, shock: {}, chill: {}, bleed: {} }; }
    for (const [el, x, z] of tag) { c.R.pipe.project(x, 0, z + 0.9, pa); el.style.left = pa.x + 'px'; el.style.top = pa.y + 'px'; }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

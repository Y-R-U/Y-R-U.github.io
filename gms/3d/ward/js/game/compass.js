// A sense of direction (TUNE.ladder.sense, .map): small arrows at the edge of the picture and a small round map. Fetched when there is a use for it.
// Both know the same few things: the way over, doors, fires the hero has been near, whoever sleeps here. A door that has just opened is pointed at without any skill.
import * as THREE from 'three';
import { TUNE } from './tuning.js';
import { land } from '../engine/land.js';
const L = TUNE.ladder, svg = d => `<svg viewBox="0 0 30 30" aria-hidden="true"><path class="tip" d="M34 15L24 8v14z"/><circle class="bg" cx="15" cy="15" r="9.500"/><g class="in">${d}</g></svg>`, P = d => `<path d="${d}"/>`;
const ICON = { thin: P('M12 9.500c2 2-2 4 0 6s-1 3.500 0 5M15 8.500c2 2.200-2 4.300 0 6.500s-1 4.300 0 6.500M18 9.500c2 2-2 4 0 6s-1 3.500 0 5'), door: P('M11 21V9h8v12M9.500 21h11M16.500 15v.5'), camp: P('M15 21c-2.700 0-4.300-1.600-4.300-3.800 0-3.200 3-4 2.800-7.700 2.900 1.200 3.500 3.600 3.200 5 .7-.2 1.100-.8 1.200-1.500.9 1.200 1.400 2.800 1.400 4.200 0 2.200-1.600 3.800-4.300 3.800z'), lair: P('M9.500 19.500l-.8-7 3.300 2.500 3-5 3 5 3.300-2.500-.8 7z') };
const COLOR = { thin: ['#1f9ec2', '#ffe9a8'], door: ['#17383a', '#e8dcc0'], camp: ['#d8661c', '#ff9a3c'], lair: ['#a02c34', '#ff6a5a'], danger: ['#a02c34', '#bb242e'], mob: ['#c22', '#ff4a3c'] };

export function createCompass({ hud, game, player, rig, story }) {
  const W = game.will.state, D = game.save.data, arrows = [0, 1].map(() => { const e = document.createElement('div'); e.className = 'sense'; e.setAttribute('aria-hidden', 'true'); hud.append(e); return { e, on: false, type: '', at: '' }; });
  const box = document.createElement('div'), canvas = document.createElement('canvas'), k = canvas.getContext('2d'), base = document.createElement('canvas'), b = base.getContext('2d'); box.id = 'map'; box.hidden = true; box.setAttribute('aria-hidden', 'true'); box.append(canvas); hud.append(box);
  const SIZE = 176; canvas.width = canvas.height = SIZE; const V = new THREE.Vector3(), all = Array.from({ length: 24 }, () => ({ type: '', x: 0, z: 0, fresh: false, d: 0 })); let n = 0, stage = null, idle = 0, look = 0, tick = 0, plan = 0, ppm = 6, was = null, a = null, c = null, seen = false;
  const far = (x, z) => Math.hypot(player.pos.x - x, player.pos.z - z), put = (type, x, z, fresh = false) => { if (n >= all.length) return; const q = all[n++]; q.type = type; q.x = x; q.z = z; q.fresh = fresh; q.d = far(x, z); };
  const own = () => (W.known ||= {})[stage.place.id] ||= {};
  // whatever there is to know here, four times a second
  function gather() {
    n = 0; const id = stage.place.id, magic = stage.twin.world === 'magic', K = own(), t = game.thin, f = game.fight;
    if (t.at && t.allowed && game.will.haze && (magic || t.open)) put('thin', t.at.x, t.at.z);
    for (const d of stage.place.doors) if (d.to && d.at && !game.after.bars(d)) { let twice = false; for (let i = 0; i < n; i++) if (all[i].type === 'door' && Math.abs(all[i].x - d.x) + Math.abs(all[i].z - d.z) < 0.5) { twice = true; if (!D.places[d.to]) all[i].fresh = true; } if (!twice) put('door', d.x, d.z, !D.places[d.to]); }
    // The red fire warns on the map only. Never steer someone towards it.
    const den = magic && f.strong?.at;
    if (den && f.strong.den?.fire.visible && game.will.has('map')) {
      if (far(den.x, den.z) <= TUNE.strong.near) K.redFire = 1;
      if (K.redFire) put('danger', den.x, den.z);
    }
    const camps = TUNE.camps[id]; if (magic && Array.isArray(camps)) for (const q of camps) { if (!K[q.id] && far(q.x, q.z) < L.sense.known) K[q.id] = 1; if (K[q.id]) put('camp', q.x, q.z); }
    if (magic) { const m = f.keeper && !f.keeper.mob.up && f.keeper.boss?.den || f.keeper?.mob; if (m) { const id = f.keeper === f.host ? 'keeper' : f.keeper.mob.kind; if (!K[id] && far(m.x, m.z) < L.sense.known + 3) K[id] = 1; if (K[id] && !f.keeper.gone) put('lair', m.x, m.z); } for (const s of f.sleepers || []) { const e = stage.twin.sim.get(s.twin); if (!e) continue; if (!K[s.twin] && far(e.x, e.z) < L.sense.known) K[s.twin] = 1; if (K[s.twin] && e.step < 3) put('lair', e.x, e.z); } }
  }
  function inView(q, w, h) { V.set(q.x, land.at(q.x, q.z) + 0.9, q.z).project(rig.camera); return V.z < 1 && Math.abs(V.x) < 0.8 && Math.abs(V.y) < 0.9; }
  // the way over first, then a door that has just opened, then the nearest of the rest; never what can be seen from here
  function choose(w, h) {
    a = c = null; const skilled = game.will.shows('sense'); for (let i = 0; i < n; i++) { const q = all[i]; if (q.d < L.sense.far || inView(q, w, h) && q.d < 16) continue; if (!skilled && !(q.fresh && game.will.haze)) continue; if (q.type === 'thin') { a = q; continue; } if (q.type === 'mob' || q.type === 'danger') continue; const s = o => o.d - (o.fresh ? 99 : 0) - (o.type === 'door' ? 0 : 6); if (!c || s(q) < s(c)) c = q; }
  }
  function draw(o, q, w, h, real) {
    const on = !!q; if (o.on !== on) o.e.classList.toggle('on', o.on = on); if (!on) return; if (o.type !== q.type) { o.type = q.type; o.e.innerHTML = svg(ICON[q.type]); o.e.dataset.type = q.type; }
    const Z = game.pops.zone(w, h), l = Z.l + 16, r = Z.r - 16, t = Z.t + 16, d = Z.b - 16, x0 = (l + r) / 2, y0 = (t + d) / 2, y = rig.yaw, dx = q.x - player.pos.x, dz = q.z - player.pos.z; let sx = dx * Math.cos(y) - dz * Math.sin(y), sy = dx * Math.sin(y) + dz * Math.cos(y); const m = Math.min(sx ? (r - x0) / Math.abs(sx) : 1e9, sy ? (d - y0) / Math.abs(sy) : 1e9);
    // two that lie the same way stand side by side
    const at = `translate(${(x0 + sx * m).toFixed(0)}px,${(y0 + sy * m + (o === arrows[1] && a && Math.abs(Math.atan2(a.x - player.pos.x, a.z - player.pos.z) - Math.atan2(dx, dz)) < 0.35 ? 34 * (y0 + sy * m > y0 ? -1 : 1) : 0)).toFixed(0)}px)`; if (o.at !== at) o.e.style.transform = o.at = at; const turn = (Math.atan2(sy, sx) * 57.3).toFixed(0); if (o.turn !== turn) { o.turn = turn; o.e.querySelector('.tip').setAttribute('transform', `rotate(${turn} 15 15)`); } void real;
  }
  // walls and big things, seen from above; drawn anew every few seconds, since things fall over
  let cx = 0, cz = 0;
  function survey(magic) {
    // Cache just the neighbourhood. Leave enough margin to turn in place or walk 50m.
    if (stage.place.streetMap) {
      ppm = 1.5; cx = player.pos.x; cz = player.pos.z;
      base.width = base.height = 360;
      b.setTransform(ppm, 0, 0, ppm, 180 - cx * ppm, 180 - cz * ppm);
      stage.place.streetMap(b);
      return;
    }
    cx = cz = 0;
    const B = stage.place.bounds; ppm = SIZE / 2 / L.map.far[stage.place.rooms[stage.place.roomAt(player.pos.x, player.pos.z)]?.open ? 1 : 0]; const w = Math.min(1400, Math.ceil(B.w * ppm) + 8), h = Math.min(1400, Math.ceil(B.d * ppm) + 8); if (base.width !== w) base.width = w; if (base.height !== h) base.height = h; b.setTransform(1, 0, 0, 1, 0, 0); b.clearRect(0, 0, w, h); b.setTransform(ppm, 0, 0, ppm, w / 2, h / 2); b.strokeStyle = magic ? '#d9b05a66' : '#17383a66'; b.lineWidth = 0.18; b.strokeRect(-B.w / 2, -B.d / 2, B.w, B.d);
    for (const q of stage.world.rects) { if (!q || q.x > 900 || q.tag === 'npc') continue; const thing = q.tag && stage.twin.sim.get(q.tag); if (q.hw < 0.22 && q.hd < 0.22 && thing) continue; b.save(); b.translate(q.x, q.z); b.transform(q.c ?? 1, -(q.s ?? 0), q.s ?? 0, q.c ?? 1, 0, 0); b.fillStyle = magic ? thing ? '#8f86b0aa' : '#e6d4a4' : thing ? '#7a969399' : '#2f5557'; b.fillRect(-q.hw, -q.hd, q.hw * 2, q.hd * 2); b.restore(); }
  }
  function paint(magic) {
    const y = rig.yaw, cs = Math.cos(y), sn = Math.sin(y), R = SIZE / 2, i0 = magic ? 1 : 0; k.setTransform(1, 0, 0, 1, 0, 0); k.clearRect(0, 0, SIZE, SIZE); k.setTransform(cs, sn, -sn, cs, R, R); k.drawImage(base, -base.width / 2 - (player.pos.x - cx) * ppm, -base.height / 2 - (player.pos.z - cz) * ppm); k.setTransform(1, 0, 0, 1, 0, 0);
    let warning = null;
    for (let i = 0; i < n; i++) {
      const q = all[i];
      if (q.type === 'danger') warning = q;
      else dot(q.type, q.x, q.z, i0, R, cs, sn, true);
    }
    if (magic && game.will.has('who') && game.fight.mobs) for (const m of game.fight.mobs.list) if (m.up) dot('mob', m.x, m.z, 1, R, cs, sn, false);
    if (warning) dot('danger', warning.x, warning.z, i0, R, cs, sn, true);
    k.fillStyle = magic ? '#fff4d0' : '#0f2c2e'; k.beginPath(); k.moveTo(R, R - 11); k.lineTo(R + 7, R + 8); k.lineTo(R, R + 4); k.lineTo(R - 7, R + 8); k.fill();
  }
  // what lies further off waits at the rim
  function dot(type, x, z, i, R, cs, sn, rim) { const dx = (x - player.pos.x) * ppm, dz = (z - player.pos.z) * ppm; let sx = dx * cs - dz * sn, sy = dx * sn + dz * cs; const d = Math.hypot(sx, sy), e = R - 10; if (d > e) { if (!rim) return; sx *= e / d; sy *= e / d; } k.fillStyle = COLOR[type][i]; k.strokeStyle = i ? '#0e1026' : '#fff'; k.lineWidth = 2; k.beginPath(); if (type === 'danger') {
      k.moveTo(R + sx, R + sy - 10); k.lineTo(R + sx + 10, R + sy + 8); k.lineTo(R + sx - 10, R + sy + 8);
      k.closePath(); k.strokeStyle = '#ffdfa6'; k.fill(); k.stroke();
      k.fillStyle = '#fff'; k.fillRect(R + sx - 1.5, R + sy - 4, 3, 6); k.fillRect(R + sx - 1.5, R + sy + 3, 3, 3);
      return;
    }
    if (type === 'door') k.rect(R + sx - 5, R + sy - 5, 10, 10); else if (type === 'lair') { k.moveTo(R + sx, R + sy - 8); k.lineTo(R + sx + 8, R + sy + 6); k.lineTo(R + sx - 8, R + sy + 6); k.closePath(); } else k.arc(R + sx, R + sy, type === 'mob' ? 4.5 : 6, 0, 6.283); k.fill(); k.stroke(); }
  return {
    get arrows() { return arrows; }, get known() { return all.slice(0, n); }, get map() { return seen; },
    enter(s) { stage = s; look = plan = tick = idle = 0; n = 0; a = c = null; }, leave() { stage = null; n = 0; for (const o of arrows) o.e.classList.remove('on'), o.on = false; box.hidden = true; box.classList.remove('on'); seen = false; },
    update(dt, w, h) {
      if (!stage) return; const tw = stage.twin, magic = tw.world === 'magic', f = game.fight, active = tw.open || !!stage.place.streetMap, quiet = active && !tw.switching && !story() && !game.busy && !game.paused && !f.engaged && !f.target && !f.down && !game.faint.on && !player.hold;
      if ((look -= dt) <= 0) { look = 0.25; if (active) gather(); }
      // arrows: a moment of nothing else to do
      idle = quiet && !game.offer && !game.ui.speaking ? idle + dt : 0; if (idle > L.sense.idle) choose(w, h); else a = c = null; draw(arrows[0], a, w, h, !magic); draw(arrows[1], c, w, h, !magic);
      const show = quiet && game.will.shows('map'); if (show !== seen) { seen = show; if (show) { box.hidden = false; plan = 0; } box.classList.toggle('on', show); } if (!show) return;
      if (was !== magic) { was = magic; plan = 0; } if ((plan -= dt) <= 0 || stage.place.streetMap && far(cx, cz) > 50) { plan = stage.place.streetMap ? Infinity : 3; survey(magic); } if ((tick -= dt) <= 0) { tick = 0.066; paint(magic); }
    },
  };
}

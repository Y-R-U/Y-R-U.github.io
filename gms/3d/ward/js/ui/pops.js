// Numbers and words that jump out of a fight, and experience that flies off to the book. Daylight mending uses the same pool.
import { land } from '../engine/land.js';
import * as THREE from 'three';
import { SKILL_ICON, icon } from './icons.js';
const v = new THREE.Vector3(), still = matchMedia('(prefers-reduced-motion: reduce)');
export function createPops(hud) {
  const box = document.createElement('div'); box.id = 'pops'; box.setAttribute('aria-hidden', 'true'); hud.append(box); const free = [], live = new Set(); let turn = 0;
  for (let i = 0; i < 18; i++) { const e = document.createElement('span'); e.style.opacity = 0; box.append(e); free.push(e); }
  function show(html, cls, frames, ms, delay = 0) { const e = free.pop(); if (!e) return; e.className = cls; e.innerHTML = html; const a = e.animate(frames, { duration: ms, delay, easing: 'linear', fill: 'backwards' }); live.add(a); a.onfinish = a.oncancel = () => { live.delete(a); free.push(e); }; }
  // the largest upright piece of the picture that no button, bar or notch reaches into: each of them cuts off the side that costs least
  const Z = { l: 0, t: 0, r: 0, b: 0, w: 0, h: 0, at: -1e9 };
  function zone(w, h) {
    const now = performance.now(); if (Z.w === w && Z.h === h && now - Z.at < 400) return Z; const s = getComputedStyle(box), px = k => parseFloat(s[k]) || 0; Object.assign(Z, { l: px('paddingLeft') + 4, t: px('paddingTop') + 4, r: w - px('paddingRight') - 4, b: h - px('paddingBottom') - 4, w, h, at: now });
    for (const e of hud.querySelectorAll('button, #stick, #life, #map')) {
      if (e.closest('[hidden], #panel, #book, #ways')) continue; const q = e.getBoundingClientRect(); if (!q.width || q.right <= Z.l || q.left >= Z.r || q.bottom <= Z.t || q.top >= Z.b) continue;
      const W = Z.r - Z.l, H = Z.b - Z.t, cut = [(Z.r - q.right) * H, (q.left - Z.l) * H, (Z.b - q.bottom) * W, (q.top - Z.t) * W], i = cut.indexOf(Math.max(...cut)); if (i === 0) Z.l = q.right + 3; else if (i === 1) Z.r = q.left - 3; else if (i === 2) Z.t = q.bottom + 3; else Z.b = q.top - 3;
    } return Z;
  }
  const mid = (v, a, b) => a > b ? (a + b) / 2 : Math.max(a, Math.min(b, v));
  // where a point of the world is on the screen, moved so that `x` to either side, `up` and `down` of it stay in the free piece
  const at = (x, y, z, camera, w, h, sx, up, down) => { v.set(x, y, z).project(camera); if (v.z > 1) return null; const f = zone(w, h); return [mid((v.x + 1) / 2 * w, f.l + sx, f.r - sx), mid((1 - v.y) / 2 * h, f.t + up, f.b - down)]; };
  // up to five in two or three rows, above where they come from
  const ROWS = [[[0, -64]], [[-43, -62], [43, -62]], [[-43, -58], [43, -58], [0, -94]], [[-43, -58], [43, -58], [-43, -94], [43, -94]], [[-43, -58], [43, -58], [-43, -94], [43, -94], [0, -130]]], TOP = [90, 88, 120, 120, 156], SIDE = [42, 85, 85, 85, 85];
  const T = (x, y, s = 1) => `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%) scale(${s})`;
  return {
    mend(p,camera,w,h) {
      v.set(p.x,p.y,p.z).project(camera);
      if (Math.abs(v.x)>1 || Math.abs(v.y)>1 || v.z>1) return;
      const x=(1+v.x)*w/2, y=(1-v.y)*h/2;
      for (let i=0;i<(still.matches?1:7);i++) {
        const a=i*2.4, r=still.matches?0:22+i*4;
        show('✦','w mended',[
          {transform:T(x+Math.cos(a)*r,y+Math.sin(a)*r,.6),opacity:0},
          {transform:T(x+Math.cos(a)*r*.55,y+Math.sin(a)*r*.55,1),opacity:1,offset:.45},
          {transform:T(x,y,.9),opacity:0},
        ],650,i*24);
      }
    },
    // what a blow took
    hurt(m, n, big, camera, w, h) { const q = at(m.x, land.at(m.x, m.z) + Math.min(1.5, m.def.height * m.size * 0.8), m.z, camera, w, h, big ? 58 : 50, big ? 64 : 58, 14); if (!q) return; const s = turn++ % 2 ? 1 : -1, d = s * (18 + turn * 7 % 14), k = big ? 1.5 : 1; show(String(Math.max(1, Math.round(n))), big ? 'n big' : 'n', [{ transform: T(q[0], q[1], 0.4 * k), opacity: 1 }, { transform: T(q[0] + d * 0.6, q[1] - 34, 1.25 * k), opacity: 1, offset: 0.16 }, { transform: T(q[0] + d, q[1] - 42, k), opacity: 1, offset: 0.5 }, { transform: T(q[0] + d * 1.2, q[1] - 30, 0.8 * k), opacity: 0 }], 720); },
    word(text, cls, p, camera, w, h) { const q = p ? at(p.x, p.y, p.z, camera, w, h, text.length * 5 + 8, 58, 14) : [w / 2, h * 0.4]; if (q) show(text, 'w ' + cls, [{ transform: T(q[0], q[1], 0.6), opacity: 0 }, { transform: T(q[0], q[1] - 16, 1.08), opacity: 1, offset: 0.15 }, { transform: T(q[0], q[1] - 30, 1), opacity: 1, offset: 0.7 }, { transform: T(q[0], q[1] - 46, 1), opacity: 0 }], 1100); },
    // list: [[skill, points]]; out of the creature, a moment in the air so that it can be read, then into the book
    xp(list, p, to, camera, w, h) {
      const n = Math.min(5, list.length), f = zone(w, h), q = at(p.x, p.y, p.z, camera, w, h, SIDE[n - 1], TOP[n - 1], -36) || [(f.l + f.r) / 2, mid(h / 2, f.t + TOP[n - 1], f.b + 36)]; list.slice(0, n).forEach(([skill, points], i) => {
        const x = q[0] + ROWS[n - 1][i][0], y = q[1] + ROWS[n - 1][i][1], d = still.matches ? 0 : i * 70;
        show(`${icon(SKILL_ICON[skill])}<b>+${Math.max(1, Math.round(points))}</b>`, 'x ' + skill, [{ transform: T(q[0], q[1], 0.2), opacity: 0, easing: 'cubic-bezier(.2,1.4,.5,1)' }, { transform: T(x, y, 1), opacity: 1, offset: 0.2 }, { transform: T(x, y - 8, 1), opacity: 1, offset: 0.68, easing: 'cubic-bezier(.6,0,.9,.4)' }, { transform: T(to[0], to[1], 0.35), opacity: 0.9, offset: 0.98 }, { transform: T(to[0], to[1], 0.2), opacity: 0 }], 1700, d);
      });
    },
    zone, clear() { for (const a of [...live]) a.cancel(); },
  };
}

// Numbers and words that jump out of a fight, and experience that flies off to the book. Only used in the magical world.
import { land } from '../engine/land.js';
import * as THREE from 'three';
import { SKILL_ICON, icon } from './icons.js';
const v = new THREE.Vector3(), still = matchMedia('(prefers-reduced-motion: reduce)');
export function createPops(hud) {
  const box = document.createElement('div'); box.id = 'pops'; box.setAttribute('aria-hidden', 'true'); hud.append(box); const free = [], live = new Set(); let turn = 0;
  for (let i = 0; i < 18; i++) { const e = document.createElement('span'); e.style.opacity = 0; box.append(e); free.push(e); }
  function show(html, cls, frames, ms, delay = 0) { const e = free.pop(); if (!e) return; e.className = cls; e.innerHTML = html; const a = e.animate(frames, { duration: ms, delay, easing: 'linear', fill: 'backwards' }); live.add(a); a.onfinish = a.oncancel = () => { live.delete(a); free.push(e); }; }
  const at = (x, y, z, camera, w, h) => { v.set(x, y, z).project(camera); return v.z > 1 ? null : [Math.max(30, Math.min(w - 30, (v.x + 1) / 2 * w)), Math.max(70, Math.min(h - 60, (1 - v.y) / 2 * h))]; };
  const T = (x, y, s = 1) => `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%) scale(${s})`;
  return {
    // what a blow took
    hurt(m, n, big, camera, w, h) { const q = at(m.x, land.at(m.x, m.z) + Math.min(1.5, m.def.height * m.size * 0.8), m.z, camera, w, h); if (!q) return; const s = turn++ % 2 ? 1 : -1, d = s * (18 + turn * 7 % 14), k = big ? 1.5 : 1; show(String(Math.max(1, Math.round(n))), big ? 'n big' : 'n', [{ transform: T(q[0], q[1], 0.4 * k), opacity: 1 }, { transform: T(q[0] + d * 0.6, q[1] - 34, 1.25 * k), opacity: 1, offset: 0.16 }, { transform: T(q[0] + d, q[1] - 42, k), opacity: 1, offset: 0.5 }, { transform: T(q[0] + d * 1.2, q[1] - 30, 0.8 * k), opacity: 0 }], 720); },
    word(text, cls, p, camera, w, h) { const q = p ? at(p.x, p.y, p.z, camera, w, h) : [w / 2, h * 0.4]; if (q) show(text, 'w ' + cls, [{ transform: T(q[0], q[1], 0.6), opacity: 0 }, { transform: T(q[0], q[1] - 16, 1.08), opacity: 1, offset: 0.15 }, { transform: T(q[0], q[1] - 30, 1), opacity: 1, offset: 0.7 }, { transform: T(q[0], q[1] - 46, 1), opacity: 0 }], 1100); },
    // list: [[skill, points]]; out of the creature, a moment in the air so that it can be read, then into the book
    xp(list, p, to, camera, w, h) {
      const q = at(p.x, p.y, p.z, camera, w, h) || [w / 2, h / 2], n = list.length; list.forEach(([skill, points], i) => {
        const a = (i / Math.max(1, n - 1) - 0.5) * Math.min(2.2, n * 0.55), r = Math.min(120, w * 0.26), x = Math.max(44, Math.min(w - 44, q[0] + Math.sin(a) * r)), y = q[1] - 40 - Math.cos(a) * r * 0.7 - (i % 2) * 20, d = still.matches ? 0 : i * 70;
        show(`${icon(SKILL_ICON[skill])}<b>+${Math.max(1, Math.round(points))}</b>`, 'x ' + skill, [{ transform: T(q[0], q[1], 0.2), opacity: 0, easing: 'cubic-bezier(.2,1.4,.5,1)' }, { transform: T(x, y, 1), opacity: 1, offset: 0.2 }, { transform: T(x, y - 8, 1), opacity: 1, offset: 0.68, easing: 'cubic-bezier(.6,0,.9,.4)' }, { transform: T(to[0], to[1], 0.35), opacity: 0.9, offset: 0.98 }, { transform: T(to[0], to[1], 0.2), opacity: 0 }], 1700, d);
      });
    },
    clear() { for (const a of [...live]) a.cancel(); },
  };
}

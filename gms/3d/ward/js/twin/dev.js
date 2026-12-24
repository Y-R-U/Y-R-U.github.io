// Only loaded with ?dev=1: a button to switch, one to feel it coming, one to put everything back, and tap to hit.
import * as THREE from 'three';
export function devTools({ twin, camera, surface, hud, npcs, player }) {
  const bar = document.createElement('div'); bar.id = 'dev'; bar.style.cssText = 'position:absolute;top:calc(env(safe-area-inset-top,0px) + 10px);left:50%;transform:translateX(-50%);display:flex;gap:6px;pointer-events:auto;z-index:5';
  const button = (text, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.style.cssText = 'font:600 13px system-ui;padding:9px 11px;border:0;border-radius:10px;background:#12262bcc;color:#dff;touch-action:manipulation'; b.addEventListener('pointerdown', e => e.stopPropagation()); b.addEventListener('click', fn); bar.append(b); return b; };
  let sense = null;
  button('Switch', () => twin.switchWorld(twin.world === 'real' ? 'magic' : 'real', { reason: 'debug' }));
  button('Sense', () => { if (sense?.active) sense.cancel(); else sense = twin.foreshadow(8, 0.8); });
  button('Repair', () => twin.repairAll('debug'));
  hud.append(bar);
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let t = null;
  surface.addEventListener('pointerdown', e => { t = t ? { many: true } : { x: e.clientX, y: e.clientY, at: performance.now(), id: e.pointerId }; });
  surface.addEventListener('pointercancel', () => { t = null; });
  surface.addEventListener('pointerup', e => {
    const q = t; t = null; if (!q || q.many || q.id !== e.pointerId || performance.now() - q.at > 350 || Math.hypot(e.clientX - q.x, e.clientY - q.y) > 12 || npcs.pick(e.clientX, e.clientY)) return;
    const r = surface.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(ndc, camera);
    const hit = twin.pick(ray.ray); if (!hit) return; const en = twin.sim.get(hit.id); twin.hit(hit.id, en.max * 0.34, { x: en.x - player.pos.x, z: en.z - player.pos.z });
  });
}

// Only with ?dev=1: go anywhere, switch, spawn, heal, set levels, wipe the save. Taps still hit things, as in js/twin/dev.js.
import * as THREE from 'three';
import { SKILLS } from './skills.js';
export function devTools({ game, camera, surface, hud, player, ward, places, loadPlace }) {
  const css = document.createElement('style'); css.textContent = `#dev{position:absolute;top:calc(env(safe-area-inset-top,0px) + 58px);left:50%;transform:translateX(-50%);z-index:5;pointer-events:none;width:min(330px,74vw)}#hud #dev button,#dev select{font:600 13px system-ui;padding:9px 10px;border:0;border-radius:10px;background:#12262be0;color:#dff;touch-action:manipulation;pointer-events:auto}#dev>div{display:flex;flex-wrap:wrap;gap:5px;margin-top:5px;max-height:56vh;overflow:auto}`; document.head.append(css);
  const root = document.createElement('div'); root.id = 'dev'; const body = document.createElement('div'); body.hidden = true; hud.append(root); root.addEventListener('pointerdown', e => e.stopPropagation());
  const button = (to, text, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.addEventListener('click', () => fn(b)); to.append(b); return b; };
  const select = (list, fn) => { const s = document.createElement('select'); for (const [v, t] of list) s.add(new Option(t, v)); s.addEventListener('change', () => { if (s.value) fn(s.value); s.selectedIndex = 0; }); body.append(s); return s; };
  button(root, 'Dev', () => { body.hidden = !body.hidden; }); root.append(body); const twin = () => ward.twin; let sense = null;
  button(body, 'Switch', () => game.episode.call(twin().world === 'real' ? 'magic' : 'real', { reason: 'debug' })); button(body, 'Sense', () => { if (sense?.active) sense.cancel(); else sense = twin().foreshadow(8, 0.8); });
  button(body, 'Repair', () => twin().repairAll('debug')); button(body, 'Heal', () => game.fight.fill()); button(body, 'Auto on', b => { game.episode.auto = !game.episode.auto; b.textContent = game.episode.auto ? 'Auto on' : 'Auto off'; });
  const spots = select([['', 'Go to...']], async v => { const [p, s] = v.split('/'); if (p === ward.stage.place.id) { const q = ward.stage.place.spawns[s]; ward.pose({ x: q.x, z: q.z, yaw: q.yaw }); } else await game.go(p, s); }); (async () => { for (const p of places) for (const s of Object.keys((await loadPlace(p)).spawns)) spots.add(new Option(`${p}: ${s}`, `${p}/${s}`)); })();
  select([['', 'Spawn...'], ['mouse', 'mouse'], ['rat', 'rat'], ['thorn', 'thornling'], ['king', 'king']], k => { const y = ward.rig.yaw; game.fight.mobs.spawn(k, { x: player.pos.x - Math.sin(y) * 2.2, z: player.pos.z - Math.cos(y) * 2.2, level: Math.max(1, game.skills.level('striking')) }); });
  select([['', 'All levels...'], ...[1, 5, 10, 20, 40, 60, 99].map(l => [l, 'level ' + l])], l => { for (const s of SKILLS) game.skills.set(s.id, +l); game.fight.fill(); });
  button(body, 'Reset save', () => { game.save.reset(); location.reload(); });
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let t = null;
  surface.addEventListener('pointerdown', e => { t = t ? { many: true } : { x: e.clientX, y: e.clientY, at: performance.now(), id: e.pointerId }; }); surface.addEventListener('pointercancel', () => { t = null; });
  surface.addEventListener('pointerup', e => {
    const q = t; t = null; if (!q || q.many || q.id !== e.pointerId || performance.now() - q.at > 350 || Math.hypot(e.clientX - q.x, e.clientY - q.y) > 12 || ward.npcs?.pick(e.clientX, e.clientY) || game.tapUsed(e)) return;
    const r = surface.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(ndc, camera);
    const hit = twin().pick(ray.ray); if (!hit) return; const en = twin().sim.get(hit.id); twin().hit(hit.id, en.max * 0.34, { x: en.x - player.pos.x, z: en.z - player.pos.z });
  });
}

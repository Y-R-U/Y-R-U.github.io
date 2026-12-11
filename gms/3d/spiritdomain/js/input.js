// Keyboard, mouse and touch -> one input record per sim step. Edge actions are latched until a step consumes them.
// Touch: a floating stick that rests bottom-left; the action buttons live in the HUD and call hold()/press(). setSide(true)
// mirrors everything. Aim is 0,0 (auto-aim) on touch and whenever the keyboard, not the mouse, started the attack.
export const KEYS = { attack: ['Space', 'KeyJ', 'KeyZ'], dash: ['ShiftLeft', 'ShiftRight', 'KeyK'], expand: ['KeyE'], skill1: ['KeyQ', 'KeyU', 'Digit1'], skill2: ['KeyR', 'KeyI', 'Digit2'], interact: ['KeyF'] };
export function createInput({ root, groundAt, playerPos }) {
  const keys = new Set(), edge = { attack: false, dash: false, expand: false, interact: false, skill1: false, skill2: false };
  const out = { mx: 0, mz: 0, aimX: 0, aimZ: 0, attack: false, dash: false, skill1: false, skill2: false, expand: false, interact: false };
  const el = document.createElement('div'); el.id = 'touch'; el.innerHTML = '<div id="joy"><i></i></div>'; root.appendChild(el);
  const joy = el.querySelector('#joy'), knob = joy.querySelector('i'), act = {}; for (const k in KEYS) for (const c of KEYS[k]) act[c] = k;
  let pid = null, ox = 0, oy = 0, jx = 0, jy = 0, held = false, keyHeld = false, mouse = false, mX = 0, mY = 0, moved = -1e9, mouseAim = false, swapped = false, enabled = true;
  const R = 52, MAP = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r' };
  const typing = (e) => e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName);
  const release = () => { pid = null; jx = jy = 0; knob.style.transform = ''; joy.classList.remove('on'); joy.style.left = joy.style.top = joy.style.right = joy.style.bottom = ''; };
  const touchMode = () => document.body.classList.add('touch'), isTouch = () => document.body.classList.contains('touch');
  const clear = () => { keys.clear(); mouse = held = keyHeld = false; release(); for (const k in edge) edge[k] = false; };
  addEventListener('keydown', (e) => {
    if (typing(e)) return;
    if (MAP[e.code]) { keys.add(MAP[e.code]); if (enabled) e.preventDefault(); return; }
    if (e.code === 'Space' && enabled) e.preventDefault();
    if (e.repeat || !enabled || e.metaKey || e.ctrlKey) return; const a = act[e.code]; if (!a) return;
    edge[a] = true; if (a === 'attack') { keyHeld = true; mouseAim = false; } else if (performance.now() - moved > 2500) mouseAim = false;
  });
  addEventListener('keyup', (e) => { if (MAP[e.code]) keys.delete(MAP[e.code]); if (act[e.code] === 'attack') keyHeld = false; });
  addEventListener('blur', clear);
  root.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button') || !enabled) return;
    if (e.pointerType === 'mouse') { mX = e.clientX; mY = e.clientY; mouseAim = true; if (e.button === 2) edge.dash = true; else if (e.button === 0) { mouse = true; edge.attack = true; } return; }
    touchMode(); const onSide = swapped ? e.clientX > innerWidth * 0.45 : e.clientX < innerWidth * 0.55;
    if (pid !== null || !onSide) return;
    pid = e.pointerId; ox = e.clientX; oy = e.clientY; try { root.setPointerCapture(pid); } catch { /* synthetic */ }
    joy.classList.add('on'); joy.style.left = ox - 60 + 'px'; joy.style.top = oy - 60 + 'px'; joy.style.right = joy.style.bottom = 'auto'; e.preventDefault();
  });
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') { if (Math.hypot(e.clientX - mX, e.clientY - mY) > 2) { moved = performance.now(); if (!keyHeld) mouseAim = true; } mX = e.clientX; mY = e.clientY; return; }
    if (e.pointerId !== pid) return;
    let dx = e.clientX - ox, dy = e.clientY - oy; const d = Math.hypot(dx, dy); if (d > R) { dx *= R / d; dy *= R / d; }
    jx = dx / R; jy = dy / R; knob.style.transform = `translate(${dx}px,${dy}px)`;
  });
  const up = (e) => { if (e.pointerType === 'mouse') mouse = false; else if (e.pointerId === pid) release(); };
  addEventListener('pointerup', up); addEventListener('pointercancel', up); root.addEventListener('contextmenu', (e) => e.preventDefault());
  if (matchMedia('(pointer: coarse)').matches) touchMode();
  const g = {};
  return {
    read() {
      out.mx = (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0); out.mz = (keys.has('d') ? 1 : 0) - (keys.has('u') ? 1 : 0);
      if (pid !== null && Math.hypot(jx, jy) > 0.16) { out.mx = jx; out.mz = jy; }
      for (const k in edge) { out[k] = edge[k]; edge[k] = false; }
      if (mouse || held || keyHeld) out.attack = true;
      out.aimX = out.aimZ = 0;
      if (mouseAim && !isTouch() && (out.attack || out.skill1 || out.skill2)) { groundAt(mX, mY, g); const p = playerPos(); out.aimX = g.x - p.x; out.aimZ = g.z - p.z; }
      return out;
    },
    press(k) { edge[k] = true; }, hold(v) { held = v; if (v) edge.attack = true; }, touchMode, clear,
    enable(v) { enabled = v; if (!v) clear(); document.body.classList.toggle('playing', v); },
    setSide(s) { swapped = !!s; document.body.classList.toggle('swap', swapped); },
    get swapped() { return swapped; },
  };
}

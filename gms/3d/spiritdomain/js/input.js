// Keyboard, mouse and touch -> one input record per sim step. Edge actions are latched until a step consumes them.
// Touch: a floating stick that rests bottom-left and an attack button bottom-right; setSide(true) swaps them.
export function createInput({ root, groundAt, playerPos }) {
  const keys = new Set(), edge = { attack: false, dash: false, expand: false, interact: false, skill1: false, skill2: false };
  const out = { mx: 0, mz: 0, aimX: 0, aimZ: 0, attack: false, dash: false, skill1: false, skill2: false, expand: false, interact: false };
  const el = document.createElement('div'); el.id = 'touch';
  el.innerHTML = '<div id="joy"><i></i></div><button id="atk" aria-label="Attack"><svg viewBox="0 0 16 16" shape-rendering="crispEdges"><path fill="#fff" d="M12 1h3v3h-1v1h-1v1h-1v1h-1v1h-1v1H9v1H8v1H7v1H6v-1H5v-1H4V9h1V8h1V7h1V6h1V5h1V4h1V3h1V2h1zM2 9h2v1h1v1h1v1h1v2H6v-1H5v-1H4v1H3v1H2v1H1v-2h1v-1h1v-1H2z"/></svg></button><button id="dsh" aria-label="Dash"><svg viewBox="0 0 16 16" shape-rendering="crispEdges"><path fill="#fff" d="M3 3h2v1h1v1h1v1h1v1h1v2H8v1H7v1H6v1H5v1H3v-2h1v-1h1V9h1V7H5V6H4V5H3zM9 3h2v1h1v1h1v1h1v1h1v2h-1v1h-1v1h-1v1h-1v1H9v-2h1v-1h1V9h1V7h-1V6h-1V5H9z"/></svg></button>';
  root.appendChild(el);
  const joy = el.querySelector('#joy'), knob = joy.querySelector('i'), atk = el.querySelector('#atk'), dsh = el.querySelector('#dsh');
  let pid = null, ox = 0, oy = 0, jx = 0, jy = 0, atkHeld = false, mouse = false, mX = 0, mY = 0, swapped = false;
  const R = 52, MAP = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r' };
  const typing = (e) => e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName);
  const release = () => { pid = null; jx = jy = 0; knob.style.transform = ''; joy.classList.remove('on'); joy.style.left = joy.style.top = joy.style.right = joy.style.bottom = ''; };
  const touchMode = () => document.body.classList.add('touch');
  addEventListener('keydown', (e) => {
    if (typing(e)) return;
    if (MAP[e.code]) { keys.add(MAP[e.code]); e.preventDefault(); return; }
    if (e.code === 'Space') e.preventDefault();
    if (e.repeat) return;
    if (e.code === 'Space' || e.code === 'KeyE') edge.expand = true;
    if (e.code === 'KeyJ' || e.code === 'KeyZ') edge.attack = true;
    if (e.code.startsWith('Shift') || e.code === 'KeyK') edge.dash = true;
  });
  addEventListener('keyup', (e) => { if (MAP[e.code]) keys.delete(MAP[e.code]); });
  addEventListener('blur', () => { keys.clear(); mouse = false; release(); atkHeld = false; });
  root.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    if (e.pointerType === 'mouse') { if (e.button === 2) edge.dash = true; else if (e.button === 0) { mouse = true; edge.attack = true; } mX = e.clientX; mY = e.clientY; return; }
    touchMode();
    const onSide = swapped ? e.clientX > innerWidth * 0.45 : e.clientX < innerWidth * 0.55;
    if (pid !== null || !onSide) return;
    pid = e.pointerId; ox = e.clientX; oy = e.clientY; try { root.setPointerCapture(pid); } catch { /* synthetic */ }
    joy.classList.add('on'); joy.style.left = ox - 60 + 'px'; joy.style.top = oy - 60 + 'px'; joy.style.right = joy.style.bottom = 'auto'; e.preventDefault();
  });
  root.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') { mX = e.clientX; mY = e.clientY; return; }
    if (e.pointerId !== pid) return;
    let dx = e.clientX - ox, dy = e.clientY - oy; const d = Math.hypot(dx, dy); if (d > R) { dx *= R / d; dy *= R / d; }
    jx = dx / R; jy = dy / R; knob.style.transform = `translate(${dx}px,${dy}px)`;
  });
  const up = (e) => { if (e.pointerType === 'mouse') mouse = false; else if (e.pointerId === pid) release(); };
  root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up); root.addEventListener('contextmenu', (e) => e.preventDefault());
  atk.addEventListener('pointerdown', (e) => { touchMode(); edge.attack = true; atkHeld = true; e.preventDefault(); });
  for (const t of ['pointerup', 'pointercancel', 'pointerleave']) atk.addEventListener(t, () => { atkHeld = false; });
  dsh.addEventListener('pointerdown', (e) => { touchMode(); edge.dash = true; e.preventDefault(); });
  if (matchMedia('(pointer: coarse)').matches) touchMode();
  const g = {};
  return {
    read() {
      out.mx = (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0); out.mz = (keys.has('d') ? 1 : 0) - (keys.has('u') ? 1 : 0);
      if (pid !== null && Math.hypot(jx, jy) > 0.16) { out.mx = jx; out.mz = jy; }
      for (const k in edge) { out[k] = edge[k]; edge[k] = false; }
      if (mouse || atkHeld) out.attack = true;
      out.aimX = out.aimZ = 0;
      if (mouse || (out.attack && mX && !document.body.classList.contains('touch'))) { groundAt(mX, mY, g); const p = playerPos(); out.aimX = g.x - p.x; out.aimZ = g.z - p.z; }
      return out;
    },
    press(k) { edge[k] = true; },
    setSide(s) { swapped = !!s; document.body.classList.toggle('swap', swapped); },
    get swapped() { return swapped; },
  };
}

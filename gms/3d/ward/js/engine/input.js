// Pointer and keyboard input. Every touch has one role: stick, look, pinch, rest or idle.
const STICK_R = 56, DEAD = 0.1, DECIDE = 10, COMMIT = 24, REST_SLOP = 16;

export function createInput(surface, { isThird, onStick, onAction, mouseLook = () => false, lockError, onFire }) {
  const ptrs = new Map(), keys = new Set();
  const ours = e => e.target === document.body || e.target === document.documentElement || !!e.target.closest?.('#view, #hud, #loading');
  let lookX = 0, lookY = 0, zoom = 0, pair = null, drive = null;

  const zoneHasStick = (x, y) => {
    const w = surface.clientWidth, h = surface.clientHeight;
    return h > w ? x < w * 0.5 && y > h * 0.45 : x < w * 0.45 && y > h * 0.22;
  };
  const withRole = (...roles) => [...ptrs.values()].filter(p => roles.includes(p.role));
  const stickPointer = () => withRole('stick')[0];
  const rebase = p => { p.sx = p.lx = p.x; p.sy = p.ly = p.y; };
  const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const travel = p => Math.hypot(p.x - p.sx, p.y - p.sy);

  function startPinch(a, b) {
    for (const p of [a, b]) { if (p.role !== 'rest') p.home = p.role; p.role = 'pinch'; }
    pair = { a, b, d: gap(a, b), pinch: true };
  }
  function endPair() {
    if (!pair) return;
    if (pair.pinch) for (const p of [pair.a, pair.b]) if (ptrs.has(p.id)) { p.role = 'rest'; rebase(p); }
    pair = null;
  }
  // One finger on each side pressed together may be a pinch or move+look. Both are held back
  // until one has travelled far enough to tell.
  function judgePair() {
    const { a, b } = pair, far = Math.max(travel(a), travel(b));
    if (far < DECIDE) return;
    const dx = b.sx - a.sx, dy = b.sy - a.sy, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l;
    const ra = -((a.x - a.sx) * ux + (a.y - a.sy) * uy), rb = (b.x - b.sx) * ux + (b.y - b.sy) * uy;
    if (ra * rb > 0 && Math.min(Math.abs(ra), Math.abs(rb)) >= 2 && Math.abs(ra + rb) > 0.6 * (travel(a) + travel(b))) startPinch(a, b);
    else if (far >= COMMIT) { for (const p of [a, b]) if (p.role === 'look') rebase(p); pair = null; }
  }
  function showStick() {
    const p = stickPointer();
    onStick(p ? { x: p.sx, y: p.sy, dx: p.x - p.sx, dy: p.y - p.sy, r: STICK_R } : null);
  }

  function down(e) {
    if (ptrs.has(e.pointerId)) drop(e.pointerId);
    try { surface.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
    const p = { id: e.pointerId, touch: e.pointerType !== 'mouse', x: e.clientX, y: e.clientY, t: performance.now() };
    rebase(p);
    const looks = withRole('look', 'rest'), stick = stickPointer(), third = isThird() && p.touch;
    p.role = p.touch && !stick && !pair && zoneHasStick(p.x, p.y) ? 'stick' : 'look';
    ptrs.set(p.id, p);
    if (pair) p.role = 'idle';
    else if (p.role === 'look' && looks.length) { if (third) startPinch(looks[0], p); else p.role = 'idle'; }
    else if (third) {
      const other = p.role === 'look' ? stick : looks[0];
      if (other && p.t - other.t < 300 && travel(other) < DECIDE) { rebase(other); pair = { a: other, b: p, pinch: false }; }
    }
    showStick();
  }
  function move(e) {
    const p = ptrs.get(e.pointerId); if (!p) return;
    p.x = e.clientX; p.y = e.clientY;
    if (pair && !pair.pinch && (p === pair.a || p === pair.b)) judgePair();
    else if (p.role === 'pinch' && pair) {
      const d = Math.max(20, gap(pair.a, pair.b)); zoom -= Math.log(d / Math.max(20, pair.d)); pair.d = d;
    } else if (p.role === 'rest' && travel(p) > REST_SLOP) {
      p.role = p.home === 'stick' && !stickPointer() ? 'stick' : withRole('look').length ? 'idle' : 'look'; rebase(p);
    } else if (p.role === 'look') { lookX += p.x - p.lx; lookY += p.y - p.ly; p.lx = p.x; p.ly = p.y; }
    else if (p.role === 'stick') {
      const d = travel(p), lim = STICK_R * 1.6;       // the base trails a thumb that wanders off
      if (d > lim) { const k = 1 - lim / d; p.sx += (p.x - p.sx) * k; p.sy += (p.y - p.sy) * k; }
    }
    showStick();
  }
  function drop(id) {
    const p = ptrs.get(id); if (!p) return;
    ptrs.delete(id);
    if (pair && (pair.a === p || pair.b === p)) endPair();
    if (p.role === 'look') { const next = withRole('idle')[0]; if (next) { next.role = 'look'; rebase(next); } }
    showStick();
  }
  function releaseAll() { ptrs.clear(); keys.clear(); pair = drive = null; lookX = lookY = zoom = 0; showStick(); }

  let fallback = false, pending = false;
  const locked = () => document.pointerLockElement === surface;
  function unlock() {
    pending = fallback = false;
    if (locked()) document.exitPointerLock();
  }
  // Some browsers allow mouse motion but decline exclusive capture.
  function denied() {
    if (!pending) return;
    pending = false;
    if (mouseLook()) { fallback = true; lockError?.(); }
  }
  document.addEventListener('pointerlockerror', denied);
  document.addEventListener('pointerlockchange', () => {
    if (locked() && (!pending || !mouseLook())) unlock();
    pending = fallback = false;
  });
  document.addEventListener('mousemove', e => {
    if ((locked() || fallback && surface.contains(e.target)) && mouseLook()) {
      lookX += e.movementX; lookY += e.movementY;
    }
  });
  surface.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button !== 0 || !mouseLook()) return;
    e.stopImmediatePropagation();
    if (locked() || fallback) { onFire?.(); return; }
    capture();
  }, true);
  function capture() {
    if (pending || locked() || !mouseLook()) return;
    pending = true;
    if (!surface.requestPointerLock) return denied();
    try { surface.requestPointerLock()?.catch(denied); } catch { denied(); }
  }
  addEventListener('blur', unlock);
  addEventListener('keydown', e => { if (e.code === 'Escape') unlock(); });
  surface.addEventListener('pointerdown', down);
  surface.addEventListener('pointermove', move);
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) surface.addEventListener(t, e => drop(e.pointerId));
  surface.addEventListener('contextmenu', e => e.preventDefault());
  surface.addEventListener('wheel', e => {
    e.preventDefault();
    if (isThird()) zoom += Math.max(-0.4, Math.min(0.4, e.deltaY * (e.deltaMode ? 0.04 : e.ctrlKey ? 0.01 : 0.0014)));
  }, { passive: false });
  // Belt and braces for iOS: when the last finger is gone, no touch pointer may survive.
  const sweep = e => { if (!e.touches.length) for (const p of [...ptrs.values()]) if (p.touch) drop(p.id); };
  addEventListener('touchend', sweep); addEventListener('touchcancel', sweep);
  surface.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
  document.addEventListener('touchmove', e => { if (ours(e) && !e.target.closest?.('#panel')) e.preventDefault(); }, { passive: false });
  for (const t of ['gesturestart', 'gesturechange', 'dblclick', 'selectstart']) document.addEventListener(t, e => { if (ours(e)) e.preventDefault(); }, { passive: false });
  addEventListener('blur', releaseAll); addEventListener('pagehide', releaseAll);
  document.addEventListener('visibilitychange', () => { if (document.hidden) releaseAll(); });

  const ACT = { KeyV: 'view', KeyF: 'fullscreen', KeyR: 'autorun', KeyT: 'sprint', KeyP: 'settings', Escape: 'close' };
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || !ours(e)) return;
    if (e.code !== 'Escape' && (e.target.isContentEditable || e.target.closest?.('input, textarea, select'))) return;
    if (e.code !== 'Escape' && (document.querySelector('#book:not([hidden])') ||
      e.code !== 'KeyP' && document.querySelector('#panel:not([hidden])'))) return;
    if (e.code === 'KeyF' && document.querySelector('#bAside:not([hidden])')) return;
    if (ACT[e.code]) { if (!e.repeat) onAction(ACT[e.code]); return; }
    if (e.target.closest?.('#panel')) return;
    if (/^(Arrow|Key[WASD]$|Shift)/.test(e.code)) { keys.add(e.code); if (e.code.startsWith('Arrow')) e.preventDefault(); }
  });
  addEventListener('keyup', e => keys.delete(e.code));

  const out = { x: 0, y: 0, active: false, run: false };
  return {
    // x right, y forward, length 0..1
    movement() {
      const k = (...c) => c.some(x => keys.has(x)) ? 1 : 0;
      let x = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'), y = k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown');
      const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
      const p = stickPointer();
      if (p && !(pair && !pair.pinch)) {
        const dx = (p.x - p.sx) / STICK_R, dy = (p.y - p.sy) / STICK_R, d = Math.hypot(dx, dy);
        if (d > DEAD) { const m = Math.min(1, (d - DEAD) / (1 - DEAD)) ** 1.25; x = dx / d * m; y = -dy / d * m; }
      }
      out.pushed = x !== 0 || y !== 0; if (!out.pushed && drive) { x = drive.x; y = drive.y; }
      out.x = x; out.y = y; out.active = x !== 0 || y !== 0; out.run = keys.has('ShiftLeft') || keys.has('ShiftRight');
      return out;
    },
    // walking to a touched place steers as the stick would; a real push comes first
    drive(d) { drive = d; }, pushed() { return this.movement().pushed; },
    // a thumb on a button that slides also turns the view
    addLook(x, y) { lookX += x; lookY += y; },
    takeLook() { if ((locked() || fallback) && !mouseLook()) unlock(); const r = { x: lookX, y: lookY }; lookX = lookY = 0; return r; },
    takeZoom() { const z = zoom; zoom = 0; return z; },
    viewChanged() { if (!isThird()) endPair(); showStick(); },
    get looking() { return locked() || fallback; },
    capture,
    releaseAll() { unlock(); releaseAll(); },
    get pinching() { return !!pair?.pinch; },
    debug: () => ({ roles: [...ptrs.values()].map(p => p.role), pinch: !!pair?.pinch, pending: !!pair && !pair.pinch, keys: [...keys] }),
  };
}

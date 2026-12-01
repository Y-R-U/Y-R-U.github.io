// Check alert (checkalert agent, Aaron 2026-10-31): "when in check a check popup shows up to make it
// super obvious, after a few seconds move it above or below the board".
//
// The board draws the red king square, the checker tint and the red links itself (board.js
// refreshOverlays) and emits 'check' {king, color, checkers[], double, key, popup} once the move
// animation / battle has landed, and null when the check is gone. This module (attached once to
// the shared board in boardhost.js, so bot games, online games, puzzles and lessons all get it)
// turns that into:
//   a small "CHECK" badge just above the king in check (below it at the top edge), following the
//   king as the camera moves, until the check is resolved (Aaron 2026-12-01: the big centre card
//   covered the board — dropped).
//   Checkmate: no card or badge (the result sheet / puzzle celebration takes over); board visuals stay.
// Setting `checkAlerts` (default on) turns the badge off; the board visuals always show.
// prefers-reduced-motion: app.css already zeroes transitions; here the pop-in skips its scale too.
import { getSettings, onSettings } from './store.js';
import { deps } from './deps.js';

const POP_DELAY = 90;             // let the landed piece settle for a frame or two first

const CSS = `
.gb-chk{position:absolute;left:0;top:0;z-index:4;pointer-events:none;opacity:0;will-change:transform,opacity;
  transition:transform .32s cubic-bezier(.2,1.5,.4,1),opacity .18s ease-out;
  padding:12px 30px 13px;border-radius:16px;text-align:center;white-space:nowrap;
  background:radial-gradient(120% 140% at 50% 0%,rgba(92,14,10,.94),rgba(22,8,9,.94) 70%);
  border:2px solid #e3b760;box-shadow:0 0 0 1px rgba(255,214,140,.25) inset,0 0 0 4px rgba(255,40,24,.55),0 10px 36px rgba(0,0,0,.55),0 0 46px rgba(255,36,20,.45)}
.gb-chk.dock{transition:transform .5s cubic-bezier(.55,0,.25,1),opacity .5s ease-in}
.gb-chk b{display:block;font:800 clamp(30px,10.5cqw,54px)/1 'Cinzel',Georgia,'Times New Roman',serif;letter-spacing:.16em;padding-left:.16em;
  color:#fff0d0;text-shadow:0 0 14px rgba(255,60,30,.85),0 2px 0 #5a0c06}
.gb-chk small{display:block;margin-top:7px;font:700 12px/1.1 'Cinzel',Georgia,serif;letter-spacing:.14em;text-transform:uppercase;color:#f1c98a}
.gb-chk-badge{position:absolute;left:0;top:0;z-index:4;pointer-events:none;opacity:0;display:flex;align-items:center;gap:6px;
  transition:opacity .25s ease-out;padding:3px 12px 4px 9px;border-radius:999px;white-space:nowrap;
  background:linear-gradient(180deg,rgba(150,18,12,.95),rgba(84,8,6,.95));border:1.5px solid #e3b760;
  box-shadow:0 0 0 2px rgba(255,40,24,.35),0 3px 12px rgba(0,0,0,.45);color:#fff0d0;
  font:800 13px/1.2 'Cinzel',Georgia,'Times New Roman',serif;letter-spacing:.14em}
.gb-chk-badge i{font-style:normal;font-size:15px;letter-spacing:0;line-height:1;color:#ffd7a0;text-shadow:0 0 6px rgba(255,80,40,.9)}
.gb-chk-badge.flush{padding:2px 9px 2px 7px;font-size:11px;gap:5px}.gb-chk-badge.flush i{font-size:12px}
.gb-chk-badge.on{opacity:1}
.gb-chk-badge.on.pulse{animation:gbChkPulse 1.6s ease-in-out 2}
@keyframes gbChkPulse{50%{box-shadow:0 0 0 4px rgba(255,40,24,.6),0 0 18px rgba(255,40,24,.7)}}
.board-host{container-type:inline-size}`;
let cssDone = false;
const reduced = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const NAME = { w: 'White', b: 'Black' };

export function attachCheckAlert(board, host) {
  if (!board || !host || host.__checkAlert) return host?.__checkAlert;
  if (!cssDone) { const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); cssDone = true; }
  const pop = document.createElement('div'); pop.className = 'gb-chk';
  const badge = document.createElement('div'); badge.className = 'gb-chk-badge'; badge.setAttribute('role', 'status'); badge.setAttribute('aria-live', 'polite');
  host.append(pop, badge);

  let cur = null;               // current check state from the board
  let phase = 'off';            // 'off' | 'pop' | 'dock' | 'mate'
  let timers = [], lastPopKey = '';
  const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
  const clear = () => { timers.forEach(clearTimeout); timers = []; };
  const enabled = () => getSettings().checkAlerts !== false;

  const W = () => host.clientWidth || 1, H = () => host.clientHeight || 1;
  function place(el, x, y, s = 1) { el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%) scale(${s})`; }

  function isMate(st) {
    try {
      const C = deps.chess?.Chess; if (!C) return false;
      // clientfix: keep the en-passant square (from the board's last move) — it can be the only escape
      const ep = (board.epSquare && board.epSquare()) || '-';
      const epOk = ep === '-' || (st.color === 'w' ? ep[1] === '6' : ep[1] === '3');
      return !!new C(`${board.placement()} ${st.color} - ${epOk ? ep : '-'} 0 1`).isCheckmate();
    } catch { return false; }
  }

  /** Badge centre {x, y} in host px: just above the king in check (below it if that runs off the top). */
  function dockTarget() {
    const w = W(), h = H(), pad = 4;
    badge.classList.add('flush');
    const bw = badge.offsetWidth || 90, bh = badge.offsetHeight || 20;
    const k = cur.king, base = board.squareToScreen(k);
    const nb = board.squareToScreen((k[0] === 'h' ? 'g' : String.fromCharCode(k.charCodeAt(0) + 1)) + k[1]);
    const half = Math.hypot(nb.x - base.x, nb.y - base.y) / 2;
    const tip = board.squareToScreen(k, 1.15);            // above the king piece's crown in 3D views
    let y = Math.min(base.y - half, tip.y) - bh / 2 - 2;
    if (y - bh / 2 < 1) y = base.y + half + bh / 2 + 2;
    const x = Math.min(w - bw / 2 - pad, Math.max(bw / 2 + pad, base.x));
    y = Math.min(h - bh / 2 - 1, Math.max(bh / 2 + 1, y));
    return { x, y, bw, bh };
  }
  function placeBadge() {
    if (!cur) return null;
    const t = dockTarget(); place(badge, t.x, t.y); return t;
  }

  function hideAll() {
    clear(); phase = 'off';
    pop.classList.remove('dock'); pop.style.opacity = '0';
    badge.classList.remove('on', 'pulse');
  }

  function showBadge(pulse = true) {
    phase = 'dock';
    reflow();
    if (!raf) raf = requestAnimationFrame(track);
    badge.classList.toggle('pulse', pulse && !reduced());
    badge.classList.add('on');
  }

  function onCheck(st) {
    cur = st;
    if (!st) { hideAll(); return; }
    if (!enabled()) { hideAll(); return; }
    // checkmate: no card and no badge — the result sheet / puzzle celebration owns that moment
    // (a CHECKMATE card collided with the puzzle's "Brilliant!" card). The red king + link stay.
    if (isMate(st)) { hideAll(); phase = 'mate'; return; }
    badge.innerHTML = `<i>♚</i>${st.double ? 'Double check' : 'Check'}`;
    badge.title = `${NAME[st.color]} king in check`;
    const fresh = st.popup && st.key !== lastPopKey;    // review / same check again: no pulse
    if (st.popup) lastPopKey = st.key;
    clear(); pop.style.opacity = '0';
    badge.classList.remove('on', 'pulse');
    later(() => { if (cur === st && enabled()) showBadge(fresh); }, POP_DELAY);
  }

  // follow the king while the camera moves / the host resizes
  let raf = 0, lastXY = '';
  const reflow = () => { if (phase === 'dock') { const t = placeBadge(); lastXY = t ? `${t.x.toFixed(1)},${t.y.toFixed(1)}` : ''; } };
  const track = () => {
    raf = 0; if (phase !== 'dock') return;
    const t = dockTarget(), xy = `${t.x.toFixed(1)},${t.y.toFixed(1)}`;
    if (xy !== lastXY) { lastXY = xy; place(badge, t.x, t.y); }
    raf = requestAnimationFrame(track);
  };
  const offs = [board.on('check', onCheck), board.on('view', () => setTimeout(reflow, 450)), board.on('theme', reflow)];
  const ro = new ResizeObserver(reflow); ro.observe(host);
  const onUp = () => setTimeout(reflow, 60);
  host.addEventListener('pointerup', onUp);
  host.addEventListener('wheel', onUp, { passive: true });
  offs.push(onSettings((s, patch) => {
    if (!patch || !('checkAlerts' in patch)) return;
    if (s.checkAlerts === false) hideAll();
    else if (cur) showBadge(false);
  }));
  const api = {
    get phase() { return phase; },
    get state() { return cur; },
    els: { pop, badge },
    dispose() { hideAll(); cancelAnimationFrame(raf); offs.forEach(f => { try { f?.(); } catch { /* ignore */ } }); ro.disconnect(); host.removeEventListener('pointerup', onUp); host.removeEventListener('wheel', onUp); pop.remove(); badge.remove(); delete host.__checkAlert; },
  };
  host.__checkAlert = api;
  return api;
}

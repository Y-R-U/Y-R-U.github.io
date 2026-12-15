// "Tap to continue": shown when a reload drops the player straight into play with the audio context not running
// (iPhone keeps it suspended until a real gesture). The tap itself unlocks the sound (js/audio/index.js listens on
// window in the capture phase), then the run goes on. The plate swallows that tap so it never swings or steers.
export function createTapGate({ root, audio, onGo }) {
  let el = null;
  const running = () => audio()?.ctx?.state === 'running';
  function go(e) { e.stopPropagation(); if (e.cancelable) e.preventDefault(); audio()?.unlock?.(); if (!el) return; el.remove(); el = null; onGo(); }
  return {
    get on() { return !!el; },
    // force: show it even where this browser would have let the sound play (tests).
    check(force) {
      audio()?.prime?.();
      if (!force && running()) return false;
      el = document.createElement('div'); el.className = 'tapgate'; el.innerHTML = '<span>Tap to continue</span>';
      for (const t of ['pointerdown', 'touchstart']) el.addEventListener(t, (e) => { e.stopPropagation(); if (e.cancelable && t === 'touchstart') e.preventDefault(); }, { passive: false });
      for (const t of ['pointerup', 'touchend', 'click']) el.addEventListener(t, go, { passive: false });
      const key = (e) => { if (!el) { removeEventListener('keydown', key, true); return; } removeEventListener('keydown', key, true); go(e); };
      addEventListener('keydown', key, true);
      root.appendChild(el); return true;
    },
  };
}

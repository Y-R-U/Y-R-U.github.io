import { store } from './core.js';

// Screen orientation setting: 'auto' plays either way up; 'landscape' / 'portrait' show the rotate card otherwise.
const touch = matchMedia('(pointer: coarse)');
const isPortrait = () => innerHeight > innerWidth;
const want = () => store.settings.orient || 'auto';

export function rotBlocked() {
  const o = want();
  if (o === 'auto' || !touch.matches) return false;
  return o === 'landscape' ? isPortrait() : !isPortrait();
}

export function lockOrientation() {
  const o = want(), so = screen.orientation;
  if (!so || !(document.fullscreenElement || document.webkitFullscreenElement)) return;
  if (o === 'auto') so.unlock?.();
  else so.lock?.(o).catch(() => {});
}

export function applyOrient() {
  const el = document.querySelector('.hf-rotate');
  if (el) {
    const p = el.querySelector('p');
    if (p) p.textContent = `Screen is set to ${want()} in Settings.`;
    el.classList.toggle('force', rotBlocked());
  }
  document.documentElement.classList.toggle('hf-portrait', isPortrait());
}

addEventListener('resize', applyOrient);

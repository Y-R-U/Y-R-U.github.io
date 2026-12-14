import { soundtrack } from './audio.js';

const root = document.querySelector('#canal');
const page = root.parentElement;
const video = root.querySelector('video');
const sound = root.querySelector('button');
const status = root.querySelector('span');
const music = soundtrack();
let world, started = false, fallback = false;
const active = () => page.classList.contains('active') && !document.hidden;

sound.onclick = () => {
  if (fallback) video.muted = !video.muted;
  sound.setAttribute('aria-pressed', fallback ? !video.muted : music.toggle());
};

function useVideo(error) {
  if (fallback) return;
  if (error) console.warn('Canal renderer unavailable', error);
  fallback = true;
  world?.stop();
  music.dispose();
  root.querySelector('aside').hidden = true;
  root.querySelector('canvas')?.remove();
  video.muted = sound.getAttribute('aria-pressed') !== 'true';
  video.onplaying = () => { video.hidden = false; status.hidden = true; };
  video.onerror = () => { status.hidden = sound.hidden = true; };
  video.src = 'home/backup.mp4';
  sync();
}

function sync() {
  if (fallback) {
    if (!active()) video.pause();
    else video.play().catch(error => {
      if (error.name === 'AbortError') return;
      status.hidden = true;
      video.controls = true;
      video.hidden = false;
    });
    return;
  }
  music.setActive(active());
  if (world) world.setActive(active());
  if (!active() || started) return;
  started = true;
  if (new URLSearchParams(location.search).has('video')) return useVideo();
  const timeout = setTimeout(() => useVideo(new Error('Loading timed out')), 18000);
  import('./scene.js?v=2').then(({ create }) => create(root, useVideo, music)).then(result => {
    if (fallback) return result.stop();
    world = result;
    sync();
    status.hidden = true;
  }).catch(useVideo).finally(() => clearTimeout(timeout));
}
new MutationObserver(sync).observe(page, { attributes: true, attributeFilter: ['class'] });
document.addEventListener('visibilitychange', sync);
sync();

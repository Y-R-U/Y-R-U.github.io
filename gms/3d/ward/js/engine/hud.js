import { monitorSounds, soundReadout } from '../audio/context.js';
import { nativeDpr } from './settings.js';
const $ = s => document.querySelector(s);
const root = document.documentElement;

export function createHud({ settings: S, act, supports, builtLevel, stats, onPanel }) {
  shortcutHints();
  const btn = { view: $('#bView'), autorun: $('#bRun'), fullscreen: $('#bFull'), settings: $('#bCog') };
  if ($('#bSprint')) btn.sprint = $('#bSprint');
  const stick = $('#stick'), knob = $('#knob'), panel = $('#panel'), toastEl = $('#toast'), fps = $('#fps');
  let toastTimer = 0, home = null, dark = false;

  // A second finger produces no click while the first is held, so buttons act on pointerup.
  for (const [name, b] of Object.entries(btn)) {
    let id = null;
    b.addEventListener('pointerdown', e => { id = e.pointerId; b.classList.add('down'); });
    b.addEventListener('pointerup', e => {
      if (e.pointerId !== id) return;
      id = null; b.classList.remove('down');
      const r = b.getBoundingClientRect(), m = 14;
      if (e.clientX > r.left - m && e.clientX < r.right + m && e.clientY > r.top - m && e.clientY < r.bottom + m) act(name);
    });
    b.addEventListener('pointercancel', () => { id = null; b.classList.remove('down'); });
    b.addEventListener('click', e => { if (e.detail === 0) act(name); });     // keyboard and assistive tech
    // no click after a touch: it would land on whatever the action just put under the finger
    b.addEventListener('touchend', e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
    b.addEventListener('contextmenu', e => e.preventDefault());
  }

  const toast = (text, ms = 5000, movement = false) => {
    toastEl.classList.toggle('movement', movement);
    toastEl.textContent = text; toastEl.classList.add('on'); clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('on'), ms);
  };
  toastEl.addEventListener('pointerup', () => toastEl.classList.remove('on'));

  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
  const canFs = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
  const standalone = navigator.standalone === true || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
  if (standalone && !fsEl()) btn.fullscreen.hidden = true;
  const syncFs = () => { btn.fullscreen.setAttribute('aria-pressed', !!fsEl()); btn.fullscreen.setAttribute('aria-label', fsEl() ? 'Leave full screen' : 'Full screen'); };
  for (const t of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(t, syncFs);
  async function fullscreen() {
    if (!canFs) return toast(/iphone|ipad|ipod/i.test(navigator.userAgent) ? 'For full screen: tap Share, then Add to Home Screen, and open Ward from there.' : 'This browser has no full screen. Add Ward to your home screen instead.', 7000);
    try {
      if (fsEl()) await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      else await (root.requestFullscreen || root.webkitRequestFullscreen).call(root, { navigationUI: 'hide' });
    } catch { toast('The browser would not go full screen.'); }
  }

  const rows = [], body = $('#panelBody'), cap = s => s[0].toUpperCase() + s.slice(1), bool = [[false, 'Off'], [true, 'On']];
  function seg(label, opts, get, set, key) {
    const row = document.createElement('div'); row.className = 'row' + (opts.length > 3 ? ' tall' : ''); row.dataset.key = key;
    row.innerHTML = `<span class="lab" id="l_${key}">${label}</span><div class="seg" role="group" aria-labelledby="l_${key}">${opts.map(o => `<button type="button" data-v="${o[0]}">${o[1]}</button>`).join('')}</div>`;
    const bs = [...row.querySelectorAll('button')];
    bs.forEach((b, i) => b.addEventListener('click', () => set(opts[i][0])));
    rows.push(() => bs.forEach((b, i) => b.setAttribute('aria-pressed', opts[i][0] === get()))); body.append(row);
  }
  function range(label, key, min, max, get, set, text) {
    const row = document.createElement('div'); row.className = 'row tall'; row.dataset.key = key;
    row.innerHTML = `<label class="lab" for="r_${key}">${label}<output></output></label><input type="range" id="r_${key}" min="${min}" max="${max}" step="1">`;
    const inp = row.querySelector('input'), o = row.querySelector('output'); let busy = false;
    inp.addEventListener('input', () => { busy = true; o.textContent = text(+inp.value); });
    inp.addEventListener('change', () => { busy = false; set(+inp.value); });
    rows.push(() => { if (!busy) { inp.value = get(); o.textContent = text(get()); } }); body.append(row);
  }
  seg('Graphics', ['auto', 'low', 'medium', 'high', 'ultra'].map(v => [v, v === 'medium' ? 'Med' : cap(v)]), () => S.raw.preset, S.setPreset, 'preset');
  const note = document.createElement('p'); note.className = 'note'; body.append(note);
  rows.push(() => {
    note.textContent = { auto: `Set to ${cap(S.guess)} for this phone. The sharpness adjusts itself to keep things smooth.`, custom: `Your own mix, starting from ${cap(S.level())}.`, ultra: 'Everything on. A phone may get warm.' }[S.raw.preset] || '';
  });
  range('Resolution', 'scale', 25, 100, () => Math.round(S.liveScale() * 100), v => S.setItem('scale', v / 100), v => {
    const d = v / 100 * nativeDpr(); return `${v}% · ${Math.floor(innerWidth * d)} × ${Math.floor(innerHeight * d)}`;
  });
  if (supports.has('shadows')) seg('Shadows', [['off', 'Off'], ['low', 'Low'], ['high', 'High']], () => S.fx().shadows, v => S.setItem('shadows', v), 'shadows');
  if (supports.has('reflections')) seg('Reflections', bool, () => S.fx().reflections, v => S.setItem('reflections', v), 'reflections');
  if (supports.has('ao')) seg('Soft corner shadows', bool, () => S.fx().ao, v => S.setItem('ao', v), 'ao');
  if (supports.has('bloom')) seg('Bloom', bool, () => S.fx().bloom, v => S.setItem('bloom', v), 'bloom');
  seg('Frame limit', [[30, '30'], [60, '60'], [0, 'None']], () => S.raw.fps, v => S.setPref('fps', v), 'fps');
  range('Cutaway wall opacity', 'wallOpacity', 0, 30, () => S.raw.wallOpacity, v => S.setPref('wallOpacity', v), v => v + '%');
  if (matchMedia('(any-pointer: fine)').matches || !matchMedia('(any-pointer: coarse)').matches) {
    seg('Mouse look', bool, () => S.raw.mouseLook, v => S.setPref('mouseLook', v), 'mouseLook');
    const help = document.createElement('p'); help.className = 'note';
    help.textContent = 'Click to look, then click to attack. Esc frees the mouse. H shows shortcuts. K skills · L level · M spells · I inventory · B book · G light/dark (hold to resist) · E interact · 1–4 cast · Z shield · Space attack · C dodge · Q/X target · T run · P settings.';
    body.append(help);
  }
  range('Look sensitivity', 'sens', 30, 250, () => Math.round(S.raw.sens * 100), v => S.setPref('sens', v / 100), v => `${v}%`);
  seg('Frame rate & sounds', bool, () => S.raw.showFps, v => S.setPref('showFps', v), 'showFps');

  const refresh = () => { rows.forEach(f => f()); $('#reloadRow').hidden = S.level() === builtLevel; fps.hidden = !S.raw.showFps; monitorSounds(!fps.hidden); };
  $('#bReload').addEventListener('click', () => { const u = new URL(location.href); u.searchParams.delete('quality'); location.replace(u); if (u.href === location.href) location.reload(); });
  $('#bReset').addEventListener('click', () => S.reset());
  $('#bClose').addEventListener('click', () => openPanel(false));
  function openPanel(v = panel.hidden) { if (v === !panel.hidden) return; panel.hidden = !v; onPanel?.(v); btn.settings.setAttribute('aria-pressed', v); if (v) { refresh(); panel.scrollTop = 0; } }
  S.onChange(refresh); refresh();

  setInterval(() => {
    if (document.hidden) return;
    if (!panel.hidden && S.adaptive()) rows.forEach(f => f());
    if (fps.hidden) return;
    const s = stats();
    fps.textContent = `${s.fps.toFixed(0)} fps  ${s.ms.toFixed(1)} ms  worst ${s.worst.toFixed(1)}\n${s.calls} draws  ${(s.triangles / 1000).toFixed(1)}k tris\n${s.width} × ${s.height}\n${soundReadout()}`;
  }, 250);

  if (!matchMedia('(any-pointer: coarse)').matches) { root.classList.add('mouse'); toast(S.raw.mouseLook ? 'Click to look · H for shortcuts · G light/dark · K skills · Esc releases' : 'WASD to walk, drag to look, V for view, R auto-move, Shift to run, F full screen', 7000); }

  function homePos() {
    if (!home) { const t = stick.style.transform; stick.style.transform = 'none'; const r = stick.getBoundingClientRect(); stick.style.transform = t; home = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
    return home;
  }
  return {
    toast, fullscreen, openPanel,
    stick(s) {
      stick.classList.toggle('on', !!s);
      if (!s) { stick.style.transform = knob.style.transform = ''; return; }
      const d = Math.hypot(s.dx, s.dy), k = d > s.r ? s.r / d : 1, h = homePos();
      stick.style.transform = `translate(${Math.max(s.r + 8, s.x) - h.x}px,${Math.min(innerHeight - s.r - 8, s.y) - h.y}px)`;
      knob.style.transform = `translate(${s.dx * k}px,${s.dy * k}px)`;
    },
    onDark(v) { if (v !== dark) { dark = v; root.classList.toggle('dark', v); } },
    relayout() { home = null; },
    setView(v) { root.classList.toggle('third', v === 'third'); btn.view.setAttribute('aria-pressed', v === 'third'); btn.view.setAttribute('aria-label', v === 'third' ? 'Switch to first person' : 'Switch to third person'); },
    setSprint(v) { btn.sprint?.setAttribute('aria-pressed', v); },
    setAutorun(v) { btn.autorun.setAttribute('aria-pressed', v); },
  };
}

// Hover when the cursor is free, or press H to see the same keys during mouse look.
function shortcutHints() {
  const hud = $('#hud'), layer = document.createElement('div');
  layer.id = 'shortcutHints'; layer.setAttribute('aria-hidden', 'true'); document.body.append(layer);
  const keys = { bView: 'V', bRun: 'R', bSprint: 'T', bCog: 'P', bClose: 'P', bFull: 'F',
    bUse: 'E', bAside: 'F', bMore: 'Y', bWill: 'G', bHit: 'Space', heroBadge: 'L', bBook: 'B' };
  const tabs = { skills: 'K', spells: 'M', pockets: 'I' };
  let timer, hovered;
  function clear() { clearTimeout(timer); timer = 0; layer.replaceChildren(); hovered = null; }
  function show(b, all) {
    if (!b || b.closest('[hidden],.locked') || !b.getClientRects().length) return;
    const key = keys[b.id] || tabs[b.dataset.tab] || (b.hasAttribute('data-close') ? 'B' : b.getAttribute('aria-keyshortcuts'));
    if (!key || b.id === 'bFull' && $('#bAside:not([hidden])')) return;
    const tag = document.createElement('kbd'), r = b.getBoundingClientRect();
    tag.textContent = b.id === 'bBook' ? (all ? 'B / K' : 'B Book · K Skills') : b.id === 'bWill' && b.dataset.mode === 'hold' ? 'Hold G' : key.replace(' ', ' / ');
    layer.append(tag);
    tag.style.left = Math.max(5, Math.min(innerWidth - tag.offsetWidth - 5, r.left + (r.width - tag.offsetWidth) / 2)) + 'px';
    tag.style.top = (all ? r.bottom - 12 : r.top > 32 ? r.top - 29 : r.bottom + 4) + 'px';
    if (!timer) timer = setTimeout(clear, all ? 3000 : 1800);
  }
  hud.addEventListener('pointerover', e => {
    if (e.pointerType !== 'mouse' || document.pointerLockElement) return;
    const b = e.target.closest('button');
    if (!b || b === hovered) return;
    clear(); hovered = b; show(b, false);
  });
  hud.addEventListener('pointerout', e => { if (hovered && !hovered.contains(e.relatedTarget)) clear(); });
  addEventListener('keydown', e => {
    if (e.repeat || e.altKey || e.metaKey || e.ctrlKey || e.target.isContentEditable || e.target.closest?.('input, textarea, select')) return;
    clear();
    if (e.code !== 'KeyH' || !$('#panel').hidden) return;
    const book = $('#book:not([hidden])');
    for (const b of (book || hud).querySelectorAll(book ? 'nav button' : 'button')) show(b, true);
  });
  for (const event of ['blur','resize','pointerdown']) addEventListener(event, clear);
}

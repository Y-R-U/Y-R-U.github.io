// What the thumbs and eyes get. Reality: one plain button, only when there is something to do with it. The magical world: attack, four spells, health, a target.
import { land } from '../engine/land.js';
import * as THREE from 'three';
import { SPELL } from '../spells/defs.js';
// a disc that another one slides over: night over a pale one here, day over a dark one there. With rays it is the button for changing: a light one to go back, its dark twin to go over
const MOON = '<svg viewBox="0 0 32 32" aria-hidden="true"><path class="rays" d="M16 1.500v4M16 26.500v4M1.500 16h4M26.500 16h4M5.700 5.700l2.900 2.900M23.400 23.400l2.900 2.900M26.300 5.700l-2.900 2.900M8.600 23.400l-2.900 2.900"/><g class="disc"><clipPath id="mooncut"><circle cx="16" cy="16" r="13"/></clipPath><circle class="m0" cx="16" cy="16" r="13"/><g clip-path="url(#mooncut)"><path class="s0" d="M11 12h.01M20.500 9.500h.01M18 20.500h.01M10.500 20h.01"/><g class="slide"><circle class="m1" cx="16" cy="16" r="13.600"/><path class="s1" d="M11 12h.01M20.500 9.500h.01M18 20.500h.01M10.500 20h.01"/></g></g><circle class="rim" cx="16" cy="16" r="13"/></g></svg>';
const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`, P = (...d) => d.map(x => `<path d="${x}"/>`).join('');
const ICON = {
  lock: P('M5 10H19V21H5Z M8 10V7a4 4 0 0 1 8 0v3 M12 14v3'),
  hand: P('M7 12V6.500a1.300 1.300 0 0 1 2.600 0V11M9.600 10.500V4.800a1.300 1.300 0 0 1 2.600 0v5.700M12.200 10.500V5.500a1.300 1.300 0 0 1 2.600 0V11M14.800 11V7.500a1.300 1.300 0 0 1 2.600 0V14c0 4-2 6.500-5.500 6.500-3 0-4.400-1.600-5.600-4L4.500 13c-.6-1.400 1-2.300 1.900-1.200L7.500 13.500'),
  read: P('M4 6.500c3-1.500 5.500-1.200 8 .5v12c-2.500-1.700-5-2-8-.5zM20 6.500c-3-1.500-5.500-1.200-8 .5v12c2.500-1.700 5-2 8-.5z'),
  sword: P('M19.500 4.500l-9.300 9.300M19.500 4.500l-.6 3.600-7.400 7.400M19.500 4.500l-3.600.6-7.400 7.400', 'M6.500 11.500l6 6M8.600 15.400l-4.100 4.100'), cup: P('M5 9h11v5.500a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z', 'M16 10.500h1.500a2.500 2.500 0 0 1 0 5H16', 'M8.500 6c-.8-1 .8-1.500 0-2.800M12.500 6c-.8-1 .8-1.500 0-2.800'), leaf: P('M12 21v-9', 'M12 12c0-4 3-6.500 8-6.500 0 4.500-3 7-8 6.500z', 'M12 15.500c0-3-2.500-5-7.500-5 0 3.600 2.800 5.600 7.500 5z'), brush: P('M20 4l-8.500 9', 'M11.500 13c1.600.2 2.600 1.400 2.400 3-.4 3-3.900 4.500-8.400 3.700 1.800-.9 1.500-2.100 2-3.700.5-1.800 2.200-3.200 4-3z'), piece: P('M6 9.500c0-1.700 2.700-3 6-3s6 1.300 6 3-2.700 3-6 3-6-1.300-6-3z', 'M6 9.500v5c0 1.700 2.700 3 6 3s6-1.300 6-3v-5'), note: P('M9 17.500V5.500l10-2v11.500', 'M9 17.500a2.500 2.200 0 1 1-5 0 2.500 2.200 0 0 1 5 0zM19 15a2.500 2.200 0 1 1-5 0 2.500 2.200 0 0 1 5 0z'), broom: P('M20 4l-8.500 8.500', 'M12.800 9.600l3.600 3.600-1.800 2.600c-2 2.900-5 4.400-10 4.200 1.700-1.200 2-2.200 2.200-3.700.4-2.900 1.800-4.700 3.400-5.400z', 'M8.200 17.200l2.300-2.800M11.500 18l1.500-2.200'), door: P('M6 20.500V4.500h9v16M3.500 20.500h17', 'M12 12.200v.8M17.500 9l3 3-3 3M20 12h-3.500'),
  spark: P('M13.500 3L6 13.500h5L10 21l8-11h-5.500z'), fire: P('M12 21c-3.700 0-6-2.300-6-5.500C6 11 10.500 9.500 10 4c4 1.500 5 5 4.600 7 .9-.3 1.500-1.200 1.600-2.200C17.500 10.500 18 13 18 15.200 18 18.700 15.700 21 12 21z'), wave: P('M3 18c3-1 3-6 7-9 3-2 6-1 7 1-2-.4-3.500.4-3.700 2.200C13 15 15.500 17 21 18M3 21h18'), lamp: P('M12 3v2M4.500 6.500l1.400 1.400M19.500 6.500l-1.400 1.400M3 14h2M19 14h2M8.500 19.500h7', 'M12 9a4.600 4.600 0 0 1 2.500 8.500h-5A4.600 4.600 0 0 1 12 9z'),
  shard: P('M14.500 3l4 6-8 12-3.500-8z', 'M14.500 3L12 11.500l6.500-2.500M12 11.500L10.500 21M12 11.500L7 13'), ring: P('M12 4v4M12 16v4M4 12h4M16 12h4M6.300 6.300l2.500 2.500M15.200 15.200l2.500 2.500M17.700 6.300l-2.500 2.500M8.800 15.200l-2.500 2.500'), flake: P('M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M9.500 4.500L12 7l2.500-2.500M9.500 19.500L12 17l2.500 2.500'), slash: P('M4 19C13 18 19 12 20 4c-3 6-8 10-16 11'), slam: P('M12 3v9M8.500 8.500L12 12l3.500-3.500M3 17h5l2 3 2-5 2 5 2-3h5'),
  bubble: P('M12 3.500l7 2.600v5.400c0 4.300-2.900 7.400-7 9-4.100-1.600-7-4.700-7-9V6.100z'), thorn: P('M3 20c3-9 6-9 9-9s6-2 9-8', 'M7 13L5 9.500M11 11l-.5-4M15 9.800l3 2.700M8.500 12l2.500 4'), heart: P('M12 20C6 15.800 3.800 12.800 3.800 9.400 3.800 6.800 5.800 5 8 5c1.700 0 3.200 1 4 2.600C12.800 6 14.300 5 16 5c2.200 0 4.200 1.800 4.200 4.400 0 3.400-2.200 6.400-8.200 10.600z'), mend: P('M4 20l9-9M11 7l6 6M14 4l6 6-4 4-6-6zM6 5v4M4 7h4'), vine: P('M5 20c0-7 3-8 7-8s6-2 6-5-4-4-5-1 3 4 6 2', 'M8 13c-2-2-4-2-5-1 1 2 3 3 5 1z'), blink: P('M4 12h6M14 12h6M12 4v6M12 14v6', 'M6.500 6.500l2 2M15.500 15.500l2 2M17.500 6.500l-2 2M8.500 15.500l-2 2'),
};
const make = (tag, cls, html = '', to = null) => { const e = document.createElement(tag); if (tag === 'button') e.type = 'button'; e.className = cls; e.innerHTML = html; to?.append(e); return e; };

// on: { attack(), cast(i), hold(on), use(), learnt() -> ids, slot(i, id) }   look(dx, dy): a thumb that slides off a button turns the view
const SLOT = ['spark_bolt', 'ice_shard', 'bubble_shield', 'heal_swirl']; let locks = () => true;
export const spellIcon = id => svg(ICON[SPELL[id].icon] || '');
export function createControls({ toast, hud, on, look }) {
  const root = document.documentElement, box = make('div', '', '', hud), life = make('div', '', '<i></i><b></b>', box), hurt = make('div', '', '', hud), fade = make('div', '', '', hud), tag = make('div', '', '<em></em><span></span><u><i></i></u>', box), note = make('div', '', '', hud), use = make('button', '', `${svg(ICON.broom)}<span></span><svg class="arc" viewBox="0 0 72 72"><circle cx="36" cy="36" r="33" pathLength="100"/></svg>`, hud);
  const toward = [0, 1, 2].map(() => ({ e: make('div', 'toward', svg('<path d="M3.500 4C10 5.500 16.500 8 21.500 12 16.500 16 10 18.500 3.500 20 7 15 7 9 3.500 4z"/>'), box), m: null, d: 0, on: false, hot: false, at: '' })); box.id = 'fight'; life.id = 'life'; hurt.id = 'hurt'; fade.id = 'fadeout'; tag.id = 'foe'; note.id = 'note'; use.id = 'bUse'; note.setAttribute('role', 'status'); box.hidden = use.hidden = tag.hidden = true;
  const hit = make('button', 'fb', svg(ICON.sword), box); hit.id = 'bHit'; hit.setAttribute('aria-label', 'Attack'); const slots = [0, 1, 2, 3].map(i => { const b = make('button', 'fb sp', `<s></s>${svg('')}`, box); b.id = 'bSp' + i; return b; }), pick = make('div', '', '', box); pick.id = 'learnt'; pick.hidden = true;
  const other = make('button', '', `${svg(ICON.door)}<span></span>`, hud); other.id = 'bAside'; other.hidden = true;
  // beside a way out: to anywhere he has been
  const far = make('button', '', svg(P('M5 7h9M5 12h14M5 17h6', 'M17 5.500l2.500 1.500-2.500 1.500')), hud); far.id = 'bMore'; far.hidden = true; far.setAttribute('aria-label', 'Somewhere else');
  const moon = make('div', '', `<button type="button" hidden><span></span><svg class="arc" viewBox="0 0 72 72"><circle cx="36" cy="36" r="33" pathLength="100"/></svg></button>${MOON}`, hud), wb = moon.firstChild, slide = moon.querySelector('.slide'); moon.id = 'will'; wb.id = 'bWill'; moon.hidden = true;
  const v = new THREE.Vector3(), last = {}, set = (k, e, p, x) => { if (last[k] !== x) { last[k] = x; e.style[p] = x; } }; const line = make('div', '', '', hud); line.id = 'line'; line.setAttribute('role', 'log'); line.setAttribute('aria-live', 'polite'); let tells = '', tellT = 0, speaker = '', lineT = 0, under = 0, black = false; let held = null, notes = [], noteT = 0, going = 0, mode = null, low = 0, holding = false, pressed = 0, hurtT = 0, begun = null;

  // acts at once, not on release; a finger that slides on turns the view, so one thumb can hit and look
  function button(b, down, up = () => {}, long = null) {
    let id = null, x = 0, y = 0, timer = 0, far = 0;
    b.addEventListener('pointerdown', e => { if (id !== null) return; id = e.pointerId; x = e.clientX; y = e.clientY; far = 0; b.classList.add('down'); try { b.setPointerCapture(id); } catch { /* gone already */ } down(e); if (long) timer = setTimeout(() => { if (far < 14) long(); }, 480); });
    b.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const dx = e.clientX - x, dy = e.clientY - y; x = e.clientX; y = e.clientY; far += Math.hypot(dx, dy); if (far > 14) look(dx, dy); });
    const end = e => { if (e.pointerId !== id) return; id = null; clearTimeout(timer); b.classList.remove('down'); up(e); }; for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, end);
    b.addEventListener('touchend', e => { if (e.cancelable) e.preventDefault(); }, { passive: false }); b.addEventListener('contextmenu', e => e.preventDefault()); b.addEventListener('click', e => { if (e.detail === 0) { down(e); setTimeout(() => up(e), 60); } }); return () => { if (id !== null) { id = null; clearTimeout(timer); b.classList.remove('down'); up(); } };
  }
  const drops = [button(hit, () => { held = true; on.attack(); }, () => { held = null; }), ...slots.map((b, i) => button(b, () => { pick.hidden = true; if (!on.cast(i)) { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); } }, () => {}, () => openPick(i))),
    button(use, () => { begun = mode?.text; if (mode?.hold) { holding = true; pressed = performance.now(); on.hold(true); } }, e => { const tap = e?.type === 'pointerup' && performance.now() - pressed < 400; if (holding) { holding = false; if (tap) on.hold(true, true); else on.hold(false); } else if (mode && !mode.hold && mode.text === begun && e?.type !== 'pointercancel') on.use(); }),
    button(wb, e => on.will(e.type === 'click' ? 'tap' : true), e => { if (e?.type !== 'click') on.will(false); }),
    button(other, () => {}, e => { if (!other.hidden && e?.type !== 'pointercancel') on.aside(); }), button(far, () => {}, e => { if (!far.hidden && e?.type === 'pointerup' || e?.type === 'click') on.more(); })];
  // single: the way out goes somewhere at once, so there is something for the second button to add
  function offerMore() { const s = !other.hidden && last.asideMore ? 'aside' : mode?.more && mode.doors.length < 2 ? 'use' : ''; if (last.more === s) return; last.more = s; far.hidden = !s; far.className = s; }
  // several ways out of one door: a short list over the button; walking off or a press elsewhere closes it
  const ways = make('div', '', '', hud); ways.id = 'ways'; ways.hidden = true; ways.setAttribute('role', 'group'); ways.setAttribute('aria-label', 'Where to?');
  let stays = false;
  function openWays(list, pick, stay = false) {
    stays = stay;
    document.documentElement.classList.toggle('choosing', !!list && stay);
    ways.setAttribute('aria-label', stay ? 'Your move' : 'Where to?');
    ways.replaceChildren();
    ways.hidden = !list;
    if (!list) return;
    on.choosing?.();
    ways.classList.toggle('many', list.length > 3);
    ways.classList.toggle('routes', list.some(q => q.locked));
    list.forEach((q, i) => {
      const b = make('button', q.locked ? 'locked' : q.next ? 'next' : '', '', ways);
      b.textContent = q.text || q;
      if (q.next) b.setAttribute('aria-label', q.text + ', next step');
      b.dataset.way = i;
      if (q.locked) {
        b.prepend(make('small', '', svg(ICON.lock) + ' Locked'));
        const hint = make('span', 'routeHint', '', b);
        hint.textContent = q.locked;
        hint.hidden = list.length > 1;
        b.setAttribute('aria-expanded', String(!hint.hidden));
      }
      function choose() {
        if (!q.locked) { openWays(null); pick(i); return; }
        const hint = b.lastElementChild, show = hint.hidden;
        for (const other of ways.querySelectorAll('.locked')) {
          other.lastElementChild.hidden = true;
          other.setAttribute('aria-expanded', 'false');
        }
        if (show) {
          hint.hidden = false;
          b.setAttribute('aria-expanded', 'true');
          b.scrollIntoView({block:'nearest'});
        }
      }
      let ready = false;
      b.addEventListener('pointerdown', () => { ready = true; });
      b.addEventListener('pointercancel', () => { ready = false; });
      b.addEventListener('pointerup', e => {
        const r = b.getBoundingClientRect();
        if (ready && e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom) choose();
        ready = false;
      });
      b.addEventListener('click', e => { if (!e.detail) choose(); });
      b.addEventListener('touchend', e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
    });
    ways.scrollTop = 0;
  }
  addEventListener('pointerdown', e => { if (!ways.hidden && !e.target.closest?.('#ways, #bUse, #bAside, #bMore')) openWays(null); });
  function openPick(i) { const l = on.learnt(); pick.innerHTML = ''; for (const id of l) { const b = make('button', `fb sp ${SPELL[id].skill}${slots.some(s => s.dataset.id === id) ? '' : ' new'}`, svg(ICON[SPELL[id].icon] || ''), pick); b.dataset.id = id; b.setAttribute('aria-label', SPELL[id].name); let ready = false; b.addEventListener('pointerdown', () => { ready = true; }); b.addEventListener('pointerup', () => { if (ready) { on.slot(i, id); pick.hidden = true; } }); } pick.hidden = l.length < 2; }
  addEventListener('blur', () => drops.forEach(f => f()));

  // whoever is after the hero and outside the picture: up to three small marks at its edge, nearest first, never where the thumbs are. One about to strike glows
  function consider(q, camera) {
    if (!q.up || !q.aware || q.state === 'return' || q.state === 'arrive') return; v.set(q.x, land.at(q.x, q.z) + (q.stage === 2 ? 1.35 : q.def.height) * q.size * 0.5, q.z).applyMatrix4(camera.matrixWorldInverse); const P = camera.projectionMatrix.elements, z = Math.max(0.01, -v.z); if (v.z < 0 && Math.abs(v.x) / z * P[0] < 0.94 && Math.abs(v.y) / z * P[5] < 0.96) return;
    let m = q, d = -v.z < 0 ? Math.hypot(v.x, v.z) : v.length(); if (d > 16) return; for (const t of toward) if (!t.m || d < t.d) { const a = t.m, b = t.d; t.m = m; t.d = d; if (!a) return; m = a; d = b; }
  }
  function point(f, camera, w, h) {
    for (const t of toward) t.m = null; if (f.mobs && !f.down) { for (const q of f.mobs.list) consider(q, camera); if (f.keeper?.awake && f.keeper.mob.up !== false) consider(f.keeper.mob, camera); } const tall = h > w, L = 26, R = w - 26, T = Math.max(tall ? 128 : 66, under && under + 20), B = h - (tall ? 266 : 34);
    for (const t of toward) {
      const m = t.m, hot = !!m && m.phase === 'wind'; if (t.on !== !!m) t.e.classList.toggle('on', t.on = !!m); if (!m) continue; if (t.hot !== hot) t.e.classList.toggle('hot', t.hot = hot);
      v.set(m.x, land.at(m.x, m.z) + 0.4, m.z).applyMatrix4(camera.matrixWorldInverse); const P = camera.projectionMatrix.elements, cx = (L + R) / 2, cy = (T + B) / 2, ahead = v.z < -0.05; let dx = ahead ? (v.x / -v.z * P[0] + 1) / 2 * w - cx : v.x, dy = ahead ? (1 - v.y / -v.z * P[5]) / 2 * h - cy : Math.abs(v.y) + 0.2; if (!dx && !dy) dy = 1;
      const k = Math.min(dx ? (R - cx) / Math.abs(dx) : 1e9, dy ? (B - cy) / Math.abs(dy) : 1e9); let x = cx + dx * k, y = cy + dy * k; if (tall) { if (x < 84 && y < 214) y = 214; } else { if (x < 150 && y < 116) y = 116; if (x < 172 && y > h - 214) x = 172; if (x > w - 216 && y > h - 208) x = w - 216; }
      const at = `translate(${x.toFixed(0)}px,${y.toFixed(0)}px) rotate(${(Math.atan2(dy, dx) * 57.3).toFixed(0)}deg)`; if (t.at !== at) t.e.style.transform = t.at = at;
    }
  }

  // everything learnt and found in one note, the new levels in one more
  const got = { learnt: [], found: [], level: [] }; let fresh = 0;
  function news() {
    if (!got.learnt.length && !got.found.length && !got.level.length) return; const names = l => l.map(q => q[0]).join(', '), l = [];
    if (got.learnt.length) l.push('Learnt: ' + names(got.learnt)); if (got.found.length) l.push('Found: ' + names(got.found)); if (l.length) notes.push(l.join('. ')); if (got.level.length) notes.push(got.level.map(([n, v], i) => i ? `${n} ${v}` : `${n} is now level ${v}`).join(', ')); got.learnt.length = got.found.length = got.level.length = 0;
  }

  return {
    told: 0,      // how far down the words of a scene reach, in pixels
    get held() { return !!held; }, release() { drops.forEach(f => f()); held = null; },
    magic(yes) { box.hidden = !yes; root.classList.toggle('magic', yes); if (!yes) { this.release(); pick.hidden = true; hurt.style.opacity = 0; } },
    slots(ids) { ids.forEach((id, i) => { const b = slots[i], d = SPELL[id]; b.className = 'fb sp ' + d.skill + (locks(SLOT[i]) ? '' : ' locked'); b.querySelector('svg').innerHTML = ICON[d.icon] || ''; b.setAttribute('aria-label', d.name); b.dataset.id = id;
      b.dataset.key = String(i + 1);
      b.setAttribute('aria-keyshortcuts', b.dataset.key + (id === 'bubble_shield' ? ' Z' : ''));
    }); },
    // null, { text, hold, k 0..1 }
    offer(m) { if (!ways.hidden && other.hidden && !stays && (!m?.doors && !m?.lockedOnly || m?.door !== mode?.door || m?.barred?.[0] !== mode?.barred?.[0])) openWays(null); if (m?.text !== mode?.text || !m !== !mode || m?.id !== mode?.id && !m.hold) { use.hidden = !m; if (m) { use.querySelector('span').textContent = m.text; use.firstElementChild.innerHTML = ICON[m.icon || (m.foe ? 'sword' : m.hold ? 'broom' : 'door')]; use.classList.toggle('challenge', !!m.wake);
        use.setAttribute('aria-label', m.wake ? 'Hold to ' + m.text : m.text); } else if (holding && !mode?.id) { holding = false; on.hold(false); } } mode = m; if (m) set('use', use.lastElementChild.firstElementChild, 'strokeDashoffset', String(100 - Math.round((m.k || 0) * 100))); offerMore(); },
    // the way out while there is something to put right as well: a smaller button of its own
    aside(m) { last.asideMore = !!m?.more && m.doors.length < 2; if (!m === other.hidden && (!m || last.aside === m.text)) return; other.hidden = !m; last.aside = m?.text; if (m) { other.querySelector('span').textContent = m.text; other.setAttribute('aria-label', m.text); } },
    // null, or { mode, text, moon 0..1, shown 0..1, near, k, first }: the button round it is there only while there is a use for it
    glimpse(text) { toast(text, 3400); },
    will(m) {
      if (last.glimpse !== m?.hint) {
        last.glimpse = m?.hint;
        wb.classList.toggle('glimpse', !!m?.hint);
        if (m?.mode) wb.setAttribute('aria-label', m.hint || m.text);
      }
      if (last.will !== !!m) { last.will = !!m; moon.hidden = !m; } if (!m) { if (!wb.hidden) { wb.hidden = true; last.wmode = null; } return; } if (last.wmode !== m.mode) { last.wmode = m.mode; wb.hidden = !m.mode; moon.classList.toggle('press', !!m.mode); moon.classList.toggle('sun', m.mode === 'leave'); moon.classList.toggle('dark', m.mode === 'call'); if (m.mode) { wb.querySelector('span').textContent = m.text; wb.setAttribute('aria-label', m.hint || m.text); wb.dataset.mode = m.mode; } }
      if (m.first) { wb.classList.add('born'); setTimeout(() => wb.classList.remove('born'), 2600); }
      set('moon', slide, 'transform', `translateX(${(-27.4 * (1 - m.moon)).toFixed(1)}px)`); set('moonO', moon, 'opacity', (m.mode ? 1 : m.shown).toFixed(2)); if (last.near !== m.near) moon.classList.toggle('near', last.near = m.near); set('willK', wb.lastElementChild.firstElementChild, 'strokeDashoffset', String(100 - Math.round(m.k * 100)));
    },
    // which buttons there are: has(name). born: one more, with a flourish
    lock(has) { hit.classList.toggle('locked', !has('sword')); slots.forEach((b, i) => b.classList.toggle('locked', !has(SLOT[i]))); locks = has; }, born(n) { const b = n === 'sword' ? hit : n === 'book' ? document.querySelector('#bBook') : slots[SLOT.indexOf(n)]; if (!b) return; b.classList.remove('born'); void b.offsetWidth; b.classList.add('born'); setTimeout(() => b.classList.remove('born'), 2600); },
    // a finger seems to rest on it: this one can be held
    teach(i) { const b = slots[i]; b.classList.add('held'); setTimeout(() => b.classList.remove('held'), 5200); },
    ways(list, pick, stay) { openWays(ways.hidden || stay ? list : null, pick, stay); }, get choosing() { return stays && !ways.hidden; },
    // where experience flies to
    get book() { const b = document.querySelector('#bBook'), r = (b && !b.hidden ? b : life).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; },
    // first: goes ahead of whatever waits. gain(kind, name, level): what a kill brings is gathered, see news()
    note(text, first = false) { if (first) notes.unshift(text); else notes.push(text); }, gain(kind, name, level) { const l = got[kind], had = l.find(q => q[0] === name); if (had) had[1] = level; else l.push([name, level]); fresh = Math.max(fresh, 0.25); }, later(s) { fresh = Math.max(fresh, s); }, get busy() { return noteT > 0 || !!under || !!this.waiting; },
    // something said by a creature, as a subtitle
    line(who, text, seconds = 3.4, warning = false) { lineT = seconds; speaker = who; line.innerHTML = '<b></b><span></span>'; line.firstChild.textContent = who; line.lastChild.textContent = text; line.className = black ? 'on black' : warning ? 'on warning' : 'on'; under = black || !root.classList.contains('magic') ? 0 : line.getBoundingClientRect().bottom; },
    hush() { if (lineT > 0) lineT = 0.001; }, get speaking() { return lineT > 0.4 ? speaker : ''; },
    // how far down the words of a creature reach just now, in pixels; notes wait for them
    get under() { return under; }, hurt(k) { hurtT = Math.min(1, hurtT + k); }, get waiting() { return notes.length + got.learnt.length + got.found.length + got.level.length; },
    dark(k, seconds) { black = !!k; line.classList.toggle('black', black); if (black) under = 0; line.style.zIndex = k ? 40 : ''; fade.style.transitionDuration = seconds + 's'; fade.style.opacity = k; fade.style.pointerEvents = k ? 'auto' : 'none'; }, loading(text, k = 0) { fade.innerHTML = text ? `<div><span>${text}</span><u><i style="transform:scaleX(${k.toFixed(3)})"></i></u></div>` : ''; },
    update(dt, f, camera, w, h) {
      if (lineT > 0 && (lineT -= dt) <= 0) { line.className = black ? 'black' : ''; under = 0; } if (!!under !== last.under) note.classList.toggle('wait', last.under = !!under); if (under && noteT > 0) noteT += dt;
      if (noteT > 0 && (noteT -= dt) <= 0) note.className = ''; fresh -= dt; if (noteT <= 0 && !box.hidden && fresh <= 0) news(); if (notes.length && noteT <= -0 && !under && !box.hidden) { note.textContent = notes.shift(); note.className = 'on'; low = note.offsetTop + note.offsetHeight; noteT = Math.min(4.8, Math.max(2, 1.1 + note.textContent.length * 0.055)); } if (box.hidden) { if (note.className) { note.className = ''; noteT = 0; } return; }
      going = noteT > 0 ? 0.4 : going - dt; const k = Math.max(0, f.health / f.most); set('hp', life.firstChild, 'transform', `scaleX(${k.toFixed(3)})`); const cls = (f.venom > 0 ? 'venom ' : '') + (k < 0.3 ? 'low' : '') + (f.shield > 0 ? ' guard' : ''); if (last.life !== cls) life.className = last.life = cls; const t = String(Math.max(0, Math.ceil(f.health))); if (last.hpt !== t) life.lastChild.textContent = last.hpt = t;
      hurtT = Math.max(0, hurtT - dt * 2.2); set('hurt', hurt, 'opacity', Math.min(1, hurtT + (k < 0.3 ? 0.25 : 0)).toFixed(2));
      slots.forEach((b, i) => { const d = SPELL[f.slots[i]], c = f.cools[d.id] || 0; set('c' + i, b.firstChild, 'transform', `scaleY(${(c / f.coolOf(d.id)).toFixed(2)})`); const off = f.blocked(d.id) === 'level'; if (last['o' + i] !== off) { last['o' + i] = off; b.classList.toggle('off', off); } });
      point(f, camera, w, h);
      const m = f.target; if (!m) { tag.hidden = true; return; } v.set(m.x, land.at(m.x, m.z) + (m.stage === 2 ? 1.35 : m.def.height) * m.size + 0.28 + (m.air || 0), m.z).project(camera); if (v.z > 1 || Math.abs(v.x) > 1.05) { tag.hidden = true; return; } tag.hidden = false; const how = m.phase === 'wind' ? 'wind' : m.phase === 'recover' || m.state === 'stagger' ? 'open' : ''; if (last.how !== how) { last.how = how; tag.className = how; } tag.classList.toggle('keeper', !!m.keeper); tag.classList.toggle('dire', !!m.dire); const name = `${m.def.name} ${m.level}${f.counts && !m.keeper ? ` · ${Math.ceil(m.health)}` : ''}`; if (last.who !== m) { last.who = m; tells = this.tells?.(m) || ''; tellT = tells ? 4.5 : 0; tag.firstChild.textContent = tells; } if (last.foe !== name) tag.children[1].textContent = last.foe = name; const on = tellT > 0; if (on) tellT -= dt; if (last.tells !== on) tag.classList.toggle('tells', last.tells = on); last.foeW = Math.max(46, name.length * 3.7 + 8, on ? tells.length * 3.2 + 8 : 0); set('foeHp', tag.lastChild.firstChild, 'transform', `scaleX(${m.hp.toFixed(3)})`);
      tag.style.transform = `translate(-50%,-100%) translate(${Math.max(last.foeW, Math.min(w - last.foeW, (v.x + 1) / 2 * w)).toFixed(1)}px,${Math.max(h > 600 ? 132 : 92, under && under + 36, this.told && this.told + 34, going > 0 && low + 36, Math.min(h * (h > 600 ? 0.62 : 0.8), (1 - v.y) / 2 * h)).toFixed(1)}px)`;
    },
  };
}

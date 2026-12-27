// The book: skills, spells and pockets. One button opens it, only in the magical world; time stands still while it is open.
import { SKILLS, TABLE, MAX } from '../game/skills.js';
import { TUNE } from '../game/tuning.js';
import { SPELLS, SPELL } from '../spells/defs.js';
import { ITEMS } from '../game/bag.js';
import { SKILL_ICON, BOOK, icon } from './icons.js';
import { GUIDE, unlocks } from './guide.js';
import { now, known, tells, suits } from '../game/figures.js';
import { NAMES } from '../mobs/names.js';
const p = d => `<path d="${d}"/>`, ART = {
  hat: p('M3 17h18M5 17c0-6 2.500-10 7-10s7 4 7 10M10 7.500V5h4v2.500M10 7.500V13M14 7.500V13'),
  acorn: p('M5 10.500c0-4 3.500-6 7-6s7 2 7 6zM12 4.500V2.500M6.500 10.500c0 5 2.500 8.500 5.500 11 3-2.500 5.500-6 5.500-11') + p('M9 7.500h.01M12 7h.01M15 7.500h.01'),
  fluff: p('M5 15c-2-1-2-4 .5-4.500C5 7.500 8 6 10 7.500c1-2.500 5-2.500 6 0 2.500-.5 4 2 3 4 2 1.500 1 5-1.500 5-1 2.500-4.500 2.500-5.500 1-1.500 2-5.500 1.500-5.500-1.500-.5.300-1 .2-1.500-1z') + p('M9 11.500c1-.8 2-.8 3 0M13 14c1-.8 2-.8 3 0'), goo: p('M9.500 3h5M10.500 3v5L6.500 15c-1.500 3 0 6 3 6h5c3 0 4.500-3 3-6l-4-7V3') + p('M7.500 14.500c2-1.500 3 .8 4.500.8s2.500-2 4.500-.8M11 18h.01M14 17.500h.01'), leaf: p('M5 19C4 10 9 4 20 4c0 10-5 16-13 14.500M5 21c1-5 4-9 9-11.500') + p('M9.500 11.500l3 .5M13.500 14.500l.3-3'), coal: p('M6 8l5-3.500L18 6l2 6-3.500 7-7 1L4 15z') + p('M6 8l5 3.500L18 6M11 11.500l-1.500 8.500M11 11.500l9 .5'),
  quill: p('M19.500 3.500c-7 .5-11.500 5-12.500 12.500 7 0 12-5 12.500-12.500zM18 5C12.500 9 8.500 14 4.500 20.500') + p('M9.500 9.500l3 1M12.500 7l3.500.8'), soap: p('M4 13c0-2 1.500-3 3.500-3h9c2 0 3.500 1 3.500 3v3c0 2-1.500 3-3.500 3h-9C5.500 19 4 18 4 16z') + p('M8 14.500c2 1 5-1 8 0M7 6.500a1.800 1.800 0 1 0 .1 0M13 4.500a1.200 1.200 0 1 0 .1 0M17 7a.9.9 0 1 0 .1 0'), card: p('M3 6h18v12H3z') + p('M13 6v12M15.500 11h3.500M15.500 14h3.500M16.500 7.800h2.500M5 15l2.500-4 2 2.500L11 12'), wick: p('M12 9.500c-1.800-1.300-2-3.200 0-6.500 2 3.300 1.800 5.200 0 6.500zM12 9.500c-3 3 3 5 0 8') + p('M8 17.500h8l1 3.500H7z'), spoon: p('M8.500 3.500c2.500-.6 4.500 1.500 4 4s-2.500 3.500-4.500 3-2.800-2.500-2.500-4 1.500-2.700 3-3z') + p('M10.500 10.500c1 2.500 4.500 3 5 5.500.4 2-1 3-.5 5'), flag: p('M6 21V3.500M6 4c4-2 6 2 12 0l-2 4 2 4c-6 2-8-2-12 0') + p('M10 7l2 1.500M13 6.500l-1.500 2.500'),
  lump: p('M5 15c0-4 3-4 4-7s5-4 7-1 0 4 2 6 1 7-4 7.500S5 19.500 5 15z') + p('M9.500 12c.5-1.500 1.500-2 2-3'), hand: p('M7 12V6.500a1.300 1.300 0 0 1 2.600 0V11M9.600 10.500V4.800a1.300 1.300 0 0 1 2.600 0v5.700M12.200 10.500V5.500a1.300 1.300 0 0 1 2.600 0V11M14.800 11V7.500a1.300 1.300 0 0 1 2.600 0V14c0 4-2 6.500-5.500 6.500-3 0-4.400-1.600-5.600-4L4.500 13c-.6-1.400 1-2.300 1.900-1.200L7.500 13.500'), pocket: p('M4.500 5h15v9c0 4-3.500 6-7.500 6s-7.500-2-7.500-6zM4.500 8.500h15'), pack: p('M6 10c0-4 2-6 6-6s6 2 6 6v10H6zM9.500 4.300V2.800h5v1.500M8.500 20v-5.500h7V20M8.500 10h7'),
  close: p('M6 6l12 12M18 6L6 18'), back: p('M15 5l-7 7 7 7'),
};
const num = n => Math.floor(n).toLocaleString('en-GB'), PLACE = { pocketL: 'Left pocket', pocketR: 'Right pocket', hand: 'Other hand' };

export function createBook({ hud, game, spellIcon, onOpen, sound }) {
  const b = document.createElement('button'), root = document.createElement('section'); b.type = 'button'; b.id = 'bBook'; b.innerHTML = `${icon(BOOK)}<i></i>`; b.setAttribute('aria-label', 'Your book: skills, spells, pockets'); b.hidden = true;
  root.id = 'book'; root.hidden = true; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Your book'); hud.append(b, root);
  let tab = 'skills', skill = null, slot = 0, held = null, news = game.save.data.news ||= {};      // skills with something in them that has not been looked at yet
  const { skills, bag } = game, missing = id => id === 'ice_shard' && skills.level('embercraft') < TUNE.unlock.ice ? `Embercraft ${TUNE.unlock.ice}` : 'Comes by itself', learnt = () => SPELLS.filter(d => skills.can(d) && game.spellKnown(d.id));

  const seen = id => { if (!news[id]) return; delete news[id]; dot(); game.save.write(); }, dot = () => b.classList.toggle('new', SKILLS.some(s => news[s.id]));
  const grid = () => `${game.next?.() ? `<p class="next1"><b>Where next?</b>${game.next()}</p>` : ''}<div class="grid">${SKILLS.map(s => { const l = skills.level(s.id); return `<button type="button" class="tile ${s.id}${skill === s.id ? ' on' : ''}${news[s.id] ? ' new' : ''}" data-skill="${s.id}" aria-label="${s.name}, level ${l}${news[s.id] ? ', something new' : ''}"><s></s><span>${icon(SKILL_ICON[s.id])}</span><b>${l}</b><em>${s.name}</em><u><i style="transform:scaleX(${skills.progress(s.id).toFixed(3)})"></i></u></button>`; }).join('')}</div><p class="total">Total level ${SKILLS.reduce((a, s) => a + skills.level(s.id), 0)}</p>`;
  // what it is worth now, in figures, what the next level adds, and what comes after that
  function worth(id, l, list) {
    const own = SPELLS.filter(d => d.skill === id && skills.can(d) && game.spellKnown(d.id)), w = game.will, o = { spells: own, will: { stay: w.has('stay'), hold: w.has('hold'), call: w.has('call'), firm: w.has('firm') }, met: game.record.kinds }, a = now(skills.level, id, o), z = l < MAX ? now(q => q === id ? l + 1 : skills.level(q), id, o) : a;
    const next = list.find(u => u.level > l && !u.stuck), R = game.record, s = suits(skills.level, id, NAMES, R.kinds, R.seen || {}), beasts = id === 'beastlore' ? Object.keys(NAMES).map(k => [NAMES[k], tells(skills.level, k, known(skills.level, k, R.kinds, R.seen || {}))]).filter(q => q[1]) : [];
    return `<dl class="now"><h4>Now</h4>${a.map(([t, v], i) => `<div><dt>${t}</dt><dd>${v}${z[i]?.[1] !== v ? ` <i>→ ${z[i][1]}</i>` : ''}</dd></div>`).join('')}${s ? `<p>${s.good.length ? `Good against: <b>${s.good.join(', ')}</b>. ` : ''}${s.bad.length ? `Wasted on: ${s.bad.join(', ')}` : ''}</p>` : ''}${beasts.map(([n, t]) => `<p><b>${n}</b>: ${t}</p>`).join('')}${a.some(([, v], i) => z[i]?.[1] !== v) ? `<p>In green: at level ${l + 1}</p>` : ''}${next ? `<p>Next, at ${next.level}: <b>${next.text}</b></p>` : id === 'will' && list.some(u => u.level > l) ? `<p>Next, at ${list.find(u => u.level > l).level}: <b>something new</b></p>` : ''}</dl>`;
  }
  function page(id) {
    const s = SKILLS.find(q => q.id === id), g = GUIDE[id], l = skills.level(id), x = skills.xp(id), next = l < MAX ? TABLE[l + 1] - x : 0, list = [...unlocks(id), ...(id === 'will' ? game.will.pages() : [])].sort((a, b) => a.level - b.level);
    return `<article class="page ${id}"><header><button type="button" class="back" data-back aria-label="Back to all skills">${icon(ART.back)}</button><span class="big">${icon(SKILL_ICON[id])}</span><div><h3>${s.name}</h3><p>${g.line}</p></div><strong>${l}</strong></header>
      <div class="bar"><i style="transform:scaleX(${skills.progress(id).toFixed(3)})"></i><span>${next ? `${num(Math.ceil(next))} to level ${l + 1}` : 'There is no more. Go outside'}</span></div><p class="does">${g.does} <small>${g.grows}</small></p>${worth(id, l, list)}
      <ol>${list.map(u => `<li class="${u.level <= l && !u.stuck ? 'got' : 'far'}"><b>${u.level}</b><div>${u.spell && spellIcon(u.spell) ? `<span class="si">${spellIcon(u.spell)}</span>` : ''}<span>${u.text}${u.more && u.level <= l ? `<small>${u.more}</small>` : ''}</span>${u.id === 'sense' || u.id === 'map' ? `<button type="button" class="put" data-put="${u.id}" aria-pressed="${game.will.shows(u.id)}">${game.will.shows(u.id) ? 'Put away' : 'Bring out'}</button>` : ''}</div></li>`).join('')}</ol></article>`;
  }
  const intro = `<article class="page idle"><p class="does">Nine things you are getting better at, whether you like it or not. Tap one.</p></article>`;
  const spells = () => { const now = SPELL[game.fight.slots[slot]]; return `<div class="slots" role="group" aria-label="Spells at your thumb">${game.fight.slots.map((id, i) => !game.slotKnown(i) ? '' : `<button type="button" class="sl ${SPELL[id].skill}${i === slot ? ' on' : ''}" data-slot="${i}" aria-label="Button ${i + 1}: ${SPELL[id].name}">${spellIcon(id)}<b>${i + 1}</b></button>`).join('')}</div><p class="does"><b>${now.name}</b> <small>${now.blurb}</small></p><p class="total">Pick a button above, then what it should do</p>
    <div class="spells">${SPELLS.map(d => { const ok = skills.can(d) && game.spellKnown(d.id); return `<button type="button" class="sp1 ${d.skill}${ok ? '' : ' far'}${game.fight.slots.includes(d.id) ? ' used' : ''}" data-spell="${d.id}" ${ok ? '' : 'aria-disabled="true"'}>${spellIcon(d.id)}<span>${ok ? d.name : skills.can(d) ? missing(d.id) : `${SKILLS.find(s => s.id === d.skill).name} ${d.level}`}</span></button>`; }).join('')}</div>`; };
  const cell = (k, label, art) => { const s = bag.slots[k]; return `<button type="button" class="cell${held === k ? ' on' : ''}${s ? '' : ' empty'}" data-cell="${k}" aria-label="${label}: ${s ? `${ITEMS[s.id].name}, ${s.n}` : 'empty'}">${icon(s ? ART[s.id] : art)}${s ? `<b>${s.n}</b>` : ''}<em>${label}</em></button>`; };
  const pockets = () => { const s = held && bag.slots[held], it = s && ITEMS[s.id], n = bag.nextPack; return `<div class="hands"><div class="cell tool">${icon(ART.lump)}<em>The tool</em></div>${cell('hand', PLACE.hand, ART.hand)}${cell('pocketL', PLACE.pocketL, ART.pocket)}${cell('pocketR', PLACE.pocketR, ART.pocket)}</div>
    ${bag.pack ? `<div class="pack">${Array.from({ length: bag.pack }, (_, i) => cell('pack' + i, 'Pack', ART.pack)).join('')}</div>` : ''}${n ? `<p class="total">${bag.pack ? 'More room' : 'A backpack'} at Shaping ${n[0]}. ${bag.pack ? '' : 'Until then: two hands, two pockets, no complaints'}</p>` : ''}
    <div class="thing">${it ? `<p class="does"><b>${it.name}</b> <small>${it.blurb}</small></p><div class="acts">${it.use ? `<button type="button" data-use>${it.use}${bag.good > 1 ? '. And then some' : ''}</button><button type="button" class="dim" data-drop>Leave it here</button>` : ''}</div><p class="total">Tap another place to move it</p>` : `<p class="does">${Object.keys(bag.slots).length ? 'Tap something you are carrying.' : 'Nothing but lint, and the lint is yours. Creatures leave things behind when they go.'}</p>`}</div>`; };
  function draw(keep = false) {
    if (tab === 'skills' && skill) seen(skill);
    const at = keep ? root.querySelector('.body')?.scrollTop || 0 : 0, body = tab === 'skills' ? `<div class="two${skill ? ' deep' : ''}"><div class="left">${grid()}</div><div class="right">${skill ? page(skill) : intro}</div></div>` : tab === 'spells' ? spells() : pockets();
    root.innerHTML = `<nav role="tablist">${[['skills', 'Skills'], ['spells', 'Spells'], ['pockets', 'Pockets']].map(([id, t]) => `<button type="button" role="tab" data-tab="${id}" aria-selected="${tab === id}">${t}</button>`).join('')}<button type="button" class="x" data-close aria-label="Close the book">${icon(ART.close)}</button></nav><div class="body ${tab}">${body}</div>`; if (at) root.querySelector('.body').scrollTop = at;
  }
  const api = {
    get isOpen() { return !root.hidden; }, button: b,
    open(t = null, s = null) { if (b.hidden) return false; if (t) tab = t; skill = s; held = null; root.hidden = false; draw(); onOpen(true); sound('book:open'); return true; },
    close(quietly = false) { if (root.hidden) return; root.hidden = true; onOpen(false); if (!quietly) sound('book:close'); },
    show(yes) { b.hidden = !yes; dot(); if (!yes) api.close(true); }, news(id) { news[id] = 1; dot(); }, refresh() { if (api.isOpen) draw(true); },
  };
  root.addEventListener('click', e => {
    const q = e.target.closest('button'); if (!q) return; const d = q.dataset; let s = 'tick';
    if ('close' in d) return api.close(); if (d.tab) { tab = d.tab; skill = held = null; } else if (d.skill) { skill = d.skill; } else if (d.put) game.will.toggle(d.put); else if ('back' in d) skill = null; else if (d.slot) slot = +d.slot;
    else if (d.spell) { if (skills.can(SPELL[d.spell]) && game.spellKnown(d.spell)) { game.setSlot(slot, d.spell); s = 'set'; } else s = 'no'; }
    else if (d.cell) { if (held && held !== d.cell && bag.slots[held]) { bag.move(held, d.cell); held = null; s = 'set'; } else held = held === d.cell || !bag.slots[d.cell] ? null : d.cell; } else if ('use' in d) { s = game.useItem(held) ? 'use' : 'no'; if (!bag.slots[held]) held = null; } else if ('drop' in d) { bag.drop(held); held = null; }
    sound('ui:' + s); draw(!d.tab && !d.skill && !('back' in d)); root.querySelector(d.skill ? ".back" : "[aria-selected=true]")?.focus({ preventScroll: true });
  });
  // the page behind must not see these fingers, or it would stop the list from scrolling
  for (const t of ['touchmove', 'pointerdown', 'wheel']) root.addEventListener(t, e => e.stopPropagation(), { passive: true });
  { let id = null; b.addEventListener('pointerdown', e => { id = e.pointerId; }); b.addEventListener('pointerup', e => { if (id === e.pointerId) { id = null; api.isOpen ? api.close() : api.open(); } }); b.addEventListener('pointercancel', () => { id = null; }); b.addEventListener('touchend', e => { if (e.cancelable) e.preventDefault(); }, { passive: false }); b.addEventListener('click', e => { if (e.detail === 0) api.isOpen ? api.close() : api.open(); }); }
  addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return; if (e.code === 'KeyB' && !b.hidden) api.isOpen ? api.close() : api.open(); else if (e.code === 'Escape' && api.isOpen) api.close(); });
  return api;
}

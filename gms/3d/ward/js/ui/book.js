// The book: skills, spells and inventory. One button opens it, only in the magical world; time stands still while it is open.
import { SKILLS, TABLE, MAX } from '../game/skills.js';
import { TUNE } from '../game/tuning.js';
import { SPELLS, SPELL } from '../spells/defs.js';
import { inventory } from './inventory.js';
import { SKILL_ICON, BOOK, icon } from './icons.js';
import { GUIDE, unlocks } from './guide.js';
import { now, known, tells, suits } from '../game/figures.js';
import { NAMES } from '../mobs/names.js';
const p = d => `<path d="${d}"/>`, ART = {
  close: p('M6 6l12 12M18 6L6 18'), back: p('M15 5l-7 7 7 7'),
};
const num = n => Math.floor(n).toLocaleString('en-GB');

export function createBook({ hud, game, spellIcon, onOpen, sound }) {
  const b = document.createElement('button'), root = document.createElement('section'); b.type = 'button'; b.id = 'bBook'; b.innerHTML = `${icon(BOOK)}<i></i>`; b.setAttribute('aria-label', 'Your book: skills, spells, inventory'); b.hidden = true;
  root.id = 'book'; root.hidden = true; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Your book'); hud.append(b, root);
  let tab = 'skills', skill = null, slot = 0, news = game.save.data.news ||= {};      // skills with something in them that has not been looked at yet
  const { skills } = game, missing = id => id === 'ice_shard' && skills.level('embercraft') < TUNE.unlock.ice ? `Embercraft ${TUNE.unlock.ice}` : 'Comes by itself', learnt = () => SPELLS.filter(d => skills.can(d) && game.spellKnown(d.id));

  const seen = id => { if (!news[id]) return; delete news[id]; dot(); game.save.write(); }, dot = () => b.classList.toggle('new', SKILLS.some(s => news[s.id]));
  const grid = () => `${game.next?.() ? `<p class="next1"><b>Where next?</b>${game.next()}</p>` : ''}<div class="grid">${SKILLS.map(s => { const l = skills.level(s.id); return `<button type="button" class="tile ${s.id}${skill === s.id ? ' on' : ''}${news[s.id] ? ' new' : ''}" data-skill="${s.id}" aria-label="${s.name}, level ${l}${news[s.id] ? ', something new' : ''}"><s></s><span>${icon(SKILL_ICON[s.id])}</span><b>${l}</b><em>${s.name}</em><u><i style="transform:scaleX(${skills.progress(s.id).toFixed(3)})"></i></u></button>`; }).join('')}</div><p class="total">Total level ${SKILLS.reduce((a, s) => a + skills.level(s.id), 0)}</p>`;
  // what it is worth now, in figures, what the next level adds, and what comes after that
  function worth(id, l, list) {
    const own = SPELLS.filter(d => d.skill === id && skills.can(d) && game.spellKnown(d.id)), w = game.will, o = { spells: own, gear: game.bag.stats, will: { stay: w.has('stay'), hold: w.has('hold'), call: w.has('call'), firm: w.has('firm') }, met: game.record.kinds }, a = now(skills.level, id, o), z = l < MAX ? now(q => q === id ? l + 1 : skills.level(q), id, o) : a;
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
  const pack = inventory(root, game, draw, sound);
  function draw(keep = false) {
    if (tab === 'skills' && skill) seen(skill);
    const at = keep ? root.querySelector('.body')?.scrollTop || 0 : 0, body = tab === 'skills' ? `<div class="two${skill ? ' deep' : ''}"><div class="left">${grid()}</div><div class="right">${skill ? page(skill) : intro}</div></div>` : tab === 'spells' ? spells() : pack.render();
    root.classList.toggle("gear", tab === "pockets");
    root.innerHTML = `<nav role="tablist">${[['skills', 'Skills'], ['spells', 'Spells'], ['pockets', 'Inventory']].map(([id, t]) => `<button type="button" role="tab" data-tab="${id}" aria-selected="${tab === id}">${t}</button>`).join('')}<button type="button" class="x" data-close aria-label="Close the book">${icon(ART.close)}</button></nav><div class="body ${tab}">${body}</div>`; if (at) root.querySelector('.body').scrollTop = at;
  }
  const api = {
    get isOpen() { return !root.hidden; }, button: b,
    open(t = null, s = null) { if (b.hidden) return false; if (t) tab = t; skill = s; root.hidden = false; draw(); onOpen(true); sound('book:open'); return true; },
    close(quietly = false) { if (root.hidden) return; pack.dismiss(); root.hidden = true; onOpen(false); if (!quietly) sound('book:close'); },
    show(yes) { b.hidden = !yes; dot(); if (!yes) api.close(true); }, news(id) { news[id] = 1; dot(); }, refresh() { if (api.isOpen) draw(true); },
  };
  root.addEventListener('click', e => {
    const q = e.target.closest('button'); if (!q) return; const d = q.dataset; let s = 'tick';
    if ('close' in d) return api.close(); if (d.tab) { tab = d.tab; skill = null; } else if (d.skill) { skill = d.skill; } else if (d.put) game.will.toggle(d.put); else if ('back' in d) skill = null; else if (d.slot) slot = +d.slot;
    else if (d.spell) { if (skills.can(SPELL[d.spell]) && game.spellKnown(d.spell)) { game.setSlot(slot, d.spell); s = 'set'; } else s = 'no'; }
    else if (d.cell) return pack.inspect(d.cell);
    sound('ui:' + s); draw(!d.tab && !d.skill && !('back' in d)); root.querySelector(d.skill ? ".back" : "[aria-selected=true]")?.focus({ preventScroll: true });
  });
  // the page behind must not see these fingers, or it would stop the list from scrolling
  for (const t of ['touchmove', 'pointerdown', 'wheel']) root.addEventListener(t, e => e.stopPropagation(), { passive: true });
  { let id = null; b.addEventListener('pointerdown', e => { id = e.pointerId; }); b.addEventListener('pointerup', e => { if (id === e.pointerId) { id = null; api.isOpen ? api.close() : api.open(); } }); b.addEventListener('pointercancel', () => { id = null; }); b.addEventListener('touchend', e => { if (e.cancelable) e.preventDefault(); }, { passive: false }); b.addEventListener('click', e => { if (e.detail === 0) api.isOpen ? api.close() : api.open(); }); }
  addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return; if (e.code === 'KeyI' && !b.hidden && !e.target.closest?.('input, textarea, select, [contenteditable=true]')) {
      if (api.isOpen && tab === 'pockets') api.close();
      else api.open('pockets');
    } else if (e.code === 'KeyB' && !b.hidden) api.isOpen ? api.close() : api.open(); else if (e.code === 'Escape' && api.isOpen && !pack.dismiss()) api.close(); });
  return api;
}

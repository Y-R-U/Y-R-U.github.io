// The book: skills, spells and inventory. One button opens it, later in daylight too; time stands still while it is open.
import { SKILLS, TABLE, MAX } from '../game/skills.js';
import { heroLevel } from '../game/level.js';
import { routeHint, SITE_LEVEL, DOCKS_LEVEL } from '../game/reach.js';
import { TUNE } from '../game/tuning.js';
import { SPELLS, SPELL } from '../spells/defs.js';
import { illustrate } from './relics.js';
import { inventory } from './inventory.js';
import { shopPage } from './shop.js';
import { SKILL_ICON, BOOK, icon, whole as num } from './icons.js';
import { GUIDE, unlocks } from './guide.js';
import { MAGIC, describe } from './magic.js';
import { now, known, tells, suits } from '../game/figures.js';
import { NAMES } from '../mobs/names.js';
const p = d => `<path d="${d}"/>`, ART = {
  close: p('M6 6l12 12M18 6L6 18'), back: p('M15 5l-7 7 7 7'),
};

export function createBook({ hud, game, spellIcon, onOpen, sound }) {
  const b = document.createElement('button'), root = document.createElement('section'); b.type = 'button'; b.id = 'bBook'; b.innerHTML = `${icon(BOOK)}<i></i>`; b.setAttribute('aria-label', 'Your book: skills, spells, inventory'); b.hidden = true;
  root.id = 'book'; root.hidden = true; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Your book'); hud.append(b, root);
  let tab = 'skills', skill = null, slot = 0, news = game.save.data.news ||= {};      // skills with something in them that has not been looked at yet
  const { skills } = game, missing = id => id === 'ice_shard' && skills.level('embercraft') < TUNE.unlock.ice ? `Embercraft ${TUNE.unlock.ice}` : 'Comes by itself', learnt = () => SPELLS.filter(d => skills.can(d) && game.spellKnown(d.id));

  const seen = id => { if (!news[id]) return; delete news[id]; dot(); game.save.write(); }, dot = () => b.classList.toggle('new', SKILLS.some(s => news[s.id]));
  const badge = document.createElement('button');
  badge.type = 'button';
  badge.id = 'heroBadge';
  hud.querySelector('#fight').append(badge);
  // Combat uses whole skill levels. Round away floating point noise at the gates.
  const score = () => Math.round(heroLevel(skills.level) * 100);
  function updateBadge() {
    const level = Math.floor(score() / 100);
    badge.textContent = 'Lv ' + level;
    badge.setAttribute('aria-label', 'Character level ' + level + '. Show progress');
  }
  function daylightProgress(level) {
    const rows = [
      [TUNE.dayBook, 'Read the book', 'Open Skills, Spells and Inventory in daylight.'],
      [TUNE.dayMend, 'Mend at a distance', `Mending ${SPELL.mend_object.level} · Face a damaged object within ${TUNE.dayMend.range} m.`],
      ...Object.entries(TUNE.daySpells).map(([id, rule]) => {
        const spell = SPELL[id];
        return [rule, 'Prepare ' + spell.name, game.isPrepared(id) ? 'Ready for the dark.' :
          game.spellKnown(id) && skills.can(spell) ? 'Prepare once under Spells in daylight.' : 'Learn the spell first.'];
      })
    ].filter(([rule]) => level >= rule.glimpse);
    if (!rows.length) return '';
    return '<h3>Daylight abilities</h3>' + rows.map(([rule, title, detail]) =>
      `<p><b>${title}</b><br>${level < rule.level ? 'I can sense it. Character level ' + rule.level + ' to use it.<br>' : ''}${detail}</p>`
    ).join('');
  }
  function character() {
    const value = score(), level = Math.floor(value / 100), percent = level === MAX ? 100 : value % 100;
    const D = game.save.data;
    const routes = [
      ['station', 'Police station', TUNE.next.station], ['unit', 'Garden unit', TUNE.next.unit],
      ['site', 'Unfinished flats', SITE_LEVEL, 'foreman'], ['docks', 'Shipping docks', DOCKS_LEVEL, 'lord']
    ].filter(([to,,need,boss]) => !D.places?.[to] && !(boss && D.lairs?.[boss]?.won) && level < need);
    const weights = [['Striking', 50], ['Higher of Embercraft and Frostcraft', 20], ['Warding', 15], ['Shaping', 10], ['Mending', 5]];
    return `<details class="heroLevel">
      <summary><b>Character level ${level}</b><span>${level === MAX ? 'Maximum' : percent + '% to ' + (level + 1)}</span>
      <i><u style="width:${percent}%"></u></i></summary>
      <div><p>Each full skill level adds its share to your character level.</p>
      ${weights.map(([name,n]) => `<div>${name}<strong>${n}%</strong></div>`).join('')}
      ${daylightProgress(level)}
      ${routes.length ? '<h3>Upcoming locations</h3>' : ''}
      ${routes.map(([to,name]) => `<p><b>${name}</b><br>${routeHint(D, to, level)}</p>`).join('')}</div>
    </details>`;
  }
  badge.addEventListener('click', () => {
    if (api.open('skills')) root.querySelector('.heroLevel').open = true;
  });
  updateBadge();
  const grid = () => `${character()}${game.next?.() ? `<p class="next1"><b>Where next?</b>${game.next()}</p>` : ''}<div class="grid">${SKILLS.map(s => { const l = skills.level(s.id); return `<button type="button" class="tile ${s.id}${skill === s.id ? ' on' : ''}${news[s.id] ? ' new' : ''}" data-skill="${s.id}" aria-label="${s.name}, level ${l}${news[s.id] ? ', something new' : ''}"><s></s><span>${icon(SKILL_ICON[s.id])}</span><b>${l}</b><em>${s.name}</em><u><i style="transform:scaleX(${skills.progress(s.id).toFixed(3)})"></i></u></button>`; }).join('')}</div><p class="total">Combined skill levels ${SKILLS.reduce((a, s) => a + skills.level(s.id), 0)}</p>
    <section class="skillRoad"><h3>Next upgrades</h3>${SKILLS.map(s=>({s,goal:unlocks(s.id).find(u=>!u.stuck&&u.level>skills.level(s.id))}))
      .filter(o=>o.goal).sort((a,b)=>(a.goal.level-skills.level(a.s.id))-(b.goal.level-skills.level(b.s.id))).slice(0,3)
      .map(({s,goal})=>`<button class="${s.id}" data-skill="${s.id}"><span>${s.name} ${goal.level}</span> ${goal.spell?MAGIC[goal.spell][0]:goal.text}</button>`).join('')}</section>`;
  // what it is worth now, in figures, what the next level adds, and what comes after that
  function worth(id, l, list) {
    const own = SPELLS.filter(d => d.skill === id && skills.can(d) && game.spellKnown(d.id)), w = game.will, o = { spells: own, gear: game.bag.stats, will: { stay: w.has('stay'), hold: w.has('hold'), call: w.has('call'), firm: w.has('firm') }, met: game.record.kinds }, a = now(skills.level, id, o), z = l < MAX ? now(q => q === id ? l + 1 : skills.level(q), id, o) : a;
    const next = list.find(u => u.level > l && !u.stuck), R = game.record, s = suits(skills.level, id, NAMES, R.kinds, R.seen || {}), beasts = id === 'beastlore' ? Object.keys(NAMES).map(k => [NAMES[k], tells(skills.level, k, known(skills.level, k, R.kinds, R.seen || {}))]).filter(q => q[1]) : [];
    return `<dl class="now"><h4>Current bonuses</h4>${a.map(([t, v], i) => `<div><dt>${t}</dt><dd>${v}${z[i]?.[1] !== v ? ` <i>→ ${z[i][1]}</i>` : ''}</dd></div>`).join('')}${s ? `<p>${s.good.length ? `Good against: <b>${s.good.join(', ')}</b>. ` : ''}${s.bad.length ? `Wasted on: ${s.bad.join(', ')}` : ''}</p>` : ''}${beasts.map(([n, t]) => `<p><b>${n}</b>: ${t}</p>`).join('')}${a.some(([, v], i) => z[i]?.[1] !== v) ? `<p>In green: at level ${l + 1}</p>` : ''}${next ? `<p>Next, at ${next.level}: <b>${next.text}</b></p>` : id === 'will' && list.some(u => u.level > l) ? `<p>Next, at ${list.find(u => u.level > l).level}: <b>something new</b></p>` : ''}</dl>`;
  }
  function page(id) {
    const s = SKILLS.find(q => q.id === id), g = GUIDE[id], l = skills.level(id), x = skills.xp(id), next = l < MAX ? TABLE[l + 1] - x : 0, list = [...unlocks(id), ...(id === 'will' ? game.will.pages() : [])].sort((a, b) => a.level - b.level);
    return `<article class="page ${id}"><header><button type="button" class="back" data-back aria-label="Back to all skills">${icon(ART.back)}</button><span class="big">${icon(SKILL_ICON[id])}</span><div><h3>${s.name}</h3><p>${g.line}</p></div><strong>${l}</strong></header>
      <div class="bar"><i style="transform:scaleX(${skills.progress(id).toFixed(3)})"></i><span>${next ? `${num(Math.ceil(next))} to level ${l + 1}` : 'There is no more. Go outside'}</span></div><p class="does">${g.does} <small>${g.grows}</small></p>${worth(id, l, list)}
      <ol>${list.map(u => `<li class="${u.level <= l && !u.stuck ? 'got' : 'far'}"><b>${u.level}</b><div>${u.spell && spellIcon(u.spell) ? `<span class="si">${spellIcon(u.spell)}</span>` : ''}<span>${u.spell?`<button class="detailLink" data-spell="${u.spell}">${u.text} ›<small>${MAGIC[u.spell][0]}</small></button>`:u.text}${!u.spell && u.more && u.level <= l ? `<small>${u.more}</small>` : ''}</span>${u.id === 'sense' || u.id === 'map' ? `<button type="button" class="put" data-put="${u.id}" aria-pressed="${game.will.shows(u.id)}">${game.will.shows(u.id) ? 'Put away' : 'Bring out'}</button>` : ''}</div></li>`).join('')}</ol></article>`;
  }
  const intro = () => `<article class="page idle"><h3>Skills guide</h3><p class="does">Choose a skill to see bonuses and unlocks.</p>${SKILLS.map(s=>`<button class="${s.id}" data-skill="${s.id}"><b>${s.name}</b> ${GUIDE[s.id].line}</button>`).join('')}</article>`;
  const usable = d => skills.can(d) && game.spellKnown(d.id);
  const school = d => SKILLS.find(s => s.id===d.skill).name;
  const requirement = d => skills.can(d) ? missing(d.id) : school(d)+' '+d.level;
  const sockets = () => game.fight.slots.map((id,i) => !game.slotKnown(i) ? '' :
    `<button type="button" class="sl ${SPELL[id].skill}${i===slot?' on':''}" data-slot="${i}" aria-label="Button ${i+1}: ${SPELL[id].name}">${spellIcon(id)}<b>${i+1}</b></button>`).join('');
  function daylightSpells() {
    const real = game.stage?.twin.world === 'real';
    const rows = Object.entries(TUNE.daySpells).map(([id, rule]) => {
      const armed = game.isPrepared(id), d = SPELL[id];
      if (score() < rule.glimpse * 100 || !real && !armed) return '';
      const ready = game.canPrepare(id);
      const action = !ready ? score() < rule.level * 100 ? 'Level ' + rule.level : 'Learn spell'
        : armed ? real ? 'Ready ✓' : 'Ready' : 'Prepare';
      const effect = id === 'heal_swirl' ? `Heal at ${rule.fraction*100}% health or less` : 'Shield when combat begins';
      return `<button type="button" class="${d.skill}" data-prepare="${id}" aria-pressed="${armed}" ${!real || !ready ? 'disabled' : ''}>
        <i>${spellIcon(id)}</i><span>${d.name}<small>${effect}</small></span><b>${action}</b></button>`;
    }).join('');
    return rows ? `<section class="daySpells"><h3>Daylight spells</h3><p>${real ? 'Prepare once for the dark. Tap again to cancel.' : 'Prepared in daylight.'} Each casts once when ready, without taking a slot.</p>${rows}</section>` : '';
  }
  function spells() {
    if (!game.slotKnown(slot)) slot=game.fight.slots.findIndex((_,i)=>game.slotKnown(i));
    const current=SPELL[game.fight.slots[slot]];
    const entries = list => list.map(d => {
      const equipped = game.fight.slots.indexOf(d.id), known = usable(d);
      return `<button type="button" class="sp1 ${d.skill}${known?'':' far'}${equipped>=0 && game.slotKnown(equipped)?' used':''}" data-spell="${d.id}">
        <i>${spellIcon(d.id)}</i><span>${d.name}<small>${MAGIC[d.id][0]} ${known?'':'· '+requirement(d)}</small></span>
        ${equipped>=0 && game.slotKnown(equipped)?`<b>${equipped+1}</b>`:''}</button>`;
    }).join('');
    const ready=SPELLS.filter(usable), locked=SPELLS.filter(d=>!usable(d));
    return `<div class="spellRack"><div class="slots">${sockets()}</div>
      <div>${current?`<button data-spell="${current.id}">Slot ${slot+1} · ${current.name}</button>`:'No spell slots unlocked yet'}<p>Tap a spell to see its effects.</p></div></div>
      ${daylightSpells()}
      ${ready.length?`<h3>Learned <small>${ready.length} / ${SPELLS.length}</small></h3><div class="spells">${entries(ready)}</div>`:''}
      ${locked.length?`<h3>To unlock</h3><div class="spells">${entries(locked)}</div>`:''}`;
  }
  function inspectSpell(id, trigger) {
    const d=SPELL[id], ready=usable(d), [kind,how,tip]=MAGIC[id];
    const info=describe(d,skills,game.bag.stats);
    const day=TUNE.dayMend;
    const daylight=id==='mend_object' && score()>=day.glimpse*100
      ? `<p><strong>Daylight · Character ${day.level} + Mending ${d.level}</strong><br>Face a broken object up to ${day.range} m away and tap Mend. No slot needed. Wait ${day.cooldown} seconds between repairs. Up close, use Tidy up.</p>` : '';
    const modal=document.createElement('div');
    modal.className='inspect magicGlass '+d.skill;
    modal.setAttribute('role','dialog'); modal.setAttribute('aria-modal','true'); modal.setAttribute('aria-label',d.name);
    for (const el of root.children) el.inert=true;
    root.append(modal);
    let choice=game.slotKnown(slot)?slot:game.fight.slots.findIndex((_,i)=>game.slotKnown(i));
    modal.innerHTML=`<article>
      <button class="dismiss" data-cancel aria-label="Close details">×</button>
      <header><i>${spellIcon(id)}</i><div><div class="grade">${school(d)} · Level ${d.level}</div><h2>${d.name}</h2></div></header>
      <div class="explain"><strong>${kind}</strong><p>${how}</p><p class="tip">${tip}</p>${daylight}</div>
      <div class="spellStats">${info.map(([label,value])=>`<div><small>${label}</small><b>${value}</b></div>`).join('')}</div>
      <div class="spellAssign">${ready && choice>=0 ? `<p>Choose a spell slot</p><div class="slots">${sockets()}</div><div class="lootActions"><button data-equip data-apply></button></div>`:
        `<p>${ready?'Unlock a slot to equip this spell':skills.can(d)?requirement(d):'Preview · Requires '+requirement(d)}</p>`}</div>
    </article>`;
    const update=()=>{
      for (const b of modal.querySelectorAll('[data-slot]')) b.classList.toggle('on',Number(b.dataset.slot)===choice);
      const apply=modal.querySelector('[data-equip]');
      if (apply) apply.textContent=game.fight.slots[choice]===id?'Equipped · Done':`Equip in slot ${choice+1} · Replace ${SPELL[game.fight.slots[choice]].name}`;
    };
    update();
    modal.querySelector('.dismiss').focus({preventScroll:true});
    modal.onclick=e=>{
      e.stopPropagation();
      const b=e.target.closest('button');
      if (e.target===modal || b?.hasAttribute('data-cancel')) { pack.dismiss(); trigger.focus({preventScroll:true}); return; }
      if (!b) return;
      if (b.dataset.slot) { choice=+b.dataset.slot; update(); return; }
      if (b.hasAttribute('data-equip') && game.slotKnown(choice) && usable(d)) {
        slot=choice;
        if (game.fight.slots[slot]!==id) { game.setSlot(slot,id); game.save.write(); }
        pack.dismiss(); sound('ui:set'); draw(true);
      }
    };
  }
  const crate = shopPage(root, game, draw, sound, () => pack.dismiss()), pack = inventory(root, game, draw, sound, crate.kept); let trading = false;
  function draw(keep = false) {
    if (root.querySelector('.inspect')) pack.dismiss();
    if (tab === 'skills' && skill) seen(skill);
    const at = keep ? root.querySelector('.body')?.scrollTop || 0 : 0, body = tab === 'skills' ? `<div class="two${skill ? ' deep' : ''}"><div class="left">${grid()}</div><div class="right">${skill ? page(skill) : intro()}</div></div>` : tab === 'spells' ? spells() : tab === 'shop' ? crate.render() : pack.render();
    root.classList.add("gear");
    root.innerHTML = `<nav role="tablist">${[['skills', 'Skills'], ['spells', 'Spells'], ['pockets', 'Inventory'], ...trading ? [['shop', 'The crate']] : []].map(([id, t]) => `<button type="button" role="tab" data-tab="${id}" aria-selected="${tab === id}">${t}</button>`).join('')}<button type="button" class="x" data-close aria-label="Close the book">${icon(ART.close)}</button></nav><div class="body ${tab}">${body}</div>`; if (at) root.querySelector('.body').scrollTop = at;
    if (tab === 'pockets' || tab === 'shop') illustrate(root);
  }
  const day = TUNE.dayBook, hint = `I can sense the pages here, but they won’t open in daylight until character level ${day.level}.`;
  const api = {
    get isOpen() { return !root.hidden; }, button: b,
    open(t = null, s = null) { if (b.hidden) return false;
      if (b.classList.contains('glimpse')) { game.ui.glimpse(hint); return false; }
      updateBadge(); trading = t === 'shop'; if (t) tab = t; else if (tab === 'shop') tab = 'pockets'; skill = s; root.hidden = false; draw(); onOpen(true); sound('book:open'); return true; },
    close(quietly = false) { if (root.hidden) return; pack.dismiss(); root.hidden = true; onOpen(false); if (!quietly) sound('book:close'); },
    daylight(allowed) {
      const level = allowed ? score() / 100 : 0;
      const visible = level >= day.glimpse, locked = visible && level < day.level;
      if (b.hidden === visible || locked !== b.classList.contains('glimpse')) api.show(visible, locked);
    },
    show(yes, locked = false) {
      b.classList.toggle('glimpse', locked);
      b.setAttribute('aria-label', locked ? hint : 'Your book: skills, spells, inventory');
      badge.hidden = b.hidden = !yes; if (yes) updateBadge(); dot(); if (!yes) api.close(true); }, news(id) { updateBadge(); news[id] = 1; dot(); }, refresh() { if (api.isOpen) draw(true); },
  };
  root.addEventListener('click', e => {
    const q = e.target.closest('button'); if (!q) return; const d = q.dataset; let s = 'tick';
    if ('close' in d) return api.close(); if (d.tab) { tab = d.tab; skill = null; } else if (d.skill) { skill = d.skill; } else if (d.put) game.will.toggle(d.put); else if ('back' in d) skill = null; else if (d.slot) slot = +d.slot;
    else if (d.prepare) {
      if (game.prepare(d.prepare)) {
        sound('ui:set'); draw(true);
        root.querySelector('[data-prepare="'+d.prepare+'"]')?.focus({preventScroll:true});
      }
      return;
    }
    else if (d.spell) return inspectSpell(d.spell,q);
    else if (d.cell) return pack.inspect(d.cell);
    else if (d.ware) return crate.inspect(d.ware);
    else if (d.use) { if (game.use(d.use)) s = 'set'; draw(true); sound('ui:' + s); return; }
    sound('ui:' + s); draw(!d.tab && !d.skill && !('back' in d)); if (!e.detail) root.querySelector(d.skill ? ".back" : "[aria-selected=true]")?.focus({ preventScroll: true });
  });
  // the page behind must not see these fingers, or it would stop the list from scrolling
  for (const t of ['touchmove', 'pointerdown', 'wheel']) root.addEventListener(t, e => e.stopPropagation(), { passive: true });
  { let id = null; b.addEventListener('pointerdown', e => { id = e.pointerId; }); b.addEventListener('pointerup', e => { if (id === e.pointerId) { id = null; api.isOpen ? api.close() : api.open(); } }); b.addEventListener('pointercancel', () => { id = null; }); b.addEventListener('touchend', e => { if (e.cancelable) e.preventDefault(); }, { passive: false }); b.addEventListener('click', e => { if (e.detail === 0) api.isOpen ? api.close() : api.open(); }); }
  const pages = { KeyK: 'skills', KeyM: 'spells', KeyI: 'pockets', KeyL: 'skills' };
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || !document.getElementById('panel').hidden ||
        e.target.isContentEditable || e.target.closest?.('input, textarea, select')) return;
    if (e.code === 'Escape' && api.isOpen) { if (!pack.dismiss()) api.close(); return; }
    const page = pages[e.code];
    if (b.hidden || (!page && e.code !== 'KeyB')) return;
    e.preventDefault();
    const level = e.code === 'KeyL';
    if (api.isOpen && (!page || page === tab && (!level || root.querySelector('.heroLevel')?.open))) return api.close();
    if (api.open(page) && level) root.querySelector('.heroLevel').open = true;
  });
  return api;
}

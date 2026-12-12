import { SLOTS, SLOT_NAME } from '../data/items.js';
import { UPGRADES } from '../data/progress.js';
import { RELICS } from '../data/relics.js';
import { computeStats, ATTR } from '../sim/stats.js';
import { itemMods, setSources, slotOf, classOf, sortItems, describe, salvageYield } from '../meta/items.js';
import * as M from '../meta/meta.js';
import { salvage, salvageBelow } from '../meta/economy.js';
import { echoSources } from '../meta/ascend.js';
import { itemIcon, tooltip } from './itemart.js';
import { icon } from './pix.js';

// The character screen: the hero large (the 3D view shows through .hole), eight slots, the bag, stats, stat points.
// api: meta, changed() (re-dress the hero, push gear into a live run, save), inRun, close(), holeRect(el)
const ROWS = [['power', 'Damage', 1], ['atkSpeed', 'Attack speed', 2], ['crit', 'Critical', '%'], ['critMul', 'Critical hit', 'x'], ['maxHp', 'Life', 0], ['armour', 'Armour', 0], ['speed', 'Move speed', 1], ['domRegen', 'Regen in light', 1], ['skill', 'Skill power', '%1'], ['luck', 'Luck', '%'], ['coin', 'Coins found', '%1'], ['aura', 'Aura', 1]];
const fmt = (v, f) => (f === '%' ? Math.round(v * 100) + '%' : f === '%1' ? Math.round(v * 100) + '%' : f === 'x' ? 'x' + v.toFixed(2) : v.toFixed(f));
const ATTRS = [['might', 'Might', 'Damage', 'sword', 'ff9c7c'], ['vigor', 'Vigor', 'Life and armour', 'heart', 'ff8c98'], ['spirit', 'Spirit', 'Skills, spirit, regen', 'nova', '9ce8ff'], ['swift', 'Swift', 'Speed, attack speed, crits', 'arrow', 'c8ff9a']];
const relicMods = (m) => m.relics.filter((id) => RELICS[id]?.mods).map((id) => ({ mods: RELICS[id].mods(1) }));
const upMods = (m) => Object.entries(m.upgrades).filter(([id, r]) => r && UPGRADES[id].mods).map(([id, r]) => ({ mods: UPGRADES[id].mods(r) }));
// Stats from meta alone (no run boons). `eq` overrides what is worn, for comparisons.
export function metaStats(m, eq = M.equipped(m), bare = false) {
  const w = eq.find((it) => slotOf(it) === 'weapon'), weapon = w ? describe(w).type.split(' · ')[1] || 'sword' : 'sword', attributes = M.attributesAt(m, m.level);
  if (bare) return computeStats({ attributes, sources: [], weapon });
  const sources = [...eq.map((it) => ({ mods: itemMods(it) })), ...setSources(eq).map((s) => ({ mods: s.def.mods?.() || [] })), ...upMods(m), ...relicMods(m), ...echoSources(m).filter((s) => s.def.mods).map((s) => ({ mods: s.def.mods(s.v) }))];
  return computeStats({ attributes, sources, weapon });
}
export function statDiff(m, it) {
  const eq = M.equipped(m), s = slotOf(it), now = metaStats(m, eq), then = metaStats(m, [...eq.filter((x) => slotOf(x) !== s), it]), out = [];
  for (const [k, n, f] of ROWS) { const d = then[k] - now[k]; if (Math.abs(d) > (f === 0 ? 0.5 : 0.004)) out.push([n, (d > 0 ? '+' : '') + (f === 0 ? Math.round(d) : f === '%' || f === '%1' ? Math.round(d * 100) + '%' : d.toFixed(2)), d > 0]); }
  return out;
}

export function createGearScreen({ host, api }) {
  let tab = 'bag', sortBy = 'rarity', sel = null, focus = 0, msg = '';
  const m = () => api.meta, worn = (slot) => M.byUid(m(), m().eq[slot]);
  const bag = () => sortItems(m().inv.filter((it) => !M.isWorn(m(), it)), sortBy);
  const tipEl = document.createElement('div'); tipEl.className = 'ftip'; document.body.appendChild(tipEl);
  const ownedSetNames = (it) => (it.set ? M.equipped(m()).filter((x) => x.set === it.set).map((x) => describe(x).name.replace(/ \+\d+$/, '')) : []);
  const tipFor = (it) => { const isW = M.isWorn(m(), it); return tooltip(it, { worn: isW ? null : worn(slotOf(it)), owned: ownedSetNames(it), diff: isW ? null : statDiff(m(), it) }); };

  function slotCell(slot) {
    const it = worn(slot), on = sel && ((sel.slot === slot && !sel.uid) || (it && sel.uid === it.uid));
    return `<button class="gs ${it ? 'has' : ''} ${on ? 'sel' : ''}" data-a="slot" data-s="${slot}" style="--rc:#${it ? describe(it).color : '3c2c5c'}" aria-label="${SLOT_NAME[slot]}">${it ? itemIcon(it) : `<i class="ph ph-${slot}"></i>`}${it?.plus ? `<sup>+${it.plus}</sup>` : ''}<span>${SLOT_NAME[slot]}</span></button>`;
  }
  function render() {
    const mm = m(), L = bag(), st = metaStats(mm), base = metaStats(mm, [], true), free = M.freePoints(mm), cur = sel?.uid ? M.byUid(mm, sel.uid) : sel?.slot ? worn(sel.slot) : null;
    const cells = L.map((it, i) => `<button class="bc ${sel?.uid === it.uid ? 'sel' : ''} ${i === focus ? 'foc' : ''}" data-a="item" data-u="${it.uid}" style="--rc:#${describe(it).color}">${itemIcon(it)}${it.plus ? `<sup>+${it.plus}</sup>` : ''}${it.lock ? '<u class="lk"></u>' : ''}${it.bound ? '<u class="bd"></u>' : ''}</button>`).join('') + Array.from({ length: Math.max(0, M.bagSize(mm) - L.length) }, () => '<span class="bc empty"></span>').join('');
    const acts = cur ? (() => { const isW = M.isWorn(mm, cur); return `<div class="acts">${isW ? (slotOf(cur) === 'weapon' ? '' : btn('unequip', 'Take off')) : btn('equip', 'Wear it', 'big')}${btn('lock', cur.lock ? 'Unlock' : 'Lock')}${btn('bind', cur.bound ? 'Unbind' : 'Bind')}${!isW && !cur.lock && cur.base !== 'wornSword' ? btn('salvage', 'Salvage') : ''}</div>`; })() : '';
    const detail = cur ? tipFor(cur) + acts : sel?.slot ? `<p class="fine">Nothing worn as ${SLOT_NAME[sel.slot].toLowerCase()}. Pick something from the bag.</p>` : `<p class="fine">${api.touch() ? 'Tap' : 'Click'} a slot or anything in the bag.</p>`;
    const stats = `<table class="stt"><tr><th></th><th>Base</th><th>Gear</th><th>Final</th></tr>${ROWS.map(([k, n, f]) => `<tr><td>${n}</td><td>${fmt(base[k], f)}</td><td class="${st[k] - base[k] > 1e-3 ? 'up' : st[k] - base[k] < -1e-3 ? 'dn' : ''}">${Math.abs(st[k] - base[k]) < 1e-3 ? '-' : (st[k] > base[k] ? '+' : '') + fmt(st[k] - base[k], f)}</td><td>${fmt(st[k], f)}</td></tr>`).join('')}</table>`;
    const pts = `<div class="pts"><p>${free ? `<b class="g">${free}</b> point${free > 1 ? 's' : ''} free. Unspent points are auto-assigned until you place them.` : 'Every point placed. Three more each level.'}</p>${ATTRS.map(([k, n, t, ic, c]) => `<div class="at">${icon(ic, c, 1.5)}<span><b>${n} <em>${M.attributesAt(mm, mm.level)[k]}</em></b>${t}${mm.attrs[k] ? ` <i class="fine">(${mm.attrs[k]} placed)</i>` : ''}</span>${btn('pt', '+', free ? '' : 'dis', `data-k="${k}" aria-label="Add a point to ${n}"`)}</div>`).join('')}<div class="rowb">${btn('auto', 'Auto-assign')}${btn('respec', 'Respec', api.canRespec() ? '' : 'dis')}</div>${api.canRespec() ? '' : '<p class="fine">Respec is free at the Sanctum.</p>'}</div>`;
    host.innerHTML = `<div class="gw"><div class="doll"><div class="slots l">${SLOTS.slice(0, 4).map(slotCell).join('')}</div><div class="hole"></div><div class="slots r">${SLOTS.slice(4).map(slotCell).join('')}</div>
      <div class="who"><b>The Wanderer</b> · level ${mm.level}${mm.asc.rank ? ` · ascended ${mm.asc.rank}` : ''}<span>${icon('coin', 'ffcf50', 1)} ${mm.coins} &nbsp; ${mat('ash', mm)} ${mat('ember', mm)} ${mat('glass', mm)}</span></div></div>
      <div class="side panel"><div class="tabs">${tabBtn('bag', 'Bag ' + L.length + '/' + M.bagSize(mm))}${tabBtn('stats', 'Stats' + (free ? ' •' : ''))}<button class="pb x" data-a="close" aria-label="Close">${api.touch() ? 'Close' : 'Close <kbd>I</kbd>'}</button></div>
      ${tab === 'bag' ? `<div class="tools"><span class="fine">Sort</span>${['rarity', 'slot', 'level'].map((k) => `<button class="sb ${sortBy === k ? 'on' : ''}" data-a="sort" data-k="${k}">${k}</button>`).join('')}${btn('junk', 'Salvage commons')}</div><div class="grid">${cells}</div><div class="det">${msg ? `<p class="msg">${msg}</p>` : ''}${detail}</div>` : `<div class="stw">${stats}${pts}</div>`}</div></div>`;
    host.querySelectorAll('[data-a]').forEach((b) => b.addEventListener('click', () => act(b.dataset.a, b)));
    if (!api.touch()) host.querySelectorAll('[data-u],[data-s]').forEach((b) => { b.addEventListener('pointerenter', (e) => hover(b, e)); b.addEventListener('pointerleave', () => { tipEl.className = 'ftip'; }); });
    msg = '';
  }
  const mat = (k, mm) => `<em class="mat m-${k}" title="${k}">${mm.mats[k]}</em>`;
  const btn = (a, t, o = '', extra = '') => `<button class="pb ${o}" data-a="${a}" ${extra}>${t}</button>`;
  const tabBtn = (k, t) => `<button class="tb ${tab === k ? 'on' : ''}" data-a="tab" data-k="${k}">${t}</button>`;
  function hover(b, e) {
    const it = b.dataset.u ? M.byUid(m(), +b.dataset.u) : worn(b.dataset.s); if (!it) return;
    tipEl.innerHTML = tipFor(it); tipEl.className = 'ftip on'; const r = b.getBoundingClientRect(), w = tipEl.offsetWidth, h = tipEl.offsetHeight;
    let x = r.right + 8, y = r.top; if (x + w > innerWidth - 8) x = r.left - w - 8; if (x < 8) x = 8; if (y + h > innerHeight - 8) y = innerHeight - h - 8; tipEl.style.transform = `translate(${x | 0}px,${Math.max(8, y) | 0}px)`; void e;
  }
  function act(a, b) {
    const mm = m(), cur = sel?.uid ? M.byUid(mm, sel.uid) : null;
    if (a === 'close') return api.close();
    if (a === 'tab') { tab = b.dataset.k; tipEl.className = 'ftip'; }
    else if (a === 'sort') sortBy = b.dataset.k;
    else if (a === 'slot') { const it = worn(b.dataset.s); sel = it && sel?.uid === it.uid ? null : { slot: b.dataset.s, uid: it?.uid }; }
    else if (a === 'item') { const u = +b.dataset.u; if (sel?.uid === u && !api.touch()) { M.equip(mm, u); api.changed(); } else sel = { uid: u }; focus = bag().findIndex((x) => x.uid === u); }
    else if (a === 'equip' && cur) { M.equip(mm, cur.uid); api.changed(); sel = { slot: slotOf(cur), uid: cur.uid }; }
    else if (a === 'unequip' && cur) { M.unequip(mm, slotOf(cur)); api.changed(); }
    else if (a === 'lock' && cur) { M.toggleLock(mm, cur.uid); api.changed(true); }
    else if (a === 'bind' && cur) { if (!M.toggleBind(mm, cur.uid)) msg = `You can bind ${M.bindCap(mm)} pieces. Unbind one first.`; api.changed(true); }
    else if (a === 'salvage' && cur) { const y = salvage(mm, cur.uid); if (y) { msg = 'Salvaged: ' + yieldText(y); sel = null; api.changed(true); } }
    else if (a === 'junk') { const y = salvageBelow(mm, 0); msg = y.n ? `Salvaged ${y.n}: ${yieldText(y)}` : 'No unlocked commons in the bag.'; api.changed(true); }
    else if (a === 'pt') { M.spendPoint(mm, b.dataset.k); api.changed(true); }
    else if (a === 'auto' || a === 'respec') { if (a === 'auto' || api.canRespec()) M.respec(mm); api.changed(true); }
    render();
  }
  const yieldText = (y) => [y.ash && `${y.ash} ash`, y.ember && `${y.ember} ember`, y.glass && `${y.glass} glass`, y.coins && `${y.coins} coins`].filter(Boolean).join(', ');
  return {
    open() { sel = null; focus = 0; tab = 'bag'; render(); },
    render,
    hide() { tipEl.className = 'ftip'; },
    key(e) {
      const L = bag(), cols = Math.max(1, Math.round((host.querySelector('.grid')?.clientWidth || 300) / (host.querySelector('.bc')?.offsetWidth || 40)));
      const mv = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols }[e.code];
      if (mv !== undefined && tab === 'bag' && L.length) { focus = Math.max(0, Math.min(L.length - 1, focus + mv)); sel = { uid: L[focus].uid }; render(); return true; }
      if (e.code === 'Enter' && sel?.uid) { act('equip'); return true; }
      if (e.code === 'KeyL' && sel?.uid) { act('lock'); return true; } if (e.code === 'KeyB' && sel?.uid) { act('bind'); return true; }
      if ((e.code === 'KeyX' || e.code === 'Delete') && sel?.uid) { act('salvage'); return true; }
      if (e.code === 'KeyS') { sortBy = { rarity: 'slot', slot: 'level', level: 'rarity' }[sortBy]; render(); return true; }
      if (e.code === 'KeyC') { tab = tab === 'bag' ? 'stats' : 'bag'; render(); return true; }
      return false;
    },
  };
}
export { ATTR, salvageYield };

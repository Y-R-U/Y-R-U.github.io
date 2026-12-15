import { SUPPLIES, UPGRADES, ECHO, BRANCHES } from '../data/progress.js';
import { zoneData, ZONES } from '../data/zones.js';
import * as M from '../meta/meta.js';
import * as E from '../meta/economy.js';
import * as A from '../meta/ascend.js';
import { describe, MAX_PLUS, slotOf, sortItems, salvageYield, itemName } from '../meta/items.js';
import { itemIcon, tooltip } from './itemart.js';
import { statDiff } from './gear.js';
import { icon } from './pix.js';
import { TITLES } from '../data/titles.js';
import * as Q from '../meta/quests.js';
import { ROLE, SURVIVOR } from '../data/survivors.js';

// The Sanctum's furniture: labels pinned to the 3D stall, forge and stone, a bar of the same buttons for thumbs and
// keys, and the three screens behind them. api: meta, open(screen), start(), gear(), project(x,y,z,out), changed(), touch()
const btn = (a, t, o = '', extra = '') => `<button class="pb ${o}" data-a="${a}" ${extra}>${t}</button>`;
const cost = (c, m) => [c.coins && `<span class="${m.coins < c.coins ? 'no' : ''}">${icon('coin', 'ffcf50', 1)}${c.coins}</span>`, c.ash && `<span class="${m.mats.ash < c.ash ? 'no' : ''}"><em class="mat m-ash"></em>${c.ash}</span>`, c.ember && `<span class="${m.mats.ember < c.ember ? 'no' : ''}"><em class="mat m-ember"></em>${c.ember}</span>`, c.glass && `<span class="${m.mats.glass < c.glass ? 'no' : ''}"><em class="mat m-glass"></em>${c.glass}</span>`].filter(Boolean).join(' ');
const purse = (m) => `<div class="purse">${icon('coin', 'ffcf50', 1)}<b>${m.coins}</b><em class="mat m-ash"></em>${m.mats.ash}<em class="mat m-ember"></em>${m.mats.ember}<em class="mat m-glass"></em>${m.mats.glass}</div>`;

export function createSanctumUI({ root, api, spots }) {
  const el = document.createElement('div'); el.id = 'sanct'; el.className = 'off'; root.appendChild(el);
  const pins = {}, P = {}; let msg = '';
  const NAME = { shop: 'Shop', smith: 'Smith', seer: 'Seer', codex: 'Archive', pets: 'Companions', quests: 'Quests' };
  function build() {
    const m = api.meta, z = zoneData(m.zone), open = (k) => Q.hasService(m, k === 'codex' ? 'archivist' : k), left = Q.openQuests(m).filter((q) => q.dim <= Math.max(m.zone, m.best + 1)).length;
    const lock = (k) => { const id = ROLE[k === 'codex' ? 'archivist' : k]; return id && !m.survivors.includes(id) ? SURVIVOR[id] : null; };
    const keys = ['shop', 'smith', 'seer', 'codex', 'pets', 'quests', 'anchor', ...(m.endless ? ['endless'] : [])].filter((k) => !lock(k));
    el.innerHTML = `<div class="stl">${purse(m)}<p class="fine">Level ${m.level}${m.asc.rank ? ' · ascended ' + m.asc.rank : ''} · ${icon('lamp', 'ffe27a', 1)} ${m.anchors} · ${icon('heart', 'ff8c98', 1)} ${m.potions}</p>${m.title && TITLES[m.title] ? `<p class="fine g">${icon('crown', 'ffe27a', 1)} ${TITLES[m.title].name}${m.final?.cleared ? ` · cleared ${m.final.clears}×` : ''}</p>` : ''}${m.endless ? `<p class="fine endl">Endless · best depth ${m.endlessBest}</p>` : ''}${msg ? `<p class="fine smsg">${msg}</p>` : ''}</div>
      <h2 class="stitle">The Sanctum</h2>
      ${keys.map((k) => `<button class="pin pin-${k}" data-a="${k}">${k === 'anchor' ? `Enter ${z.name}` : k === 'endless' ? 'Endless' : k === 'quests' && left ? `Quests <b>${left}</b>` : NAME[k]}</button>`).join('')}
      <div class="sbar">${btn('gear', `Gear${api.touch() ? '' : ' <kbd>I</kbd>'}`)}${['shop', 'smith', 'seer'].map((k) => btn(k, NAME[k], open(k) ? '' : 'dis')).join('')}${btn('codex', 'Codex')}${btn('quests', 'Quests')}${m.endless ? btn('endless', 'Endless') : ''}${btn('anchor', `Dimension ${m.zone} ▶`, 'big')}</div>
      <div class="scorner"><button data-a="help" aria-label="How to play">?</button><button data-a="settings" aria-label="Settings">${icon('spin', 'f4e6c4', 1.4)}</button><button data-a="title" aria-label="Title screen">${icon('house', 'f4e6c4', 1.4)}</button></div>`;
    msg = '';
    el.querySelectorAll('[data-a]').forEach((b) => b.addEventListener('click', () => {
      const a = b.dataset.a, who = lock(a);
      if (who && a !== 'codex') { msg = `Nobody runs the ${NAME[a]} yet. ${who.name} is somewhere in Dimension ${who.dim}, ${zoneData(who.dim).name}.`; build(); return; }
      if (a === 'anchor') api.start(); else if (a === 'gear') api.gear(); else api.open(a);
    }));
    for (const k in pins) delete pins[k]; for (const k of keys) pins[k] = el.querySelector('.pin-' + k);
  }
  return {
    show(v) { el.className = v ? '' : 'off'; if (v) build(); },
    refresh() { if (el.className !== 'off') build(); },
    say(t) { msg = t; if (el.className !== 'off') build(); },
    update() { if (el.className === 'off') return; for (const k in pins) { const s = spots[k]; api.project(s.x, s.y, s.z, P); pins[k].style.transform = `translate(${P.x | 0}px,${P.y | 0}px) translate(-50%,-100%)`; } },
  };
}

// ---- Shop ----
export function shopScreen(host, api, state = { tab: 'supplies', sel: -1 }) {
  const m = api.meta; E.refreshStock(m); let msg = state.msg || ''; state.msg = '';
  const tabs = [['supplies', 'Supplies'], ['gear', 'Today’s gear'], ['upgrades', 'Upgrades']].map(([k, t]) => `<button class="tb ${state.tab === k ? 'on' : ''}" data-a="tab" data-k="${k}">${t}</button>`).join('');
  let body = '';
  if (state.tab === 'supplies') body = `<div class="rows">${Object.entries(SUPPLIES).map(([id, s]) => { const n = M.supplyCount(m, id), p = E.priced(m, s.price), full = n >= s.cap; return `<div class="row">${icon(s.icon, s.color, 2)}<span><b>${s.name}</b> <em>${n}/${s.cap}</em><br>${s.text}</span>${btn('buy', full ? 'Full' : `${icon('coin', 'ffcf50', 1)} ${p}`, full || m.coins < p ? 'dis' : 'big', `data-k="${id}"`)}</div>`; }).join('')}</div>`;
  else if (state.tab === 'gear') { const it = m.shop.stock[state.sel]; body = `<p class="fine">New stock every day (UTC). One of each.</p><div class="stock">${m.shop.stock.map((s, i) => { const sold = m.shop.sold.includes(i); return `<button class="bc big ${state.sel === i ? 'sel' : ''} ${sold ? 'sold' : ''}" data-a="pick" data-i="${i}" style="--rc:#${describe(s).color}">${itemIcon(s)}<span>${sold ? 'Sold' : icon('coin', 'ffcf50', 1) + E.stockPrice(m, s)}</span></button>`; }).join('')}</div><div class="det">${it ? tooltip(it, { worn: M.byUid(m, m.eq[slotOf(it)]), diff: statDiff(m, it) }) + (m.shop.sold.includes(state.sel) ? '' : `<div class="acts">${btn('buyStock', `Buy for ${icon('coin', 'ffcf50', 1)} ${E.stockPrice(m, it)}`, m.coins < E.stockPrice(m, it) ? 'dis' : 'big')}</div>`) : '<p class="fine">Pick a piece to see it.</p>'}</div>`; }
  else body = `<div class="rows">${Object.entries(UPGRADES).map(([id, u]) => { const r = m.upgrades[id] || 0, max = r >= u.max, p = E.upgradePrice(m, id); return `<div class="row">${icon(u.icon, 'ffe27a', 2)}<span><b>${u.name}</b> <em class="pips">${'◆'.repeat(r)}${'◇'.repeat(u.max - r)}</em><br>${r ? u.text(r) : 'Not yet'}${max ? '' : ` → <b class="g">${u.text(r + 1)}</b>`}</span>${btn('up', max ? 'Done' : `${icon('coin', 'ffcf50', 1)} ${p}`, max || m.coins < p ? 'dis' : 'big', `data-k="${id}"`)}</div>`; }).join('')}</div>`;
  host.innerHTML = `<div class="panel wide shop"><div class="hdr"><h2>Mrs Okafor’s</h2>${purse(m)}</div><p class="say">“Everything’s second hand. Including me.”</p><div class="tabs">${tabs}</div>${msg ? `<p class="msg">${msg}</p>` : ''}${body}<div class="rowb">${btn('back', 'Back to the Sanctum', 'big')}</div></div>`;
  const again = () => shopScreen(host, api, state);
  host.querySelectorAll('[data-a]').forEach((b) => b.addEventListener('click', () => {
    const a = b.dataset.a;
    if (a === 'back') return api.back();
    if (a === 'tab') { state.tab = b.dataset.k; state.sel = state.tab === 'gear' ? 0 : -1; }
    else if (a === 'buy') { if (E.buySupply(m, b.dataset.k)) { state.msg = `Bought a ${SUPPLIES[b.dataset.k].name}.`; api.changed(); } }
    else if (a === 'pick') state.sel = +b.dataset.i;
    else if (a === 'buyStock') { const it = m.shop.stock[state.sel]; if (E.buyStock(m, state.sel)) { state.msg = `Bought ${itemName(it)}. It is in your bag.`; api.changed(); } else state.msg = M.bagCount(m) >= M.bagSize(m) ? 'Your bag is full.' : 'Not enough coins.'; }
    else if (a === 'up') { if (E.buyUpgrade(m, b.dataset.k)) { state.msg = `${UPGRADES[b.dataset.k].name} improved.`; api.changed(); } }
    again();
  }));
}

// ---- Smith ----
export function smithScreen(host, api, state = { uid: 0 }) {
  const m = api.meta, L = [...M.equipped(m), ...sortItems(m.inv.filter((it) => !M.isWorn(m, it)), 'rarity')]; if (!M.byUid(m, state.uid)) state.uid = L[0]?.uid || 0;
  const it = M.byUid(m, state.uid), msg = state.msg || ''; state.msg = '';
  let work = '';
  if (it) {
    const up = E.upgradeCost(m, it), rr = E.rerollCost(m, it), y = salvageYield(it), worn = M.isWorn(m, it), nxt = up && { ...it, plus: (it.plus || 0) + 1 };
    work = `<div class="det">${tooltip(it, {})}</div><div class="work">
      <div class="job"><b>Upgrade</b> ${it.plus || 0} → ${Math.min(MAX_PLUS, (it.plus || 0) + 1)} of ${MAX_PLUS}${up ? `<p>${describe(nxt).implicit.concat(describe(nxt).affixes).slice(0, 3).join(', ')}</p><div class="cost">${cost(up, m)}</div>${btn('upgrade', 'Upgrade', up.coins > m.coins || up.ash > m.mats.ash || up.ember > m.mats.ember || up.glass > m.mats.glass ? 'dis' : 'big')}` : '<p class="fine">As good as it gets.</p>'}</div>
      <div class="job"><b>Reroll an affix</b>${m.chalk ? ` <em class="g">${m.chalk} chalk: free</em>` : ''}${it.aff.length ? `<div class="cost">${m.chalk ? 'Free' : cost(rr, m)}</div><div class="affs">${describe(it).affixes.map((t, i) => btn('reroll', t, !m.chalk && (rr.coins > m.coins || rr.ember > m.mats.ember) ? 'dis' : '', `data-i="${i}"`)).join('')}</div>` : '<p class="fine">Nothing to reroll.</p>'}</div>
      <div class="job"><b>Salvage</b><div class="cost">${cost({ ...y, coins: 0 }, { coins: 1e9, mats: { ash: 1e9, ember: 1e9, glass: 1e9 } })} ${icon('coin', 'ffcf50', 1)}${y.coins}</div>${worn || it.lock || it.base === 'wornSword' ? `<p class="fine">${worn ? 'Take it off first.' : it.lock ? 'Locked.' : 'Keep it. You may need it.'}</p>` : btn('salvage', 'Salvage', '')}</div></div>`;
  }
  host.innerHTML = `<div class="panel wide smith"><div class="hdr"><h2>Big Dev’s Forge</h2>${purse(m)}</div><p class="say">“Bring me anything. I’ll hit it till it’s better.”</p>${msg ? `<p class="msg">${msg}</p>` : ''}<div class="sm"><div class="grid">${L.map((x) => `<button class="bc ${x.uid === state.uid ? 'sel' : ''} ${M.isWorn(m, x) ? 'worn' : ''}" data-a="pick" data-u="${x.uid}" style="--rc:#${describe(x).color}">${itemIcon(x)}${x.plus ? `<sup>+${x.plus}</sup>` : ''}</button>`).join('')}</div><div class="smr">${work}</div></div><div class="rowb">${btn('back', 'Back to the Sanctum', 'big')}</div></div>`;
  host.querySelectorAll('[data-a]').forEach((b) => b.addEventListener('click', () => {
    const a = b.dataset.a;
    if (a === 'back') return api.back();
    if (a === 'pick') state.uid = +b.dataset.u;
    else if (a === 'upgrade') { if (E.upgrade(m, state.uid)) { state.msg = `${itemName(it)}. Clang.`; api.changed(); } }
    else if (a === 'reroll') { if (E.reroll(m, state.uid, +b.dataset.i)) { state.msg = 'Rerolled: ' + describe(it).affixes[+b.dataset.i]; api.changed(); } }
    else if (a === 'salvage') { const y = E.salvage(m, state.uid); if (y) { state.msg = `Salvaged for ${[y.ash && y.ash + ' ash', y.ember && y.ember + ' ember', y.glass && y.glass + ' glass', y.coins + ' coins'].filter(Boolean).join(', ')}.`; state.uid = 0; api.changed(); } }
    smithScreen(host, api, state);
  }));
}

// ---- Seer: ascension, the Echo tree, free respec, where to begin ----
export function seerScreen(host, api, state = {}) {
  const m = api.meta, msg = state.msg || ''; state.msg = ''; const can = A.canAscend(m), starts = A.allowedStarts(m), sel = state.node && ECHO[state.node];
  const tree = Object.keys(BRANCHES).map((br) => `<div class="br" style="--bc:#${BRANCHES[br].color}"><b>${BRANCHES[br].name}</b>${[0, 1, 2, 3, 4].map((row) => `<div class="tr">${Object.values(ECHO).filter((n) => n.br === br && n.row === row).map((n) => { const r = A.nodeRank(m, n.id), s = A.nodeState(m, n.id); return `<button class="nd ${s} ${state.node === n.id ? 'sel' : ''}" data-a="node" data-k="${n.id}" aria-label="${n.name}">${icon(n.icon, s === 'locked' ? '5c5070' : BRANCHES[br].color, 1.5)}<sub>${r}/${n.max}</sub></button>`; }).join('')}</div>`).join('')}</div>`).join('');
  const info = sel ? `<div class="ndi"><b>${sel.name}</b> <em>${A.nodeRank(m, sel.id)}/${sel.max}</em><p>${A.nodeRank(m, sel.id) ? sel.text(A.nodeRank(m, sel.id)) : 'Not yet taken.'}${A.nodeRank(m, sel.id) < sel.max ? ` Next: <b class="g">${sel.text(A.nodeRank(m, sel.id) + 1)}</b>` : ''}</p>${btn('buyNode', `Take it: ${sel.cost} Echo${sel.cost > 1 ? 'es' : ''}`, A.nodeState(m, sel.id) === 'buy' ? 'big' : 'dis')}${A.nodeState(m, sel.id) === 'locked' ? '<p class="fine">Take the one above it first.</p>' : ''}</div>` : `<p class="fine">${api.touch() ? 'Tap' : 'Click'} a node to read it.</p>`;
  host.innerHTML = `<div class="panel wide seer"><div class="hdr"><h2>Old Wren</h2><div class="purse">${icon('ghost', 'c8a0ff', 1)}<b>${m.asc.echoes}</b> Echoes</div></div><p class="say">“You’ve been here before. You just don’t remember the other times.”</p>${msg ? `<p class="msg">${msg}</p>` : ''}
    <div class="seerw"><div class="asc"><b>Ascension${m.asc.rank ? ' ' + m.asc.rank : ''}</b><p>${can ? `Let it all go: level, coins, the dimension, every piece you have not bound. Keep relics, secrets and bound gear. You would gain <b class="g">${A.echoesFor(m)} Echoes</b> and a brighter aura.` : `Clear Dimension ${A.ASCEND_AT} in this life to ascend. Best so far: Dimension ${m.asc.cycleBest || 0}.`}</p>${btn('ascend', 'Ascend', can ? 'hot' : 'dis')}
      <b>Begin at</b><div class="starts">${Array.from({ length: Math.max(1, Object.keys(ZONES).length) }, (_, i) => i + 1).map((d) => btn('start', `Dimension ${d}`, starts.includes(d) ? (m.start === d ? 'on' : '') : 'dis', `data-k="${d}"`)).join('')}</div><p class="fine">${A.echoFlag(m, 'roots', 0) ? 'Deep Roots lets you skip ahead to a dimension after one you have cleared.' : 'Deep Roots, in the Roots branch, lets you begin further in.'}</p>
      <b>Stat points</b><p>Respec is free here. ${M.spentPoints(m)} placed.</p>${btn('respec', 'Respec', M.spentPoints(m) ? '' : 'dis')}</div>
      <div class="tree">${tree}</div><div class="ndw">${info}</div></div><div class="rowb">${btn('back', 'Back to the Sanctum', 'big')}</div></div>`;
  host.querySelectorAll('[data-a]').forEach((b) => b.addEventListener('click', () => {
    const a = b.dataset.a;
    if (a === 'back') return api.back();
    if (a === 'node') state.node = b.dataset.k;
    else if (a === 'buyNode') { if (A.buyNode(m, state.node)) { state.msg = `${ECHO[state.node].name} taken.`; api.changed(); } }
    else if (a === 'respec') { M.respec(m); state.msg = 'Every point is back in your hands.'; api.changed(); }
    else if (a === 'start') { if (A.chooseStart(m, +b.dataset.k)) { state.msg = `You will begin at Dimension ${m.start}.`; api.changed(); } }
    else if (a === 'ascend') return api.confirm('Ascend?', `Level, coins, the dimension and all unbound gear go. You keep ${m.inv.filter((x) => x.bound).length} bound piece${m.inv.filter((x) => x.bound).length === 1 ? '' : 's'}, your relics and secrets, and gain ${A.echoesFor(m)} Echoes.`, 'Ascend', () => { const n = A.ascend(m); api.changed(); api.ascended(n); });
    seerScreen(host, api, state);
  }));
}

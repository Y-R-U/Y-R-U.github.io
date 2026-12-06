import { esc, fmt, onTap, haptic, SLOTS, statLabel, fmtStat, RARITY } from './core.js';
import { icon } from './icons.js';
import { framePortrait } from './portrait.js';
import { frameFigure } from './figure.js';
import { itemTile, itemCardHTML } from './itemcard.js';
import { legacyTab } from './panel_legacy.js';

const KIND = { rental: 'Rental', brawler: 'Brawler', gunner: 'Gunner', ghost: 'Ghost' };
const BLURB = {
  rental: 'Hourly-rate chassis. Scuffed, underpowered, cheerfully insured.',
  brawler: 'Melee tank. Wades in, soaks damage, makes things fly.',
  gunner: 'Ranged fire platform. Keeps threats at the far end of the boulevard.',
  ghost: 'Stealth, hacking and precision. Invisible, lethal, fragile.',
};
const ROMAN = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI'];
const MATS = [['scrap', 'Scrap Alloy'], ['circuitry', 'Circuitry'], ['flux', 'Flux Cells'], ['shards', 'Heir Shards']];
const TABS = [['loadout', 'Loadout', 'chassis'], ['frames', 'Frames', 'warehouse'], ['skills', 'Skills', 'sparkle'], ['fabricator', 'Fabricator', 'upgrade'], ['market', 'Market', 'credits']];

const slotsOf = (f, all) => f.slotsAllowed || (f.rental ? ['weapon', 'chip'] : all);
const better = (it, eq) => it.fr != null && (!eq || (eq.fr != null && it.fr > eq.fr));

function emptyStash(data, filter) {
  if (filter !== 'all' && (data.inventory || []).length) return `<div class="hf-empty wi-empty"><b>No ${esc(filter)} parts</b><span>Try another filter, or run contracts to find one.</span></div>`;
  return `<div class="hf-empty wi-empty">${icon('contracts')}<b>Stash empty</b><span>Gear drops from the bots you beat on contracts. Take one at the Contract board, then equip your finds here.</span></div>`;
}

export function warehousePanel(body, data, ctx) {
  const st = ctx.state;
  const frames = data.frames || [];
  // a tab passed with fresh data (openWarehouse('frames')) wins once; re-renders of the same data keep the user's tab
  if (data.tab && data !== st._tabData) { st.tab = data.tab; st._tabData = data; }
  st.tab ||= 'loadout';
  st.frame ||= data.active || frames[0]?.id;
  if (!frames.find(f => f.id === st.frame)) st.frame = frames[0]?.id;
  st.filter ||= 'all';
  const allSlots = ctx.slots || SLOTS;
  const emit = (e, p) => { haptic(); ctx.bus.emit('sfx', 'click'); ctx.bus.emit(e, p); };

  const tabs = data.legacy ? [...TABS, ['legacy', 'Legacy', 'heir']] : TABS;
  if (st.tab === 'legacy' && !data.legacy) st.tab = 'loadout';
  ctx.extra.innerHTML = `<div class="wh-tabs">${tabs.map(([id, l, ic]) => `<button class="wh-tab hf-live ${st.tab === id ? 'on' : ''}" data-tab="${id}">${icon(ic)}<span>${l}</span></button>`).join('')}</div>
    <div class="hf-credits pn-cred"><span class="ci">${icon('credits')}</span><span class="cv hf-num hf-gold-text">${fmt(data.credits || 0)}</span></div>`;
  ctx.extra.querySelectorAll('.wh-tab').forEach(b => onTap(b, () => { st.tab = b.dataset.tab; ctx.bus.emit('sfx', 'click'); ctx.rerender(); }));

  if (st.tab === 'frames') return framesTab(body, data, ctx, emit);
  if (st.tab === 'fabricator') return fabTab(body, data, ctx, emit);
  if (st.tab === 'skills') return skillsTab(body, data, ctx, emit);
  if (st.tab === 'market') return marketTab(body, data, ctx, emit);
  if (st.tab === 'legacy') return legacyTab(body, data, ctx, emit);

  const f = frames.find(x => x.id === st.frame) || {};
  const allowed = slotsOf(f, allSlots);
  const sl = f.slots || {};
  const bayHtml = frames.map(fr => `<button class="wh-bay hf-live ${fr.id === st.frame ? 'sel' : ''} ${fr.id === data.active ? 'active' : ''} k-${fr.kind}" data-f="${esc(fr.id)}">
      <div class="wb-p">${framePortrait(fr.kind, fr.seed || 3)}</div>
      <div class="wb-t"><b>${esc(fr.name)}</b><span>${fr.rental ? (fr.base ? 'Base' : 'Rental') : `Mk ${ROMAN[fr.mk || 1]}`}${fr.fr != null ? ` · FR ${fr.fr}` : ''}</span></div>
      ${fr.id === data.active ? '<i class="wb-on">Active</i>' : ''}
    </button>`).join('') + (data.shop?.length ? `<button class="wh-bay empty hf-live" data-go="frames"><div class="wb-p">${icon('plus')}</div><div class="wb-t"><b>Acquire frame</b><span>${data.shop.length} available</span></div></button>` : '');

  const slotHtml = (s, side) => {
    const locked = !allowed.includes(s);
    return `<button class="wh-slot hf-live ${side} ${locked ? 'locked' : ''}" data-slot="${s}">
      ${locked ? `<div class="hf-tile empty lk"><span class="ti">${icon('lock')}</span></div>` : sl[s] ? itemTile(sl[s]) : `<div class="hf-tile empty"><span class="ti">${icon(s)}</span></div>`}
      <span class="ws-l">${s}</span></button>`;
  };
  const half = Math.ceil(allSlots.length / 2);
  const stats = Object.entries(f.stats || {}).slice(0, 8).map(([k, v]) => `<div class="wh-stat"><span>${esc(statLabel(k))}</span><b class="hf-num">${fmtStat(k, v)}</b></div>`).join('');
  const inv = (data.inventory || []).filter(it => st.filter === 'all' || it.slot === st.filter)
    .sort((a, b) => RARITY.index(b.rarity) - RARITY.index(a.rarity) || (b.fr || b.level || 0) - (a.fr || a.level || 0));
  const filters = ['all', ...allSlots].map(s => `<button class="wh-f hf-live ${st.filter === s ? 'on' : ''}" data-filter="${s}" aria-label="${s}">${s === 'all' ? 'All' : icon(s)}</button>`).join('');

  body.innerHTML = `<div class="hf-wh">
    <div class="wh-bays hf-scroll">${bayHtml}</div>
    <div class="wh-doll">
      <div class="wd-hd">
        <div class="wd-nm"><span class="hf-label">${f.base ? 'Base' : KIND[f.kind] || ''}${f.model ? ` · ${esc(f.model)}` : ''}</span><h3>${esc(f.name || '')}${f.fr != null ? ` <small class="hf-num">FR ${f.fr}</small>` : ''}</h3></div>
        <div class="wd-btns">
          <button class="hf-btn ghost wd-best hf-live" aria-label="Best FR auto-equip">${icon('upgrade')}Best</button>
          ${f.id && f.id !== data.active ? '<button class="hf-btn primary wd-act hf-live">Deploy</button>' : `<span class="hf-chip good wd-live">${icon('check')}Deployed</span>`}
        </div>
      </div>
      <div class="wd-stage">
        <div class="wd-col">${allSlots.slice(0, half).map(s => slotHtml(s, 'l')).join('')}</div>
        <div class="wd-fig"><div class="wd-plinth"></div>${frameFigure(f.kind, { base: !!f.base, look: f.look })}<p class="wd-blurb">${esc(f.blurb || BLURB[f.kind] || '')}</p></div>
        <div class="wd-col">${allSlots.slice(half).map(s => slotHtml(s, 'r')).join('')}</div>
      </div>
      <div class="wd-stats hf-scroll">${stats}</div>
    </div>
    <div class="wh-inv">
      <div class="wi-hd"><span class="hf-label">Stash</span><span class="wi-n hf-num">${(data.inventory || []).length}${data.invMax ? ` / ${data.invMax}` : ''}</span></div>
      <div class="wi-f">${filters}</div>
      <div class="wi-grid hf-scroll">${inv.map(it => itemTile(it, better(it, sl[it.slot]) && allowed.includes(it.slot) ? 'better' : '')).join('') || emptyStash(data, st.filter)}</div>
    </div>
  </div>`;

  body.querySelectorAll('.wh-bay[data-f]').forEach(b => onTap(b, () => { st.frame = b.dataset.f; ctx.bus.emit('sfx', 'click'); ctx.rerender(); }));
  body.querySelectorAll('.wh-bay[data-go]').forEach(b => onTap(b, () => { st.tab = 'frames'; ctx.rerender(); }));
  const act = body.querySelector('.wd-act');
  if (act) onTap(act, () => emit('warehouse:activate', { frameId: f.id }));
  onTap(body.querySelector('.wd-best'), () => emit('warehouse:autoEquip', { frameId: f.id }));
  body.querySelectorAll('.wh-f').forEach(b => onTap(b, () => { st.filter = b.dataset.filter; ctx.bus.emit('sfx', 'click'); ctx.rerender(); }));

  const toFab = it => { st.fab = it.id; st.tab = 'fabricator'; ctx.rerender(); };
  body.querySelectorAll('.wh-slot').forEach(b => onTap(b, () => {
    if (b.classList.contains('locked')) { ctx.bus.emit('sfx', 'deny'); ctx.toast('This frame only takes a weapon and a chip', 'warn'); return; }
    const it = sl[b.dataset.slot];
    if (!it) { st.filter = b.dataset.slot; ctx.rerender(); return; }
    ctx.itemCard(it, null, {
      actions: `<button class="hf-btn ghost hf-live" data-act="unequip">${icon('swap')}Remove</button><button class="hf-btn hf-live" data-act="tune">${icon('upgrade')}Tune</button>`,
      onAction: a => a === 'unequip' ? emit('warehouse:unequip', { frameId: f.id, slot: b.dataset.slot }) : toFab(it),
    });
  }));
  body.querySelectorAll('.wi-grid .hf-tile').forEach(t => onTap(t, () => {
    const it = (data.inventory || []).find(x => String(x.id) === t.dataset.id);
    if (!it) return;
    body.querySelectorAll('.wi-grid .sel').forEach(x => x.classList.remove('sel'));
    t.classList.add('sel');
    const can = allowed.includes(it.slot);
    ctx.itemCard(it, sl[it.slot] || null, {
      actions: `<button class="hf-btn danger hf-live" data-act="salvage">${icon('scrap')}Salvage</button><button class="hf-btn hf-live" data-act="tune">${icon('upgrade')}Tune</button>${can ? '<button class="hf-btn primary hf-live" data-act="equip">Equip</button>' : ''}`,
      onAction: a => {
        if (a === 'equip') emit('warehouse:equip', { frameId: f.id, itemId: it.id });
        else if (a === 'salvage') emit('warehouse:salvage', { itemId: it.id });
        else toFab(it);
      },
    });
  }));
}

function framesTab(body, data, ctx, emit) {
  const cards = (data.frames || []).map(f => {
    const mk = f.mk || 0, mkMax = f.mkMax || 6;
    return `<article class="wf-card k-${f.kind} ${f.id === data.active ? 'active' : ''}">
      <div class="wf-fig">${frameFigure(f.kind, { base: !!f.base, look: f.look })}</div>
      <div class="wf-b">
        <span class="hf-label">${f.base ? 'Base' : KIND[f.kind] || ''}</span><h3>${esc(f.name)}</h3><small>${esc(f.model || '')}</small>
        ${f.rental ? `<div class="wf-mk"><span>${f.base ? 'Base frame' : 'Rental'} · no tiers</span></div>` : `<div class="wf-mk"><span>Mk ${ROMAN[mk]}</span><div class="pips">${Array.from({ length: mkMax }, (_, i) => `<i class="${i < mk ? 'on' : ''}"></i>`).join('')}</div></div>`}
        <div class="wf-meta">${f.fr != null ? `<span>FR <b class="hf-num">${f.fr}</b></span>` : ''}${f.sync != null ? `<span>Sync <b class="hf-num">${f.sync}</b></span>` : ''}${f.level != null ? `<span>LV <b class="hf-num">${f.level}</b></span>` : ''}</div>
        <div class="wf-btns">
          ${f.id === data.active ? `<span class="hf-chip good">${icon('check')}Deployed</span>` : `<button class="hf-btn primary hf-live" data-deploy="${esc(f.id)}">Deploy</button>`}
          ${f.repair ? `<button class="hf-btn hf-live" data-repair="${esc(f.id)}">${icon('heal')}Repair <b class="hf-num">${fmt(f.repair)}</b></button>` : ''}
          ${!f.rental && mk < mkMax && f.mkCost ? `<button class="hf-btn gold hf-live" data-mk="${esc(f.id)}">${icon('upgrade')}Mk ${ROMAN[mk + 1]} <b class="hf-num">${fmt(f.mkCost)}</b></button>` : ''}
        </div>
      </div>
    </article>`;
  });
  const shop = (data.shop || []).map(s => `<article class="wf-card shop k-${s.kind}">
      <div class="wf-fig">${frameFigure(s.kind)}</div>
      <div class="wf-b">
        <span class="hf-label">${KIND[s.kind] || ''} · Not owned</span><h3>${esc(s.name)}</h3><small>${esc(s.model || '')}</small>
        <p class="wf-bl">${esc(s.blurb || BLURB[s.kind] || '')}</p>
        <div class="wf-btns"><button class="hf-btn gold hf-live" data-buy="${esc(s.kind)}">Acquire <b class="hf-num">${fmt(s.price || 0)}</b></button></div>
      </div>
    </article>`);
  body.innerHTML = `<div class="wf-row hf-scroll">${[...cards, ...shop].join('')}</div>`;
  body.querySelectorAll('[data-deploy]').forEach(b => onTap(b, () => emit('warehouse:activate', { frameId: b.dataset.deploy })));
  body.querySelectorAll('[data-mk]').forEach(b => onTap(b, () => emit('warehouse:mk', { frameId: b.dataset.mk })));
  body.querySelectorAll('[data-buy]').forEach(b => onTap(b, () => emit('warehouse:buy', { kind: b.dataset.buy })));
  body.querySelectorAll('[data-repair]').forEach(b => onTap(b, () => emit('warehouse:repair', { frameId: b.dataset.repair })));
}

function skillsTab(body, data, ctx, emit) {
  const st = ctx.state;
  const frames = data.frames || [];
  const f = frames.find(x => x.id === st.frame) || frames.find(x => x.id === data.active) || frames[0] || {};
  const sv = f.skills || { list: [], mods: [] };
  const pick = frames.map(fr => `<button class="sk-fr hf-live ${fr.id === f.id ? 'on' : ''}" data-f="${esc(fr.id)}">${esc(fr.name)}</button>`).join('');
  const sync = f.maxSync ? `<div class="sk-sync"><span class="hf-label">Frame Sync</span><b class="hf-num">${f.sync || 1}</b><div class="sk-bar"><i style="width:${Math.min(100, Math.round((f.syncXp || 0) / (f.syncNext || 1) * 100))}%"></i></div><small class="hf-num">${fmt(f.syncXp || 0)} / ${fmt(f.syncNext || 0)}</small></div>` : '';
  const skills = sv.list.map(k => `<div class="sk-row"><span class="sk-ic">${icon(k.icon || 'sparkle')}</span><div class="sk-t"><b>${esc(k.name)}${k.mod ? ' <em>modded</em>' : ''}</b><small>${esc(k.desc)}</small></div><span class="sk-m hf-num">${k.slot === 'attack' ? 'BASIC' : `${k.cd ? k.cd + ' s' : ''}${k.energy ? ` · ${k.energy} en` : ''}`}</span></div>`).join('');
  const passive = sv.passive ? `<div class="sk-row passive"><span class="sk-ic">${icon('star')}</span><div class="sk-t"><b>${esc(sv.passive.name)}</b><small>${esc(sv.passive.desc)}</small></div><span class="sk-m">PASSIVE</span></div>` : '';
  const mods = sv.mods.map(r => `<div class="sk-rank ${r.unlocked ? '' : 'locked'}"><span class="hf-label">Sync ${r.rank}</span>${r.options.map(o => `<button class="sk-mod hf-live ${r.chosen === o.id ? 'on' : ''}" ${r.unlocked ? '' : 'disabled'} data-rank="${r.rank}" data-opt="${esc(o.id)}"><b>${esc(o.name)}</b><small>${esc(o.skill)} · ${esc(o.desc)}</small>${r.chosen === o.id ? `<i>${icon('check')}</i>` : ''}</button>`).join('')}${r.unlocked ? '' : `<span class="sk-lock">${icon('lock')} reach sync ${r.rank}</span>`}</div>`).join('');
  body.innerHTML = `<div class="hf-sk">
    <div class="sk-l hf-scroll"><div class="sk-frs">${pick}</div>${sync}${skills}${passive}</div>
    <div class="sk-r hf-scroll"><span class="hf-label">Skill mods · free to change here</span>${mods || '<div class="hf-empty">This frame has one mod, at sync 5.</div>'}</div>
  </div>`;
  body.querySelectorAll('.sk-fr').forEach(b => onTap(b, () => { st.frame = b.dataset.f; ctx.bus.emit('sfx', 'click'); ctx.rerender(); }));
  body.querySelectorAll('.sk-mod:not([disabled])').forEach(b => onTap(b, () => emit('warehouse:mod', { frameId: f.id, rank: +b.dataset.rank, optionId: b.dataset.opt })));
}

// faction standing: rep tiers drive Sal's prices (Nexus) and repair costs (Concord)
function standing(m) {
  if (!m.standing?.length) return '';
  const rows = m.standing.map(r => `<div class="mk-rep"><i style="background:${esc(r.color || '#9fd')}"></i><b>${esc(r.name)}</b><span>${esc(r.tier)}</span><em class="hf-num">${r.value > 0 ? '+' : ''}${r.value}</em></div>`).join('');
  const notes = [+m.priceNote > 0 ? `Nexus standing: prices −${m.priceNote}%` : +m.priceNote < 0 ? `Nexus distrusts you: prices +${-m.priceNote}%` : '', m.repairNote].filter(Boolean);
  return `<span class="hf-label mk-rep-h">Standing</span>${rows}${notes.map(n => `<div class="mk-rep-n">${esc(n)}</div>`).join('')}`;
}

function marketTab(body, data, ctx, emit) {
  const m = data.market || { stock: [], consumables: [] };
  const stock = m.stock.map(e => `<div class="mk-item ${e.sold ? 'sold' : ''}" data-i="${e.index}">
      ${itemTile(e.item, e.item.delta > 0 ? 'better' : '')}
      <div class="mk-t"><b style="color:${RARITY.get(e.item.rarity).color}">${esc(e.item.name)}</b><small>${esc(e.item.slotName || e.item.slot)} · FR ${e.item.fr}${e.item.delta != null ? ` <em class="${e.item.delta > 0 ? 'up' : 'dn'}">${e.item.delta > 0 ? '▲' : '▼'}${Math.abs(e.item.delta)}</em>` : ''}</small></div>
      <button class="hf-btn ${e.sold ? 'ghost' : 'gold'} hf-live" ${e.sold ? 'disabled' : ''} data-buy="${e.index}">${e.sold ? 'Sold' : `${icon('credits')}<b class="hf-num">${fmt(e.price)}</b>`}</button>
    </div>`).join('');
  const cons = m.consumables.map(c => `<div class="mk-con"><span class="mk-ci">${icon(c.id === 'repairKit' ? 'heal' : c.id === 'signalJammer' ? 'heat' : 'drone')}</span>
      <div class="mk-t"><b>${esc(c.name)} <span class="hf-num">${c.count}/${c.cap}</span></b><small>${esc(c.desc)}</small></div>
      <button class="hf-btn gold hf-live" ${c.count >= c.cap ? 'disabled' : ''} data-con="${esc(c.id)}">${c.count >= c.cap ? 'Full' : `${icon('credits')}<b class="hf-num">${fmt(c.price)}</b>`}</button></div>`).join('');
  body.innerHTML = `<div class="hf-mk">
    <div class="mk-l hf-scroll"><span class="hf-label">Sal's stock · new every shift</span>${stock || '<div class="hf-empty">Sold out.</div>'}</div>
    <div class="mk-r hf-scroll"><span class="hf-label">Supplies</span>${cons}${standing(m)}</div>
  </div>`;
  body.querySelectorAll('[data-buy]').forEach(b => onTap(b, () => emit('warehouse:market', { index: +b.dataset.buy })));
  body.querySelectorAll('[data-con]').forEach(b => onTap(b, () => emit('warehouse:consumable', { id: b.dataset.con })));
  body.querySelectorAll('.mk-item .hf-tile').forEach(t => onTap(t, () => { const e = m.stock.find(x => String(x.item.id) === t.dataset.id); if (e) ctx.itemCard(e.item, null, {}); }));
}

// Recalibrate (DESIGN §6.6): reroll one affix; the first one you pick is the only one that item can ever reroll
function recalBox(sel, data) {
  const lvl = data.recalLevel || 8;
  if ((data.level || 1) < lvl) return `<div class="fb-recal hf-glass"><span class="hf-label">Recalibrate</span><div class="ft-y">${icon('lock')} Unlocks at level ${lvl}</div></div>`;
  const c = sel.recal.cost || {};
  const cost = Object.entries(c).filter(([k]) => k === 'credits' || MATS.some(x => x[0] === k)).map(([k, v]) => `${fmt(v)} ${k === 'credits' ? 'cr' : esc((MATS.find(x => x[0] === k) || [k, k])[1])}`).join(' · ');
  const rows = sel.affixes.map((a, i) => {
    const off = sel.recal.locked != null && sel.recal.locked !== i;
    return `<div class="rc-row ${off ? 'off' : ''}"><span>${esc(typeof a === 'string' ? a : a.text || a.label || '')}</span><button class="hf-btn hf-live" data-recal="${i}" ${off ? 'disabled' : ''}>${icon('reroll')}Reroll</button></div>`;
  }).join('');
  return `<div class="fb-recal hf-glass"><span class="hf-label">Recalibrate · ${esc(cost)}</span>${rows}${sel.recal.locked == null ? '<div class="ft-y">The first affix you reroll is the only one this part can ever reroll.</div>' : ''}</div>`;
}

function fabTab(body, data, ctx, emit) {
  const st = ctx.state;
  const active = (data.frames || []).find(f => f.id === data.active) || {};
  const equipped = Object.values(active.slots || {}).filter(Boolean);
  const items = [...equipped.map(it => ({ ...it, _eq: true })), ...(data.inventory || [])];
  const sel = items.find(i => i.id === st.fab) || items[0];
  if (sel) st.fab = sel.id;
  const m = data.materials || {};
  const tune = sel?.tune || 0, tuneMax = sel?.tuneMax || 10;
  const cost = sel?.tuneCost || {};
  const costHtml = Object.entries(cost).filter(([k]) => k === 'credits' || MATS.some(x => x[0] === k)).map(([k, v]) => {
    const have = k === 'credits' ? data.credits || 0 : m[k] || 0;
    return `<span class="${have < v ? 'short' : ''}">${k === 'credits' ? icon('credits') : icon('materials')}<b class="hf-num">${fmt(v)}</b><small>${k === 'credits' ? 'cr' : esc((MATS.find(x => x[0] === k) || [k, k])[1])}</small></span>`;
  }).join('');
  const yields = sel?.salvage ? Object.entries(sel.salvage).map(([k, v]) => `<span>+${fmt(v)} ${esc((MATS.find(x => x[0] === k) || [k, k])[1])}</span>`).join('') : '';
  const tiers = RARITY.list.slice(0, 4);
  body.innerHTML = `<div class="hf-fab">
    <div class="fb-l">
      <div class="fb-mats">${MATS.map(([k, n]) => `<div class="fb-mat m-${k}"><span>${icon('materials')}</span><b class="hf-num">${fmt(m[k] || 0)}</b><small>${n}</small></div>`).join('')}</div>
      <div class="fb-grid hf-scroll">${items.map(it => itemTile(it, `${it.id === st.fab ? 'sel' : ''} ${it._eq ? 'eq' : ''}`)).join('')}</div>
      <div class="fb-all"><span class="hf-label">Salvage all ≤</span><div class="st-seg">${tiers.map((r, i) => `<button class="hf-live ${st.salvTier === i ? 'on' : ''}" data-tier="${i}" style="color:${r.color}">${esc(r.name)}</button>`).join('')}</div><button class="hf-btn danger hf-live fb-go">${icon('scrap')}Salvage</button></div>
    </div>
    <div class="fb-r">
      ${sel ? itemCardHTML(sel, null, { equipped: false }) : '<div class="hf-empty">No parts to work on.</div>'}
      ${sel ? `<div class="fb-tune hf-glass">
        <div class="ft-h"><span class="hf-label">Tune</span><b class="hf-num">+${tune} <em>→</em> +${Math.min(tuneMax, tune + 1)}</b>${sel.tuneChance != null ? `<span class="ft-ch hf-num">${Math.round(sel.tuneChance * 100)}% success</span>` : ''}</div>
        <div class="ft-bar">${Array.from({ length: tuneMax }, (_, i) => `<i class="${i < tune ? 'on' : i === tune ? 'next' : ''}"></i>`).join('')}</div>
        <div class="ft-cost">${costHtml}</div>
        <div class="ft-btns">
          <button class="hf-btn danger hf-live" data-salv ${sel._eq ? 'disabled' : ''}>${icon('scrap')}Salvage</button>
          <button class="hf-btn gold hf-live" data-tune ${tune >= tuneMax ? 'disabled' : ''}>${icon('upgrade')}Tune +${Math.min(tuneMax, tune + 1)}</button>
        </div>
        ${yields ? `<div class="ft-y">Salvage yields ${yields}</div>` : ''}
      </div>` : ''}
      ${sel?.recal ? recalBox(sel, data) : ''}
    </div>
  </div>`;
  body.querySelectorAll('.fb-grid .hf-tile').forEach(t => onTap(t, () => { st.fab = items.find(i => String(i.id) === t.dataset.id)?.id; ctx.bus.emit('sfx', 'click'); ctx.rerender(); }));
  body.querySelectorAll('[data-tier]').forEach(b => onTap(b, () => { st.salvTier = +b.dataset.tier; ctx.bus.emit('sfx', 'click'); ctx.rerender(); }));
  onTap(body.querySelector('.fb-go'), () => { if (st.salvTier == null) return ctx.bus.emit('sfx', 'deny'); emit('warehouse:salvageAll', { tier: st.salvTier }); });
  const tb = body.querySelector('[data-tune]'), sb = body.querySelector('[data-salv]');
  if (tb) onTap(tb, () => emit('warehouse:tune', { itemId: sel.id }));
  if (sb) onTap(sb, () => emit('warehouse:salvage', { itemId: sel.id }));
  body.querySelectorAll('[data-recal]:not([disabled])').forEach(b => onTap(b, () => emit('warehouse:recal', { itemId: sel.id, index: +b.dataset.recal })));
}

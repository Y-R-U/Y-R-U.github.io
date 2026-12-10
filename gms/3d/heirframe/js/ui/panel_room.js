import { esc, onTap, haptic, fmt } from './core.js';
import { icon } from './icons.js';
import { botsHtml, bindBots } from './panel_bots.js';
import { kioskHtml, bindKiosk } from './panel_kiosk.js';
import { propertyHtml, bindProperty } from './panel_exchange.js';

const SLOT = { bed: 'Bed & rig', lights: 'Lighting', cradle: 'Frame cradle', shelves: 'Shelves', plant: 'Plants', art: 'Art', rug: 'Floor', blinds: 'Window' };
const SWATCH = { bed: '#c9776a', lights: '#ffc46b', cradle: '#7fd8ff', shelves: '#c9a06a', plant: '#7bd07a', art: '#e98bd0', rug: '#d9a46b', blinds: '#d8d8d0' };

// data: sim.roomState() + { tab, preview }
export function roomPanel(body, d, ctx) {
  const st = ctx.state;
  st.tab = d.tab || st.tab || (d.agency ? 'letting' : 'upgrades');
  if (d.agency && !['letting', 'property'].includes(st.tab)) st.tab = 'letting';
  d.tab = null;
  const tt = body.closest('[data-panel]')?.querySelector('.pn-tt');
  if (tt) {
    tt.querySelector('.hf-label').textContent = d.viewing ? 'Letting agency · viewing' : d.agency ? 'Aurum Plaza' : 'Room terminal';
    tt.querySelector('h2').textContent = d.agency && !d.viewing ? 'Letting agency' : 'Your room';
  }
  const propTab = d.prop && (d.prop.rooms.some((r) => r.lived && !r.current || r.let) || d.prop.venues.some((v) => v.own) || d.ex?.worth) ? [['property', 'Property', 'credits']] : [];
  const tabs = d.agency ? [['letting', d.viewing ? 'Viewing' : 'Letting agency', 'map'], ...(d.viewing ? [] : propTab)] : [['upgrades', 'Upgrades', 'upgrade'], ['letting', 'Letting', 'map'], ['bots', 'Bots', 'drone'], ...(d.kiosk?.leased ? [['kiosk', 'Kiosk', 'contracts']] : []), ...propTab];
  ctx.extra.innerHTML = `<div class="wh-tabs">${tabs.map(([id, l, ic]) => `<button class="wh-tab hf-live ${st.tab === id ? 'on' : ''}" data-tab="${id}">${icon(ic)}<span>${l}</span></button>`).join('')}</div>`;
  ctx.extra.querySelectorAll('.wh-tab').forEach((b) => onTap(b, () => { st.tab = b.dataset.tab; ctx.bus.emit('sfx', 'click'); ctx.rerender(); }));
  const cur = (d.tiers || []).find((t) => t.current) || {};
  const head = `<div class="rm-head"><span class="rm-cr">${icon('credits')}<b class="hf-num">${fmt(d.credits || 0)}</b> cr</span>
    <span>${esc(cur.name || '')} · <b class="hf-num">${d.rent}</b> cr a night${d.nights ? ` · ${d.nights} prepaid` : ''}</span>
    ${d.body && !d.agency ? `<span class="rm-body rm-b-${esc(d.body.label)}">Body: <b>${esc(d.body.label)}</b><button class="hf-btn ghost hf-live" data-a="mirror">${icon('user')}Mirror</button></span>` : ''}</div>`;
  if (st.tab === 'bots') { body.innerHTML = botsHtml(d.bots); bindBots(body, ctx.bus); return; }
  if (st.tab === 'property' && d.prop) { body.innerHTML = propertyHtml(d.prop, d.ex); bindProperty(body, ctx.bus, st, ctx.rerender); return; }
  if (st.tab === 'kiosk' && d.kiosk) { body.innerHTML = kioskHtml(d.kiosk); bindKiosk(body, ctx.bus); return; }
  let html;
  if (st.tab === 'letting') {
    const pvLabel = d.agency && !d.viewing ? 'View' : 'Preview';
    html = `${d.agency && !d.viewing ? `<div class="rm-note">Book a viewing to stand in the room and look out of the window. Move in here or from the viewing.</div>` : ''}${d.preview ? `<div class="rm-note">${d.viewing ? 'Viewing' : 'Previewing'} <b>${esc(d.tiers.find((t) => t.id === d.preview)?.name)}</b>. Look out of the window, then move in or go back.</div>` : ''}
    <div class="rm-tiers">${(d.viewing ? [...d.tiers].sort((a, b) => (b.id === d.viewing) - (a.id === d.viewing)) : d.tiers).map((t) => {
      const cost = t.depositDue - (cur.id === 'capsule' && !t.current ? (d.nights || 0) * 40 : 0);
      const btns = t.current ? `<span class="rm-tag">You live here</span>` : t.storyLock ? `<span class="rm-tag rm-lock">${icon('lock')}Finish Story mode to open</span>`
        : `${t.id !== d.preview ? `<button class="hf-btn hf-live" data-a="preview" data-id="${t.id}">${icon('eye')}${pvLabel}</button>` : ''}
           <button class="hf-btn gold hf-live" data-a="move" data-id="${t.id}" ${t.locked || cost > d.credits ? 'disabled' : ''}>${t.locked ? `${icon('lock')}Level ${t.level}` : `Move in${cost > 0 ? ` · ${fmt(cost)} cr` : ''}`}</button>`;
      return `<div class="rm-tier ${t.current ? 'cur' : ''} ${t.id === d.preview ? 'pv' : ''}" data-t="${t.id}">
        <div class="rm-view rm-v-${t.id}"><i></i><i></i><i></i></div>
        <div class="rm-tb"><span class="hf-label">Tier ${t.tier} · ${esc(t.place)}</span><b>${esc(t.name)}</b><small>${esc(t.view)}</small>
          <div class="rm-terms"><span><b class="hf-num">${t.rent}</b> cr / night</span><span>${t.depositDue ? `Deposit <b class="hf-num">${fmt(t.depositDue)}</b> cr` : t.current ? 'Paid up' : 'No deposit (lived here)'}</span></div>
          <div class="rm-act">${btns}</div></div></div>`;
    }).join('')}</div>
    <div class="rm-foot">Moving keeps everything you own. Unused prepaid capsule nights come back as credit (40 cr each).${d.preview ? ` <button class="hf-btn ghost hf-live" data-a="back">${d.viewing ? 'Back to the agency' : 'Back to my room'}</button>` : ''}</div>`;
  } else {
    const groups = {};
    for (const it of d.items || []) (groups[it.slot] ||= []).push(it);
    html = `<div class="rm-grid">${Object.entries(groups).map(([slot, items]) => items.map((it) => {
      const shown = d.look?.[slot] === it.id, superseded = it.owned && !shown;
      return `<div class="rm-item ${it.owned ? 'own' : ''}" style="--sw:${SWATCH[slot] || '#9cf'}">
        <span class="rm-sw"></span><div class="rm-ib"><span class="hf-label">${SLOT[slot] || slot}${it.lv > 1 ? ' · upgrade' : ''}</span><b>${esc(it.name)}</b><small>${esc(it.desc)}</small></div>
        ${it.owned ? `<span class="rm-tag">${superseded ? 'Upgraded' : 'In your room'}</span>`
          : `<button class="hf-btn ${d.credits >= it.cost ? 'gold' : ''} hf-live" data-a="buy" data-id="${it.id}" ${d.credits >= it.cost ? '' : 'disabled'}>${fmt(it.cost)} cr</button>`}
      </div>`;
    }).join('')).join('')}</div>`;
  }
  body.innerHTML = `<div class="hf-room">${head}${html}</div>`;
  body.querySelectorAll('[data-a]').forEach((b) => onTap(b, () => {
    if (b.disabled) { ctx.bus.emit('sfx', 'deny'); return; }
    haptic(); ctx.bus.emit('sfx', 'confirm');
    ctx.bus.emit('room:' + b.dataset.a, { id: b.dataset.id });
  }));
}

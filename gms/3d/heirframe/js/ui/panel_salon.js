import { esc, onTap, haptic, fmt } from './core.js';
import { icon } from './icons.js';
import { lookCost, cleanLook } from '../data/salon.js';
import { decalCanvas } from '../actors/livery.js';

const hex = (n) => '#' + (n >>> 0).toString(16).padStart(6, '0');
const KIND = { rental: 'Base frame', brawler: 'Bulwark', gunner: 'Longarm', ghost: 'Wisp' };
const thumbs = new Map();
const thumb = (id) => { if (!thumbs.has(id)) thumbs.set(id, decalCanvas(id, { acc: 0x5fe8ff }, 96).toDataURL()); return thumbs.get(id); };

// data: sim.salonState() + {uid}. Draft look lives in ctx.state; every change previews on the turntable.
export function salonPanel(body, d, ctx) {
  if (!d?.frames) { body.innerHTML = ''; return; }
  const st = ctx.state;
  if (d !== st._data) { st._data = d; st.uid = d.uid; st.draft = { ...(d.frames.find((f) => f.uid === d.uid)?.look || {}) }; }
  st.tab ||= 'paint';
  const f = d.frames.find((x) => x.uid === st.uid) || d.frames[0];
  const cur = f.look || null, draft = st.draft || {}, cost = Math.round(lookCost(cur, cleanLook(draft)) * (1 - (d.perk || 0)));
  const changed = JSON.stringify(cleanLook(draft)) !== JSON.stringify(cur);
  const set = (k, v) => { st.draft = { ...st.draft, [k]: v ?? undefined }; ctx.bus.emit('salon:preview', { uid: st.uid, look: cleanLook(st.draft) }); ctx.rerender(); };
  const C = d.catalog;

  ctx.extra.innerHTML = `<div class="hf-credits pn-cred"><span class="ci">${icon('credits')}</span><span class="cv hf-num hf-gold-text">${fmt(d.credits || 0)}</span></div>`;
  const sw = (k, list) => `<div class="sl-sw">${[{ id: null, name: 'Factory' }, ...list].map((c) => `<button class="sl-chip hf-live ${(draft[k] ?? null) === c.id ? 'on' : ''} ${c.id ? '' : 'stock'}" data-k="${k}" data-v="${c.id ?? ''}" title="${esc(c.name)}" style="--c:${c.hex != null ? hex(c.hex) : 'transparent'}"></button>`).join('')}</div>`;
  const name = (k, list) => list.find((c) => c.id === draft[k])?.name || 'Factory';
  const opts = (k, list) => `<div class="sl-opts">${[{ id: null, name: 'Factory', price: 0 }, ...list].map((o) => `<button class="sl-opt hf-live ${(draft[k] ?? null) === o.id ? 'on' : ''}" data-k="${k}" data-v="${o.id ?? ''}">
      ${k === 'decal' && o.id ? `<img alt="" src="${thumb(o.id)}">` : ''}<b>${esc(o.name)}</b><small>${o.id ? `${fmt(o.price)} cr` : 'free'}</small></button>`).join('')}</div>`;
  let tab;
  if (st.tab === 'paint') {
    tab = `<div class="sl-row"><span class="hf-label">Primary · ${esc(name('pri', C.colours))}</span><small>${C.colourPrice.pri} cr</small></div>${sw('pri', C.colours)}
      <div class="sl-row"><span class="hf-label">Secondary · ${esc(name('sec', C.colours))}</span><small>${C.colourPrice.sec} cr</small></div>${sw('sec', C.colours)}
      <div class="sl-row"><span class="hf-label">Accent glow · ${esc(name('acc', C.accents))}</span><small>${C.colourPrice.acc} cr</small></div>${sw('acc', C.accents)}
      <div class="sl-row"><span class="hf-label">Finish</span></div>${opts('finish', C.finishes)}`;
  } else if (st.tab === 'decal') tab = `<div class="sl-row"><span class="hf-label">Chest and shoulder decal</span></div>${opts('decal', C.decals)}`;
  else tab = `<div class="sl-row"><span class="hf-label">Face plate</span></div>${opts('face', C.faces)}`;

  body.innerHTML = `<div class="hf-salon">
    <div class="sl-frames">${d.frames.map((x) => `<button class="sl-fr hf-live ${x.uid === st.uid ? 'on' : ''}" data-uid="${esc(x.uid)}"><b>${esc(x.base ? 'Base frame' : x.name)}</b><small>${esc(x.base ? 'LINKDAY R-1' : KIND[x.kind] || x.kind)}${x.look ? ' · styled' : ''}</small></button>`).join('')}</div>
    ${d.rentals ? '<div class="rm-foot">HireFrame rentals stay HireFrame orange. Only frames you own can be styled.</div>' : ''}
    <div class="sl-tabs">${[['paint', 'Paint'], ['decal', 'Decals'], ['face', 'Face plate']].map(([id, l]) => `<button class="sl-tab hf-live ${st.tab === id ? 'on' : ''}" data-tab="${id}"><span>${l}</span></button>`).join('')}</div>
    <div class="sl-body hf-scroll">${tab}</div>
    <div class="sl-foot">
      <span class="sl-cost">${changed ? `<b class="hf-num">${fmt(cost)}</b> cr${d.perk ? ' · owner' : ''}` : 'Current look'}${!d.open ? ' · <em>closed</em>' : ''}</span>
      <button class="hf-btn ghost hf-live" data-a="reset" ${changed ? '' : 'disabled'}>Reset</button>
      <button class="hf-btn gold hf-live" data-a="buy" ${changed && d.open && d.credits >= cost ? '' : 'disabled'}>${changed && d.credits < cost ? `Need ${fmt(cost)}` : 'Apply'}</button>
    </div></div>`;
  body.querySelectorAll('[data-k]').forEach((b) => onTap(b, () => { haptic(); ctx.bus.emit('sfx', 'click'); set(b.dataset.k, b.dataset.v || null); }));
  body.querySelectorAll('[data-tab]').forEach((b) => onTap(b, () => { st.tab = b.dataset.tab; ctx.bus.emit('sfx', 'click'); ctx.rerender(); }));
  body.querySelectorAll('[data-uid]').forEach((b) => onTap(b, () => {
    st.uid = b.dataset.uid; st.draft = { ...(d.frames.find((x) => x.uid === st.uid)?.look || {}) };
    ctx.bus.emit('sfx', 'click'); ctx.bus.emit('salon:preview', { uid: st.uid, look: cleanLook(st.draft) }); ctx.rerender();
  }));
  onTap(body.querySelector('[data-a="reset"]'), () => { st.draft = { ...(cur || {}) }; ctx.bus.emit('salon:preview', { uid: st.uid, look: cur }); ctx.rerender(); });
  const buyB = body.querySelector('[data-a="buy"]');
  onTap(buyB, () => {
    if (buyB.disabled) { ctx.bus.emit('sfx', 'deny'); return; }
    haptic(); ctx.bus.emit('sfx', 'confirm'); ctx.bus.emit('salon:buy', { uid: st.uid, look: cleanLook(st.draft) });
  });
}

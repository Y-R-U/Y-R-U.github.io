import { esc, onTap, haptic, fmt } from './core.js';
import { icon } from './icons.js';

const sgn = (n, d = 0) => `${n < 0 ? '−' : '+'}${Math.abs(n).toFixed(d)}`;
const crs = (n) => `${n < 0 ? '−' : '+'}${fmt(Math.abs(Math.round(n)))}`;
const tone = (n) => (n > 0.05 ? 'up' : n < -0.05 ? 'dn' : '');
const px = (p) => (p >= 100 ? p.toFixed(1) : p.toFixed(2));
const VC = { socket: '#ff7ad0', salon: '#ff9ad8', showroom: '#7fd4ff' };
const QTY = [1, 10, 50];

function spark(h, w = 120, ht = 30) {
  if (!h || h.length < 2) return `<svg class="ex-spark" viewBox="0 0 ${w} ${ht}"></svg>`;
  const lo = Math.min(...h), hi = Math.max(...h), k = hi - lo || 1;
  const pts = h.map((v, i) => `${(i / (h.length - 1) * w).toFixed(1)},${(ht - 2 - (v - lo) / k * (ht - 4)).toFixed(1)}`).join(' ');
  return `<svg class="ex-spark ${h[h.length - 1] >= h[0] ? 'up' : 'dn'}" viewBox="0 0 ${w} ${ht}" preserveAspectRatio="none"><polyline points="${pts}"/></svg>`;
}

// data: sim.exchangeState(); st.qty = chosen lot size
export function marketHtml(d, st) {
  const q = st.qty || 10, pl = d.worth - d.cost;
  if (d.level < d.gate) return `<div class="hf-room hf-ex"><div class="rm-note">${icon('lock')} The Exchange takes traders from level ${d.gate}.</div></div>`;
  return `<div class="hf-room hf-ex">
    <div class="bt-head"><span class="rm-cr">${icon('credits')}<b class="hf-num">${fmt(d.credits || 0)}</b> cr</span>
      <span>Portfolio <b class="hf-num">${fmt(d.worth)}</b> cr${d.cost ? ` · <b class="ex-${tone(pl)} hf-num">${crs(pl)}</b> on paper` : ''}</span>
      ${d.realised ? `<span>Banked <b class="hf-num ex-${tone(d.realised)}">${crs(d.realised)}</b></span>` : ''}
      <span class="ex-lot">Lot ${QTY.map((n) => `<button class="hf-live ${n === q ? 'on' : ''}" data-q="${n}">×${n}</button>`).join('')}</span></div>
    ${d.news.length ? `<div class="ex-news">${d.news.slice(0, 3).map((n) => `<span class="ex-${n.up ? 'up' : 'dn'}"><b>${n.id}</b> ${esc(n.text)} ${n.up ? '▲' : '▼'}${n.pct}% <small>${n.ago < 1 ? 'just now' : n.ago < 24 ? `${n.ago}h ago` : `${Math.floor(n.ago / 24)}d ago`}</small></span>`).join('')}</div>` : ''}
    <div class="ex-list">${d.tickers.map((t) => {
      const v = Math.round(t.price * q), fee = Math.max(d.feeMin, Math.round(v * d.fee)), tpl = t.value - t.cost;
      return `<div class="ex-row"><div class="ex-id"><b>${t.id}</b><span>${esc(t.name)}</span><small>${esc(t.sector)}</small></div>
        ${spark(t.hist)}
        <div class="ex-px"><b class="hf-num">${px(t.price)}</b><small class="ex-${tone(t.day)}">${sgn(t.day, 1)}% today</small></div>
        <div class="ex-own">${t.qty ? `<b class="hf-num">${t.qty}</b> held · ${fmt(t.value)} cr<small class="ex-${tone(tpl)}">${crs(tpl)} cr</small>` : '<small>none held</small>'}</div>
        <div class="ex-act"><button class="hf-btn hf-live ${d.credits >= v + fee ? 'gold' : ''}" data-a="trade" data-id="${t.id}" data-n="${q}" ${d.credits >= v + fee ? '' : 'disabled'}>Buy ${q} · ${fmt(v + fee)}</button>
          <button class="hf-btn ghost hf-live" data-a="trade" data-id="${t.id}" data-n="${-Math.min(q, t.qty)}" ${t.qty ? '' : 'disabled'}>Sell ${t.qty ? Math.min(q, t.qty) : ''}</button></div></div>`;
    }).join('')}</div>
    <div class="rm-foot">Prices move every game hour and keep moving while you're away. Each trade costs ${Math.round(d.fee * 100)}% (at least ${d.feeMin} cr), so quick flips lose money; steady companies drift up a little over many days. Charts show the last three days.</div></div>`;
}

// data: sim.propertyState()
export function venuesHtml(p) {
  return `<div class="hf-room hf-ex">
    <div class="bt-head"><span class="rm-cr">${icon('credits')}<b class="hf-num">${fmt(p.credits || 0)}</b> cr</span>
      <span>Dividends today <b class="hf-num">+${fmt(p.today.div)}</b> cr · all time <b class="hf-num">${fmt(p.total.div)}</b></span></div>
    <div class="bt-shop">${p.venues.map((v) => {
      const ok = !v.locked && !v.max && p.credits >= v.price;
      return `<div class="bt-model ex-venue" style="--sw:${VC[v.id]}"><span class="rm-sw"></span><div class="rm-ib"><span class="hf-label">${esc(v.where)}${v.own ? ` · you own ${Math.round(v.own * 100)}%` : ''}</span><b>${esc(v.name)}</b>
        <small>Yesterday: ${esc(v.yesterday)} (×${v.yk.toFixed(2)}) · owners get ${Math.round(v.perk * 100)}% off ${esc(v.perkWhat)}</small>
        <div class="rm-terms"><span>10% pays ~<b class="hf-num">${fmt(v.perDay)}</b> cr a day</span><span>Up to 30%</span></div>
        <div class="ks-pick"><button class="hf-btn hf-live ${ok ? 'gold' : ''}" data-a="sbuy" data-id="${v.id}" ${ok ? '' : 'disabled'}>${v.locked ? `${icon('lock')}Level ${v.level}` : v.max ? '30% owned' : `Buy 10% · ${fmt(v.price)}`}</button>
          ${v.own ? `<button class="hf-btn ghost hf-live" data-a="ssell" data-id="${v.id}">Sell 10% · +${fmt(v.resale)}</button>` : ''}</div></div></div>`;
    }).join('')}</div>
    <div class="rm-foot">Dividends land every morning at 06:00 and follow the venue's trade: busy evenings and event nights pay more. Selling back pays ${85}% of the price. Only days you live count in full: time Unlinked or asleep beyond the away queue earns nothing.</div></div>`;
}

// the room terminal / agency Property tab: lettings + a summary of shares and the portfolio
export function propertyHtml(p, ex) {
  const lets = p.rooms.filter((r) => r.lived && !r.current || r.let);
  const net = p.today.rent - p.today.bills - p.today.lease;
  const rooms = lets.length ? `<div class="bt-list">${lets.map((r) => {
    const st = !r.let ? '<span class="bt-st">Not let</span>' : r.tenant ? `<span class="bt-st ok">${esc(r.tenant)} · ${r.left} night${r.left === 1 ? '' : 's'} left</span>` : '<span class="bt-st warn">Vacant · the agency is looking</span>';
    const ok = r.can && p.level >= p.letLevel && p.credits >= r.setup;
    return `<div class="bt-bot ex-let ${r.let ? '' : 'off'}" style="--sw:#7fe0a8"><span class="rm-sw"></span><div class="bt-bb">
      <div class="bt-top"><b>${esc(r.name)}</b><small>${esc(r.place)}</small></div>
      <div class="bt-meta">${st}<span>Tenants pay <b class="hf-num">${fmt(r.nightly)}</b> / night</span><span>Lease <b class="hf-num">${fmt(r.rent)}</b> / night</span>${r.let ? `<span>Earned <b class="hf-num">${fmt(r.earned)}</b></span>` : `<span>~<b class="hf-num">${fmt(r.perNight)}</b> cr a night with a tenant in</span>`}</div>
      <div class="bt-act">${r.let ? `<button class="hf-btn ghost hf-live" data-a="unlet" data-id="${r.id}">Stop letting</button>`
        : `<button class="hf-btn hf-live ${ok ? 'gold' : ''}" data-a="let" data-id="${r.id}" ${ok ? '' : 'disabled'}>${p.level < p.letLevel ? `${icon('lock')}Level ${p.letLevel}` : `Let it out · ${fmt(r.setup)} cr`}</button>`}</div>
    </div></div>`;
  }).join('')}</div>` : `<div class="rm-note">Move up a tier and your old room can be kept on and let out: tenants pay more than the lease, the agency finds them and takes 15%.</div>`;
  const owned = p.venues.filter((v) => v.own);
  return `<div class="hf-room hf-ex">
    <div class="bt-head"><span class="rm-cr">${icon('credits')}<b class="hf-num">${fmt(p.credits || 0)}</b> cr</span>
      <span>Rent today <b class="hf-num">${crs(net)}</b> cr after the lease · dividends <b class="hf-num">+${fmt(p.today.div)}</b></span>
      <span class="bt-q" title="Rent and dividends count days you live. While Unlinked or asleep only this much counts.">Away queue <b class="hf-num">${Math.round(p.budget / 60)}h</b> / ${Math.round(p.awayCap / 60)}h</span></div>
    <div class="hf-label bt-sec">Lettings</div>${rooms}
    <div class="hf-label bt-sec">Investments</div>
    <div class="rm-note ex-sum">${owned.length ? owned.map((v) => `${esc(v.name)} ${Math.round(v.own * 100)}%`).join(' · ') : 'No venue shares yet'} · Exchange portfolio <b class="hf-num">${fmt(ex?.worth || 0)}</b> cr. Trade at <b>the Exchange</b> on Brightline Boulevard.</div>
    <div class="rm-foot">The lease and the tenant's rent settle every morning. Tenants come and go, and now and then something breaks: repairs come out of your credits.</div></div>`;
}

export function bindProperty(body, bus, st, rerender) {
  body.querySelectorAll('.hf-ex [data-a]').forEach((b) => onTap(b, () => {
    if (b.disabled) { bus.emit('sfx', 'deny'); return; }
    haptic(); bus.emit('sfx', 'confirm');
    bus.emit('prop:' + b.dataset.a, { id: b.dataset.id, qty: +b.dataset.n || 0 });
  }));
  body.querySelectorAll('.ex-lot [data-q]').forEach((b) => onTap(b, () => { st.qty = +b.dataset.q; bus.emit('sfx', 'click'); rerender(); }));
}

// data: { ex: sim.exchangeState(), prop: sim.propertyState() }
export function exchangePanel(body, d, ctx) {
  const st = ctx.state;
  st.tab ||= 'market';
  ctx.extra.innerHTML = `<div class="wh-tabs">${[['market', 'Market', 'up'], ['venues', 'Venue shares', 'credits']].map(([id, l, ic]) => `<button class="wh-tab hf-live ${st.tab === id ? 'on' : ''}" data-tab="${id}">${icon(ic)}<span>${l}</span></button>`).join('')}</div>`;
  ctx.extra.querySelectorAll('.wh-tab').forEach((b) => onTap(b, () => { st.tab = b.dataset.tab; ctx.bus.emit('sfx', 'click'); ctx.rerender(); }));
  if (!d?.ex) return;
  body.innerHTML = st.tab === 'venues' ? venuesHtml(d.prop) : marketHtml(d.ex, st);
  bindProperty(body, ctx.bus, st, ctx.rerender);
}

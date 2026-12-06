import { esc, onTap, haptic, fmt } from './core.js';
import { icon } from './icons.js';

const hm = (m) => (m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? ` ${String(Math.round(m % 60)).padStart(2, '0')}m` : ''}` : `${Math.round(m)}m`);

// data: sim.botsState(); `kiosk` = opened at the Bot Brokerage (shop first)
export function botsHtml(d, { kiosk = false } = {}) {
  if (!d) return '';
  const full = d.bots.length >= d.slots;
  const head = `<div class="bt-head">
    <span class="rm-cr">${icon('credits')}<b class="hf-num">${fmt(d.credits || 0)}</b> cr</span>
    <span title="A played day: Linked from morning to night, then the away queue while you sleep (about 20 h of work)">Fleet <b class="hf-num">${d.bots.length}/${d.slots}</b> · about <b class="hf-num">${fmt(d.rate)}</b> cr a day</span>
    <span>Today <b class="hf-num">+${fmt(Math.max(0, d.today.cr))}</b> cr · ${d.today.jobs} job${d.today.jobs === 1 ? '' : 's'}</span>
    <span class="bt-q" title="Bots keep working this long while you're Unlinked or asleep. It refills as you play.">Away queue <b class="hf-num">${hm(d.budget)}</b> / ${hm(d.awayCap)}</span>
  </div>`;
  const mine = d.bots.length ? `<div class="bt-list">${d.bots.map((b) => {
    const st = b.unpaid ? `<span class="bt-st bad">Broken · needs ${b.fixCost} cr</span>` : b.down > 0 ? `<span class="bt-st warn">In repair · ${hm(b.down)}</span>` : b.where === 'dock' ? `<span class="bt-st ok">Charging at the dock</span>` : `<span class="bt-st ok">On a job</span>`;
    const up = (k, label) => {
      const u = b.up[k];
      return u.cost == null ? `<span class="bt-max">${label} max</span>`
        : `<button class="hf-btn hf-live ${d.credits >= u.cost ? 'gold' : ''}" data-a="up" data-uid="${b.uid}" data-k="${k}" ${d.credits >= u.cost ? '' : 'disabled'}>${label} ${u.lv + 1} · ${fmt(u.cost)}</button>`;
    };
    return `<div class="bt-bot ${b.unpaid ? 'broken' : ''}" style="--sw:${b.color}">
      <span class="rm-sw"></span>
      <div class="bt-bb">
        <div class="bt-top"><input class="bt-name hf-live" data-uid="${b.uid}" maxlength="14" value="${esc(b.name)}" aria-label="Bot name"><small>${esc(b.modelName)}</small></div>
        <div class="bt-meta">${st}<span>~<b class="hf-num">${fmt(b.perDay)}</b> cr/day</span><span>${hm(b.jobMin)} a job</span><span>${b.brk}% breakdowns</span><span>${b.jobs} jobs</span></div>
        <div class="bt-bar"><i style="width:${b.unpaid || b.down > 0 ? 0 : Math.round(b.progress * 100)}%"></i></div>
        <div class="bt-act">${b.unpaid ? `<button class="hf-btn gold hf-live" data-a="fix" data-uid="${b.uid}" ${d.credits >= b.fixCost ? '' : 'disabled'}>Repair · ${b.fixCost}</button>` : ''}${up('spd', 'Speed')}${up('rel', 'Reliability')}
          <button class="hf-btn ghost hf-live" data-a="sell" data-uid="${b.uid}">Sell · ${fmt(b.resale)}</button></div>
      </div></div>`;
  }).join('')}</div>` : `<div class="rm-note">No bots yet. A Skitter runs parcel jobs while you play, and keeps going for a while after you Unlink or sleep.</div>`;
  const shop = `<div class="bt-shop">${d.models.map((m) => {
    const why = m.locked ? `${icon('lock')}Level ${m.level}` : full ? 'Dock full' : `Buy · ${fmt(m.price)} cr`;
    const ok = !m.locked && !full && d.credits >= m.price;
    return `<div class="bt-model" style="--sw:${m.color}"><span class="rm-sw"></span><div class="rm-ib"><span class="hf-label">${esc(m.kind)}</span><b>${esc(m.name)}</b><small>${esc(m.desc)}</small>
      <div class="rm-terms"><span>~<b class="hf-num">${fmt(m.perDay)}</b> cr a day</span><span>${hm(m.job)} a job</span></div></div>
      <button class="hf-btn ${ok ? 'gold' : ''} hf-live" data-a="buy" data-id="${m.id}" ${ok ? '' : 'disabled'}>${why}</button></div>`;
  }).join('')}</div>`;
  const nd = d.nextDock;
  const dock = `<div class="bt-dock"><span>${icon('warehouse')}Home dock: <b>${esc(d.dockName)}</b> · ${d.slots} bots</span>${nd
    ? `<button class="hf-btn hf-live ${!nd.locked && d.credits >= nd.cost ? 'gold' : ''}" data-a="dock" ${!nd.locked && d.credits >= nd.cost ? '' : 'disabled'}>${nd.locked ? `${icon('lock')}Level ${nd.level}` : `${esc(nd.name)} (${nd.slots}) · ${fmt(nd.cost)} cr`}</button>` : '<span class="bt-max">Biggest dock</span>'}</div>`;
  const label = (t) => `<div class="hf-label bt-sec">${t}</div>`;
  return `<div class="hf-room hf-bots">${head}${kiosk ? `${label('For sale')}${shop}${label('Your bots')}${mine}` : `${mine}${label('Bot Brokerage · Aurum Plaza')}${shop}`}${dock}
    <div class="rm-foot">Bots take low-tier jobs around the city on game time. Each job can break one: repairs are paid from your credits, and a bot you can't pay for waits until you repair it. While you're Unlinked or asleep they only work through the away queue.</div></div>`;
}

export function bindBots(body, bus) {
  body.querySelectorAll('.hf-bots [data-a]').forEach((b) => onTap(b, () => {
    if (b.disabled) { bus.emit('sfx', 'deny'); return; }
    haptic(); bus.emit('sfx', 'confirm');
    bus.emit('bots:' + b.dataset.a, { id: b.dataset.id, uid: +b.dataset.uid || null, key: b.dataset.k });
  }));
  body.querySelectorAll('.bt-name').forEach((inp) => {
    inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') inp.blur(); });
    inp.addEventListener('keyup', (e) => e.stopPropagation());
    inp.addEventListener('change', () => bus.emit('bots:name', { uid: +inp.dataset.uid, name: inp.value }));
  });
}

export function botsPanel(body, d, ctx) {
  body.innerHTML = botsHtml(d, { kiosk: true });
  bindBots(body, ctx.bus);
}

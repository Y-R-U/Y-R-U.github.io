import { esc, onTap, haptic, fmt } from './core.js';
import { icon } from './icons.js';

const hm = (m) => (m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? ` ${String(Math.round(m % 60)).padStart(2, '0')}m` : ''}` : `${Math.max(1, Math.round(m))}m`);
const FAC = { nexus: 'Nexus', concord: 'Concord', syndicate: 'Syndicate', unlinked: 'Unlinked', freehaul: 'Freehaul' };
const TIER_C = { street: '#7fd1ff', pro: '#ffcf6a', elite: '#ff8ad8' };

// data: sim.kioskState()
export function kioskHtml(d) {
  if (!d) return '';
  const L = (t) => `<div class="hf-label bt-sec">${t}</div>`;
  if (!d.leased) {
    const ok = d.gate.ok && d.credits >= d.lease.cost;
    return `<div class="hf-room hf-kiosk">
      <div class="bt-head"><span class="rm-cr">${icon('credits')}<b class="hf-num">${fmt(d.credits || 0)}</b> cr</span>
        <span>Reputation <b class="hf-num">${Math.max(0, Math.round(d.gate.best))}</b> / ${d.gate.need}${d.gate.faction ? ` · best with ${FAC[d.gate.faction] || d.gate.faction}` : ''}</span></div>
      <div class="ks-lease">
        <div class="rm-ib"><span class="hf-label">Lease · Aurum Plaza</span><b>${esc(d.lease.name)}</b>
          <small>Post jobs from your own kiosk. Riders pick them up and do the running; you keep a cut. Clients only trust a name they know: you need to be <b>Trusted</b> (reputation ${d.gate.need}) with any faction.</small>
          <div class="rm-terms"><span>${fmt(d.lease.cost)} cr lease</span><span>${d.lease.upkeep} cr a day upkeep</span><span>${d.lease.slots} job slots</span><span>Street jobs</span></div></div>
        <button class="hf-btn hf-live ${ok ? 'gold' : ''}" data-a="lease" ${ok ? '' : 'disabled'}>${d.gate.ok ? `Lease · ${fmt(d.lease.cost)} cr` : `${icon('lock')}Trusted needed`}</button>
      </div>
      <div class="rm-foot">Reputation comes from contracts: every job you finish for a faction raises your standing with them.</div></div>`;
  }
  const head = `<div class="bt-head">
    <span class="rm-cr">${icon('credits')}<b class="hf-num">${fmt(d.credits || 0)}</b> cr</span>
    <span><b>${esc(d.name)}</b> · ${d.posted.length}/${d.slots} posted · about <b class="hf-num">${fmt(d.rate)}</b> cr a day</span>
    <span>Today <b class="hf-num">${d.today.cr < 0 ? '−' : '+'}${fmt(Math.abs(d.today.cr))}</b> cr · ${d.today.jobs} done${d.today.fails ? ` · ${d.today.fails} failed` : ''}</span>
    <span class="bt-q" title="Riders keep picking up your jobs this long while you're Unlinked or asleep. It refills as you play.">Away queue <b class="hf-num">${hm(d.budget)}</b> / ${hm(d.awayCap)}</span>
  </div>
  <div class="ks-stand" title="Standing: riders come faster and fail less at a kiosk with a good name. Failed jobs cost standing."><span>Standing</span><i><b style="width:${d.standing}%"></b></i><em class="hf-num">${d.standing}</em>
    <span class="ks-fail">Fail risk ${d.tiers.map((t) => `${t[0].toUpperCase() + t.slice(1)} ${d.fail[t]}%`).join(' · ')}</span></div>
  ${d.owed ? `<div class="ks-owed">${icon('lock')}Upkeep owed: <b>${fmt(d.owed)} cr</b>. Riders won't pick up new jobs until it's paid. <button class="hf-btn gold hf-live" data-a="pay" ${d.credits >= d.owed ? '' : 'disabled'}>Pay ${fmt(d.owed)}</button></div>` : ''}`;
  const posted = d.posted.length ? `<div class="bt-list">${d.posted.map((j) => {
    const st = j.phase === 'run' ? `<span class="bt-st ok">${esc(j.rider || 'A rider')} on the job · ${hm(j.left)}</span>`
      : j.phase === 'funds' ? `<span class="bt-st bad">Needs ${fmt(j.fee)} cr to source</span>` : `<span class="bt-st warn">Waiting for a rider · ~${hm(j.left)}</span>`;
    return `<div class="bt-bot ks-job" style="--sw:${TIER_C[j.tier]}"><span class="rm-sw"></span><div class="bt-bb">
      <div class="bt-top"><b class="ks-t">${esc(j.type)}</b><small>${esc(j.tierName)} · ${esc(j.client)} · ${j.mode === 'sourced' ? 'Sourced' : 'Commission'}</small></div>
      <div class="bt-meta">${st}<span>Keep <b class="hf-num">${fmt(j.keep)}</b>${j.fee ? ` (paid ${fmt(j.fee)})` : ''}</span><span>≈<b class="hf-num">${fmt(j.rate)}</b> cr/h</span></div>
      <div class="bt-bar"><i style="width:${Math.round(j.progress * 100)}%"></i></div>
      <div class="bt-act"><button class="hf-btn hf-live ${j.repeat ? 'gold' : ''}" data-a="repeat" data-i="${j.i}">Repeat ${j.repeat ? 'on' : 'off'}</button>
        <button class="hf-btn ghost hf-live" data-a="cancel" data-i="${j.i}" ${j.phase === 'run' ? 'disabled' : ''}>${j.phase === 'run' ? 'Running' : j.phase === 'wait' && j.fee ? `Cancel · +${fmt(j.fee)}` : 'Cancel'}</button></div>
    </div></div>`;
  }).join('')}</div>` : `<div class="rm-note">Nothing posted yet. Pick a lead below: <b>Commission</b> costs nothing and keeps a small cut, <b>Sourced</b> buys the lead up front for a bigger cut, but a failed job loses the fee.</div>`;
  const full = d.posted.length >= d.slots;
  const offers = d.offers.length ? `<div class="bt-shop">${d.offers.map((o) => {
    const can = d.tiers.includes(o.tier);
    const btn = (m) => {
      const ok = can && !full && d.credits >= m.fee;
      return `<button class="hf-btn hf-live ${ok && m.id === 'sourced' ? 'gold' : ''}" data-a="post" data-uid="${o.uid}" data-m="${m.id}" ${ok ? '' : 'disabled'}>${m.id === 'sourced' ? `Source −${fmt(m.fee)} → +${fmt(m.keep)}` : `Commission +${fmt(m.keep)}`}</button>`;
    };
    return `<div class="bt-model ks-offer" style="--sw:${TIER_C[o.tier]}"><span class="rm-sw"></span><div class="rm-ib"><span class="hf-label">${esc(o.tierName)} · ${esc(FAC[o.faction] || o.faction)}</span><b>${esc(o.type)}</b>
      <small>${esc(o.client)} pays ${fmt(o.value)} cr</small>
      <div class="ks-pick">${can ? (full ? '<span class="bt-max">Slots full</span>' : o.modes.map(btn).join('')) : `<span class="bt-max">${icon('lock')}Upgrade for ${esc(o.tierName)}</span>`}</div></div></div>`;
  }).join('')}</div>` : `<div class="rm-note">No new leads today. Fresh ones come in at 06:00; jobs on repeat keep running.</div>`;
  const nx = d.next;
  const up = `<div class="bt-dock"><span>${icon('upgrade')}Kiosk: <b>${esc(d.name)}</b> · ${d.slots} slots · ${d.upkeep} cr a day</span>${nx
    ? `<button class="hf-btn hf-live ${!nx.locked && d.credits >= nx.cost ? 'gold' : ''}" data-a="lease" ${!nx.locked && d.credits >= nx.cost ? '' : 'disabled'}>${nx.locked ? `${icon('lock')}Level ${nx.level}` : `${esc(nx.name)} (${nx.slots}${nx.tiers.length > d.tiers.length ? `, ${nx.tiers[nx.tiers.length - 1]}` : ''}) · ${fmt(nx.cost)} cr`}</button>` : '<span class="bt-max">Biggest kiosk</span>'}</div>`;
  return `<div class="hf-room hf-kiosk">${head}${L('Posted jobs')}${posted}${L("Today's leads")}${offers}${up}
    <div class="rm-foot">Riders take jobs over game time. Repeat re-posts a job of the same kind when one finishes (sourced repeats pay the fee again). Upkeep is due every morning. While you're Unlinked or asleep only the away queue runs.</div></div>`;
}

export function bindKiosk(body, bus) {
  body.querySelectorAll('.hf-kiosk [data-a]').forEach((b) => onTap(b, () => {
    if (b.disabled) { bus.emit('sfx', 'deny'); return; }
    haptic(); bus.emit('sfx', 'confirm');
    bus.emit('kiosk:' + b.dataset.a, { uid: +b.dataset.uid || null, mode: b.dataset.m, i: b.dataset.i != null ? +b.dataset.i : null });
  }));
}

export function kioskPanel(body, d, ctx) {
  body.innerHTML = kioskHtml(d);
  bindKiosk(body, ctx.bus);
}

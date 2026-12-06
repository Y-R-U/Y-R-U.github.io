import { esc, onTap, haptic, fmt } from './core.js';
import { icon } from './icons.js';

const hm = (m) => (m >= 60 ? `${Math.floor(m / 60)}h ${String(Math.floor(m % 60)).padStart(2, '0')}m` : `${Math.max(1, Math.ceil(m))}m`);
const hh = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:00`;

// data: sim.socketState()
export function socketPanel(body, d, ctx) {
  if (!d) { body.innerHTML = ''; return; }
  const a = d.active;
  const head = `<div class="rm-head sk-head">
    <span class="rm-cr">${icon('credits')}<b class="hf-num">${fmt(d.credits || 0)}</b> cr</span>
    <span>${d.open ? `Open till ${hh(d.hours[1])}` : `<b class="sk-shut">Bar closed</b> · opens ${hh(d.hours[0])}`} · it's ${esc(d.clock)}</span></div>
    ${a ? `<div class="sk-now" style="--fc:${a.color}"><i></i><span>Tasting now: <b>${esc(a.name)}</b> · ${esc(a.tag)}</span><b class="hf-num">${hm(a.left)} left</b></div>`
      : '<div class="rm-note">Ozzy sends a taste down your Link to your body at home. One feed at a time: a new one replaces the last, the same one tops it up.</div>'}`;
  const list = `<div class="sk-list">${d.feeds.map((f) => {
    const mine = a?.id === f.id, ok = d.open && d.credits >= f.price;
    const label = !d.open ? 'Closed' : mine ? `Top up · ${fmt(f.price)}` : a ? `Swap · ${fmt(f.price)}` : `${fmt(f.price)} cr`;
    return `<div class="sk-feed ${mine ? 'on' : ''}" style="--fc:${f.color}"><span class="sk-dot"></span>
      <div class="rm-ib"><b>${esc(f.name)}</b><small>${esc(f.desc)}</small>
        <div class="rm-terms"><span class="sk-tag">${esc(f.tag)}</span><span>${f.hours} h game time</span></div></div>
      <button class="hf-btn hf-live ${ok ? 'gold' : ''}" data-a="buy" data-id="${f.id}" ${ok ? '' : 'disabled'}>${label}</button></div>`;
  }).join('')}</div>`;
  body.innerHTML = `<div class="hf-room hf-socket">${head}
    <div class="rm-foot">${icon('energy')} Charging booths: <b>${d.charge.cost} cr</b>, ${d.charge.minutes} min for a full repair and recharge · <b>${d.charge.left}</b> of ${d.charge.perDay} left today.</div>${list}
    <div class="rm-foot">Buffs count down on game time, so Unlinking and sleeping use them up too.</div></div>`;
  body.querySelectorAll('.hf-socket [data-a]').forEach((b) => onTap(b, () => {
    if (b.disabled) { ctx.bus.emit('sfx', 'deny'); return; }
    haptic(); ctx.bus.emit('sfx', 'confirm');
    ctx.bus.emit('socket:' + b.dataset.a, { id: b.dataset.id });
  }));
}

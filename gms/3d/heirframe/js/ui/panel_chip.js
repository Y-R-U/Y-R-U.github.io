import { esc, onTap, haptic, fmt } from './core.js';
import { icon } from './icons.js';

// data: sim.chipState() + { booth }
export function chipPanel(body, d, ctx) {
  if (!d) { body.innerHTML = ''; return; }
  const h = (m) => `${Math.floor(m / 60)}h`;
  const status = d.on
    ? `<div class="qc-stat"><span>Fitted day ${d.fitDay}</span><span>Next stipend in <b>${d.payIn} day${d.payIn === 1 ? '' : 's'}</b></span>
        <span>Linked this week <b class="hf-num">${h(d.logged)}</b> of ${h(d.cap)} · so far <b class="hf-num">${fmt(d.estimate)} cr</b></span>
        <span>Paid so far <b class="hf-num">${fmt(d.paid)} cr</b> over ${d.weeks} week${d.weeks === 1 ? '' : 's'}</span></div>`
    : `<div class="rm-note">${d.ending?.id === 'remove' ? 'No chip. Nobody is counting.' : `No chip fitted. Quietlight pays about <b>${fmt(d.perWeek)} cr</b> a week for the hours you spend linked.`}</div>`;
  const notes = d.notes.length ? `<ol class="qc-notes">${d.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ol>` : '';
  const L = d.lead;
  const lead = L ? `<div class="qc-lead"><div class="rm-ib"><b>Lead · ${esc(L.who)}</b><small>${esc(L.text)}</small>
      <div class="rm-terms"><span>${esc(L.at)}</span><span>${esc(L.hours)}</span></div></div>
      <button class="hf-btn hf-live ${d.track ? '' : 'gold'}" data-a="track">${d.track ? 'Stop tracking' : 'Track lead'}</button></div>`
    : d.ending ? `<div class="qc-end"><b>${esc(d.ending.name)}</b><small>${esc(d.ending.desc)}</small></div>` : '';
  const acts = d.booth ? (d.on ? '<button class="hf-btn hf-live" data-a="remove">Remove the chip</button>' : d.canRefit ? '<button class="hf-btn gold hf-live" data-a="fit">Fit the chip</button>' : '') : '';
  body.innerHTML = `<div class="hf-room hf-qchip">
    <div class="rm-head"><span class="rm-cr">${icon('credits')}<b class="hf-num">${fmt(d.on ? d.perWeek : 0)}</b> cr a week at most</span><span>Day ${d.day}</span></div>
    ${status}${lead}${notes ? `<div class="qc-hd">Notes</div>${notes}` : ''}
    ${acts ? `<div class="rm-foot">${acts}</div>` : ''}
    <div class="rm-foot">Only linked time counts: Unlinking and sleeping log nothing. ${L ? 'The lead can wait as long as you like.' : ''}</div></div>`;
  body.querySelectorAll('.hf-qchip [data-a]').forEach((b) => onTap(b, () => { haptic(); ctx.bus.emit('sfx', 'confirm'); ctx.bus.emit('chip:' + b.dataset.a); }));
}

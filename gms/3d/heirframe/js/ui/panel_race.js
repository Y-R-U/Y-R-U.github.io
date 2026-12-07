import { esc, onTap, haptic, fmt } from './core.js';
import { icon } from './icons.js';

const fmtT = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;
// data: sim.raceState() + { last }
export function racePanel(body, d, ctx) {
  if (!d) { body.innerHTML = ''; return; }
  const L = d.last;
  const last = L ? `<div class="rc-last ${L.pay ? 'won' : ''}"><b>${L.place}${['st', 'nd', 'rd'][L.place - 1] || 'th'} · ${fmtT(L.time)}</b><span>${L.pb ? 'New personal best' : `Best ${fmtT(d.best)}`}${L.pay ? ` · +${fmt(L.pay)} cr` : ' · no purse'}</span></div>` : '';
  const board = d.board.map((r, i) => `<li class="${r.you ? 'you' : ''}"><i>${i + 1}</i><b>${esc(r.name)}</b><small>${esc(r.you ? 'your best' : r.frame)}</small><span class="hf-num">${fmtT(r.time)}</span></li>`).join('');
  const purse = d.purse.map((p) => `<span>${p.place}${['st', 'nd', 'rd'][p.place - 1] || 'th'} <b class="hf-num">${fmt(p.pay)}</b></span>`).join('');
  const why = d.locked ? `${icon('lock')}Level ${d.level}` : d.contract ? 'Finish your contract first' : d.credits < d.fee ? `Need ${fmt(d.fee)} cr` : '';
  body.innerHTML = `<div class="hf-room hf-race">
    <div class="rm-head"><span class="rm-cr">${icon('credits')}<b class="hf-num">${fmt(d.credits)}</b> cr</span><span>${d.runs} run${d.runs === 1 ? '' : 's'} · ${d.wins} win${d.wins === 1 ? '' : 's'} · net <b class="hf-num">${d.net >= 0 ? '+' : ''}${fmt(d.net)}</b> cr</span></div>
    ${last}
    <div class="rc-grid"><div><div class="qc-hd">Lap records · yard circuit</div><ol class="rc-board">${board}</ol></div>
    <div class="rc-side"><div class="qc-hd">Purse</div><div class="rm-terms rc-purse">${purse}</div>
      <div class="rm-note">One lap through the container lanes, 8 gates. Beat the lap records to place; the purse pays the top four.${d.ghost ? ' Your best lap runs beside you as a ghost.' : ''}</div>
      <button class="hf-btn gold hf-live rc-go" data-a="go" ${why ? 'disabled' : ''}>${why || `${icon('race')}Run · ${fmt(d.fee)} cr`}</button></div></div>
    <div class="rm-foot">Dodge to dash. Leaving the lanes or Unlinking scratches the run (the fee is gone).</div></div>`;
  body.querySelectorAll('.hf-race [data-a]').forEach((b) => onTap(b, () => {
    if (b.disabled) { ctx.bus.emit('sfx', 'deny'); return; }
    haptic(); ctx.bus.emit('sfx', 'confirm'); ctx.bus.emit('race:' + b.dataset.a);
  }));
}

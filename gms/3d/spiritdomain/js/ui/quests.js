import { QUESTS } from '../data/quests.js';
import { SURVIVORS, SURVIVOR } from '../data/survivors.js';
import { SURVIVOR as LINES } from '../data/story.js';
import { zoneData } from '../data/zones.js';
import { MILESTONES, nextMilestone } from '../data/endless.js';
import { questState, rewardText } from '../meta/quests.js';
import { FOES } from '../data/foes.js';

// The quest list (by dimension, with progress) and the people you have brought home. api: meta, back(), current
const btn = (a, t, o = '', x = '') => `<button class="pb ${o}" data-a="${a}" ${x}>${t}</button>`;
const ROLE = { shop: 'Shopkeeper', smith: 'Smith', seer: 'Seer', archivist: 'Archivist' };
export function questTitle(q) {
  const n = FOES[q.kind]?.name || q.kind;
  return { kill: `Purify ${q.n} × ${n}`, elite: `Purify ${q.n} elites`, secret: `Find ${q.n} secret${q.n > 1 ? 's' : ''}`, clean: 'Clear it without a Soul Anchor', rush: `${q.stage} expansions within ${Math.floor(q.secs / 60)}:${String(q.secs % 60).padStart(2, '0')}` }[q.type];
}
export function questScreen(host, api, state = { tab: 'quests' }) {
  const m = api.meta, here = api.current || m.zone, open = QUESTS.filter((q) => questState(m, q).done).length;
  const tabs = [['quests', `Quests ${open}/${QUESTS.length}`], ['people', `People ${m.survivors.length}/${SURVIVORS.length}`]].map(([k, t]) => `<button class="tb ${state.tab === k ? 'on' : ''}" data-a="tab" data-k="${k}">${t}</button>`).join('');
  let body = '';
  if (state.tab === 'quests') {
    const dims = [...new Set(QUESTS.map((q) => q.dim))].filter((d) => d <= Math.max(here, m.best + 1, 1));
    body = dims.map((d) => `<h4 class="qd ${d === here ? 'g' : ''}">D${d} · ${zoneData(d).name}${d === here ? ' · you are here' : ''}</h4>` + QUESTS.filter((q) => q.dim === d).map((q) => {
      const s = questState(m, q), g = SURVIVOR[q.giver];
      if (s.locked) return `<div class="row qr lock"><span><b>?</b> <em>Someone in D${SURVIVOR[q.giver].dim} has a job for you. Find ${g.name}.</em></span></div>`;
      return `<div class="row qr ${s.done ? 'done' : ''}"><span><b>${questTitle(q)}</b> <em>${g.name}</em><br><i>“${q.text}”</i><br><em class="rw">${s.done ? 'Done.' : rewardText(q.reward)}</em></span><span class="qp"><i style="--k:${(s.prog / s.need).toFixed(3)}"></i><em>${s.done ? '✓' : `${s.prog}/${s.need}`}</em></span></div>`;
    }).join('')).join('');
    if (m.endless) { const nx = nextMilestone(m.endlessBest); body += `<h4 class="qd">Endless</h4><div class="row qr"><span><b>Best depth ${m.endlessBest}</b><br><em class="rw">${nx ? `Depth ${nx}: ${rewardText(MILESTONES[nx])}${MILESTONES[nx].r ? `, a ${MILESTONES[nx].r > 4 ? 'mythic' : 'legendary'} item` : ''}${MILESTONES[nx].title ? ', a title' : ''}` : 'Every milestone paid.'}</em></span></div>`; }
  } else {
    body = `<div class="rows">${SURVIVORS.map((s) => m.survivors.includes(s.id) ? `<div class="row"><span><b>${s.name}</b>${s.role ? ` <em class="g">${ROLE[s.role]}</em>` : ''}<br><i>“${LINES[s.id].home}”</i></span></div>` : `<div class="row lock"><span><b>?</b> <em>Somewhere in D${s.dim}, ${zoneData(s.dim).name}. Keep expanding.</em></span></div>`).join('')}</div>`;
  }
  host.innerHTML = `<div class="panel wide codex quests"><div class="hdr"><h2>${state.tab === 'quests' ? 'Quests' : 'People'}</h2></div><div class="tabs">${tabs}</div><div class="cxb">${body}</div><div class="rowb">${btn('back', 'Back', 'big')}</div></div>`;
  host.querySelectorAll('[data-a]').forEach((b) => b.addEventListener('click', () => { if (b.dataset.a === 'back') return api.back(); state.tab = b.dataset.k; questScreen(host, api, state); }));
}

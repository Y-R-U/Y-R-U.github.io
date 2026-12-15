import { MILESTONES, nextMilestone, endlessCity } from '../data/endless.js';
import { zoneData } from '../data/zones.js';
import { rewardText } from '../meta/quests.js';
import { itemName } from '../meta/items.js';

// Endless panels: the door in the Sanctum, a cleared depth, and the end of a run. api: meta, enter(), back(), sanctum()
const btn = (a, t, o = '') => `<button class="pb ${o}" data-a="${a}">${t}</button>`;
const wire = (host, h) => host.querySelectorAll('[data-a]').forEach((b) => b.addEventListener('click', () => h[b.dataset.a]?.()));
const prize = (k) => { const M = MILESTONES[k]; return `${rewardText(M)}${M.r ? `, a ${M.r > 4 ? 'mythic' : 'legendary'} item` : ''}${M.title ? ', the title Deep Walker' : ''}`; };
export function endlessDoor(host, api) {
  const m = api.meta, r = m.endlessRun, d = r?.depth || 1, nx = nextMilestone(m.endlessBest);
  host.innerHTML = `<div class="panel endl"><h2>The Folded Door</h2><p class="say">It opens onto the city again. Never in the same order.</p><p>Each depth is one city of the ten, with strangers from the others and a lieutenant chosen by the fold. It gets harder every time. You keep what you find; a death ends the run.</p><ul class="stats two"><li><span>Best depth</span><b>${m.endlessBest}</b></li><li><span>Next reward</span><b>${nx ? 'depth ' + nx : '-'}</b></li></ul>${nx ? `<p class="fine">${prize(nx)}</p>` : ''}<div class="col">${btn('go', r ? `Continue at depth ${d} ▶` : 'Enter depth 1 ▶', 'big')}${r ? btn('fresh', 'Start again at depth 1') : ''}${btn('back', 'Back')}</div><p class="fine">Depth ${d}: ${zoneData(endlessCity(d)).name}.</p></div>`;
  wire(host, { go: () => api.enter(false), fresh: () => api.enter(true), back: () => api.back() });
}
export function endlessWon(host, api, res) {
  host.innerHTML = `<div class="panel end"><h1 class="g">Depth ${res.depth} cleared</h1><p>${res.depth >= res.best ? 'Your deepest yet.' : `Best: depth ${res.best}.`}</p>${res.paid.map((p) => `<p class="msg">Depth ${p.depth} reward: ${p.coins} coins${p.item ? ', ' + itemName(p.item) : ''}${p.title ? ', title Deep Walker' : ''}</p>`).join('')}<ul class="stats two"><li><span>Coins</span><b>${res.coins}</b></li><li><span>Next</span><b>${zoneData(endlessCity(res.next)).name}</b></li></ul><div class="col">${btn('go', `Go deeper: depth ${res.next} ▶`, 'big')}${btn('rest', 'Rest in the Sanctum')}</div><p class="fine">Resting keeps your place and your boons.</p></div>`;
  wire(host, { go: () => api.enter(false), rest: () => api.sanctum() });
}
export function endlessDead(host, api, res) {
  host.innerHTML = `<div class="panel end"><h1 class="r">The fold closed at depth ${res.depth}</h1><p>Best depth: <b class="g">${res.best}</b>.</p><p class="fine">You keep your level, coins and gear.</p><div class="col">${btn('sanctum', 'Back to the Sanctum', 'big')}</div></div>`;
  wire(host, { sanctum: () => api.sanctum() });
}

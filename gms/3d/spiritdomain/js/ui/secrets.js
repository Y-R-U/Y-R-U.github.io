import { SECRETS, SECRET, GROUPS, groupOf } from '../data/secrets.js';
import { TITLES, TITLE_IDS } from '../data/titles.js';
import { PETS, PET_IDS } from '../data/pets.js';
import { SKILLS } from '../data/skills.js';
import { UNIQUES } from '../data/items_unique.js';
import { BOSSES } from '../data/bosses.js';
import { zoneData } from '../data/zones.js';
import { icon } from './pix.js';
import { itemIcon } from './itemart.js';

// The secret layer's UI: the reward card, the contextual Examine button, and the Codex (secrets, companions, titles).
const btn = (a, t, o = '', x = '') => `<button class="pb ${o}" data-a="${a}" ${x}>${t}</button>`;
const uItem = (u) => ({ base: UNIQUES[u].base, r: 4, u, plus: 0, aff: [] });
export const groupName = (g) => (g === 'sanctum' ? 'The Sanctum' : g === 'menu' ? 'Elsewhere' : `D${g} · ${zoneData(g).name}`);
// { icon html, what: 'Item: The Red Pen' }
export function rewardOf(s, big = 2) {
  const r = s.reward;
  if (r.item) return { ic: itemIcon(uItem(r.item)), what: `Item · ${UNIQUES[r.item].name}`, text: UNIQUES[r.item].text };
  if (r.boss) return { ic: icon('skull', 'ff8c98', big), what: `Fight · ${BOSSES[r.boss].name}, then the title ${TITLES[r.title].name}`, text: `${BOSSES[r.boss].name} drops a legendary. Title: ${TITLES[r.title].text}` };
  if (r.title) return { ic: icon('crown', 'ffe27a', big), what: `Title · ${TITLES[r.title].name}`, text: TITLES[r.title].text };
  if (r.skill) return { ic: icon(SKILLS[r.skill].icon, 'c8a0ff', big), what: `Skill · ${SKILLS[r.skill].name}`, text: SKILLS[r.skill].text };
  return { ic: icon(PETS[r.pet].icon, PETS[r.pet].color, big), what: `Companion · ${PETS[r.pet].name}`, text: PETS[r.pet].text };
}

export function createSecretUI({ root, onExamine }) {
  const card = document.createElement('div'); card.className = 'scard off'; root.appendChild(card);
  const ex = document.createElement('button'); ex.className = 'sexam off'; ex.innerHTML = `${icon('eye', 'ffe9c0', 1.5)}<span>Examine</span><kbd>F</kbd>`; root.appendChild(ex);
  ex.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); onExamine(); });
  let t = 0, near = '', at = 0;
  card.addEventListener('click', () => { if (performance.now() - at < 600) return; t = 0; card.className = 'scard off'; });
  return {
    // rec from M.claimSecret, or { fight: id } when a boss secret wakes, or { no: text }
    show(rec) {
      at = performance.now();
      if (rec.no) { card.className = 'scard no'; card.innerHTML = `<p>${rec.no}</p>`; t = 2.2; return; }
      const s = SECRET[rec.id], rw = rewardOf(s, 3), fight = rec.fight;
      card.className = 'scard on' + (fight ? ' fight' : '');
      card.innerHTML = `<em>${fight ? 'Something wakes' : 'Secret found'}</em><div class="sh">${rw.ic}<span><b>${s.name}</b><i>${s.line}</i></span></div>${fight ? `<p class="r">${BOSSES[s.reward.boss].name}: ${BOSSES[s.reward.boss].title}</p>` : `<p class="g">${rw.what}</p><p class="fine">${rw.text}</p>`}${rec.titles?.length ? `<p class="g">Title earned · ${rec.titles.map((k) => TITLES[k].name).join(', ')}</p>` : ''}`;
      t = fight ? 3.2 : 5.5;
    },
    // Called each frame with the nearest touchable secret id ('' for none).
    update(dt, id) {
      if (t > 0 && (t -= dt) <= 0) card.className = 'scard off';
      if (id !== near) { near = id; ex.className = id ? 'sexam' : 'sexam off'; }
    },
    hide() { near = ''; ex.className = 'sexam off'; },
  };
}

// ---- the Codex ----
// api: meta, back(), wearTitle(id), wearPet(id), canEquip (only in the Sanctum)
export function codexScreen(host, api, state = { tab: 'secrets', sel: '' }) {
  const m = api.meta, have = new Set(m.secrets), total = SECRETS.length;
  const tabs = [['secrets', `Secrets ${have.size}/${total}`], ['pets', `Companions ${m.pets.length}/${PET_IDS.length}`], ['titles', `Titles ${m.titles.length}/${TITLE_IDS.length}`]].map(([k, t]) => `<button class="tb ${state.tab === k ? 'on' : ''}" data-a="tab" data-k="${k}">${t}</button>`).join('');
  let body = '';
  if (state.tab === 'secrets') {
    const sel = SECRET[state.sel] && have.has(state.sel) ? SECRET[state.sel] : null;
    body = `<div class="cxg">${GROUPS.map((g) => { const L = SECRETS.filter((s) => groupOf(s) === g), n = L.filter((s) => have.has(s.id)).length;
      return `<div class="cxd"><h4><span>${groupName(g)}</span><em class="${n === L.length ? 'g' : ''}">${n}/${L.length}</em></h4><div class="cxr">${L.map((s) => have.has(s.id) ? `<button class="cxt on ${state.sel === s.id ? 'sel' : ''}" data-a="sel" data-k="${s.id}" title="${s.name}">${rewardOf(s, 2).ic}</button>` : '<span class="cxt q">?</span>').join('')}</div></div>`; }).join('')}</div>
      <div class="cxi">${sel ? (() => { const rw = rewardOf(sel); return `<b>${sel.name}</b><em>${groupName(groupOf(sel))} · ${sel.place}</em><i>${sel.line}</i><p class="g">${rw.what}</p><p class="fine">${rw.text}</p>`; })() : `<p class="fine">${have.size ? 'Tap a found secret to read it.' : 'Nothing found yet.'} Every street hides four things that are not quite right. Walk up close, inside your light, and touch them.</p>`}</div>`;
  } else if (state.tab === 'pets') {
    body = `${api.canEquip ? '' : '<p class="fine">Companions are chosen in the Sanctum.</p>'}<div class="rows">${PET_IDS.map((id) => { const p = PETS[id], own = m.pets.includes(id), on = m.pet === id;
      return `<div class="row ${own ? '' : 'lock'}">${own ? icon(p.icon, p.color, 2) : '<span class="cxt q sm">?</span>'}<span><b>${own ? p.name : 'Not yet found'}</b><br>${own ? p.text : 'Somewhere, something is waiting for you.'}</span>${own && api.canEquip ? btn('pet', on ? 'With you' : 'Take', on ? 'on' : '', `data-k="${id}"`) : own && on ? '<em class="g">With you</em>' : ''}</div>`; }).join('')}</div>${m.pet && api.canEquip ? `<div class="rowb">${btn('pet', 'Go alone', '', 'data-k=""')}</div>` : ''}`;
  } else {
    body = `${api.canEquip ? '' : '<p class="fine">Titles are worn from the Sanctum.</p>'}<p class="fine">Wear one. Only the worn title’s bonus counts.</p><div class="rows tt">${[...TITLE_IDS].sort((a, b) => (m.title === a ? 0 : m.titles.includes(a) ? 1 : 2) - (m.title === b ? 0 : m.titles.includes(b) ? 1 : 2)).map((id) => { const T = TITLES[id], own = m.titles.includes(id), on = m.title === id;
      const how = T.why || (T.secret ? (have.has(T.secret) ? SECRET[T.secret].name : 'A secret') : '');
      return `<div class="row ${own ? '' : 'lock'}">${icon('crown', own ? 'ffe27a' : '4c3c6c', 1.5)}<span><b>${own ? T.name : '???'}</b> <em>${T.text}</em><br>${how}</span>${own && api.canEquip ? btn('title', on ? 'Worn' : 'Wear', on ? 'on' : '', `data-k="${id}"`) : own && on ? '<em class="g">Worn</em>' : ''}</div>`; }).join('')}</div>`;
  }
  host.innerHTML = `<div class="panel wide codex"><div class="hdr"><h2>Codex</h2>${btn('back', 'Back')}</div><div class="tabs">${tabs}</div><div class="cxb">${body}</div></div>`;
  const again = () => codexScreen(host, api, state);
  host.querySelectorAll('[data-a]').forEach((b) => b.addEventListener('click', () => {
    const a = b.dataset.a, k = b.dataset.k;
    if (a === 'back') return api.back();
    if (a === 'tab') { state.tab = k; state.sel = ''; } else if (a === 'sel') state.sel = k;
    else if (a === 'pet') api.wearPet(k); else if (a === 'title') api.wearTitle(k);
    again();
  }));
}

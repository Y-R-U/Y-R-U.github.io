import { icon, logoURL } from './pix.js';
import { BOONS, FAMILIES, TIERS, TIER_COLOR } from '../data/boons.js';
import { SKILLS, STARTER_SKILLS } from '../data/skills.js';
import { RELICS } from '../data/relics.js';
import { FOES } from '../data/foes.js';

// Every panel that stops the world. `api` is supplied by main.js: start, resume, restart, act, settings, meta, sim.
const clock = (t) => `${t / 60 | 0}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const who = (k) => ({ dread: 'the Dread', fire: 'fire', burn: 'fire', landlord: 'the Landlord', bailiff: 'the Bailiff', dark: 'the dark' }[k] || `${/^The/.test(FOES[k]?.name || '') ? FOES[k].name : 'a ' + (FOES[k]?.name || 'thing')}`);

export function createScreens({ root, api }) {
  const el = document.createElement('div'); el.id = 'scr'; root.appendChild(el); let cur = '', back = null, openAt = 0;
  const open = (name, html, wire) => { cur = name; openAt = performance.now(); el.className = 'on ' + name; el.innerHTML = html; el.querySelectorAll('[data-a]').forEach((b) => b.addEventListener('click', () => { if (performance.now() - openAt > 180) wire?.[b.dataset.a]?.(b); })); el.querySelector('[data-first]')?.focus({ preventScroll: true }); };
  const close = () => { cur = ''; el.className = ''; el.innerHTML = ''; };
  const btn = (a, t, o = '') => `<button class="pb ${o}" data-a="${a}">${t}</button>`, touch = () => document.body.classList.contains('touch');

  const S = {
    get open() { return cur; }, close,
    title() {
      const L = logoURL(); document.documentElement.style.setProperty('--logo-w', L.w); document.documentElement.style.setProperty('--logo-h', L.h); const m = api.meta;
      open('title', `<div class="tbox"><i class="logo" role="img" aria-label="Spirit Domain" style="background-image:url(${L.url})"></i><p class="tag">The only light is the one you make.</p><div class="col">${btn('play', m.runs ? 'Go back in' : 'Enter the dark', 'big')}${btn('skills', 'Skills')}<div class="rowb">${btn('help', 'How to play')}${btn('settings', 'Settings')}</div></div><p class="fine">Dimension 1: Ashfall Row${m.cleared[1] ? ' \u00b7 best ' + clock(m.cleared[1]) : ''}${m.level > 1 ? ' \u00b7 level ' + m.level : ''}</p></div>`,
        { play: () => api.start(), skills: () => S.skills(S.title), help: () => S.help(S.title), settings: () => S.settings(S.title) });
    },
    boons() {
      const c = api.sim().state.choice; if (!c) return;
      const card = (o, i) => {
        const b = BOONS[o.id], f = FAMILIES[b.fam], t = b.need ? f.color : TIER_COLOR[o.tier], has = api.sim().W.boon(o.id);
        return `<button class="card fam-${b.fam}" data-a="pick" data-i="${i}" style="--c:#${f.color};--d:#${f.deep};--t:#${t};--n:${i}"><span class="top"><em>${f.name}</em>${b.need ? '' : `<em class="tier">${has ? TIERS[has.tier] + ' → ' : ''}${TIERS[o.tier]}</em>`}</span><span class="gem">${icon(b.icon, f.color, 4)}</span><span class="bd"><b>${b.name}</b><span class="tx">${b.text(b.v[o.tier])}</span>${b.need ? `<span class="nd">${b.need.map((n) => BOONS[n].name).join(' + ')}</span>` : ''}</span><kbd>${i + 1}</kbd></button>`;
      };
      open('boons', `<div class="bbox"><h2>${c.bonus ? 'The Bailiff left something' : 'The light offers'}</h2><div class="cards">${c.opts.map(card).join('')}</div><div class="rowb">${btn('reroll', `${icon('dice', 'ffe9c0', 1)} Reroll <b>${c.rerolls}</b>${touch() ? '' : ' <kbd>R</kbd>'}`, c.rerolls ? '' : 'dis')}</div></div>`, { pick: (b) => api.pick(+b.dataset.i), reroll: () => api.reroll() });
    },
    pause() {
      const s = api.sim().state, B = s.run.boons, st = s.stats, row = (k, v) => `<li><span>${k}</span><b>${v}</b></li>`;
      open('pause', `<div class="panel wide"><h2>Paused</h2><div class="cols"><div class="col">${btn('resume', 'Resume', 'big')}${btn('skills', 'Skills')}${btn('help', 'How to play')}${btn('settings', 'Settings')}${btn('quit', 'Abandon run')}</div><div class="info"><ul class="stats">${row('Damage', st.power.toFixed(1))}${row('Attack speed', st.atkSpeed.toFixed(2))}${row('Critical', Math.round(st.crit * 100) + '%')}${row('Armour', Math.round(st.armour))}${row('Speed', st.speed.toFixed(1))}${row('Kills', s.kills)}${row('Time', clock(s.time))}</ul><div class="blist">${B.length ? B.map((b) => { const d = BOONS[b.id], f = FAMILIES[d.fam]; return `<div class="bi" style="--t:#${d.need ? f.color : TIER_COLOR[b.tier]}">${icon(d.icon, f.color, 1.5)}<span><b>${d.name}</b>${d.text(d.v[b.tier ?? 3])}</span></div>`; }).join('') : '<p>No boons yet. Level up and the light will offer.</p>'}</div></div></div></div>`,
        { resume: () => api.resume(), help: () => S.help(S.pause), settings: () => S.settings(S.pause), skills: () => S.skills(S.pause), quit: () => S.confirm('Abandon this run?', 'You keep your level and coins. The boons go out with the light.', 'Abandon', () => api.quit(), S.pause) });
    },
    confirm(t, p, yes, fn, prev) { open('confirm', `<div class="panel"><h2>${t}</h2><p>${p}</p><div class="rowb">${btn('no', 'Back')}${btn('yes', yes, 'hot')}</div></div>`, { no: () => prev(), yes: fn }); back = prev; },
    help(prev) {
      back = prev; const t = touch(), k = (a, b) => `<li>${a.split('|').map((x) => `<kbd>${x}</kbd>`).join(' ')}<span>${b}</span></li>`;
      open('help', `<div class="panel wide"><h2>How to play</h2><div class="cols"><ul class="keys">${t ? `${k('Stick', 'Move')}${k('Sword', 'Attack. Hold it. Aim is automatic')}${k('Arrows', 'Dash. Nothing can touch you during it')}${k('Orb', 'Expand, when it glows')}${k('Icons', 'Your two skills')}` : `${k('WASD|Arrows', 'Move')}${k('Space|Click', 'Attack. Hold it. The mouse aims; Space aims for you')}${k('Shift|Right click', 'Dash. Nothing can touch you during it')}${k('E', 'Expand, when the orb glows')}${k('Q|R', 'Your two skills')}${k('Esc', 'Pause')}`}</ul>
        <div class="tips"><p>Kills drop <b class="g">spirit</b>. Fill the orb, then <b class="g">expand</b> to push the dark back.</p><p>Six expansions claim the street. Then its owner turns up.</p><p>Inside your light you heal and hit harder. Out in the <b class="v">Murk</b> they drop more, but <b class="v">Dread</b> builds, and at full it eats you.</p><p><b class="r">Red on the ground</b> is about to hurt. Step out or dash through.</p><p>Wait too long and the dark leans in.</p></div></div><div class="foes">${[['Anomaly', 'lurches, then lunges'], ['Swift Anomaly', 'never walks, arrives'], ['Brute Anomaly', 'slow, then a crater'], ['The Lodger', 'moves when you look away'], ['Stoker', 'throws embers, backwards'], ['Floorplan', 'one square at a time']].map(([n, d]) => `<span><b>${n}</b> ${d}</span>`).join('')}</div><div class="rowb">${btn('ok', 'Back', 'big')}</div></div>`, { ok: () => prev() });
    },
    settings(prev) {
      back = prev; const s = api.settings, tog = (k, n) => `<li><span>${n}</span><button class="tg ${s[k] ? 'on' : ''}" data-a="tog" data-k="${k}">${s[k] ? 'On' : 'Off'}</button></li>`, sl = (k, n) => `<li><span>${n}</span><input type="range" min="0" max="100" value="${Math.round(s[k] * 100)}" data-k="${k}" aria-label="${n}"></li>`;
      open('settings', `<div class="panel"><h2>Settings</h2><ul class="set">${tog('swap', 'Swap sides (touch)')}${tog('numbers', 'Damage numbers')}<li><span>Quality</span><span class="seg">${['auto', 'high', 'med', 'low'].map((q) => `<button data-a="q" data-q="${q}" class="${s.quality === q ? 'on' : ''}">${q}</button>`).join('')}</span></li>${sl('shake', 'Screen shake')}${sl('music', 'Music')}${sl('sfx', 'Sound')}</ul><p class="fine">No sound in this build yet. The sliders are remembered.</p><div class="rowb">${btn('ok', 'Back', 'big')}</div></div>`,
        { ok: () => prev(), tog: (b) => { api.set(b.dataset.k, !s[b.dataset.k]); S.settings(prev); }, q: (b) => { api.set('quality', b.dataset.q); S.settings(prev); } });
      el.querySelectorAll('input[type=range]').forEach((i) => i.addEventListener('input', () => api.set(i.dataset.k, i.value / 100)));
    },
    skills(prev) {
      back = prev; const w = api.meta.skills;
      open('skills', `<div class="panel"><h2>Skills</h2><p class="fine">Wear two. Tap one to swap it in for the older.</p><div class="sks">${STARTER_SKILLS.map((id) => { const k = SKILLS[id], i = w.indexOf(id); return `<button class="sk ${i >= 0 ? 'on' : ''}" data-a="sk" data-id="${id}">${icon(k.icon, 'ffe9a0', 2.5)}<span><b>${k.name}</b>${k.text} <em>${k.cd}s</em></span>${i >= 0 ? `<kbd>${touch() ? i + 1 : 'QR'[i]}</kbd>` : ''}</button>`; }).join('')}</div><div class="rowb">${btn('ok', 'Done', 'big')}</div></div>`, { ok: () => prev(), sk: (b) => { const id = b.dataset.id; if (w.includes(id)) api.wear([w[1], w[0]]); else api.wear([w[1], id]); S.skills(prev); } });
    },
    dead() {
      const s = api.sim().state, m = api.meta;
      open('dead', `<div class="panel end"><h1 class="r">The light went out</h1><p>Taken by ${who(s.run.cause)}, ${s.stage ? `with ${s.stage} of 6 claimed` : 'before the first expansion'}.</p>${S.tally(s)}<div class="col">${m.anchors > 0 ? btn('anchor', `${icon('lamp', 'ffe27a', 1)} Use a Soul Anchor <b>${m.anchors}</b>`, 'big') + '<p class="fine">Wake here again with the boons you arrived with.</p>' : ''}${btn('again', m.anchors > 0 ? 'Let go and start over' : 'Start over', m.anchors > 0 ? '' : 'big')}${btn('title', 'Title')}</div><p class="fine">You keep your level and your coins.</p></div>`, { anchor: () => api.after(true), again: () => api.after(false), title: () => api.after(false, true) });
    },
    tally: (s) => { const top = Object.entries(s.run.kills).sort((a, b) => b[1] - a[1]).slice(0, 3); return `<ul class="stats two"><li><span>Time</span><b>${clock(s.time)}</b></li><li><span>Level</span><b>${s.player.level}</b></li><li><span>Purified</span><b>${s.kills}</b></li><li><span>Coins</span><b>${s.run.coins}</b></li><li><span>Boons</span><b>${s.run.boons.length}</b></li><li><span>Most</span><b>${top[0] ? FOES[top[0][0]]?.name || '-' : '-'}</b></li></ul>`; },
    complete(res) {
      const s = api.sim().state, r = RELICS[res.relic];
      open('won', `<div class="panel end"><h1 class="g">Ashfall Row is yours</h1><p>The shutters go up. Nobody is behind them yet.</p>${S.tally(s)}<div class="relic">${icon(r.icon, 'ffd86c', 3)}<span><em>${res.first ? 'Relic found' : 'Relic'}</em><b>${r.name}</b>${r.text}</span></div><p class="fine">The next fold, the Drowned Quarter, has not opened yet.</p><div class="col">${btn('again', 'Walk the Row again', 'big')}${btn('title', 'Title')}</div></div>`, { again: () => api.after(null), title: () => api.after(null, true) });
    },
    key(e) {
      if (!cur) return false;
      if (cur === 'boons') { if (performance.now() - openAt < 350) return true; const i = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code); if (i >= 0) api.pick(i); else if (e.code === 'KeyR') api.reroll(); return true; }
      if (e.code === 'Escape') { if (cur === 'pause') api.resume(); else if (back && ['help', 'settings', 'skills', 'confirm'].includes(cur)) back(); return true; }
      if (e.code === 'Enter' && cur === 'title' && document.activeElement?.tagName !== 'BUTTON') { api.start(); return true; }
      return true;
    },
  };
  return S;
}

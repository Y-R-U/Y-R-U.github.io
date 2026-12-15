import { BOSSES } from '../data/bosses.js';
import { icon, logoURL } from './pix.js';
import { BOONS, FAMILIES, TIERS, TIER_COLOR } from '../data/boons.js';
import { SKILLS, STARTER_SKILLS } from '../data/skills.js';
import { TITLES } from '../data/titles.js';
import { RELICS } from '../data/relics.js';
import { FOES } from '../data/foes.js';
import { STORY } from '../data/progress.js';
import { zoneData } from '../data/zones.js';
import { itemIcon } from './itemart.js';

// Every panel that stops the world. `api` is supplied by main.js: start, resume, restart, act, settings, meta, sim.
const clock = (t) => `${t / 60 | 0}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const who = (k) => ({ dread: 'the Dread', fire: 'fire', burn: 'fire', landlord: 'the Landlord', bailiff: 'the Bailiff', dark: 'the dark' }[k] || (BOSSES[k] && !BOSSES[k].mini ? BOSSES[k].name : '') || `${/^The/.test(FOES[k]?.name || '') ? FOES[k].name : 'a ' + (FOES[k]?.name || 'thing')}`);

export function createScreens({ root, api }) {
  const el = document.createElement('div'); el.id = 'scr'; root.appendChild(el); let cur = '', back = null, openAt = 0, custom = null;
  const open = (name, html, wire) => { custom = null; el.onclick = null; cur = name; openAt = performance.now(); el.className = 'on ' + name; el.innerHTML = html; el.querySelectorAll('[data-a]').forEach((b) => b.addEventListener('click', () => { if (performance.now() - openAt > 180) wire?.[b.dataset.a]?.(b); })); el.querySelector('[data-first]')?.focus({ preventScroll: true }); };
  const close = () => { cur = ''; custom = null; el.onclick = null; el.className = ''; el.innerHTML = ''; };
  const btn = (a, t, o = '') => `<button class="pb ${o}" data-a="${a}">${t}</button>`, touch = () => document.body.classList.contains('touch');

  const OUTRO = ['The Mimic comes apart like wet paper. Its last face is yours.', 'The fold lets go. The streets unbend, slowly, one corner at a time, and for the first time there is a seam of real sky over the throne.', 'Grey. Ordinary. Raining a little. It is the most beautiful thing you have seen in a long time.', 'The throne is empty. It was always empty. Whoever folded this city never sat in it; he only sent a coat.', 'Somewhere past the seam, something very large is still folding. It knows your shape now.'];
  const S = {
    get open() { return cur; }, close,
    title() {
      const L = logoURL(); document.documentElement.style.setProperty('--logo-w', L.w); document.documentElement.style.setProperty('--logo-h', L.h); const m = api.meta, has = api.hasSave();
      open('title', `<div class="tbox"><i class="logo" role="img" aria-label="Spirit Domain" style="background-image:url(${L.url})"></i><p class="tag">The only light is the one you make.</p><div class="col">${has ? btn('cont', 'Continue', 'big') : btn('new', 'New game', 'big')}${has ? btn('new', 'New game') : ''}<div class="rowb">${btn('story', 'The story')}${btn('settings', 'Settings')}</div></div><p class="fine">${has ? `Level ${m.level} · Dimension ${m.zone}: ${zoneData(m.zone).name}${m.asc.rank ? ' · ascended ' + m.asc.rank : ''}` : 'Dimension 1: Ashfall Row'}</p></div><button class="qhelp" data-a="help" aria-label="How to play">?</button>`,
        { cont: () => api.cont(), new: () => (has ? S.confirm('Start again?', 'Your level, gear, coins and relics on this device will be gone for good.', 'Start again', () => api.fresh(), S.title) : api.fresh()), story: () => S.story(S.title), help: () => S.help(S.title), settings: () => S.settings(S.title) });
      { let n = 0; el.querySelector('.logo').addEventListener('click', () => { if (++n === 5) api.logo(); }); }
    },
    // The intro: four short lines, any key or tap moves on, Skip ends it.
    story(next, i = 0) {
      back = next; const n = STORY.length;
      open('story', `<div class="storyb"><p class="line" style="--n:${i}">${STORY[i]}</p><div class="dots">${STORY.map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</div><div class="rowb">${btn('skip', 'Skip')}${btn('next', i < n - 1 ? 'Next' : 'Begin', 'big')}</div></div>`, { skip: () => next(), next: () => (i < n - 1 ? S.story(next, i + 1) : next()) });
      el.onclick = (e) => { if (!e.target.closest('button') && performance.now() - openAt > 250) (i < n - 1 ? S.story(next, i + 1) : next()); };
    },
    mount(name, fn, keyFn) { cur = name; openAt = performance.now(); el.className = 'on ' + name; el.onclick = null; el.innerHTML = ''; custom = keyFn || null; fn(el); },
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
      open('pause', `<div class="panel wide"><h2>Paused</h2><div class="cols"><div class="col">${btn('resume', 'Resume', 'big')}${btn('gear', 'Gear')}${btn('skills', 'Skills')}${btn('codex', 'Codex')}${btn('quests', 'Quests')}${btn('help', 'How to play')}${btn('settings', 'Settings')}${btn('quit', 'Abandon run')}</div><div class="info"><ul class="stats">${row('Damage', st.power.toFixed(1))}${row('Attack speed', st.atkSpeed.toFixed(2))}${row('Critical', Math.round(st.crit * 100) + '%')}${row('Armour', Math.round(st.armour))}${row('Speed', st.speed.toFixed(1))}${row('Kills', s.kills)}${row('Time', clock(s.time))}</ul><div class="blist">${B.length ? B.map((b) => { const d = BOONS[b.id], f = FAMILIES[d.fam]; return `<div class="bi" style="--t:#${d.need ? f.color : TIER_COLOR[b.tier]}">${icon(d.icon, f.color, 1.5)}<span><b>${d.name}</b>${d.text(d.v[b.tier ?? 3])}</span></div>`; }).join('') : '<p>No boons yet. Level up and the light will offer.</p>'}</div></div></div></div>`,
        { resume: () => api.resume(), gear: () => { close(); api.gear(); }, help: () => S.help(S.pause), settings: () => S.settings(S.pause), skills: () => S.skills(S.pause), codex: () => api.codex(S.pause), quests: () => api.quests(S.pause), quit: () => S.confirm('Abandon this run?', 'You keep your level, coins and gear. The boons go out with the light.', 'Abandon', () => api.quit(), S.pause) });
    },
    confirm(t, p, yes, fn, prev) { open('confirm', `<div class="panel"><h2>${t}</h2><p>${p}</p><div class="rowb">${btn('no', 'Back')}${btn('yes', yes, 'hot')}</div></div>`, { no: () => prev(), yes: fn }); back = prev; },
    help(prev) {
      back = prev; const t = touch(), k = (a, b) => `<li>${a.split('|').map((x) => `<kbd>${x}</kbd>`).join(' ')}<span>${b}</span></li>`;
      open('help', `<div class="panel wide"><h2>How to play</h2><div class="cols"><ul class="keys">${t ? `${k('Stick', 'Move')}${k('Sword', 'Attack. Hold it. Aim is automatic')}${k('Arrows', 'Dash. Nothing can touch you during it')}${k('Orb', 'Expand, when it glows')}${k('Icons', 'Your two skills')}${k('Bag', 'Gear and stats')}${k('Tap it', 'Examine something odd, up close')}` : `${k('WASD|Arrows', 'Move')}${k('Space|Click', 'Attack. Hold it. The mouse aims; Space aims for you')}${k('Shift|Right click', 'Dash. Nothing can touch you during it')}${k('E', 'Expand, when the orb glows')}${k('Q|R', 'Your two skills')}${k('I|Tab', 'Gear and stats')}${k('F|Click it', 'Examine something odd, up close')}${k('Esc', 'Pause')}`}</ul>
        <div class="tips"><p>Kills drop <b class="g">spirit</b>. Fill the orb, then <b class="g">expand</b> to push the dark back.</p><p>Six expansions claim the street. Then its owner turns up.</p><p>Inside your light you heal and hit harder. Out in the <b class="v">Murk</b> they drop more, but <b class="v">Dread</b> builds, and at full it eats you.</p><p><b class="r">Red on the ground</b> is about to hurt. Step out or dash through.</p><p>Wait too long and the dark leans in.</p></div></div><div class="foes">${[['Anomaly', 'lurches, then lunges'], ['Swift Anomaly', 'never walks, arrives'], ['Brute Anomaly', 'slow, then a crater'], ['The Lodger', 'moves when you look away'], ['Stoker', 'throws embers, backwards'], ['Floorplan', 'one square at a time']].map(([n, d]) => `<span><b>${n}</b> ${d}</span>`).join('')}</div><div class="rowb">${btn('ok', 'Back', 'big')}</div></div>`, { ok: () => prev() });
    },
    settings(prev) {
      back = prev; const s = api.settings, tog = (k, n) => `<li><span>${n}</span><button class="tg ${s[k] ? 'on' : ''}" data-a="tog" data-k="${k}">${s[k] ? 'On' : 'Off'}</button></li>`, sl = (k, n) => `<li><span>${n}</span><input type="range" min="0" max="100" value="${Math.round(s[k] * 100)}" data-k="${k}" aria-label="${n}"></li>`;
      open('settings', `<div class="panel"><h2>Settings</h2><ul class="set">${tog('swap', 'Swap sides (touch)')}${tog('numbers', 'Damage numbers')}<li><span>Quality</span><span class="seg">${['auto', 'high', 'med', 'low'].map((q) => `<button data-a="q" data-q="${q}" class="${s.quality === q ? 'on' : ''}">${q}</button>`).join('')}</span></li>${sl('shake', 'Screen shake')}${sl('dark', 'Let the dark in')}${tog('mute', 'Mute all sound')}${sl('music', 'Music')}${sl('sfx', 'Sound')}</ul><div class="rowb">${btn('ok', 'Back', 'big')}</div></div>`,
        { ok: () => prev(), tog: (b) => { api.set(b.dataset.k, !s[b.dataset.k]); S.settings(prev); }, q: (b) => { api.set('quality', b.dataset.q); S.settings(prev); } });
      el.querySelectorAll('input[type=range]').forEach((i) => i.addEventListener('input', () => api.set(i.dataset.k, i.value / 100)));
    },
    skills(prev) {
      back = prev; const w = api.meta.skills;
      open('skills', `<div class="panel"><h2>Skills</h2><p class="fine">Wear two. Tap one to swap it in for the older.</p><div class="sks">${[...STARTER_SKILLS, ...(api.meta.secretSkills || [])].map((id) => { const k = SKILLS[id], i = w.indexOf(id); return `<button class="sk ${i >= 0 ? 'on' : ''}" data-a="sk" data-id="${id}">${icon(k.icon, 'ffe9a0', 2.5)}<span><b>${k.name}</b>${k.text} <em>${k.cd}s</em></span>${i >= 0 ? `<kbd>${touch() ? i + 1 : 'QR'[i]}</kbd>` : ''}</button>`; }).join('')}</div><div class="rowb">${btn('ok', 'Done', 'big')}</div></div>`, { ok: () => prev(), sk: (b) => { const id = b.dataset.id; if (w.includes(id)) api.wear([w[1], w[0]]); else api.wear([w[1], id]); S.skills(prev); } });
    },
    dead() {
      const s = api.sim().state, m = api.meta;
      open('dead', `<div class="panel end"><h1 class="r">The light went out</h1><p>Taken by ${who(s.run.cause)}, ${s.stage ? `with ${s.stage} of 6 claimed` : 'before the first expansion'}.</p>${S.tally(s)}${S.lootRow(s.run.loot)}<div class="col">${m.anchors > 0 ? btn('anchor', `${icon('lamp', 'ffe27a', 1)} Use a Soul Anchor <b>${m.anchors}</b>`, 'big') + '<p class="fine">Wake at the start of this dimension with the boons you brought into it.</p>' : ''}${btn('sanctum', 'Back to the Sanctum', m.anchors > 0 ? '' : 'big')}</div><p class="fine">You keep your level, coins and gear.${m.anchors > 0 ? '' : ' The Shop sells Soul Anchors.'}</p></div>`, { anchor: () => api.after(true), sanctum: () => api.after(false) });
    },
    lootRow: (L) => (L && L.length ? `<div class="lootrow"><em>Found</em>${L.map((it) => itemIcon(it)).join('')}</div>` : ''),
    tally: (s) => { const top = Object.entries(s.run.kills).sort((a, b) => b[1] - a[1]).slice(0, 3); return `<ul class="stats two"><li><span>Time</span><b>${clock(s.time)}</b></li><li><span>Level</span><b>${s.player.level}</b></li><li><span>Purified</span><b>${s.kills}</b></li><li><span>Coins</span><b>${s.run.coins}</b></li><li><span>Boons</span><b>${s.run.boons.length}</b></li><li><span>Most</span><b>${top[0] ? FOES[top[0][0]]?.name || '-' : '-'}</b></li></ul>`; },
    // Dimension complete: relic choice (first clear), then rewards, then the Sanctum.
    // The true end: the fold loosens. Lines, then the usual relic and rewards.
    outro(res, next, i = 0) {
      const L = OUTRO, n = L.length, f = res.final;
      open('story', `<div class="storyb outro"><p class="line" style="--n:${i}">${L[i]}</p>${i === n - 1 ? `<p class="tag g">${f.first ? `Title earned: <b>${f.title}</b>` : `Cleared ${f.clears} times`}</p><p class="fine">Endless is open: the Folded Door in the Sanctum.</p>` : ''}<div class="dots">${L.map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</div><div class="rowb">${btn('skip', 'Skip')}${btn('next', i < n - 1 ? 'Next' : 'Go on', 'big')}</div></div>`,
        { skip: () => next(), next: () => (i < n - 1 ? S.outro(res, next, i + 1) : next()) });
      el.onclick = (e) => { if (!e.target.closest('button') && performance.now() - openAt > 250) (i < n - 1 ? S.outro(res, next, i + 1) : next()); };
    },
    complete(res) {
      if (res.final && !res.outroSeen) return S.outro(res, () => S.complete({ ...res, outroSeen: true }));
      if (!res.relics.length) return S.rewards(res);
      open('relic', `<div class="bbox"><h2>${res.name} is yours</h2><p class="tag">Something was left at the Anchor. Take one.</p><div class="cards">${res.relics.map((id, i) => { const r = RELICS[id]; return `<button class="card relicc" data-a="take" data-k="${id}" style="--c:#ffd86c;--d:#6c4c20;--t:#ffd86c;--n:${i}"><span class="top"><em>${r.zone === res.zone ? 'Of this fold' : 'Relic'}</em></span><span class="gem">${icon(r.icon, 'ffd86c', 4)}</span><span class="bd"><b>${r.name}</b><span class="tx">${r.text}</span></span><kbd>${i + 1}</kbd></button>`; }).join('')}</div><p class="fine">Relics are permanent. The others wait in their own dimensions.</p></div>`,
        { take: (b) => { api.relic(b.dataset.k); S.rewards(res); } });
    },
    rewards(res) {
      const s = api.sim().state, m = api.meta;
      open('won', `<div class="panel end"><h1 class="g">${res.name} is yours</h1><p>The shutters go up. Somebody is behind them now.</p>${S.tally(s)}${S.lootRow(res.loot)}${m.relics.length ? `<p class="fine">Relics: ${m.relics.map((id) => RELICS[id].name).join(', ')}</p>` : ''}<div class="col">${btn('sanctum', 'To the Sanctum', 'big')}</div><p class="fine">${zoneData(m.zone).id !== res.zone ? `Next: ${zoneData(m.zone).name}.` : 'The next fold has not opened yet. Walk the Row again, stronger.'}</p></div>`, { sanctum: () => api.toSanctum() });
    },
    key(e) {
      if (!cur) return false;
      if (custom) return custom(e);
      if (cur === 'story' && (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowRight')) { el.querySelector('[data-a=next]')?.click(); return true; }
      if (cur === 'relic') { const i = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code); if (i >= 0) el.querySelectorAll('[data-a=take]')[i]?.click(); return true; }
      if (cur === 'boons') { if (performance.now() - openAt < 350) return true; const i = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code); if (i >= 0) api.pick(i); else if (e.code === 'KeyR') api.reroll(); return true; }
      if (e.code === 'Escape') { if (cur === 'pause') api.resume(); else if (back && ['help', 'settings', 'skills', 'confirm', 'story'].includes(cur)) back(); return true; }
      if (e.code === 'Enter' && cur === 'title' && document.activeElement?.tagName !== 'BUTTON') { (api.hasSave() ? api.cont : api.fresh)(); return true; }
      return true;
    },
  };
  return S;
}

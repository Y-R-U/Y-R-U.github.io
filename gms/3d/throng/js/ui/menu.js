import { h, esc, num, UI_ICON, MODE_ICON, EV_ICON } from './kit.js';
import { LEAGUES, badgeSvg } from '../meta/leagues.js';
import { rankOf } from '../meta/ladder.js';
import { xpToNext } from '../meta/economy.js';
import { challengeState, loginState } from '../meta/daily.js';
import { GLOBE } from './online.js';
import { CONFIG } from '../config.js';
import { liveEvents, featuredMode, EVENTS, fmtCountdown, matchEvents } from '../meta/events.js';
import { fmtLength } from '../sim/sim.js';
import { seasonAt } from '../meta/season.js';
import { abilityPicker } from './ability.js';

const sv = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export const WORLD_PICK = [
  ['mix', 'Mix', sv('<path d="M3 7h3.5c2 0 3.2 1 4.3 2.6l2.4 3.8c1 1.6 2.3 2.6 4.3 2.6H19M3 17h3.5c1.4 0 2.4-.5 3.2-1.4M13.3 8.4c.8-.9 1.8-1.4 3.2-1.4H19" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M18 3.5 21.5 7 18 10.5zM18 13.5l3.5 3.5-3.5 3.5z"/>')],
  ['city', 'City', sv('<path d="M3 21V9l5-3v15zm6 0V3h7v18zm8 0v-9h4v9zM11 6h1.5v1.5H11zm2.5 0H15v1.5h-1.5zM11 10h1.5v1.5H11zm2.5 0H15v1.5h-1.5zM11 14h1.5v1.5H11zm2.5 0H15v1.5h-1.5z" fill-rule="evenodd"/>')],
  ['reef', 'Reef', sv('<path d="M2 12c3-4.5 8-6 12.5-4 1.6.7 3 1.9 4 3.2L22 8v8l-3.5-3.2c-1 1.3-2.4 2.5-4 3.2C10 18 5 16.5 2 12zm6.5-1.2a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4z" fill-rule="evenodd"/>')],
  ['plains', 'Dino', sv('<path d="M20.5 4c-1.6 0-2.6.9-3.1 2.2L16 10c-1.5-.6-3.5-.8-5.5-.5C7 10 4.5 12 2 15.5c2.5-1 4.5-1.4 6.3-1.2L7 20h2l1.6-5.2c.8.1 1.6.2 2.4.1L14 20h2l-.6-5.8c1.6-.8 2.6-2.2 3.1-3.9l.8-3.2H22l.5-1.6c-.4-.9-1.1-1.5-2-1.5z"/>')],
];

export function createMenu({ root, app, onPlay, onPractice, open }) {
  const el = h(`<section class="screen menu hidden">
    <div class="m-top">
      <button type="button" class="m-profile" data-open="profile" aria-label="Profile and stats">
        <span class="m-lg"></span>
        <span class="m-who"><b class="m-name"></b><span class="m-lvl"><i class="m-lvl-n"></i><span class="m-xp"><i></i></span></span></span>
      </button>
      <button type="button" class="m-coins pill-btn" data-open="locker" aria-label="Coins">${UI_ICON.coin}<b></b></button>
    </div>
    <button type="button" class="m-rank" data-open="ladder"><span class="m-rank-l"></span><span class="m-rank-r"></span><span class="m-rank-n"></span></button>
    <div class="m-mid">
      <h1 class="logo"><span>THRONG</span></h1>
      <p class="tagline">Gather the biggest crowd in the city</p>
      <div class="m-world" role="radiogroup" aria-label="World">${WORLD_PICK.map(([k, l, ico]) => `<button type="button" role="radio" data-world="${k}">${ico}<span>${l}</span></button>`).join('')}</div>
      <div class="m-modes" role="radiogroup" aria-label="Game mode">${CONFIG.MODE_ORDER.map((m) => `<button type="button" role="radio" data-mode="${m}">${MODE_ICON[m]}<span>${esc(CONFIG.MODES[m].short)}</span><i class="m-feat hidden">×1.5</i></button>`).join('')}<button type="button" class="m-info" data-open="modeinfo" aria-label="About this mode">i</button></div>
      <div class="m-abil hidden"></div>
      <div class="m-play-row"><button type="button" class="btn btn-primary play">PLAY</button>
        <button type="button" class="btn btn-online m-online hidden" data-open="online">${GLOBE}<span>ONLINE</span></button></div>
      <button type="button" class="m-practice">Practice <small>· offline, no rating</small></button>
    </div>
    <button type="button" class="m-event hidden" data-open="events"><span class="me-ico"></span><span class="me-t"></span><span class="me-c"></span></button>
    <button type="button" class="m-season hidden" data-open="profile"></button>
    <button type="button" class="m-daily" data-open="daily"><span class="md-ico">${UI_ICON.star}</span><span class="md-t"></span><span class="md-p"></span></button>
    <nav class="m-nav">
      <button type="button" data-open="locker">${UI_ICON.locker}<span>Locker</span></button>
      <button type="button" data-open="ladder">${UI_ICON.ladder}<span>Ladder</span></button>
      <button type="button" data-open="daily">${UI_ICON.daily}<span>Daily</span><i class="dot hidden"></i></button>
      <button type="button" data-open="events">${EV_ICON}<span>Events</span><i class="dot ev-dot hidden"></i></button>
      <button type="button" data-open="settings">${UI_ICON.gear}<span>Settings</span></button>
    </nav>
  </section>`);
  root.appendChild(el);
  const $ = (s) => el.querySelector(s);
  el.querySelectorAll('[data-open]').forEach((b) => b.addEventListener('click', () => { app.audio.ui(); open(b.dataset.open); }));
  $('.play').addEventListener('click', () => { app.audio.ui(); onPlay(); });
  $('.m-practice').addEventListener('click', () => { app.audio.ui(); onPractice(); });
  el.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => { app.audio.ui(); app.setMode(b.dataset.mode); }));
  el.querySelectorAll('.m-world [data-world]').forEach((b) => b.addEventListener('click', () => { app.audio.ui(); app.setWorld(b.dataset.world); }));
  // The account layer's sign-in pill hangs off the avatar, over the coins: step aside while it shows.
  let pestObs = null;
  function watchPester() {
    const sr = document.getElementById('br8t-account')?.shadowRoot;
    if (!sr || pestObs) return;
    const upd = () => el.classList.toggle('pestered', !!sr.querySelector('.pester:not(.out)'));
    pestObs = new MutationObserver(upd);
    pestObs.observe(sr, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    upd();
  }
  const abPick = abilityPicker({ app, get: () => app.ability, set: (k) => app.setAbility(k) });
  $('.m-abil').appendChild(abPick.el);
  $('.m-season').addEventListener('click', () => { if (app.seasonReport) { app.seasonReport.seen = true; } });
  let evTimer = 0;
  function tickEvent() {
    const live = liveEvents().filter((w) => w.id !== 'motd');
    const b = $('.m-event');
    if (!live.length) { b.classList.add('hidden'); return; }
    const w = live[0], d = EVENTS[w.id];
    b.classList.remove('hidden');
    b.style.setProperty('--c', d.color);
    $('.me-ico').textContent = d.icon;
    $('.me-t').textContent = (live.length > 1 ? `${d.short} +${live.length - 1}` : d.name) + ' · LIVE';
    $('.me-c').textContent = 'ends in ' + fmtCountdown(w.end - Date.now());
  }

  function refresh() {
    const s = app.save, lg = LEAGUES[s.league];
    $('.m-lg').innerHTML = badgeSvg(lg, 40);
    $('.m-name').textContent = app.playerName();
    $('.m-lvl-n').textContent = 'Lv ' + s.level;
    $('.m-xp i').style.width = (100 * s.xp / xpToNext(s.level)).toFixed(1) + '%';
    $('.m-coins b').textContent = num(s.coins);
    $('.m-rank-l').innerHTML = badgeSvg(lg, 20) + `<b style="color:${lg.color}">${esc(lg.name.toUpperCase())}</b>`;
    $('.m-rank-r').textContent = num(s.rating) + ' pts';
    $('.m-rank-n').textContent = '#' + num(rankOf(s.rating));
    const c = challengeState(s), login = loginState(s);
    // An unclaimed login reward is easy to miss behind a nav dot: the daily strip offers it first.
    if (login.canClaim) {
      $('.md-t').textContent = `Daily reward ready · day ${login.day + 1}`;
      $('.md-p').innerHTML = `<span class="md-c">${UI_ICON.coin}${login.rewards[login.day]}</span> CLAIM`;
    } else {
      $('.md-t').textContent = c.ch.text;
      $('.md-p').innerHTML = c.done ? `${UI_ICON.check}` : `${num(c.progress)}/${num(c.ch.target)} <span class="md-c">${UI_ICON.coin}${c.ch.coins}</span>`;
    }
    $('.m-daily').classList.toggle('done', c.done && !login.canClaim);
    $('.m-daily').classList.toggle('claim', login.canClaim);
    $('.m-nav .dot').classList.toggle('hidden', !login.canClaim);
    $('.m-online').classList.toggle('hidden', !(app.net && app.net.visible));
    const feat = featuredMode(Date.now());
    el.querySelectorAll('[data-mode]').forEach((b) => {
      const on = b.dataset.mode === app.mode;
      b.classList.toggle('on', on); b.setAttribute('aria-checked', on ? 'true' : 'false');
      b.querySelector('.m-feat').classList.toggle('hidden', b.dataset.mode !== feat);
    });
    el.querySelectorAll('.m-world [data-world]').forEach((b) => {
      const on = b.dataset.world === app.world;
      b.classList.toggle('on', on); b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    $('.m-abil').classList.toggle('hidden', app.mode !== 'wild');
    abPick.refresh();
    const evLen = matchEvents(Date.now(), app.mode).len;
    $('.play').innerHTML = esc(app.mode === 'classic' ? 'PLAY' : 'PLAY ' + CONFIG.MODES[app.mode].short.toUpperCase()) + (evLen ? `<small class="play-len">${fmtLength(evLen)}</small>` : '');
    const sa = seasonAt();
    $('.m-rank-n').textContent = '#' + num(rankOf(s.rating)) + ` · S${sa.n} · ${sa.daysLeft}d`;
    const rep = app.seasonReport;
    const sb = $('.m-season');
    sb.classList.toggle('hidden', !rep || !!rep.seen);
    if (rep && !rep.seen) sb.innerHTML = `${UI_ICON.star}<span><b>Season ${rep.to} has started.</b> ${rep.played ? `Season ${rep.from}: peak ${esc(LEAGUES[rep.peak].name)}, +${num(rep.coins)} coins and a trophy.` : ''} Rating eased ${num(rep.before)} → ${num(rep.after)}.</span>`;
    tickEvent();
    watchPester();
  }

  return {
    el, refresh,
    show() { refresh(); el.classList.remove('hidden'); clearInterval(evTimer); evTimer = setInterval(tickEvent, 1000); },
    hide() { el.classList.add('hidden'); clearInterval(evTimer); },
  };
}

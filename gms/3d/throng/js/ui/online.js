// Online UI: the Online sheet (quick match / create / join by code), the room lobby, and the Online
// leaderboard tab. All in-game DOM, nothing blocks: every sheet closes with the X, the backdrop or Escape.
import { h, esc, hex, num, UI_ICON, MODE_ICON } from './kit.js';
import { ICON } from './hud.js';
import { CONFIG } from '../config.js';
import { quickMode } from '../net/online.js';
import { fmtLength } from '../sim/sim.js';
import { abilityPicker } from './ability.js';

export const GLOBE = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M2.5 12h19M12 2.5c3 3 3 16 0 19M12 2.5c-3 3-3 16 0 19" fill="none" stroke="currentColor" stroke-width="2"/></svg>';

const STATUS = {
  idle: ['', 'Not connected'],
  connecting: ['wait', 'Connecting…'],
  reconnecting: ['wait', 'Reconnecting…'],
  online: ['ok', 'Online'],
  unavailable: ['bad', 'Online play is not available right now. Play still works: it is against the ladder.'],
  old: ['bad', 'THRONG was updated. Reload the page to play online.'],
  replaced: ['bad', 'You opened online play in another tab.'],
};

export function statusLine(net) {
  const [tone, text] = STATUS[net.status] || STATUS.idle;
  return `<div class="on-status" data-tone="${tone}"><i></i><span>${esc(text)}</span>${net.status === 'unavailable' ? '<button type="button" class="on-retry">Retry</button>' : ''}</div>`;
}

export function renderOnline(body, { app, close }) {
  const net = app.net;
  const code = net.pendingCode || '';
  body.innerHTML = `
    <div class="on-stat-wrap">${statusLine(net)}</div>
    <label class="name-field"><span>Your name</span>
      <input type="text" class="on-name" maxlength="14" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="Your name" value="${esc(app.save.name)}"></label>
    <button type="button" class="btn btn-primary on-quick">QUICK MATCH</button>
    <p class="on-hint">Real players from anywhere. Bots fill the empty spots, and a quick match starts within about 8 s.</p>
    <div class="on-row">
      <button type="button" class="btn btn-ghost on-create">CREATE ROOM</button>
      <div class="on-join"><input type="text" class="on-code" maxlength="6" placeholder="CODE" autocomplete="off" autocorrect="off" autocapitalize="characters" spellcheck="false" value="${esc(code)}"><button type="button" class="btn btn-ghost on-go">JOIN</button></div>
    </div>
    <p class="on-err hidden"></p>
    <p class="ld-note">Online matches are not rated on the ladder. Your best crowd and wins go on the Online leaderboard.</p>`;
  const $ = (s) => body.querySelector(s);
  const name = $('.on-name'), codeEl = $('.on-code'), err = $('.on-err');
  const commitName = () => { const v = name.value.trim().slice(0, 14); if (v !== app.save.name) { app.save.name = v; app.persist(); app.changed(); } };
  name.addEventListener('change', commitName);
  name.addEventListener('keydown', (e) => { if (e.key === 'Enter') name.blur(); });
  codeEl.addEventListener('input', () => { codeEl.value = codeEl.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); });
  codeEl.addEventListener('keydown', (e) => { if (e.key === 'Enter') $('.on-go').click(); });
  const busy = (on) => body.querySelectorAll('.btn').forEach((b) => { b.disabled = on; });
  const run = (p) => {
    commitName();
    err.classList.add('hidden');
    busy(true);
    app.audio.ui();
    p().then(() => close()).catch((e) => { busy(false); err.textContent = e.message || String(e); err.classList.remove('hidden'); });
  };
  $('.on-quick').addEventListener('click', () => run(() => net.quick()));
  $('.on-create').addEventListener('click', () => run(() => net.create()));
  $('.on-go').addEventListener('click', () => {
    const c = codeEl.value.trim();
    if (c.length < 5) { err.textContent = 'Type the 6-letter room code.'; err.classList.remove('hidden'); codeEl.focus(); return; }
    run(() => net.join(c));
  });
  const wire = () => { const r = body.querySelector('.on-retry'); if (r) r.addEventListener('click', () => net.connect(true)); };
  wire();
  net.sheetUpdate = () => { if (!body.isConnected) { net.sheetUpdate = null; return; } $('.on-stat-wrap').innerHTML = statusLine(net); wire(); };
  if (code && !app.save.name) requestAnimationFrame(() => name.focus());
  net.connect();
}

// The room lobby: who is in, who hosts, ready / start for private rooms, code + share link.
export function createRoomLobby({ root, app }) {
  const el = h(`<section class="screen olobby hidden">
    <div class="lb-card ol-card">
      <div class="ol-head"><span class="ol-ico">${GLOBE}</span><div><div class="ol-t"></div><div class="ol-sub"></div></div></div>
      <div class="ol-code hidden"><span>Room code</span><b></b>
        <div class="ol-share"><button type="button" class="btn btn-ghost ol-copy">Copy link</button><button type="button" class="btn btn-ghost ol-native hidden">Share</button></div>
        <input class="ol-link" readonly tabindex="-1"></div>
      <div class="ol-mode"><span class="olm-l">Mode</span><div class="m-modes olm-strip">${CONFIG.MODE_ORDER.map((m) => `<button type="button" data-mode="${m}">${MODE_ICON[m]}<span>${esc(CONFIG.MODES[m].short)}</span></button>`).join('')}</div><span class="olm-t"></span>
        <div class="seg oll-strip" role="radiogroup" aria-label="Match length">${CONFIG.MATCH.lengths.map((n) => `<button type="button" role="radio" data-len="${n}">${fmtLength(n)}</button>`).join('')}</div><span class="oll-t"></span></div>
      <div class="ol-abil hidden"><span class="olm-l">Your Wild ability</span></div>
      <ol class="lby-list ol-list"></ol>
      <p class="on-err hidden"></p>
      <div class="ol-btns">
        <button type="button" class="btn btn-ghost ol-ready hidden">READY</button>
        <button type="button" class="btn btn-primary ol-start hidden">START</button>
        <button type="button" class="btn btn-ghost ol-leave">LEAVE</button>
      </div>
    </div>
  </section>`);
  root.appendChild(el);
  const $ = (s) => el.querySelector(s);
  let room = null, got = 0, timer = 0, ready = false, lastList = '';
  const net = () => app.net;
  $('.ol-leave').addEventListener('click', () => { app.audio.ui(); net().leaveRoom(); });
  $('.ol-ready').addEventListener('click', () => { app.audio.ui(); ready = !ready; net().ready(ready); });
  $('.ol-start').addEventListener('click', () => {
    app.audio.ui();
    $('.ol-start').disabled = true;
    net().start().catch((e) => error(e.message)).finally(() => { $('.ol-start').disabled = false; });
  });
  let sentMode = '';
  const pushMode = (m) => { const o = app.net.client; sentMode = room.code + ':' + m; if (o) o.setMode(m); };
  el.querySelectorAll('.olm-strip [data-mode]').forEach((b) => b.addEventListener('click', () => { app.audio.ui(); net().roomMode = b.dataset.mode; pushMode(b.dataset.mode); render(); }));
  let sentLen = '';
  const pushLen = (n) => { const o = app.net.client; sentLen = room.code + ':' + n; if (o) o.setLength(n); };
  el.querySelectorAll('.oll-strip [data-len]').forEach((b) => b.addEventListener('click', () => { app.audio.ui(); net().roomLen = +b.dataset.len; pushLen(+b.dataset.len); render(); }));
  const abPick = abilityPicker({ app, get: () => app.ability, set: (k) => app.setAbility(k) });
  $('.ol-abil').appendChild(abPick.el);
  const link = () => net().shareLink(room.code);
  $('.ol-copy').addEventListener('click', async () => {
    const b = $('.ol-copy');
    try { await navigator.clipboard.writeText(link()); }
    catch { const i = $('.ol-link'); i.value = link(); i.select(); try { document.execCommand('copy'); } catch {} }
    b.textContent = 'Copied!';
    setTimeout(() => { b.textContent = 'Copy link'; }, 1600);
  });
  if (navigator.share) {
    $('.ol-native').classList.remove('hidden');
    $('.ol-native').addEventListener('click', () => {
      navigator.share({ title: 'THRONG', text: `Join my THRONG room: ${room.code}`, url: link() }).catch(() => {});
    });
  }

  function error(msg) { const e = $('.on-err'); e.textContent = msg || ''; e.classList.toggle('hidden', !msg); }

  function render() {
    if (!room) return;
    const you = net().you, me = room.members.find((m) => m.id === (you && you.id));
    const isHost = room.host === (you && you.id);
    const quick = room.quick;
    $('.ol-t').textContent = quick ? 'QUICK MATCH' : 'PRIVATE ROOM';
    let sub;
    if (room.state === 'playing') sub = me && me.crowd >= 0 ? 'Joining the match…' : 'A match is on. You are in the next one.';
    else if (quick) {
      const left = Math.max(0, Math.ceil((room.startAt - room.now - (performance.now() - got)) / 1000));
      sub = left > 0 ? `Starting in ${left} s… bots fill the empty spots` : 'Starting…';
    } else sub = isHost ? 'Share the code, then press Start. Bots fill the empty spots.' : 'Waiting for the host to start';
    $('.ol-sub').textContent = sub;
    const pick = !quick && isHost && room.state === 'lobby';
    const shown = !quick && CONFIG.MODES[room.mode] ? room.mode : '';
    // The server's copy of the pick wins (it survives a host change); the host pushes its own pick once per room.
    if (shown && !pick) net().roomMode = shown;
    if (pick && shown !== (net().roomMode || 'classic') && sentMode !== room.code + ':' + (net().roomMode || 'classic')) pushMode(net().roomMode || 'classic');
    $('.olm-strip').classList.toggle('hidden', !pick);
    const rm = net().roomMode || 'classic';
    el.querySelectorAll('.olm-strip [data-mode]').forEach((b) => b.classList.toggle('on', b.dataset.mode === rm));
    const olmT = pick ? esc(CONFIG.MODES[rm].blurb) : quick ? esc(`${CONFIG.MODES[quickMode()].name} (quick matches rotate every 10 min)`)
      : shown ? `<b class="olm-pick">${MODE_ICON[shown]}${esc(CONFIG.MODES[shown].name)}</b><br>${esc(CONFIG.MODES[shown].blurb)}` : 'The host picks the mode';
    if ($('.olm-t').innerHTML !== olmT) $('.olm-t').innerHTML = olmT;
    // Match length (D20): same pattern as the mode. Old servers send no len: guests then learn the clock at begin.
    const lens = CONFIG.MATCH.lengths, shownLen = !quick && lens.includes(room.len) ? room.len : 0;
    if (shownLen && !pick) net().roomLen = shownLen;
    const rl = lens.includes(net().roomLen) ? net().roomLen : lens[0];
    if (pick && shownLen !== rl && sentLen !== room.code + ':' + rl) pushLen(rl);
    const canLen = pick && app.net.client && app.net.client.has('len');
    $('.oll-strip').classList.toggle('hidden', !canLen);
    el.querySelectorAll('.oll-strip [data-len]').forEach((b) => { const on = +b.dataset.len === rl; b.classList.toggle('on', on); b.setAttribute('aria-checked', on ? 'true' : 'false'); });
    const lcs = (pick ? rm : shown) === 'lcs';
    // The picker shows once the room is known to be Wild (to guests only when the server can carry that mode).
    const wild = (pick ? rm : shown) === 'wild';
    if (wild === $('.ol-abil').classList.contains('hidden')) { $('.ol-abil').classList.toggle('hidden', !wild); if (wild) abPick.refresh(); }
    const ollT = quick ? '2:00 matches' : lcs ? 'Last Crowd Standing keeps its own clock (about 1:30)'
      : canLen ? (rl === lens[0] ? 'Match length · 2:00 matches go on the leaderboard' : `Match length · ${fmtLength(rl)} matches are not on the leaderboard`)
      : pick ? '2:00 matches' : shownLen ? `<b class="olm-pick">${fmtLength(shownLen)}</b> match${shownLen !== lens[0] ? ' · not on the leaderboard' : ''}` : '';
    if ($('.oll-t').innerHTML !== ollT) $('.oll-t').innerHTML = ollT;
    $('.ol-code').classList.toggle('hidden', quick);
    $('.ol-code b').textContent = room.code;
    $('.ol-link').value = quick ? '' : link();
    const humans = room.members.length, bots = Math.max(0, (room.max || 8) - humans);
    const html = room.members.map((m, i) => `<li class="slot in${m.id === (you && you.id) ? ' me' : ''}${m.online ? '' : ' off'}" style="--c:${hex(TEAM[i % TEAM.length])}">
        <span class="sl-flag">${m.host ? ICON.crown : ''}</span>
        <span class="sl-name">${esc(m.name)}${m.id === (you && you.id) ? ' <small>(you)</small>' : ''}${m.online ? '' : ' <small>· reconnecting</small>'}</span>
        <span class="ol-tag">${m.host ? 'HOST' : quick ? '' : m.ready ? `${UI_ICON.check}` : ''}</span></li>`).join('')
      + (bots ? `<li class="slot ol-bots"><span class="sl-flag"></span><span class="sl-name">+${bots} bot${bots > 1 ? 's' : ''} fill the city</span></li>` : '');
    if (html !== lastList) { lastList = html; $('.ol-list').innerHTML = html; }
    $('.ol-ready').classList.toggle('hidden', quick || isHost || room.state !== 'lobby');
    ready = !!(me && me.ready);
    $('.ol-ready').classList.toggle('on', ready);
    $('.ol-ready').innerHTML = ready ? `${UI_ICON.check} READY` : 'READY';
    const nReady = room.members.filter((m) => m.ready && !m.host).length, others = room.members.length - 1;
    $('.ol-start').classList.toggle('hidden', quick || !isHost || room.state !== 'lobby');
    $('.ol-start').textContent = others ? `START (${nReady}/${others} ready)` : 'START WITH BOTS';
  }

  return {
    show(r) {
      room = r; got = performance.now(); error(''); lastList = '';
      render();
      el.classList.remove('hidden'); void el.offsetWidth; el.classList.add('in');
      clearInterval(timer);
      timer = setInterval(render, 250);
    },
    update(r) { room = r; got = performance.now(); render(); },
    error,
    hide() { clearInterval(timer); el.classList.add('hidden'); el.classList.remove('in'); },
    get open() { return !el.classList.contains('hidden'); },
  };
}
const TEAM = [0x2f7bff, 0xff3a3a, 0xffbf1a, 0x9b4dff, 0x2fd14a, 0xff8320, 0xff58c0, 0x19d3e6];

// Ladder sheet, Online tab: daily / weekly / all-time boards from the server.
export function renderOnlineBoards(body, { app }) {
  const net = app.net;
  let period = net.boardPeriod || 'day', kind = net.boardKind || 'best', bmode = net.boardMode || 'all';
  body.innerHTML = `
    <div class="seg-row"><div class="seg ob-p">${[['day', 'Today'], ['week', 'This week'], ['all', 'All time']].map(([k, l]) => `<button type="button" data-p="${k}">${l}</button>`).join('')}</div>
      <div class="seg ob-k">${[['best', 'Best crowd'], ['wins', 'Wins']].map(([k, l]) => `<button type="button" data-k="${k}">${l}</button>`).join('')}</div></div>
    <div class="m-modes ob-m"><button type="button" data-bm="all"><span>All modes</span></button>${CONFIG.MODE_ORDER.filter((m) => m !== 'wild').map((m) => `<button type="button" data-bm="${m}" aria-label="${esc(CONFIG.MODES[m].name)}">${MODE_ICON[m]}<span>${esc(CONFIG.MODES[m].short)}</span></button>`).join('')}</div>
    <p class="ld-note ob-old hidden">This server has one board for every mode for now.</p>
    <ol class="ld-list ob-list"><li class="gap">Loading…</li></ol>
    <p class="ld-note">Real players only: the host's result, confirmed by another player in the match. Days and weeks start at 00:00 UTC.</p>`;
  const list = body.querySelector('.ob-list');
  async function load() {
    body.querySelectorAll('[data-p]').forEach((b) => b.classList.toggle('on', b.dataset.p === period));
    body.querySelectorAll('[data-k]').forEach((b) => b.classList.toggle('on', b.dataset.k === kind));
    body.querySelectorAll('[data-bm]').forEach((b) => b.classList.toggle('on', b.dataset.bm === bmode));
    net.boardPeriod = period; net.boardKind = kind; net.boardMode = bmode;
    list.innerHTML = '<li class="gap">Loading…</li>';
    try {
      const d = await net.boards(period, kind, bmode);
      if (!body.isConnected) return;
      body.querySelector('.ob-old').classList.toggle('hidden', !!d.mode || bmode === 'all');
      const mine = net.you && net.you.pid;
      const rows = d.rows.map((r) => `<li class="${r.pid === mine ? 'me' : ''}"><span class="ld-rk">${num(r.rank)}</span><span class="ld-n">${esc(r.name)}</span><span class="ld-r">${num(r.value)}</span></li>`);
      if (d.me && !d.rows.some((r) => r.pid === mine)) rows.push(`<li class="gap">⋯</li><li class="me"><span class="ld-rk">${num(d.me.rank)}</span><span class="ld-n">${esc(app.save.name || 'You')}</span><span class="ld-r">${num(d.me.value)}</span></li>`);
      list.innerHTML = rows.join('') || `<li class="gap">No ${kind === 'wins' ? 'wins' : 'results'}${bmode !== 'all' && CONFIG.MODES[bmode] ? ' in ' + esc(CONFIG.MODES[bmode].short) : ''} yet ${period === 'day' ? 'today' : period === 'week' ? 'this week' : ''}. Be the first.</li>`;
    } catch (e) {
      if (body.isConnected) list.innerHTML = '<li class="gap">The online leaderboard is not reachable right now.</li>';
    }
  }
  body.querySelectorAll('[data-p]').forEach((b) => b.addEventListener('click', () => { period = b.dataset.p; app.audio.ui(); load(); }));
  body.querySelectorAll('[data-k]').forEach((b) => b.addEventListener('click', () => { kind = b.dataset.k; app.audio.ui(); load(); }));
  body.querySelectorAll('[data-bm]').forEach((b) => b.addEventListener('click', () => { bmode = b.dataset.bm; app.audio.ui(); load(); }));
  load();
}

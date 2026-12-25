// Everything of the story that is drawn with HTML: subtitles, answers, eyelids, cards before the game, and its rows in the settings.
const make = (tag, id, html = '', to = null) => { const e = document.createElement(tag); if (id) e.id = id; if (tag === 'button') e.type = 'button'; e.innerHTML = html; to?.append(e); return e; };
import { audio } from '../audio/index.js';
const KEY = 'ward.story.prefs', SPEEDS = { slow: { cps: 11, gap: 1.0 }, normal: { cps: 16, gap: 0.45 }, fast: { cps: 24, gap: 0.15 }, tap: { cps: 0, gap: 0 } };
export function readPrefs() { let p = {}; try { p = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* nothing kept */ } return { speed: SPEEDS[p.speed] ? p.speed : 'normal' }; }
const keep = p => { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* not kept */ } };
// A press is a press on the way up, inside the button; the browser's own click is late and may land on what came after.
export function press(b, f) { let id = null; b.addEventListener('pointerdown', e => { id = e.pointerId; b.classList.add('down'); }); const off = () => { id = null; b.classList.remove('down'); }; b.addEventListener('pointercancel', off); b.addEventListener('pointerup', e => { if (e.pointerId !== id) return; off(); const r = b.getBoundingClientRect(); if (e.clientX > r.left - 8 && e.clientX < r.right + 8 && e.clientY > r.top - 8 && e.clientY < r.bottom + 8) f(e); }); b.addEventListener('click', e => { if (e.detail === 0) f(e); }); b.addEventListener('touchend', e => { if (e.cancelable) e.preventDefault(); }, { passive: false }); b.addEventListener('contextmenu', e => e.preventDefault()); }

export function createStoryUi({ hud, prefs, on }) {
  const root = document.documentElement, lids = make('div', 'lids', '<i></i><i></i>'), white = make('div', 'glare'); hud.before(white, lids);
  const box = make('div', 'story', '', hud), said = make('div', 'said', '<b></b><p></p><i class="more"></i>', box), answers = make('div', 'answers', '', box), skip = make('button', 'bSkip', 'Skip', box), title = make('div', 'title', '<h1>Ward</h1>', box); said.setAttribute('role', 'log'); said.setAttribute('aria-live', 'polite');
  const name = said.firstElementChild, text = name.nextElementSibling; said.hidden = answers.hidden = skip.hidden = title.hidden = true; press(skip, () => on.skip()); press(said, () => on.tap(true));
  let open = 1, side = 0;
  const ui = {
    get speed() { return SPEEDS[prefs.speed]; },
    held(v) { root.classList.toggle('scene', v); }, telling(v) { root.classList.toggle('telling', v); skip.hidden = !v; if (!v) { ui.say(null); ui.teach(''); } },
    say(who, line, colour) { said.hidden = !who; if (!who) { on.said?.(0); return; } name.textContent = who; name.style.color = colour; text.textContent = line; said.classList.remove('in'); void said.offsetWidth; said.classList.add('in'); on.said?.(root.classList.contains('scene') ? 0 : said.getBoundingClientRect().bottom); side = 0; name.dataset.side = ''; },
    // -1 or 1 while the speaker is out of the picture on that side
    from(s) { if (s !== side) { side = s; name.dataset.side = s < 0 ? 'l' : s > 0 ? 'r' : ''; } },
    waiting(v) { said.classList.toggle('wait', v); },
    ask(list, pick) { answers.innerHTML = ''; answers.hidden = !list; root.classList.toggle('asking', !!list); if (!list) return; list.forEach((o, i) => { const b = make('button', '', '', answers); b.textContent = o.text; if (o.quiet) b.className = 'quiet'; b.dataset.i = i; press(b, () => pick(i)); }); },
    lids(k) { if (k === open) return; open = k; lids.hidden = k >= 1; const s = `translateY(${(k * 66).toFixed(2)}vh)`; lids.firstChild.style.transform = `translateY(${(-k * 66).toFixed(2)}vh)`; lids.lastChild.style.transform = s; },
    haze(k) { white.style.opacity = k; white.hidden = k <= 0.01; },
    // which control the guide is talking about: look, stick, hit, spell, or '' for all of them; only what has been taught is on screen
    teach(what, known = null) { root.dataset.teach = what; if (known !== null) root.dataset.known = known; else if (!what) delete root.dataset.known; },
    async title() { title.hidden = false; void title.offsetWidth; title.classList.add('on'); await new Promise(r => setTimeout(r, 3600)); title.classList.remove('on'); setTimeout(() => { title.hidden = true; }, 1600); },
    // a card in front of everything; resolves with the value of the button pressed
    card(html, buttons) { return new Promise(res => { const c = make('div', 'card', `<div class="card">${html}<div class="go"></div></div>`); c.id = 'storycard'; for (const [v, t, cls] of buttons) { const b = make('button', '', '', c.querySelector('.go')); b.textContent = t; b.dataset.v = v; if (cls) b.className = cls; press(b, () => { c.classList.add('off'); setTimeout(() => c.remove(), 350); res(v); }); } document.body.append(c); }); },
  };
  ui.haze(0); lids.hidden = true;

  // ---- settings
  const body = document.querySelector('#panelBody'), row = (label, cls, html) => { const r = make('div', '', `<span class="lab">${label}</span>${html}`, body); r.className = 'row ' + cls; return r; };
  const vol = make('div', '', '<label class="lab" for="r_voice">Voices<output></output></label><input type="range" id="r_voice" min="0" max="100" step="5">', body); vol.className = 'row tall'; vol.dataset.key = 'voices'; const inp = vol.querySelector('input'), o = vol.querySelector('output'), show = () => { inp.value = Math.round(audio.volume.voice * 100); o.textContent = audio.volume.voice ? `${inp.value}%` : 'Off'; }; inp.addEventListener('input', () => { audio.set('voice', +inp.value / 100); show(); }); show();
  const sp = row('Subtitles move on', 'tall', `<div class="seg" role="group">${[['slow', 'Slowly'], ['normal', 'Normal'], ['fast', 'Quickly'], ['tap', 'On tap']].map(([v, t]) => `<button type="button" data-v="${v}">${t}</button>`).join('')}</div>`), bs = [...sp.querySelectorAll('button')], mark = () => bs.forEach(b => b.setAttribute('aria-pressed', b.dataset.v === prefs.speed)); bs.forEach(b => b.addEventListener('click', () => { prefs.speed = b.dataset.v; mark(); keep(prefs); })); mark();
  const more = make('div', 'storyRow', '<button type="button" id="bReplay">Play the opening again</button><button type="button" id="bNew">New game</button><div id="newAsk" hidden><span>This erases your game: levels, places and everything you have mended.</span><button type="button" id="bErase">Erase and start again</button><button type="button" id="bKeep">Keep my game</button></div>', body), ask = more.querySelector('#newAsk'); more.className = 'row tall';
  more.querySelector('#bReplay').addEventListener('click', () => on.replay()); more.querySelector('#bNew').addEventListener('click', () => { ask.hidden = false; ask.scrollIntoView({ block: 'nearest' }); }); more.querySelector('#bKeep').addEventListener('click', () => { ask.hidden = true; }); more.querySelector('#bErase').addEventListener('click', () => on.erase()); document.querySelector('#bClose').addEventListener('click', () => { ask.hidden = true; });
  return ui;
}

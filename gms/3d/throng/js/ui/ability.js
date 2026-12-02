import { h, esc } from './kit.js';
import { CONFIG } from '../config.js';

// Wild mode (D22): the three abilities' look and words, and the one-tap picker used on the menu and in a room lobby.
export const ABILITY_ICON = {
  dash: '<svg viewBox="0 0 24 24"><path d="M14.5 1.5L5 13.5h6l-1.5 9 9.5-12.5h-6z"/></svg>',
  ink: '<svg viewBox="0 0 24 24"><path d="M12 2.5c2.6 4.4 6.5 7.6 6.5 11.8a6.5 6.5 0 01-13 0C5.5 10.1 9.4 6.9 12 2.5z"/><circle cx="4" cy="6" r="1.7"/><circle cx="20.3" cy="5.2" r="1.3"/></svg>',
  lure: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.2"/><path d="M12 1.5v5.2l-2.2-2.1M12 22.5v-5.2l2.2 2.1M1.5 12h5.2l-2.1 2.2M22.5 12h-5.2l2.1-2.2" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};
export const ABILITY_COLOR = { dash: '#5cc8ff', ink: '#b37bff', lure: '#ffaf3a' };
const A = () => CONFIG.MODES.wild.abilities;
export const ABILITY_TEXT = {
  dash: { name: 'Dash', line: () => `Speed burst for ${A().dash.dur} s, and you absorb smaller crowds faster. Catch a crowd, or get away.` },
  ink: { name: 'Ink', line: () => `For ${A().ink.dur} s nobody can take your people, and any crowd you touch loses people to you, even a bigger one. Safe for ${A().ink.grace} s after.` },
  lure: { name: 'Lure', line: () => `For ${A().lure.dur} s loose people come from much further away, and every crowd near you, any size, loses a few to you.` },
};
export const ABILITIES = ['dash', 'ink', 'lure'];
export const abilityName = (k) => (ABILITY_TEXT[k] ? ABILITY_TEXT[k].name : '');
export const abilityTiming = () => {
  const a = A().dash, [lo, hi] = CONFIG.MODES.wild.firstSpread;
  return `Fires by itself ${lo}–${hi} s after kick-off (every crowd's is different), then every ${a.cd} s.`;
};

// get(): the current pick; set(k): store it. Returns { el, refresh }.
export function abilityPicker({ app, get, set }) {
  const el = h(`<div class="ab-pick">
    <div class="ab-row" role="radiogroup" aria-label="Wild ability">${ABILITIES.map((k) => `<button type="button" role="radio" data-ab="${k}" style="--ac:${ABILITY_COLOR[k]}"><i>${ABILITY_ICON[k]}</i><span>${esc(ABILITY_TEXT[k].name)}</span></button>`).join('')}</div>
    <p class="ab-line"></p>
  </div>`);
  const line = el.querySelector('.ab-line');
  function refresh() {
    const cur = ABILITIES.includes(get()) ? get() : 'dash';
    el.querySelectorAll('[data-ab]').forEach((b) => { const on = b.dataset.ab === cur; b.classList.toggle('on', on); b.setAttribute('aria-checked', on ? 'true' : 'false'); });
    const t = ABILITY_TEXT[cur].line();
    if (line.textContent !== t) line.textContent = t;
  }
  el.querySelectorAll('[data-ab]').forEach((b) => b.addEventListener('click', () => { app.audio.ui(); set(b.dataset.ab); refresh(); }));
  refresh();
  return { el, refresh };
}

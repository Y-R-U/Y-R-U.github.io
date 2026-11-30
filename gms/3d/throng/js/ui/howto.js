import { esc, MODE_ICON } from './kit.js';
import { CONFIG } from '../config.js';
import { fmtLength } from '../sim/sim.js';

const TIPS = {
  classic: ['Sweep up grey people early: every one counts.', 'Bigger crowds absorb smaller ones on contact.', 'Knocked out? You come back small after 3 s.', 'Moves your ladder rating.'],
  teams: ['Blue v Red, four crowds a side.', 'Touch a teammate for a merge boost: longer reach.', 'Gang up on the other side\'s biggest crowd.'],
  koth: ['Only the biggest crowd inside the crown zone scores.', 'The zone moves every 30 s: the HUD counts down the last few seconds.', 'A small crowd can still steal points while big ones fight.'],
  lcs: ['One knock-out and you\'re out for the match.', 'Head for the middle early: the circle closes four times.', 'Your place is the order crowds go out.', 'Moves your ladder rating.'],
  infection: ['One crowd is the green horde. Anyone it absorbs joins it.', 'Survivors score time alive plus size at the end.', 'If you\'re caught, you become horde: eat everyone.'],
};

export function renderModeInfo(body, { app, open }) {
  const m = app.mode, d = CONFIG.MODES[m];
  const len = d.duration || 120;
  body.innerHTML = `
    <div class="hm-head">${MODE_ICON[m]}<div><b>${esc(d.name)}</b><small>${fmtLength(len)} match · 8 crowds</small></div></div>
    <p class="hm-blurb">${esc(d.blurb)}</p>
    <ul class="hm-list">${(TIPS[m] || []).map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
    <button type="button" class="btn btn-ghost hm-all">How to play</button>`;
  body.querySelector('.hm-all').addEventListener('click', () => { app.audio.ui(); open('howto'); });
}

export function renderHowTo(body) {
  const fine = typeof matchMedia === 'function' && matchMedia('(hover: hover) and (pointer: fine)').matches;
  body.innerHTML = `
    <h3 class="sh-h">The goal</h3>
    <p class="hm-blurb">Gather the biggest crowd in the city before the clock runs out.</p>
    <h3 class="sh-h">Moving</h3>
    <ul class="hm-list">
      <li>${fine ? 'Point where you want to go, or drag, or use WASD / arrow keys.' : 'Drag anywhere on the screen: your crowd follows your thumb.'}</li>
      <li>Big crowds are slower. Small ones are quick.</li>
    </ul>
    <h3 class="sh-h">Growing</h3>
    <ul class="hm-list">
      <li>Walk through grey people to recruit them.</li>
      <li>Touch a smaller crowd to absorb it. A bigger one absorbs you.</li>
      <li>Being absorbed? Run: you can still escape before you're gone.</li>
    </ul>
    <h3 class="sh-h">Reading the screen</h3>
    <ul class="hm-list">
      <li>Every crowd shows its size. <b class="hm-up">▲ red</b> is bigger than you: run. <b class="hm-dn">▼ green</b> is smaller: chase.</li>
      <li>Arrows at the screen edge point to crowds just out of view.</li>
      <li>The crown marks the leader.</li>
    </ul>
    <h3 class="sh-h">Power-ups</h3>
    <ul class="hm-list hm-pu">
      <li><b>Speed</b> · move faster for a few seconds</li>
      <li><b>Magnet</b> · recruit from further away</li>
      <li><b>Double</b> · each recruit counts twice</li>
    </ul>
    <p class="ld-note">They fire as soon as you pick them up. The HUD shows how long is left.</p>
    <h3 class="sh-h">Modes</h3>
    <ul class="hm-modes">${CONFIG.MODE_ORDER.map((m) => `<li>${MODE_ICON[m]}<div><b>${esc(CONFIG.MODES[m].name)}</b><span>${esc(CONFIG.MODES[m].blurb)}</span></div></li>`).join('')}</ul>
    <p class="ld-note">Play is a ladder match. Practice is offline with no rating. Online lets you play with friends.</p>`;
}

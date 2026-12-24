// A growing say in when the world changes, by the level of Will (TUNE.ladder): read, hold, call, leave. One button, whose meaning follows the situation, and a small moon that fills as a change comes near.
//   will.has(step)      will.mode: what the button would do now, null | 'hold' | 'call' | 'leave'      will.press(true | false), will.tap()
import { TUNE } from './tuning.js';
const L = TUNE.ladder; export const STEPS = ['read', 'hold', 'call', 'leave'];
const SAY = { read: 'New: a small moon. The fuller, the sooner things change', hold: 'New button, on the other side: Not yet. Lean on it', call: 'New button, on the other side: Go over. Why wait to be asked', leave: 'New button: Go back. Leaving early is allowed' };
const PAGE = { read: ['A small moon', 'Fills up as a change gets near. Very punctual'], hold: ['Not yet', 'Hold it to put things off. They come back sooner, and they have been thinking about it'], call: ['Go over', 'Hold it to come over whenever it suits you. We are always in'], leave: ['Go back', 'Hold it to leave. Not while somebody is talking to you with their teeth'] };
const FEEL = { level: 1, text: 'You notice when a change is near', more: 'Your ears go first' }, SHUT = 'These pages refuse to open';
export const LABEL = { hold: 'Not yet', call: 'Go over', leave: 'Go back' };

export function createWill({ save, skills, episode, thin, player, fight, ui, story, sound, book, talking, waiting }) {
  const D = save.data, W = D.will ||= { got: Object.fromEntries(STEPS.filter(s => skills.level('will') >= L[s].level).map(s => [s, 1])), hold: 0, call: 0, quiet: 1 };
  let twin = null, mode = null, act = null, k = 0, gap = 2, chat = 0, moon = 0, shown = 0, show = 0, going = false;
  const has = s => !!W.got[s], calm = () => { const f = fight(); return !f.engaged && !f.down && f.calm > L.leave.calm; };
  // hands: they are full, which only matters for going
  const base = busy => !!twin && twin.open && !twin.switching && !going && !busy && !player.hold && episode.auto && thin.allowed;
  const may = (s, busy, hands) => base(busy) && (s === 'leave' ? twin.world === 'magic' && !episode.over && calm() : twin.world === 'real' && (s === 'hold' || !hands && chat <= 0 && !talking() && !waiting()));
  function wants(busy, hands) {
    if (has('leave') && may('leave', busy, hands)) return 'leave';
    if (has('hold') && D.clock >= W.hold && may('hold', busy, hands) && (episode.sensing || (episode.left ?? 1e9) < L.hold.from)) return 'hold';
    return has('call') && D.clock >= W.call && may('call', busy, hands) ? 'call' : null;
  }
  function letGo() { if (act === 'hold' && episode.keep(false)) { W.hold = D.clock + L.hold.cool; save.write(); } act = null; k = 0; }
  function go(to) { act = null; k = 0; going = true; episode.call(to, { reason: 'will' }).catch(() => false).then(() => { going = false; }); }
  // one at a time, over there, between scenes
  function news(dt) {
    if ((gap -= dt) > 0 || twin.world !== 'magic' || twin.switching || !fight().active || fight().down || story() || ui.waiting) return;
    if (W.quiet && book()) { delete W.quiet; if (STEPS.some(has)) book().news('will'); }
    const s = STEPS.find(q => !has(q) && skills.level('will') >= L[q].level); if (!s) return; W.got[s] = 1; gap = 8; if (s === 'read') show = 6; ui.note(SAY[s]); sound('unlock', { name: 'will' }); book()?.news('will');
  }
  const api = {
    has, get mode() { return mode; }, get acting() { return act; }, get k() { return k; }, get moon() { return shown > 0.05 ? moon : null; },
    // the hands are at it: nothing comes by itself meanwhile
    get busy() { return going || !!act && act !== 'hold'; },
    // how far the world gives way under the thumb
    get pull() { return act === 'hold' ? 0.16 : act ? 0.6 * k ** 1.4 : 0; },
    pages: () => [FEEL, ...STEPS.map(s => has(s) ? { level: L[s].level, text: PAGE[s][0], more: PAGE[s][1] } : { level: L[s].level, text: SHUT, stuck: true })],
    press(on) { if (!on) return letGo(); if (act || !mode) return false; if (mode === 'hold' && !episode.keep(true)) return false; act = mode; k = 0; sound('target'); return true; },
    // without a finger: at once, or for as long as it lasts
    tap() { if (mode === 'hold') return api.press(true); if (mode) go(mode === 'call' ? 'magic' : 'real'); },
    said(text = '') { chat = Math.max(chat, 2.6, 1.4 + text.length * 0.06); },
    enter(s) { twin = s.twin; act = mode = null; k = shown = 0; going = false; chat = 0; }, leave() { act = mode = twin = null; shown = 0; ui.will(null); },
    onSwitch(ev) { act = null; k = 0; if (ev.phase === 'end' && ev.to === 'real') W.call = D.clock + L.call.cool; },
    update(dt, busy, hands) {
      if (!twin) return; chat = Math.max(0, chat - dt); news(dt);
      if (act) { if (!may(act, busy, hands)) letGo(); else if (act === 'hold') { k = 1 - episode.kept / L.hold.most; if (k <= 0) { letGo(); try { navigator.vibrate?.(25); } catch { /* not here */ } } } else if ((k += dt / L[act].press) >= 1) go(act === 'call' ? 'magic' : 'real'); }
      mode = act || wants(busy, hands);
      const real = twin.world === 'real', left = has('read') && !twin.switching && !story() && thin.allowed ? episode.left : null, to = left === null ? 0 : Math.min(1, Math.max(0, 1 - left / L.read.far[real ? 0 : 1])), on = to > 0 || show > 0 && !twin.switching; show -= dt;
      moon += (to - moon) * (1 - Math.exp(-dt * (shown < 0.05 ? 60 : 3))); shown += ((on ? 1 : 0) - shown) * (1 - Math.exp(-dt * (twin.switching ? 12 : 2.5)));
      ui.will(mode || shown > 0.02 ? { mode, text: LABEL[mode], moon, shown, real, near: to > 0.85, k, first: !!mode && !W[mode + 'Met'] && !!(W[mode + 'Met'] = 1) } : null);
    },
  };
  return api;
}

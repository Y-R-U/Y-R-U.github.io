// A growing say in when the world changes (TUNE.ladder). The first two steps come from how often it has changed, the rest from the level of Will. One button, whose meaning follows the situation, and a small moon that fills as a change comes near.
//   will.has(step)      will.mode: what the button would do now, null | 'hold' | 'call' | 'leave'      will.press(true | false), will.tap()
import { TUNE } from './tuning.js';
import { staying } from './figures.js';
const L = TUNE.ladder; export const STEPS = ['read', 'stay', 'call', 'hold', 'sense', 'map', 'who', 'firm'];
const OLD = { read: 5, hold: 10, call: 14, leave: 18 };      // what a save from before the ladder had earned
const SAY = { near: 'New: you will feel the next one coming. Your ears go first', read: 'New: a small moon. The fuller, the sooner things change', stay: 'New: you may stay longer now, and there is a button for going back', hold: 'New button, on the other side: Not yet. Lean on it', call: 'New button, on the other side: Go over. Why wait to be asked',
  sense: 'New: a small arrow, now and then. It means well', map: 'New: a small map. It draws itself', who: 'New: the map has learnt to count teeth', firm: 'New: Not yet holds twice as long. So do you' };
const PAGE = { read: ['A small moon', 'Fills up as a change gets near. Very punctual'], stay: ['Staying longer', 'You have enough of a grip to stay when things go quiet. Walk on and you will find others. When you have had enough: the patch of daylight, or hold Go back. Not while somebody is talking to you with their teeth'], hold: ['Not yet', 'Hold it to put things off. They come back sooner, and they have been thinking about it'], call: ['Go over', 'Go back, but dark. Hold it to come over whenever it suits you. We are always in'],
  sense: ['A sense of direction', 'A small arrow at the edge: ways over, doors, fires you have sat at, and people best left asleep'], map: ['A small map', 'Squares mark doors. A red triangle with an exclamation mark means a dangerous camp. The map folds away in a fight.'], who: ['Teeth on the map', 'Whoever is about, in red'], firm: ['A firmer grip', 'Not yet holds twice as long, and Go over hardly needs a rest'] };
const LATER = 'Something new', TEASE = { read: 'A way to tell when a change is near', stay: 'Stay longer in the dark, and go back when you like', call: 'Go over to the dark whenever you like', hold: 'Put a change off for a while', sense: 'Arrows towards what is worth knowing', map: 'A small map in the corner', who: 'Creatures on the small map', firm: 'Hold a change off for longer, go over more often' };
export const LABEL = { hold: 'Not yet', call: 'Go over', leave: 'Go back' };

export function createWill({ save, skills, episode, thin, player, fight, ui, story, sound, book, talking, waiting }) {
  // quiet: a save from before all this keeps what its level had earned, without a word
  const D = save.data, W = D.will ||= { got: Object.fromEntries(Object.keys(OLD).filter(s => skills.level('will') >= OLD[s]).map(s => [s, 1])), hold: 0, call: 0, quiet: 1 };
  // over: how often the world has changed. Whoever has been over there before this was counted has seen enough
  W.over ??= skills.xp('will') > 0 ? 99 : 0; if (W.over >= L.near) W.near ??= 1; if (W.over >= L.haze) W.haze ??= 1;
  const hints = { leave: `I can sense daylight, but I can’t get back on my own yet. Requires Will ${L.stay.level}.`,
    call: `I can feel the dark just beyond reach. I’ll need Will ${L.call.level} to cross on my own.` };
  let preview = null;
  let twin = null, mode = null, act = null, k = 0, gap = 2, chat = 0, moon = 0, shown = 0, show = 0, going = false;
  const has = s => s === 'leave' ? !!(W.got.leave || W.got.stay) : !!W.got[s], calm = () => { const f = fight(); return !f.engaged && !f.down && f.calm > L.leave.calm; }, most = () => L.hold.most * (has('firm') ? L.firm.most : 1);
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
    if (!W.near) return; const s = W.near === 2 ? 'near' : STEPS.find(q => !has(q) && skills.level('will') >= L[q].level); if (!s) return; if (s === 'near') W.near = 1; else W.got[s] = 1; gap = 8; if (s === 'read') show = 6; ui.note(SAY[s]); sound('unlock', { name: 'will' }); book()?.news('will'); save.write();
  }
  const api = {
    has, state: W, get mode() { return mode; }, get acting() { return act; }, get k() { return k; }, get moon() { return shown > 0.05 ? moon : null; },
    // still out of the blue; no thin place has shown itself yet
    get plain() { return W.over < L.near; }, get haze() { return !!W.haze; }, met() { W.over = Math.max(W.over, 99); W.near = W.haze = 1; },
    // seconds the hero can stay on over there once it is quiet
    get grip() { return has('stay') ? staying(skills.level('will')) : 0; },
    // the hands are at it: nothing comes by itself meanwhile
    get busy() { return going || !!act && act !== 'hold'; },
    // how far the world gives way under the thumb
    get pull() { return act === 'hold' ? 0.16 : act ? 0.6 * k ** 1.4 : 0; },
    // the next step, in words; before thin places there is nothing to say about it
    get goal() { const s = W.haze && STEPS.find(q => !has(q)); return s ? { id: s, level: L[s].level, text: TEASE[s] } : null; },
    pages: () => [...(W.near ? [{ level: 1, text: 'You notice when a change is near', more: 'Your ears go first' }] : []), ...(W.haze ? [{ level: 1, text: 'Thin places', more: 'Where the air trembles. Stand in it and see' }] : []), ...STEPS.map(s => has(s) ? { level: Math.min(L[s].level, skills.level('will')), text: PAGE[s][0], more: PAGE[s][1], id: s } : { level: L[s].level, text: api.goal?.id === s ? TEASE[s] : LATER, stuck: true })],
    // the arrow and the map can be put away
    shows: s => has(s) && !(W.off || {})[s], toggle(s) { const o = W.off ||= {}; if (o[s]) delete o[s]; else o[s] = 1; save.write(); },
    press(on) { if (!on) return letGo(); if (preview) { ui.glimpse(hints[preview]); return false; } if (act || !mode) return false; if (mode === 'hold' && !episode.keep(true)) return false; act = mode; k = 0; sound('target'); return true; },
    // without a finger: at once, or for as long as it lasts
    tap() { if (preview) return ui.glimpse(hints[preview]); if (mode === 'hold') return api.press(true); if (mode) go(mode === 'call' ? 'magic' : 'real'); },
    said(text = '') { chat = Math.max(chat, 2.6, 1.4 + text.length * 0.06); },
    enter(s) { twin = s.twin; preview = act = mode = null; k = shown = 0; going = false; chat = 0; }, leave() { preview = act = mode = twin = null; shown = 0; ui.will(null); },
    onSwitch(ev) {
      act = null; k = 0; if (ev.phase === 'start' && ev.to === 'magic') { W.over++; if (W.over >= L.near && !W.near) W.near = 2; }
      if (ev.phase === 'end' && ev.to === 'real') { W.call = D.clock + (has('firm') ? L.firm.cool : L.call.cool); if (W.over >= L.haze) W.haze = 1; }
    },
    update(dt, busy, hands) {
      if (!twin) return; chat = Math.max(0, chat - dt); news(dt);
      if (act) { if (!may(act, busy, hands)) letGo(); else if (act === 'hold') { k = 1 - episode.kept / most(); if (k <= 0) { letGo(); try { navigator.vibrate?.(25); } catch { /* not here */ } } } else if ((k += dt / L[act].press) >= 1) go(act === 'call' ? 'magic' : 'real'); }
      mode = act || wants(busy, hands);
      const real = twin.world === 'real', left = has('read') && !(real && api.plain) && !twin.switching && !story() && thin.allowed ? episode.left : null, to = left === null ? 0 : Math.min(1, Math.max(0, 1 - left / L.read.far[real ? 0 : 1])), on = to > 0 || show > 0 && !twin.switching; show -= dt;
      moon += (to - moon) * (1 - Math.exp(-dt * (shown < 0.05 ? 60 : 3))); shown += ((on ? 1 : 0) - shown) * (1 - Math.exp(-dt * (twin.switching ? 12 : 2.5)));
      // A glimpse never enters the action state or consumes the first-use animation.
      const next = real ? 'call' : 'leave';
      preview = !mode && !has(next) && skills.level('will') >= L.glimpse[next] && (real ? base(busy) && !hands && !talking() : may(next, busy, hands)) ? next : null;
      const visible = mode || preview;
      ui.will(visible || shown > 0.02 ? { mode: visible, hint: hints[preview], text: LABEL[visible], moon, shown, real, near: to > 0.85, k, first: !!mode && !W[mode + 'Met'] && !!(W[mode + 'Met'] = 1) } : null);
    },
  };
  return api;
}

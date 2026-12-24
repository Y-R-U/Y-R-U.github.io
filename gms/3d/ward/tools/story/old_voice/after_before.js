// What follows when an episode is over. judge() weighs, createAfter() waits for the right moment and lets it happen. Like harm.js this is for code only:
// nothing here may be shown, logged for the player or hinted at in text.
//   game.after.enabled = false      the story holds everything back (null: back to the rule: only once the third chapter is over)
//   game.on('after', e => ...)      { what: 'help'|'ward'|'station'|'free', place, phase: 'start'|'there' }
//   game.after.fetch = async folk => {}   the story's own way of being fetched from the station; without it the Sergeant opens the door
import { TUNE } from './tuning.js';
const round = v => Math.round(v * 100) / 100;

// c: { place, left, tidied, seen, carried, total, done }
//   left, tidied  points of this episode's harm that still lie about, and that the hero has put right (harm.js has weighed the places already)
//   seen          somebody was there    carried: what is left of earlier episodes, see fade()    total, done: of a whole life
export function judge(c, T = TUNE.after) {
  const now = c.left + c.tidied * T.tidied, honest = c.total > T.known ? Math.min(1, c.done / c.total) : 0, load = round((now * (c.seen ? 1 : T.unseen) + (now > T.little ? c.carried * T.again : 0)) * (1 - honest * T.trust));
  let what = 'none'; for (const k of ['help', 'ward', 'station']) if (load >= T.from[k]) what = k;
  if (T.never[c.place]?.includes(what)) what = 'help';
  return { what, load, carry: round(c.carried + now) };
}
export const fade = (carried, seconds, T = TUNE.after) => round(carried * 0.5 ** (seconds / T.half));
// Peace alone is enough too, only slowly, and no amount of kicking shuts the door for good.
// how close the hero is to being let out. h: { calm: seconds, talks, helps, broke, load }
export function ease(h, T = TUNE.after.out) { return round(Math.min(T.calm.most, h.calm / T.calm.each) + Math.max(0, h.calm - T.calm.each * T.calm.most) / T.calm.slow + Math.min(T.talk.most, h.talks * T.talk.each) + Math.min(T.help.most, h.helps * T.help.each) - Math.min(T.worst, h.broke * T.broke)); }
export const need = (h, T = TUNE.after.out) => T.need + Math.min(T.more, h.load / T.per);

// one line each, heard with eyes shut on the way. Voices later: after_<to>_<n>
export const HEARD = {
  ward: [['Somebody', 'Easy now. We have got you.'], ['Somebody', 'Shoes on the trolley. Mind the step.'], ['Somebody', 'Bay two is made up. Let them sleep.']],
  station: [['Somebody', 'Watch your head, love. There we go.'], ['Somebody', 'Put the kettle on, Tim. We have company.'], ['Somebody', 'Bring the good blanket.']],
};
const PEOPLE = { home: true, ward: true, station: true };

export function createAfter({ save, game, harm, player, story, force = null, random = Math.random }) {
  const D = save.data, A = D.after ||= {}, T = TUNE.after; let forced = force, training = null, stage = null, before = null, wait = null, going = false, talkAt = -99, t = 0, off = [];
  // the station's own creature and its tower room come with everything else a fight takes, not with the first view
  const arm = game.arm; if (arm) game.arm = async turn => {
    const s = stage; if (s?.place.id === 'station') { const [m] = await Promise.all([import('../mobs/station/training.js'), import('../mobs/station/mimic.js')]); if (stage === s && !training) training = m.createTraining({ game, stage: s, player }); }
    return arm(turn);
  };
  save.part(d => { d.after = A; });
  const areas = () => [...new Set(stage.twin.sim.list().map(e => e.place))], sum = f => areas().reduce((s, p) => s + f(harm.of(p)), 0), clock = () => D.clock;
  const over = () => !!D.story?.walks?.done?.morning, enabled = () => forced ?? over();
  const seen = () => PEOPLE[stage.place.id] || !!stage.folk?.bodies?.().some(b => Math.hypot(b.x - player.pos.x, b.z - player.pos.z) < T.sight), carried = () => A.load ? fade(A.load, clock() - A.at) : 0;
  function weigh() { const left = Math.max(0, sum(o => o.owed) - before.owed), broke = Math.max(0, sum(o => o.total) - before.total), all = Object.values(harm.toJSON()); return { place: stage.place.id, left, tidied: Math.max(0, broke - left), seen: before.seen, carried: carried(), total: all.reduce((s, o) => s + o.total, 0), done: all.reduce((s, o) => s + o.done, 0) }; }
  const pause = s => new Promise(r => setTimeout(r, s * 1000));
  // eyes shut, a few seconds of other people, eyes open somewhere else
  async function bring(to, load) {
    going = true; const from = stage.place.id, tell = phase => game.tell('after', { what: to, place: from, phase, load }); player.hold = true; tell('start'); game.ui.dark(1, 1.3); await pause(1.5);
    if (to === 'station') A.held = { calm: 0, talks: 0, helps: 0, broke: 0, load: round(load), since: clock(), fresh: true };
    const l = HEARD[to], [who, text] = l[(A.count?.[to] || 0) % l.length]; (A.count ||= {})[to] = (A.count[to] || 0) + 1; A.moved = clock(); game.sound('after:' + to); game.ui.line(who, text, 3.6); game.tell('say', { who: 'after', group: to, index: (A.count[to] - 1) % l.length, text }); await pause(3.8);
    // whoever stayed behind has cleared up by the time the hero is back
    if (stage?.place.id === from) stage.twin.sim.list().forEach(e => { if (e.due >= 0) e.due = Math.min(e.due, stage.twin.sim.t); });
    const ok = await game.go(to, to === 'ward' ? 'start' : 'cell'); game.ui.dark(0, ok === false ? 0.6 : 1.6); going = false; save.write(); tell('there');
  }
  const api = {
    get enabled() { return enabled(); }, set enabled(v) { forced = v; }, fetch: null, get busy() { return going; }, get waiting() { return !!wait; }, state: A, judge, weigh: () => before && weigh(),
    get held() { return A.held && !A.held.free ? A.held : null; }, get free() { return !!A.held?.free; }, get count() { return A.count?.station || 0; },
    // talking counts once in a while, not once per tap
    talked() { const h = api.held; if (h && t - talkAt > T.out.talk.gap) { talkAt = t; h.talks++; } },
    enter(s) {
      stage = s; wait = null; off.forEach(f => f()); if (s.place.id !== 'station') { if (A.held) A.held = null; before = null; }
      else if (A.held?.fresh) { A.held.fresh = false; const e = s.twin.sim.get('cellblanket1'); if (e.step) s.twin.repair(e.id, 'story'); s.twin.hit(e.id, e.max * 0.3, { x: -1, z: 0 }, 'story'); }
      training?.dispose(); training = null;
      off = [s.twin.on(ev => {
        if (ev.type === 'switch' && ev.to === 'magic' && ev.phase === 'start') { before = { owed: sum(o => o.owed), total: sum(o => o.total), seen: seen() }; wait = null; }
        if (ev.type === 'switch' && ev.to === 'real' && ev.phase === 'end' && before) { before.seen ||= seen(); wait = { t: 0, still: 0 }; }
        const h = api.held; if (h && ev.type === 'hit' && ev.changed && ev.entry?.by !== 'story') { h.broke += 1; h.calm = 0; } if (h && ev.type === 'repair' && ev.by === 'player') h.helps++;
        if (wait && ev.type === 'repair' && ev.by === 'player') wait.still = 0;
      })];
    },
    get training() { return training; },
    leave() { training?.dispose(); training = null; off.forEach(f => f()); off = []; stage = before = wait = null; },
    update(dt) {
      t += dt; if (!stage || going) return; if (training && !game.paused) training.update(dt); const h = api.held, real = stage.twin.world === 'real' && !stage.twin.switching;
      if (h && real && !game.paused) { h.calm += dt; if (ease(h) >= need(h)) { if (api.fetch) { if (!h.asked) { h.asked = true; Promise.resolve(api.fetch(stage.folk)).then(() => { h.free = true; }); } } else h.free = true; if (h.free) game.tell('after', { what: 'free', place: 'station' }); } }
      if (!wait || !real) return; if (story()) { wait.t = 0; return; }
      wait.t += dt; wait.still += dt; if (wait.t < T.wait || wait.still < T.busy && wait.t < T.longest || game.busy || player.hold) return;
      const c = weigh(), r = judge(c); wait = null; before = null; if (c.left + c.tidied > 0) { A.load = r.carry; A.at = clock(); } A.last = { ...r, ...c };
      if (!enabled() || r.what === 'none') return; let what = r.what; if ((what === 'ward' || what === 'station') && A.moved !== undefined && clock() - A.moved < T.apart) what = 'help';
      if (what === 'help') { const s = stage.twin.sim; s.list().filter(e => e.step && e.due > s.t).forEach((e, i) => { e.due = Math.min(e.due, s.t + T.come + i * 6); }); game.tell('after', { what, place: c.place, phase: 'start', load: r.load }); return; }
      A.load = round(A.load * T.paid); bring(what, r.load).catch(e => { console.error('after', e); going = false; player.hold = false; game.ui.dark(0, 0.5); });
    },
  };
  return api;
}

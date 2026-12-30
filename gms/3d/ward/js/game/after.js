// What follows when an episode is over. judge() weighs, createAfter() waits for the right moment and lets it happen. Like harm.js this is for code only:
// nothing here may be shown, logged for the player or hinted at in text.
//   game.after.enabled = false      the story holds everything back (null: back to the rule: only once the third chapter is over)
//   game.on('after', e => ...)      { what: 'help'|'ward'|'station'|'unit'|'free', place, phase: 'start'|'there' }; in the unit also { what: 'day', phase: 'evening'|'morning', day }
//   game.after.fetch = async folk => {}   the story's own way of being fetched from the station; without it the Sergeant opens the door
//   game.after.collect = async folk => {}   the same for the unit; without it Desmond opens the front door
//   game.on('react', e => ...)      { what: 'ring'|'off'|'taken', place, who, to }: somebody rings for help, see crowd.js
//   game.after.visit = async ({ day, folk }) => {}   somebody comes by at the end of a day there, before the eyes shut; awaited
import { TUNE } from './tuning.js';
import { newStay, enough, night, ready, tried } from './stay.js';
import { due } from './react.js';
import { reach, outOf, siteOpen, docksOpen } from './reach.js';
const round = v => Math.round(v * 100) / 100;

// c: { place, left, tidied, seen, carried, total, done }
//   left, tidied  points of this episode's harm that still lie about, and that the hero has put right (harm.js has weighed the places already)
//   tried         ward and station have both been tried lately, several times
//   seen          somebody was there    carried: what is left of earlier episodes, see fade()    total, done: of a whole life
export function judge(c, T = TUNE.after) {
  const now = c.left + c.tidied * T.tidied, honest = c.total > T.known ? Math.min(1, c.done / c.total) : 0, load = round((now * (c.seen ? 1 : T.unseen) + (now > T.little ? c.carried * T.again : 0)) * (1 - honest * T.trust));
  let what = 'none'; for (const k of ['help', 'ward', 'station']) if (load >= T.from[k]) what = k;
  if (T.never[c.place]?.includes(what)) what = 'help';
  if (what === 'station' && (c.place === 'ward' || c.tried)) what = 'unit';
  return { what, load, carry: round(c.carried + now) };
}
export const fade = (carried, seconds, T = TUNE.after) => round(carried * 0.5 ** (seconds / T.half));
// Peace alone is enough too, only slowly, and no amount of kicking shuts the door for good.
// how close the hero is to being let out. h: { calm: seconds, talks, helps, broke, load }
export function ease(h, T = TUNE.after.out) { return round(Math.min(T.calm.most, h.calm / T.calm.each) + Math.max(0, h.calm - T.calm.each * T.calm.most) / T.calm.slow + Math.min(T.talk.most, h.talks * T.talk.each) + Math.min(T.help.most, h.helps * T.help.each) - Math.min(T.worst, h.broke * T.broke)); }
export const need = (h, T = TUNE.after.out) => T.need + Math.min(T.more, h.load / T.per);

// one line each, heard with eyes shut on the way. Voices: assets/voice/after, `<to>_<n>`
export const HEARD = {
  ward: [['Somebody', "Easy now. We've got you."], ['Somebody', 'Shoes on the trolley. Mind the step.'], ['Somebody', "Bay two's made up. Let them sleep."]],
  station: [['Somebody', 'Watch your head, love. There we go.'], ['Somebody', "Put the kettle on, Tim. We've got company."], ['Somebody', 'Bring the good blanket.']],
  unit: [['Somebody', 'Somewhere quieter, I think. With a garden.'], ['Somebody', "They've kept a bed. It's the one with the view."], ['Somebody', 'Careful of the hens. No, the other side.']],
};
const PEOPLE = { home: true, ward: true, station: true, unit: true };

export function createAfter({ save, game, harm, player, story, npcs = () => null, force = null, random = Math.random }) {
  const D = save.data, A = D.after ||= {}, T = TUNE.after; let forced = force, training = null, stage = null, before = null, wait = null, going = false, talkAt = -99, t = 0, off = [], crowd = null, forge = null, wanted = null;
  // the station's own creature and its tower room come with everything else a fight takes, not with the first view
  const arm = game.arm; if (arm) game.arm = async turn => {
    const s = stage; if (s?.place.id === 'station') { const [m] = await Promise.all([import('../mobs/station/training.js'), import('../mobs/station/mimic.js')]); if (stage === s && !training) training = m.createTraining({ game, stage: s, player }); }
    return arm(turn);
  };
  save.part(d => { d.after = A; });
  const areas = () => [...new Set(stage.twin.sim.list().map(e => e.place))], sum = f => areas().reduce((s, p) => s + f(harm.of(p)), 0), clock = () => D.clock;
  const over = () => !!D.story?.walks?.done?.morning, enabled = () => forced ?? over();
  // people react as soon as the first chapter at home is over; where there is no story only if a test asks for it (game.after.lively = true)
  const lively = () => forced !== false && (wanted ?? (!!D.story?.home?.done?.walk || over())), folk = () => lively() && stage ? crowd : null;
  async function people() { if (crowd || !lively() || !forge) return; const { createCrowd } = await import('./crowd.js'); if (!crowd) { crowd = createCrowd({ game, player, rig: game.parts.rig, story, after: api, npcs, forge, clock }); if (stage) crowd.enter(stage); } }
  const pointsOf = ev => (ev.to - ev.from) * ev.entity.max / 100;
  const seen = () => PEOPLE[stage.place.id] || !!stage.folk?.bodies?.().some(b => Math.hypot(b.x - player.pos.x, b.z - player.pos.z) < T.sight), carried = () => A.load ? fade(A.load, clock() - A.at) : 0;
  function weigh() { const left = Math.max(0, sum(o => o.owed) - before.owed), broke = Math.max(0, sum(o => o.total) - before.total), all = Object.values(harm.toJSON()); return { place: stage.place.id, left, tidied: Math.max(0, broke - left), seen: before.seen, tried: tried(A.trips, clock()), carried: carried(), total: all.reduce((s, o) => s + o.total, 0), done: all.reduce((s, o) => s + o.done, 0) }; }
  const pause = s => new Promise(r => setTimeout(r, s * 1000));
  // eyes shut, a few seconds of other people, eyes open somewhere else
  async function bring(to, load, dark = false) {
    going = true; const from = stage.place.id, tell = phase => game.tell('after', { what: to, place: from, phase, load }); player.hold = true; tell('start'); game.ui.dark(1, dark ? 0 : 1.3); await pause(dark ? 0.1 : 1.5);
    if (to === 'station') A.held = { calm: 0, talks: 0, helps: 0, broke: 0, load: round(load), since: clock(), fresh: true };
    if (to === 'unit') { A.stay = newStay(load); A.trips = []; } else A.trips = [...(A.trips || []), { to, at: clock() }].slice(-6);
    const l = HEARD[to], [who, text] = l[(A.count?.[to] || 0) % l.length]; (A.count ||= {})[to] = (A.count[to] || 0) + 1; A.moved = clock(); game.sound('after:' + to); game.ui.line(who, text, 3.6); game.tell('say', { who: 'after', group: to, index: (A.count[to] - 1) % l.length, text }); await pause(3.8);
    // whoever stayed behind has cleared up by the time the hero is back
    if (stage?.place.id === from) stage.twin.sim.list().forEach(e => { if (e.due >= 0) e.due = Math.min(e.due, stage.twin.sim.t); });
    const ok = await game.go(to, { ward: 'start', station: 'cell', unit: 'bed' }[to]); game.ui.dark(0, ok === false ? 0.6 : 1.6); going = false; save.write(); tell('there');
  }
  // the days in the unit
  const day = { since: 0, still: 0, busy: false };
  async function turnDay() {
    const s = A.stay, st = stage, folk = st.folk; day.busy = going = true; const ok = () => stage === st, tell = phase => game.tell('after', { what: 'day', place: 'unit', phase, day: s.day });
    try {
      if (api.visit) { going = false; await api.visit({ day: s.day, folk }); going = true; } if (!ok()) return; player.hold = true; tell('evening'); game.ui.dark(1, 1.8); await pause(2);
      const l = folk?.evenings || [], i = (s.day - 1) % (l.length || 1); if (l.length) { game.say(l[i][0], l[i][1], 'evening', i); game.sound('unit:evening'); } await pause(4.2); if (!ok()) return;
      const sim = st.twin.sim; for (const e of sim.list()) if (e.step) st.twin.repair(e.id, 'story'); night(s); day.since = day.still = 0; const b = st.place.spawns.bed; player.teleport(b.x, b.z); game.parts.rig.yaw = b.yaw; game.parts.rig.pitch = 0; player.face?.(b.yaw); game.parts.rig.snap?.(); game.sound('unit:morning');
      if (ready(s)) await free('collect', folk); folk?.dawn?.(); save.write(); tell('morning'); await pause(0.6);
    } finally { day.busy = going = false; player.hold = false; game.ui.dark(0, 2.2); }
  }
  async function free(how, folk) { const s = A.stay; s.waiting = true; if (api[how]) api[how](folk).then(() => { if (A.stay === s) { s.free = true; game.tell('after', { what: 'free', place: 'unit' }); } }).catch(e => { console.error('after', e); s.free = true; }); else { s.free = true; game.tell('after', { what: 'free', place: 'unit' }); } }
  function days(dt) {
    const s = A.stay; if (!s || s.free || day.busy || game.paused) return; if (story()) return; s.calm += dt; day.since += dt; day.still = player.speed > 0.2 || game.busy || stage.folk?.crew.list.some(n => n.talk > 0) ? 0 : day.still + dt; if (s.waiting) return;
    if (!enough(s)) { day.since = 0; return; } if (day.since > TUNE.after.unit.pause && day.still > 2 || day.since > TUNE.after.unit.hurry && !game.busy && !player.hold) turnDay().catch(e => console.error('after', e));
  }
  const api = {
    // behind the loading: whoever reacts has to be there before the world can change
    async grow(f) { forge = f; await people(); }, get crowd() { return folk(); }, get lively() { return lively(); }, set lively(v) { wanted = v; people(); }, reply: n => !!folk()?.reply(n), get grave() { return !!folk()?.grave; },
    // he is somewhere by his own choice: nobody keeps him there
    // how often he has been to the place he is in
    get visits() { return A.visits?.[stage?.place.id] || 1; },
    get kept() { return !!api.held || !!A.stay && !A.stay.free; }, get why() { return A.react?.why || null; }, said() { if (A.react) A.react.why = null; },
    collect: null, visit: null, get stay() { return A.stay || null; }, get painted() { return A.painted || 0; },
    // something of the day was done: breakfast, art, garden, talk
    did(what, how) { const s = A.stay; if (how === 'paint') A.painted = (A.painted || 0) + 1; if (!s || s.free) return; if (what === 'talk') { if (t - talkAt < T.out.talk.gap) return; talkAt = t; s.said = (s.said || 0) + 1; if (s.said < 2) return; s.said = 0; } s.done[what] = true; },
    // a door that somebody else opens; the street works are only spoken of once the park is known
    bars: d => d.to === 'docks' && !docksOpen(D) || !!stage?.place.bars?.(d, D) || d.to === 'site' && stage?.place.id === 'road' && !siteOpen(D) || (stage?.place.id === 'town' ? !reach(D, d.to) : d.to === 'town' && !outOf(D, stage?.place.id) || d.to === 'road' && !d.back && !D.places.park || stage?.place.id === 'unit' && d.id === 'front' && !!A.stay && !stage.folk?.door.open),
    // the hero was struck down: what he has broken is weighed now, and either somebody fetches him for it (then this says who) or he wakes in the ward and nothing further follows. to: where he would wake
    verdict(to) {
      if (!before || !stage) return null; const c = weigh(), r = judge(c); wait = before = null; if (c.left + c.tidied > 0) { A.load = r.carry; A.at = clock(); } A.last = { ...r, ...c };
      if (to !== 'ward' || !enabled() || !['ward', 'station', 'unit'].includes(r.what) || A.moved !== undefined && clock() - A.moved < T.apart) return null; A.load = round(A.load * T.paid); return r;
    },
    async bring(to, load, dark) { try { await bring(to, load, dark); } catch (e) { console.error('after', e); going = false; player.hold = false; game.ui.dark(0, 0.5); } },
    get enabled() { return enabled(); }, set enabled(v) { forced = v; }, fetch: null, get busy() { return going; }, get waiting() { return !!wait; }, state: A, judge, weigh: () => before && weigh(),
    get held() { return A.held && !A.held.free ? A.held : null; }, get free() { return !!A.held?.free; }, get count() { return A.count?.station || 0; },
    // talking counts once in a while, not once per tap
    talked() { const h = api.held; if (h && t - talkAt > T.out.talk.gap) { talkAt = t; h.talks++; } },
    enter(s) {
      stage = s; wait = null; off.forEach(f => f()); const again = s.place.id === 'station' ? A.held && !A.held.fresh : A.stay && !A.stay.fresh; if (s.place.id !== 'station') { if (A.held) A.held = null; before = null; }
      else if (A.held?.fresh) { A.held.fresh = false; const e = s.twin.sim.get('cellblanket1'); if (e.step) s.twin.repair(e.id, 'story'); s.twin.hit(e.id, e.max * 0.3, { x: -1, z: 0 }, 'story'); }
      if (['station', 'unit'].includes(s.place.id) && !again) (A.visits ||= {})[s.place.id] = (A.visits[s.place.id] || 0) + 1;
      if (s.place.id !== 'unit') A.stay = null; else if (A.stay) { A.stay.fresh = A.stay.waiting = false; day.since = day.still = 0; day.busy = false; }
      training?.dispose(); training = null; crowd?.enter(s);
      off = [s.twin.on(ev => {
        if (ev.type === 'switch' && ev.to === 'magic' && ev.phase === 'start') { before = { owed: sum(o => o.owed), total: sum(o => o.total), seen: seen(), wreck: 0, things: {} }; wait = null; }
        if (before && ev.type === 'hit' && ev.changed && ev.entity && ev.entry?.by !== 'story') { const n = pointsOf(ev); before.wreck += n; before.things[ev.entity.id] = (before.things[ev.entity.id] || 0) + n; }
        if (before && ev.type === 'repair' && ev.by === 'player' && before.things[ev.entity?.id]) { folk()?.mended(before.things[ev.entity.id]); delete before.things[ev.entity.id]; }
        if (ev.type === 'switch' && ev.to === 'real' && ev.phase === 'start' && before && !story()) folk()?.brace();
        if (ev.type === 'switch' && ev.to === 'real' && ev.phase === 'end' && before) { before.seen ||= seen(); wait = { t: 0, still: 0 }; if (!story()) folk()?.returned(before.wreck); }
        const h = api.held; if (h && ev.type === 'hit' && ev.changed && ev.entry?.by !== 'story') { h.broke += 1; h.calm = 0; } if (A.stay && ev.type === 'hit' && ev.changed && ev.entry?.by !== 'story') { A.stay.broke += (ev.to - ev.from) * ev.entity.max / 100 * (ev.entity.place === 'unit' ? 1 : 0.3); A.stay.calm = Math.min(A.stay.calm, TUNE.after.unit.least * 0.5); } if (h && ev.type === 'repair' && ev.by === 'player') h.helps++;
        if (wait && ev.type === 'repair' && ev.by === 'player') wait.still = 0;
      })];
    },
    get training() { return training; },
    leave() { crowd?.leave(); training?.dispose(); training = null; off.forEach(f => f()); off = []; stage = before = wait = null; },
    update(dt) {
      t += dt; if (stage && !game.paused) crowd?.update(dt); if (!stage || going) return; if (training && !game.paused) training.update(dt); const h = api.held, real = stage.twin.world === 'real' && !stage.twin.switching;
      if (h && real && !game.paused) { h.calm += dt; if (ease(h) >= need(h)) { if (api.fetch) { if (!h.asked) { h.asked = true; Promise.resolve(api.fetch(stage.folk)).then(() => { h.free = true; }); } } else h.free = true; if (h.free) game.tell('after', { what: 'free', place: 'station' }); } }
      if (real) days(dt); if (!wait || !real) return; if (story()) { wait.t = 0; return; }
      wait.t += dt; wait.still += dt; if (wait.t < T.wait || wait.still < T.busy && wait.t < T.longest || game.busy || player.hold || folk()?.call) return;
      const c = weigh(), r = judge(c); wait = null; before = null; if (c.left + c.tidied > 0) { A.load = r.carry; A.at = clock(); } A.last = { ...r, ...c };
      const near = folk(), rested = A.moved === undefined || clock() - A.moved > TUNE.react.apart, p = near?.places[c.place];
      // with people about, what adds up is what they feel; a single wild night still leads there at once. Nobody is taken off without being told
      if (near?.list.length && p) {
        const wild = enabled() ? judge({ ...c, carried: 0 }).what : 'none', hard = ['ward', 'station', 'unit'].includes(wild), far = tried(A.trips, clock()) ? 'unit' : c.place === 'home' ? 'ward' : 'station', to = hard ? c.place === 'ward' && !tried(A.trips, clock()) ? 'station' : wild : rested && due(p, c.place) ? far : null;
        if (to && (A.moved === undefined || clock() - A.moved > T.apart) && near.ring(to, r.load, hard)) { A.load = round(A.load * T.paid); return; } if (r.what !== 'none') r.what = 'help';
      }
      if (!enabled() || r.what === 'none') return; let what = r.what; if (what !== 'help' && A.moved !== undefined && clock() - A.moved < T.apart) what = 'help';
      if (what === 'help') { const s = stage.twin.sim; s.list().filter(e => e.step && e.due > s.t).forEach((e, i) => { e.due = Math.min(e.due, s.t + T.come + i * 6); }); game.tell('after', { what, place: c.place, phase: 'start', load: r.load }); return; }
      A.load = round(A.load * T.paid); bring(what, r.load).catch(e => { console.error('after', e); going = false; player.hold = false; game.ui.dark(0, 0.5); });
    },
    late(dt) { if (stage && !game.paused) crowd?.late(dt); },
  };
  return api;
}

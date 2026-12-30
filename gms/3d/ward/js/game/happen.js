// What is on today. Once the story is told, something small happens every ten to fifteen minutes of play, in the places there are: one at a time, never the same twice running.
// It waits for as long as it takes to be noticed, is saved with everything else, and whatever it has moved finds its way home even if nobody ever looks. docs/HAPPEN.md
// Beside them, all evening: what is in BESIDE (happenings/index.js): lost things, the band, things to read. The same shape, always on, each with its own part of the save.
//   game.happen.enabled = true | false | null     null: once the story is over      game.happen.start('queue')     now, wherever it can be      ?happen=queue
// A happening: { id, places, level, xp, find, create(C, s) -> { update(dt), crew(), offer(p), stay(), spared(id), leave() } }   at(n): where it is on after n times   lost(C, s): it has ended, wherever the hero is   s: its own part of the save, C: see below
import { TUNE } from './tuning.js';
import { land } from '../engine/land.js';
const T = TUNE.happen;

// which one, and where. seen: { id: clock }, last: the one before, at: the place the hero is in, known(place). No page, no three.js: Node can test it
export function choose({ list, seen = {}, last = null, at, known = () => true, level = 1, random = Math.random }) {
  const l = list.filter(h => h.id !== last && level >= (h.level || 0) && h.places.some(known)).sort((a, b) => (seen[a.id] ?? -1) - (seen[b.id] ?? -1) || random() - 0.5).map((h, i) => ({ h, w: i + (h.places.includes(at) ? 0 : 1.5) })).sort((a, b) => a.w - b.w);
  const h = l[0]?.h; if (!h) return null; const p = h.places.filter(known); return { id: h.id, place: p.includes(at) ? at : p[Math.floor(random() * p.length)] };
}

export function createHappen({ save, game, player, rig, story, force = null }) {
  const D = save.data, R = D.happen ||= { seen: {} }, S = R.beside ||= {}, deeds = R.deeds ||= {}; let side = [], set = null, fetching = null, stage = null, run = null, forced = force, enabled = force ? true : null, t = 0, look = 0, still = 0, asked = 99, off = [];
  save.part(d => { d.happen = R; });
  const twin = () => stage.twin, clock = () => D.clock, over = () => enabled ?? !!D.story?.walks?.done?.morning, load = () => fetching ||= import('./happenings/index.js').then(m => { set = m; }), of = id => set.HAPPENINGS.find(h => h.id === id), known = p => p === 'home' || !!D.places?.[p] || p === stage?.place.id;
  const far = (x, z) => Math.hypot(player.pos.x - x, player.pos.z - z), level = () => set.heroLevel(game.skills.level), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  // a place that has only the one side is as ready as it will ever be
  const able = () => twin().open || twin().never;
  const free = () => !!stage && able() && !twin().switching && !story() && !game.talking?.() && !game.busy && !game.paused && !game.after.busy && !game.after.waiting && !game.faint.on;
  const real = () => twin().world === 'real', calm = () => free() && real() && !game.episode.sensing && !player.hold;
  const part = id => S[id] ||= {};
  const C = {
    // what the hero has done in the happenings before this one: { queue: 'washed', ... }, and how often each has been on
    deeds, times: id => R.times?.[id] || 0, state: part, beside: id => side.find(q => q.id === id)?.run || null,
    // what is on at the moment: is it in this place, has the hero noticed it
    about: () => R.now ? { id: R.now.id, here: !!run, seen: Object.keys(R.now.s.said || {}).length > 0 } : null,
    game, player, rig, get stage() { return stage; }, get twin() { return stage.twin; }, get sim() { return stage.twin.sim; }, get fight() { return game.fight; }, get mobs() { return game.fight.mobs; }, get clock() { return clock(); }, get here() { return stage.place.id; },
    get real() { return real(); }, get magic() { return !real() && !twin().switching; }, far, free, calm, land, wrap,
    // the level that suits the hero, give or take
    level: (d = 0) => Math.max(1, Math.round(set.fit(level()) + d)),
    // nobody would see it change
    unseen(x, z, near = 7) { const d = far(x, z), r = stage.place.roomAt; return d > 26 || r(x, z) !== r(player.pos.x, player.pos.z) && !stage.place.rooms[r(x, z)]?.open && d > 3 || d > near && Math.abs(wrap(Math.atan2(player.pos.x - x, player.pos.z - z) - rig.yaw)) > 1.25; },
    facing: (x, z, a = 0.6) => Math.abs(wrap(Math.atan2(player.pos.x - x, player.pos.z - z) - rig.yaw)) < a,
    sound: (name, o) => game.audio?.play(name, o),
    // each of these once for every time it happens; false: not now, try again. now: it cannot wait
    think(id, text, now) { return once(id, () => game.remark(text, 'happen', id), now); }, says(id, who, text) { return once(id, () => game.say(who, text, 'happen', id)); },
    merv(id, text) { const g = stage.folk?.gardener, d = g?.of('gardener')?.def; if (!d || far(d.x, d.z) > 6.5 || !real()) return false; return C.says(id, 'gardener', text) && (g.stare(), true); },
    // lift a thing and set it down somewhere else. It counts as knocked, so that anybody can put it back; nobody else does while this goes on
    put(id, x, z, rot) { const e = C.sim.get(id); return !!e && C.sim.move(id, { x, z, rot: rot ?? e.rot }, T.keep); },
    hold(ids) { for (const id of ids) { const e = C.sim.get(id); if (e?.step) { e.due = C.sim.t + T.keep; e.shy = 1e9; } } },
    drop(ids, s = 90) { ids.forEach((id, i) => { const e = C.sim.get(id); if (e) { e.shy = 0; if (e.step && e.due > C.sim.t + s) e.due = C.sim.t + s + i * 12; } }); },
    write: h => set.write(h), rare: kind => set.LOOKS[kind].variants.findIndex(v => v.rare),
    // the way over opens near by
    thin(x, z) { const l = TUNE.thin.at[stage.place.id] || [], b = l.slice().sort((a, c) => Math.hypot(a[0] - x, a[1] - z) - Math.hypot(c[0] - x, c[1] - z))[0]; if (b) game.thin.move(b[0], b[1]); },
    touched() { if (R.now) R.now.at = clock(); }, save: () => save.write(),
    // over: with what it leaves behind, or without
    done(won = true) { if (!R.now || !set) return; const h = of(R.now.id); end(); if (won) { for (const k in h.xp || {}) game.skills.gain(k, h.xp[k]); if (h.find) game.found(h.find); } game.tell('happen', { id: h.id, what: won ? 'done' : 'over' }); },
  };
  let quietTill = 0;
  // now: it goes with something that has just been done. It is said while somebody is on the way to the hero, too; if somebody else is speaking it waits for the end, up to ten seconds
  const wait = [], turn = () => !!stage && able() && !twin().switching && !story() && !game.talking?.() && !game.busy && !game.paused && !game.faint.on && ['', 'You'].includes(game.ui.speaking);
  function once(id, f, now = false, s = R.now?.s) {
    if (!s || (s.said ||= {})[id]) return true; if (now) { if (!turn()) { if (!wait.some(q => q.id === id)) wait.push({ id, f, s, t: t + 10, world: twin().world }); return true; } }
    else if (!free() || t < quietTill || game.ui.speaking || !real() && (game.episode.sensing || game.thin.hold > 0)) return false;
    s.said[id] = 1; quietTill = t + 7; f(); return true;
  }
  function late() { if (!wait.length || !turn()) return; const q = wait.shift(); if (t < q.t && twin().world === q.world) once(q.id, q.f, true, q.s); }
  function shut(ended = false) { const r = run; run = null; r?.leave?.(ended); }
  // the same tools for what goes on beside it, with its own memory of what has been said
  function own(id) { const s = part(id), o = Object.create(C); o.think = (k, text, now) => once(k, () => game.remark(text, 'happen', k), now, s); o.says = (k, who, text) => once(k, () => game.say(who, text, 'happen', k), false, s); o.merv = (k, text) => near() && !(s.said || {})[k] && o.says(k, 'gardener', text) && (stage.folk.gardener.stare(), true); return [o, s]; }
  const near = () => { const d = stage.folk?.gardener?.of('gardener')?.def; return !!d && far(d.x, d.z) <= 6.5 && real(); };
  function openSide() { if (side.length || !set || !stage) return; for (const h of set.BESIDE) if (h.places.includes(stage.place.id)) { const [c, s] = own(h.id), r = h.create(c, s); if (r) side.push({ id: h.id, run: r }); } }
  function shutSide() { const l = side; side = []; for (const q of l) q.run.leave?.(); }
  function end(rest = T.pause) { shut(true); of(R.now.id).lost?.(C, R.now.s); R.seen[R.now.id] = clock(); (R.times ||= {})[R.now.id] = (R.times[R.now.id] || 0) + 1; R.last = R.now.id; R.now = null; R.next = clock() + rest[0] + Math.random() * (rest[1] - rest[0]); save.write(); }
  function begin(pick) { R.now = { ...pick, at: clock(), s: {} }; asked = 0; open(); save.write(); game.tell('happen', { id: pick.id, what: 'start', place: pick.place }); }
  const hint = () => of(R.now.id).hint?.(R.times?.[R.now.id] || 0) || 'today:' + R.now.id;
  // some go somewhere else the next time
  const where = h => h && { ...h, places: h.at?.(R.times?.[h.id] || 0) || h.places };
  const belongs = (h, n) => n.place === stage.place.id || !!h.also?.includes(stage.place.id);
  function open() { if (!set) return; const n = R.now, h = n && of(n.id); if (n && !h) { R.now = null; return; } if (!run && n && stage && belongs(h, n)) run = h.create(C, n.s) || null; }
  // nobody has noticed it, and the hero is somewhere else by now: another one, where he is
  const missed = n => n.place !== stage.place.id && !Object.keys(n.s.said || {}).length && clock() - n.at > (n.told ? T.heard : T.miss);
  const api = {
    get now() { return R.now || null; }, get run() { return run; }, state: R, get enabled() { return over(); }, set enabled(v) { enabled = v; }, C,
    start(id) { const h = set && where(of(id)); if (!h || !stage) return false; if (R.now) end(); begin({ id, place: h.places.includes(stage.place.id) ? stage.place.id : h.places.find(known) || h.places[0] }); return R.now.place; },
    enter(s) { stage = s; s.place.arrive?.(s.twin, D); still = 0; asked = 0; look = 1; off = [s.twin.on(ev => { run?.event?.(ev); for (const q of side) q.run.event?.(ev); }), game.on('sound', e => { run?.heard?.(e); for (const q of side) q.run.heard?.(e); })]; },
    leave() { wait.length = 0; shut(); shutSide(); set && [...set.HAPPENINGS, ...set.BESIDE].forEach(h => h.gone?.()); off.forEach(f => f()); off = []; stage = null; },
    // whatever belongs to it is made behind the loading, never in front of the hero
    async grow(forge, turn) { const s = stage; s.place.arrive?.(s.twin, D); if (s.place.skin) await game.after.grow(forge); if (!over()) return; await load(); await turn(); if (stage !== s) return; for (const h of [...set.HAPPENINGS, ...set.BESIDE]) if (stage === s && h.grow && (where(h).places.includes(s.place.id) || h.also?.includes(s.place.id))) await h.grow({ stage: s, forge, turn, game, state: part }); if (stage === s) { open(); openSide(); } },
    crew() { if (set && over() && !run) open(); for (const q of side) if (q.run.crew?.()) return true; return !!run?.crew?.(); }, stay: () => !!run?.stay?.() || side.some(q => q.run.stay?.()), peace: () => side.some(q => q.run.peace?.()), spared: id => !!run?.spared?.(id), offer(p) { let o = run?.offer?.(p) || null, low = null; for (const q of side) { if (o) break; const x = q.run.offer?.(p); if (x?.low) low = x; else o = x; } return o || low; },
    // after everybody has moved
    late(dt) { game.after.late(dt); run?.late?.(dt); for (const q of side) q.run.late?.(dt); },
    update(dt) {
      if (!stage || game.paused) return; t += dt; late(); if (!over()) { if (run) shut(); if (side.length) shutSide(); return; } if (!set) { load(); return; } run?.update(dt); for (const q of side) q.run.update(dt);
      // somebody at home has heard about it; once more in case nobody was near
      if (R.now && stage.place.id === 'home' && set.HOME.some(l => l.on === hint()) && calm() && (asked += dt) > 9 && (R.now.told || 0) < 2) { asked = -40; R.now.told = (R.now.told || 0) + 1; game.tell('today', hint()); }
      still = calm() && twin().open && !game.fight.engaged ? still + dt : 0; if ((look -= dt) > 0) return; look = 0.5; const n = R.now;
      if (n) { if (!run && twin().open) open(); if (clock() - n.at > T.wait && calm() && (!run || (run.unseen?.() ?? true))) end([60, 180]); else if (missed(n) && calm() && set.HAPPENINGS.some(h => h.id !== n.id && where(h).places.includes(stage.place.id) && level() >= (h.level || 0))) end([20, 40]); return; }
      if (still < 4) return; if (forced) { const id = forced; forced = null; api.start(id); return; }
      if (R.next === undefined) { R.next = clock() + T.first; return; } if (clock() < R.next) return;
      const pick = choose({ list: set.HAPPENINGS.filter(h => !h.not?.(D)).map(where), seen: R.seen, last: R.last, at: stage.place.id, known, level: level() }); if (pick) begin(pick); else R.next = clock() + 120;
    },
  };
  return api;
}

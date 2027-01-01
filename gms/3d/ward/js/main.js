// What happens at the start, in this order: the picture in index.html, the place in reality, the picture opens, the body and the people, and then, in the
// gaps between frames, all that is not needed yet (settle).
// A Home refresh finishes graphics setup under the loading screen before movement starts.
// Later journeys (go): the picture of the place, its real view standing still under a bar until everything is ready (ripen), then it comes alive. A place that was left a short time ago is still there (js/places/kept.js).
import { prepareExits, paintExits } from './places/prefetch.js';
import * as THREE from 'three';
import { EYE_HEIGHT, PLAYER_RADIUS } from './layout.js';
import { createSettings, createResolution } from './engine/settings.js';
import { createCamera } from './engine/camera.js';
import { createPlayer } from './engine/player.js';
import { createInput } from './engine/input.js';
import { createWalk } from './engine/walk.js';
import { createHud } from './engine/hud.js';
import { createForge } from './engine/forge.js';
import { work, turn, turnWhile, CANCELLED } from './engine/turn.js';
import { startPlain, packLook, unpackLook } from './twin/look.js';
import { pack, unpack } from './engine/shared.js';
import { createBar } from './engine/bar.js';
import { createKept, cacheBudget } from './places/kept.js';
import { pool } from './engine/pool.js';
import { loadPlace, early, placeIds } from './places/index.js';
import { mountPlace } from './places/stage.js';
import { createSave } from './game/save.js';
import { createGame } from './game/index.js';
import { heroIs, heroNow } from './people/index.js';
import { context } from './audio/context.js';

const boot = window.__boot, query = new URLSearchParams(location.search), $ = s => document.querySelector(s), mark = n => performance.mark('ward:' + n);
const breathe = () => turn(true), openAir = place => place.outdoors || Object.values(place.rooms).every(r => r.open);
const WORDS = { ward: { rooms: 'Painting the walls', things: 'Making the beds', light: 'Letting the daylight in', ready: 'Signing you in' }, home: { rooms: 'Moving the walls', things: 'Finding the furniture', light: 'Letting the afternoon in', ready: 'Wiping your feet' }, bush: { rooms: 'Growing the trees', things: 'Laying the track', light: 'Letting the morning in', ready: 'Tying your laces' }, park: { rooms: 'Mowing the lawn', things: 'Putting out the benches', light: 'Letting the afternoon in', ready: 'Finding the gate' }, road: { rooms: 'Digging the hole', things: 'Putting the cones out', light: 'Letting the morning in', ready: 'Walking round the hole' }, docks: { rooms: 'Opening the wharf', things: 'Unloading the cargo', light: 'Lighting the channel', ready: 'Coming alongside' }, site: { rooms: 'Pouring the slabs', things: 'Stacking the doors', light: 'Letting the evening in', ready: 'Wiping your boots' }, station: { rooms: 'Rain on the roof', things: 'Somebody finds a blanket', light: 'Turning the lamps down', ready: 'The kettle clicks off' }, unit: { rooms: 'Opening the curtains', things: 'Somebody puts the kettle on', light: 'The rain moves off', ready: 'Toast, by the smell of it' } };

async function start() {
  mark('modules'); boot.step('Unlocking the door', 0.08); context();
  const surface = $('#view'), canvas = $('#c'), hudRoot = $('#hud');
  let lost = false;
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; kept.clear(true); if (window.__seen) save.write(); $('#lost').hidden = false; });
  // The baked light exists only on the GPU, so a restored context needs a fresh start; once a minute at most.
  canvas.addEventListener('webglcontextrestored', () => {
    let t = Date.now(); try { t = +sessionStorage.getItem('ward.lost') || 0; sessionStorage.setItem('ward.lost', Date.now()); } catch { /* no memory of earlier losses: leave it to the button */ }
    if (Date.now() - t > 60000) boot.reload();
  });
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  // three's own never ends when a material is thrown away while it waits for the shaders: a place left early
  renderer.compileAsync = (o, camera, target = null) => { const left = renderer.compile(o, camera, target); return new Promise(done => { const look = () => { for (const m of left) { const p = renderer.properties.get(m).currentProgram; if (!p || p.isReady()) left.delete(m); } if (left.size) setTimeout(look, 10); else done(o); }; look(); }); };
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1;
  renderer.info.autoReset = false; if (query.get('dev') !== '1') renderer.debug.checkShaderErrors = query.has('check');      // asking for errors makes every program wait for the one before

  // ?story=off, ?place=..., ?dev=1 and every ?npc= go straight into the game without the opening
  // ?npc=off empties the place of people, creatures and episodes; ?npc=mobs of people only; ?npc=contest brings the old line-up
  const crowd = query.get('npc'), settings = createSettings(renderer.getContext()), quality = settings.level(), save = createSave({ fresh: query.has('fresh') });
  const player = createPlayer(), size = { w: 0, h: 0 };
  let wild = null, stage = null, scene = null, rig = null, camera = null, mirror = null, npcs = null, hud = null, input = null, ready = false, travelling = true, story = null, snap = true, wantRatio = 1, last = 0, raf = 0, bodily = false, viewSoon = null, settled = Promise.resolve();
  save.part(d => { if (wild?.gardener) (d.folk ||= {}).gardener = +wild.warm.toFixed(3); });
  // the view the player chose stays until he chooses again. A scene that needs his eyes borrows them, and gives the chosen view back once it has let go for a moment
  let chosen = save.data.view || save.data.at?.view || 'first', lent = false, insist = false, letGo = 0; save.part(d => { d.view = chosen; });
  function choose(v) { chosen = v; insist = lent; setView(v); }
  function lend(dt) { if (story?.eyes || game.faint.eyes) { letGo = 0.5; if (!lent) { lent = true; insist = false; } } else if (lent && (letGo -= dt) <= 0) lent = false; const v = lent && !insist ? 'first' : chosen; if (v !== rig.view || viewSoon && viewSoon !== v) setView(v); }
  const supports = new Set(['shadows', 'reflections', 'ao']);
  const resolution = createResolution(settings, r => { wantRatio = r; });

  const meter = { t: 0, n: 0, sum: 0, max: 0, fps: 0, ms: 0, worst: 0, calls: 0, triangles: 0 };
  const stats = () => ({ fps: meter.fps, ms: meter.ms, worst: meter.worst, calls: meter.calls, triangles: meter.triangles, width: canvas.width, height: canvas.height,
    pixelRatio: renderer.getPixelRatio(), level: settings.level(), geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, programs: renderer.info.programs.length,
    place: stage?.place.id, cut: stage?.cutaway.state(), view: rig.view, blend: rig.blend, zoom: rig.zoom, dist: rig.dist });

  rig = createCamera({ w: 9, d: 9, h: 4, wall: 0.2 }, EYE_HEIGHT); camera = rig.camera; const forge = createForge(renderer, camera);
  let lookingBeforeSettings = false;
  hud = createHud({ settings, act, supports, builtLevel: quality, stats, onPanel(open) {
    if (open) { lookingBeforeSettings = input.looking; input.releaseAll(); }
    else if (lookingBeforeSettings) { lookingBeforeSettings = false; input.capture(); }
  } });
  input = createInput(surface, {
    mouseLook: () => settings.raw.mouseLook && !travelling && !game.paused && !game.busy && !player.hold && document.getElementById('panel').hidden,
    lockError: () => hud.toast('Mouse look limited to the game window. Esc to release.'),
    onFire: () => game.fight.active && game.fight.attack(),
    isThird: () => rig.view === 'third', onStick: s => hud.stick(s), onAction: act });
  const game = createGame({ toast: hud.toast, quality, rig, player, input: () => input, hud: hudRoot, surface, save, go, ahead: id => { loadPlace(id).catch(() => {}); }, quiet: crowd === 'off', story: () => !!(story?.running || story?.telling || story?.active), today: query.get('happen'), after: query.has('after') ? query.get('after') !== '0' : null });
  // a tap on a creature chooses it and, unless a fight is on, walks up to it; in a fight that takes a tap on the one already chosen
  const walk = createWalk({ surface, hud: hudRoot, rig, player, input, stage: () => travelling ? null : stage, people: () => folkNow(), thin: () => game.thin.open ? game.thin.at : null,
    foe: { before: () => game.fight.target, still: m => game.fight.target === m, of: (e, was) => !game.tapUsed(e) ? null : game.fight.target && (game.fight.target === was || !game.fight.engaged) ? game.fight.target : 'chosen' },
    blocked: () => player.hold || game.paused || game.busy || stage.twin.switching || document.documentElement.classList.contains('scene') });
  let folkNow = () => [], ran = false, pinned = 0;
  // the place is built while the player reads and chooses
  const told = !crowd && !query.has('place') && query.get('story') !== 'off' && query.get('dev') !== '1', known = id => placeIds.includes(id) ? id : id === 'town' ? 'home' : 'ward';
  // The account connection must never hold up a local game or touch a test save.
  if (told && !['fresh','scene','test','soak','dev','at','happen','locks','check'].some(k => query.has(k))) {
    import('./cloud.js').then(m => m.connect(save, () => { if (ready && !travelling) stage?.twin.save(); })).catch(() => {});
  }
  let first = loadPlace(known(query.get('place') || save.data.place)), asked = null;
  if (told) asked = import('./story/index.js').then(({ createStory }) => { story = createStory({ save, game, rig, player, input: () => input, surface, hud: hudRoot, npcs: () => npcs, wild: () => wild, renderer, forge, boot, dress: redress }); game.view = v => { if (v === 'first') setView(v); }; return story.before(); });
  else heroIs(save.data.story?.hero);

  function applyFx() {
    const fx = settings.fx(), o = {}; for (const k of supports) if (k in fx) o[k] = fx[k];
    if (mirror) mirror.enabled = fx.reflections !== false; stage.lighting.applySettings(o); player.blob = fx.shadows === 'off'; stage.cutaway.refresh();
  }

  // Builds a place round the player, in reality, behind the picture. say(step, k 0..1, words): what the picture shows. asked: who the hero is, if somebody is still asking
  async function enter(place, at, say, asked = null) {
    const words = WORDS[place.id] || place.words || WORDS.ward, was = left(place); place.standAt?.(at === 'saved' && save.data.place === place.id && save.data.at || spotOf(place, at));
    scene = new THREE.Scene(); mirror = npcs = null; bodily = false; ripe = null; startPlain(true); await say(0.12, words.rooms); const here = scene;
    const worldNow = () => worldOf(place, was);
    const state = { get world() { return worldNow(); }, away: save.away(place.id) };
    const s = await mountPlace({ place, scene, renderer, quality, radius: PLAYER_RADIUS, store: save.store(place.id), state, compile: async ({ target = null, layer = null } = {}) => { if (layer === null) mark('compile'); if (work.covered && layer === null) { renderer.compile(here, camera); return; }
        const on = new THREE.Layers(), list = forge.meshes(here); if (layer !== null) on.set(layer); await forge.build(here, layer === null ? list : list.filter(q => q.o.layers.test(on)), turn, { whole: false, draw: false, target, wait: layer !== null }); },
      progress: async (step, k, part) => { say(k, words[step] + (part === undefined ? '' : ` ${Math.round(part * 100)}%`)); if (part === undefined) { mark(step); await breathe(); } } });
    if (asked) { mark('waiting'); heroIs(await asked); mark('asked'); work.covered = true; if (save.data.place && known(save.data.place) !== place.id) { s.dispose(); stage = null; return enter(await loadPlace(save.data.place), 'start', say); } }
    const { twin, lighting, cutaway } = s, saved = at === 'saved' && save.data.place === place.id && save.data.at, spot = saved || spotOf(place, at), body = player.enter(scene, s.world, spot);
    rig.setPlace(place.bounds, openAir(place)); rig.yaw = spot.yaw ?? 0; rig.pitch = 0; const adopt = lighting.adopt; lighting.adopt = (o, opts) => { twin.paintPerson(o); return adopt(o, opts); };
    lighting.setPlayer(body.object);
    // nothing that falls over may land on anyone
    const people = () => [{ x: player.pos.x, z: player.pos.z, r: PLAYER_RADIUS + 0.03 }, ...(npcs?.list || []).filter(n => n.here).map(n => ({ x: n.def.x, z: n.def.z, r: 0.3 })), ...game.bodies(), ...(story?.bodies() || []), ...(wild?.bodies?.() || [])];
    s.people = people; folkNow = () => people().slice(1); twin.start({ scene, renderer, camera, physics: s.world, player, cutaway, people, keyTarget: s.lighting.keyTarget, relight: place.relight }); stage = s;
    // whoever was met over there stands here for a moment, and runs for home
    let fright = null; if (place.keeper) twin.on(ev => { const k = game.fight.host; if (ev.type === 'switch' && ev.to === 'real') { if (ev.phase === 'start') fright = k?.met && (!k.rival || k.gone) ? { x: k.mob.x, z: k.mob.z, yaw: k.mob.yaw, kind: k.mob.kind } : null; else if (ev.phase === 'end' && fright && wild && !place.rival) { wild.bear.put(fright.x, fright.z, fright.yaw); wild.bear.flee(); fright = null; } else if (ev.phase === 'end' && fright && wild?.thief) { wild.thief(player.pos, rig.yaw, fright.kind); fright = null; } } }); s.mark(); s.home = place;
    await game.enter(s, body); await story?.enter(s);
    const all = twin.sim.world === 'magic' || worldNow() === 'magic', third = chosen === 'third' && !story?.active && !story?.eyes && !game.faint.eyes;
    if (all || third || story?.active || story?.needs) { await say(0.84, 'Waking the others'); if (travels && !all && !story?.active && !story?.needs) await clothe(s, turn); else await flesh(s, turn); if (all) {
        // Restoring magic builds both worlds here, before the normal ripen bar exists.
        await say(0.88, 'Preparing the other world');
        const phases = { grown: [0.72, 'Preparing the lighting'], finished: [0.84, 'Preparing transitions'], waves: [0.91, 'Preparing effects'] };
        await other(s, turn, travels ? null : { reach(name) {
          const [fraction, text] = phases[name];
          boot.step(text, restoringMagic ? fraction : 0.88 + (fraction - 0.6) * 0.1, 1400);
        } });
      } }
    s.wake(); await say(0.92, words.ready); size.w = 0; resize(true); applyFx(); if (third) setView('third'); rig.snap(); rig.update(0, player.pos, player.bob); player.update(0, { x: 0, y: 0 }, rig.yaw);
    mark('shaders'); await renderer.compileAsync(scene, camera); game.begin(); save.write(); snap = true; step(0); draw1(); await say(0.98, words.ready); step(0); draw1(); mark('seen');
    return s;
  }

  const dressed = (s, here, turn) => player.embody(here, async o => { s.twin.paintPerson(o, true); s.lighting.setPlayer(o); await forge.build(here, forge.meshes(o), turn, { whole: false, draw: false }); }, turn, quality);
  // the hero puts on something else (heroWears) where he stands
  async function redress() { const s = stage, old = player.character; if (!s || bodily !== s) return; const body = await dressed(s, scene, turn); if (!body) return; old.dispose?.(); game.body(body); game.fight.hold?.enter(body); }
  const spotOf = (place, at) => at?.x !== undefined ? at : place.spawns[at] || place.spawns.start, worldOf = (place, was) => !place.skin || crowd === 'off' && !save.data.places[place.id] ? 'real' : was || save.data.world;
  // The hero leaves. The place stays standing if it is finished and there is memory for it. Answers the world he is in.
  let ripe = null, travels = false; const kept = createKept({ limit: cacheBudget(quality, query.get('cacheMiB')), quality, free: throwAway });
  function left(destination) {
    kept.arriving(destination);
    const next = destination.id;
    if (!stage) return null; const s = stage, id = s.place.id, was = s.twin.world, keep = ripe === s && !lost && !s.twin.switching && !story?.active && bodily === s && kept.fits(id, next);
    s.twin.save(); game.leave(); story?.leave(); story?.ui.telling(false); npcs?.dispose(); if (wild && !(keep && wild.stays)) { wild.dispose(); wild = null; } stage = npcs = null; s.folk = null; const travel = game.keep();
    if (!keep) { mirror?.dispose(); wild = null; mirror = null; pool.empty(); s.dispose(travel, forge.shelve); forge.leave(travel); forge.trim(); kept.room(next); return was; }
    s.lighting.sleepShadows?.();
    const body = player.leave(), own = [body.character.object, body.shadow, ...pool.all.flatMap(i => [i.person.object, i.shadow]), ...(wild ? [wild.group] : []), ...(mirror ? [mirror.quad] : [])], gone = s.sleep(own, travel);
    const h = { id, s, scene, body, looks: heroNow(), mirror, wild, people: pool.pack(), made: forge.pack(gone, s.kinds ||= new Map()), look: packLook(), uniforms: pack() }; if (mirror) { mirror.enabled = false; mirror.sleep(); } wild = mirror = null; kept.put(h, s.weigh(travel)); kept.room(next); return was;
  }
  // lets go of a place that was kept, while another one or none is on the screen
  function throwAway(h) {
    const now = pack(), look = packLook(), travel = game.keep(); unpack(h.uniforms); unpackLook(h.look); h.mirror?.dispose(); h.wild?.dispose(); pool.empty(h.people); h.body.character.dispose?.(); h.s.dispose(travel, forge.shelve); forge.leave(travel, h.made.made); forge.drop(h.made); unpack(now); unpackLook(look);
  }
  // Back in a place that was kept. Whoever is about there is new, as on any arrival; everything heavy is still there.
  // Its stage gets a new name: whatever was still going on when it was left compares the stage, and ends.
  async function back(h, at) {
    const place = h.s.home, was = left(place), s = h.s = Object.defineProperties({}, Object.getOwnPropertyDescriptors(h.s)); ripe = null; ({ scene, mirror, wild } = h); unpack(h.uniforms); unpackLook(h.look); pool.unpack(h.people); forge.unpack(h.made); s.place = place;
    s.back({ world: worldOf(place, was), away: save.away(place.id) }); const spot = spotOf(place, at), body = player.back(h.body, s.world, spot), here = scene; stage = s; bodily = s; folkNow = () => s.people().slice(1);
    rig.setPlace(place.bounds, openAir(place)); rig.yaw = spot.yaw ?? 0; rig.pitch = 0; await game.enter(s, body); await story?.enter(s); if (h.looks !== heroNow()) await redress();
    await folk(s, here, turn); mark('people'); await game.arm(turn); mark('armed');
    if (s.twin.open) { await story?.grown?.(s); mark('grown'); await game.warm(forge, turn, mirror?.target); mark('open'); }
    // Leaving removes errands even when the room stays cached. The garden unit skips game.warm.
    else if (!s.place.skin) await game.happen.grow(forge, turn);
    await game.settle(turn); await story?.settle?.(turn);
    size.w = 0; resize(true); applyFx(); rig.setView(rig.view); s.lighting.setView?.(rig.view); rig.snap(); rig.update(0, player.pos, player.bob); player.update(0, { x: 0, y: 0 }, rig.yaw);
    await renderer.compileAsync(scene, camera); game.begin(); save.write(); snap = true; step(0); draw1(); mark('seen'); ripe = s; return s;
  }

  // The body and the people. They come in quietly: their shaders are built before they are shown.
  async function flesh(s, turn) { const here = scene; await clothe(s, turn); if (s.peopled) return; s.peopled = true; await folk(s, here, turn); mark('people'); }
  async function clothe(s, turn) {
    if (bodily === s) return; const here = scene;
    const body = await dressed(s, here, turn); if (!body) throw CANCELLED; game.body(body); await turn(true);
    if (s.place.mirror) { const { createMirror } = await import('./engine/mirror.js'); await turn(); const m = createMirror({ renderer, scene, player, rig, quality }, s.place.mirror); await forge.build(here, forge.meshes(here), turn, { whole: false, draw: false, target: m.target }); mirror = m; mirror.enabled = settings.fx().reflections !== false; }
    if (s.lighting.caster) await forge.build(here, forge.meshes(body.object).map(({ o }) => ({ o, m: s.lighting.caster })), turn, { whole: false, draw: false, target: true });
    if (s.cutaway.variants) { await forge.build(here, s.cutaway.variants(), turn, { whole: false }); await turn(true); if (s.lighting.backdrop) forge.touch(here, [], s.lighting.backdrop); } bodily = s; if (viewSoon) { const v = viewSoon; viewSoon = null; setView(v); }
  }
  async function folk(s, here, turn) {
    const adopt = s.lighting.adopt;
    if (s.place.people && crowd !== 'off' && crowd !== 'mobs') {
      const { createNpcs } = await import('./engine/npcs.js'); await turn(); npcs = createNpcs({ scene, camera, surface, world: s.world, player, lighting: { adopt }, quality, labels: hudRoot, contest: crowd === 'contest', turn, prepare: async o => { await forge.build(here, forge.meshes(o), turn, { whole: false, draw: false }); if (mirror) await forge.build(here, forge.meshes(o), turn, { whole: false, draw: false, target: mirror.target }); } }); game.people(npcs);
      await npcs.load();
    }
    // the animals of the place live in reality only
    if (s.place.animals && crowd !== 'off' && !wild) {
      const { createWildlife } = await import('./wildlife/index.js'); await turn(true); const nest = new THREE.Group(); nest.userData.dynamic = true; const w = await createWildlife({ turn, scene: nest, place: s.place, lighting: { adopt, addBody: s.lighting.addBody }, paint: o => s.twin.paintPerson(o, true) }); await turn(true);
      await forge.build(here, forge.meshes(nest), turn, { whole: false }); if (scene !== here) return; here.add(nest); wild = { stays: true, group: nest, bear: w.bear, update: (...a) => w.update(...a), dispose() { w.dispose(); nest.removeFromParent(); } };
    }
    if (s.place.folk && crowd !== 'off') {
      const f = await s.place.folk({ camera, surface, world: s.world, player, rig, twin: s.twin, lighting: { adopt, addBody: s.lighting.addBody }, quality, labels: hudRoot, warm: save.data.folk?.gardener || 0, turn, busy: game.tapUsed, prepare: o => forge.build(here, forge.meshes(o), turn, { whole: false }), say: (text, kind, index, who = 'gardener') => game.say(who, text, kind, index), data: save.data, door: s.built.door, custody: game.after, sound: (n, d) => game.sound(n, d), noise: (n, at) => game.noise?.(n, at), found: id => game.found(id), choose: (l, f) => game.ui.ways(l, f, true), seen: () => s.seen });
      if (scene !== here) { f.dispose(); return; } here.add(f.group); wild = s.folk = f; for (const n of f.gardener?.list || []) if (save.data.story?.walks?.done?.merv) { n.def.label = n.label = 'Merv'; n.tag.textContent = 'Merv'; }
    }
  }
  // The other world of this place and everything a fight takes, down to the last shader. Only then may the world change.
  async function other(s, turn, bar = null) {
    if (s.twin.open || s.twin.never) return; if (!s.place.skin) { s.twin.close(); await game.happen.grow(forge, turn); return; } const here = scene; await game.arm(turn); forge.hold(here);
    if (await s.grow(turn, game.shine)) {
      mark('grown'); bar?.reach('grown'); await story?.grown?.(s); await forge.finish(here, turn, s.cutaway.variants ? s.cutaway.variants().map(v => v.m) : [], mirror?.target); mark('finished'); bar?.reach('finished');
      if (s.cutaway.variants) await forge.build(here, s.cutaway.variants(), turn); await forge.build(here, s.twin.waves(), turn); if (mirror) await forge.build(here, [...forge.meshes(here), ...s.twin.waves()], turn, { draw: false, target: mirror.target }); mark('waves'); if (!travels) bar?.reach('waves');
      await game.warm(forge, turn, mirror?.target); await turn(true); s.twin.setOpen(); mark('open');
    }
  }
  // All the work that is left, while the place stands still
  async function ripen(s, bar) {
    const now = turnWhile(() => stage === s && !lost);
    try { await flesh(s, now); bar.reach('people'); await other(s, now, bar); bar.reach('open'); await s.twin.pieces(now); await game.settle(now); await story?.settle?.(now); await renderer.compileAsync(scene, camera); ripe = s; await exitsPainted(s, now); mark('settled'); bar.reach('settled'); }
    catch (e) { if (e !== CANCELLED) console.error('ward: not everything could be made ready', e); if (stage === s && !s.twin.open) s.twin.close(); }
  }
  const exitsPainted = (s, turn) => paintExits(s.place.doors, quality, turn, id => kept.has(id));
  // What can wait, in the order in which it may be wanted.
  function settle(s, next) {
    // still: also waits while a scene is told at home, unless the scene itself needs the other world
    const now = turnWhile(() => stage === s && !lost), still = async force => { while (story?.telling && !s.twin.wanted && stage === s) await new Promise(r => setTimeout(r, 250)); await now(force); }, step = async f => { try { return await f(); } catch (e) { if (e !== CANCELLED) throw e; return CANCELLED; } };
    return settled = (async () => {
      const r = await step(async () => {
        await flesh(s, now); next?.(); await now(true); if (ripe !== s) { if (story?.telling) { await game.settle(now); await now(true); } await other(s, still); await still(true); await s.twin.pieces(still); await game.settle(still); await story?.settle?.(now); mark('settled'); ripe = s; }
        const exits = new Map();
        for (const { to } of s.place.doors) if (to !== s.place.id && !(['site', 'docks'].includes(to) && game.after.bars({ to })) && placeIds.includes(to) && !kept.has(to) && !exits.has(to)) {
          await still(true);
          exits.set(to, await early(to, still));
        }
        mark('next');
        const active = () => stage === s && !lost && !travelling && !story?.telling;
        if (active()) prepareExits(exits, quality, active).catch(e => console.warn('Exit preparation', e));
      });
      if (r !== CANCELLED && stage === s && !travelling) window.__ready = true;
    })().catch(e => { console.error('ward: not everything could be made ready', e); if (stage === s && !s.twin.open) s.twin.close(); window.__ready = true; });
  }

  // Through a door: the picture of the other place, then the place.
  async function go(id, at) {
    if (travelling) return false; travelling = true; window.__ready = false; walk.stop(); input.releaseAll(); player.autorun = false; hud.setAutorun(false);
    const h = kept.has(id) && kept.take(id); let s; travels = true;
    if (h) { step(0); draw1(); boot.still(canvas, true); boot.step((WORDS[id] || WORDS.ward).ready, 0.02, 1); await shown1(); boot.step((WORDS[id] || WORDS.ward).ready, 0.9, 900); work.covered = true; work.slice = 60; try { s = await back(h, at); } catch (e) { console.error('ward: made anew', id, e); npcs?.dispose(); npcs = stage = null; wild = mirror = null; pool.empty(); h.s.dispose(game.keep(), forge.shelve); forge.leave(game.keep()); } }
    if (!s) {
      const t0 = performance.now(), bar = createBar(boot), soon = loadPlace(id); await boot.cover(id); bar.start(id); work.covered = true; work.slice = 60; const place = await soon; bar.reach('leave');
      s = await enter(place, at, async (k, text) => { bar.say(text); const n = { [WORDS[place.id]?.rooms]: 'leave' }[text] || (k === 0.25 ? 'rooms' : k === 0.42 ? 'things' : k === 0.5 ? 'light' : k === 0.82 ? 'ready' : ''); if (n) bar.reach(n); await breathe(); }); bar.reach('seen');
      // the picture must be over the game before the canvas changes under it; and what the hero does not see yet, because his eyes are shut, is not shown
      const lids = document.querySelector('#lids'), hidden = game.faint.on || lids && !lids.hidden; await new Promise(r => setTimeout(r, Math.max(0, 380 - performance.now() + t0))); if (!hidden) { draw1(); boot.still(canvas); }
      await ripen(s, bar); if (stage === s && !lost) { snap = true; step(0); draw1(); } bar.end();
    }
    travels = false; await shown1(); resolution.skip(); last = 0; travelling = false; work.covered = false; work.slice = 28; boot.open(); run(); settle(s, () => story?.begin()); return true;
  }
  const shown1 = () => new Promise(r => { const t = setTimeout(r, 120); requestAnimationFrame(() => { clearTimeout(t); setTimeout(r); }); });

  function resize(force) {
    const w = surface.clientWidth, h = surface.clientHeight;
    if (!w || !h || w === size.w && h === size.h) return;
    size.w = w; size.h = h; renderer.setSize(w, h, false); rig.resize(w, h); hud.relayout(); resolution.skip();
    if (ready && !travelling && force !== true) { step(0); draw1(); }      // resizing blanks the canvas, so redraw before the browser paints
  }
  function setView(v) {
    if (v === rig.view) { viewSoon = null; return; } if (v === 'third' && bodily !== stage && ready) { viewSoon = v; return; } viewSoon = null;
    if (v === 'third') { rig.tilt = 0; if (rig.blend === 0) player.face(rig.yaw); } else rig.pitch = 0;
    rig.setView(v); input.viewChanged(); hud.setView(v); stage?.lighting.setView?.(v);
  }
  function act(a) {
    if (a === 'view') choose((viewSoon || rig.view) === 'first' ? 'third' : 'first');
    else if (a === 'autorun') {
      player.autorun = !player.autorun;
      hud.setAutorun(player.autorun);
      hud.toast(player.autorun ? 'Auto-move on' : 'Auto-move off', 900, true);
    } else if (a === 'sprint') {
      player.sprint = !player.sprint;
      hud.setSprint(player.sprint);
      hud.toast(player.sprint ? 'Run on' : 'Run off', 900, true);
    }
    else if (a === 'fullscreen') hud.fullscreen();
    else if (a === 'settings') hud.openPanel();
    else if (a === 'close') hud.openPanel(false);
  }

  // one part that stumbles must not stop the picture: it is told once and the rest goes on
  const told1 = new Set(); function safely(name, f) { try { f(); } catch (e) { const k = name + e.message; if (!told1.has(k)) { told1.add(k); console.error('ward: ' + name, e); } } }
  function step(real) {
    const { twin, cutaway } = stage, dt = game.pace(real); renderer.info.reset(); twin.resize(canvas.height);
    if (wantRatio !== renderer.getPixelRatio()) renderer.setPixelRatio(wantRatio);
    const look = input.takeLook(), looking = !!(look.x || look.y); if (looking) rig.look(look.x, look.y, settings.raw.sens);
    const z = input.takeZoom(); if (z && rig.view === 'third') rig.zoomBy(z);
    if (player.autorun && !player.hold && !game.paused && player.speed < 0.25) { if ((pinned += real) > 2.5) player.autorun = false; } else pinned = 0; safely('before', () => game.before(real, looking || input.pinching)); safely('view', () => lend(real)); safely('steer', () => story?.steer(real, looking)); safely('walk', () => walk.update(real, looking)); player.update(dt, input.movement(), rig.yaw); if (ran !== player.autorun) hud.setAutorun(ran = player.autorun);
    safely('ring', () => walk.draw(real, size.w, size.h, looking)); rig.update(real, player.pos, player.bob); player.show(camera, rig.blend);
    cutaway.update(camera.position, rig.focus, rig.blend, rig.dist, real, snap, settings.raw.wallOpacity / 100); snap = false;
    safely('people', () => npcs?.update(real)); if (wild) safely('wild', () => { const real1 = twin.world === 'real' && !twin.switching; wild.group.visible = real1; if (real1) wild.update(dt, { x: player.pos.x, z: player.pos.z, loud: player.speed > 2.6 }, camera); }); safely('twin', () => twin.update(dt)); safely('game', () => game.update(dt, camera, real, size.w, size.h)); game.fight.shake(camera); safely('story', () => story?.update(real, camera));
    safely('stage', () => stage.update(real, camera, player.pos, rig.blend > 0));
    hud.onDark(twin.world === 'magic' || rig.view === 'third' && rig.zoom > 0.78);
  }
  function draw1() {
    forge.drawn(() => { mirror?.update(camera); renderer.render(scene, camera); });
    meter.calls = renderer.info.render.calls; meter.triangles = renderer.info.render.triangles;
  }
  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (lost || travelling) { last = 0; return; }
    const ms = last ? now - last : 16.7, limit = settings.raw.fps;
    if (last && limit && ms < 1000 / limit - 2.5) return;
    last = now;
    step(Math.min(0.1, ms / 1000)); draw1();
    resolution.sample(ms);
    meter.n++; meter.sum += ms; meter.max = Math.max(meter.max, ms);
    if (now - meter.t > 500) { meter.ms = meter.sum / meter.n; meter.fps = 1000 / meter.ms; meter.worst = meter.max; meter.t = now; meter.n = meter.sum = meter.max = 0; }
  }
  const run = () => { cancelAnimationFrame(raf); last = 0; resolution.skip(); if (!document.hidden) raf = requestAnimationFrame(frame); };

  resolution.restart(); work.covered = !told; work.ms = told ? 8 : 3;      // the choice screen is drawn while the ward is built
  first = await first;
  const warmHome = first.id === 'home' && query.get('startup') !== 'early';
  const restoringMagic = warmHome && save.data.world === 'magic';
  await enter(first, query.get('at') || (query.has('place') ? 'start' : 'saved'), async (k, text) => {
    boot.step(text, restoringMagic && k >= 0.92 ? k : warmHome ? k * 0.65 : k); await breathe();
  }, asked);
  if (warmHome && stage.place.id === 'home' && !story?.active && !story?.telling) {
    // Shader work can block the first few turns after a refresh on mobile.
    // Use the travel path so compilation runs in batches while the cover is up.
    const progress = {
      people: [0.76, 'Preparing the house'], grown: [0.84, 'Preparing the lighting'],
      finished: [0.9, 'Preparing transitions'], waves: [0.95, 'Preparing effects'], open: [0.98, 'Finishing up'], settled: [1, 'Ready'],
    };
    work.covered = true;
    if (!restoringMagic) boot.step('Getting everyone ready', 0.7, 700);
    await ripen(stage, { reach(name) {
      if (restoringMagic && name !== 'settled') return;
      const [fraction, text] = progress[name];
      boot.step(text, fraction, 800);
    } });
    if (!lost) { snap = true; step(0); draw1(); }
  } else if (stage.place.id !== 'ward') await exitsPainted(stage, turn);

  window.__ward = { story, forge, get settled() { return settled; }, get kept() { return kept; },
    get scene() { return scene; }, camera, renderer, player, rig, input, walk, settings, game, supports, step, setView: choose, act, stats, go, draw: draw1,
    get stage() { return stage; }, get world() { return stage.world; }, get cutaway() { return stage.cutaway; }, get lighting() { return stage.lighting; }, get mirror() { return mirror; }, get wild() { return wild; }, get npcs() { return npcs; }, get twin() { return stage.twin; }, get registry() { return stage.registry; },
    pose({ x, z, yaw, pitch, zoom, view, tilt } = {}) {
      if (x !== undefined || z !== undefined) player.teleport(x ?? player.pos.x, z ?? player.pos.z);
      if (view) choose(view);
      if (yaw !== undefined) { rig.yaw = yaw; player.face(yaw); }
      if (pitch !== undefined) rig.pitch = pitch;
      if (tilt !== undefined) rig.tilt = tilt;
      if (zoom !== undefined) rig.setZoom(zoom);
      rig.snap(); snap = true; step(0); draw1();
    },
  };
  if (query.get('dev') === '1') (await import('./game/dev.js')).devTools({ game, camera, surface, hud: hudRoot, player, ward: window.__ward, places: placeIds, loadPlace });
  settings.onChange(k => { if (k === 'preset' || k === 'scale') resolution.restart(); if (stage && (k === 'preset' || supports.has(k))) applyFx(); resolution.skip(); last = 0; });
  new ResizeObserver(() => resize()).observe(surface); addEventListener('resize', () => resize());
  addEventListener('orientationchange', () => { input.releaseAll(); setTimeout(resize, 120); setTimeout(resize, 450); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && stage) stage.twin.save(); run(); }); addEventListener('pageshow', run); addEventListener('pagehide', () => { if (stage) stage.twin.save(); });
  travelling = false; work.covered = false; work.ms = 3; last = 0;
  const shown = () => { if (ready) return; ready = true; window.__seen = true; if (story?.active) story.begin(); boot.done(); settle(stage, () => { if (!story?.active) story?.begin(); }); };
  requestAnimationFrame(shown); setTimeout(shown, 1500);     // the timer covers a tab opened in the background
  run();
}
start().catch(e => { console.error(e); boot.fail(e); });

import * as THREE from 'three';
import * as ui from './ui/index.js';
import * as audio from './audio/index.js';
import { buildWorld } from './world/airport.js';
import { createPlane } from './plane/index.js';
import { params, createRenderer, pickQuality, createFpsGovernor, followSun, showFatal, isMobile } from './core/renderer.js';
import { Aircraft } from './flight/aircraft.js';
import { Autopilot } from './flight/autopilot.js';
import { Traffic, AXES } from './flight/traffic.js';
import { circuitRoute, runwayEnd, fromRunway } from './flight/routes.js';
import * as layout from './world/layout.js';
import { createMarkers } from './assist/markers.js';
import { planLandAhead, createLandButton, collectTrees } from './assist/landahead.js';
import { createControls } from './flight/controls.js';
import { contextButton, findPad, CONVERT as STOVL } from './flight/stovl.js';
import { createFlightCamera, fitFov } from './flight/cameras.js';
import { createHUD } from './flight/hud.js';
import { createGameHUD } from './hud/index.js';
import { createQuitConfirm } from './hud/quit.js';
import { createAttract } from './flight/attract.js';
import { V3, Quat, KT, FT, clamp } from './flight/vmath.js';
import { createWiring } from './core/wiring.js';
import { createTakeoffCoach } from './core/takeoffcoach.js';
import { loadCareer, finishZone, DEFAULT_SPOT } from './game/index.js';
import { createFX } from './fx/index.js';
import { createStory } from './story/index.js';
import { configureRadio } from './radio/index.js';
import { saveSettings, hasProfile } from './ui/store.js';
import { createKingdom, bootAirport } from './map/index.js'; // MAP (D29 Kingdom Map, docs/MAP.md)
import { aiPool } from './world/aipool.js'; // WORLD
import { createAutoButton } from './flight/autobtn.js'; // CONTROLS (D37)
import { createMouseAim, fromBody } from './flight/mouseaim.js'; // CONTROLS
import { createBoarding } from './world/boarding.js'; // STAIRS (A6)
import { createCargoDrops } from './world/cargodrop.js'; // STAIRS (A6 / D39)
import { cargoContext } from './flight/cargo.js'; // STAIRS
const AUTO_COUNTDOWN = 10; // CONTROLS (D37): the player's AUTO countdown (s) after letting go of the stick; AI keep OVERRIDE.wait 1.5 s

const AUTO = params.get('auto') === '1';
const SHOT = params.get('shot') === '1';
const TIMESCALE = Math.min(8, Math.max(0.1, +params.get('timescale') || 1));
const S = { mode: 'boot', paused: false, view: 'chase', player: null, log: [], respawnT: 0, startT: 0 };
let R, scene, camera, world, env, traffic, attract, controls, hud, ghud, markers, land, fcam, sunFollow, gov, wiring, career, engine = null, fx = null, story = null, SET = null, toCoach = null;
let kingdom = null; // MAP
let autoBtn = null, mouseAim = null; // CONTROLS
let boarding = null, cargo = null; // STAIRS
// settings are read every frame; ui.getSettings() parses localStorage, so keep a copy (refreshed in onSettings)
const settings = () => (SET ||= ui.getSettings());
const aiVoices = new Map(), errSeen = new Set();
const tmpP = new V3(), tmpQ = new Quat();

const log = (type, data = {}) => { S.log.push({ t: +(performance.now() / 1000).toFixed(1), ...data, type }); if (S.log.length > 200) S.log.shift(); };

const nextPaint = () => new Promise((r) => { requestAnimationFrame(() => setTimeout(r, 0)); setTimeout(r, 150); });

async function boot() {
  try { career = loadCareer(); } catch (e) { career = undefined; }
  ui.initUI({ onPlay, onSettings, onProfile, onResume, onQuit, confirmQuit, onSound: (k) => audio.playUI(k), career, onOnline, onStory, onIntro: watchIntro });
  try { ui.setOnlineAvailable?.(!!params.get('net')); } catch (e) { /* */ }
  if (!params.get('net') && location.hostname === 'games.br8t.com') fetch('/gms/3d/krayzee/net/health', { cache: 'no-store' }).then((r) => r.ok && ui.setOnlineAvailable?.(true)).catch(() => {}); // ACCESS: Online goes live once the room server answers (D36)
  ui.setLoading(0.05, 'Warming up the engines');
  try { audio.initAudio(); audio.setVolumes(ui.getSettings()); } catch (e) { console.warn('audio', e); }
  const set0 = settings();
  const qpick = pickQuality(set0.quality);
  const quality = qpick.tier;
  // Scene content (trees, decals, plane detail) is built once: auto uses high on desktop, low on phones (D6 steps the renderer).
  const contentQ = isMobile() ? 'low' : qpick.auto ? 'high' : quality; // PERF #7: phones never build desktop content
  S.contentQ = contentQ;
  S.view = params.get('view') || set0.view || viewList()[0];
  if (SHOT) document.documentElement.classList.add('krz-shot');

  const canvas = document.getElementById('krz-canvas');
  R = createRenderer(canvas, quality, { antialias: !(params.get('lite') === '1' || set0.quality === 'low') });
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.4, 24000);
  const overlay = document.getElementById('krz-overlay');
  R.onResize.push((w, h) => { camera.aspect = w / h; if (S.mode === 'play') fcam.fit(); else fitFov(camera, 70, 45, 85); });
  R.resize();

  ui.setLoading(0.15, 'Painting the runway');
  await nextPaint();
  bootAirport(params.get('airport'), aircraftType()); // MAP: ?airport=<id> starts there (C-Tower 1 otherwise)
  world = await buildWorld(scene, R.renderer, { quality: contentQ, onProgress: (f, label) => ui.setLoading(0.15 + 0.35 * f, label) });
  env = { groundHeightAt: world.groundHeightAt, surfaceAt: world.surfaceAt, colliders: world.colliders || [] };
  try { world.trees = collectTrees(world); } catch (e) { console.warn('collectTrees', e); }
  try { env.treeTop = treeTopFn(world.debug?.trees); } catch (e) { console.warn('treeTop', e); }
  if (world.setQuality) {
    const setQ = R.setQuality;
    R.setQuality = (q) => { setQ(q); try { world.setQuality(q); } catch (e) { console.warn('world.setQuality', e); } try { fx?.setQuality(q); } catch (e) { /* */ } };
    try { world.setQuality(R.quality); } catch (e) { /* */ }
  }
  try { fx = createFX({ scene, camera, renderer: R.renderer, quality: R.quality, world }); } catch (e) { console.warn('fx', e); fx = null; }
  traffic = new Traffic(env);
  ui.setLoading(0.5, 'Waking the tower');
  await nextPaint();
  const overlayEl = document.getElementById('krz-overlay');
  hud = createHUD(overlayEl);
  hud.setVisible(false);
  ghud = createGameHUD(overlayEl, { getSettings: ui.getSettings, coachForce: params.get('coach') === '1', onTarget: (t) => { S.oppTarget = t; }, onFinish: demandIt, onTakeoff: demandTakeoff, onSkip: skipToRunway,
    onReel: (on) => { S.reelOpen = on; }, onDifficulty: setDifficulty, onAircraft: setAircraft });
  try { toCoach = createTakeoffCoach({ force: params.get('coach') === '1' }); } catch (e) { toCoach = null; }
  configureRadio({ deferLoad: true }); // barks + clip manifest load after the first menu frame (or on first use)
  wiring = createWiring({ ui, audio, world, traffic, hud, ghud, career, log });
  attract = createAttract({ scene, traffic, env, createPlane, quality: contentQ, max: params.get('lite') === '1' ? 3 : 4,
    onRig: (rig) => applyEnv(rig), onSpawn: (e) => { wiring.addAI(e); fx?.track(e.ac.id, { rig: e.rig, ac: e.ac }); }, onDespawn: (e) => { wiring.removeAI(e); fx?.untrack(e.ac.id); }, activeEnd: () => wiring.activeEnd(), types: aiPool(['c172', 'c172', 'tiger', 'bathtub', 'cub', 'pitts']) }); // WORLD: types the airport fits
  await attract.start();
  ui.setLoading(0.8, 'Briefing the pilots');
  await nextPaint();

  mouseAim = createMouseAim({ canvas, overlay, getSettings: settings, isPlaying: () => S.mode === 'play' && !S.paused && !!S.player }); // CONTROLS
  controls = createControls({
    root: overlay, getSettings: settings, getDifficulty: () => (S.player ? wiring.difficulty : null),
    mouseAim, onAuto: () => autoBtn && S.player && !S.paused && onAutoTap(autoBtn.state), getAutoOff: () => !!S.player?.autoOff, // CONTROLS
    onView: () => { const v = viewList(); setView(v[(v.indexOf(S.view) + 1) % v.length]); },
    onPause: pause,
    onFullscreen: toggleFullscreen,
    onThrottleAuto: autoThrottle,
  });
  if (!document.fullscreenEnabled) controls.el.querySelector('[data-act="fs"]').hidden = true;
  controls.setVisible(false);
  // ASSIST (D12 markers, D13 LAND): docs/ASSIST.md §1
  const st0 = ui.getSettings();
  markers = createMarkers({ container: overlay, camera, units: st0.units, traffic: st0.trafficMarkers !== false, getOrigin: () => S.player?.ac.pos ?? camera.position,
    avoid: ['.krz-r-btn', '.krz-r-tower', '.krz-land', '.krz-autobtn', '.krz-top-l', '.krz-top-r', '.krz-prompt', '.krz-finish', '.krz-gbtn'] });
  land = createLandButton({ container: overlay, stickRight: st0.stickRight, onPress: onLandPress, onContext: (k, st) => (S.player?.ac.P.stovl ? onStovlPress(k, st) : onCargoPress(k, st)) }); // STAIRS: + the Herc's drop
  // portrait AUTO sits beside LAND: its width must follow a relabel before the next paint, not a frame or a timer later
  new ResizeObserver(() => { const w = land.el.offsetWidth; if (w && w !== S.landW) { S.landW = w; document.documentElement.style.setProperty('--krz-land-w', w + 'px'); } }).observe(land.el);
  boarding = createBoarding(); cargo = createCargoDrops({ scene }); // STAIRS
  markers.setVisible(false); land.setVisible(false);
  autoBtn = createAutoButton({ root: overlay, onTap: onAutoTap }); autoBtn.setSide(!!st0.stickRight); // CONTROLS (D37)
  fcam = createFlightCamera(camera, env);
  sunFollow = world.setShadowFocus ? (p) => world.setShadowFocus(p.x, p.z, S.player ? R.tier.shadowBox : 160) : followSun(world.sun, R);
  gov = createFpsGovernor(R, { enabled: qpick.auto });
  fitFov(camera, 70, 45, 85);
  attract.updateCamera(0.016, camera);
  // PERF #5: parallel compile (KHR_parallel_shader_compile) and a repaint of the loading bar instead of one frozen task
  try { await Promise.race([R.renderer.compileAsync ? R.renderer.compileAsync(scene, camera) : R.renderer.compile(scene, camera), new Promise((r) => setTimeout(r, 4000))]); } catch (e) { /* compile is an optimisation only */ }

  try {
    story = createStory({
      game: window.__game, scene, camera, env, createPlane, prepareRig: applyEnv,
      getProfile: ui.getProfile, getLivery: ui.getLivery || ui.getProfile, getSettings: settings,
      quality: S.contentQ, parent: document.body, isOnline: () => S.playMode === 'online', log: (t, d) => log(t, d),
    });
  } catch (e) { console.warn('story', e); story = null; }
  // MAP (D29): Kingdom Map, destinations and magic-cloud airport swaps (js/map/index.js)
  try {
    kingdom = createKingdom({ S, overlay, scene, renderer: R.renderer, camera, env, attract, traffic, wiring, hud, log, getWorld: () => world, adoptWorld,
      buildWorld: (o) => buildWorld(scene, R.renderer, { quality: S.contentQ, ...o }), placePlayer: () => placePlayer(null), anchor: () => story?.toggle?.el });
    kingdom.afterBoot();
  } catch (e) { console.warn('kingdom', e); kingdom = null; }

  S.mode = 'attract';
  let last = performance.now();
  R.renderer.setAnimationLoop((now) => {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const c0 = performance.now();
    try { frame(dt); S.cpuMs = performance.now() - c0; } catch (e) {
      const k = String(e);
      if (!errSeen.has(k)) { errSeen.add(k); console.error(e); log('error', { msg: k }); }
    }
  });
  window.__krayzeeReady = true;
  import('./game/access.js').then((m) => (window.__access = m.access()).probe()).catch(() => {}); // ACCESS: br8t Pass probe, once (docs/ACCESS.md)
  ui.setLoading(1, 'Cleared for take-off');
  if (AUTO || params.get('start') === 'free') { ui.enterGameplay(); onPlay('free'); }
  else if (story && params.get('mission')) { ui.enterGameplay(); startMission(+params.get('mission') || 1); }
  else if (story && (params.get('intro') === '1' || firstLaunch())) { ui.enterGameplay(); story.playIntro({ onDone: () => ui.showMenu() }); }
  else ui.showMenu();
  requestAnimationFrame(() => setTimeout(() => wiring.radio?.load?.(), 400));
}

// Canopy height under (x, z) from the world's tree table (x, y, z, height, widthScale, …), for the chase camera.
function treeTopFn(T) {
  if (!T?.data) return null;
  const d = T.data, st = T.stride || 10, n = T.count ?? Math.floor(d.length / st), C = 24, grid = new Map();
  const key = (ix, iz) => (ix + 4096) * 8192 + (iz + 4096);
  for (let i = 0; i < n; i++) {
    const o = i * st, k = key(Math.floor(d[o] / C), Math.floor(d[o + 2] / C));
    let a = grid.get(k); if (!a) grid.set(k, (a = [])); a.push(o);
  }
  return (x, z, pad = 0) => {
    let top = -Infinity;
    const ix = Math.floor(x / C), iz = Math.floor(z / C);
    for (let gz = iz - 1; gz <= iz + 1; gz++) for (let gx = ix - 1; gx <= ix + 1; gx++) {
      const a = grid.get(key(gx, gz)); if (!a) continue;
      for (const o of a) {
        const h = d[o + 3], r = 0.55 * h * (d[o + 4] || 1) + pad, dx = d[o] - x, dz = d[o + 2] - z;
        if (dx * dx + dz * dz < r * r) top = Math.max(top, d[o + 1] + h * 1.15);
      }
    }
    return top;
  };
}

// MAP: a swapped-in airport's world replaces the old one everywhere main holds it (the old one is already disposed)
function adoptWorld(w) {
  world = w;
  env.groundHeightAt = w.groundHeightAt; env.surfaceAt = w.surfaceAt; env.colliders = w.colliders || [];
  try { world.trees = collectTrees(world); } catch (e) { console.warn('collectTrees', e); }
  try { env.treeTop = treeTopFn(world.debug?.trees); } catch (e) { env.treeTop = null; }
  try { world.setQuality(R.quality); } catch (e) { /* */ }
  try { fx?.dispose(); fx = createFX({ scene, camera, renderer: R.renderer, quality: R.quality, world }); fx.setView?.(S.view); } catch (e) { console.warn('fx', e); fx = null; }
  for (const e of traffic.list) {
    e.rig?.root.traverse((o) => { for (const m of [].concat(o.material || [])) if (m?.isMeshStandardMaterial && m.envMap) { m.envMap = world.envMap; m.needsUpdate = true; } });
    if (fx && e.rig) fx.track(e.player ? 'player' : e.ac.id, { rig: e.rig, ac: e.ac, player: !!e.player });
  }
  if (spotMark) spotMark.position.set(DEFAULT_SPOT.x, world.groundHeightAt(DEFAULT_SPOT.x, DEFAULT_SPOT.z), DEFAULT_SPOT.z);
}

export function applyEnv(rig) {
  if (!world?.envMap) return;
  rig.root.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of [].concat(o.material)) if (m && 'envMap' in m && !m.envMap && m.isMeshStandardMaterial) { m.envMap = world.envMap; m.needsUpdate = true; }
  });
}

// ---------------- play ----------------
async function onPlay(mode) {
  if (S.player || S.starting) return;
  S.starting = true;
  S.playMode = mode;
  try {
    const livery = ui.getLivery ? ui.getLivery() : ui.getProfile();
    const type = aircraftType();
    const rig = await createPlane({ type, livery, quality: S.contentQ === 'low' ? 'low' : 'high', cockpit: true, pilot: { gender: ui.getProfile().gender }, view: S.view });
    rig.root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    applyEnv(rig);
    rig.setLivery?.(livery);
    scene.add(rig.root);
    const ac = new Aircraft({ id: 'player', type, dims: rig.dims });
    S.type = type;
    const ap = new Autopilot(ac);
    S.player = traffic.add({ aircraft: ac, ap, rig, player: true, name: livery.registration || 'PLAYER' });
    S.player.wait = AUTO_COUNTDOWN; mouseAim?.reset(); // CONTROLS (D37): the stick's 10 s AUTO countdown
    S.mode = 'play'; S.playMode = mode;
    placePlayer(S.lastStop);
    wiring.startPlay(mode, S.player, mode === 'online' ? { room: onlineRoom() } : {});
    attachGame();
    S.everAir = false; S.reelT = 0; S.taxiIn = 0; S.taxiInStop = 0; S.demandLive = false;
    fx?.track('player', { rig, ac, player: true });
    story?.showWarp(mode !== 'online');
    controls.setVisible(!SHOT && !AUTO); hud.setVisible(!SHOT); ghud.setVisible(!SHOT);
    S.playT = 0; S.landT = 0; S.mkSig = '';
    markers.setVisible(!SHOT); land.setState('idle');
    showSpot(wiring.difficulty === 'hard');
    setView(S.view);
    try { engine?.dispose(); engine = audio.createEngineVoice({ gain: 1, priority: 1, kind: S.player?.ac.engineKind }); } catch (e) { engine = null; }
    log('play', { mode });
  } finally { S.starting = false; }
}

// Per-game hooks (a new game object every play and on a difficulty change): FX celebrations, the D24 headline reel.
function attachGame() {
  const g = wiring.game;
  if (!g) return;
  if (fx) for (const k of ['combo', 'rankUp', 'protection']) g.on(k, (d) => { try { fx.onGameEvent(k, d, 'player'); } catch (e) { /* */ } });
  const later = () => { S.reelT = 1.6; };
  g.on('finished', later);
  g.on('banked', () => {
    const ac = S.player?.ac;
    if (!ac?.onGround) return;
    // D20: every bank on the ground refuels, the fallback auto-bank included (not only DEMAND IT)
    if (!(ac.fuelFraction >= 0.999)) try { ac.refuel?.(); } catch (e) { console.warn('refuel', e); }
    if (S.everAir) later();
  });
}
// Free Flight aircraft (TRAFFIC r3): C172, Tiger Moth, Royal Flying Bathtub. ?plane= wins, then settings.aircraft.
const FLYABLE = ['c172', 'tiger', 'bathtub', 'jumbo', 'herc', 'f35', 'cub', 'pitts', 'throne', 'spitfire', 'bizjet', 'a320']; // ROSTER, ROSTER2, AIRLINERS
function aircraftType() {
  const q = params.get('plane');
  if (S.playMode === 'online' && netOptions) return netOptions.roomPlane(onlineRoom(), roomPick(), roomUnlocked); // F2: the room's airport may refuse it
  if (FLYABLE.includes(q)) return q;
  if (S.playMode === 'story' && FLYABLE.includes(S.storyPlane)) return S.storyPlane; // STORY3: the mission's plane
  const a = settings().aircraft;
  return S.playMode !== 'story' && FLYABLE.includes(a) && ui.aircraftUnlocked(a) ? a : 'c172';
}
async function setAircraft(t) {
  if (!FLYABLE.includes(t) || !S.player || S.playMode !== 'free' || S.everAir || t === S.type) return;
  if (!ui.aircraftUnlocked(t)) { hud.flash(`LOCKED · ${ui.aircraftLockText(t).toUpperCase()}`, 'warn'); return; }
  if (kingdom && !kingdom.allows(t)) return; // MAP: too big for this airport's runway (the quip says so)
  SET = saveSettings({ ...settings(), aircraft: t });
  const mode = S.playMode;
  quitPlay();
  await onPlay(mode);
}
// D19: Free Flight difficulty, chosen on the ground before the first take-off (chips) or in Settings.
function setDifficulty(d, fromSettings = false) {
  const P = S.player;
  if (!fromSettings) { SET = saveSettings({ ...settings(), difficulty: d }); }
  if (!P || S.playMode !== 'free') return;
  const g = wiring.game?.state?.();
  if (S.everAir || (g && g.pending > 0)) { if (!fromSettings) hud.flash('DIFFICULTY APPLIES FROM YOUR NEXT FLIGHT', 'info'); return; }
  wiring.endPlay();
  wiring.startPlay(S.playMode, P);
  attachGame();
  showSpot(wiring.difficulty === 'hard');
  hud.flash(`${wiring.difficulty.toUpperCase()} · ${{ easy: 'FINISH NEAR ANY RUNWAY', medium: 'FINISH ON A RUNWAY OR THE APRON', hard: 'FINISH AT THE TERMINAL' }[wiring.difficulty]}`, 'info');
}
// Online (docs/ONLINE.md §15): live only with ?net= until the server is deployed.
let net = null, lobby = null, session = null, netOptions = null;
const roomPick = () => (FLYABLE.includes(params.get('plane')) ? params.get('plane') : settings().aircraft);
const roomUnlocked = (t) => FLYABLE.includes(t) && (t === params.get('plane') || ui.aircraftUnlocked(t));
const onlineRoom = () => { try { return net?.room?.set && netOptions ? netOptions.normalise(net.room.set) : null; } catch (e) { return null; } };
async function onOnline() {
  try {
    if (!lobby) {
      const [{ createNet, accountToken }, { createLobby }, { createSession }, opts] = await Promise.all([import('./net/index.js'), import('./net/lobby.js'), import('./net/session.js'), import('./net/options.js')]);
      netOptions = opts;
      net = createNet({ profile: () => ui.getProfile(), getToken: accountToken });
      session = createSession({ net, scene, traffic, wiring, attract, createPlane, applyEnv, env, career, ui, hud, fx, log,
        onExit: () => { quitPlay(); ui.showMenu(); lobby.show(true); } });
      lobby = createLobby({ net, profile: () => ui.getProfile(), onClose: () => ui.showMenu(),
        aircraft: { get: roomPick, set: (t) => { SET = saveSettings({ ...settings(), aircraft: t }); }, lock: (t) => (roomUnlocked(t) ? '' : ui.aircraftLockText(t) || 'Locked') }, // F2
        onStart: async () => { lobby.show(false); ui.enterGameplay(); await kingdom?.ensure(opts.airportOf(net.room?.set).id); /* MAP, F2: the room's airport */ await onPlay('online'); if (S.player) session.attach(S.player); } });
    }
    lobby.show(true);
  } catch (e) { console.warn('online', e); ui.toast?.('Online rooms', 'The radio mast is down. Try again later.'); ui.showMenu(); }
}
// D18 warp chip: under the tower badge in portrait, beside it in landscape (STORY's default mid-right sat on the action slot).
function placeWarp() {
  const w = story?.toggle?.el, t = document.querySelector('.krz-r-tower');
  if (!w || w.hidden || !t) return;
  const r = t.getBoundingClientRect();
  if (!r.width) return;
  const port = innerHeight > innerWidth;
  const top = port ? r.bottom + 10 : r.top, right = port ? innerWidth - r.right : innerWidth - r.left + 8;
  w.style.top = `${Math.round(top)}px`; w.style.right = `${Math.round(right)}px`; w.style.transform = 'none';
}
// STORY (docs/STORY.md): the menu's Story button, ?mission=N, ?intro=1.
function startMission(id = 1, direct = false) {
  S.storyPlane = story?.planeFor(id); // STORY3: the mission's plane and airport (C-Tower 1 unless it says)
  return Promise.resolve(kingdom?.ensure(story?.airportFor(id) || 'royal')).then(() => onPlay('story')).then(() => { // MAP: missions fly from C-Tower 1
    if (!story || !S.player) return;
    story.startMission(id, {
      direct, relaunched: direct ? id : null, relaunch: (n) => { story.endMission(); quitPlay(); startMission(n, true); }, // STORY3
      difficulty: settings().difficulty || 'easy',
      setTarget: (t) => { S.missionTarget = t; },
      onFail: () => { S.reelT = 0.4; },
      onComplete: (r) => { try { wiring.tasks?.story(r); } catch (e) { /* */ } }, // TASKS
      onExit: () => { story.endMission(); quitPlay(); ui.showMenu(); },
    });
  });
}
// D16: the intro plays by itself on the very first launch (no pilot yet, never seen); ?intro=0 and headless runs skip it.
function firstLaunch() {
  try { return params.get('intro') !== '0' && !/HeadlessChrome/.test(navigator.userAgent) && !hasProfile() && !story.introSeen(); } catch (e) { return false; }
}
function watchIntro() {
  if (kingdom && layout.AIRPORT.id !== 'royal' && !S.player) { kingdom.ensure('royal').then(watchIntro); return; } // MAP
  if (!story || S.player || S.starting || story.intro) { if (!S.player && !S.starting && !story?.intro) ui.showMenu(); return; }
  story.playIntro({ onDone: () => ui.showMenu() });
}
// ui calls enterGameplay() first: intro on the first visit, then Mission 1
function onStory() {
  if (kingdom && layout.AIRPORT.id !== 'royal' && !S.player && !S.starting) { kingdom.ensure('royal').then(onStory); return; } // MAP
  if (!story) { ui.showMenu(); ui.toast('Story mode', 'The storyteller has lost his place. Try again shortly.'); return; }
  if (S.player || S.starting || story.intro) return;
  if (!story.introSeen()) story.playIntro({ onDone: () => startMission(1) });
  else startMission(1);
}

function placePlayer(from = null) {
  const E = wiring.activeEnd();
  const e = runwayEnd(E);
  const [x, z] = from ? [from.x, from.z] : fromRunway(e, 12, 0);
  attract.clearAround(x, z, 160);
  for (const a of attract.ai) {
    const l = a.ap.leg;
    if (l?.kind === 'takeoff' && a.ap.sub !== 'climb' && a.ap.sub !== 'taxi') attract.despawn(a);
  }
  const ent = S.player;
  ent.ac.place({ x, z, heading: from ? from.heading : e.hdg }, env);
  ent.ap.setRoute(circuitRoute(E, { type: S.type || 'c172' }));
  fx?.reset('player');
  for (const k of AXES) { ent.axis[k].mode = 'auto'; ent.manual[k] = null; }
  ent.autoOff = false; mouseAim?.release(); // CONTROLS
  controls.release();
  try { wiring.link?.placed(ent, 8); } catch (e) { /* */ }
  attract.seedRivals?.().catch?.(() => {});
  S.respawnT = 0;
}

function quitPlay() {
  if (!S.player) return;
  kingdom?.reset(); // MAP
  session?.detach();
  if (story?.mission) story.endMission(); else story?.showWarp(false);
  fx?.untrack('player');
  S.missionTarget = null; S.reelT = 0;
  traffic.remove(S.player);
  S.player.rig.dispose();
  S.player = null;
  wiring.endPlay();
  engine?.dispose(); engine = null;
  controls.setVisible(false); hud.setVisible(false); ghud.setVisible(false); showSpot(false); toCoach?.hide();
  autoBtn?.setVisible(false); mouseAim?.unlock(); S.autoOn = S.autoNowUp = false; document.documentElement.classList.remove('krz-auto-on', 'krz-ab-up'); // CONTROLS
  markers.setVisible(false); land.setVisible(false); S.landOn = false; document.documentElement.classList.remove('krz-land-on', 'krz-msg-busy'); S.msgBusy = false; delete document.documentElement.dataset.krzAct;
  S.mode = 'attract'; S.paused = false;
  fitFov(camera, 70, 45, 85);
}

const VIEWS = ['chase', 'center', 'cockpit'];
function viewList() {
  const v = (settings().views || VIEWS).filter((x) => VIEWS.includes(x));
  return v.length ? v : VIEWS;
}
function setView(v) {
  S.view = VIEWS.includes(v) ? v : 'chase';
  document.documentElement.dataset.krzView = S.view;
  if (S.player) S.player.rig.setView(S.view);
  fcam?.setView(S.view);
  fx?.setView(S.view);
  if (S.mode !== 'play') fitFov(camera, 70, 45, 85);
}

function pause() {
  if (S.mode !== 'play') return;
  S.paused = true;
  mouseAim?.unlock(); // CONTROLS
  try { audio.setVolumes({ ...ui.getSettings(), sfx: 0 }); } catch (e) { /* */ }
  // The radio freezes with the game (its queue only advances in wiring.update) and goes quiet and out of sight.
  try { audio.stopRadio?.(); } catch (e) { /* */ }
  wiring.radio?.setVisible(false);
  ui.openSettings();
}
function onResume() {
  S.paused = false;
  try { audio.setVolumes(ui.getSettings()); } catch (e) { /* */ }
  if (S.player) wiring.radio?.setVisible(true);
}
let quitC = null;
function confirmQuit(go) { const pp = S.player ? wiring?.game?.state?.()?.pending || 0 : 0; (quitC ||= createQuitConfirm()).ask(pp, go); }
function onQuit() { session?.detach({ leave: true }); quitPlay(); try { audio.setVolumes(ui.getSettings()); } catch (e) { /* */ } }
function onSettings(s) {
  wiring?.setMischief?.(s);
  const prevDiff = settings().difficulty;
  SET = null;
  if (S.player && s.difficulty && s.difficulty !== prevDiff) setDifficulty(s.difficulty, true);
  markers?.setOptions({ units: s.units, traffic: s.trafficMarkers !== false });
  land?.setSide(!!s.stickRight);
  autoBtn?.setSide(!!s.stickRight); // CONTROLS
  if (s.view && s.view !== S.view && !params.get('view')) setView(s.view);
  const q = pickQuality(s.quality);
  gov.setAuto(q.auto);
  if (!q.auto && q.tier !== R.quality) R.setQuality(q.tier);
  if (!S.paused) try { audio.setVolumes(s); } catch (e) { /* */ }
}
function onProfile() {
  if (S.player && ui.getLivery) { S.player.rig.setLivery(ui.getLivery()); S.player.rig.setPilot?.({ gender: ui.getProfile().gender }); }
  wiring?.refreshProfile();
}

function toggleFullscreen() {
  const d = document;
  if (d.fullscreenElement) d.exitFullscreen?.().catch(() => {});
  else d.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {});
}

// ---------------- frame ----------------
function modesOf(ent) { return Object.fromEntries(AXES.map((k) => [k, ent.axis[k].mode])); }

function frame(dt) {
  if (kingdom?.frame(dt)) return; // MAP: frozen behind the magic clouds while the next airport is built
  const P = S.player;
  if (P && !S.paused) {
    const m = controls.update(dt, P.ac);
    if (AUTO && !controls.state.inject) for (const k of AXES) m[k] = null;
    Object.assign(P.manual, m);
    // B4 shim until FLIGHTFIX's traffic.autoThrottle lands: a latched lever stays put in the air until AUTO is tapped
    if (!traffic.autoThrottle && P.axis.throttle.mode === 'latched') P.axis.throttle.t = 0;
  }
  let k = TIMESCALE;
  try { if (story) k *= story.simScale(S.paused || !!S.reelOpen); } catch (e) { /* warp is optional */ }
  S.simK = k;
  if (wiring) wiring.simK = k; // TASKS: real play time for the flight-time tasks
  const alpha = S.paused ? traffic.acc / traffic.h : traffic.update(dt * k);
  if (!S.paused) { attract.update(dt * k); wiring.update(dt * k, P); }
  traffic.sync(alpha, S.paused ? 0 : dt, tmpP, tmpQ);
  for (const e of traffic.list) e.rig?.root.updateMatrixWorld();

  if (P) {
    fcam.update(dt, P.rig, P.ac, controls.look, mouseAim?.engaged ? mouseAim.aimDir() : null, mouseAim?.zoom ?? 1); // CONTROLS: mouse aim
    handleEvents(P, dt);
    const status = P.ap.status();
    const modes = modesOf(P);
    const auto = traffic.autoState(P); // CONTROLS (D37)
    if (auto.off) status.phase = 'AUTO OFF'; else if (auto.countdown != null) status.phase = `AUTO IN ${Math.max(1, Math.ceil(auto.countdown - 1e-6))}`; // CONTROLS
    hud.update(dt, P.ac, status, traffic.modeOf(P), modes, settings().units);
    controls.paint(P.ac, modes, S.view, viewList().length > 1, P.axis.throttle, auto); // CONTROLS: + auto
    updateAuto(P, auto); // CONTROLS
    updateGameHUD(dt, P, modes);
  } else if (!story?.cameraOwned) attract.updateCamera(dt, camera);
  for (const e of traffic.list) if (!e.player) {
    if (fx) for (const ev of e.ac.events) try { fx.onAircraftEvent(e.ac.id, ev); } catch (er) { /* */ }
    e.ac.events.length = 0; e.ap?.events.splice(0);
  }
  if (P && fx && !S.paused && P.ac.vtol > 0.3 && P.ac.agl < 18 && !P.ac.crashed) try { downwash(P.ac); } catch (e) { /* */ }
  try { fx?.update(S.paused ? 0 : dt * (S.simK || 1)); } catch (e) { /* effects never break the frame */ }
  try { story?.update(dt); } catch (e) { /* */ }
  if (net) try { net.tick(performance.now(), { ready: gov.fps > 40, parked: !P || (P.ac.onGround && P.ac.gs < 1) }); } catch (e) { /* */ }
  if (session) try { session.update(dt); } catch (e) { console.warn('[net]', e); }
  if (session) try { ghud.online.sync(session, net); } catch (e) { /* */ }

  world.update?.(dt, camera);
  try { updateStairs(S.paused ? 0 : dt * (S.simK || 1), P); } catch (e) { /* */ } // STAIRS
  if (world.sheep) try { world.sheep.update(S.paused ? 0 : dt * (S.simK || 1), traffic.list, camera.position, { audio, radio: wiring.radio, story: !!story?.mission, game: wiring.game }); } catch (e) { /* */ } // INTROSHEEP: C5 sheep scatter; SHEEP2: + game (D38 bonus)
  if (world.cows) try { world.cows.update(S.paused ? 0 : dt * (S.simK || 1), traffic.list, camera.position, { audio }); } catch (e) { /* */ } // LATER1: cows stare
  const focus = P ? P.rig.root.position : camera.position.clone().add(camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(60));
  sunFollow(focus);
  updateAudio(dt);
  R.renderer.render(scene, camera);
  if (P) updateMarkers(P);
  if (mouseAim) paintAim(P); // CONTROLS
  gov.tick(dt, S.cpuMs || 0);
}

// D35: the hover's jets kick up the ground under it (FX's prop-wash dust, sprayed round the downwash)
const _dw = { pos: { x: 0, y: 0, z: 0 }, dir: { x: 0, z: 1 }, power: 1, surface: 'grass' };
function downwash(ac) {
  const a = Math.random() * Math.PI * 2;
  _dw.pos.x = ac.pos.x; _dw.pos.z = ac.pos.z; _dw.pos.y = ac.groundY;
  _dw.dir.x = Math.sin(a); _dw.dir.z = Math.cos(a);
  _dw.power = clamp(ac.vtol * ac.eng * (1.2 - ac.agl / 18), 0, 1.2); _dw.surface = ac.surface;
  fx.wash(_dw);
}
const _fwd = new THREE.Vector3();
const fmtPP = (n) => Math.round(n).toLocaleString('en-GB');
// D19: LANDED — DEMAND IT. Visible once landed and nearly stopped; greyed with a one-line reason outside the allowed area.
function finishZoneNow(P) {
  const ac = P.ac;
  return finishZone(wiring.difficulty, { x: ac.pos.x, z: ac.pos.z, surface: ac.surface }, DEFAULT_SPOT);
}
function updateFinish(P, g) {
  if (!g || P.ac.crashed || AUTO || departing(P)) { ghud.finish.set('hidden'); return; }
  const z = finishZoneNow(P), inbound = g.landed && P.ac.onGround && taxiingIn(P.ap);
  if (inbound && !(z.ok && g.finishReady)) { ghud.finish.set('greyed', 'Taxiing to the terminal…'); return; }
  if (!g.finishReady) { ghud.finish.set('hidden'); return; }
  ghud.finish.set(z.ok ? 'ready' : 'greyed', z.ok ? (g.pending > 0 ? `Bank ${fmtPP(g.pending)} PP and finish` : 'Finish the flight') : z.reason);
}
// The AP is taxiing for a DEMAND TAKEOFF (D21): DEMAND IT stays out of the way and DEMAND TAKEOFF stays offered.
function departing(P) {
  const ap = P.ap, k = ap?.leg?.kind;
  return !!(S.demandLive && P.ac.onGround && ap?.demand && !ap.done && (k === 'takeoff' || (k === 'taxi' && !ap.leg.dest?.stand)));
}
// The AP is taxiing in to a stand (ours below, STORY's taxiTo, or FLIGHTFIX's ap.taxiIn).
function taxiingIn(ap) {
  if (!ap || ap.done) return false;
  if (ap.taxiingIn != null) return !!ap.taxiingIn;
  const k = ap.leg?.kind;
  return (k === 'taxi' && !!ap.leg.dest?.stand) || k === 'park';
}
// D19 Hard: the AP stopped on the airfield (DONE) outside the finish zone, so it taxis on to the terminal spot by itself.
// Not in story (missions script their own taxi-in), not after a field landing (DEMAND TAKEOFF is the way out there).
function updateTaxiIn(dt, P, g) {
  const ac = P.ac, ap = P.ap;
  if (!ac.onGround) { S.taxiIn = 0; S.taxiInStop = 0; S.demandLive = false; return; }
  if (S.taxiIn || S.playMode === 'story' || wiring.difficulty !== 'hard' || AUTO || !ap || ac.crashed) return;
  const stopped = g?.landed && ap.done && ap.phase !== 'GONE' && ac.gs < 1 && traffic.modeOf(P) !== 'MANUAL';
  S.taxiInStop = stopped ? (S.taxiInStop || 0) + dt : 0;
  if (S.taxiInStop < 1.2) return;
  const here = { x: ac.pos.x, z: ac.pos.z, surface: ac.surface };
  if (finishZone('hard', here, DEFAULT_SPOT).ok || !finishZone('easy', here, DEFAULT_SPOT).ok) return;
  S.taxiIn = 1;
  try {
    if (typeof ap.taxiIn === 'function') { if (ap.taxiIn({ stand: DEFAULT_SPOT.id }) === false) return; }
    else {
      const stand = traffic.claimStand?.(ac, DEFAULT_SPOT.id) || DEFAULT_SPOT.id;
      ap.landing = null; ap._landPrev = null; ap.demand = false;
      ap.setRoute({ name: 'taxi in', legs: [{ kind: 'taxi', dest: { stand }, label: 'TAXI IN' }, { kind: 'park', seconds: 9999, label: 'PARKED' }], loop: null });
    }
  } catch (e) { console.warn('taxiIn', e); return; }
  land.setState('idle');
  hud.flash('TAXIING TO THE TERMINAL', 'info', 2.5);
  log('taxiIn', { api: typeof ap.taxiIn === 'function' });
}
function demandIt() {
  const P = S.player, g = wiring.game;
  if (!P || !g) return;
  const atStand = layout.STANDS.some((s) => Math.hypot(P.ac.pos.x - s.position[0], P.ac.pos.z - s.position[2]) < 12);
  const r = g.demand(finishZoneNow(P), { atStand });
  log('demand', r);
  if (r.ok) {
    ghud.finish.set('hidden');
    // D20: the 'banked' listener already refuelled when there was PP to bank; a 0 PP finish refuels here
    if (!(P.ac.fuelFraction >= 0.999)) try { P.ac.refuel?.(); } catch (e) { console.warn('refuel', e); }
    // D22: the next flight starts where this one stopped
    S.lastStop = { x: P.ac.pos.x, z: P.ac.pos.z, heading: P.ac.heading };
  }
}
// ---- ASSIST: LAND button (D13) ----
function planNow() {
  const ac = S.player.ac;
  return planLandAhead({ pos: ac.pos, vel: ac.vel, heading: ac.heading, altitude: ac.alt, onGround: ac.onGround,
    world, layout, avoid: traffic.list.filter((e) => e.ac !== ac && e.ac.onGround).map((e) => [e.ac.pos.x, e.ac.pos.z, 20]) });
}
function onLandPress(state) {
  const P = S.player; if (!P) return;
  if (state === 'active') return cancelLand();
  if (!P.ap.landAt) return land.setState('unavailable', 'AUTOPILOT NOT READY');
  traffic.autoNow(P); // CONTROLS (D37): LAND is an autopilot order: AUTO OFF / the countdown end here
  let plan;
  try { plan = planNow(); } catch (e) { console.warn('planLandAhead', e); return land.setState('unavailable', 'NO FIELD AHEAD'); }
  if (plan.fail) return land.setState('unavailable', plan.hint);
  P.ap.landAt(plan);
  land.setState('active', plan.label);
  hud.flash(`LANDING · ${plan.label}`, 'info');
  log('landAt', { label: plan.label, kind: plan.kind });
}
function cancelLand() { try { S.player?.ap.cancelLand?.(); } catch (e) { /* */ } land.setState('idle'); }
function updateLand(dt, P) {
  const air = !P.ac.onGround && !P.ac.crashed;
  P.ac.stovlLevel = wiring.difficulty;
  const stovl = !!P.ac.P.stovl && updateStovl(dt, P);
  if (!P.ac.P.stovl) updateCargoCtx(dt, P); // STAIRS
  land.setVisible(!SHOT && !AUTO && (air || land.state === 'active' || stovl));
  // landscape: the action slot (prompt card) steps clear of LAND (css/game.css html.krz-land-on)
  const lon = !land.el.hidden, de = document.documentElement;
  if (S.landOn !== lon) { S.landOn = lon; de.classList.toggle('krz-land-on', lon); }
  if (land.state === 'active') {
    if (traffic.modeOf(P) === 'MANUAL') cancelLand();
    else if (P.ac.onGround && P.ac.gs < 2) land.setState('idle');
    return;
  }
  if (!air || (S.landT -= dt) > 0) return;
  S.landT = 2;
  try { const p = (S.landPlan = planNow()); land.setState(p.fail ? 'unavailable' : 'idle', p.fail ? p.hint : ''); } catch (e) { S.landPlan = null; land.setState('unavailable', ''); }
}
// ---- D35 F-35B STOVL: the LAND slot becomes a context button (js/flight/stovl.js contextButton, docs/STOVL.md) ----
function updateStovl(dt, P) {
  const ac = P.ac, ap = P.ap, mode = ap.stovlMode;
  if (ac.onGround && !mode && ac.gs > STOVL.vtoKt * KT) { land.setContext(null); return false; }
  if ((S.stovlT = (S.stovlT || 0) - dt) > 0) return !!land.context;
  S.stovlT = 0.25;
  if ((mode === 'hover' || mode === 'vto') && !ac.onGround && ((S.padT = (S.padT || 0) - 0.25) <= 0 || !S.pad)) {
    S.padT = 0.5;
    try { S.pad = findPad(env, ac.pos.x, ac.pos.z, { avoid: traffic.list.filter((e) => e.ac !== ac && e.ac.onGround).map((e) => [e.ac.pos.x, e.ac.pos.z, e.ac.dims.span * 0.6 + 4]) }); } catch (e) { S.pad = { fail: 'not clear' }; }
  } else if (mode !== 'hover' && mode !== 'vto') S.pad = null;
  const base = { stovl: ac.P.stovl, crashed: ac.crashed, // ROSTER: the type's STOVL profile (the throne's own LAND-first speed)
    onGround: ac.onGround, gsKt: ac.gs / KT, speedKt: ac.speed / KT, agl: ac.agl, mode, pad: S.pad,
    landPlan: S.landPlan, landActive: land.state === 'active' && !mode };
  // HOVER / LAND as the first choice swap only once the new order has held 1.5 s (never under a thumb mid-tap)
  const first = (x) => (x && !mode && !ac.onGround && x.state === 'idle' && (x.key === 'hover' || x.key === 'landrw') ? x.key : null);
  let c = contextButton(base);
  const nat = first(c);
  if (nat && S.ctxFirst && nat !== S.ctxFirst && (S.swapT = (S.swapT || 0) + 0.25) < 1.5) c = contextButton({ ...base, prefer: S.ctxFirst });
  else S.swapT = 0;
  S.ctxFirst = first(c) ?? (c && !mode && !ac.onGround ? S.ctxFirst : null);
  land.setContext(c);
  return !!c;
}
function onStovlPress(key, state) {
  const P = S.player; if (!P) return;
  const ap = P.ap, ac = P.ac;
  log('stovl', { key, state });
  S.stovlT = 0;
  if (state !== 'unavailable') traffic.autoNow(P); // CONTROLS (D37)
  if (state === 'unavailable') { const why = land.context?.sub; if (why) hud.flash(why.replace(/^no: /, 'CAN\'T LAND · ').toUpperCase(), 'warn', 2); return; }
  if (key === 'landrw') return onLandPress('idle');
  if (key === 'vto') {
    if (!ap.verticalTakeoff({ end: wiring.activeEnd() })) return;
    S.demandedT = true; toCoach?.hide();
  } else if (key === 'hover' || key === 'cancel') {
    if (land.state === 'active' && !ap.stovlMode) cancelLand();
    ap.hover();
  } else if (key === 'land') {
    if (S.pad && !S.pad.fail) ap.landHere(S.pad);
  } else if (key === 'flyon') ap.flyOn();
  // (no flash: the button itself now says what is happening; D32 keeps the screen clear)
  updateStovl(0, P);
}
// ---- STAIRS (A6): the Jumbo's boarding moment, and the Herc's ramp drop on the LAND slot's second pill (D39) ----
function updateStairs(dt, P) {
  const flash = (t) => hud.flash(t, 'info', 2);
  boarding?.update(dt, traffic.list, layout.STANDS, { audio, flash: story?.mission ? null : flash });
  cargo?.update(dt, S.mode === 'play' ? P : null, { ground: env.groundHeightAt, worldId: world.airport, wind: world.wind, story: !!story?.mission, game: wiring.game, audio, flash, landActive: land?.state === 'active' });
}
function updateCargoCtx(dt, P) {
  if (P.rig.type !== 'herc' || !cargo) { if (S.cargoCtx) { S.cargoCtx = false; land.setContext(null); } return; }
  if ((S.cargoT = (S.cargoT || 0) - dt) > 0) return;
  S.cargoT = 0.25;
  const c = cargoContext({ offered: !SHOT && !AUTO && cargo.offered(P, { story: !!story?.mission }), phase: cargo.phase, landActive: land.state === 'active', landPlan: S.landPlan, hint: cargo.hint });
  S.cargoCtx = !!c;
  land.setContext(c);
}
function onCargoPress(key, state) {
  const P = S.player; if (!P) return;
  log('cargo', { key, state });
  S.cargoT = 0;
  if (key === 'landrw') {
    if (state === 'unavailable') { const why = land.context?.sub; if (why) hud.flash(`CAN'T LAND · ${why}`.toUpperCase(), 'warn', 2); return; }
    land.setContext(null);
    return onLandPress('idle');
  }
  if (key === 'ramp' || key === 'drop') cargo.press(key, P, { story: !!story?.mission, audio });
  updateCargoCtx(0, P);
}
// ---- CONTROLS (D37): the AUTO button, and the mouse-aim reticle ----
function onAutoTap(state) {
  const P = S.player; if (!P || P.ac.crashed) return;
  if (state === 'on') {
    if (land.state === 'active' && !P.ap.stovlMode) cancelLand();
    traffic.setAutoOff(P, true);
    if (mouseAim?.enabled) mouseAim.hold();
    hud.flash('AUTO OFF · YOU HAVE CONTROL', 'info', 1.6);
  } else { traffic.resume(P); mouseAim?.release(); hud.flash('AUTOPILOT ON', 'good', 1.2); }
  log('auto', { from: state });
}
function updateAuto(P, a) {
  const show = !SHOT && !AUTO && !S.paused && !P.ac.crashed && (!P.ac.onGround || a.off || a.countdown != null || a.holding);
  autoBtn.setVisible(show);
  if (show) autoBtn.paint(a);
  if (S.autoOn !== show) { S.autoOn = show; document.documentElement.classList.toggle('krz-auto-on', show); }
  const now = !land.el.hidden && land.el.dataset.now === '1';   // LAND steps up 58 px over its LAND NOW / second-choice pill
  if (S.autoNowUp !== now) { S.autoNowUp = now; document.documentElement.classList.toggle('krz-ab-up', now); }
}
const _mp = new THREE.Vector3(), _mn = {}, _mf = { x: 0, y: 0, z: -1 };
function screenOf(x, y, z) {
  _mp.set(x, y, z).project(camera);
  return _mp.z < 1 && _mp.z > -1 ? { x: (_mp.x + 1) / 2 * innerWidth, y: (1 - _mp.y) / 2 * innerHeight } : null;
}
function paintAim(P) {
  const on = !!P && S.mode === 'play' && !S.paused && !SHOT && !P.ac.crashed;
  if (!on || !mouseAim.enabled) { mouseAim.paint(null, null, false); return; }
  const p = P.rig.root.position, a = mouseAim.aimDir(), n = fromBody(P.ac.q, _mf, _mn), D = 600;
  mouseAim.paint(screenOf(p.x + a.x * D, p.y + a.y * D, p.z + a.z * D), screenOf(p.x + n.x * D, p.y + n.y * D, p.z + n.z * D), true);
}
// ---- ASSIST: markers (D12); the target is the live opportunity, else Hard's finishing spot, else the active runway ----
const mkTarget = { id: 'target', kind: 'target', label: '', worldPos: [0, 0, 0] };
function updateMarkers(P) {
  let t = S.oppTarget, label, pos;
  const mt = S.missionTarget, kt = kingdom?.target(P); // MAP: a trip's destination
  if (mt?.pos) { label = mt.label || 'TARGET'; pos = mt.pos; }
  else if (kt) { label = kt.label; pos = kt.pos; }
  else if (t) { label = t.label || 'TARGET'; pos = t.worldPos; }
  else if (wiring.difficulty === 'hard') { label = 'FINISH HERE'; pos = [DEFAULT_SPOT.x, 2, DEFAULT_SPOT.z]; }
  else { const e = runwayEnd(wiring.activeEnd()), pend = wiring.atc?.pendingRunway; label = pend && pend !== e.id ? `RWY ${e.id} → ${pend} SOON` : `RWY ${e.id}`; pos = [e.thr[0], 2, e.thr[1]]; }
  // markers copy labels in set(), so a label change must re-set (the target label was stuck on its first value)
  const sig = traffic.list.length + '|' + traffic.list.map((e) => e.ac.id).join(',') + '|' + label;
  if (sig !== S.mkSig) {
    S.mkSig = sig;
    mkTarget.label = label;
    markers.set([
      ...traffic.list.filter((e) => e !== P).map((e) => (e.marker ??= { id: e.ac.id || wiring.idOf(e), kind: e.rival ? 'rival' : e.remote ? 'player' : 'traffic',
        label: wiring.nameOf(wiring.idOf(e)), color: e.rig?.livery?.().primary, worldPos: [0, 0, 0] })),
      mkTarget,
    ]);
  }
  mkTarget.label = label; mkTarget.worldPos[0] = pos[0]; mkTarget.worldPos[1] = pos[1]; mkTarget.worldPos[2] = pos[2];
  for (const e of traffic.list) if (e.marker) { const p = e.ac.pos; e.marker.worldPos[0] = p.x; e.marker.worldPos[1] = p.y + 1.5; e.marker.worldPos[2] = p.z; }
  markers.setVisible(!SHOT && !S.paused);
  markers.update();
}
// B3/B4: the throttle lever latches where the player leaves it; AUTO hands it back. FLIGHTFIX's traffic API when present.
function autoThrottle() {
  const P = S.player; if (!P) return;
  const T = traffic, fn = T.autoThrottle || T.releaseThrottle;
  try {
    if (typeof fn === 'function') fn.call(T, P);
    else {
      const st = P.axis.throttle;
      P.manual.throttle = null;
      if (st.mode !== 'auto') { st.mode = 'blend'; st.from = P.ac.ctl.throttle; st.t = 0; st.dur = 1; }
    }
  } catch (e) { console.warn('autoThrottle', e); }
  log('thrAuto', {});
  hud.flash('THROTTLE · AUTOPILOT', 'info', 1.2);
}
// D21 / D22: TRAFFIC's autopilot calls (guarded until they exist)
// PLAYTEST_3 #3: stopped in a field far from any runway, DEMAND TAKEOFF is a royal rolling start from right here
// (a stopgap until the autopilot can do a grass takeoff; the 2 km taxi it would otherwise do took minutes)
function fieldHop(P) {
  const ac = P.ac, x = ac.pos.x, z = ac.pos.z;
  // FLIGHTFIX3: on grass the AP turns onto a clear run where it stands and takes off (ap.fieldTakeoff); the teleport is the last resort
  // D35: the F-35B goes straight up from wherever it sits (fieldTakeoff is its vertical takeoff on grass)
  const ft = ac.surface === 'grass' && P.ap.fieldTakeoff?.({ world, end: wiring.activeEnd() });
  if (ft) return ft.vto ? 'vto' : 'run';
  const seg = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz); };
  const d = Math.min(Infinity, ...(layout.RUNWAYS || []).map((rw) => seg(layout.threshold(rw, rw.ends[0]), layout.threshold(rw, rw.ends[1]))));
  if (!(d > 500)) return false;
  const gy = world.groundHeightAt(x, z), top = env?.treeTop?.(x, z, 30);
  ac.place({ x, z, alt: Math.max(50, (top ?? gy) - gy + 25), heading: ac.heading, speed: 78 * KT, throttle: 1, flaps: 0 }, env);
  if (P.ap.resumeCircuit) P.ap.resumeCircuit(wiring.activeEnd()); else P.ap.replan();
  try { wiring.link?.placed(P, 8); } catch (e) { /* */ }
  return 'hop';
}
function demandTakeoff() {
  const P = S.player; if (!P?.ap?.demandTakeoff) return;
  if (S.reelOpen) ghud.headlines.closeReel(false);
  traffic.autoNow(P); // CONTROLS (D37)
  const fh = S.everAir && P.ac.onGround && fieldHop(P);
  if (fh) { log('demandTakeoff', { field: fh }); S.demandedT = true; S.demandLive = fh === 'run'; ghud.score.announce('BY ROYAL PREROGATIVE', fh === 'vto' ? 'Straight up from the turnips. The farmer may duck.' : fh === 'run' ? 'Off across the turnips. The farmer may watch.' : 'Airborne from the turnips. The farmer may watch.'); return; }
  try { if (!(S.demandEnd = wiring.link?.demandTakeoff ? wiring.link.demandTakeoff(P) : P.ap.demandTakeoff())) { hud.flash('NO RUNWAY OPEN FOR YOUR GRACE', 'warn'); return; } } catch (e) { console.warn('demandTakeoff', e); return; }
  log('demandTakeoff', {});
  S.demandedT = true; S.demandLive = true;
  ghud.score.announce('BY ROYAL PREROGATIVE', 'Taking off. The queue may watch.');
}
function skipToRunway() {
  const P = S.player; if (!P) return;
  if (!P.ap?.skipToRunway) return;
  // a live DEMAND TAKEOFF survives the skip: lined up on the demanded end and rolling at once (HUD4)
  const dem = P.ap.demand && typeof S.demandEnd === 'string' ? S.demandEnd : null;
  try {
    wiring.link?.skipToRunway ? wiring.link.skipToRunway(P, dem || undefined) : P.ap.skipToRunway(dem || wiring.activeEnd());
    if (dem) P.ap.demandTakeoff({ ends: [dem], prefer: dem, active: wiring.activeEnd?.() ?? dem });
  } catch (e) { console.warn('skipToRunway', e); return; }
  log('skipToRunway', {});
}
function updateGround(P, g) {
  const ac = P.ac, ap = P.ap, gsKt = ac.gs / KT;
  const onG = ac.onGround && !ac.crashed && !AUTO;
  const rolling = ap?.leg?.kind === 'takeoff' && (ap.sub === 'roll' || ap.sub === 'rotate' || gsKt > 30);
  // Skip to runway is for the way OUT: never on a taxi-in to a stand or while parked (GAMEFIX #5)
  const k = ap?.leg?.kind, taxiOut = !ap?.done && ((k === 'taxi' && !ap.leg.dest?.stand) || k === 'hold' || (k === 'takeoff' && ap.sub === 'taxi'));
  if (!ac.onGround) S.everAir = true;
  ghud.ground.set({
    takeoff: onG && !!ap?.demandTakeoff && !rolling && gsKt < 25 && (departing(P) || !(g?.finishReady && finishZoneNow(P).ok)),
    skip: onG && !!ap?.skipToRunway && taxiOut && !taxiingIn(ap) && !rolling && !S.everAir,
    difficulty: onG && S.playMode === 'free' && !S.everAir && !(g?.pending > 0) ? wiring.difficulty || 'easy' : null,
    aircraft: onG && S.playMode === 'free' && !S.everAir && !(g?.pending > 0) && !params.get('plane') ? S.type || 'c172' : null,
  });
}
// Hard: the designated finishing spot gets a ground ring + beacon (and ASSIST's target marker once wired).
let spotMark = null;
function showSpot(on) {
  if (on && !spotMark) {
    spotMark = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.RingGeometry(DEFAULT_SPOT.r - 2.2, DEFAULT_SPOT.r, 64), new THREE.MeshBasicMaterial({ color: 0xffd25e, transparent: true, opacity: 0.85, depthWrite: false, fog: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.12; ring.renderOrder = 2;
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 60, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd25e, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    beam.position.y = 30;
    spotMark.add(ring, beam);
    spotMark.position.set(DEFAULT_SPOT.x, world.groundHeightAt(DEFAULT_SPOT.x, DEFAULT_SPOT.z), DEFAULT_SPOT.z);
    scene.add(spotMark);
  }
  if (spotMark) spotMark.visible = !!on;
}
// MSGFIX: html.krz-msg-busy while the player's hands and eyes are busy (hand-flying, low, rolling fast, a radio sheet open):
// radio cards drop to one line and fade at once, prompt cards lose their sub line, PP popups shrink (radio.css / game.css).
function msgFocus(P, modes, radioOpen) {
  const ac = P.ac, manual = Object.values(modes || {}).some((m) => m === 'manual');
  const busy = !ac.crashed && (manual || radioOpen || (!ac.onGround && ac.agl < 120) || (ac.onGround && ac.gs > 15 * KT));
  if (busy !== S.msgBusy) { S.msgBusy = busy; document.documentElement.classList.toggle('krz-msg-busy', busy); }
}
function updateGameHUD(dt, P, modes) {
  const ac = P.ac;
  ghud.score.update(dt, { airborne: !ac.onGround, gsKt: ac.gs / KT });
  if (S.paused) return;
  S.playT += dt;
  const radioOpen = !!document.querySelector('.krz-r-panel:not([hidden])');
  msgFocus(P, modes, radioOpen);
  ghud.msgcap.update(dt);
  const blocked = AUTO || SHOT || radioOpen || ['goal', 'stick', 'release'].includes(ghud.coach.active);
  camera.getWorldDirection(_fwd);
  const camHeading = (Math.atan2(_fwd.x, -_fwd.z) * 180 / Math.PI + 360) % 360;
  ghud.prompts.update(dt, {
    atc: wiring.atc, traffic, player: P, ac, end: wiring.activeEnd(), idOf: wiring.idOf, entOf: wiring.entOf, nameOf: wiring.nameOf,
    // MSGFIX: no opportunity cards during a story mission: its coach card already says what to do next
    camera, camHeading, blocked: blocked || ghud.score.state.ceremony || !!story?.mission,
  });
  const g = wiring.game?.state?.();
  if ((S.warpT = (S.warpT || 0) - dt) <= 0) { S.warpT = 0.5; placeWarp(); }
  // the Herald reel never hides the action slot (DEMAND TAKEOFF stays tappable under it), and a late reel is dropped once
  // the plane is rolling again: the headlines wait for the next stop (GAMEFIX #3)
  ghud.el.classList.toggle('reel-on', !!S.reelOpen);
  if (S.reelT > 0 && (S.reelT -= dt) <= 0) {
    if (ghud.score.state.ceremony) S.reelT = 0.5;
    else if (ac.onGround && ac.gs < 2.6 && !departing(P)) ghud.headlines.reel();
  }
  updateTaxiIn(dt, P, g);
  updateFinish(P, g);
  updateGround(P, g);
  // rows in the bottom action slot: radio sheets and the Herald reel stop above them (css: html[data-krz-act])
  const rows = String((ghud.finish.state !== 'hidden' ? 1 : 0) + (ghud.ground.el.hidden ? 0 : 1));
  if (document.documentElement.dataset.krzAct !== rows) document.documentElement.dataset.krzAct = rows;
  updateLand(dt, P);
  // PLAYTEST_2: no coach marks mid-upset (|bank| > 45°, sinking > 1500 fpm, or low); a waiting plane gets DEMAND TAKEOFF
  const calm = ac.onGround || (Math.abs(ac.bank) < 0.785 && ac.vs > -7.62 && ac.agl >= 150);
  const waiting = ac.onGround && !ac.crashed && ac.gs < 1 && !!ghud.ground.state.takeoff && S.playMode !== 'story';
  try {
    toCoach?.update(dt, { waiting, blocked: AUTO || SHOT || radioOpen || ghud.coach.active === 'goal' || !!S.reelOpen, pressed: !!S.demandedT, airborne: !ac.onGround });
  } catch (e) { /* */ }
  ghud.coach.update(dt, {
    t: S.playT, manual: modes.elevator === 'manual' || modes.aileron === 'manual', mode: traffic.modeOf(P),
    pending: g?.pending || 0, barked: wiring.barked, banked: wiring.banked,
    blocked: AUTO || SHOT || radioOpen || (!!toCoach?.wants && waiting && ghud.coach.active !== 'goal'),
    stable: calm && (ac.onGround || (Math.abs(ac.bank) < 0.6 && Math.abs(ac.vs) < 6)),
  });
  ghud.hints.update(dt, { blocked: AUTO || SHOT || radioOpen || !!ghud.coach.active || !!toCoach?.active || !!S.reelOpen }); // HUDPOLISH E3
}

// ATC/AP reason codes → words (PLAYTEST_1: raw "CROSSINGTRAFFIC" reached the HUD).
const REASONS = { spacing: 'too close behind traffic', runwayoccupied: 'runway occupied', traffic: 'traffic ahead', crossingtraffic: 'traffic on the crossing runway',
  runwayclosed: 'runway closed', notlinedup: 'not lined up', toohigh: 'too high', overshot: 'overshot', occupied: 'runway occupied', unstable: 'unstable approach' };
export function friendlyReason(r) {
  const raw = String(r || '').replace(/^ATC:\s*/i, '');
  const k = raw.toLowerCase().replace(/[^a-z]/g, '');
  const w = REASONS[k] || raw.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_-]+/g, ' ').toLowerCase();
  return w.toUpperCase();
}

function handleEvents(P, dt) {
  const ac = P.ac;
  for (const ev of ac.events.splice(0)) {
    log(ev.type, ev);
    try { fx?.onAircraftEvent('player', ev); } catch (e) { /* */ }
    if (ev.type === 'fuelempty') hud.flash('OUT OF FUEL · GLIDE IT IN, YOUR GRACE', 'bad', 4);
    if (ev.type === 'touchdown') {
      try { audio.playTouchdown(clamp(ev.fpm / 900, 0.15, 1)); } catch (e) { /* */ }
      hud.flash(`${ev.grade.toUpperCase()} ${ev.bounce ? 'BOUNCE' : 'LANDING'} · ${ev.fpm} FPM${ev.surface !== 'runway' ? ' · ON THE ' + ev.surface.toUpperCase() : ''}`, ev.grade === 'hard' ? 'warn' : 'good');
      if (ev.grade === 'hard') fcam.kick(1);
    } else if (ev.type === 'crash') {
      try { audio.playCrash(1); } catch (e) { /* */ }
      fcam.kick(2.5);
      hud.flash(`CRASHED · ${ev.reason.toUpperCase()}`, 'bad', 3.5);
      S.respawnT = wiring.lastImpact?.gagSecs ?? 3.5;
    } else if (ev.type === 'tailstrike') hud.flash('TAIL STRIKE!', 'warn');
    else if (ev.type === 'hoverhot') hud.flash('HOVER HOT · LAND OR FLY ON SOON', 'warn', 3);
    else if (ev.type === 'overheat') hud.flash('TOO HOT TO HOVER · COMING DOWN', 'bad', 3.5);
    else if (ev.type === 'cooled') hud.flash('ENGINE COOL · HOVER READY', 'good', 2);
    else if (ev.type === 'impact' && ev.result === 'bounce') { fcam.kick(1.2); hud.flash('BOING!', 'warn', 1.2); }
    else if (ev.type === 'impact') fcam.kick(1.5);
  }
  for (const ev of P.ap.events.splice(0)) {
    log('ap.' + ev.type, ev);
    if (ev.type === 'goaround') hud.flash(`GO AROUND · ${friendlyReason(ev.reason)}`, 'warn');
    else if (ev.type === 'replan' && ev.to === 'approach') hud.flash(`AUTOPILOT · LANDING RUNWAY ${ev.end}`, 'info');
    else if (ev.type === 'recovery') hud.flash('AUTOPILOT · RECOVERING', 'warn');
    else if (ev.type === 'boundary' && ev.quip) hud.flash(ev.quip, 'warn', 4);
    else if (ev.type === 'refused' && ev.quip) hud.flash(ev.quip, 'warn', 3);
    else if (ev.type === 'goaroundrefused') { try { wiring.game?.handleEvent({ type: 'goaroundrefused', actor: 'player', reason: ev.reason }); } catch (e) { /* */ } }
  }
  if (ac.crashed && S.respawnT > 0 && (S.respawnT -= dt) <= 0) { placePlayer(); try { wiring.game?.respawn(); } catch (e) { /* */ } }
}

const _af = new THREE.Vector3(), _au = new THREE.Vector3(), ZERO = { x: 0, y: 0, z: 0 };
function updateAudio(dt) {
  try {
    if (!audio.isUnlocked?.()) return; // PERF #6: nothing to update until the context runs
    const fwd = camera.getWorldDirection(_af);
    const up = _au.set(0, 1, 0).applyQuaternion(camera.quaternion);
    const P = S.player;
    audio.setListener({ position: camera.position, velocity: P ? P.ac.vel : ZERO, forward: fwd, up });
    const interior = S.view !== 'chase' && !!P;
    if (P && engine) {
      const ac = P.ac;
      const jet = ac.engineKind && ac.engineKind !== 'piston';
      engine.setRPM(ac.crashed ? 0 : (jet ? ac.n1 * 100 : ac.instruments().rpm), ac.eng);
      engine.setAfterburner?.(ac.ab || 0);
      if (ac.liftFan > 0 || S.fanOn) { S.fanOn = ac.liftFan > 0; engine.setLiftFan?.(ac.liftFan * (0.35 + 0.65 * ac.eng)); }
      engine.setInterior(interior);
      engine.update(null, null, P.rig.root.position, ac.vel);
      audio.setWind(S.paused ? 0 : ac.speed / KT, { interior });
      const vs = P.ap._vstall();
      // D25: off by default; when on, only right at the stall (soft hum, see audio)
      audio.setStallHorn(settings().stallHorn && !ac.onGround && !S.paused && ac.agl > 3 && !(ac.vtol > 0.2) ? clamp((vs * 1.03 + 3 * KT - ac.speed) / (3 * KT), 0, 1) : 0);
      audio.setRolling(ac.onGround && !S.paused ? ac.gs : 0, ac.surface, { interior });
      audio.setFlapsMotor(Math.abs(ac.flapsPos - ac.ctl.flaps) > 0.01);
    } else { audio.setWind(0); audio.setStallHorn(0); audio.setRolling(0, 'runway'); audio.setFlapsMotor(false); }
    for (const e of traffic.list) {
      if (e.player) continue;
      let v = aiVoices.get(e);
      if (!v) { v = audio.createEngineVoice({ gain: 0.8, kind: e.ac.engineKind }); if (!v) continue; aiVoices.set(e, v); }
      const ej = e.ac.engineKind && e.ac.engineKind !== 'piston';
      v.setRPM(e.ac.crashed ? 0 : (ej ? e.ac.n1 * 100 : e.ac.instruments().rpm), e.ac.eng);
      v.setAfterburner?.(e.ac.ab || 0);
      if (e.ac.liftFan > 0) v.setLiftFan?.(e.ac.liftFan * (0.35 + 0.65 * e.ac.eng));
      v.update(null, null, e.rig.root.position, e.ac.vel);
    }
    for (const [e, v] of aiVoices) if (!traffic.list.includes(e)) { v.dispose(); aiVoices.delete(e); }
  } catch (e) { /* audio must never break the frame */ }
}

// ---------------- test hooks ----------------
const summary = (e) => {
  const ac = e.ac;
  return {
    id: ac.id, name: e.name, player: e.player, x: +ac.pos.x.toFixed(1), z: +ac.pos.z.toFixed(1), alt: +ac.alt.toFixed(1), agl: +ac.agl.toFixed(1),
    speedKt: +(ac.speed / KT).toFixed(1), heading: +ac.heading.toFixed(1), pitch: +(ac.pitch * 57.3).toFixed(1), bank: +(ac.bank * 57.3).toFixed(1),
    vsFpm: Math.round(ac.vs / FT * 60), onGround: ac.onGround, crashed: ac.crashed, crashReason: ac.crashReason, surface: ac.surface,
    phase: e.ap?.phase, leg: e.ap?.leg?.kind, sub: e.ap?.sub, legIndex: e.ap?.i, apMode: traffic.modeOf(e), modes: modesOf(e), ctl: { ...ac.ctl },
    lastTouchdown: ac.lastTouchdown,
    stovl: ac.P.stovl ? { mode: e.ap?.stovlMode ?? null, vtol: +ac.vtol.toFixed(2), nozzle: +ac.nozzle.toFixed(2), fan: +ac.liftFan.toFixed(2), heat: +ac.hoverHeat.toFixed(2), level: ac.stovlLevel ?? null } : null,
  };
};
window.__game = {
  get S() { return S; },
  state: () => ({
    mode: S.mode, paused: S.paused, view: S.view, quality: R?.quality, fps: gov ? +gov.fps.toFixed(1) : 0, shot: attract?.shot,
    activeEnd: wiring?.activeEnd(), game: wiring?.state(), player: S.player ? summary(S.player) : null, ai: traffic ? traffic.list.filter((e) => !e.player).map(summary) : [],
  }),
  setControls: (c, ms = 1000) => controls.inject(c, ms),
  autoState: () => (S.player ? { ...traffic.autoState(S.player), btn: autoBtn?.el.hidden ? null : autoBtn?.state, label: autoBtn?.el.querySelector('b')?.textContent } : null), // CONTROLS
  mouseAim: () => mouseAim && { enabled: mouseAim.enabled, engaged: mouseAim.engaged, locked: mouseAim.state.locked, hdg: mouseAim.state.hdg, pitch: mouseAim.state.pitch, zoom: mouseAim.zoom }, // CONTROLS
  get mouseAimObj() { return mouseAim; }, // CONTROLS (tools/test-controls.mjs --falsify only)
  release: () => controls.release(),
  clearAround: (x, z, r = 80) => attract?.clearAround(x, z, r), // MAPTASKS: story ground starts (js/story/actors.js placeGround)
  teleport(o) {
    const P = S.player; if (!P) return false;
    P.ac.place({ x: o.x, z: o.z, alt: o.alt, heading: o.heading ?? 90, speed: (o.speedKt ?? 0) * KT, throttle: o.throttle, flaps: o.flaps }, env);
    P.ap._endStovl?.();
    P.ap.replan();
    try { wiring.link?.placed(P, 8); } catch (e) { /* */ }
    return true;
  },
  setView, start: (m = 'free') => { ui.enterGameplay(); return onPlay(m); }, quit: () => { quitPlay(); ui.showMenu(); },
  phase: () => S.player?.ap.phase,
  landButton: () => land && { hidden: land.el.hidden, state: land.el.dataset.state, ctx: land.context ? { key: land.context.key, label: land.context.label, sub: land.context.sub, state: land.context.state, alt: land.context.alt?.key ?? null } : null,
    label: land.el.querySelector('b')?.textContent, alt: land.el.dataset.now === '1' ? land.el.querySelector('.krz-land-now')?.textContent : null },
  get aircraft() { return traffic ? traffic.list.map(summary) : []; },
  log: () => S.log.slice(),
  controlsRects: () => {
    const r = controls.rects();
    const o = {};
    for (const k in r) if (r[k] && k !== 'brake' && k !== 'thrCol') o[k] = { x: r[k].x, y: r[k].y, w: r[k].width, h: r[k].height };
    return o;
  },
  treeTop: (x, z, pad = 0) => env?.treeTop?.(x, z, pad) ?? null,
  get traffic() { return traffic; }, get renderer() { return R; }, get camera() { return camera; },
  get hud() { return ghud && { score: ghud.score.state, prompts: ghud.prompts.state, coach: ghud.coach.state, takeoffCoach: toCoach?.state || null, target: S.oppTarget || null }; },
  get wiring() { return wiring; }, get ghud() { return ghud; }, get world() { return world; },
  get boarding() { return boarding; }, get cargo() { return cargo; }, // STAIRS
  get quality() { return { tier: R?.quality, auto: gov?.auto, fps: gov ? +gov.fps.toFixed(1) : 0, history: gov?.history || [] }; },
};

if (new URLSearchParams(location.search).has('dbg')) import('./core/debuglog.js').then((m) => m.startDebugLog(window.__game)).catch(() => {});

boot().catch((e) => {
  console.error(e);
  showFatal('The airfield failed to open', String(e && e.message || e));
});

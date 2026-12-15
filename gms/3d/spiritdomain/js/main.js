import { STEP } from './config.js';
import { generateZone } from './world/generate.js';
import { createSim } from './sim/sim.js';
import { createRenderer } from './render/renderer.js';
import { lookOf } from './render/gear.js';
import { createInput } from './input.js';
import * as M from './meta/meta.js';
import { loadSave, writeSave, wipeSave, hasSave, SET_KEY } from './meta/save.js';
import { slotOf, classOf, itemSource, setSources } from './meta/items.js';
import { createHud } from './ui/hud.js';
import { createScreens } from './ui/screens.js';
import { createGearScreen } from './ui/gear.js';
import { createSanctumUI, shopScreen, smithScreen, seerScreen } from './ui/sanctum.js';
import { frameURL, slotURL, cursorURL } from './ui/pix.js';
import { SHOTS } from './shots.js';
import { createAudio } from './audio/index.js';
import { createSecretUI, codexScreen } from './ui/secrets.js';
import { SECRET } from './data/secrets.js';
import * as QM from './meta/quests.js';
import * as EM from './meta/endless.js';
import { endlessZone, endlessCity, isEcho } from './data/endless.js';
import { ARRIVAL, EXPAND, CLEAR, SURVIVOR as LINES, ENDLESS_LINES, fill } from './data/story.js';
import { SURVIVOR } from './data/survivors.js';
import { createTeller, createOpening } from './ui/story.js';
import { questScreen, questTitle } from './ui/quests.js';
import { endlessDoor, endlessWon, endlessDead } from './ui/endless.js';
import { createTapGate } from './ui/tapgate.js';

const Q = new URLSearchParams(location.search), num = (k, d) => (Q.has(k) ? +Q.get(k) : d), CSS = document.documentElement.style;
const canvas = document.getElementById('view'), stage = document.getElementById('stage'), ui = document.getElementById('ui'), shot = SHOTS[Q.get('shot')], auto = Q.get('auto') === '1';
// Test and soak runs never touch the save or the account layer.
const hermetic = auto || !!shot || Q.has('test') || Q.has('stage') || Q.has('lvl');
const boot = hermetic ? { meta: M.createMeta(), from: 'test' } : loadSave(); let meta = boot.meta;
if (hermetic && Q.has('zone')) { meta.zone = num('zone', 1); for (let d = 1; d < meta.zone; d++) meta.cleared[d] = 600; }
if (boot.error) console.warn('save:', boot.from, boot.error?.message);
// Each dimension is its own city. A real run switching dimension reloads into it (?go=1 starts the run straight away).
const cityOf = (z) => Math.max(1, Math.min(10, z | 0));
// ?go=1 a campaign run, ?go=open the opening of a new save, ?go=endless the next endless depth.
const goKind = hermetic ? '' : Q.get('go') || '', wantCity = goKind === 'endless' && meta.endlessRun ? endlessCity(meta.endlessRun.depth) : goKind === 'open' ? 1 : cityOf(meta.zone);
const zone = generateZone(Q.has('zone') || hermetic ? num('zone', 1) : wantCity, num('seed', 1));
const goNow = !!goKind && zone.id === wantCity; if (Q.has('go')) history.replaceState(null, '', location.pathname);
const opts = { seed: num('seed', 1), zone, god: Q.get('god') === '1', level: num('lvl', 0) };
let sim = createSim({ ...opts, dim: meta.zone, stage: num('stage', shot?.stage ?? 0), loadout: M.loadout(meta) });

// ---- settings ----
const settings = { swap: false, numbers: true, quality: 'auto', shake: 1, music: 0.7, sfx: 0.8, dark: 0.5 }; try { Object.assign(settings, JSON.parse(localStorage.getItem(SET_KEY) || '{}')); } catch { /* private mode */ }
const forced = Q.get('q') || (settings.quality !== 'auto' ? settings.quality : null), first = forced || (matchMedia('(pointer: coarse)').matches ? 'med' : 'high');
const R = createRenderer({ canvas, sim, quality: first }); let lockQ = !!forced;
const input = createInput({ root: stage, groundAt: R.pipe.groundAt, playerPos: () => sim.state.player });
const applySettings = () => { input.setSide(settings.swap); R.opts.shake = settings.shake; R.view.over.numbers = settings.numbers; };
const listeners = [R.onEvent];
const game = window.__game = { get sim() { return sim; }, renderer: R, zone, input, get meta() { return meta; }, settings, on: (f) => listeners.push(f), ready: false, frames: 0, paused: false, mode: 'title', cpu: 0, fps: 0, stats: R.stats, errors: window.__bootErrors, saveFrom: boot.from };
const persist = () => { if (!hermetic) writeSave(meta); };
const dress = () => R.wear(lookOf(meta, M.equipped(meta)));

// ---- pixel scale: one art pixel is --u CSS px, always a whole number of device pixels ----
function scale() { const dpr = Math.min(devicePixelRatio || 1, 4), m = Math.min(innerWidth, innerHeight), t = Math.max(1.33, Math.min(5, m / 540)); let u = Math.round(t * dpr) / dpr; if (dpr === 1 && m >= 600) u = Math.max(2, u); CSS.setProperty('--u', u + 'px'); }
CSS.setProperty('--frame', `url(${frameURL()})`); CSS.setProperty('--frame-hot', `url(${frameURL('ffd05c', '3a1c50')})`); CSS.setProperty('--frame-dim', `url(${frameURL('6c5890', '1a1030')})`); CSS.setProperty('--frame-red', `url(${frameURL('e0506c', '30102c')})`); CSS.setProperty('--slot', `url(${slotURL()})`); CSS.setProperty('--slot-on', `url(${slotURL('ffc850')})`); CSS.setProperty('--cur', `url(${cursorURL()}) 16 16, crosshair`);
scale();

// ---- flow: title -> (story) -> sanctum <-> play <-> boons/pause/gear -> dead | won -> relic -> rewards -> sanctum ----
let gearFrom = null, ended = 0, kind = 'campaign', anchored = false;
const api = {
  get meta() { return meta; }, settings, sim: () => sim, hasSave: () => !hermetic && hasSave() && (meta.runs > 0 || meta.seenIntro),
  cont() { toSanctum(); },
  fresh() { if (!hermetic) wipeSave(); meta = M.createMeta(); meta.seenIntro = true; persist(); dress(); playOpening(); },
  start() { run(); },
  resume() { screens.close(); go('play'); },
  pick(i) { if (sim.act({ t: 'pick', i })) { screens.close(); go('play'); } }, reroll() { if (sim.act({ t: 'reroll' })) screens.boons(); },
  set(k, v) { settings[k] = v; try { localStorage.setItem(SET_KEY, JSON.stringify(settings)); } catch { /* private mode */ } applySettings(); if (k === 'dark' && v >= 1) menuSecret('mDark'); if (k === 'quality') { lockQ = v !== 'auto'; if (v !== 'auto') R.setQuality(v); } },
  codex(prev) { openCodex(false, prev); }, logo() { menuSecret('mLogo'); },
  wear(ids) { meta.skills.splice(0, 2, ...ids); sim.act({ t: 'skills', ids }); hud.rebuild(); persist(); },
  after(anchor) { const r = M.onDeath(meta, sim.state, anchor); persist(); if (r.anchored) run(true); else toSanctum(); },
  quit() { if (kind === 'endless') EM.onEndlessDeath(meta, sim.state); else M.onDeath(meta, sim.state, false); persist(); toSanctum(); },
  quests(prev) { openQuests(prev); },
  relic(id) { M.chooseRelic(meta, id); persist(); },
  toSanctum() { toSanctum(); },
  gear() { openGear(); },
};
const hud = createHud({ root: ui, input, getSim: () => sim, project: R.pipe.project, onPause: () => pause(), onHelp: () => { go('pause'); screens.help(() => api.resume()); }, onGear: () => openGear(), onSkip: () => (opening.on ? opening.skip() : sim.act({ t: 'skip' })) }), screens = createScreens({ root: ui, api });
listeners.push((e) => hud.onEvent(e));
// ---- secrets ----
const sui = createSecretUI({ root: ui, onExamine: () => sim.act({ t: 'secret' }) });
R.secrets.setFound(() => meta.secrets);
const paid = (rec) => { if (!rec) return; sui.show(rec); if (rec.pet && meta.pet === rec.pet && game.mode === 'play') sim.act({ t: 'pet', id: rec.pet }); if (rec.item) hud.loot(rec.item, true, false); persist(); game.found = [...(game.found || []), rec.id]; };
function menuSecret(id) { const rec = M.claimSecret(meta, id); if (!rec) return; paid(rec); listeners.forEach((f) => f({ t: 'secret', id, x: zone.anchor.x, z: zone.anchor.z, menu: true })); }
listeners.push((e) => {
  if (e.t === 'secret' && !e.menu) { if (e.boss) sui.show({ id: e.id, fight: true }); else paid(M.claimSecret(meta, e.id)); }
  else if (e.t === 'secretWon') paid(M.claimSecret(meta, e.id));
  else if (e.t === 'secretNo') sui.show({ no: e.text });
});
// A click or tap on the thing itself examines it (before the attack or the stick sees the press).
const hitSecret = (cx, cy, x, z) => { R.pipe.project(x, 0.5, z, pa); R.pipe.project(x + 1, 0.5, z, pb); return Math.hypot(pa.x - cx, pa.y - cy) < Math.max(34, (pb.x - pa.x) * 1.1); };
stage.addEventListener('pointerdown', (e) => {
  if (e.target.closest('button') || screens.open) return;
  if (game.mode === 'play') { const s = sim.W.secretNear(); if (s && hitSecret(e.clientX, e.clientY, s.x, s.z)) { e.stopPropagation(); e.preventDefault(); sim.act({ t: 'secret', id: s.id }); } return; }
  if (game.mode === 'sanctum') for (const s of R.secrets.sanctumSpots()) if (hitSecret(e.clientX, e.clientY, s.x, s.z)) { e.stopPropagation(); const d = SECRET[s.id], c = d.cond?.count; if (c && meta.secrets.length < c) { sui.show({ no: 'It does not trust you yet.' }); return; } const rec = M.claimSecret(meta, s.id); listeners.forEach((f) => f({ t: 'sanctumSecret', id: s.id, x: s.x, z: s.z })); paid(rec); sanctumUI.refresh(); return; }
}, true);
// Loot and potions leave the run the moment they happen, so a death or a closed tab never takes them back.
// ---- story, survivors, quests ----
const emit = (e) => { for (const f of listeners) f(e); };
const teller = createTeller(emit);
const opening = createOpening({ sim: () => sim, R, hud, emit, done: () => run() });
const questDone = (L) => { for (const q of L) if (q) hud.say(`Quest done: ${questTitle(q)}. ${QM.rewardText(q.reward)}`, 'good'); if (L.length) persist(); };
listeners.push((e) => {
  if (game.mode !== 'play' || sim.state.calm) return;
  const S = sim.state, z = meta.zone;
  if (e.t === 'rescue') { const who = QM.rescue(meta, e.id); if (who) { teller.say([[who.name, LINES[e.id].rescue]], 0, true); hud.say(`${who.name} is safe. They will wait in the Sanctum`, 'good'); persist(); questDone(QM.questCheck(meta, z)); } }
  else if (e.t === 'survivorSeen') hud.say(LINES[e.id]?.seen || 'Someone is out there', 'good');
  else if (e.t === 'survivorGuarded') hud.say(`Clear them away from ${SURVIVOR[e.id]?.name || 'them'} first`, 'bad');
  else if (e.t === 'domainSettled' && kind === 'campaign' && EXPAND[z]?.[e.stage]) teller.say([EXPAND[z][e.stage]], 1.2);
  else if (e.t === 'complete') teller.say(kind === 'endless' ? ENDLESS_LINES.clear.map(([w, t]) => [w, fill(t, S.zone.depth)]) : CLEAR[z] || [], 0.6);
  questDone(QM.questEvent(meta, e, { zone: z, time: S.time, anchored, endless: kind === 'endless' }));
});
listeners.push((e) => { if (e.t === 'loot') { const r = M.onLoot(meta, e.item); hud.loot(e.item, e.big, !!r.salvaged); persist(); } else if (e.t === 'potion') { M.onPotion(meta); hud.say('Mending Draught', 'good'); } });

// ---- gear screen: the hero large in the hole, everything else in the panel ----
const gearHost = document.createElement('div');
const gear = createGearScreen({ host: gearHost, api: {
  get meta() { return meta; }, touch: () => document.body.classList.contains('touch'), canRespec: () => gearFrom === 'sanctum',
  close: () => closeGear(),
  changed(quiet) { dress(); if (gearFrom !== 'sanctum') { const eq = M.equipped(meta), w = eq.find((it) => slotOf(it) === 'weapon'); sim.act({ t: 'gear', gear: eq.map(itemSource), weapon: (w && classOf(w)) || 'sword', sources: setSources(eq) }); } void quiet; persist(); },
} });
function openGear() {
  if (game.mode === 'gear') return closeGear();
  if (game.mode === 'play' && (sim.state.over || sim.state.choice)) return; if (!['play', 'pause', 'sanctum'].includes(game.mode)) return;
  gearFrom = game.mode === 'sanctum' ? 'sanctum' : 'play'; if (gearFrom === 'sanctum') sanctumUI.show(false);
  go('gear'); screens.mount('gear', (el) => { el.appendChild(gearHost); gear.open(); }, (e) => { if (e.code === 'Escape' || e.code === 'KeyI' || e.code === 'Tab') { closeGear(); return true; } return gear.key(e); });
  heroFix = null;
}
function closeGear() { gear.hide(); screens.close(); R.fix(null); if (gearFrom === 'sanctum') toSanctum(true); else { go('play'); } gearFrom = null; }
let heroFix = null, sanctFix = null; const pa = {}, pb = {};
// The Sanctum is framed to about 21 x 15 m whatever the screen, so every stall and pin fits.
function aimSanctum() { R.pipe.project(0, 0, 0, pa); R.pipe.project(1, 0, 0, pb); const ppm = pb.x - pa.x, tall = innerHeight > innerWidth; if (ppm > 0.1) sanctFix.zoom = Math.max(0.3, Math.min(3, R.pipe.zoom * ppm / Math.min(innerWidth / (tall ? 19.5 : 22), innerHeight / 19 / 0.8))); }
// The camera is pinned so the hero stands in the hole at about two thirds of its height; it converges over a few frames.
function aimHero() {
  const hole = gearHost.querySelector('.hole'); if (!hole) return; const r = hole.getBoundingClientRect(), p = sim.state.player;
  if (!heroFix) heroFix = { x: p.x, z: p.z, zoom: 1 };
  // Actors lean towards the camera, so a standing hero reads about 3 m tall on screen whatever the pitch says.
  R.fix(heroFix); R.pipe.project(p.x, 0, p.z, pa); R.pipe.project(p.x + 1, 0, p.z, pb);
  const tall = (pb.x - pa.x) * 3, want = Math.min(r.height * 0.6, r.width * 1.5); if (tall > 1) heroFix.zoom = Math.max(0.15, Math.min(3, R.pipe.zoom * tall / want));
  R.pipe.project(p.x, 1.1, p.z, pa); R.pipe.project(p.x + 1, 1.1, p.z + 1, pb);
  const kx = pb.x - pa.x, kz = pb.y - pa.y; if (Math.abs(kx) < 1e-3 || Math.abs(kz) < 1e-3) return;
  heroFix.x += (pa.x - (r.left + r.width / 2)) / kx; heroFix.z += (pa.y + tall * 0.12 - (r.top + r.height * 0.5)) / kz;
}

// ---- the Sanctum ----
const sanctumUI = createSanctumUI({ root: ui, spots: R.sanctum.spots, api: {
  get meta() { return meta; }, touch: () => document.body.classList.contains('touch'), project: R.pipe.project,
  start: () => run(), gear: () => openGear(),
  open(k) { if (k === 'help') { screens.help(back); return; } if (k === 'settings') { screens.settings(back); return; } if (k === 'title') { toTitle(); return; } sanctumUI.show(false); if (k === 'codex') { openCodex(true, back); return; } if (k === 'pets') { openCodex(true, back, { tab: 'pets', sel: '' }); return; } if (k === 'quests') { openQuests(back); return; } if (k === 'endless') { screens.mount('endless', (el) => endlessDoor(el, { get meta() { return meta; }, enter: (f) => runEndless(f), back }), (e) => { if (e.code === 'Escape') back(); return true; }); return; } screens.mount(k, (el) => ({ shop: shopScreen, smith: smithScreen, seer: seerScreen })[k](el, sub), (e) => { if (e.code === 'Escape') back(); return true; }); },
} });
const back = () => { screens.close(); toSanctum(true); };
function openQuests(prev) { if (game.mode === 'sanctum') sanctumUI.show(false); screens.mount('quests', (el) => questScreen(el, { get meta() { return meta; }, current: kind === 'campaign' ? meta.zone : 0, back: prev }), (e) => { if (e.code === 'Escape') prev(); return true; }); }
function openCodex(canEquip, prev, st) {
  if (canEquip) sanctumUI.show(false);
  const capi = { get meta() { return meta; }, canEquip, back: prev, wearTitle(id) { M.wearTitle(meta, id); persist(); }, wearPet(id) { M.wearPet(meta, id); sim.act({ t: 'pet', id: meta.pet || null }); persist(); } };
  screens.mount('codex', (el) => codexScreen(el, capi, st), (e) => { if (e.code === 'Escape') prev(); return true; });
}
const sub = { get meta() { return meta; }, touch: () => document.body.classList.contains('touch'), back, changed() { dress(); persist(); }, confirm: (t, p, y, fn) => screens.confirm(t, p, y, fn, () => sanctumUI.show(true)), ascended(n) { screens.close(); toSanctum(); hud.say(`Ascended. ${n} Echoes.`, 'good'); } };

function go(mode) { game.mode = mode; game.paused = mode === 'pause' || mode === 'boons' || (mode === 'gear' && gearFrom !== 'sanctum'); input.enable(mode === 'play'); hud.show(mode === 'play' || mode === 'pause' || mode === 'boons' || mode === 'end' || mode === 'cine'); R.sanctum.show(mode === 'sanctum' || (mode === 'gear' && gearFrom === 'sanctum'), { people: meta.survivors, endless: meta.endless }); cloud?.setMenu?.(mode === 'title' || mode === 'sanctum'); }
function pause() { if (game.mode !== 'play' || sim.state.over) return; go('pause'); screens.pause(); }
function restore() { for (const id of zone.reset()) R.world.sync(zone.breakables[id]); }
let acc = 0;
function load(o, L = M.loadout(meta)) { restore(); R.clouds.off = false; sim = createSim({ ...opts, dim: meta.zone, ...o, loadout: L }); R.setSim(sim); hud.rebuild(); dress(); ended = 0; acc = 0; }
function run(anch = false) {
  if (!hermetic && !Q.has('zone') && cityOf(meta.zone) !== zone.id) { persist(); location.replace(location.pathname + '?go=1'); return; }
  kind = 'campaign'; anchored = anch; opts.seed = opts.seed + (meta.runs ? 1 : 0); sanctumUI.show(false); load({ stage: 0 }, M.beginRun(meta)); screens.close(); R.fix(null); go('play');
  hud.plate(sim.state.zone.name, sim.state.zone.line, 3, 'zone'); teller.clear(); teller.say(ARRIVAL[meta.zone] || [], 3.4); persist();
}
// Endless: each depth is its own city, so a new one reloads into it like a new dimension.
function runEndless(fresh, depth) {
  if (depth) { meta.endless = true; meta.endlessRun = { depth, boons: [] }; } else if (fresh || !meta.endlessRun) EM.beginEndless(meta);
  const d = meta.endlessRun.depth, city = endlessCity(d);
  if (!hermetic && !Q.has('zone') && city !== zone.id) { persist(); location.replace(location.pathname + '?go=endless'); return; }
  kind = 'endless'; anchored = false; opts.seed = 1000 + d; sanctumUI.show(false); load({ stage: 0, zd: endlessZone(d) }, EM.endlessLoadout(meta)); screens.close(); R.fix(null); go('play');
  const A = ENDLESS_LINES.arrive[d % ENDLESS_LINES.arrive.length]; hud.plate(`Depth ${d}`, sim.state.zone.name.replace(/, depth \d+$/, ''), 3, 'zone', isEcho(d) ? 'He is watching this one.' : '');
  teller.clear(); teller.say([[A[0], fill(A[1], d)], ...(isEcho(d) ? [ENDLESS_LINES.echo[(d / 5 | 0) % ENDLESS_LINES.echo.length]] : [])], 3.4); persist();
}
// The opening for a new save, in Ashfall Row's street with the hero lying in the dark.
function playOpening() {
  if (!hermetic && !Q.has('zone') && zone.id !== 1) { persist(); location.replace(location.pathname + '?go=open'); return; }
  screens.close(); sanctumUI.show(false); load({ stage: 0 }); sim.state.calm = true; go('cine'); opening.start();
}
function toTitle() { sanctumUI.show(false); load({ stage: 2 }); sim.state.calm = true; sim.state.player.x = sim.state.player.px = 1.6; sim.state.player.z = sim.state.player.pz = 6.4; go('title'); screens.title(); }
function toSanctum(keep) {
  if (!keep || game.mode !== 'sanctum') { kind = 'campaign'; teller.clear(); load({ stage: 0 }); R.clouds.off = true; const S = sim.state, p = S.player; S.calm = true; sim.W.god = true; p.x = p.px = zone.anchor.x + 0.2; p.z = p.pz = zone.anchor.z + 1.9; p.yaw = 0.15; }
  screens.close(); go('sanctum'); sanctumUI.show(true); sanctFix = { x: zone.anchor.x, z: zone.anchor.z - 1.4, zoom: 0.8 }; R.fix(sanctFix); persist();
}
let last = performance.now(), slow = 0, seen = 0, pan = 0; const burn = num('slow', 0); game.tierLog = [];
addEventListener('keydown', (e) => {
  if (e.target && /INPUT/.test(e.target.tagName) && e.code !== 'Escape') return;
  if ((e.code === 'KeyI' || e.code === 'Tab') && (game.mode === 'play' || game.mode === 'sanctum' || (game.mode === 'pause' && screens.open === 'pause'))) { e.preventDefault(); if (game.mode === 'pause') screens.close(); openGear(); return; }
  if (e.code === 'Tab' && screens.open) e.preventDefault();
  if (sim.state.reveal && game.mode === 'play' && !screens.open && /^(Escape|Space|Enter)$/.test(e.code)) { e.preventDefault(); sim.act({ t: 'skip' }); return; }
  if (opening.on && /^(Escape|Space|Enter)$/.test(e.code)) { e.preventDefault(); opening.skip(); return; }
  if (screens.open) { if (screens.key(e) && (e.code === 'Escape' || e.code === 'Space')) e.preventDefault(); } else if ((e.code === 'Escape' || e.code === 'KeyP') && game.mode === 'play') pause();
});
addEventListener('blur', () => { if (!auto && !shot && !gate.on) pause(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && !auto) { pause(); persist(); } });

const fs = document.getElementById('fs'), doc = document.documentElement;
if (!doc.requestFullscreen && !doc.webkitRequestFullscreen) fs.classList.add('hidden');
fs.addEventListener('click', () => { if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document); else (doc.requestFullscreen || doc.webkitRequestFullscreen).call(doc)?.catch?.(() => {}); fs.blur(); });
const resize = () => { scale(); R.resize(); heroFix = null; }; addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 200));

// ---- the account layer: optional, never awaited; offline or blocked it simply is not there ----
let cloud = null;
if (!hermetic) import('./cloud.js').then((m) => { cloud = m; cloud.setMenu(game.mode === 'title' || game.mode === 'sanctum'); }).catch((e) => console.info('account layer unavailable:', e?.message || e));

applySettings(); dress(); hud.rebuild();
game.api = api; game.openCodex = openCodex; game.screens = screens; game.go = go; game.toSanctum = toSanctum; game.openGear = openGear; game.persist = persist; game.runEndless = runEndless; game.run = run; game.playOpening = playOpening; game.openQuests = openQuests; game.teller = teller; game.opening = opening;
createAudio(game);
// After a reload straight into play nobody has tapped yet: on iPhone the sound stays off until they do, so wait for it.
const gate = createTapGate({ root: ui, audio: () => game.audio, onGo: () => { game.paused = game.mode === 'pause' || game.mode === 'boons'; } }); game.gate = gate;
if (shot) { go('play'); shot.setup({ get sim() { return sim; }, R, game, hud, screens, go, api, listeners, meta, toSanctum, openGear, dress }); } else if (auto || Q.has('stage') || Q.has('lvl') || Q.has('play')) go('play'); else if (goNow) { toTitle(); if (goKind === 'open') playOpening(); else if (goKind === 'endless') runEndless(); else run(); if (gate.check(Q.has('tapgate'))) game.paused = true; } else toTitle();

const botIn = {}, IDLE = { mx: 0, mz: 0, aimX: 0, aimZ: 0 };
function tick(inp) { sim.step(inp); const ev = sim.drainEvents(); for (let i = 0; i < ev.length; i++) for (const f of listeners) f(ev[i]); }
function frame(now) {
  requestAnimationFrame(frame);
  if (burn) { const t = performance.now() + burn; while (performance.now() < t); }   // ?slow=ms: a deliberately slow machine, to prove the step-down
  const raw = (now - last) / 1000, dt = Math.min(0.1, raw), t0 = performance.now(); last = now; const S = sim.state;
  if (!game.paused) { acc += dt * S.slowmo; while (acc >= STEP) { const bot = auto && game.mode === 'play'; tick(game.mode !== 'play' ? IDLE : bot ? sim.botInput(botIn) : input.read()); acc -= STEP; if (S.choice) { acc = 0; break; } } }
  if (game.mode === 'play' && S.choice && !auto) { go('boons'); screens.boons(); }
  const waiting = S.pickups.some((p) => p.kind === 'item');
  teller.update(dt, game.mode === 'play' && !game.paused && !S.cine && !S.reveal); if (game.mode === 'cine') opening.update(dt);
  if (game.mode === 'play' && S.over && !ended && S.overT > (S.over === 'won' ? 2.6 : 1.5) && (!waiting || S.overT > 9) && (S.over !== 'won' || !teller.busy || S.overT > 9)) {
    ended = 1;
    if (auto) { if (S.over === 'won') { const r = M.onComplete(meta, S); if (r.relics.length) M.chooseRelic(meta, r.relics[0]); } else M.onDeath(meta, S, false); game.results = [...(game.results || []), S.over + ' ' + S.time.toFixed(0)]; run(); }
    else if (kind === 'endless') { input.enable(false); game.mode = 'end'; const eapi = { get meta() { return meta; }, enter: (f) => runEndless(f), sanctum: () => toSanctum() };
      if (S.over === 'won') { const r = EM.onEndlessClear(meta, S); persist(); screens.mount('ewon', (el) => endlessWon(el, eapi, r)); } else { const r = EM.onEndlessDeath(meta, S); persist(); screens.mount('edead', (el) => endlessDead(el, eapi, r)); } }
    else { input.enable(false); game.mode = 'end'; if (S.over === 'won') { screens.complete(M.onComplete(meta, S)); persist(); cloud?.finished?.(); } else screens.dead(); }
  }
  if (game.mode === 'title') { pan += dt; R.fix({ x: zone.anchor.x + Math.sin(pan * 0.07) * 9, z: zone.anchor.z + 1.2 + Math.sin(pan * 0.11) * 2.4, zoom: 1 }); }
  if (game.mode === 'gear') { S.player.yaw = 0; aimHero(); }
  if (game.mode === 'sanctum' && sanctFix) aimSanctum();
  R.draw(game.paused ? 1 : acc / STEP, game.paused ? 0 : dt); if (game.mode !== 'title' && game.mode !== 'sanctum') hud.update(dt); sanctumUI.update(); sui.update(dt, game.mode === 'play' && !S.choice ? sim.W.secretNear()?.id || '' : '');
  game.cpu += (performance.now() - t0 - game.cpu) * 0.05; game.fps += (1 / Math.max(raw, 1e-3) - game.fps) * 0.05;
  if (++game.frames === 2) { window.__bootReady = game.ready = true; document.getElementById('boot').classList.add('done'); }
  // Step quality down after three bad seconds; never back up mid-session.
  if (!lockQ && game.frames > 120 && raw < 0.2) { seen++; if (raw > 1 / 48) slow++; if (seen > 180) { if (slow > 110 && R.tier !== 'low') { const from = R.tier; R.setQuality(from === 'high' ? 'med' : 'low'); game.tierLog.push({ at: +(now / 1000).toFixed(1), from, to: R.tier }); console.info('quality stepped down', from, '->', R.tier); } slow = seen = 0; } }
}
requestAnimationFrame(frame);

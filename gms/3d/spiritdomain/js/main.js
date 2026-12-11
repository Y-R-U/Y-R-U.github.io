import { STEP } from './config.js';
import { generateZone } from './world/generate.js';
import { createSim } from './sim/sim.js';
import { createRenderer } from './render/renderer.js';
import { createInput } from './input.js';
import { createMeta, loadout, onDeath, onComplete } from './meta/meta.js';
import { createHud } from './ui/hud.js';
import { createScreens } from './ui/screens.js';
import { frameURL, slotURL, cursorURL } from './ui/pix.js';
import { SHOTS } from './shots.js';

const Q = new URLSearchParams(location.search), num = (k, d) => (Q.has(k) ? +Q.get(k) : d), CSS = document.documentElement.style;
const canvas = document.getElementById('view'), stage = document.getElementById('stage'), ui = document.getElementById('ui'), shot = SHOTS[Q.get('shot')], auto = Q.get('auto') === '1';
const meta = createMeta(), zone = generateZone(num('zone', 1), num('seed', 1));
const opts = { seed: num('seed', 1), zone, god: Q.get('god') === '1', level: num('lvl', 0) };
let sim = createSim({ ...opts, stage: num('stage', shot?.stage ?? 0), loadout: loadout(meta) });

// ---- settings ----
const SK = 'spiritdomain.settings.v1', settings = { swap: false, numbers: true, quality: 'auto', shake: 1, music: 0.7, sfx: 0.8 }; try { Object.assign(settings, JSON.parse(localStorage.getItem(SK) || '{}')); } catch { /* private mode */ }
const forced = Q.get('q') || (settings.quality !== 'auto' ? settings.quality : null), first = forced || (matchMedia('(pointer: coarse)').matches ? 'med' : 'high');
const R = createRenderer({ canvas, sim, quality: first }); let lockQ = !!forced;
const input = createInput({ root: stage, groundAt: R.pipe.groundAt, playerPos: () => sim.state.player });
const applySettings = () => { input.setSide(settings.swap); R.opts.shake = settings.shake; R.view.over.numbers = settings.numbers; };
const listeners = [R.onEvent];
const game = window.__game = { get sim() { return sim; }, renderer: R, zone, input, meta, settings, on: (f) => listeners.push(f), ready: false, frames: 0, paused: false, mode: 'title', cpu: 0, fps: 0, stats: R.stats, errors: window.__bootErrors };

// ---- pixel scale: one art pixel is --u CSS px, always a whole number of device pixels ----
function scale() { const dpr = Math.min(devicePixelRatio || 1, 4), m = Math.min(innerWidth, innerHeight), t = Math.max(1.33, Math.min(5, m / 540)); let u = Math.round(t * dpr) / dpr; if (dpr === 1 && m >= 600) u = Math.max(2, u); CSS.setProperty('--u', u + 'px'); }
CSS.setProperty('--frame', `url(${frameURL()})`); CSS.setProperty('--frame-hot', `url(${frameURL('ffd05c', '3a1c50')})`); CSS.setProperty('--frame-dim', `url(${frameURL('6c5890', '1a1030')})`); CSS.setProperty('--frame-red', `url(${frameURL('e0506c', '30102c')})`); CSS.setProperty('--slot', `url(${slotURL()})`); CSS.setProperty('--slot-on', `url(${slotURL('ffc850')})`); CSS.setProperty('--cur', `url(${cursorURL()}) 16 16, crosshair`);
scale();

// ---- flow: title -> play <-> boons/pause -> dead | won ----
const api = {
  meta, settings, sim: () => sim,
  start() { if (game.mode !== 'title') return; run(0); hud.plate(sim.state.zone.name, sim.state.zone.line, 3, 'zone'); },
  resume() { screens.close(); go('play'); },
  pick(i) { if (sim.act({ t: 'pick', i })) { screens.close(); go('play'); } }, reroll() { if (sim.act({ t: 'reroll' })) screens.boons(); },
  set(k, v) { settings[k] = v; try { localStorage.setItem(SK, JSON.stringify(settings)); } catch { /* private mode */ } applySettings(); if (k === 'quality') { lockQ = v !== 'auto'; if (v !== 'auto') R.setQuality(v); } },
  wear(ids) { meta.skills.splice(0, 2, ...ids); sim.act({ t: 'skills', ids }); hud.rebuild(); },
  after(anchor, title) { if (anchor !== null) onDeath(meta, sim.state, anchor); if (title) toTitle(); else run(0); },
  quit() { onDeath(meta, sim.state, false); toTitle(); },
};
const hud = createHud({ root: ui, input, getSim: () => sim, project: R.pipe.project, onPause: () => pause(), onHelp: () => { go('pause'); screens.help(() => api.resume()); } }), screens = createScreens({ root: ui, api });
listeners.push((e) => hud.onEvent(e));
function go(mode) { game.mode = mode; game.paused = mode === 'pause' || mode === 'boons'; input.enable(mode === 'play'); hud.show(mode !== 'title'); }
function pause() { if (game.mode !== 'play' || sim.state.over) return; go('pause'); screens.pause(); }
function restore() { for (const id of zone.reset()) R.world.sync(zone.breakables[id]); }
function load(o) { restore(); sim = createSim({ ...opts, ...o, loadout: loadout(meta) }); R.setSim(sim); hud.rebuild(); ended = 0; acc = 0; }
function run(st) { opts.seed = opts.seed + (meta.runs ? 1 : 0); load({ stage: st }); screens.close(); R.fix(null); go('play'); }
function toTitle() { load({ stage: 2 }); sim.state.calm = true; sim.state.player.x = sim.state.player.px = 1.6; sim.state.player.z = sim.state.player.pz = 6.4; go('title'); screens.title(); }
let ended = 0, last = performance.now(), acc = 0, slow = 0, seen = 0, pan = 0; const burn = num('slow', 0); game.tierLog = [];
addEventListener('keydown', (e) => { if (e.target && /INPUT/.test(e.target.tagName) && e.code !== 'Escape') return; if (screens.open) { if (screens.key(e) && (e.code === 'Escape' || e.code === 'Space')) e.preventDefault(); } else if (e.code === 'Escape' || e.code === 'KeyP') pause(); });
addEventListener('blur', () => { if (!auto && !shot) pause(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && !auto) pause(); });

const fs = document.getElementById('fs'), doc = document.documentElement;
if (!doc.requestFullscreen && !doc.webkitRequestFullscreen) fs.classList.add('hidden');
fs.addEventListener('click', () => { if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document); else (doc.requestFullscreen || doc.webkitRequestFullscreen).call(doc)?.catch?.(() => {}); fs.blur(); });
const resize = () => { scale(); R.resize(); }; addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 200));

applySettings(); hud.rebuild();
if (shot) { go('play'); shot.setup({ get sim() { return sim; }, R, game, hud, screens, go, api, listeners }); } else if (auto || Q.has('stage') || Q.has('lvl') || Q.has('play')) go('play'); else toTitle();


const botIn = {}, IDLE = { mx: 0, mz: 0, aimX: 0, aimZ: 0 };
function tick(inp) { sim.step(inp); const ev = sim.drainEvents(); for (let i = 0; i < ev.length; i++) for (const f of listeners) f(ev[i]); }
function frame(now) {
  requestAnimationFrame(frame);
  if (burn) { const t = performance.now() + burn; while (performance.now() < t); }   // ?slow=ms: a deliberately slow machine, to prove the step-down
  const raw = (now - last) / 1000, dt = Math.min(0.1, raw), t0 = performance.now(); last = now; const S = sim.state;
  if (!game.paused) { acc += dt * S.slowmo; while (acc >= STEP) { const bot = auto && game.mode === 'play'; tick(game.mode === 'title' ? IDLE : bot ? sim.botInput(botIn) : input.read()); acc -= STEP; if (S.choice) { acc = 0; break; } } }
  if (game.mode === 'play' && S.choice && !auto) { go('boons'); screens.boons(); }
  if (game.mode === 'play' && S.over && !ended && S.overT > (S.over === 'won' ? 2.6 : 1.5)) { ended = 1; if (auto) { (S.over === 'won' ? onComplete : onDeath)(meta, S, false); game.results = [...(game.results || []), S.over + ' ' + S.time.toFixed(0)]; run(0); } else { input.enable(false); game.mode = 'end'; if (S.over === 'won') screens.complete(onComplete(meta, S)); else screens.dead(); } }
  if (game.mode === 'title') { pan += dt; R.fix({ x: zone.anchor.x + Math.sin(pan * 0.07) * 9, z: zone.anchor.z + 1.2 + Math.sin(pan * 0.11) * 2.4, zoom: 1 }); }
  R.draw(game.paused ? 1 : acc / STEP, game.paused ? 0 : dt); if (game.mode !== 'title') hud.update(dt);
  game.cpu += (performance.now() - t0 - game.cpu) * 0.05; game.fps += (1 / Math.max(raw, 1e-3) - game.fps) * 0.05;
  if (++game.frames === 2) { window.__bootReady = game.ready = true; document.getElementById('boot').classList.add('done'); }
  // Step quality down after three bad seconds; never back up mid-session.
  if (!lockQ && game.frames > 120 && raw < 0.2) { seen++; if (raw > 1 / 48) slow++; if (seen > 180) { if (slow > 110 && R.tier !== 'low') { const from = R.tier; R.setQuality(from === 'high' ? 'med' : 'low'); game.tierLog.push({ at: +(now / 1000).toFixed(1), from, to: R.tier }); console.info('quality stepped down', from, '->', R.tier); } slow = seen = 0; } }
}
requestAnimationFrame(frame);

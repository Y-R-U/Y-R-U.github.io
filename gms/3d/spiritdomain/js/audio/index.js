import { createEngine } from './engine.js';
import { SFX, material } from './sfx.js';
import { createMusic } from './music.js';

// Minimum seconds between two plays of one sound, so 120 anomalies make texture, not mush.
const GAP = { sniff: 1.2, petAct: 0.25, secretNo: 0.4, hit: 0.03, crit: 0.05, kill: 0.04, killElite: 0.1, purify: 0.05, swing: 0.03, mote: 0.035, xp: 0.04, coin: 0.05, glitch: 0.11, hop: 0.07, step: 0.06,
  strike: 0.08, tell: 0.15, land: 0.06, break: 0.035, ignite: 0.12, crash: 0.08, explode: 0.1, block: 0.08, freeze: 0.08, bolt: 0.05, blast: 0.06, click: 0.03, denied: 0.2, hurt: 0.08 };
// Sounds that must play even when the voice budget is full.
const MUST = new Set(['secret', 'secretWake', 'invert', 'adjust', 'bassDrop', 'flood', 'riser', 'hurt', 'death', 'bossIntro', 'bossPhase', 'bossDying', 'bossGone', 'domainWave', 'domainCharge', 'orbFull', 'level', 'complete', 'boon']);

export function createPlayer(E, listener = () => null) {
  const last = {}, heat = {};
  return function play(name, o = {}) {
    const R = SFX[name]; if (!R) return false;
    const t = E.ctx.currentTime, gap = GAP[name] || 0;
    if (gap && t - (last[name] ?? -9) < gap) return false;
    const h = (heat[name] = Math.max(0, (heat[name] || 0) - (t - (last[name] ?? t)) * 4) + 1);
    let g = (o.g ?? 1) / (1 + (h - 1) * 0.12), pan = 0;
    const L = o.x != null ? listener() : null;
    if (L) {
      const dx = o.x - L.x, dz = o.z - L.z, d = Math.hypot(dx, dz);
      if (d > (o.far || 28)) return false;
      pan = Math.max(-0.8, Math.min(0.8, dx / 14)); g *= 1 / (1 + d * d / 160);
    }
    if (!(g >= 0.02) || !E.claim(R.len, MUST.has(name))) return false;
    last[name] = t;
    const args = Object.assign({}, o, { g, pan });
    R.play(E, t + 0.005, args);
    return true;
  };
}

// Wires the procedural audio to the game: event bus, settings, mode, foes nearby, fires, UI clicks.
export function createAudio(game) {
  const S0 = game.settings || {}; S0.mute ??= false; S0.vol ??= 0.8;
  let ctx = null, E = null, music = null, play = null, primed = false, timer = 0, crackle = null, simRef = null, mood = 1, inten = 0, lastStage = -1;
  const A = { get ctx() { return ctx; }, get engine() { return E; }, get music() { return music; }, play: (n, o) => play?.(n, o), unlocks: 0, fireW: 0 };
  game.audio = A;
  const player = () => game.sim?.state?.player;

  function build() {
    E = createEngine(ctx); music = createMusic(E); play = createPlayer(E, player);
    const src = ctx.createBufferSource(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = E.noise; src.loop = true; lp.type = 'bandpass'; lp.frequency.value = 900; lp.Q.value = 0.6; g.gain.value = 0;
    src.connect(lp); lp.connect(g); g.connect(E.sfx); src.start(); crackle = g;
    applyLevels(); poll(); timer = setInterval(poll, 100);
  }
  // make(): the context only, no gesture needed (it may start suspended). unlock(): from a gesture, resume it.
  function make() {
    if (ctx) return;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* not supported */ }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { ctx = new AC({ latencyHint: 'interactive' }); } catch { return; }
    build();
  }
  A.prime = make;
  function unlock() {
    A.unlocks++;
    if (!ctx) {
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* not supported */ }
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      try { ctx = new AC({ latencyHint: 'interactive' }); } catch { return; }
      build();
    }
    // Only some events count as a gesture (touchend, pointerup and click on touch; pointerdown with a mouse; keydown),
    // so retry the resume and the silent buffer on every one until the context really runs.
    if (ctx.state !== 'running' && !document.hidden) { ctx.resume().catch(() => {}); primed = false; }
    if (!primed) { primed = ctx.state === 'running'; const b = ctx.createBuffer(1, 1, 22050), s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); s.start(0); }
  }
  A.unlock = unlock;
  for (const ev of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(ev, unlock, { capture: true, passive: true });

  function applyLevels() {
    if (!E) return; const s = game.settings || S0, off = s.mute || document.hidden;
    E.levels({ master: off ? 0 : (s.vol ?? 0.8), music: (s.music ?? 0.7) ** 2 * 0.8, sfx: (s.sfx ?? 0.8) ** 2 });
  }
  let lv = '';
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return; applyLevels();
    if (document.hidden) setTimeout(() => { if (document.hidden && ctx.state === 'running') ctx.suspend().catch(() => {}); }, 250);
    else ctx.resume().catch(() => {});
  });

  function poll() {
    if (!ctx || ctx.state !== 'running') return;
    const s = game.settings || S0, k = `${s.mute}|${s.vol}|${s.music}|${s.sfx}`; if (k !== lv) { lv = k; applyLevels(); }
    const sim = game.sim, S = sim?.state, mode = game.mode;
    if (sim !== simRef) { simRef = sim; lastStage = -1; }
    let key = mode === 'sanctum' || (mode === 'gear' && music.key === 'sanctum') ? 'sanctum' : (S?.zone?.id || game.meta?.zone || 1);
    music.setZone(key);
    const calm = !S || S.calm || mode === 'title' || key === 'sanctum';
    let n = 0;
    if (!calm) { const p = S.player; for (const e of S.foes) if (!e.dead && Math.abs(e.x - p.x) < 14 && Math.abs(e.z - p.z) < 14) n++; }
    inten += ((calm ? 0 : Math.min(1, n / 12)) - inten) * 0.15;
    music.setIntensity(inten);
    const b = S && !calm && !S.over && !S.reveal && [S.boss, S.mini].some((x) => x && !x.dead && x.act !== 'dying');
    music.setBoss(!!b && !S.boss?.def.beat, !!S?.boss?.def.final);
    if (S?.domain && S.domain.stage !== lastStage && S.domain.phase === 'idle') { lastStage = S.domain.stage; music.setStage(lastStage); }
    const want = ['pause', 'boons'].includes(mode) || (mode === 'gear' && key !== 'sanctum') ? 0.45 : mode === 'end' ? 0.6 : S?.reveal ? 0.3 : 1;
    if (want !== mood) { mood = want; music.duck(want); }
    music.schedule(ctx.currentTime + 0.35);
    // Fire: one shared crackle bed plus a few pops, panned at the nearest fire.
    let w = 0, near = null, nd = 1e9; const p = S?.player;
    const near1 = (x, z) => { const d = (x - p.x) ** 2 + (z - p.z) ** 2; if (d > 900) return; w += 1 / (1 + d / 30); if (d < nd) { nd = d; near = { x, z }; } };
    if (p && !calm) { for (const f of S.fires || []) near1(f.b.x, f.b.z); for (const f of game.zone?.fires || []) near1(f.x, f.z); }
    A.fireW = w = Math.min(3, w); const t = ctx.currentTime;
    crackle.gain.setTargetAtTime(w * 0.03, t, 0.3);
    if (near) for (let i = 0, c = Math.min(4, Math.round(w * 1.5 * Math.random() + 0.3)); i < c; i++) SFX.pop.play(E, t + Math.random() * 0.1, { g: Math.min(1, w), pan: Math.max(-0.8, Math.min(0.8, (near.x - p.x) / 14)) });
  }

  let pickN = 0, pickT = 0;
  game.on?.((e) => {
    if (!play || ctx.state !== 'running') return;
    switch (e.t) {
      case 'slash': play('swing', e); break;
      case 'hit': if (e.src === 'dot') break; play(e.crit ? 'crit' : 'hit', { x: e.x, z: e.z, g: e.boss || e.heavy ? 1.3 : 1 }); break;
      case 'kill': play(e.purify ? 'purify' : e.elite ? 'killElite' : 'kill', e); break;
      case 'hurt': play('hurt', e); break;
      case 'dash': play('dash'); break;
      case 'dodge': play('dodge'); break;
      case 'pick': {
        const t = ctx.currentTime; pickN = t - pickT < 0.4 ? Math.min(12, pickN + 1) : 0; pickT = t;
        play(e.kind === 'coin' ? 'coin' : e.kind === 'heart' ? 'heart' : e.kind === 'xp' ? 'xp' : 'mote', { n: pickN }); break;
      }
      case 'loot': play('loot', { r: e.item?.r | 0 }); break;
      case 'secret': case 'sanctumSecret': play(e.boss ? 'secretWake' : 'secret'); break;
      case 'secretWon': play('secret'); break;
      case 'secretNo': play('secretNo'); break;
      case 'sniff': play('sniff', { k: e.k, x: e.x, z: e.z }); break;
      case 'petAct': play('petAct', e); break;
      case 'level': play('level'); break;
      case 'offer': play('offer'); break;
      case 'boon': play('boon', e); break;
      case 'orbFull': play('orbFull'); break;
      case 'denied': play('denied'); break;
      case 'domainCharge': play('domainCharge'); break;
      case 'domainWave': play('domainWave'); music.brighten(e.stage); break;
      case 'domainSettled': play('domainSettled', e); break;
      case 'break': { const b = game.zone?.breakables?.[e.id]; play('break', { x: e.x, z: e.z, mat: material(b?.kind), stage: e.stage, big: e.big }); break; }
      case 'crash': play('crash', e); break;
      case 'explode': play('explode', e); break;
      case 'ignite': play('ignite', e); break;
      case 'spawn': play('glitch', { x: e.x, z: e.z, far: 18, g: e.elite ? 1.4 : 0.8 }); break;
      case 'hop': play('hop', e); break;
      case 'gridStep': play('step', e); break;
      case 'foeStrike': play('strike', e); break;
      case 'tell': if (e.team !== 'player') play('tell', e); break;
      case 'land': if (e.fx === 'root') play('roots', e); if (e.fx === 'express') play('express', e); if (e.fx === 'hook' || e.fx === 'press') play('hook', e); if (e.fx === 'whip') play('whip', e); if (e.fx === 'stamp' || e.fx === 'fine' || e.fx === 'column') play('stamp', e); play('land', { x: e.x, z: e.z, g: e.shake ? 1.3 : 0.8 }); break;
      case 'strike': case 'blast': play('blast', e); break;
      case 'bolt': play('bolt', e); break;
      case 'quake': play('quake', { g: Math.min(1.4, e.k || 1) }); break;
      case 'inhale': if (e.on) play('inhale'); break;
      case 'doorSlam': play('doorSlam', e); break;
      case 'skill': play('skill'); break;
      case 'freeze': play('freeze', e); break;
      case 'heal': play('heal'); break;
      case 'shield': if (e.on) play('shield'); break;
      case 'block': play('block', e); break;
      case 'beat': play('beat', e); break;
      case 'strobe': play('strobe', e); break;
      case 'riser': play('riser', e); break;
      case 'bassDrop': play('bassDrop', e); break;
      case 'tide': if (e.on) play('tide', e); break;
      case 'flood': play('flood'); break;
      case 'splash': play('splash', e); break;
      case 'current': if (e.on) play('current', e); break;
      case 'graftCall': play('graftCall', e); break;
      case 'graft': play('graft', e); break;
      case 'rail': play('rail', e); break;
      case 'countdown': play('countdown', e); break;
      case 'uncouple': play('uncouple', e); break;
      case 'whistle': play('whistle', e); break;
      case 'pour': play('pour', e); break;
      case 'belt': if (e.on) play('belt', e); break;
      case 'melt': play('melt', e); break;
      case 'reform': play('reform', e); break;
      case 'tether': play('tether', e); break;
      case 'beam': if (e.on) play('beam', e); break;
      case 'unstitch': play('unstitch', e); break;
      case 'suture': play('suture', e); break;
      case 'gurney': play('gurney', e); break;
      case 'spotlight': play('spotlight', e); break;
      case 'swap': play('swap', e); break;
      case 'shuffle': if (e.on) play('shuffle', e); break;
      case 'honk': play('honk', e); break;
      case 'hoops': play('hoops', e); break;
      case 'canopy': play('canopy', e); break;
      case 'clownCar': play('clownCar', e); break;
      case 'mirrors': if (e.on) play('mirrors', e); break;
      case 'audit': play('audit', e); break;
      case 'paperStorm': play('paperStorm', e); break;
      case 'fine': play('fine', e); break;
      case 'fineLost': play('fineLost', e); break;
      case 'shred': play('shred', e); break;
      case 'adjust': play('adjust', e); break;
      case 'invert': play('invert', e); break;
      case 'fold': play(e.on ? 'fold' : 'foldOut', e); break;
      case 'foldWall': play('foldWall', e); break;
      case 'mirror': if (e.on) play('mirror', e); break;
      case 'court': play('court', e); break;
      case 'reveal': play(e.on ? 'reveal' : 'revealEnd', e); break;
      case 'glitch': play('glitch', e); break;
      case 'peel': play('peel', e); break;
      case 'mimicRise': play('mimicRise', e); break;
      case 'revealSkip': play('revealSkip'); break;
      case 'mimicCopy': play('mimicCopy', e); break;
      case 'mimicEcho': play('mimicEcho', e); break;
      case 'mimicSkill': play('mimicSkill', e); break;
      case 'unfold': play('unfold', e); break;
      case 'line': play('line', e); break;
      case 'bossIntro': play('bossIntro', e); break;
      case 'bossPhase': play('bossPhase'); break;
      case 'bossDying': play('bossDying'); break;
      case 'bossGone': play('bossGone', e); break;
      case 'death': play('death'); break;
      case 'complete': play('complete'); break;
    }
  });

  document.addEventListener('click', (ev) => { const b = ev.target?.closest?.('button'); if (b && play && ctx.state === 'running') play(/^(ok|back|resume)$/.test(b.dataset.a || '') ? 'back' : 'click'); }, true);
  document.addEventListener('input', (ev) => { if (ev.target?.dataset?.k === 'sfx' && play) { applyLevels(); play('click'); } }, true);
  return A;
}

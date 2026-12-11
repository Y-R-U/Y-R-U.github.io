import { STEP } from './config.js';
import { generateZone } from './world/generate.js';
import { createSim } from './sim/sim.js';
import { createRenderer } from './render/renderer.js';
import { createInput } from './input.js';
import { SHOTS } from './shots.js';

const Q = new URLSearchParams(location.search), num = (k, d) => (Q.has(k) ? +Q.get(k) : d);
const canvas = document.getElementById('view');
const shot = SHOTS[Q.get('shot')];
const zone = generateZone(num('zone', 1), num('seed', 1));
const sim = createSim({ seed: num('seed', 1), zone, stage: num('stage', shot?.stage ?? 0) });
const forced = Q.get('q');
const R = createRenderer({ canvas, sim, quality: forced || (matchMedia('(pointer: coarse)').matches ? 'med' : 'high') });
const input = createInput({ root: document.getElementById('stage'), groundAt: R.pipe.groundAt, playerPos: () => sim.state.player });
const auto = Q.get('auto') === '1', listeners = [R.onEvent];
const game = window.__game = { sim, renderer: R, zone, input, meta: null, on: (f) => listeners.push(f), ready: false, frames: 0, paused: false, cpu: 0, fps: 0, stats: R.stats, errors: window.__bootErrors };

const fs = document.getElementById('fs'), doc = document.documentElement;
if (!doc.requestFullscreen && !doc.webkitRequestFullscreen) fs.classList.add('hidden');
fs.addEventListener('click', () => {
  if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
  else (doc.requestFullscreen || doc.webkitRequestFullscreen).call(doc)?.catch?.(() => {});
});
addEventListener('resize', R.resize); addEventListener('orientationchange', () => setTimeout(R.resize, 200));
if (shot) shot.setup({ sim, R, game });

let last = performance.now(), acc = 0, slow = 0, seen = 0;
const botIn = {};
function tick(inp) { sim.step(inp); const ev = sim.drainEvents(); for (let i = 0; i < ev.length; i++) for (const f of listeners) f(ev[i]); }
function frame(now) {
  requestAnimationFrame(frame);
  const raw = (now - last) / 1000, dt = Math.min(0.1, raw), t0 = performance.now(); last = now;
  if (!game.paused) { acc += dt; while (acc >= STEP) { tick(auto ? sim.botInput(botIn) : input.read()); acc -= STEP; } }
  R.draw(game.paused ? 1 : acc / STEP, dt);
  game.cpu += (performance.now() - t0 - game.cpu) * 0.05; game.fps += (1 / Math.max(raw, 1e-3) - game.fps) * 0.05;
  if (++game.frames === 2) { window.__bootReady = game.ready = true; document.getElementById('boot').classList.add('done'); }
  // Step quality down after three bad seconds; never back up mid-session.
  if (!forced && game.frames > 120 && raw < 0.2) {
    seen++; if (raw > 1 / 48) slow++;
    if (seen > 180) { if (slow > 110) R.setQuality(R.tier === 'high' ? 'med' : 'low'); slow = seen = 0; }
  }
}
requestAnimationFrame(frame);

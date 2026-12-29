// What is said on the way: lines and voices that exist already (js/story/home/lines.json, assets/voice/home), each at its spot of the road.
import { createVoice } from '../../story/voice.js';
import { MARKS, TIMES, DRIVE } from '../../world/ride.js';
const at = DRIVE.tAt(MARKS.exit + 30), PLAN = [[at, 'r_h_look', 'r_r_look'], [TIMES.green + 7, 'r_ask'], [TIMES.green + 18, 'r_r_silent'], [TIMES.corner - 1.2, 'r_hole'], [DRIVE.time - 1.2, 'r_here', 'r_sit']];
export async function createWords({ sex = 'man', labels, dad, passenger }) {
  const all = (await (await fetch(new URL('../../story/home/lines.json', import.meta.url))).json()).scenes.ride, voice = createVoice(), file = id => all[id].who === 'hero' ? `${id}_${sex}` : id, box = document.createElement('div'); box.className = 'driveSaid'; box.hidden = true; box.append(document.createElement('b'), document.createElement('p')); labels.append(box); voice.know('home').then(() => voice.load(PLAN.flatMap(p => p.slice(1)).map(file))); let next = 0, busy = false, gone = false, line = null; const wait = s => new Promise(r => setTimeout(r, s * 1000));
  async function speak(id) {
    const l = all[id], hero = l.who === 'hero', c = await voice.get(file(id), 900); if (gone) return; box.firstChild.textContent = hero ? 'You' : 'Dad'; box.lastChild.textContent = l.text; box.hidden = false; const h = c && voice.play(c), t0 = performance.now(), secs = h ? h.seconds : 1.2 + l.text.length / 15; const time = () => h ? h.t : (performance.now() - t0) / 1000; let end = null; if (!hero) dad.move?.say({ id, text: l.text, env: c?.env, time }); else end = dad.move?.hear({ text: l.text, env: c?.env, time, at: passenger });
    line = { hero, h, level: () => h ? h.level() : time() < secs ? 0.35 + 0.3 * Math.sin(time() * 17) : 0 }; while (!gone && time() < secs + 0.35) await wait(0.05); line = null; end?.(); if (!hero) dad.move?.hush?.(); box.hidden = true;
  }
  return {
    get speaking() { return !!line; }, get left() { return PLAN.length - next + (busy ? 1 : 0); }, get heard() { return voice.played; },
    // after the driver's own update: his mouth
    update(t) { dad.mouth?.(line && !line.hero ? line.level() : 0); if (busy || next >= PLAN.length || t < PLAN[next][0]) return; const p = PLAN[next++]; if (t > p[0] + 6 && next < PLAN.length) return; busy = true; (async () => { for (const id of p.slice(1)) { if (gone) break; await speak(id); await wait(0.35); } busy = false; })().catch(e => { busy = false; console.error('drive: words', e); }); },
    dispose() { gone = true; voice.stop(); dad.move?.hush?.(); box.remove(); },
  };
}

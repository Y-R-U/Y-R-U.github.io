// A lost fight: the picture sinks and goes dark, and the hero wakes in the hospital, in bay 3, and walks off again. It costs time and nothing else. Which places and scenes do otherwise: docs/FAINT.md
//   game.faint.own = () => true      the story lets something else follow: then the world only changes back where the hero lies (episode.js)
//   game.on('faint', e => ...)       { phase: 'down'|'dark'|'wake'|'up', place, to, n }
import { TUNE } from './tuning.js';
import { HEARD } from './after.js';
import { AFTER } from './dire.js';
const T = TUNE.faint, EAST = -Math.PI / 2, BED = [-3.23, 1.15], OUT = -2.2, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), soft = k => k * k * (3 - 2 * k), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const LOOKS = [[0, 0.62], [-0.55, 0.12], [0.5, 0.18], [0.1, 0.34]];      // where the eyes rest when they open: ceiling, the doors, the window, the bed opposite
const WAY = { park: 'To the park', bush: 'To the bush walk', road: 'To the street works', site: 'To the unfinished flats', docks: 'To the shipping docks' }, dull = (o, hz, s) => o?.dull?.(hz, s);

// Told before the first place is chosen: the game was closed while the hero was out
export function wakeUp(D) { const w = D.faint?.wake; if (w) { D.place = w; D.world = 'real'; D.at = null; } }

export function createFaint({ save, game, player, rig, story, go, sound, npcs, ahead = () => {} }) {
  const D = save.data, root = document.documentElement, cover = document.createElement('div'); cover.id = 'faint'; cover.innerHTML = '<i></i><u></u>'; cover.hidden = true; document.body.append(cover);
  let mine = false, on = '', k = 0, t = 0, tapped = false, wakes = false, wordy = null, bed = false, lids = 0, looked = null, slow = 0, away = null; const F = () => D.faint ||= { n: 0, last: -1e9 };
  const V = { x: 0, y: 0, z: 0 }, late = () => F().n > 1, pick = l => l[late() ? 1 : 0];
  addEventListener('pointerdown', () => { tapped = true; }, { capture: true, passive: true }); addEventListener('keydown', () => { tapped = true; });
  const pause = (s, short = true) => new Promise(r => { const end = performance.now() + s * 1000, f = () => performance.now() >= end || short && tapped ? r() : setTimeout(f, 40); f(); });
  // 0 open, 1 shut
  function shut(k, s) { cover.hidden = false; cover.style.setProperty('--s', s + 's'); void cover.offsetWidth; cover.classList.toggle('shut', !!k); clearTimeout(lids); if (!k) lids = setTimeout(() => { cover.hidden = true; cover.classList.remove('thin'); root.classList.remove('slow'); }, s * 1000 + 60); }
  const tell = phase => game.tell('faint', { phase, place: game.stage?.place.id, to: F().wake, n: F().n }), state = v => { on = v; root.classList.toggle('fainting', !!v); };
  const spot = id => ({ ward: 'start', station: 'cell', unit: 'bed' })[id];

  const api = {
    own: null, get on() { return !!on; }, get here() { return !!D.faint?.stay; }, get state() { return on; },
    // the eyes are the hero's own until he stands
    get eyes() { return wakes || on === 'bed' || on === 'rise'; }, get back() { return D.faint?.back || null; },
    fell(strong) {
      if (on || story() || api.own?.()) return; const s = game.stage, p = player.pos, id = s.place.id, A = game.after, q = F(), kept = id === 'station' && A.held || id === 'unit' && A.stay && !A.stay.free;
      Object.assign(q, { n: D.clock - q.last < T.again ? q.n + 1 : 1, last: D.clock, wake: kept ? id : 'ward', high: !!strong, back: ['ward', 'station', 'unit', 'home'].includes(id) ? id === 'ward' ? q.back : null : { place: id, x: +p.x.toFixed(2), z: +p.z.toFixed(2), yaw: +rig.yaw.toFixed(2) } });
      state('fall'); tapped = false; game.ui.hush(); tell('down'); s.twin.save(); save.write(); ahead(q.wake); out(s, id, q).catch(e => { console.error('faint', e); quit(); });
    },
    // a place stands: is this where the hero wakes?   before the story looks at its doors
    enter(s) {
      const q = D.faint, id = s.place.id; wakes = false; if (!q) return; if (q.wake === id) wakes = true; else if (id !== 'ward') { delete q.back; delete q.stay; } if (id === 'ward' && wakes) q.stay = 1; if (id !== q.wake) delete q.wake;
      if (id === 'ward' && q.back) { const l = s.place.doors, e = l.find(d => d.to === 'home' || d.to === 'town'); s.place = { ...s.place, doors: [{ ...e, id: 'back', to: q.back.place, at: { x: q.back.x, z: q.back.z, yaw: q.back.yaw }, way: WAY[q.back.place] || 'Back', back: true }, { ...e, way: e.to === 'town' ? e.way : 'Home' }] }; }
      if (wakes) bedded(s);
    },
    leave() { if (looked) { looked.gaze = null; looked = null; } if (on === 'bed' || on === 'rise') { state(''); wakes = false; } },
    // before the hero moves
    before(dt, looking) { if (!api.eyes) return; if (looking) mine = true;
      if (!mine && bed && t > 1) { const g = on === 'rise' ? OUT : null, q = 1 - Math.exp(-dt * (g ? 2.4 : 1.1)); if (g) rig.yaw += wrap(g - rig.yaw) * q; rig.pitch += ((g ? -0.06 : 0.12) - rig.pitch) * q; }
      if (bed && on !== 'rise') rig.yaw = EAST + clamp(wrap(rig.yaw - EAST), -1.35, 1.35); rig.pitch = clamp(rig.pitch, -0.75, 1.2); },
    // after the camera has been set and the bodies have moved
    update(dt, camera) {
      if (!api.eyes) return; if (wakes && dt > 0 && (on === 'dark' || !on && window.__seen)) { wakes = false; wake().catch(e => { console.error('faint', e); up(); }); } t += dt; if (on === 'rise') { k += dt / pick(T.rise) * (tapped ? 3 : 1); if (k >= 1) { up(); return; } }
      const e = on === 'rise' ? 1 - soft(clamp((k - 0.1) / 0.9, 0, 1)) : 1, lift = on === 'rise' ? Math.sin(Math.min(1, k * 1.1) * Math.PI) * 0.12 : 0;
      if (!bed) camera.position.y -= 0.85 * e; else {
        // both hands beside the hero: one on the chest would fill the picture
        const c = player.character, B = c?.rig?.B; Object.assign(V, { x: -3.85, y: 1.0, z: 1.15 });
        if (B && on !== 'rise') { if (c.pose !== 'lie') { c.setPose('lie', { back: 0.33 }, true); c.meshes[1].visible = false; } c.setOpacity(1); c.object.position.set(BED[0], 0, BED[1]); c.object.rotation.set(0, Math.PI / 2, 0); for (const n of ['upperarm', 'lowerarm', 'hand']) { const q = B[n + '_l']?.quaternion; if (q) B[n + '_r'].quaternion.set(q.x, -q.y, -q.z, q.w); } c.object.updateMatrixWorld(true); const l = camera.position.clone(), r = camera.position.clone(); B.eye_l.getWorldPosition(l); B.eye_r.getWorldPosition(r); l.add(r).multiplyScalar(0.5); Object.assign(V, { x: l.x + 0.07, y: l.y + 0.05, z: l.z }); away = { ...V }; } else if (away) Object.assign(V, away);
        const p = camera.position; p.x += (V.x - p.x) * e; p.y += (V.y + Math.sin(t * 1.25) * 0.003 - p.y) * e; p.z += (V.z - p.z) * e;
      }
      camera.position.y += lift; if (on === 'rise') camera.rotateZ(Math.sin(k * Math.PI) * 0.06); camera.updateMatrixWorld();
      // whoever of the staff is about looks over
      if (bed && !looked && !story()) { const n = npcs()?.of('nurse'); if (n?.here && !n.gaze) { looked = n; n.gaze = () => camera.position; } }
    },
  };
  function bedded(s) { bed = s.place.id === 'ward'; if (bed) { const e = s.twin.sim.get('bed3'); if (e?.step) s.twin.repair(e.id, 'story', true); } const l = LOOKS[(F().n - 1) % LOOKS.length], b = s.place.spawns[spot(s.place.id)]; rig.yaw = (bed ? EAST : b.yaw) + l[0]; rig.pitch = l[1]; away = null; k = t = 0; mine = false; }

  function quit() { shut(0, 0.5); dull(game.audio, 20000, 1); state(''); wakes = false; delete F().wake; }
  async function out(s, id, q) {
    const here = () => game.stage === s, d = pick([1, 0.75]); game.sound('faint'); dull(game.audio, 420, 1.1 * d); await pause(0.35 * d, false); shut(1, (T.sink - 0.35) * d); await pause((T.sink - 0.3) * d, false); state('dark'); tell('dark');
    // the world goes back to what it was while nobody is looking
    if (!here()) return quit(); if (s.twin.world !== 'real' || s.twin.switching) await s.twin.switchWorld('real', { reason: 'fallen', blind: true }); if (!here()) return quit();
    const what = game.after.verdict(q.wake); if (what) { delete q.wake; delete q.back; tapped = false; dull(game.audio, 2200, 0.8); const p = game.after.bring(what.what, what.load, true); await pause(0.2, false); shut(0, 0.3); state(''); await p; dull(game.audio, 20000, 2.5); return; }
    dull(game.audio, 1500, 0.6); if (q.wake === id) { const b = s.place.spawns[spot(id)]; player.teleport(b.x, b.z); player.face(b.yaw); game.fight.fill(); wakes = true; bedded(s); rig.snap(); return; }
    // the first time somebody is heard over the hero, while the way there is being made
    if (q.n === 1 || q.n % 3 === 0) { const l = HEARD.ward, i = (q.heard = (q.heard ?? -1) + 1) % l.length; game.ui.dark(1, 0); game.ui.line(l[i][0], l[i][1], 3); game.tell('say', { who: 'after', group: 'ward', index: i, text: l[i][1] }); }
    slow = setTimeout(() => { cover.classList.add('thin'); root.classList.add('slow'); }, T.patience * 1000); const heard = q.n === 1 || q.n % 3 === 0 ? pause(T.words) : null; try { await go('ward', 'start'); } finally { clearTimeout(slow); } wordy = heard;
  }
  async function wake() {
    const q = F(), s = game.stage; state('bed'); const spoken = !!wordy; await wordy; wordy = null; if (game.stage !== s) { if (spoken && !game.after.busy) game.ui.dark(0, 0.3); return; } tapped = false; t = k = 0; tell('wake'); game.fight.fill(); game.ui.dark(0, 0.05); game.ui.hush(); dull(game.audio, 20000, 3);
    if (cover.classList.contains('thin')) shut(0, 0); else if (cover.hidden) { /* the picture of the place opens like a pair of eyes */ } else if (!late()) { shut(0, 0.7); await pause(0.55); if (!tapped) { shut(1, 0.22); await pause(0.24); } shut(0, 0.9); } else shut(0, 0.9);
    if (q.high) setTimeout(() => { if (game.stage === s && !story()) { const i = (q.said = (q.said ?? -1) + 1) % AFTER.length; game.remark(AFTER[i], 'after', i); } }, 700); q.high = false;
    tapped = false; await pause(pick(T.lie)); if (game.stage !== s) return; tapped = false; k = 0; if (bed) sound('tidy:move', { id: 'curtain3' }); stand(); state('rise');
  }
  // the body gets up before the eyes do
  function stand() { const c = player.character; if (bed && c?.meshes && c.pose === 'lie') { c.setPose('stand', { back: 0.33 }, true); c.meshes[1].visible = true; c.lids?.(0); } player.face(rig.yaw); }
  function up() { stand(); state(''); wakes = false; delete F().wake; if (looked) { looked.gaze = null; looked = null; } if (bed) { rig.pitch = clamp(rig.pitch, -0.3, 0.3); } save.write(); tell('up'); }
  return api;
}

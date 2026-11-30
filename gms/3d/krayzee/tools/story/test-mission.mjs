// STORY: missions end-to-end in the real game (?mission=N) with real CDP touch (mouse/keys on desktop).
//   ~/.claude/bin/cdp start --port 9632 -- --use-angle=metal
//   node tools/story/test-mission.mjs [--mission=1..10] [--view=portrait|landscape|desktop] [--diff=easy|medium|hard]
//        [--port=9632] [--base=http://localhost:8790/gms/3d/krayzee/] [--falsify=<name>] [--cover[=<shot tag>]]
// --cover (MSGFIX): sample the screen cover by message UI (tools/loop/cover.mjs), print it, save docs/review/loop/cover-*.json
// Scripted help is limited to: Mission 1 medium/hard tower pass (the shared low pass below),
// Mission 2 medium/hard turn-in (teleport onto the centreline 1.6 km out, ahead of Rupert), and (B4, MAPTASKS) the
// Medium/Hard low tower passes of Missions 5, 8 and 9 (a teleport 12 s out onto a line 40 m beside the tower, 22 m over
// its top, a scripted thumb holding height and line) and Mission 7 Hard's hand-flown hover over the pad (a scripted thumb on the stick: turn to the pad, push forward).
// --falsify breaks one thing in the page so the check that guards it must fail (see FALSIFY below).
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { connect } from './cdp.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
import { COVER_INSTALL, summarize, fmtCover, coverTake, coverShots } from '../loop/cover.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const SHOTS = join(HERE, '..', '..', 'docs', 'shots', 'story');
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=').slice(1).join('=') || d;
const VIEW = arg('view', 'portrait'), DIFF = arg('diff', 'easy'), MISSION = +arg('mission', 1), FALSIFY = arg('falsify', '');
// --force=<case>: make the autopilot / player misbehave so a step has to recover (PLAYTEST_3 #1/#5):
//   castle (M1) the AP is sent past the castle while the radio waits · radio (M1) the rival is never answered
//   demandfast (all) DEMAND IT tapped the instant it lights, still in the "stop" step · church (M3) AP sent past the church
//   gate (M4) AP sent past gate 1 without passing it · polite (M2) LAND at once from the downwind: lands without a cut-in
//   early (M2 Medium/Hard) the scripted turn-in while Rupert is still on downwind (the old trigger): the cut-in never counts
const FORCE = arg('force', '');
const COVER = process.argv.find((a) => a === '--cover' || a.startsWith('--cover=')) ? (arg('cover', '') || 'mission') : '';
const BASE = arg('base', 'http://localhost:8790/gms/3d/krayzee/');
const PROFILE = { name: 'Dirk', gender: 'm', company: 'Dirk Air', primary: '#1d3f8f', secondary: '#f4f1ea', accent: '#d4af37', voice: 'toff', registration: 'K-DIRK' };
const [W, H, MOBILE] = { portrait: [390, 844, true], landscape: [844, 390, true], desktop: [1280, 800, false] }[VIEW];

// Each entry breaks the page right after the mission starts; the named check must then FAIL.
const FALSIFY_JS = {
  // the briefing never freezes the world
  freeze: `window.__krzStory.simScale = () => 1; true`,
  // the coach is dragged over the stick
  overlap: `(() => { const st = document.createElement('style'); st.textContent = '.krz-st-coach { top: auto !important; bottom: 120px !important; left: 10px !important; }'; document.head.appendChild(st); window.__krzStory.mission.state; return true; })()`,
  // mission completion does not save progress (so the next mission never unlocks)
  unlock: `(() => { const s = localStorage.setItem.bind(localStorage); localStorage.setItem = (k, v) => (k === 'krayzee.story' ? undefined : s(k, v)); return true; })()`,
  // the rule-break is never scored (objective never ticks → the mission cannot complete)
  // re-applied every 200 ms, so a game object rebuilt after load (a new play/session) is broken too
  crime: `(() => { const RX = /cut_in|forced_go|queue_jump|unauth|runway_steal|double_occ|tower_buzz|wrong_way|grass_landing|apron_landing/; setInterval(() => { const g = window.__game.wiring.game; if (!g || g.__falsified) return; const h = g.handleEvent.bind(g); g.handleEvent = (e) => (RX.test(String(e?.type || '') + ' ' + String(e?.id || '')) ? null : h(e)); g.__falsified = true; }, 200); return true; })()`,
  // STORY3 M7: the F-35 refuses to HOVER (so the hover objective can never be earned)
  nohover: `(() => { setInterval(() => { const ap = window.__game.S.player?.ap; if (ap && !ap.__falsified) { ap.hover = () => false; ap.__falsified = true; } }, 200); return true; })()`,
  // FLIGHTFIX7: the old LAND home bonus (closed 22 counts as home; a straight-in home runway gets none): M2 Medium's cut-in LAND goes to 22
  m2land: `import('./js/assist/landahead.js').then((m) => { m.FALSIFY.m2 = true; return true; })`,
  // the briefing objectives list is empty
  orders: `(() => { document.querySelector('.krz-st-obj')?.remove(); return true; })()`,
};

const C = await connect(+arg('port', 9632));
const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok: !!ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' — ' + detail : ''}`); };
const tag = `m${MISSION}_${VIEW}_${DIFF}${FORCE ? '_' + FORCE : ''}`;
const t0 = Date.now();
const secs = () => ((Date.now() - t0) / 1000).toFixed(0);

await C.viewport(W, H, MOBILE);
await C.load(BASE + '?intro=0&start=none');
const done = Object.fromEntries(Array.from({ length: MISSION - 1 }, (_, k) => [k + 1, { done: true, diff: DIFF, best: 0 }]));
await C.ev(`localStorage.setItem('krayzee.profile', ${JSON.stringify(JSON.stringify(PROFILE))}); localStorage.setItem('krayzee.story', JSON.stringify({ introSeen: true, missions: ${JSON.stringify(done)} })); const k = 'krayzee.settings'; const s = JSON.parse(localStorage.getItem(k) || '{}'); s.difficulty = '${DIFF}'; s.v = Math.max(s.v || 0, 3); localStorage.setItem(k, JSON.stringify(s)); true`);
check('game boots', await C.load(BASE + `?mission=${MISSION}`));
for (let i = 0; i < 60 && !(await C.ev(`!!window.__krzStory?.mission`)); i++) await C.sleep(250);
// a loaded machine can boot past index.html's 20 s watchdog: its card stays up after the game is ready (not a story bug)
if (await C.ev(`!!document.getElementById('krz-boot-fail') && !!window.__krayzeeReady`)) { console.log('  NOTE slow boot: removed the stale "fogged in" card'); await C.ev(`document.getElementById('krz-boot-fail').remove(); true`); }
await C.ev(`window.__story = { story: window.__krzStory }; window.__lp0 = window.__game.wiring?.game?.career?.lifetimePP ?? 0; true`);
C.errors.length = 0;
let coverCam = null;
if (COVER) { await C.ev(COVER_INSTALL); coverCam = coverShots({ evSafe: (e) => C.ev(e).catch(() => null), shot: C.shot }, join(HERE, '..', '..', 'docs', 'shots', 'msgfix'), `${COVER}-${tag}`, { guard: [C, ['tap', 'drag', 'shot']] }); }
if (FALSIFY && FALSIFY_JS[FALSIFY]) { console.log('FALSIFY', FALSIFY, await C.ev(FALSIFY_JS[FALSIFY])); }
const M = () => C.ev(`(() => { const m = window.__story.story.mission; const w = window.__story.story.warp; const g = window.__game.state().player; return { ...m.state, log: undefined, warp: { level: w.level, scale: w.scale, reason: w.reason, dropped: w.dropped }, p: g && { x: g.x, z: g.z, alt: g.alt, agl: g.agl, kt: g.speedKt, hdg: g.heading, ground: g.onGround, leg: g.leg, li: g.legIndex, ap: g.apMode, phase: g.phase } }; })()`);
const rectOf = (sel) => C.ev(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].find((x) => !x.hidden && !x.closest('[hidden]') && x.getClientRects().length); if (!e) return null; const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; })()`);
const hit = (a, b) => a && b && a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
const overlapIssues = [];
async function layoutCheck(when) {
  const coach = await rectOf('.krz-st-coach');
  const warp = await rectOf('.krz-warp');
  for (const sel of ['#krz-hud .krz-hud-strip', '#krz-hud .krz-ap', '#krz-hud .krz-axes', '.krz-stick-zone', '.krz-thr', '.krz-thr-col', '.krz-r-btn', '.krz-score', '.krz-top-r', '.krz-top-l', '.krz-finish:not([data-story])', '.krz-land', '.krz-gbtn']) {
    const r = await rectOf(sel);
    if (hit(coach, r)) overlapIssues.push(`${when}: coach over ${sel}`);
    if (hit(warp, r)) overlapIssues.push(`${when}: warp chip over ${sel}`);
  }
  if (coach && (coach.l < 0 || coach.r > W || coach.t < 0)) overlapIssues.push(`${when}: coach off-screen`);
}
async function holdKey(key, code, ms) {
  const vk = { ArrowRight: 39, ArrowLeft: 37, ShiftLeft: 16 }[code];
  await C.send('Input.dispatchKeyEvent', { type: 'keyDown', key, code, windowsVirtualKeyCode: vk });
  await C.sleep(ms);
  await C.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: vk });
}

// ---- briefing card: objectives listed, fits the screen, the world waits, "Fly" starts the mission ----
for (let i = 0; i < 40 && !(await rectOf('.krz-st-brief .krz-st-card')); i++) await C.sleep(250);
await C.sleep(900);
await C.shot(SHOTS, `${tag}_00_briefing`);
const brief = await C.ev(`(() => { const c = document.querySelector('.krz-st-brief .krz-st-card'); if (!c) return null; const r = c.getBoundingClientRect(); const go = c.querySelector('button[data-a="go"]').getBoundingClientRect(); return { orders: c.querySelectorAll('.krz-st-obj li').length, text: c.innerText.replace(/\\n+/g, ' | '), l: r.left, r: r.right, t: r.top, b: r.bottom, goB: go.bottom, sh: c.scrollHeight, ch: c.clientHeight }; })()`);
check('briefing card lists the orders and fits the screen', brief && brief.orders >= 1 && brief.l >= 0 && brief.r <= W && brief.t >= 0 && brief.b <= H && brief.goB <= H, JSON.stringify(brief && { orders: brief.orders, l: brief.l, r: brief.r, t: brief.t, b: brief.b }));
const before = await C.ev(`(() => { const p = window.__game.state().player; return [p.x, p.z, p.alt]; })()`);
await C.sleep(1500);
const after = await C.ev(`(() => { const p = window.__game.state().player; return [p.x, p.z, p.alt]; })()`);
check('the world waits while the briefing is up', Math.hypot(after[0] - before[0], after[1] - before[1], after[2] - before[2]) < 0.5, `${before.map((v) => v.toFixed(1))} → ${after.map((v) => v.toFixed(1))}`);
await C.tapSel('.krz-st-brief button[data-a="go"]');
await C.sleep(600);
check('Fly closes the briefing', !(await rectOf('.krz-st-brief .krz-st-card')));

const seen = new Set();
let buzzT = 0, buzzN = 0;
// B4: a low pass for a Medium/Hard buzz step (the AP's own pass is wide/high there by design): teleport ~12 s before the
// tower (past ATC's 8 s placement grace) on a line 40 m beside it, ~22 m over its top, then a thumb flies it: the stick
// holds that height and line until past the tower, then AUTO is tapped. A neutral stick sank a Jumbo 30 m in 5 s and a
// nose-down one flew a Moth into the farm; with no stick at all the AP turned straight back to its route.
const BUZZ_PASS = `(() => { const t = window.__krzStory.mission.target, p = window.__game.state().player; if (!t || !p) return null;
  const T = [t.pos[0], t.pos[2]], top = t.pos[1] - 8, dx = T[0] - p.x, dz = T[1] - p.z, d = Math.hypot(dx, dz), ux = dx / d, uz = dz / d;
  // ATC gives a teleported plane 8 s of grace (no crimes), so start ~12 s out
  const kt = Math.max(60, p.speedKt || 0), v = kt * 0.5144, back = Math.max(300, v * 12), off = 40;
  const A = [T[0] - uz * off, T[1] + ux * off], sx = A[0] - ux * back, sz = A[1] - uz * back;
  const h = (Math.atan2(ux, -uz) * 180 / Math.PI + 360) % 360, thr = window.__game.S.player.ac.type === 'jumbo' ? 0.85 : 0.6, want = top + 22;
  window.__game.teleport({ x: sx, z: sz, alt: 120, heading: h, speedKt: kt, throttle: thr });
  const q0 = window.__game.state().player, g0 = q0.alt - q0.agl;
  window.__game.teleport({ x: sx, z: sz, alt: Math.max(15, want - g0), heading: h, speedKt: kt, throttle: thr });
  // a thumb on the stick: hold the height (P on height, D on climb rate) and the line to the aim point beside the tower
  let last = null; window.__bz = { min: 1e9 };
  const iv = setInterval(() => { const P = window.__game.S.player, q = window.__game.state().player; if (!P || !q) return clearInterval(iv);
    const vs = last ? (q.alt - last) / 0.1 : 0; last = q.alt;
    const along = (q.x - A[0]) * ux + (q.z - A[1]) * uz, side = -(q.x - A[0]) * uz + (q.z - A[1]) * ux;
    const want_h = (Math.atan2(ux, -uz) * 180 / Math.PI) - Math.max(-25, Math.min(25, side * 0.4)), err = ((want_h - q.heading + 540) % 360) - 180;
    const elev = Math.max(-0.35, Math.min(0.35, 0.02 * (want - q.alt) - 0.06 * vs)), ail = Math.max(-0.4, Math.min(0.4, 0.03 * err - 1.0 * (P.ac.bank || 0)));
    window.__game.setControls({ aileron: ail, elevator: elev, rudder: 0 }, 250);
    const dd = Math.hypot(q.x - T[0], q.z - T[1]); if (dd < window.__bz.min) window.__bz = { min: Math.round(dd), agl: Math.round(q.agl), overTop: Math.round(q.alt - top), kt: Math.round(q.speedKt) };
    if (along > 120) { clearInterval(iv); window.__bz.done = 1; } }, 100);
  setTimeout(() => clearInterval(iv), (back + 400) / v * 1000);
  return { back: Math.round(back), agl: Math.round(want - g0), hdg: Math.round(h), ms: Math.round((back + 120) / v * 1000) }; })()`;
let last = '', lastT = Date.now(), warpTapped = 0, demandTo = false, chip = false, lifted = 0, scripted = false, landTapped = 0, thrDone = 0;
const LIMIT = { taxi: 400, takeoff: 120, turn: 60, letgo: 40, radio: 60, castle: 400, crime: 400, land: 500, touchdown: 300, stop: 300, demand: 60,
  spot: 40, cut: FORCE === 'polite' ? 600 : 300, queue: 120, roll: 200, bless: 400, start: 120, climb: 120, throttle: 120, race: 400,
  clouds: 500, clouds2: 600, buzz: 700, buzz2: 700, hover: 400, over: 240, landhere: 150 };
const STEPS = { 1: ['taxi', 'takeoff', 'turn', 'letgo', 'radio', 'castle', 'crime', 'land', 'touchdown', 'stop', 'demand'],
  2: ['spot', 'cut', 'land', 'touchdown', 'stop', 'demand'], 3: ['queue', 'roll', 'bless', 'land', 'touchdown', 'stop', 'demand'],
  4: ['start', 'climb', 'throttle', 'race', 'land', 'touchdown', 'stop', 'demand'],
  5: ['clouds', 'buzz', 'land', 'touchdown', 'stop', 'demand'], 6: ['clouds', 'land', 'touchdown', 'stop', 'demand'],
  7: ['clouds', 'hover', 'over', 'landhere', 'stop', 'demand'], 8: ['queue', 'roll', 'clouds', 'buzz', 'land', 'touchdown', 'stop', 'demand'],
  9: ['clouds', 'buzz', 'clouds2', 'buzz2', 'land', 'touchdown', 'stop', 'demand'], 10: ['start', 'climb', 'throttle', 'race', 'land', 'touchdown', 'stop', 'demand'] }[MISSION];
const warpTo5 = async (m) => { if (m.warp.level !== 5 && !m.warp.reason) { await C.tapSel('.krz-warp'); await C.sleep(250); } };
async function tapLand(m, ok) {
  const r = await rectOf('.krz-land');
  const st = await C.ev(`document.querySelector('.krz-land')?.dataset.state || ''`);
  if (r && ok && !m.p.ground && st !== 'unavailable' && st !== 'active' && landTapped < 6) {
    await C.sleep(300);
    if (!landTapped) await C.shot(SHOTS, `${tag}_land_button`);
    await C.tap((r.l + r.r) / 2, (r.t + r.b) / 2); landTapped++;
    console.log(`  tapped LAND (${landTapped}) li=${m.p.li}`);
    await C.sleep(1500);
  }
}
// the F-35 context button (docs/STOVL.md): the pill sits inside the main button, so tap the main one above the pill
async function tapCtx(alt = false) {
  const r = await rectOf(alt ? '.krz-land-now' : '.krz-land');
  if (!r) return false;
  await C.tap((r.l + r.r) / 2, alt ? (r.t + r.b) / 2 : Math.min((r.t + r.b) / 2, r.t + 22));
  return true;
}
async function tapDemandTakeoff() {
  if (demandTo || !(await rectOf('.krz-gbtn-to'))) return;
  await C.sleep(800);
  const r = await C.tapSel('.krz-gbtn-to'); demandTo = !!r;
  console.log(`  tapped DEMAND TAKEOFF ${!!r}`);
}
while (true) {
  const m = await M();
  if (m.status !== 'running') { last = m.status; break; }
  if (m.step !== last) {
    console.log(`[${secs()}s] step ${m.step} · goal: ${m.goal} · coach: ${m.coach} · warp ${m.warp.level}/${m.warp.scale} · ${JSON.stringify(m.p)}`);
    last = m.step; lastT = Date.now();
    await C.sleep(900);
    await C.shot(SHOTS, `${tag}_${String(m.index + 1).padStart(2, '0')}_${m.step}`);
    await layoutCheck(m.step);
    seen.add(m.step);
  }
  // the limit is mission time (the sim's own clock: a loaded machine runs the game slowly), with a 3× wall-clock backstop
  if (m.stepT > (LIMIT[m.step] || 200) || (Date.now() - lastT) / 1000 > 3 * (LIMIT[m.step] || 200)) { check(`step ${m.step} finishes in time`, false, `${m.stepT} s mission time · ${JSON.stringify(m.p)}`); break; }
  const mk = m.marks || {};
  const skipTo = (i) => C.ev(`(() => { const P = window.__game.S.player; P.ap.setRoute(P.ap.route, { start: ${i} }); return P.ap.i; })()`);
  if (FORCE === 'castle' && m.step === 'radio' && !seen.has('forced')) { seen.add('forced'); console.log('  FORCE: AP past the castle', await skipTo(mk.towerOut)); await C.sleep(14000); }
  if (FORCE === 'church' && m.step === 'bless' && !seen.has('forced')) { seen.add('forced'); console.log('  FORCE: AP past the church', await skipTo(mk.lineUp)); }
  if (FORCE === 'polite' && m.step === 'cut' && !seen.has('forced') && m.stepT > 2) { seen.add('forced'); console.log('  FORCE: LAND straight away, wherever', JSON.stringify(await C.ev(`(() => { const r = window.__krzStory.host.requestLand(); return r && (r.fail || r.label || 'ok'); })()`))); }
  if (FORCE === 'gate' && m.step === 'race' && !seen.has('forced')) { seen.add('forced'); console.log('  FORCE: AP past gate 1', await skipTo(mk.race + 1)); }
  if (FORCE === 'demandfast' && m.step === 'stop') {
    const st = await C.ev(`document.querySelector('.krz-finish')?.dataset.state || ''`);
    if (st === 'ready' && !seen.has('forced')) { seen.add('forced'); await C.tapSel('.krz-finish'); console.log('  FORCE: DEMAND IT tapped inside the stop step'); }
    await C.sleep(60); continue;
  }

  if (m.step === 'taxi') {
    if (warpTapped < 2) {
      await C.tapSel('.krz-warp'); warpTapped++;
      await C.sleep(300);
      if (warpTapped === 2) { const w = (await M()).warp; check('warp chip taps cycle 1× → 2× → 5× (or a conflict dropped it)', w.level === 5 || !!w.dropped || w.reason === 'Traffic nearby', JSON.stringify(w)); }
    } else await tapDemandTakeoff();
    if (/SKIP TO RUNWAY/.test(m.coach) && !seen.has('skip') && await rectOf('.krz-gbtn-skip')) { seen.add('skip'); await C.tapSel('.krz-gbtn-skip'); console.log('  tapped SKIP TO RUNWAY'); }
    if (warpTapped === 2 && !seen.has('warpOn')) {
      const w = (await M()).warp;
      if (w.scale === 5) { seen.add('warpOn'); check('5× warp runs while the autopilot taxis', true); }
    }
  } else if (m.step === 'turn' && (!lifted || (Date.now() - lastT) / 1000 > 9 * lifted && lifted < 5)) {
    // headless Chrome sometimes swallows a touchStart (GAMEPLAY notes): retry the drag a few times
    lifted++;
    await C.sleep(700);
    if (MOBILE) {
      const z = await rectOf('.krz-stick-zone');
      const x = (z.l + z.r) / 2, y = z.t + (z.b - z.t) * 0.55;
      await C.drag(x, y, 70, 0, 2600);
    } else await holdKey('ArrowRight', 'ArrowRight', 4000);
    const w = (await M()).warp;
    if (lifted === 1) check('stick input drops the warp to 1×', w.level === 1, JSON.stringify(w));
  } else if (m.step === 'radio' && FORCE !== 'radio') {
    const r = await rectOf('.krz-r-chip');
    if (r) {
      if (!chip) await C.shot(SHOTS, `${tag}_05b_radio_window`);
      await C.tap((r.l + r.r) / 2, (r.t + r.b) / 2); chip = true; console.log('  tapped radio chip');
      await C.sleep(800);
    } else if (/Tap RADIO/.test(m.coach) && !(await rectOf('.krz-r-panel'))) { await C.tapSel('.krz-r-btn'); console.log('  opened RADIO'); await C.sleep(500); }
  } else if (/^buzz2?$/.test(m.step) && MISSION >= 5 && DIFF !== 'easy' && (await C.ev(`(() => { const t = window.__krzStory.mission.target, p = window.__game.state().player; return t && p ? Math.hypot(t.pos[0] - p.x, t.pos[2] - p.z) : 1e9; })()`)) < 3500 && Date.now() - buzzT > 30000 && buzzN < 4) {
    buzzT = Date.now(); buzzN++;
    const bp = await C.ev(BUZZ_PASS);
    console.log('  scripted low tower pass', JSON.stringify(bp));
    // past the tower: hand straight back to the autopilot (AUTO now), as a player taps AUTO rather than wait out the count
    if (bp?.ms) { await C.sleep(bp.ms + 300); console.log('  closest to the tower:', JSON.stringify(await C.ev('window.__bz'))); if (await rectOf('.krz-autobtn')) { await C.tapSel('.krz-autobtn'); console.log('  tapped AUTO'); } }
  } else if (m.step === 'over' && DIFF === 'hard' && !seen.has('hoverThumb')) {
    // Hard: no flight computer, the thumb flies the hover (docs/STOVL.md: stick left/right turns, forward/back moves) to
    // the pad, then lets go over it (the step then asks for LAND HERE, tapped below)
    seen.add('hoverThumb');
    console.log('  thumb flies the hover to the pad', JSON.stringify(await C.ev(`(() => { const t = window.__krzStory.mission.target; if (!t) return null;
      clearInterval(window.__hvT); window.__hvT = setInterval(() => { const q = window.__game.state().player, st = window.__krzStory.mission.state.step;
        if (!q || st !== 'over' || q.onGround) { clearInterval(window.__hvT); window.__hvT = 0; return; }
        const dx = t.pos[0] - q.x, dz = t.pos[2] - q.z, d = Math.hypot(dx, dz), brg = Math.atan2(dx, -dz) * 180 / Math.PI, err = ((brg - q.heading + 540) % 360) - 180;
        if (d < 12) return;
        const ail = Math.max(-1, Math.min(1, err / 30)), fwd = Math.abs(err) < 25 ? Math.max(0.15, Math.min(1, d / 120)) : 0;
        window.__game.setControls({ aileron: ail, elevator: -fwd, rudder: 0 }, 250); }, 100);
      return { d: Math.round(Math.hypot(t.pos[0] - window.__game.state().player.x, t.pos[2] - window.__game.state().player.z)) }; })()`)));
  } else if (m.step !== 'over' && seen.has('hoverThumb')) { seen.delete('hoverThumb');
  } else if (m.step === 'castle' || m.step === 'bless' || (m.step === 'roll' && !m.p.ground) || (MISSION >= 5 && /^(clouds2?|buzz2?)$/.test(m.step))) {
    await warpTo5(m);
  } else if (m.step === 'hover') {
    // STOVL: HOVER about its stopping distance before the pad (main button, or the pill under LAND)
    const h = await C.ev(`(() => { const t = window.__krzStory.mission.target, p = window.__game.state().player, b = window.__game.landButton(); return t && p && { d: Math.hypot(t.pos[0] - p.x, t.pos[2] - p.z), kt: p.speedKt, key: b?.ctx?.key, st: b?.ctx?.state, alt: b?.ctx?.alt }; })()`);
    const v = (h?.kt || 0) * 0.5144, stop = (v * v) / 4 + 100;   // mission7.js hoverStop
    if (h && h.d < stop + 120 && h.d > stop - 400 && !seen.has('hoverTap')) {
      if (h.key === 'hover' && h.st === 'idle') { seen.add('hoverTap'); await C.shot(SHOTS, `${tag}_hover_button`); await tapCtx(false); console.log(`  tapped HOVER at ${Math.round(h.d)} m, ${Math.round(h.kt)} kt`); }
      else if (h.alt === 'hover') { seen.add('hoverTap'); await C.shot(SHOTS, `${tag}_hover_button`); await tapCtx(true); console.log(`  tapped HOVER (pill) at ${Math.round(h.d)} m, ${Math.round(h.kt)} kt`); }
    }
    if (h && h.d > stop + 600) seen.delete('hoverTap');
  } else if (m.step === 'landhere') {
    const b = await C.ev(`window.__game.landButton()`);
    if (b?.ctx?.key === 'land' && b.ctx.state === 'idle' && !seen.has('landHereTap')) { seen.add('landHereTap'); await C.sleep(400); await C.shot(SHOTS, `${tag}_landhere_button`); await tapCtx(false); console.log('  tapped LAND HERE'); await C.sleep(2500); seen.delete('landHereTap'); }
  } else if (m.step === 'crime') {
    if (m.warp.level === 1 && m.warp.scale === 1 && !m.warp.reason) { await C.tapSel('.krz-warp'); await C.sleep(200); await C.tapSel('.krz-warp'); }
    if (scripted && m.p.li < 8) scripted = false; // went round again
    if (DIFF !== 'easy' && !scripted && m.p.li >= 8) {
      scripted = true;
      // B4: the shared closed-loop pass (the old one teleported 300 m out straight at the cab with the nose pushed down:
      // rubber bounced off the tower on Easy/Medium, Hard crashed into it, and the 8 s ATC grace could swallow the buzz)
      const bp = await C.ev(BUZZ_PASS);
      console.log('  scripted low tower pass', JSON.stringify(bp));
      if (bp?.ms) { await C.sleep(bp.ms + 300); console.log('  closest to the tower:', JSON.stringify(await C.ev('window.__bz'))); if (await rectOf('.krz-autobtn')) { await C.tapSel('.krz-autobtn'); console.log('  tapped AUTO'); } }
    }
  } else if (m.step === 'cut') {
    // Medium/Hard: scripted help (as M1's tower pass): put the plane on the centreline 1.6 km out, in front of Rupert
    // POLISH3: only once Rupert is inbound near the centreline 2.6-5.5 km out (turned in far ahead of a Rupert still on
    // downwind, he reached the final cone after the 90 s cut-in window: no cut, a clean landing, and the step timed out).
    // A landing without the cut relaunches the plane: help again once it is airborne away from the approach.
    if (scripted && m.p.leg !== 'approach' && !m.p.ground && m.p.agl > 150) scripted = false;
    if (DIFF !== 'easy' && !scripted && m.stepT > 8) {
      const ok = await C.ev(`(() => { const R = window.__game.state().ai.find((a) => a.name === 'K-POMF'); const e = window.__game.state().activeEnd; const thr = e === '27' ? [700, 0] : [-700, 0], dir = e === '27' ? 1 : -1; const hIn = e === '27' ? 270 : 90, out = R && dir * (R.x - thr[0]);
        if (${FORCE === 'early'} ? !R || out < 2600 || Math.abs(R.z) < 800 : !R || out < 2600 || out > 5500 || Math.abs(R.z) > 400 || Math.abs(((R.heading - hIn + 540) % 360) - 180) > 35) return false; window.__game.teleport({ x: thr[0] + dir * 1600, z: 0, alt: 115, heading: e === '27' ? 270 : 90, speedKt: 85, throttle: 0.5 }); return { x: R.x, z: R.z, phase: R.phase, kt: R.speedKt }; })()`);
      if (ok) { scripted = true; console.log('  scripted turn-in onto final ahead of Rupert', JSON.stringify(ok)); }
    }
    await tapLand(m, !!m.flag?.landCue);
  } else if (m.step === 'land') {
    await tapLand(m, MISSION === 1 ? m.p.li >= 13 : !!m.flag?.landCue);
  } else if (m.step === 'queue' || m.step === 'start') {
    await tapDemandTakeoff();
  } else if (m.step === 'throttle' && !thrDone) {
    thrDone = 1;
    await C.sleep(600);
    if (MOBILE) {
      const r = await rectOf('.krz-thr');
      const x = (r.l + r.r) / 2, y0 = r.b - 18;
      await C.drag(x, y0, 0, -(r.b - r.t) - 30, 900);
    } else await holdKey('Shift', 'ShiftLeft', 2600);
    await C.sleep(800);
    const th = await C.ev(`window.__krzStory.host.throttle()`);
    check('throttle lever latched at full by real input', th && th.val > 0.9 && /latched|manual/.test(th.mode), JSON.stringify(th));
  } else if (m.step === 'demand') {
    const r = await rectOf('.krz-finish');
    if (r) {
      await C.sleep(500);
      await C.shot(SHOTS, `${tag}_demand`);
      await C.tap((r.l + r.r) / 2, (r.t + r.b) / 2);
      console.log('  tapped DEMAND IT');
      await C.sleep(1500);
    }
  }
  await C.sleep(250);
}
const fin = await C.ev(`(() => { const m = window.__story.story.mission.state; return { status: m.status, result: m.result, ticks: m.ticks, stepsSeen: m.stepsSeen, log: m.log.filter((l) => l.type !== 'event' || l.id).slice(-40) }; })()`);
console.log(`[${secs()}s] mission ${fin.status}`, JSON.stringify(fin.result));
if (fin.status !== 'complete') console.log('  mission log:', fin.log.map((l) => `${l.t}:${l.type}${l.id ? '=' + l.id : ''}`).join(' '));
if (fin.status === 'failed') console.log('  player at the end:', JSON.stringify(await C.ev(`(() => { const a = window.__game.S.player?.ac; return a && { crash: a.crashReason, td: a.lastTouchdown, fuel: a.fuelFraction, gnd: a.onGround, surf: a.surface }; })()`)));
check('mission completes', fin.status === 'complete', JSON.stringify(fin.result));
check('every step was reached in order', STEPS.join() === fin.stepsSeen.filter((x, i, a) => a.indexOf(x) === i).join(), fin.stepsSeen.join(','));
if (MISSION > 1) {
  const ci = fin.log.findIndex((l) => l.type === 'complete'); const ev = fin.log.filter((l, i) => l.type === 'objective' && (ci < 0 || i < ci)).map((l) => l.id);
  const need = { 2: ['cut'], 3: ['jump', 'bless'], 4: ['steal', 'throttle', 'race'], 5: ['clouds', 'buzz'], 6: ['clouds', 'wrong'], 7: ['clouds', 'hover', 'vland'],
    8: ['go', 'clouds', 'buzz'], 9: ['mudge', 'raf'], 10: ['steal', 'race', 'buzz'] }[MISSION];
  check('the mission\'s rule-break and system objectives were earned in flight', need.every((x) => ev.includes(x)), `ticked in flight: ${ev.join(',')}`);
}
if (fin.status === 'complete') {
  let reel = false, stacked = 0, calm = 0, ending = null;
  for (let i = 0; i < 100; i++) {
    const both = await C.ev(`(() => { const v = (sel) => [...document.querySelectorAll(sel)].some((e) => !e.hidden && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden'); return [v('.krz-st-done .krz-st-card'), v('.krz-reel'), v('.krz-st-end .krz-st-card')]; })()`);
    if (both[2] && !ending) {
      // STORY3 finale: the coronation, before the reward card
      await C.sleep(7500);
      await C.shot(SHOTS, `${tag}_ending`);
      ending = await C.ev(`(() => { const c = document.querySelector('.krz-st-end .krz-st-card'); const r = c.getBoundingClientRect(); const b = c.querySelector('button[data-a="on"]').getBoundingClientRect(); return { text: c.innerText.replace(/\\n+/g, ' | '), l: r.left, r: r.right, t: r.top, b: r.bottom, btnB: b.bottom, rewardUp: !!document.querySelector('.krz-st-done') }; })()`);
      await C.tapSel('.krz-st-end button[data-a="on"]');
      await C.sleep(800);
      continue;
    }
    if (both[0] && both[1]) stacked++;
    calm = both[0] && !both[1] ? calm + 1 : 0;
    if (calm >= 6) break;
    if (both[1]) {
      if (!reel) { await C.sleep(1200); await C.shot(SHOTS, `${tag}_herald`); }
      reel = true; if (!(await C.tapSel('.krz-reel-all'))) await C.tapSel('.krz-reel-next');
    }
    await C.sleep(500);
  }
  check('reward card never stacks with the Herald reel', !stacked, `reel ${reel ? 'shown' : 'none'}, stacked ${stacked}×`);
  if (MISSION === 10) {
    check('the finale crowns you: the coronation comes before the reward card and fits the screen', ending && /Sovereign of the Skies/.test(ending.text) && !ending.rewardUp && ending.l >= 0 && ending.r <= W && ending.t >= 0 && ending.b <= H && ending.btnB <= H, JSON.stringify(ending));
    check('the story is complete: Bathtub unlocked (career), progress marked complete', await C.ev(`window.__game.wiring.game?.career?.storyComplete === true && !!JSON.parse(localStorage.getItem('krayzee.story')).complete`));
  }
  await C.sleep(1800);
  await C.shot(SHOTS, `${tag}_complete`);
  const card = await C.ev(`(() => { const c = document.querySelector('.krz-st-done .krz-st-card'); if (!c) return { text: 'NO CARD' }; const r = c.getBoundingClientRect(); return { text: c.innerText, l: r.left, r: r.right, t: r.top, b: r.bottom, bar: c.querySelector('.bar i')?.style.width, next: !!c.querySelector('button[data-a="next"]') }; })()`);
  check('complete card shows PP + rank progress', /PP/.test(card.text) && /lifetime/.test(card.text) && card.bar, card.text.replace(/\n+/g, ' | '));
  check('complete card fits the screen', card.l >= 0 && card.r <= W && card.t >= 0 && card.b <= H, JSON.stringify(card));
  const lp = await C.ev(`window.__game.wiring.game?.career?.lifetimePP ?? 0`);
  const lp0 = await C.ev('window.__lp0');
  check('career PP grew by sortie + reward', lp - lp0 >= fin.result.bonus + fin.result.sortie, `${lp0} → ${lp}`);
  if (MISSION > 1 && MISSION < 10) check('Next mission button offered', card.next);
  if (MISSION > 1) {
    const unlocked = await C.ev(`(async () => { const { missionList } = await import('${BASE}js/story/picker.js'); return missionList().map((m) => m.id + (m.unlocked ? 'U' : 'L') + (m.done ? 'D' : '')); })()`);
    const nextOk = MISSION >= 10 || unlocked.includes(`${MISSION + 1}U`);
    check(`progress saved; mission ${MISSION + 1 <= 10 ? MISSION + 1 + ' unlocked' : 'list complete'}`, unlocked.includes(`${MISSION}UD`) && nextOk, unlocked.join(' '));
  }
  await C.tapSel(`.krz-st-btns button[data-a="continue"]`);
  await C.sleep(600);
  check('Continue closes the card', !(await C.ev(`!!document.querySelector('.krz-st-done')`)));
  if (MISSION === 1) check('progress saved', await C.ev(`JSON.parse(localStorage.getItem('krayzee.story')).missions[1]?.done === true`));
}
if (COVER) {
  coverCam.stop();
  const samples = await coverTake(C.ev);
  const cover = { air: summarize(samples, 'air'), play: summarize(samples, 'play') };
  console.log(`cover (airborne) ${fmtCover(cover.air)}\ncover (in play)  ${fmtCover(cover.play)}`);
  const dir = join(HERE, '..', '..', 'docs', 'review', 'loop');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, `cover-${COVER}-${tag}-${new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)}.json`), JSON.stringify({ tag, cover, samples }, null, 0));
}
check('coach/warp never cover HUD or controls', overlapIssues.length === 0, overlapIssues.join('; '));
check('no console errors', C.errors.length === 0, C.errors.slice(0, 3).join(' / '));
const bad = results.filter((r) => !r.ok);
console.log(`\n${results.length - bad.length}/${results.length} passed (${secs()} s)`);
process.exit(bad.length ? 1 : 0);

// The town on foot in the browser. PORT=... node tools/world/town_test.mjs <CHROME port> [part] [WxH]
//   south  walk both lanes and between the gates without teleporting
//   loop   from home around the block and home again without repositioning
//   gates  walk through both types of front gate in each direction
//   walk   along every street on both sides at walking pace, reckoned faster than it is shown: never stuck, never without a street (not counted in the first 10 steps after the test's own jump to the start), budgets
//   look   turns round at sixteen places in both views and both ways of holding the phone: triangles, draw calls, memory
//   cars   steps in front of them, stands there, goes away again: they stop, sound the horn once, drive on, touch nobody
//   doors  through every door and back out of it
//   tap    a finger on the footpath, over the road and on a door; the stick; things to read
//   leaks  three visits
//   frames in real time with the processor four times slower, walking and turning. Only to be believed with a load under 6
import os from 'node:os';
import { openPage, sleep } from '../lib_cdp.mjs';
const [port, part = 'walk', size = '384x692'] = process.argv.slice(2), [w, h] = size.split('x').map(Number), Q = process.env.Q || 'high'; let bad = 0; const fail = m => { bad++; console.log('FAIL', m); }, p = await openPage(+port, { w, h, dpr: 2 });
const open = async (q = '') => { await p.go(`index.html?place=town&wear=casual&fresh=1&quality=${Q}${q}`); if (!await p.until('window.__ready === true && window.__town && __ward.wild', 90000)) fail('not ready'); }, js = async f => { const r = await p.ev(`(async () => JSON.stringify(await (${f})()))()`); try { return JSON.parse(r); } catch { fail(String(r).slice(0, 400)); return {}; } };
const errors = () => { for (const l of new Set(p.log.filter(l => !/AudioContext/.test(l)))) fail(l.slice(0, 400)); p.log.length = 0; };
// what a test may use inside the page
const TOOLS = `(async () => { const M = await import('./js/world/map.js'), S = await import('./js/world/walk.js'), W = __ward; window.__t = { M, S, max: { calls: 0, tris: 0 }, frame: () => new Promise(requestAnimationFrame), note() { const s = W.stats(); this.max.calls = Math.max(this.max.calls, s.calls); if (s.triangles > this.max.tris) { this.max.tris = s.triangles; this.max.at = [W.player.pos.x | 0, W.player.pos.z | 0, +W.rig.yaw.toFixed(1), W.rig.view]; } },
  // on foot to (x, z) in reckoned time; answers the metres that are missing
  async to(x, z, { run = false, show = 24, stop = 0.5, most = 900 } = {}) { const p = W.player.pos; let path = null, n = 0, lx = p.x, lz = p.z, stuck = 0; while (Math.hypot(p.x - x, p.z - z) > stop && n < most) { if (!path || !path.length || n % 60 === 0) { const nav = W.world.nav(true, p), q = nav.nearestFree(x, z, 0.27) || { x, z }; path = nav.path(p.x, p.z, q.x, q.z, 0.27).path || [[x, z]]; path = path.slice(1); if (!path.length) path = [[q.x, q.z]]; } while (path.length > 1 && Math.hypot(path[0][0] - p.x, path[0][1] - p.z) < 0.25) path.shift(); const [a, b] = path[0]; W.rig.yaw = Math.atan2(p.x - a, p.z - b); W.input.drive({ x: 0, y: 1 }); const m = W.input.movement(); void m; W.step(0.05); if (this.each) this.each(); if (++n % show === 0) { W.draw(); this.note(); await this.frame(); } if (n % 80 === 0) { if (Math.hypot(p.x - lx, p.z - lz) < 0.3) stuck++; lx = p.x; lz = p.z; if (stuck > 2) break; } } W.input.drive(null); return Math.hypot(p.x - x, p.z - z); } }; return 1; })()`;
const mb = () => p.ev('Math.round([...__ward.stage.weigh([__ward.player.character.object])].reduce((a, b) => a + b[1], 0) / 1e6)');
if (part === 'gates') {
  await open(); await p.ev(TOOLS);
  const runs = await js(`async () => {
    const W = __ward, p = W.player.pos, result = [];
    const gates = [...__town.town.live.values()].flatMap(t => t.gates)
      .sort((a,b) => Math.hypot(a.x,a.z) - Math.hypot(b.x,b.z));
    for (const hard of [false, true]) {
      const g = gates.find(q => q.hard === hard);
      const depth = () => (p.x-g.x)*g.s + (p.z-g.z)*g.c;
      W.pose({ x:g.x+2.3*g.s, z:g.z+2.3*g.c, view:'first' });
      for (const side of [1, -1]) {
        W.rig.yaw = Math.atan2(side*g.s, side*g.c);
        let open = false;
        for (let i = 0; i < 90 && depth()*side > -2.1; i++) {
          W.input.drive({x:0,y:1}); W.step(.05);
          if (Math.abs(depth()) < .2 && g.angle === side) open = true;
        }
        W.input.drive(null);
        for (let i=0; i<12; i++) W.step(.05);
        W.draw(); await __t.frame();
        result.push({hard,side,open,closed:g.angle===0,crossed:depth()*side < -1.9});
      }
    }
    return result;
  }`);
  console.log(runs);
  if (runs?.length !== 4 || runs.some(r => !r.open || !r.closed || !r.crossed)) fail('front gate crossing');
  errors();
}
if (part === 'south') {
  await open(); await p.ev(TOOLS);
  const r = await js(`async () => {
    const { M } = __t, W = __ward, visits = [];
    const [park, bush] = ['park','bush'].map(id => M.DOORS.find(d => d.id === id));
    const mouth = d => {
      const b = M.BLOCKS.find(q => q.of === d.id && q.kind === 'lane');
      return M.frameOf(b.road,b.side,(b.s0+b.s1)/2,3.4);
    };
    const start = mouth(park), end = mouth(bush);
    W.pose({ x:start.x, z:start.z, yaw:Math.PI });
    await __town.whole();
    let late = 0, peak = 0;
    __t.each = () => {
      if (M.TILES.some(t => t.place && !__town.town.live.has(t.id))) late++;
      peak = Math.max(peak,__town.hero.y);
    };
    const points = [{x:park.x,z:1}, {x:park.x,z:M.SOUTH.path}, park, {x:park.x,z:M.SOUTH.path}];
    for (let x=park.x+9; x<bush.x; x+=9) points.push({x,z:M.SOUTH.path});
    points.push({x:bush.x,z:M.SOUTH.path},bush,{x:bush.x,z:M.SOUTH.path},{x:(end.x+bush.x)/2,z:(end.z+M.SOUTH.path)/2},end);
    for (const q of points) {
      const d = await __t.to(q.x,q.z,{stop:.32});
      if (d > .7) return { blocked:q, d, at:[W.player.pos.x,W.player.pos.z] };
      if (q.id) visits.push(W.game.offer?.text === q.text);
    }
    return {visits, late, peak, max:__t.max};
  }`);
  console.log(r);
  if (!r || r.blocked || r.late || !(r.peak >= .13) || r.visits.length !== 2 || !r.visits.every(Boolean)) fail('southern route');
  errors();
}
if (part === 'loop') {
  await open(); await p.ev(TOOLS);
  const r = await js(`async () => {
    const { ROADS, JUNCTIONS, DOORS } = __t.M, home = DOORS.find(d => d.id === 'home');
    const { banksia, wattle, jubilee } = ROADS, at = id => JUNCTIONS.find(j => j.id === id).s;
    const front = banksia.line.near(home.sx, home.sz).s;
    const points = [];
    function follow(road, side, a, b) {
      const n = Math.ceil(Math.abs(b - a) / 9);
      for (let i = 0; i <= n; i++) points.push(road.line.at(a + (b - a) * i / n, side * (road.hw + 3.4)));
    }
    follow(banksia, -1, front, at('westTurn') - 12);
    follow(wattle, 1, wattle.line.len - 12, 13);
    follow(jubilee, -1, at('wattle') + 13, jubilee.line.len - 13);
    follow(banksia, -1, at('corner') + 13, front);
    points.push({ x: home.x, z: home.z });
    __ward.pose({ x: home.sx, z: home.sz });
    await __town.whole();
    let travelled = 0, late = 0;
    __t.each = () => {
      const T = __town;
      if (T.tiles().some(t => Math.hypot(t.x - T.hero.x, t.z - T.hero.z) < 100 && !T.town.live.has(t.id))) late++;
    };
    for (const { x, z } of points) {
      const pos = __ward.player.pos, d = Math.hypot(x - pos.x, z - pos.z);
      const left = await __t.to(x, z, { stop: .6 });
      if (left > 1.5) return { blocked: [x, z], left };
      travelled += d - left;
    }
    return { metres: Math.round(travelled), late, max: __t.max, offer: __ward.game.offer?.text, at: [__ward.player.pos.x, __ward.player.pos.z] };
  }`);
  console.log(r);
  if (!r || r.blocked || r.metres < 1000 || r.late || !r.offer) fail('incomplete circuit');
  errors();
}
if (part === 'walk') { await open(); await p.ev(TOOLS); const which = process.env.ROADS?.split(',') || ['banksia', 'jubilee', 'wattle', 'mulga'];
  for (const id of which) for (const side of [1, -1]) { const r = await js(`async () => { const { M } = __t, W = __ward, R = M.ROADS['${id}'], L = R.line.len, a = { banksia: 78, jubilee: 9 }['${id}'] ?? 14, b = L - ({ banksia: 7, jubilee: 14 }['${id}'] ?? 3), at = s => R.line.at(s, ${side} * (R.hw + 3.4)), q = at(a); const lates = []; let late = 0, y = null, jump = 0, off = [], n = 0; __t.max = { calls: 0, tris: 0 }; W.pose({ x: q.x, z: q.z, yaw: 0 }); W.step(0.02); await __town.whole(); __t.each = () => { const T = __town, h = T.hero; n++; if (n > 10) for (const t of T.tiles()) if (Math.hypot(t.x - h.x, t.z - h.z) < 100 && !T.town.live.has(t.id)) { late++; (lates.length < 6) && lates.push([n, t.id]); } if (y !== null && Math.abs(h.y - y) > 0.16) jump = Math.max(jump, Math.abs(h.y - y)); y = h.y; }; for (let s = a + 7; s < b; s += 7) { const p = at(s); if (M.atCorner('${id}', ${side}, s, 3)) continue; const d = await __t.to(p.x, p.z, { stop: 0.8 }); if (d > 1.6) { off.push([s | 0, +d.toFixed(1), W.player.pos.x.toFixed(1), W.player.pos.z.toFixed(1)]); W.pose({ x: p.x, z: p.z }); } } __t.each = null; return { n, late, lates, jump: +jump.toFixed(2), off, ...__t.max, worst: [+__town.town.stats.worst.toFixed(1), +__town.close.stats.worst.toFixed(1)], live: [__town.town.live.size, __town.close.live.size] }; }`); console.log(id, side > 0 ? 'one side ' : 'the other', JSON.stringify(r)); if (r.off?.length) fail('stuck: ' + JSON.stringify(r.off)); if (r.late) fail('street missing within 100 m: ' + r.late); if (r.jump > 0.25) fail('the ground jumps: ' + r.jump); if (r.calls > 110) fail('calls ' + r.calls); if (r.tris > 330000) fail('triangles ' + r.tris); if (!(r.n > 100)) fail('did not walk'); errors(); } }
if (part === 'look') { for (const [W, H] of [[w, h], [h, w]]) { await p.size(W, H, 2); await open(); await p.ev(TOOLS); const r = await js(`async () => { const W = __ward, D = Math.PI / 180, all = []; for (const [n, x, z] of [['home', -0.8, -14.4], ['corner', 140, -12], ['crossing', 150, -26], ['mulga', 150, -160], ['hill', 150, -230], ['shops', 152, -400], ['lights', 141, -392], ['oval', 160, -500], ['hospital', 190, -640], ['west', -70, -22], ['westTurn', -46, -27], ['wattle', -46, -185], ['reserve', -22, -368], ['garden', -26.7, 27], ['lane', 14, 20], ['bridge', 52.43, 28]]) for (const v of ['first', 'third']) { __t.max = { calls: 0, tris: 0 }; W.setView(v); W.pose({ x, z, yaw: 0, zoom: 0.55 }); await __town.whole(); for (let i = 0; i < 24; i++) { W.rig.yaw = i * 15 * D; for (let k = 0; k < 3; k++) await __t.frame(); __t.note(); } all.push([n, v, __t.max.calls, __t.max.tris]); } return all; }`); let c = 0, t = 0; for (const q of r) { c = Math.max(c, q[2]); t = Math.max(t, q[3]); if (q[2] > 110) fail('calls ' + q); if (q[3] > 330000) fail('triangles ' + q); } const m = await mb(); console.log(W + 'x' + H, 'most calls', c, 'most triangles', t, r.filter(q => q[3] === t || q[2] === c).join(' | '), 'MB', m); if (m > 90) fail('memory ' + m); errors(); } }
if (part === 'cars') { await open(); await p.ev(TOOLS); const r = await js(`async () => { const W = __ward, F = __town.flow, out = { met: 0, tries: 0, touched: 0, stopped: 0, horns: 0, drove: 0, wait: [] }; window.__touch = () => { const h = W.player.pos; for (const c of F.cars) { const s = Math.sin(c.yaw), k = Math.cos(c.yaw), dx = h.x - c.x, dz = h.z - c.z, f = dx * s + dz * k, r = dx * k - dz * s; if (Math.abs(r) < 0.97 && Math.abs(f) < 2.3) return c; } return null; };
  for (const [x, z0, z1] of [[20, -20.5, -26], [-40, -21.5, -28], [60, -17.5, -23]]) { out.tries++; W.pose({ x, z: z0, yaw: 0 }); await __town.whole(); const step = (n, f) => { for (let i = 0; i < n; i++) { W.step(0.05); if (__touch()) out.touched++; if (f?.()) return true; } return false; };
    if (!step(4000, () => F.cars.some(c => Math.hypot(c.x - x, c.z - z1) < 30 && Math.hypot(c.x - x, c.z - z1) > 12 && (Math.sin(c.yaw) * (x - c.x) + Math.cos(c.yaw) * (z1 - c.z)) > 0 && c.v > 3 && Math.abs(Math.cos(c.yaw) * (x - c.x) - Math.sin(c.yaw) * (z1 + 1.8 - c.z)) < 1.6))) continue; out.met++; const was = __town.horns || 0; W.rig.yaw = 0; W.player.autorun = false; for (let i = 0; i < 70 && W.player.pos.z > z1 + 1.8; i++) { W.input.drive({ x: 0, y: 1 }); step(1); } W.input.drive(null); const t0 = F.t; if (step(700, () => F.stopped > 0)) { out.stopped++; out.wait.push(+(F.t - t0).toFixed(1)); } step(200); out.horns += (__town.horns || 0) - was; W.draw(); await __t.frame(); const held = F.cars.filter(c => c.held > 0); W.pose({ x, z: z0 + 1.5, yaw: 0 }); step(160); if (held.length && held.every(c => c.v > 2 || c.s < 60)) out.drove++; }
  return out; }`); console.log(JSON.stringify(r)); if (r.touched) fail('somebody was touched, steps: ' + r.touched); if (r.met < 2 || r.stopped < r.met) fail('cars did not stop'); if (r.horns < r.stopped || r.horns > r.stopped * 2) fail('horn: ' + r.horns); if (r.drove < r.stopped) fail('did not drive on'); errors(); }
if (part === 'doors') { await open(); const list = (process.env.DOORS || 'home,hospital,station,unit,road,park,bush').split(','); for (const id of list) { const t0 = Date.now(), d = await js(`async () => { const M = await import('./js/world/map.js'), d = M.DOORS.find(q => q.id === '${id}'), W = __ward; W.pose({ x: d.x + (d.sx - d.x) * 0.3, z: d.z + (d.sz - d.z) * 0.3, yaw: d.yaw + Math.PI }); for (let i = 0; i < 20; i++) await new Promise(requestAnimationFrame); return { offer: W.game.offer?.text, to: d.to, text: d.text, sx: d.sx, sz: d.sz }; }`); if (d.offer !== d.text) fail(`${id}: the button says ${d.offer}`); p.ev("dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE' })); 1"); if (!await p.until(`window.__ready === true && __ward.stats().place === '${d.to}'`, 90000)) { fail('not through the door ' + id + ': ' + await p.ev('JSON.stringify([__ward.stats().place, window.__ready, __ward.game.offer?.text, __ward.game.hp, document.querySelector("#curtain,#load,.loading")?.innerText])')); errors(); break; } const t1 = Date.now(); await sleep(600);
  const back = await js(`async () => { const W = __ward, q = W.stage.place.doors.find(o => o.to === 'town'); if (!q) return {}; W.pose({ x: q.x, z: q.z }); for (let i = 0; i < 20; i++) await new Promise(requestAnimationFrame); return { offer: W.game.offer?.text, ways: W.game.offer?.doors?.map(o => o.way), id: q.id }; }`); if (!back.id) { fail(id + ': no way out to the town'); break; } p.ev(`__ward.go('town', __ward.stage.place.doors.find(o => o.to === 'town').at); 1`); if (!await p.until("window.__ready === true && __ward.stats().place === 'town' && __ward.wild", 90000)) { fail('not back from ' + id); break; } const at = await js('async () => ({ x: __ward.player.pos.x, z: __ward.player.pos.z, near: [...__town.town.live.values()].length })'); const off = Math.hypot(at.x - d.sx, at.z - d.sz); if (off > 0.4) fail(`${id}: comes out ${off.toFixed(1)} m beside it`); console.log(id, 'in', ((t1 - t0) / 1000).toFixed(1), 's, out', ((Date.now() - t1) / 1000 - 0.6).toFixed(1), 's; there it says', back.offer, back.ways?.join(' / ') || ''); errors(); } }
if (part === 'tap') { await open(); await p.ev(TOOLS); const press = async (x, y) => { await p.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await sleep(60); await p.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }, spot = (x, z, y = 0.05) => js(`async () => { const c = __ward.camera, v = c.position.clone().set(${x}, __town.space.groundAt(${x}, ${z}) + ${y}, ${z}).project(c); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }`);
  for (const [n, x, z, yaw, to, view] of [['along the path', 0, -19, 1.45, [-5, -19.0], 'first'], ['over the road', -3, -19.5, 0.3, [-4.6, -30], 'first'], ['behind the hero', 5, -20, 0, [6, -23], 'third']]) { await p.ev(`__ward.setView('${view}'); __ward.pose({ x: ${x}, z: ${z}, yaw: ${yaw}, pitch: -0.12 }); 1`); await sleep(1300); const [X, Y] = await spot(...to); await press(X, Y); const ok = await p.until(`Math.hypot(__ward.player.pos.x - ${to[0]}, __ward.player.pos.z - ${to[1]}) < 0.9`, 14000), at = await js('async () => [__ward.player.pos.x, __ward.player.pos.z]'); await sleep(1500); console.log(n, ok ? 'arrived' : 'NOT arrived', at.map(v => v.toFixed(1)).join()); if (!ok) fail('tap: ' + n); }
  { await p.ev("__ward.setView('first'); __ward.pose({ x: 2, z: -19.2, yaw: -1.5 }); 1"); await sleep(1200); const a = await js('async () => [__ward.player.pos.x, __ward.player.pos.z]'), X = w > h ? 90 : 90, Y = h - 110; await p.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: X, y: Y }] }); for (let i = 1; i < 8; i++) { await p.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: X, y: Y - i * 9 }] }); await sleep(30); } await sleep(1500); await p.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); const b = await js('async () => [__ward.player.pos.x, __ward.player.pos.z]'), m = Math.hypot(a[0] - b[0], a[1] - b[1]); console.log('stick', m.toFixed(1), 'm'); if (m < 1.5) fail('the stick does not walk'); }
  const notes = await js('async () => __ward.wild.notes.map(n => [n.id, n.text, n.sx, n.sz])'); let read = 0; for (const [id, text, x, z] of notes) { const r = await js(`async () => { const W = __ward; W.pose({ x: ${x}, z: ${z} }); for (let i = 0; i < 12; i++) await __t.frame(); const o = W.game.offer?.text; dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE' })); for (let i = 0; i < 40; i++) await __t.frame(); dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyE' })); return { o, read: __town.read?.key }; }`); if (r.o !== text || r.read !== id) fail(`cannot be read: ${id} ${JSON.stringify(r)}`); else read++; } console.log('read', read, 'of', notes.length); const will = await js("async () => ({ never: __ward.twin.never, open: __ward.twin.open, mode: __ward.game.will.mode, left: __ward.game.episode.left, thin: __ward.game.thin.open })"); console.log('the other world', JSON.stringify(will)); if (!will.never || will.open || will.mode || will.left !== null || will.thin) fail('a way over'); errors(); }
if (part === 'leaks') { await open(); let a = null; for (let i = 0; i < 5; i++) { await sleep(1500); const n = await js(`async () => { const W = __ward; W.pose({ x: 0, z: -19, yaw: 1.2 }); await __town.whole(); for (let i = 0; i < 50; i++) await new Promise(requestAnimationFrame); const m = W.renderer.info; return [m.memory.geometries, m.memory.textures, m.programs.length, __town.town.live.size]; }`); console.log('visit', i + 1, n.join(' '), 'kept', await p.ev('__ward.kept.ids.join()'), 'MB', await mb()); if (i === 2) a = n; if (i > 2 && (n[0] > a[0] + 6 || n[1] > a[1] + 3)) fail(`grew from ${a} to ${n}`); if (i < 4) { await p.ev("__ward.go('home', 'frontDoor'); 1"); if (!await p.until("window.__ready === true && __ward.stats().place === 'home'", 90000)) fail('not home'); if (await p.ev('__ward.camera.far > 100 || !!window.__town')) fail('something of the town stayed'); await sleep(1200); await p.ev("__ward.go('town', 'home'); 1"); if (!await p.until("window.__ready === true && window.__town && __ward.wild", 90000)) fail('not back'); } } errors(); }
if (part === 'frames') { await open(); await p.ev(TOOLS); await p.slow(+(process.env.SLOW || 4)); await sleep(5000); const r = await js(`async () => { const W = __ward, f = []; let l = 0, on = true, where = ''; const tick = t => { if (l) f.push([t - l, where, __town.sun.drew ? 's' : '', __town.town.stats.wait, __town.close.stats.made]); l = t; if (on) requestAnimationFrame(tick); }; const go = async (n, x, z, yaw, secs, view, turn) => { W.setView(view); W.pose({ x, z, yaw, pitch: 0 }); l = 0; await new Promise(r => setTimeout(r, 1800)); where = n; l = 0; on = true; requestAnimationFrame(tick); W.player.autorun = true; const t0 = performance.now(); while (performance.now() - t0 < secs * 1000) { if (turn) W.rig.yaw += 0.02; await new Promise(requestAnimationFrame); } W.player.autorun = false; on = false; await new Promise(r => setTimeout(r, 60)); }; await go('street', 60, -13, 1.75, 13, 'first'); await go('shops', 153, -350, 0.0, 13, 'first'); await go('third', 150, -24, 0.0, 12, 'third'); await go('turning', -20, -19.5, 1.5, 8, 'first', true); return f; }`), t = r.map(q => q[0]).sort((a, b) => a - b), over = r.filter(q => q[0] > 33.5); console.log(JSON.stringify({ load: os.loadavg()[0].toFixed(1), frames: t.length, median: +t[t.length >> 1].toFixed(1), p99: +t[Math.floor(t.length * 0.99)].toFixed(1), worst: +t.at(-1).toFixed(1), over33: over.length, where: over.slice(0, 14) })); if (over.length) fail(over.length + ' frames over 33 ms'); errors(); }
await p.close(); console.log(bad ? `${bad} FAILED` : 'OK'); process.exit(bad ? 1 : 0);

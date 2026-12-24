// node tools/test_buttons.mjs [cdpPort] [outDir]   Every button on the screen, at three phone sizes, in both worlds, with and without a notch:
// on screen, clear of the notch, big enough for a thumb, reached by a finger at its middle and near its edges, and not overlapping another.
import { player, sleep } from './game/lib.mjs';
const [port = '9244', out = process.env.TMPDIR || '/tmp'] = process.argv.slice(2), S = [[384, 692], [384, 824], [824, 384]];
const p = await player({ port, out, query: 'fresh=1&npc=mobs&place=home', size: S[0] });
await p.until('window.__ready===true', 40000);
const LOOK = `(inset => { const bad = [], seen = [...document.querySelectorAll('#hud button, #hud input[type=range]')].filter(b => { const r = b.getBoundingClientRect(), c = getComputedStyle(b); return r.width && r.height && c.visibility !== 'hidden' && !b.closest('[hidden]'); });
  const name = b => b.id || (b.closest('[data-key]')?.dataset.key || '') + ':' + (b.dataset.v || b.dataset.id || b.getAttribute('aria-label') || b.textContent).slice(0, 20), modal = document.querySelector('#book:not([hidden])') || document.querySelector('#panel:not([hidden])'), round = b => parseFloat(getComputedStyle(b).borderRadius) >= b.offsetWidth / 2 - 1 || getComputedStyle(b).borderRadius === '50%', rects = [];
  for (const b of seen) { const box = b.closest('#panel, #book'); if (modal && box !== modal) continue; if (box) b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(), n = name(b);
    if (Math.min(r.width, r.height) < 43.9) bad.push(n + ' small ' + r.width.toFixed(0) + 'x' + r.height.toFixed(0));
    if (r.left < inset.left || r.top < inset.top || r.right > innerWidth - inset.right || r.bottom > innerHeight - inset.bottom) bad.push(n + ' off ' + [r.left, r.top, r.right, r.bottom].map(Math.round));
    const k = 0.36, w = r.width, h = r.height, x = r.left + w / 2, y = r.top + h / 2, c = b.type === 'range' ? [[0, 0]] : [[0, 0], [-k, 0], [k, 0], [0, -k], [0, k]];
    for (const [i, j] of c) { const e = document.elementFromPoint(x + i * w, y + j * h); if (!e || !b.contains(e)) { bad.push(n + ' covered by ' + (e?.id || e?.className || e?.tagName) + ' at ' + [i, j]); break; } }
    if (!box) for (const q of rects) { const o = round(b) && q.round ? Math.hypot(q.x - x, q.y - y) < q.r + Math.min(w, h) / 2 - 1 : q.l < r.right - 1 && q.rt > r.left + 1 && q.t < r.bottom - 1 && q.b > r.top + 1; if (o) bad.push(n + ' overlaps ' + q.n); }
    rects.push({ n, x, y, r: Math.min(w, h) / 2, round: round(b), l: r.left, rt: r.right, t: r.top, b: r.bottom }); }
  if (modal) modal.querySelectorAll('*').forEach(e => { e.scrollTop = 0; }); return { n: rects.length, bad }; })`;
const check = async (what, inset) => { const r = await p.ev(`${LOOK}(${JSON.stringify(inset)})`); p.ok(what, r && r.n && !r.bad.length, `${r?.n} ${r?.bad.join(' | ')}`); };
for (const [w, h] of S) for (const notch of [0, 1]) {
  const inset = notch ? w < h ? { top: 34, bottom: 24, left: 0, right: 0 } : { top: 0, bottom: 20, left: 34, right: 0 } : { top: 0, bottom: 0, left: 0, right: 0 }, tag = `${w}x${h}${notch ? ' notch' : ''}`;
  await p.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: true }); await p.send('Emulation.setSafeAreaInsetsOverride', { insets: inset }); await sleep(400);
  for (const world of ['real', 'magic']) {
    if (await p.ev('__ward.twin.world') !== world) { await p.ev(`__ward.twin.switchWorld('${world}')`); await p.until(`__ward.twin.world==='${world}'&&!__ward.twin.switching`); await sleep(600); }
    if (world === 'real') { await p.ev(`(()=>{const t=__ward.twin,e=t.sim.list().find(e=>e.max>0&&e.state!=='away'&&!e.step&&__ward.stage.place.roomAt(e.x,e.z)===__ward.stage.place.roomAt(__ward.player.pos.x,__ward.player.pos.z));t.hit(e.id,60,{x:1,z:0},'player');__ward.pose({x:e.x+.9,z:e.z+.9,yaw:Math.PI/4})})()`); await sleep(900); }
    await check(`${tag} ${world}`, inset); await p.shot(`buttons_${w}x${h}_${notch}_${world}`);
    if (world === 'magic') { await p.press('#bBook'); await sleep(300); const tabs = await p.ev(`document.querySelectorAll('#book nav button').length`); for (let i = 0; i < tabs - 1; i++) { await p.press(`#book nav button:nth-of-type(${i + 1})`); await sleep(150); await check(`${tag} book ${i}`, inset); } await p.press('#book nav .x'); await sleep(200); p.ok('book closes', await p.ev(`!document.querySelector('#book')||!!document.querySelector('#book').hidden||!document.querySelector('#book').offsetWidth`)); }
    await p.press('#bCog'); await sleep(250); await check(`${tag} ${world} settings`, inset); await p.press('#bClose'); await sleep(150); p.ok('settings close', await p.ev(`document.querySelector('#panel').hidden`));
  }
}
await p.end();

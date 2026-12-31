// node tools/game/test_sound.mjs                     every sound as numbers: finite, audible, no clipping, no clicks, not too much memory
// node tools/game/test_sound.mjs page [port] [out]   in the game: the first touch, the warning before the change, limits, time per frame, the mix at its worst
import fs from 'node:fs';
import { S, render, needed, PLACES } from '../../js/audio/sounds.js';
if (process.argv[2] === 'page') await page(process.argv[3] || '9242', process.argv[4]); else numbers();
function numbers() {
  let fails = 0; const ok = (n, c, i = '') => { if (!c) fails++; console.log(c ? 'ok  ' : 'FAIL', n, i); }, bad = [], quiet = [], loud = [], clicks = [], seams = [], bytes = Object.fromEntries(PLACES.map(p => [p, 0]));
  const judge = (n, r) => { let top = 0, e = 0, wrong = 0; for (const v of r.data) { if (!Number.isFinite(v)) wrong++; top = Math.max(top, Math.abs(v)); } const w = Math.floor(r.sr * 0.05); for (let i = 0; i + w <= r.data.length; i += w) { let s = 0; for (let j = 0; j < w; j++) s += r.data[i + j] ** 2; e = Math.max(e, s / w); } return { wrong, top, db: 10 * Math.log10(e + 1e-12), ends: Math.max(Math.abs(r.data[0]), Math.abs(r.data.at(-1))) }; };
  for (const n in S) for (let i = 0; i < S[n][3]; i++) { const r = render(n, i), q = judge(n, r), name = n + i; if (q.wrong) bad.push(name); if (q.db < -42) quiet.push(`${name} ${q.db.toFixed(0)}`); if (q.top > 0.86 || q.db > -5) loud.push(`${name} ${q.top.toFixed(2)} ${q.db.toFixed(0)}`); if (!r.loop && q.ends > 0.01) clicks.push(name); if (r.loop) { const jump = Math.abs(r.data[0] - r.data.at(-1)); let most = 0; for (let k = 1; k < r.data.length; k++) most = Math.max(most, Math.abs(r.data[k] - r.data[k - 1])); if (jump > most * 1.05) seams.push(`${name} ${jump.toFixed(3)} > ${most.toFixed(3)}`); } for (const p of PLACES) if (needed(n, p)) bytes[p] += r.data.length * 4; }
  ok('all finite', !bad.length, bad); ok('none too quiet to hear', !quiet.length, quiet); ok('none above 0.86, or loud for long', !loud.length, loud); ok('no clicks at the ends', !clicks.length, clicks); ok('loops close', !seams.length, seams); ok('under 6 MB in any place', Object.values(bytes).every(b => b < 6e6), bytes);
  const a = render('hit_fur', 0), b = render('hit_fur', 0); ok('the same every time', a.data.every((v, i) => v === b.data[i])); ok('  (check can fail) a clipped sound is noticed', judge('x', { sr: 1000, data: new Float32Array(1000).fill(1) }).top > 0.86);
  const need = ['mouse', 'rat', 'thorn', 'king'].flatMap(k => ['notice', 'wind', 'strike', 'hurt', 'beaten'].map(e => `${k}_${e}`)).filter(n => !S[n]); ok('every creature has its voice', !need.length, need);
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED'); process.exit(fails ? 1 : 0);
}
async function page(port, out) {
  const { player, sleep } = await import('./lib.mjs'), { SPELLS } = await import('../../js/spells/defs.js'), g = await player({ port, out: out || '.', query: 'fresh=1&npc=mobs' }), { ev, ok } = g, A = '__ward.game.audio', G = '__ward.game'; ok('every spell has its sound', SPELLS.every(s => S[s.id]), SPELLS.filter(s => !S[s.id]).map(s => s.id));
  await ev(`${G}.episode.auto=false`); await ev(`window.fr=[];{let l=0;const f=n=>{if(l)fr.push(n-l);l=n;requestAnimationFrame(f)};requestAnimationFrame(f)};1`);
  ok('silent until touched', !await ev(`${A}.running`)); await g.down(1, 200, 300); await sleep(80); ok('a finger going down is not enough', !await ev(`${A}.running`)); await g.up(1); ok('letting go is', await g.until(`${A}.running`, 3000));
  await ev('fr.length=0'); const t0 = Date.now(); ok('all sounds arrive', await g.until(`${A}.bank.missing().length===0`, 20000), `${Date.now() - t0} ms, ${await ev(`(${A}.bank.bytes/1e6).toFixed(2)`)} MB`); await sleep(300); const hitch = await ev('Math.max(0,...fr)'); console.log('     longest frame while they were made', hitch.toFixed(1), 'ms');
  ok('the ward can be heard', await g.until(`${A}.stats.loops.includes('air')`, 4000) && !await ev(`${A}.music.playing`)); const heard = await ev(`${A}.stats.heard`); await g.down(1, 76, 760); await g.move(1, 76, 715); await sleep(1500); await g.up(1); ok('so can feet', await ev(`${A}.stats.heard`) > heard);
  const panel = "document.querySelector('#fps').textContent";
  await ev('__ward.settings.setPref("showFps",true);1');
  ok('debug shows a playing loop', await g.until(`/Loops .*real_air/.test(${panel})`, 2000));
  await ev(`${A}.play('far_monitor',{rate: 2, every: 0})`);
  ok('debug names the current sound', await g.until(`/Now .*far_monitor/.test(${panel})`, 1500));
  ok('short sounds stay in recent history', await g.until(`/Last .*far_monitor/.test(${panel})`, 3000));
  await ev('__ward.settings.setPref("showFps",false);1');
  ok('debug can be hidden', await ev("document.querySelector('#fps').hidden"));
  const silent = await ev(`(()=>{const h=${A}.stats.heard;${G}.skills.gain('mending',200);return ${A}.stats.heard===h})()`); ok('a level in reality makes no sound', silent);
  await ev(`void ${G}.episode.call('magic',{warn:3})`); await sleep(2300); const s = await ev(`({...${A}.stats,u:__ward.twin.unease})`); ok('before the change the real room thins out', s.u > 0.3 && s.real < 0.6, s.real);
  ok('then the other world has its own air', await g.until(`__ward.twin.world==='magic'&&!__ward.twin.switching`, 9000) && await g.until(`${A}.stats.magic===1&&${A}.stats.loops.includes('magic')`, 3000)); ok('and music', await g.until(`${A}.music.playing&&${A}.music.notes>0`, 6000));
  await ev(`${G}.fight.mobs.list.forEach(m=>{m.aware=1;m.state='chase'})`); ok('which rises in a fight', await g.until(`${A}.music.heat>0.3`, 12000), await ev(`${A}.music.heat`));
  const many = await ev(`(()=>{for(let i=0;i<60;i++)${A}.play(['hit_heavy','mouse_hurt','wood_break','fire_hit','clay_break','ice_hit','king_strike','rat_hurt','glass_break','metal_break','heal_swirl'][i%11],{every:0,most:9});return ${A}.stats})()`); ok('never more than twenty at once', many.live <= 20 && many.live > 10, many.live);
  const cost = await ev(`(()=>{const t=performance.now();for(let i=0;i<600;i++)${A}.update(1/60);return (performance.now()-t)/600})()`); ok('under 1 ms a frame', cost < 1, cost.toFixed(3) + ' ms');
  // everything at once through the real buses, rendered offline
  const mix = await ev(`(async()=>{const {audio}=await import('./js/audio/index.js');const c=new OfflineAudioContext(1,44100*4,44100),b=audio.core.build(c),L=['switch_magic','hit_heavy','fire_hit','ground_slam','king_shift','king_notice','hurt','beaten','wood_break','metal_break','down','level','magic_air','i_drum','i_bass','real_air'];for(let r=0;r<4;r++)for(const n of L){const s=c.createBufferSource();const d=audio.bank.get(n);if(!d)continue;s.buffer=d;s.connect(n[1]==='_'?b.music:b.fx);s.start(r*.6)}const d=(await c.startRendering()).getChannelData(0);let p=0;for(const v of d)p=Math.max(p,Math.abs(v));return p})()`); ok('the worst imaginable mix does not clip', mix > 0.3 && mix < 0.99, mix);
  await ev(`${A}.duck(true)`); await sleep(500); ok('speech makes room for itself', await ev(`${A}.core.bus.duck.gain.value`) < 0.45); await ev(`${A}.duck(false)`);
  await ev(`(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'))})()`); ok('a hidden page is silent', await g.until(`${A}.ctx.state!=='running'`, 2000)); await ev(`(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))})()`); ok('and comes back', await g.until(`${A}.running`, 3000));
  await ev(`(()=>{const i=document.querySelector('#v_music');i.value=0;i.dispatchEvent(new Event('input'))})()`); await sleep(300); ok('the slider turns music off, and it is kept', await ev(`${A}.core.bus.music.gain.value`) < 0.02 && await ev(`JSON.parse(localStorage.getItem('ward.sound')).music===0`)); await ev(`${A}.reset()`); await g.end();
}

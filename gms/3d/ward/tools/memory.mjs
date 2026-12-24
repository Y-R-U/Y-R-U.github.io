// node tools/memory.mjs [port] [trips] [npc]    What the graphics card is asked to hold: per place and world, the most while changing places, and whether ten trips leave anything behind.
// Counted at the WebGL calls: textures with their levels, buffers, what is drawn into. The screen itself (three copies with antialiasing) comes on top.
import { openPage, sleep } from './lib_cdp.mjs';
const [port = '9244', trips = '10', npc = 'on'] = process.argv.slice(2), p = await openPage(+port, { w: 384, h: 692, dpr: 2.8125 }), MB = b => (b / 1048576).toFixed(1); let bad = 0;
const ok = (n, c, i = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, i); };
await p.before(`(()=>{const P=WebGL2RenderingContext.prototype,size=new Map(),bound={},M=window.__mem={tex:0,buf:0,rb:0,most:0,n:{tex:0,buf:0,rb:0,prog:0}},kind=new Map();
const G=WebGL2RenderingContext,B={[G.RGBA8]:4,[G.SRGB8_ALPHA8]:4,[G.RGBA16F]:8,[G.RGBA32F]:16,[G.R8]:1,[G.RG8]:2,[G.R16F]:2,[G.RG16F]:4,[G.R32F]:4,[G.RG32F]:8,[G.DEPTH_COMPONENT16]:2,[G.DEPTH_COMPONENT24]:4,[G.DEPTH_COMPONENT32F]:4,[G.DEPTH24_STENCIL8]:4,[G.R11F_G11F_B10F]:4,[G.RGBA]:4,[G.RED]:1,[G.DEPTH_COMPONENT]:4,[G.RGB8]:4,[G.R8UI]:1,[G.R32UI]:4,[G.RGBA32UI]:16,[G.RGBA16UI]:8};
const set=(k,o,b)=>{if(!o)return;const w=size.get(o)||0;size.set(o,b);M[k]+=b-w;const all=M.tex+M.buf+M.rb;if(all>M.most)M.most=all};const drop=(k,o)=>{if(o&&size.has(o)){M[k]-=size.get(o);size.delete(o)}};
const wrap=(n,f)=>{const a=P[n];P[n]=function(...x){const r=a.apply(this,x);f(r,...x);return r}};const face=t=>t>=G.TEXTURE_CUBE_MAP_POSITIVE_X&&t<=G.TEXTURE_CUBE_MAP_NEGATIVE_Z?G.TEXTURE_CUBE_MAP:t;
wrap('bindTexture',(r,t,o)=>{bound[t]=o});wrap('bindBuffer',(r,t,o)=>{bound[t]=o});wrap('bindRenderbuffer',(r,t,o)=>{bound.rb=o});
const lev=(w,h,d,l)=>{let s=0;for(let i=0;i<l;i++)s+=Math.max(1,w>>i)*Math.max(1,h>>i)*d;return s};
wrap('texStorage2D',(r,t,l,f,w,h)=>set('tex',bound[t],lev(w,h,t===G.TEXTURE_CUBE_MAP?6:1,l)*(B[f]||4)));wrap('texStorage3D',(r,t,l,f,w,h,d)=>set('tex',bound[t],lev(w,h,d,l)*(B[f]||4)));
wrap('texImage2D',(r,t,l,f,...a)=>{if(l)return;let w,h;if(a.length>=5){[w,h]=a}else{const s=a[2];w=s?.width||0;h=s?.height||0}set('tex',bound[face(t)],w*h*(B[f]||4)*(t===face(t)?1:6))});wrap('texImage3D',(r,t,l,f,w,h,d)=>{if(!l)set('tex',bound[t],w*h*d*(B[f]||4))});
wrap('bufferData',(r,t,d)=>set('buf',bound[t],typeof d==='number'?d:d?.byteLength||0));wrap('renderbufferStorage',(r,t,f,w,h)=>set('rb',bound.rb,w*h*(B[f]||4)));wrap('renderbufferStorageMultisample',(r,t,s,f,w,h)=>set('rb',bound.rb,w*h*s*(B[f]||4)));
wrap('deleteTexture',(r,o)=>drop('tex',o));wrap('deleteBuffer',(r,o)=>drop('buf',o));wrap('deleteRenderbuffer',(r,o)=>drop('rb',o));
for(const [c,d,k] of [['createTexture','deleteTexture','tex'],['createBuffer','deleteBuffer','buf'],['createRenderbuffer','deleteRenderbuffer','rb'],['createProgram','deleteProgram','prog']]){wrap(c,()=>{M.n[k]++});wrap(d,(r,o)=>{if(o)M.n[k]--})}
__mem.big=()=>[...size].filter(([,b])=>b>2e6).map(([o,b])=>[o.constructor.name.slice(5),+(b/1048576).toFixed(1)]).sort((a,b)=>b[1]-a[1]).slice(0,16).map(x=>x.join(' ')).join(', ')})()`);
const mem = async () => JSON.parse(await p.ev('JSON.stringify(__mem)')), all = m => m.tex + m.buf + m.rb, say = (n, m) => console.log(`${n.padEnd(16)} ${MB(all(m)).padStart(6)} MB   textures ${MB(m.tex)} (${m.n.tex})  shapes ${MB(m.buf)} (${m.n.buf})  targets ${MB(m.rb)}  programs ${m.n.prog}`);
await p.go(`index.html?story=off&fresh=1${npc === 'on' ? '' : '&npc=' + npc}`); await p.until('window.__ready', 60000); await p.ev('__ward.game.episode.auto=false;1');
const go = async to => { await p.ev(`__mem.most=0;__ward.go('${to}','start').then(()=>1)`); await p.until('window.__ready', 60000); await sleep(400); }, base = {};
for (const pl of ['ward', 'home', 'bush', 'park', 'station', 'unit']) {
  if (pl !== 'ward') await go(pl); const m = await mem(); base[pl] = m; say(pl + ' real', m); if (pl !== 'ward') console.log(' '.repeat(16), `most on the way here ${MB(m.most)} MB`);
  if (await p.ev(`__ward.twin.open&&__ward.twin.switchWorld('magic').then(()=>true)`)) { await p.ev(`__ward.setView('third')`); await sleep(900); say(pl + ' magic', await mem()); await p.ev(`__ward.setView('first');__ward.twin.switchWorld('real').then(()=>1)`); } console.log(' '.repeat(16), await p.ev('__mem.big()'));
}
await go('ward'); await go('home'); await go('bush'); await go('park'); await go('station'); await go('unit'); const at = {}, log = { ward: [], home: [], bush: [], park: [], station: [], unit: [] }; for (let i = 0; i < +trips; i++) { const to = ['ward', 'home', 'bush', 'park', 'station', 'unit'][i % 6]; await go(to); const m = await mem(); (at[to] ||= m); log[to].push(m); }
for (const k in log) if (log[k].length > 1) { const a = log[k][0], b = log[k].at(-1); ok(`${k}: nothing is left behind after ${log[k].length} visits`, Math.abs(all(a) - all(b)) < 2e5 && ['tex', 'buf', 'rb'].every(q => a.n[q] === b.n[q]) && b.n.prog <= a.n.prog + 2, `${MB(all(a))} -> ${MB(all(b))} MB, ${JSON.stringify(a.n)} -> ${JSON.stringify(b.n)}`); }
ok('no errors', !p.log.length, p.log.slice(0, 3).join('\n')); console.log(bad ? bad + ' FAILED' : 'ALL PASSED'); await p.close(); process.exit(bad ? 1 : 0);

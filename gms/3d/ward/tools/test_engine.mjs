// node tools/test_engine.mjs [cdpPort] [outDir] [query] [portrait|landscape|layout|keys|soak]  -
// Run parts in parallel only on separate Chromes: a tab in the background gets no frames.
// drives the real page with CDP touch events.
import fs from 'node:fs';
const [port = '9243', out = process.env.TMPDIR || '/tmp', query = '', part = 'all'] = process.argv.slice(2), want = p => part === 'all' || part === p;
const base = `http://127.0.0.1:${process.env.PORT || 8815}/gms/3d/ward/`;
const t = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const wait = new Map(), problems = [];
ws.onmessage = e => { const m = JSON.parse(e.data);
  if (m.id) { wait.get(m.id)?.(m); wait.delete(m.id); }
  else if (m.method === 'Runtime.exceptionThrown') problems.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
  else if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) problems.push(m.params.args.map(a => a.value ?? a.description).join(' ')); };
const send = (method, params = {}) => new Promise(r => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const ev = async e => { const r = (await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true, userGesture: false })).result; if (r.exceptionDetails) throw new Error(e + ' -> ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (name, c, info = '') => { if (!c) fails++; console.log(c ? 'ok  ' : 'FAIL', name, info); };
const near = (a, b, e) => Math.abs(a - b) <= e;

let W = 0, H = 0; const DPR = 2.8125;     // the user's S22 Ultra: 384x824, 692 high with the browser bar
const size = async (w, h) => { W = w; H = h; await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: DPR, mobile: true, screenOrientation: w > h ? { type: 'landscapePrimary', angle: 90 } : { type: 'portraitPrimary', angle: 0 } }); await sleep(350); };
// never by way of about:blank: after that Chrome's touch emulation reaches no page at all, not even an empty one
const load = async q => { await ev('window.__ready=window.__old=true').catch(() => 0); await send('Page.navigate', { url: base + '?' + q }); const t0 = Date.now(); while (Date.now() - t0 < 40000) { if (await ev('window.__ready===true&&!window.__old').catch(() => false)) { await sleep(900); return true; } await sleep(150); } return false; };
// JPEG: Node drops the connection when a full-resolution PNG gets too large
const shot = async n => { const s = await send('Page.captureScreenshot', { format: 'jpeg', quality: 88 }); fs.writeFileSync(`${out}/${n}.jpg`, Buffer.from(s.result.data, 'base64')); };
// fingers: {id: [x, y]}; touch(type) always sends every finger still down
const F = {};
const touch = (type, pts = F) => send('Input.dispatchTouchEvent', { type, touchPoints: Object.entries(pts).map(([i, p]) => ({ id: +i, x: p[0], y: p[1], radiusX: 5, radiusY: 5, force: 1 })) });
const down = (i, x, y) => { F[i] = [x, y]; return touch('touchStart'); };
const up = i => { const p = F[i]; delete F[i]; return p ? touch('touchEnd', { [i]: p }) : null; };   // Chrome lifts the points that are listed
const cancel = async () => { for (const k in F) delete F[k]; await touch('touchCancel'); };
const glide = async (moves, steps = 10, ms = 16) => { const a = {}; for (const i in moves) a[i] = [...F[i]]; for (let k = 1; k <= steps; k++) { for (const i in moves) F[i] = [a[i][0] + moves[i][0] * k / steps, a[i][1] + moves[i][1] * k / steps]; await touch('touchMove'); await sleep(ms); } };
const S = () => ev(`(()=>{const w=__ward,p=w.player.pos;return {x:p.x,z:p.z,yaw:w.rig.yaw,pitch:w.rig.pitch,tilt:w.rig.tilt,zoom:w.rig.zoom,view:w.rig.view,blend:w.rig.blend,sp:w.player.speed,auto:w.player.autorun,depth:w.world.depth(p.x,p.z),d:w.input.debug(),scroll:scrollX+scrollY,vv:visualViewport.scale}})()`);
const center = sel => ev(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)return null;const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2,r.width,r.height]})()`);
const tap = async (sel, i = 9) => { const c = await center(sel); await down(i, c[0], c[1]); await sleep(40); await up(i); await sleep(80); };
const reset = v => ev(`__ward.player.autorun&&__ward.act('autorun'),__ward.pose({x:0.6,z:3.2,yaw:0,pitch:0,tilt:0,zoom:.48,view:'${v}'})`);

for (const m of ['Runtime', 'Page', 'Network']) await send(m + '.enable');
await send('Network.setCacheDisabled', { cacheDisabled: true });
await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
await send('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (Linux; Android 14; SM-S908B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36' });
await size(384, 692);
ok('page boots', await load(query));
await load(query + (query ? '&' : '') + 'fresh=1'); await load(query);

for (const [name, w, h] of [['portrait', 384, 692], ['landscape', 824, 330]]) {
  if (!want(name)) continue;
  console.log('--', name); await size(w, h);
  const L = [w * 0.17, h * (w > h ? 0.8 : 0.9)], R = [w * 0.72, h * 0.55]; let a, b;
  ok('canvas fills the screen after live rotation', await ev(`(()=>{const c=document.querySelector('#c');return innerWidth===${w}&&innerHeight===${h}&&c.clientWidth===${w}&&c.clientHeight===${h}&&Math.abs(__ward.camera.aspect-${w / h})<.01&&Math.abs(c.width/c.height-${w / h})<.02})()`));
  ok('targets >= 48px and on screen', await ev(`[...document.querySelectorAll('.hb')].every(b=>{const r=b.getBoundingClientRect();return r.width>=48&&r.height>=48&&r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight})`));
  ok('clear of the debug bubble', await ev(`[...document.querySelectorAll('.hb,#fps')].every(b=>{const r=b.getBoundingClientRect(),t=innerHeight*.34;return r.width===0||r.left>=48||r.right<=4||r.bottom<=t||r.top>=t+44})`));

  await reset('first'); a = await S();
  await down(1, ...L); await glide({ 1: [0, -52] }); await sleep(400); b = await S();
  ok('stick walks forward', b.z < a.z - 0.3 && near(b.x, a.x, 0.05) && b.yaw === a.yaw, (a.z - b.z).toFixed(2) + ' m');
  const full = b.sp; await glide({ 1: [0, 30] }, 4); await sleep(350); b = await S(); ok('stick is analogue', b.sp > 0.1 && b.sp < full * 0.6, `${full.toFixed(2)} -> ${b.sp.toFixed(2)} m/s`);
  a = await S(); await down(2, ...R); await glide({ 2: [60, -20] }); b = await S();
  ok('two fingers: walk + look', b.yaw < a.yaw - 0.1 && b.pitch > a.pitch && b.sp > 0.1);
  await up(2); await up(1); await sleep(350); b = await S(); ok('release stops', b.sp < 0.02 && b.d.roles.length === 0);

  await reset('third'); await sleep(750);
  await tap('#bSprint'); b = await S();
  ok('run alone stays still', !b.auto && b.sp < 0.02 && await ev("document.querySelector('#bSprint').getAttribute('aria-pressed')==='true'"));
  await down(1, ...L); await glide({ 1: [0, -60] }); await sleep(300); b = await S();
  ok('stick runs', b.sp > 3.8 && !b.auto, b.sp.toFixed(2));
  await shot('run_' + name);
  await tap('#bSprint', 5); await sleep(230); b = await S();
  ok('switch to walking with stick held', b.sp > 1.6 && b.sp < 2.1, b.sp.toFixed(2));
  await up(1); await reset('first');
  await tap('#bRun'); await tap('#bSprint'); await sleep(300); b = await S();
  ok('auto-move runs', b.auto && b.sp > 3.8, b.sp.toFixed(2));
  await tap('#bSprint'); await sleep(250); b = await S();
  ok('auto-move still walks', b.auto && b.sp > 1.6 && b.sp < 2.1, b.sp.toFixed(2));
  await reset('first');
  await tap('#bRun'); await sleep(300); b = await S(); ok('auto-run on', b.auto && b.sp > 1 && await ev(`document.querySelector('#bRun').getAttribute('aria-pressed')==='true'`));
  await down(1, ...L); await glide({ 1: [0, 50] }); await sleep(200); a = await S(); await sleep(150); b = await S(); ok('stick overrides auto-run direction', b.z > a.z + 0.1);
  await tap('#bRun', 5); b = await S(); ok('button works while the stick is held', !b.auto); await up(1);

  await reset('first'); await tap('#bView'); await sleep(1000); b = await S(); ok('view button -> third', b.view === 'third' && b.blend === 1);
  a = await S(); await down(1, w * 0.62, h * 0.35); await down(2, w * 0.8, h * 0.35); await glide({ 1: [-40, 0], 2: [40, 0] }); await sleep(50); b = await S();
  ok('pinch out zooms in, no orbit, no walk', b.zoom < a.zoom - 0.05 && near(b.yaw, a.yaw, 1e-6) && near(b.tilt, a.tilt, 1e-6) && near(b.z, a.z, 1e-6), `${a.zoom.toFixed(2)} -> ${b.zoom.toFixed(2)}`);
  await up(1); a = await S(); await glide({ 2: [6, 5] }, 3); b = await S(); ok('lifting one finger does not jerk', near(a.yaw, b.yaw, 1e-6)); await up(2);
  a = await S(); await down(1, ...L); await down(2, ...R); await glide({ 1: [25, -20], 2: [-30, 20] }); b = await S();
  ok('pinch with one finger on each side', b.zoom > a.zoom + 0.03 && near(b.yaw, a.yaw, 1e-6) && near(b.x, a.x, 1e-6) && near(b.z, a.z, 1e-6), `${a.zoom.toFixed(2)} -> ${b.zoom.toFixed(2)}`); await up(1); await up(2);
  await reset('third'); a = await S(); await down(1, ...L); await down(2, ...R); await glide({ 1: [0, -50], 2: [50, 0] }); await sleep(250); b = await S();
  ok('move+look started together is not a pinch', b.zoom === a.zoom && b.yaw < a.yaw - 0.05 && Math.hypot(b.x - a.x, b.z - a.z) > 0.1); await up(1); await up(2);
  await reset('third'); await down(1, ...L); await glide({ 1: [0, -50] }); await sleep(350); a = await S();
  await down(2, w * 0.65, h * 0.4); await down(3, w * 0.85, h * 0.4); await glide({ 2: [-25, 0], 3: [25, 0] }, 12); b = await S();
  ok('three fingers: pinch while walking', b.zoom < a.zoom - 0.03 && near(b.yaw, a.yaw, 1e-6) && b.sp > 1 && b.d.roles.join() === 'stick,pinch,pinch', b.d.roles.join());
  await cancel(); await sleep(350); b = await S(); ok('pointercancel releases all', b.d.roles.length === 0 && b.sp < 0.02);
  await down(1, ...L); await glide({ 1: [0, -50] }); await ev(`window.dispatchEvent(new Event('blur'))`); await sleep(400); b = await S(); ok('blur releases a held stick', b.sp < 0.02 && !b.d.roles.length); await up(1);
  ok('no scroll or page zoom', b.scroll === 0 && b.vv === 1);
  await reset('third'); await down(1, ...L); await glide({ 1: [0, -50] }); await size(h, w); await sleep(300); a = await S(); await cancel(); await sleep(300); b = await S();
  ok('rotation mid-walk leaves nothing stuck', b.sp < 0.02 && !b.d.roles.length && b.view === 'third'); await size(w, h);

  // settings panel by touch
  await reset('third'); await tap('#bCog'); let p = await ev(`(()=>{const r=document.querySelector('#panel').getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]})()`);
  ok('panel fits and leaves the room visible', p[0] >= 0 && p[1] >= 0 && p[2] <= w && p[3] <= h && (p[2] - p[0]) * (p[3] - p[1]) < w * h * 0.6, p.map(Math.round).join()); await shot(`panel_${name}`);
  const into = async sel => { await ev(`document.querySelector(${JSON.stringify(sel)}).scrollIntoView({block:'center'})`); await sleep(60); };
  const choose = async (k, v) => { const s = `[data-key=${k}] [data-v="${v}"]`; await into(s); await tap(s); await sleep(120); return ev(`document.querySelector('${s}').getAttribute('aria-pressed')==='true'`); };
  const top = await ev(`document.querySelector('#panel').scrollTop=0`); const px = (p[0] + p[2]) / 2; await down(1, px, p[3] - 30); await glide({ 1: [0, -120] }, 12); await up(1); await sleep(200);
  ok('panel scrolls by touch, game does not react', await ev(`document.querySelector('#panel').scrollTop>40`) && (await S()).d.roles.length === 0);
  const px0 = await ev('__ward.stats().width');
  ok('low preset lowers the resolution', await choose('preset', 'low') && await ev('__ward.stats().width') < px0, `${px0} -> ${await ev('__ward.stats().width')}`);
  ok('reload note appears', !await ev(`document.querySelector('#reloadRow').hidden`));
  ok('high preset', await choose('preset', 'high') && near(await ev('__ward.renderer.getPixelRatio()'), 2, 0.01));
  await into('#r_scale'); let c = await center('#r_scale'); await down(1, c[0] - c[2] * 0.1, c[1]); await glide({ 1: [c[2] * 0.7, 0] }, 14); await up(1); await sleep(200);
  ok('resolution slider reaches native, preset is custom', near(await ev('__ward.renderer.getPixelRatio()'), DPR, 0.03) && await ev(`__ward.settings.raw.preset`) === 'custom', String(await ev(`[__ward.stats().width,__ward.stats().height].join('x')`)));
  for (const [k, vs] of [['shadows', ['off', 'low', 'high']], ['reflections', ['false', 'true']], ['ao', ['false', 'true']], ['bloom', ['false', 'true']]]) {
    if (!await ev(`!!document.querySelector('[data-key=${k}]')`)) { console.log('    (no', k, 'control: not supported by lighting)'); continue; }
    const seen = []; for (const v of vs) { await choose(k, v); seen.push(await ev(`(()=>{const w=__ward;w.pose({x:.6,z:2,yaw:.5,pitch:-.25,view:'first'});const g=w.renderer.getContext(),c=w.renderer.domElement,b=new Uint8Array(c.width*c.height*4);w.draw();g.readPixels(0,0,c.width,c.height,g.RGBA,g.UNSIGNED_BYTE,b);let h=0;for(let i=0;i<b.length;i+=52)h+=b[i];return h})()`)); }
    ok(`${k} changes the picture`, new Set(seen).size === vs.length, seen.join(' '));
  }
  await choose('fps', '30'); await sleep(1300); let f = await ev('__ward.stats().fps'); ok('30 fps limit', near(f, 30, 2.5), f.toFixed(1));
  await choose('fps', '60'); await choose('showFps', 'true'); await sleep(1200); ok('fps overlay', /fps[\s\S]*draws[\s\S]*tris[\s\S]*×/.test(await ev(`document.querySelector('#fps').textContent`)), JSON.stringify(await ev(`document.querySelector('#fps').textContent`)));
  await tap('#bClose'); await shot(`fps_${name}`);
  await load(query); ok('settings persist', await ev(`(()=>{const s=__ward.settings;return s.raw.preset==='custom'&&s.raw.scale===1&&s.raw.showFps&&!document.querySelector('#fps').hidden&&Math.abs(__ward.renderer.getPixelRatio()-${DPR})<.03})()`));
  await tap('#bCog'); await into('#bReset'); await tap('#bReset'); await sleep(400); ok('reset', await ev(`__ward.settings.raw.preset==='auto'&&!__ward.settings.raw.showFps&&document.querySelector('#fps').hidden`)); await tap('#bClose');
  // Headless Chrome refuses fullscreen, so check the request itself: right element, inside a live user gesture.
  await ev(`(()=>{const h=document.documentElement;window.FS=[];h.requestFullscreen=function(){FS.push(this===h&&navigator.userActivation.isActive);return Promise.resolve()}})()`);
  await tap('#bFull'); await sleep(500); ok('fullscreen asks for the root element inside the gesture', await ev(`FS.length===1&&FS[0]`));
}

if (want('layout')) {
console.log('-- layout at other sizes');
for (const [w, h] of [[384, 824], [824, 384], [320, 568], [568, 320], [1280, 800]]) {
  await size(w, h); await tap('#bCog');
  ok(`${w}x${h}`, await ev(`(()=>{const f=(e,m)=>{const r=e.getBoundingClientRect();return r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&r.width>=m},bs=[...document.querySelectorAll('.hb')],p=document.querySelector('#panel');const hit=(a,b)=>{a=a.getBoundingClientRect();b=b.getBoundingClientRect();return a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom};return innerWidth===${w}&&bs.every(b=>f(b,48))&&!bs.some((a,i)=>bs.some((b,j)=>j>i&&hit(a,b)))&&!hit(bs[0],document.querySelector('#stick'))&&!p.hidden&&f(p,200)&&p.scrollWidth<=p.clientWidth})()`));
  await tap('#bClose');
}
}
if (want('keys')) {
console.log('-- desktop keys');
const key = (type, code) => send('Input.dispatchKeyEvent', { type, code, key: code });
await reset('first'); let a = await S(); await key('keyDown', 'KeyW'); await sleep(500); let b = await S(); const walk = b.sp; await key('keyDown', 'ShiftLeft'); await sleep(350); b = await S(); await key('keyUp', 'KeyW'); await key('keyUp', 'ShiftLeft');
ok('W walks, Shift runs', walk > 1.5 && b.sp > walk * 1.3, `${walk.toFixed(2)} / ${b.sp.toFixed(2)}`);
await key('keyDown', 'KeyV'); await sleep(900); await send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: W / 2, y: H / 2, deltaX: 0, deltaY: 300 }); await sleep(80); b = await S(); ok('V view, wheel zoom', b.view === 'third' && b.zoom > 0.5);
await key('keyDown', 'KeyR'); await sleep(50); ok('R auto-run', (await S()).auto);

}
if (want('soak')) {
console.log('-- collision soak');
const soak = `(()=>{const w=__ward,W=w.world;let worst=-9,out=0,dist=0,seed=7;const R=()=>(seed=(seed*16807)%2147483647)/2147483647;w.player.autorun=false;w.pose({x:.6,z:3.2,view:'first'});const cells=new Set();
for(let i=0;i<60000;i++){if(i%45===0){w._m={x:R()*2-1,y:R()*2-1,active:true,run:R()>.4};w._y=R()*6.28}const p=w.player.pos,x=p.x,z=p.z;const dt=[.0083,.0167,.05,.1][i>>8&3];const s=Math.sin(w._y),c=Math.cos(w._y),v=w._m.run?4.1:1.9;W.move(p,(w._m.x*c-w._m.y*s)*v*dt,(-w._m.x*s-w._m.y*c)*v*dt);const d=W.depth(p.x,p.z);worst=Math.max(worst,d);if(d>1e-4)out++;dist+=Math.hypot(p.x-x,p.z-z);cells.add(Math.round(p.x*4)+','+Math.round(p.z*4))}return {worst,out,dist:Math.round(dist),cells:cells.size}})()`;
let r = await ev(soak); ok('60k random steps never overlap', r.out === 0, JSON.stringify(r));
await ev('__ward.world.enabled=false'); r = await ev(soak); await ev('__ward.world.enabled=true'); ok('the same check fails with collision off', r.out > 0, JSON.stringify(r));
const live = await ev(`(async()=>{const w=__ward;w.pose({x:.6,z:3.2,view:'third'});w.player.autorun=true;let worst=-9,n=0;for(let i=0;i<4000;i++){if(i%50===0)w.rig.yaw+=(Math.random()-.5)*4;w.step([.0167,.1][i>>7&1]);worst=Math.max(worst,w.world.depth(w.player.pos.x,w.player.pos.z));n++}w.player.autorun=false;return {worst,n}})()`);
ok('auto-run through the real player update', live.worst < 1e-4, JSON.stringify(live));
const flood = await ev(`(()=>{const W=__ward.world,s=.05,q=[[12,64]],seen=new Set(['12,64']);let free=0;while(q.length){const [i,j]=q.pop();for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const k=(i+a)+','+(j+b);if(!seen.has(k)&&W.free((i+a)*s,(j+b)*s)){seen.add(k);q.push([i+a,j+b])}}}const near=(x,z)=>{for(const k of seen){const [i,j]=k.split(',');if(Math.hypot(i*s-x,j*s-z)<.35)return true}return false};let all=0;for(let i=-88;i<=88;i++)for(let j=-92;j<=92;j++)if(W.free(i*s,j*s))all++;return {reach:seen.size,all,betweenBedsW:near(-3.2,-.65),betweenBedsE:near(3.2,-.65),window:near(0,-3.9),door:near(.9,4.2),ensuite:near(-3,4.2),sink:near(-1.35,3.7)}})()`);
console.log('reachability', JSON.stringify(flood));
}
console.log('stats', JSON.stringify(await ev('__ward.stats()')));
console.log('console problems:', problems.length ? [...new Set(problems)].join('\n  ') : 'none');
console.log(fails ? `${fails} FAILED` : 'ALL PASSED');
await fetch(`http://127.0.0.1:${port}/json/close/${t.id}`); process.exit(fails ? 1 : 0);

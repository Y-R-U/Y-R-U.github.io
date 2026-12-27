// PORT=8838 node tools/zone_pictures.mjs PORT OUT [ward,home,...]   Every place as one finds it on arriving, in both worlds, twice (`again`: after having been away), with everything held still. DIR=ward/_base: another copy next to this one.
// ... PORT OUT diff OTHER   how far two such folders differ, per picture: the share of pixels off by more than 8 of 255, and the mean.
import fs from 'node:fs';
import { openPage, sleep } from './lib_cdp.mjs';
const [port, out, what = 'ward,home,bush,park,road,station,unit', other] = process.argv.slice(2), p = await openPage(+port, { dpr: 1.5 });
if (what === 'diff') {
  await p.go('css/ward.css'); await sleep(200);
  for (const f of fs.readdirSync(out).filter(f => f.endsWith('.png') && fs.existsSync(`${other}/${f}`))) { const u = d => 'data:image/png;base64,' + fs.readFileSync(`${d}/${f}`).toString('base64');
    console.log(f.padEnd(26), await p.ev(`(async()=>{const g=async u=>{const i=new Image();i.src=u;await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d');x.drawImage(i,0,0);return x.getImageData(0,0,c.width,c.height).data};const a=await g('${u(out)}'),b=await g('${u(other)}');let n=0,s=0;for(let i=0;i<a.length;i+=4){const d=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]));s+=d;if(d>8)n++}return (n/a.length*400).toFixed(2)+' %  mean '+(s/a.length*4).toFixed(3)})()`)); }
  await p.close(); process.exit();
}
fs.mkdirSync(out, { recursive: true }); const list = what.split(',');
await p.go(`index.html?story=off&fresh=1&npc=${process.env.NPC || 'off'}&place=${list[0] === 'home' ? 'ward' : 'home'}`); await p.until('window.__ready', 90000);
await p.ev(`(()=>{const R=__ward.renderer;R.setPixelRatio(1);R.setPixelRatio=()=>{};__ward.game.thin.enabled=false;__ward.game.episode.auto=false;if(__ward.kept)__ward.kept.limit=${process.env.KEEP || 300}})()`);
const still = async name => { await p.ev('__ward.input.addLook(.01,0)'); await sleep(120); await p.ev(`(()=>{const W=__ward;window.__raf=window.__raf||window.requestAnimationFrame;window.requestAnimationFrame=()=>0})()`); await sleep(120); await p.ev(`(async()=>{const W=__ward,{T}=await import(new URL('js/twin/look.js',location.href).href);const clock=async()=>{for(const [f,k] of [['places/light','pTime'],['places/bush','bTime']]){const {U}=await import(new URL('js/'+f+'/shading.js',location.href).href);U[k].value=100}};await clock();{W.twin.settle();W.lighting.finishLight?.();T.twTime.value=100;W.pose({yaw:W.stage.place.spawns.start.yaw??0,pitch:0,x:W.stage.place.spawns.start.x,z:W.stage.place.spawns.start.z});T.twTime.value=100;W.lighting.update(0,W.camera,true);await clock();T.twTime.value=100;W.pose({})}document.querySelector('#hud').style.visibility='hidden'})()`); await p.shot(`${out}/${name}.png`); await p.ev(`document.querySelector('#hud').style.visibility='';window.requestAnimationFrame=__raf;dispatchEvent(new Event('pageshow'));1`); await sleep(100); };
for (const n of ['first', 'again']) for (const id of list) {
  await p.ev(`window.__went=0;__ward.go('${id}','start').then(()=>{__went=1});0`); await p.until('window.__went&&window.__ready', 90000); await sleep(1200); await still(`${id}-real-${n}`);
  if (await p.ev(`__ward.twin.open&&!__ward.twin.never&&__ward.twin.switchWorld('magic').then(()=>true)`)) { await sleep(400); await still(`${id}-magic-${n}`); await p.ev(`__ward.twin.switchWorld('real').then(()=>1)`); }
}
if (p.log.length) console.log(p.log.slice(0, 5).join('\n')); await p.close(); process.exit();

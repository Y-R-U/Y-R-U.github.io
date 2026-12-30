// node tools/start_pictures.mjs [port] [place,...]    Takes the pictures the game opens with, from the game itself, always of reality:
//   assets/start/<place>-p.webp (upright), <place>-l.webp (on its side), and very small ones that go into index.html, between the PICTURES marks.
// Run it again whenever a place has changed its looks. Chrome must run with --use-angle=metal.
import fs from 'node:fs';
import { openPage, sleep } from './lib_cdp.mjs';
const [port = '9244', which = 'ward,home,bush,park,station,unit,road,site,docks'] = process.argv.slice(2), root = new URL('..', import.meta.url).pathname;
// where the eyes are: a little inside the view a new arrival gets
const VIEW = {
  ward: { p: { x: -0.35, z: 3.5, yaw: 0.16, pitch: -0.05 }, l: { x: -0.35, z: 3.6, yaw: 0.12, pitch: -0.06 } },
  home: { p: { x: -1.2, z: -2.0, yaw: 0.95, pitch: -0.08 }, l: { x: -0.9, z: -2.0, yaw: 1.0, pitch: -0.08 } },
  park: { p: { x: 1.2, z: 21.6, yaw: 0.10, pitch: 0.0 }, l: { x: 1.6, z: 22.0, yaw: 0.10, pitch: 0.0 } },
  road: { p: { x: -29.8, z: -0.3, yaw: -1.36, pitch: -0.05 }, l: { x: -29.8, z: -0.3, yaw: -1.32, pitch: -0.05 } },
  docks: { p: { x: 0, z: 8, yaw: -0.22, pitch: 0.08 }, l: { x: -2, z: 8, yaw: -0.38, pitch: 0.06 } },
  site: { p: { x: -6.7, z: -14.2, yaw: -1.3, pitch: 0.0 }, l: { x: -6.9, z: -13.6, yaw: -1.25, pitch: 0.0 } },
  station: { p: { x: 5.2, z: 3.85, yaw: 1.57, pitch: -0.05 }, l: { x: 5.2, z: 3.75, yaw: 1.62, pitch: -0.06 } },
  unit: { p: { x: -0.7, z: -5.3, yaw: 3.0, pitch: -0.06 }, l: { x: 0.9, z: -1.75, yaw: 1.2, pitch: -0.08 } },
  bush: { p: { x: -27.4, z: 21.2, yaw: -1.45, pitch: 0.02 }, l: { x: -27.4, z: 21.2, yaw: -1.45, pitch: 0.02 } },
};
const SIZE = { p: [390, 844, 540, 1168], l: [844, 390, 1168, 540] }, tiny = {};
for (const place of which.split(',')) for (const side of ['p', 'l']) {
  const [w, h, W, H] = SIZE[side], p = await openPage(+port, { w, h }); await p.go(`index.html?story=off&fresh=1&npc=mobs&quality=ultra&place=${place}`); if (!await p.until('window.__ready', 90000)) throw new Error(place + ' did not start');
  const out = await p.ev(`(async()=>{const W=__ward;W.game.episode.auto=false;if(W.twin.world!=='real')throw new Error('not reality');W.stage.built.door?.set(false,true);W.pose(${JSON.stringify(VIEW[place][side])});await new Promise(r=>setTimeout(r,900));W.step(0.016);W.draw();const flat=new OffscreenCanvas(W.renderer.domElement.width,W.renderer.domElement.height);{const q=flat.getContext('2d',{alpha:false});q.fillRect(0,0,flat.width,flat.height);q.drawImage(W.renderer.domElement,0,0);}const src=flat;
    const make=async(w,h,blur,q)=>{const c=new OffscreenCanvas(w,h),g=c.getContext('2d',{alpha:false});g.filter=blur?'blur('+blur+'px)':'none';const m=blur*3;g.drawImage(src,-m,-m*h/w,w+2*m,h+2*m*h/w);const b=await c.convertToBlob({type:'image/webp',quality:q});return btoa(String.fromCharCode(...new Uint8Array(await b.arrayBuffer())))};
    return JSON.stringify({big:await (async()=>{let b,q=.62,r=2.2;do{b=await make(${W},${H},r,q);q=Math.max(.2,q-.12);r+=.6}while(b.length>27*1366&&r<14);return b})(),small:await make(${Math.round(W / 24)},${Math.round(H / 24)},0,0.6)})})()`);
  if (out.startsWith('ERR')) throw new Error(out); const { big, small } = JSON.parse(out), file = `${root}assets/start/${place}-${side}.webp`; fs.writeFileSync(file, Buffer.from(big, 'base64')); (tiny[place] ||= {})[side] = small; console.log(file, (fs.statSync(file).size / 1024).toFixed(1) + ' KB, small', small.length, 'letters'); await p.close();
}
const f = root + 'index.html', html = fs.readFileSync(f, 'utf8'), m = /\/\*PICTURES\*\/(.*?)\/\*END\*\//s, had = JSON.parse(html.match(m)[1] || '{}'); fs.writeFileSync(f, html.replace(m, `/*PICTURES*/${JSON.stringify({ ...had, ...tiny })}/*END*/`)); process.exit();

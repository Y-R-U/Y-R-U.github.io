// Pictures of the town on foot. PORT=... node tools/world/walk_look.mjs <CHROME port> <out folder> <WxH> <name:x,z,yaw[,pitch[,third zoom]]> ...      Q=quality HUD=1 WAIT=ms
import { openPage, sleep } from '../lib_cdp.mjs';
import fs from 'node:fs';
const [port, out, size, ...list] = process.argv.slice(2), [w, h] = size.split('x').map(Number); fs.mkdirSync(out, { recursive: true });
const p = await openPage(+port, { w, h, dpr: +(process.env.DPR || 1.5) }); await p.cache(false); await p.go('index.html?place=town&wear=casual&quality=' + (process.env.Q || 'high') + '&fresh=1'); if (!await p.until('window.__ready === true && window.__town', 60000)) console.log('NOT READY');
if (!process.env.HUD) await p.ev("(() => { const s = document.createElement('style'); s.textContent = '#hud { opacity: 0 !important }'; document.head.append(s); })()");
for (const item of list) { const [name, v] = item.split(':'), [x, z, yaw = 0, pitch = 0, zoom] = v.split(',').map(Number);
  const r = await p.ev(`(async () => { const W = __ward; W.setView('${zoom === undefined ? 'first' : 'third'}'); W.pose({ x: ${x}, z: ${z}, yaw: ${yaw}, pitch: ${pitch}${zoom === undefined ? '' : `, zoom: ${zoom}, tilt: ${pitch}`} }); await __town.whole(); for (let i = 0; i < 70; i++) await new Promise(requestAnimationFrame); await new Promise(r => setTimeout(r, ${process.env.WAIT || 100})); const s = W.stats(); return JSON.stringify({ calls: s.calls, tris: s.triangles, tiles: __town.town.live.size, y: +__town.hero.y.toFixed(2), x: +__town.hero.x.toFixed(1), z: +__town.hero.z.toFixed(1), solids: W.world.rects.length }); })()`); await p.shot(`${out}/${name}.jpg`); console.log(name, r); }
for (const l of new Set(p.log)) console.log(l.slice(0, 700)); await p.close(); process.exit(0);

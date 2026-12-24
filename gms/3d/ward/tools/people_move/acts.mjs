// Turning, walking, sitting and lying on dev_people_move.html as picture sequences without a running clock.
//   node tools/people_move/acts.mjs PORT OUT act before,after cam,cam fps from to [WxH] [more]    -> OUT/act_mode_cam_0001.jpg    more: '&set=2&who=priya'
import fs from 'node:fs'; import { openPage } from '../lib_cdp.mjs';
const [port, out, act, ms = 'before,after', cams = 'near', fps = 6, from = 0, to = 6, size = '420x560', more = ''] = process.argv.slice(2), [w, h] = size.split('x').map(Number); fs.mkdirSync(out, { recursive: true });
const p = await openPage(port, { w, h, dpr: 1 }); await p.cache(false); await p.go(`dev_people_move.html?still=1&bare=1&act=${act}${more}`); if (!await p.until('window.__ready', 60000)) console.log('not ready');
if (process.env.EVAL) console.log(await p.ev(process.env.EVAL));
for (const m of ms.split(',')) { await p.ev(`__act('${m}'),0`); let i = 0; for (let t = +from; t <= +to + 1e-6; t += 1 / fps) { await p.ev(`__go(${t}),0`); for (const c of cams.split(',')) { await p.ev(`__cam('${c}'),__frame(),0`); await p.shot(`${out}/${act}_${m}_${c}_${String(i).padStart(4, '0')}.jpg`); } i++; } }
console.log('ms', await p.ev('[__who.after.move.ms,__who.after.move.all]')); console.log(p.log.join('\n').slice(0, 1500)); await p.close(); process.exit();

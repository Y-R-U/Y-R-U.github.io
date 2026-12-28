// Pictures of dev_people_lite.html.   PORT=8838 node tools/people_lite/shots.mjs CDPPORT OUT 'who=nurse&cam=face' [seconds] [WxH] [name]      several queries: separate with a space
import fs from 'node:fs'; import { openPage } from '../lib_cdp.mjs';
const [port, out, qs, sec = '1.5', size = '1000x640', name = ''] = process.argv.slice(2), [w, h] = size.split('x').map(Number); fs.mkdirSync(out, { recursive: true }); const p = await openPage(port, { w, h, dpr: +(process.env.DPR || 1.5) }); await p.cache(false);
for (const q of qs.split(' ')) { await p.go(`dev_people_lite.html?still=1${process.env.BAR ? '' : '&bare=1'}&${q}`); if (!await p.until('window.__ready', 90000)) console.log('NOT READY', await p.ev(`document.querySelector('#wait').textContent`)); console.log(await p.ev(`__go(${sec})`), p.log.slice(0, 5).join('\n').slice(0, 900)); await p.shot(`${out}/${name || q.replace(/[^\w.]+/g, '_')}.jpg`); }
await p.close(); process.exit();

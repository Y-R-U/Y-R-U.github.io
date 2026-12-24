// node tools/spells/sheet.mjs <outDir> <cdpPort> '<json job>' ['<json job>' ...]   jobs run side by side
// job: { out, bg, tool?: true, ...arguments for __fx.sheet or __fx.toolSheet }  or  { out, bg, expr }
import fs from 'node:fs';
import { open } from './cdp.mjs';
const [dir, port, ...jobs] = process.argv.slice(2);
await Promise.all(jobs.map(async j => {
  const { out, bg = 'ward', tool, expr, size = [844, 390], ...a } = JSON.parse(j), p = await open(port, `dev_spells.html?bg=${bg}`, size);
  const r = await p.ev(expr || `__fx.${tool ? 'toolSheet' : 'sheet'}(${JSON.stringify(a)})`);
  if (typeof r === 'string' && r.startsWith('data:')) fs.writeFileSync(`${dir}/${out}.jpg`, Buffer.from(r.split(',')[1], 'base64')); else console.log(out, JSON.stringify(r));
  if (!tool && !expr) console.log(out, JSON.stringify(await p.ev('__peak'))); if (p.errors.length) console.log(out, 'ERRORS', [...new Set(p.errors)].slice(0, 5).join('\n').slice(0, 2500)); await p.close();
}));
process.exit(0);

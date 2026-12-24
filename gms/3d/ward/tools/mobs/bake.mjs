// node tools/mobs/bake.mjs [mouse rat thorn king]   writes js/mobs/data/*.bin
import './three.mjs';
const all = { mouse: './mouse.mjs', rat: './rat.mjs', thorn: './thorn.mjs', king: './king.mjs' }, dir = new URL('../../js/mobs/data', import.meta.url).pathname, want = process.argv.slice(2);
for (const n of want.length ? want : Object.keys(all)) { const t = performance.now(); (await import(all[n]))[n]().save(dir); console.log('  ', Math.round(performance.now() - t), 'ms'); }

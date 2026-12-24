// node tools/story/telly.mjs [port] [out]: after the opening the television in the ward adds one thing, once, and goes blank after it has been read
import fs from 'node:fs'; import { open, sleep } from './lib.mjs';
const [port = '9242', out = '/tmp'] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true }); const g = await open({ port, out, who: 'woman', way: 'portrait', tag: 'telly', dpr: 1 }), { ev, until, tap, ok } = g, S = '__ward.story';
await g.nav(''); await until("document.querySelector('#storycard button')"); await sleep(1500); for (let i = 0; i < 9 && !(await ev('window.__choosing')); i++) { await tap('#storycard button'); await sleep(900); }
await sleep(800); await tap('#pick [data-v=woman]'); await sleep(500); await tap('#pick .wake'); await until('window.__seen', 90000); await sleep(1500);
for (const t = Date.now(); Date.now() - t < 100000 && !(await ev(`${S}.story.done&&!${S}.running`));) { if (await g.mid('#bSkip')) await tap('#bSkip'); else if (await g.mid('#answers button')) await tap('#answers button'); await sleep(250); } ok('the opening is over', await ev(`!!${S}.story.done`)); const R = `${S}.home.rec.rest`;
ok('nothing at first', await ev(`!${R}.telly&&${R}.t<14`), await ev(`${R}.t`)); ok('it comes by itself', await until(`${S}.odd.group.children[0].visible`, 40000), await ev(`${R}.t`));
await ev(`(()=>{const p=${S}.odd.tvAt,q=__ward.world.nearestFree(p.x,p.z+2.6);__ward.pose({x:q.x,z:q.z,yaw:Math.atan2(q.x-p.x,q.z-p.z),pitch:.12,view:'first'});return 1})()`); await sleep(1600); await g.shot('says');
ok('blank once it has been read', await until(`${R}.telly===1&&!${S}.odd.group.children[0].visible`, 9000)); await sleep(3000); ok('and stays so', await ev(`!${S}.odd.group.children[0].visible`)); ok('no errors', !g.errors.length, g.errors.slice(0, 3));
console.log(g.fails ? `${g.fails} FAILED` : 'ALL PASSED'); await g.blank(); process.exit(g.fails ? 1 : 0);

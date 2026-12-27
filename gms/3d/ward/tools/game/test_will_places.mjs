// node tools/game/test_will_places.mjs [port] [out] [places]: the button for the switch in every place: it comes, covers nothing, goes over and back
import { player, sleep } from './lib.mjs';
const [port = '9242', out = '.', which = 'ward,home,bush,park,road,unit'] = process.argv.slice(2), G = '__ward.game', B = '#bWill'; let bad = 0; const say = (n, v, x = '') => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', n, typeof x === 'string' ? x : JSON.stringify(x)); };
for (const place of which.split(',')) {
  const g = await player({ port, out, size: [384, 692], query: `fresh=1&story=off&npc=mobs&quality=low&place=${place}` }), { ev, until } = g, world = w => until(`__ward.twin.world==='${w}'&&!__ward.twin.switching`, 15000);
  const mode = m => until(`(()=>{const b=document.querySelector('${B}');return b&&!b.hidden&&!b.closest('[hidden]')&&b.dataset.mode==='${m}'})()`, 25000), covers = () => ev(`(()=>{const m=document.querySelector('${B}').getBoundingClientRect();return [...document.querySelectorAll('#hud button,#life')].filter(e=>e.id!=='bWill'&&!e.contains(document.querySelector('${B}'))&&!e.closest('[hidden],#dev,#panel')&&e.offsetWidth&&getComputedStyle(e).visibility!=='hidden').filter(e=>{const r=e.getBoundingClientRect();return r.x<m.right&&r.right>m.x&&r.y<m.bottom&&r.bottom>m.y}).map(e=>e.id||e.className)})()`);
  await until('window.__ready===true', 60000); await ev(`${G}.after.enabled=false;${G}.skills.set('will',5),1`); const never = await ev('!!__ward.twin.never||!__ward.twin.open');
  if (never) { await ev(`${G}.skills.set('will',18),1`); await sleep(6000); say(`${place}: nothing to go over to, no button`, !await ev(`${G}.will.mode`)); await g.close(); continue; }
  await ev(`${G}.skills.set('will',18);Object.assign(${G}.save.data.will.got,{read:1,stay:1,hold:1,call:1,sense:1});1`);
  say(`${place}: "Go over" is there`, await mode('call')); await sleep(900); say(`${place}: covers nothing`, !(await covers()).length, await covers()); await g.shot('will_' + place + '_real'); await g.press(B, 1300); say(`${place}: goes over`, await world('magic'));
  await ev(`${G}.fight.mobs?.clear();1`); await sleep(700); await ev(`${G}.fight.mobs?.clear();1`); const back = await mode('leave'); say(`${place}: "Go back" is there`, back); if (back) { await sleep(900); say(`${place}: covers nothing over there`, !(await covers()).length, await covers()); await g.shot('will_' + place + '_magic'); await g.press(B, 1300); say(`${place}: comes back`, await world('real')); }
  say(`${place}: no errors`, !g.errors.length, g.errors.slice(0, 3)); await g.close();
}
console.log(bad ? 'FAILED ' + bad : 'ALL PASSED'); process.exit(bad ? 1 : 0);

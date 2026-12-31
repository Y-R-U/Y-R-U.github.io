// node tools/game/test_level_routes.mjs CDP_PORT OUT [wide]
import {player,sleep} from './lib.mjs';
const [port,out,side] = process.argv.slice(2);
const g = await player({port,out,size:side==='wide'?[844,390]:[390,844],
  query:'story=off&fresh=1&happen=none&place=site&quality=high'});
const {ev,ok,until,shot,press} = g;
const tap = async sel => { await press(sel); await sleep(400); };
const set = n => ev(`(()=>{for (const k of ['striking','warding','embercraft','frostcraft','shaping','mending']) G.skills.set(k,${n}); G.save.write();return 1})()`);
if (ok('loaded',await until('window.__ready&&__ward.twin.open',65000),g.errors.slice(0,2))) {
  await ev('window.w=__ward;window.G=w.game;G.episode.auto=false;G.thin.enabled=false;1');
  await ev('w.pose({x:-4.8,z:-11.8,yaw:Math.PI});1');
  ok('locked hoist has an action',await until("G.offer?.lockedOnly"));
  await tap('#bUse');
  ok('single tap explains missing key',await ev("document.querySelector('#ways .routeHint')?.innerText.includes('key')"));
  await shot('hoist');
  await set(19);
  await ev('w.pose({x:-7.15,z:-13.2,yaw:1.57});1');
  ok('return trip still one tap',await until("G.offer?.doors?.length===1&&G.offer.more"));
  ok('walking away closes the hint',await ev("document.querySelector('#ways').hidden"));
  await tap('#bMore');
  ok('docks locked',await ev("document.querySelector('#ways button:nth-child(2)')?.classList.contains('locked')"));
  await tap('#ways button:nth-child(2)');
  ok('alternative routes in hint',await ev("/level 20 or defeat the Landlord/.test(document.querySelector('#ways .locked[aria-expanded=true]')?.innerText)"));
  ok('no travel',await ev("w.stage.place.id==='site'&&!G.busy"));
  await shot('locked');
  await tap('#bMore');
  await set(20);
  ok('gate updates',await until("G.offer?.doors?.length===2"));
  await tap('#bUse');
  ok('docks now open',await ev("!document.querySelector('#ways button:nth-child(2)')?.classList.contains('locked')&&!!document.querySelector('#ways button:nth-child(2)')"));
  await tap('#bUse');
  await set(17);
  await ev("G.skills.set('striking',18);G.save.write();w.pose({x:0,z:-13,yaw:0});1");
  await ev("G.episode.call('magic',{warn:0}).then(()=>1)");
  await until("w.twin.world==='magic'&&!w.twin.switching");
  await ev("G.fight.mobs.clear();1");await sleep(700);
  ok('level beside health',await ev("document.querySelector('#heroBadge').innerText==='Lv 17'"));
  await shot('health');
  await tap('#heroBadge');
  ok('badge opens details',await ev("G.book.isOpen&&document.querySelector('.heroLevel')?.open"));
  ok('weighted level',await ev("document.querySelector('.heroLevel summary')?.innerText.includes('50% to 18')"));
  ok('next gate',await ev("document.querySelector('.heroLevel')?.innerText.split('Upcoming locations')[1]?.includes('level 20')"));
  ok('sensed daylight abilities only',await ev(`(()=>{const t=document.querySelector('.heroLevel').innerText;return t.includes('Mending 4')&&t.includes('Character level 20')&&!t.includes('Prepare')})()`));
  await shot('level');
  await tap('.heroLevel summary');await shot('skills');
  await tap('[data-close]');
  ok('close',await ev('!G.book.isOpen'));
}
await g.end();

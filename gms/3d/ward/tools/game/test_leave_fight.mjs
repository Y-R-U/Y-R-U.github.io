// node tools/game/test_leave_fight.mjs [port]: back in reality in the middle of a fight, the ways out offer themselves as before
import { player, sleep } from './lib.mjs';
const [port = '9242'] = process.argv.slice(2), W = '__ward'; let bad = 0; const say = (n, v, x = '') => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', n, x); };
for (const place of ['home', 'park', 'bush']) {
  const g = await player({ port, out: '.', size: [384, 692], query: `fresh=1&story=off&npc=mobs&place=${place}` }), { ev, until } = g; await until('window.__ready===true', 60000); await ev(`${W}.game.episode.auto=false;${W}.game.thin.enabled=false;1`);
  const d = await ev(`(()=>{const P=${W}.stage.place,q=P.doors.find(d=>d.to);return q&&[q.x??q.at?.x??q.at?.[0],q.z??q.at?.z??q.at?.[1]]})()`), stand = () => ev(`${W}.player.teleport(${d});1`), offer = "(document.querySelector('#bUse')?.offsetParent?document.querySelector('#bUse').textContent.trim():'')";
  await stand(); const before = await until(`!!${offer}`, 4000), text = await ev(offer); say(`${place}: the way out is offered`, before, text);
  await ev(`${W}.twin.switchWorld('magic');1`); await until(`${W}.twin.world==='magic'&&${W}.game.fight.active`, 20000);
  const on = await ev(`(async()=>{const W=${W},m=W.game.fight.mobs.list;for(let i=0;i<80;i++){const c=m.find(q=>q.up);if(c){c.aware=true;W.player.teleport(c.x+1,c.z);}if(W.game.fight.engaged)return true;await new Promise(r=>setTimeout(r,100))}return false})()`); say(`${place}: a fight is on`, on);
  await ev(`${W}.twin.switchWorld('real');1`); await until(`${W}.twin.world==='real'&&!${W}.game.fight.active`, 20000); await sleep(1200); await stand(); say(`${place}: and offered again after leaving the fight`, await until(`${offer}===${JSON.stringify(text)}`, 5000), await ev(offer)); await g.close();
}
console.log(bad ? 'FAILED ' + bad : 'ALL PASSED'); process.exit(bad ? 1 : 0);

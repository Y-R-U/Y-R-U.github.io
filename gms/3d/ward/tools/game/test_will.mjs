// node tools/game/test_will.mjs [port] [out] [part] [WxH]: the growing say in the switch, with real touches. part: steps | acts | hold | refuse | save | book | all
import { player, sleep } from './lib.mjs';
import { TUNE } from '../../js/game/tuning.js';
const [port = '9261', out = '.', part = 'all', size = '384x692'] = process.argv.slice(2), dim = size.split('x').map(Number), L = TUNE.ladder, G = '__ward.game', B = '#bWill', on = p => part === 'all' || part === p;
const g = await player({ port, out, size: dim, query: 'fresh=1&story=off&npc=mobs&quality=low&place=home&at=yard' }), STEP = ['read', 'stay', 'call', 'hold'], { ok, ev, until, mid, down, up, press } = g;
const world = w => until(`__ward.twin.world==='${w}'&&!__ward.twin.switching`, 12000), step = () => ev(`document.querySelector('${B}').closest('[hidden]')||document.querySelector('${B}').hidden?null:document.querySelector('${B}').dataset.mode`);
const to = async w => { await ev(`${G}.episode.call('${w}',{reason:'test'}).then(()=>1)`); return world(w); };
// nobody about, nothing owed, all rests over; auto as in the game
const rest = () => ev(`(()=>{const g=${G};g.fight.mobs?.clear();g.fight.fill();g.episode.auto=true;g.save.data.will.hold=g.save.data.will.call=0;return 1})()`);
const learn = l => ev(`${G}.skills.set('will',${l}),1`), news = s => until(`${G}.will.has('${s}')`, 12000), quiet = () => until(`${G}.fight.calm>3&&!${G}.after.waiting`, 95000);
const far = () => ev(`(()=>{const w=__ward,t=w.game.thin.at;for(const [x,z] of [[2,4.6],[-2.1,8],[4.1,7.2],[-4.6,2.6]])if(Math.hypot(x-t.x,z-t.z)>2&&w.world.free(x,z)){w.player.teleport(x,z);return 1}return 0})()`);
const overlap = async () => { await until(`!document.querySelector('#bWill.born')`, 4000); return ev(`(()=>{const vis=e=>!e.closest('[hidden],#dev,#panel')&&e.offsetWidth&&getComputedStyle(e).visibility!=='hidden',m=document.querySelector('${B}');if(!vis(m))return ['no button'];const a=m.getBoundingClientRect(),bad=a.width<44||a.height<44||a.x<0||a.y<0||a.right>innerWidth||a.bottom>innerHeight?['size']:[];for(const e of document.querySelectorAll('#hud button,#stick,#life')){if(e===m||!vis(e))continue;const b=e.getBoundingClientRect();if(a.x<b.right-1&&b.x<a.right-1&&a.y<b.bottom-1&&b.y<a.bottom-1)bad.push(e.id)}return bad})()`); };
const view = v => ev(`__ward.setView('${v}'),1`);
// every part begins with a new hero on a new page: the parts change levels, saves and the tuning itself
const Q = 'fresh=1&story=off&npc=mobs&quality=low&place=home&at=yard'; let used = false;
const part1 = async p => { if (!on(p)) return false; if (used) await g.reload(Q); used = true; await until('window.__ready===true&&__ward.twin.open', 45000); await far(); await rest(); await ev(`${G}.after.enabled=false,1`); return true; };

if (await part1('steps')) {
  ok('a new hero has none of it', await ev(`['read','stay','hold','call','leave'].every(s=>!${G}.will.has(s))`)); await ev(`${G}.episode.auto=false,1`); let shut = true;
  for (const [i, s] of STEP.entries()) {
    await learn(L[s].level - 1); await to('magic'); await rest(); await ev(`${G}.fight.mobs.clear(),1`); await sleep(9500); shut = !(await ev(`${G}.will.has('${s}')`)); ok(`${s}: shut at Will ${L[s].level - 1}`, shut);
    if (s === 'stay') ok('no way back by choice yet', !await ev(G+'.will.mode'));
    await rest(); if (await ev(`__ward.twin.world`) !== 'magic') await to('magic'); await learn(L[s].level); ok(`${s}: open at Will ${L[s].level}`, await news(s)); await until(`document.querySelector('#note').className==='on'&&!document.querySelector('#note').textContent.startsWith('Will')&&document.querySelector('#note').textContent.startsWith('New')`, 9000); console.log('     says:', await ev(`document.querySelector('#note').textContent`)); if (i === 0) await sleep(700); await g.shot(`will_${size}_news_${s}`); const n = await ev(`Object.keys(${G}.will).length&&${G}.ui.waiting`); ok('nothing else is queued', n === 0, n);
    await rest(); await ev(`${G}.episode.auto=false,1`); await to('real');
  }
}

if (await part1('acts')) {
  await learn(L.call.level); await ev(`Object.assign(${G}.save.data.will.got,{read:1,stay:1,hold:1,call:1}),1`); await ev(`__ward.settings&&1`);
  for (const v of ['first', 'third']) {
    await view(v); await far(); await rest(); if (await ev('__ward.twin.world') !== 'real') await to('real'); await quiet(); await rest(); ok(`${v}: go over is offered`, await until(`${G}.will.mode==='call'`, 5000)); let o = await overlap(); ok(`${v}: real, touches nothing else`, !o.length, o); await g.shot(`will_${size}_${v}_call`);
    await press(B, 200); await sleep(900); ok(`${v}: a short touch does nothing`, await ev(`__ward.twin.world==='real'&&!__ward.twin.switching`));
    let m = await mid(B); await down(9, m[0], m[1]); await sleep(550); await g.shot(`will_${size}_${v}_calling`); ok(`${v}: held long enough, over`, await until(`__ward.twin.switching`, 2500)); await up(9); ok(`${v}: there`, await world('magic')); ok(`${v}: somebody is there`, await until(`${G}.fight.mobs.list.length>0`, 7000));
    await ev(`${G}.fight.mobs.clear(),1`); await ev(`${G}.fight.start?.(),1`); await rest(); ok(`${v}: go back is offered`, await until(`${G}.will.mode==='leave'`, 8000)); o = await overlap(); ok(`${v}: magic, touches nothing else`, !o.length, o); await g.shot(`will_${size}_${v}_leave`);
    await press(B, 1500, 9); ok(`${v}: back`, await world('real')); await sleep(300); ok(`${v}: a rest before going over again`, await step() !== 'call');
  }
  await view('first'); await quiet(); await rest(); await until(`${G}.will.mode==='call'`, 5000); await ev(`dispatchEvent(new KeyboardEvent('keydown',{code:'KeyG'})),1`); ok('the key does the same', await until('__ward.twin.switching', 3000)); await ev(`dispatchEvent(new KeyboardEvent('keyup',{code:'KeyG'})),1`); await world('magic'); await rest(); await until(`${G}.will.mode==='leave'`, 8000); await press(B, 1500, 9); await world('real');
}

const near = () => ev(`(()=>{const g=${G};g.tune.episode.first=1;g.tune.episode.calm[0]=g.tune.episode.calm[1]=1;g.episode.enter(__ward.game.stage);return 1})()`);
if (await part1('hold')) {
  await ev(`${G}.episode.auto=false,1`); await to('magic'); await rest(); await ev(`${G}.episode.auto=false,1`); await to('real'); await quiet();
  await learn(L.hold.level); await ev(`Object.assign(${G}.save.data.will.got,{read:1,stay:1,hold:1}),1`); await rest(); await near(); await ev('window.__n=0,1'); await until(`${G}.episode.sensing`, 9000); await sleep(5000); ok('while it is felt, there is something to hold', await step() === 'hold'); const o = await overlap(); ok('touches nothing else', !o.length, o); const moon0 = await ev(`${G}.will.moon`), un = await ev('__ward.twin.unease'); ok('the moon is nearly full', moon0 > 0.85, moon0); await g.shot(`will_${size}_near`);
  const m = await mid(B); await down(9, m[0], m[1]); await sleep(2500); ok('the feeling draws back', await ev('__ward.twin.unease') < Math.max(0.2, un * 0.6) && await ev(`__ward.twin.world==='real'&&!${G}.episode.sensing`), [un, await ev('__ward.twin.unease')]); await g.shot(`will_${size}_holding`);
  await sleep(L.hold.most * 1000 - 5000); ok('still held near the limit', await ev(`${G}.will.acting`) === 'hold'); ok('then it runs out by itself', await until(`${G}.will.acting===null`, 5000)); const left = await ev(`${G}.episode.left`), want = L.hold.least + L.hold.give * L.hold.most + L.hold.warn; ok('it is put off, but for less than usual', left > want - 5 && left < want + 3 && left < 170, left); await up(9); ok('and cannot be held again', !(await ev(`${G}.will.mode==='hold'`)));
  await ev(`(()=>{const g=${G};g.tune.ladder.hold.least=0;g.tune.ladder.hold.give=0;g.save.data.will.hold=0;window.__strong=0;const f=__ward.twin.foreshadow;__ward.twin.foreshadow=(...a)=>{window.__strong=a;return f(...a)};return 1})()`); await near(); await until(`${G}.episode.sensing`, 9000); await sleep(300); await press(B, 700, 9); ok('it comes back stronger and with less notice', await until('window.__strong&&window.__strong[1]>.9', 8000), await ev('JSON.stringify(window.__strong)')); await until(`${G}.episode.sensing`, 3000); const spent = await step(); ok('spent: no second hold', spent !== 'hold', spent); ok('and this time it comes', await world('magic'));
}

if (await part1('refuse')) {
  await learn(L.call.level); await ev(`Object.assign(${G}.save.data.will.got,{read:1,stay:1,hold:1,call:1}),1`); if (await ev('__ward.twin.world') !== 'real') await to('real'); await rest(); await quiet(); await rest(); ok('ready', await until(`${G}.will.mode==='call'`, 9000));
  await ev(`${G}.say('gardener','A test of a fairly long remark by somebody',"x",0),1`); await sleep(200); ok('not while somebody talks', await step() === null); await until(`${G}.will.mode==='call'`, 40000); await ev(`${G}.talking=()=>true,1`); await sleep(200); ok('nor in a story remark', await step() === null); await ev(`delete ${G}.talking,1`);
  await ev(`${G}.episode.auto=false,1`); await sleep(200); ok('nor when a scene owns the switch', await step() === null); await rest(); await ev(`${G}.thin.enabled=false,1`); await sleep(200); ok('nor when the way is shut', await step() === null); await ev(`${G}.thin.enabled=null,1`); ok('and again afterwards', await until(`${G}.will.mode==='call'`, 40000));
  await ev(`(()=>{const w=__ward,e=w.twin.sim.list().find(e=>!e.step&&e.max>30&&w.stage.place.roomAt(e.x,e.z)==='yard');w.twin.hit(e.id,999,{x:0,z:1},'test');for(let a=0;a<6.3;a+=.4)for(const d of [.6,.9,1.3]){const x=e.x+Math.sin(a)*d,z=e.z+Math.cos(a)*d;if(w.world.free(x,z)&&w.game.tidyFrom(e.id,x,z)){w.player.teleport(x,z);w.rig.yaw=Math.atan2(x-e.x,z-e.z);return 1}}return 0})()`); await until(`${G}.offer?.id`, 3000); const u = await mid('#bUse'); if (u) { await down(6, u[0], u[1]); await sleep(120); ok('nor with full hands', await step() === null); await up(6); } else ok('something to tidy', false);
  await to('magic'); await until(`${G}.fight.mobs?.list.length`, 8000); await ev(`(()=>{const f=${G}.fight,p=__ward.player.pos;f.mobs.clear();const q=__ward.world.nearestFree(p.x+1,p.z);const m=f.mobs.spawn('mouse',{x:q.x,z:q.z,level:1});return 1})()`); await until(`${G}.fight.engaged`, 8000); await sleep(200); ok('no going back in a fight', await step() === null); await ev(`${G}.will.press(true),1`); await sleep(1500); ok('nor by any other road', await ev(`__ward.twin.world==='magic'&&!__ward.twin.switching`)); await g.shot(`will_${size}_fight`);
}

if (await part1('save')) {
  const q = 'story=off&npc=mobs&quality=low&place=home&at=yard';
  await learn(L.hold.level); await ev(`Object.assign(${G}.save.data.will.got,{read:1,stay:1,hold:1}),1`); await rest(); await near(); await until(`${G}.episode.sensing`, 9000); await sleep(1500); const m = await mid(B); await down(9, m[0], m[1]); await sleep(1500); await up(9); const spent = await ev(`${G}.save.data.will.hold`); ok('spent is written down', spent > 0, spent); await ev(`${G}.save.write(),1`); await g.reload(q); ok('after a reload: known, and still spent', await ev(`${G}.will.has('hold')&&!${G}.will.has('call')&&${G}.save.data.will.hold>${G}.save.data.clock`)); ok('real, and nothing held', await ev(`__ward.twin.world==='real'&&${G}.will.acting===null&&${G}.episode.kept===0`));
  // in the middle of holding
  await rest(); await near(); await until(`${G}.episode.sensing`, 9000); await sleep(1000); const m2 = await mid(B); await down(9, m2[0], m2[1]); await sleep(1000); await g.reload(q); await up(9); ok('reload with the thumb down', await ev(`__ward.twin.world==='real'&&${G}.will.acting===null&&!${G}.episode.sensing`));
  // from before there was any of this
  await learn(30); await ev(`(()=>{const g=${G};g.save.write();const w=g.save.write;g.save.write=()=>{};const k=Object.keys(localStorage).find(k=>{try{return 'skills' in JSON.parse(localStorage.getItem(k))}catch{return false}});window.__k=k;const d=JSON.parse(localStorage.getItem(k));delete d.will;Storage.prototype.setItem=()=>{};delete localStorage[k];localStorage[k]=JSON.stringify(d);return k})()`);
  await g.reload(q); await until('__ward.twin.open', 30000); ok('an old save has what its level earned', await ev(`['read','hold','call','leave'].every(s=>${G}.will.has(s))`)); await to('magic'); await sleep(4000); const said = await ev(`document.querySelector('#note').textContent`); ok('without a word about those, and the new ones one at a time', /stay longer/.test(said || ''), said);
}

if (await part1('book')) {
  await learn(L.call.level); await ev(`(()=>{const w=${G}.save.data.will;w.near=w.haze=1;Object.assign(w.got,{read:1,stay:1,call:1});return 1})()`); await to('magic'); await ev(`${G}.book.open('skills','will'),1`); await sleep(400); const l = await ev(`[...document.querySelectorAll('.page.will li')].map(e=>(e.className+' '+e.innerText).replace(/\\s+/g,' '))`); console.log(l.join('\n')); ok('the page tells what is known, names the next step and nothing beyond', l.some(t => t.startsWith('got') && t.includes('Go over')) && l.some(t => t.startsWith('far') && t.includes('Put a change off')) && !l.some(t => /arrow|small map|longer, go over/i.test(t))); ok('two sealed pages, without a level', l.filter(t => /sealed/.test(t) && /refuse to open/.test(t) && !/\d/.test(t)).length === 2); await ev(`document.querySelector('.page.will ol').scrollIntoView(),1`); await g.shot(`will_${size}_book`); await ev(`${G}.book.close(),1`);
}
if (part === 'preview' && await part1('preview')) {
  const hero = l => ev(`['striking','warding','embercraft','frostcraft','shaping','mending'].forEach(id=>${G}.skills.set(id,${l})),1`);
  await learn(L.glimpse.leave); await to('magic'); await rest();
  await until("document.querySelector('#bWill.glimpse')!==null", 9000);
  await press(B); ok('light hint', await ev("!__ward.game.will.mode && document.querySelector('#toast').textContent.includes('Will 4')"));
  await learn(L.call.level - 1); await to('real'); await rest(); await hero(10);
  await until("document.querySelector('#bBook.glimpse')!==null && document.querySelector('#bWill.glimpse')!==null", 9000);
  await press(B); ok('dark hint', await ev("!__ward.game.will.mode && document.querySelector('#toast').textContent.includes('Will 6')"));
  await press('#bBook'); await sleep(350);
  ok('book hint', await ev("!__ward.game.paused && document.querySelector('#toast').textContent.includes('level 13')"));
  await g.shot('preview_'+size);
  await hero(13); await sleep(200); await press('#bBook');
  ok('book opens in daylight', await ev("__ward.game.paused && __ward.game.book.isOpen && __ward.twin.world==='real'"));
  await press('#book [data-close]'); ok('resumes', await ev('!__ward.game.paused'));
}
await g.end();

// Run on a disposable local Chrome profile. Optional second argument is a screenshot directory.
import assert from 'node:assert/strict';
import { openPage } from './lib_cdp.mjs';
import { COUNT } from './lib_mem.mjs';

const p = await openPage(+(process.argv[2] || 9244), { w: 384, h: 692, dpr: 2.8125 });
const shot = async id => {
  if (!process.argv[3]) return;
  await p.size(420, 700, 1);
  await p.sleep(250);
  await p.shot(process.argv[3] + '/' + id + '.jpg');
  await p.size(384, 692, 2.8125);
  await p.sleep(250);
};
try {
  await p.cache(false);
  await p.before(COUNT);
  await p.go('index.html?quality=high&story=off&fresh=1&place=ward');
  assert(await p.until('window.__ready', 60000), 'Ward startup');
  await p.ev(`__ward.game.episode.auto=false; __ward.game.thin.enabled=false;
    window.readLabels=()=>__ward.stage.built.labels.groups.map(g=>{
      const m=g.meshes[0].material; return (m.map||m.emissiveMap).image.width;
    });1`);
  async function pose(name, x, z, yaw, pitch, expected) {
    await p.ev(`__ward.pose({x:${x},z:${z},yaw:${yaw},pitch:${pitch},view:'first'});1`);
    await p.sleep(950);
    const state = await p.ev(`({widths:readLabels(),gpu:(__mem.tex+__mem.buf+__mem.rb)/1048576,
      tex:__mem.n.tex,programs:__mem.n.prog})`);
    console.log(name, state.widths, state.gpu.toFixed(2)+' MiB', state.tex+' textures');
    if (expected) assert.deepEqual(state.widths, expected, name);
    return state;
  }
  const lite = [512,512,512], print = [768,512,512];
  const far = () => pose('aisle',0,0,0,0,lite);
  const bed = () => pose('bed',-.9,1.15,1.57,-.53,print);
  await pose('reference',.2,2.6,.45,-.15,lite);
  await shot('reference');
  await bed();
  await shot('bed');
  await pose('monitor',-3,.18,1.57,-.1,[768,512,768]);
  await shot('monitor');
  const board=await pose('board',2.75,3,Math.PI,-.1);
  assert.equal(board.widths[1],768);
  await shot('board');
  // Whiteboard face is at z=4.582. The central aisle gives a clear line of sight.
  const hold=await pose('hold Fine at 2.18 m',2.75,2.4,Math.PI,0);
  assert.equal(hold.widths[1],768);
  const out=await pose('release at 2.58 m',2.75,2,Math.PI,0);
  assert.equal(out.widths[1],512);
  const back=await pose('hold Lite at 2.18 m',2.75,2.4,Math.PI,0);
  assert.equal(back.widths[1],512);
  const a=await far();
  await bed();
  const b=await far();
  assert.deepEqual(b,a,'returning to aisle must release Fine allocations');
  await bed();
  for (const place of ['home','ward']) {
    await p.ev(`__ward.go('${place}','start').then(()=>true)`);
    assert(await p.until(`window.__ready && __ward.stage?.place.id==='${place}'`,60000),place);
    const widths=await p.ev(`import('./js/props/textures.js').then(m=>['print','board','screen'].map(k=>m.propTexture(k).image.width))`);
    if(place==='home')assert.deepEqual(widths,lite,'leave Ward with Lite atlases');
  }
  await far();
  await bed();
  assert.deepEqual(p.log.filter(x=>/^(EXCEPTION|error)/.test(x)),[]);
  console.log('ALL PASSED');
} finally { await p.close(); }

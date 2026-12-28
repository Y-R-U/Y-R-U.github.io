// Disposable Chrome profile, Ward on port 8815. Optional screenshot path.
import assert from 'node:assert/strict';
import { openPage } from './lib_cdp.mjs';
import { COUNT } from './lib_mem.mjs';
const p = await openPage(+(process.argv[2] || 9244), { w: 384, h: 692, dpr: 2.8125 });
try {
  await p.before(COUNT);
  await p.go('index.html?quality=high&story=off&fresh=1&place=ward');
  assert(await p.until('window.__ready',60000));
  await p.ev(`__ward.game.episode.auto=false; __ward.game.thin.enabled=false;
    window.glass=__ward.mirror; __ward.kept.limit=300;
    window.snap=()=>({mb:+((__mem.tex+__mem.buf+__mem.rb)/1048576).toFixed(2),size:glass.target.height,
      visible:glass.quad.visible,cache:__ward.kept.ids,weight:Math.round(__ward.kept.mb),limit:__ward.kept.limit});1`);
  async function look(towards, wait=600) {
    await p.ev(`__ward.pose({x:glass.quad.position.x,z:3,yaw:${towards?Math.PI:0},pitch:0,view:'first'});1`);
    await p.sleep(wait);
    const state=await p.ev('snap()');
    console.log(towards?'mirror':'away', JSON.stringify(state));
    assert.equal(state.visible,towards);
    return state;
  }
  const away=await look(false,1700);
  const near=await look(true);
  if(process.argv[3])await p.shot(process.argv[3]);
  const idle=await look(false,2500);
  await look(true);
  for(const [id,at] of [['home','start'],['ward','start'],['home','start'],['ward','door']]) {
    if(id==='home') await p.ev('window.key=__ward.lighting.keyTarget();1');
    const result=await p.ev(`(async()=>{const t=performance.now(),cached=__ward.kept.has('${id}');
      await __ward.go('${id}','${at}');return [cached,Math.round(performance.now()-t),__ward.stage.place.id]})()`);
    await p.sleep(500);
    console.log(id, result, JSON.stringify(await p.ev('snap()')));
    assert.equal(result[2],id);
    if (id==='home') {
      assert.equal(await p.ev('glass.target.height'),4);
      assert(await p.ev('!__ward.renderer.properties.get(key).__webglFramebuffer'));
    }
    if (id==='ward') {
      assert(await p.ev('glass===__ward.mirror && !glass.quad.visible && glass.target.height===4'));
      assert(await p.ev('__ward.renderer.properties.get(__ward.lighting.keyTarget()).__webglFramebuffer != null'));
    }
    if (id==='ward' && at==='start') {
      await p.ev(`{const t=__ward.twin;t.hit('whiteboard',999,{x:1,z:0},'mob');t.settle()}1`);
      assert(await p.ev("__ward.twin.sim.get('whiteboard').step>=2"));
    }
    if(at==='door') {
      assert(await p.ev("__ward.twin.sim.get('whiteboard').step>=2"));
      if (process.argv[3]) {
        await p.ev("__ward.pose({x:2.75,z:2,yaw:Math.PI,pitch:-.35,view:'first'});1");
        await p.sleep(650);
        await p.shot(process.argv[3]+'.damage.jpg');
      }
      await p.ev("__ward.twin.repairAll('story');__ward.twin.settle();1");
    }
    assert.equal(await p.ev('__ward.renderer.getContext().getError()'),0);
  }
  await look(true);
  assert.deepEqual(p.log.filter(x=>/^(EXCEPTION|error)/.test(x)),[]);
  assert.equal(near.size,512);
  assert.equal(away.size,4);
  assert.equal(idle.size,4);
  assert(near.mb-away.mb>10 && near.mb-idle.mb>10);
} finally { await p.close(); }

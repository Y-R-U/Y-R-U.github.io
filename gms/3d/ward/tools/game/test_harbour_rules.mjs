// Exercise the marked zones at different frame rates without a renderer.
import assert from 'node:assert/strict';
import { createBrain, HOME, levelOf } from '../../js/mobs/harbour/brain.js';
import { nextLine } from '../../js/game/next.js';
assert.deepEqual([0,1,3,9].map(levelOf),[24,26,30,34]);
for(const fps of [20,60,120]) {
  const events=[],hits=[],p={x:0,z:HOME.z+4};
  const boss=createBrain({onEvent:e=>events.push(e.type),onAttackPlayer:e=>hits.push(e)});
  const {b}=boss, wait=predicate=>{
    for(let i=0;i<fps*10;++i) {
      if(predicate())return;
      boss.update(1/fps,p);
    }
    assert.fail(b.state);
  };
  const wind=name=>{wait(()=>b.state==='wind');assert.equal(b.name,name);};
  const recover=()=>wait(()=>b.state==='recover');
  assert.ok(boss.begin(p));assert.ok(!boss.begin(p));
  wind('tide');p.x=1.2;recover();assert.equal(hits.length,0);
  wind('anchor');p.z+=2;recover();assert.equal(hits.length,0);
  p.x=0;p.z=HOME.z+2;
  wind('tide');recover();assert.equal(hits.length,1);
  wind('claw');p.z=HOME.z+3.51;recover();assert.equal(hits.length,1);
  p.safe=true;wind('tide');recover();assert.equal(hits.length,1);
  p.safe=false;boss.hit(800);wait(()=>b.furious);
  wind('anchor');assert.equal(b.marks.length,3);recover();assert.equal(hits.length,2);
  boss.giveUp();assert.equal(b.state,'court');assert.equal(b.hp,1);
  boss.begin(p);wind('tide');boss.hit(10000);boss.hit(10000);
  wait(()=>b.state==='fled');
  assert.equal(events.filter(e=>e==='bare').length,1);
  assert.equal(hits.length,2);
  assert.ok(!boss.begin(p));boss.stay(true,26);assert.ok(boss.begin(p));assert.ok(b.max>2400);
}
const done={leave:1,ride:1,found:1,walk:1,call:1,thursday:1,air:1,merv:1,bin:1,morning:1};
const data={story:{done:true,home:{done},walks:{done}},places:{road:1,bush:1,site:1,docks:1},docks:{signed:true}};
assert.match(nextLine(data,'docks').text,/wind the clock/);
data.docks.paid=true;
assert.match(nextLine(data,'docks').text,/Harbour Master/);
data.lairs={harbour:{won:1}};
assert.doesNotMatch(nextLine(data,'docks').text,/Harbour Master/);
console.log('Harbour Master combat and route checks passed');

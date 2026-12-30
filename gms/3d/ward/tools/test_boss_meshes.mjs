// Run with Node 24 from Ward. Check default (High) geometry before browser combat tests.
import './mobs/three.mjs';
import assert from 'node:assert/strict';
const {lord, kit, BONES, KIT, POLES} = await import('../js/mobs/lord/model.js');
const hose = await import('../js/mobs/hose/model.js');

function check(name, mesh, bones, limit) {
  const {position, skinWeight, skinIndex} = mesh.attributes;
  for (const [key,a] of Object.entries(mesh.attributes)) {
    assert.equal(a.count, position.count, name+' '+key);
    assert(a.array.every(Number.isFinite), name+' '+key);
  }
  assert(mesh.index.array.every(i => i < position.count));
  assert(skinIndex.array.every(i => i < bones.length));
  for (let i = 0; i < position.count; i++) {
    const sum = skinWeight.getX(i)+skinWeight.getY(i)+skinWeight.getZ(i)+skinWeight.getW(i);
    assert(Math.abs(sum - 1) < 1e-5, name+' skin weights');
  }
  console.log(name, mesh.index.count / 3);
  assert(mesh.index.count <= 3 * limit, name+' triangle budget');
}
check('Landlord', lord(), BONES, 10000);
check('Equipment', kit(), KIT, 6500);
check('Hosemaster', hose.hose(), hose.BONES, 6200);

const g = kit(), end = g.userData.doorCount;
assert(end > 0 && end < g.index.count && end % 3 === 0);
for (const [i,v] of g.index.array.entries()) {
  const bone = KIT[g.attributes.skinIndex.getX(v)][0];
  assert.equal(bone.startsWith('pole'), i >= end, 'pole draw range');
}
const {createLordView} = await import('../js/mobs/lord/view.js');
const view = createLordView({pivot:{x:0,y:4,z:0}});
const poles = Array.from({length:POLES}, () => ({on:false}));
const state = {state:'fled', x:0, z:0, yaw:0, door:{hung:0,s:0,yaw:0}, poles};
for (const on of [false,true,false]) {
  Object.assign(poles.at(-1), {on, x:1, z:1, yaw:0, t:0, at:1});
  view.update(1/60, state);
  assert.equal(view.things.geometry.drawRange.count, on ? g.index.count : end);
}
view.dispose();

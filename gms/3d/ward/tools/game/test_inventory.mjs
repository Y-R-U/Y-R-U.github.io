// node tools/game/test_inventory.mjs
import assert from 'node:assert/strict';
import { createBag, ITEMS, loot, effects, EFFECT } from '../../js/game/bag.js';
import { createSkills } from '../../js/game/skills.js';
import { relic } from '../../js/ui/relics.js';
const skills = createSkills(), bag = createBag(null,skills);
const here = {x:1,z:2};
bag.enter('home', here);
assert.equal(Object.keys(ITEMS).length,54);
assert.equal(new Set(Object.keys(ITEMS).map(relic)).size,54);
assert.equal(loot('harbour',true,1),'tidebell');
for (const id of Object.keys(ITEMS)) {
  const a=effects({id,n:1},1), b=effects({id,n:2},1), c=effects({id,n:999},1.5);
  assert.ok(Object.keys(a).length);
  for (const key in a) {
    assert.ok(EFFECT[key] && a[key]>0 && b[key]>a[key] && c[key]>b[key]);
    if (['dodge','crit','armour','venom','haste'].includes(key)) assert.ok(c[key]<1);
  }
}
assert.equal(loot('swan',true,1),'quill');
assert.equal(loot('log',true,1),'knot');
assert.equal(loot('foreman',true,1),'hat');
assert.equal(bag.capacity,1); assert.equal(bag.stack,5);
assert.equal(bag.places.length,15);
assert.equal(bag.stats.melee,.12);
assert.ok(!bag.activate('hand'));
assert.ok(bag.activate('hand','pocketL'));
assert.equal(bag.stats.melee,0); assert.equal(bag.stats.magic,.14);
bag.move('hand','pack0'); assert.deepEqual(bag.active,['pack0']);
bag.add('star'); assert.ok(bag.stats.magic>.14);
assert.ok(bag.drop('pack0')); assert.equal(bag.stats.magic,0);
assert.deepEqual(bag.floor,[{id:'star',n:2,...here}]);
bag.enter('ward',here); assert.equal(bag.floor.length,0);
bag.enter('home',here); assert.ok(bag.pickup(0)); assert.equal(bag.slots.hand.n,2);
bag.activate('hand');
const old = createBag({hand:{id:'quill',n:5},pocketR:{id:'acorn',n:1}},skills);
assert.equal(old.slots.hand.n,5); assert.ok(!old.drop('pocketR'));
for (const k of bag.places) if (!bag.slots[k]) bag.add('leaf');
while (bag.add('leaf')) { /* fill every remaining space */ }
bag.leave('heart',6); assert.ok(bag.pickup(0)); assert.equal(bag.floor[0].n,2);
assert.ok(!bag.pickup(0)); assert.ok(bag.pickup(0,'hand'));
assert.equal(bag.floor[0].id,'star'); assert.equal(bag.floor[0].n,2);
assert.equal(bag.active.length,0);
bag.activate('hand');
const restored=createBag(JSON.parse(JSON.stringify(bag)),skills);
restored.enter('home',here);
assert.deepEqual(restored.toJSON(),bag.toJSON()); assert.deepEqual(restored.stats,bag.stats);
skills.set('gathering',3); assert.equal(bag.capacity,2);
skills.set('shaping',6); assert.equal(bag.capacity,3);
skills.set('warding',12); assert.equal(bag.capacity,4);
assert.equal(bag.pack,20);
skills.set('warding',55); skills.set('shaping',65); skills.set('gathering',80);
assert.equal(bag.stack,999); assert.equal(bag.capacity,8);
for (const k of bag.places.slice(3,10)) assert.ok(bag.activate(k));
assert.equal(bag.active.length,8);
assert.ok(!bag.activate('pocketL'));
assert.equal(bag.add('heart'),'hand');
console.log('Inventory checks passed');
const novice = createSkills(), trader = createBag(null, novice);
trader.enter('home', here);
trader.add('blade');
assert.equal(trader.sell('pocketL',1),0);
novice.set('gathering',2);
for (const amount of [-1,0,0.5,3,NaN]) assert.equal(trader.sell('pocketL',amount),0);
assert.equal(trader.sell('pocketL',1),10);
assert.equal(trader.stats.melee,.12);
novice.set('gathering',12);
assert.equal(trader.sell('pocketL',1),12);
assert.equal(trader.stats.melee,0);
trader.leave('crown',3);
assert.equal(trader.sell('@0',2),840);
assert.equal(trader.floor[0].n,1);
assert.equal(createBag(trader.toJSON(),novice).coins,862);
console.log('Coin checks passed');

const { SPELLS } = await import('../../js/spells/defs.js');
const { describe, MAGIC } = await import('../../js/ui/magic.js');
assert.equal(Object.keys(MAGIC).length, SPELLS.length);
for (const d of SPELLS) {
  assert.equal(MAGIC[d.id].length, 3);
  for (const profile of [novice, skills]) {
    const details = describe(d, profile, trader.stats);
    assert.ok(details.some(([key]) => key === 'Cooldown'));
    assert.ok(details.every(([,v])=>!(/undefined|NaN|Infinity/.test(String(v)))));
  }
}
console.log('Spell details passed');

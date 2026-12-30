// Ward only. No network, accounts or persistent browser storage.
import assert from 'node:assert/strict';
import {createSave} from '../../js/game/save.js';
import {syncWard} from '../../js/cloud.js';

const world = clock => JSON.stringify({ version:2, place:'home', places:{home:{}}, story:{hero:'man'}, clock });
const tick = () => new Promise(resolve => setTimeout(resolve,5));
globalThis.window = {__seen:true};
globalThis.document = {hidden:false};
function store() {
  const m=new Map();
  return { getItem:k=>m.get(k)??null, setItem:(k,v)=>m.set(k,v), removeItem:k=>m.delete(k) };
}
async function device({local,base,remote,fail=false,dirty=false,uid='a',owner='a'}={}) {
  globalThis.localStorage=store();globalThis.sessionStorage=store();
  if (local) localStorage.setItem('ward.world',world(local));
  if (base) localStorage.setItem('ward.sync',JSON.stringify({uid:owner,base,dirty}));
  const s={data:remote,uploads:0,restores:0,fail};
  const auth={signedIn:false,onChange(fn){this.change=fn}};
  s.login=id=>{auth.signedIn=!!id;auth.user=id?{uid:id}:null;auth.change(auth.user)};
  s.save=createSave();
  s.api=syncWard(s.save,auth,{
    loadForUser:async()=>{if(s.fail)throw Error('offline');return s.data;},
    saveForUser:async(id,data,rev)=>{
      assert.equal(auth.user.uid,id);
      if(s.race){s.race=false;s.data={revision:'r2',world:world(70)};}
      if(rev!==(s.data?.revision??null))throw Error('changed');
      s.data=data;s.uploads++;
    }
  },v=>s.status=v,(a,b,choose)=>s.choose=choose,()=>s.restores++);
  s.login(uid);await tick();return s;
}
const remote={revision:'r1',world:world(40)};
let d=await device({remote});
assert.equal(d.restores,1);
d.save.write();assert.equal(localStorage.getItem('ward.world'),remote.world);
assert.equal(d.uploads,0);
console.log('ok   blank device adopts once, outgoing page cannot overwrite');
d=await device({local:40,base:'r1',remote});
assert.equal(d.status,'Synced');assert.equal(d.uploads,0);
d.save.data.clock=41;d.save.write();await d.api.sync();
assert.equal(JSON.parse(d.data.world).clock,41);
assert.equal(d.uploads,1);
console.log('ok   equal revision stays put, progress uploads');
d=await device({local:10,base:'r0',remote});
assert.equal(d.restores,1);
d=await device({local:10,base:'r0',remote,dirty:true});
assert.equal(d.status,'Choose a save');d.choose('later');await d.api.sync();assert.equal(d.uploads,0);
await d.api.retry();d.choose('local');await tick();assert.equal(JSON.parse(d.data.world).clock,10);
console.log('ok   another device advanced, independent edits require choice');
d=await device({local:30,remote});
assert.equal(d.uploads,0);d.choose('cloud');assert.equal(d.restores,1);
d=await device({local:30,base:'r0',owner:'someone-else'});
assert.equal(d.status,'Choose a save');d.login(null);d.choose('local');await tick();assert.equal(d.uploads,0);
console.log('ok   existing saves protected, signed-out actions ignored');
d=await device({local:30,fail:true});assert.equal(d.uploads,0);assert.match(d.status,/paused/);
d.fail=false;d.race=true;await d.api.retry();assert.equal(d.uploads,0);
await d.api.retry();assert.equal(d.status,'Choose a save');d.choose('cloud');assert.equal(d.restores,1);
console.log('ok   failed read and revision race preserve server copy');
d=await device({local:30,uid:null});
assert.equal(d.uploads,0);d.login('a');await tick();assert.equal(d.uploads,1);
d.save.reset();d.save.write();assert.equal(localStorage.getItem('ward.world'),null);
console.log('ok   guest upload waits for login and reset stops writes');

// Run only in a fresh disposable Chrome. Intercept the two Firebase adapters
// so the shared sign-in UI and Ward run without creating a real account.
import assert from 'node:assert/strict';
import {openPage,sleep} from '../lib_cdp.mjs';
import {late} from './late.mjs';
const [port,out='/tmp'] = process.argv.slice(2);
const g=await openPage(port,{w:390,h:844,dpr:1}), {ev,send,until}=g;
const modules={
  'auth.js':`
    export class AccountConflict {}
    const listeners=new Set();
    const guest={uid:'guest',anon:true}, player={uid:'test',anon:false,name:'Ward Test',providers:['google.com']};
    const change=u=>{auth.user=u;for(const fn of listeners)fn(u);return u};
    export const auth={user:localStorage.testUser ? player : guest, get signedIn(){return !this.user.anon},
      ready:async()=>auth.user, onChange(f){listeners.add(f);f(auth.user)}, takeConflict(){},markHinted(){},
      async signInGoogle(){localStorage.testUser=1;return change(player)},
      async signOut(){delete localStorage.testUser;return change(guest)}};
  `,
  'cloud.js':`
    export const cloud={touchProfile:async()=>{},game:()=>({
      loadForUser:async uid=>JSON.parse(localStorage.testCloud||'null'),
      saveForUser:async(uid,d,rev)=>{if((JSON.parse(localStorage.testCloud||'null')?.revision??null)!==rev)throw Error('stale');
        localStorage.testCloud=JSON.stringify(d)}
    })};
  `
};
let loads=0;
g.on['Page.frameNavigated']=({frame})=>{if(!frame.parentId&&frame.url.includes('index.html'))loads++};
g.on['Fetch.requestPaused']=({requestId,request})=>{
  const data=modules[request.url.split('/').pop()];
  send('Fetch.fulfillRequest',{requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:'text/javascript'}],body:Buffer.from(data).toString('base64')});
};
const root="document.querySelector('#br8t-account').shadowRoot";
async function tap(expr) {
  const pt=await ev(`(()=>{const e=${expr};const r=e?.getBoundingClientRect();return r&&{x:r.x+r.width/2,y:r.y+r.height/2}})()`);
  assert(pt?.x>0 && pt.y>0,expr+' '+JSON.stringify(pt));
  await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[pt]});
  await sleep(70);await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await sleep(400);
}
const id=s=>tap("document.querySelector('#"+s+"')");
const card=title=>tap(`[...${root}.querySelectorAll('.card button')].find(b=>b.textContent.includes('${title}'))`);
try {
  await send('Fetch.enable',{patterns:Object.keys(modules).map(name=>({urlPattern:'*/lib/auth/'+name}))});
  await g.go('css/ward.css');
  await ev(`localStorage['ward.world']=${JSON.stringify(JSON.stringify(late({place:'ward',level:12})))};1`);
  await g.go('index.html');
  assert(await until("window.__ready&&document.querySelector('#br8t-account')",60000),g.log.join());
  await sleep(800);await g.shot(out+'/wardbadge.png');
  await id('bCog');
  assert(await ev("!document.querySelector('#panel').hidden"));
  await g.shot(out+'/wardsettings.png');
  await id('wardAccount');
  assert(await ev(`!!${root}.querySelector('.card')`));
  await g.shot(out+'/wardsignin.png');
  await card('Continue with Google');
  assert(await until("localStorage.testCloud && document.querySelector('#wardMini').classList.contains('member')",4000),g.log.join());
  console.log('ok   guest badge, settings, signed in, uploaded');
  await ev(`${root}.querySelector('.scrim')?.click();1`);
  await g.size(844,390,1);await sleep(500);await g.shot(out+'/wardmember.png');
  await id('wardAccount');await card('Sign out');
  assert(await ev("!document.querySelector('#wardMini').classList.contains('member')"));
  console.log('ok   sign out');
  // A clean second browser with the same account. Seed its server replica only.
  const world=JSON.stringify(late({place:'ward',level:21}));
  await ev(`localStorage.testCloud=JSON.stringify({revision:'next',world:${JSON.stringify(world)}});1`);
  await g.go('css/ward.css');await sleep(450);
  await ev("delete localStorage['ward.world'];delete localStorage['ward.sync'];localStorage.testUser=1;1");
  loads=0;await g.go('index.html');
  assert(await until('window.__ready&&__ward.game.skills.level("striking")===21',65000),g.log.join());
  assert.equal(loads,2);console.log('ok   restored on clean device');
  loads=0;await g.go('index.html');await sleep(12500);
  assert.equal(loads,1);console.log('ok   no reload loop');
  assert(await until('window.__ready',45000));
  await ev(`localStorage.testCloud=JSON.stringify({revision:'second',world:${JSON.stringify(JSON.stringify(late({level:26})))}});__ward.game.skills.set('striking',23);__ward.game.save.write();1`);
  await id('bCog');await id('wardSync');
  assert(await until("document.querySelector('#wardChoice')?.open",3000));
  await g.shot(out+'/wardconflict.png');
  await tap("document.querySelector('#wardChoice button:last-child')");
  assert.equal(await ev("JSON.parse(localStorage.testCloud).revision"),'second');
  await id('wardSync');
  await tap("document.querySelector('#wardChoice button:nth-of-type(2)')");
  assert(await until("JSON.parse(localStorage.testCloud).revision!=='second'",3000));
  assert(await ev("JSON.parse(JSON.parse(localStorage.testCloud).world).skills.striking===__ward.game.skills.toJSON().striking"));
  console.log('ok   two saves, decline, then confirm local');
  assert(!g.log.some(s=>s.startsWith('EXCEPTION')),g.log.join());
} finally {await g.close()}

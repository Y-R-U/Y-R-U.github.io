// Use a disposable desktop Chrome profile. The test uses real key and mouse events.
import assert from 'node:assert/strict';
import {openPage} from './lib_cdp.mjs';
const p = await openPage(process.argv[2], {w:1100,h:720,dpr:1});
const key = async k => {
  for (const type of ['keyDown','keyUp']) await p.send('Input.dispatchKeyEvent',{type,code:'Key'+k,key:k.toLowerCase()});
  await p.sleep(120);
};
const check = async expr => {
  assert.ok(await p.until(expr,7000),expr);
  console.log('ok',expr);
};
try {
  await p.send('Emulation.setTouchEmulationEnabled',{enabled:false});
  await p.send('Emulation.setDeviceMetricsOverride',{width:1100,height:720,mobile:false,deviceScaleFactor:1});
  await p.go('index.html?fresh=1&story=off&quality=low&place=home&at=yard');
  await p.until('window.__ready && __ward.twin.open',60000);
  await p.ev(`window.w=__ward;window.g=w.game; g.unlock('all'); g.episode.auto=true;g.thin.enabled=true;
    Object.assign(g.save.data.will.got,{call:1,stay:1});
    for(const id of ['striking','warding','embercraft','frostcraft','shaping','mending','will'])g.skills.set(id,20);
    document.querySelector('[data-key=mouseLook] button[data-v=true]').click();1`);
  await check("!document.querySelector('#bBook').hidden");
  const [x,y] = await p.ev("(()=>{const r=bBook.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()");
  await p.send('Input.dispatchMouseEvent',{type:'mouseMoved',x,y});
  await check("shortcutHints.textContent.includes('K Skills')");
  await p.shot('/tmp/wardhover.png');
  await check("!shortcutHints.textContent");
  for (const type of ['mousePressed','mouseReleased']) await p.send('Input.dispatchMouseEvent',{type,x:550,y:360,button:'left',clickCount:1});
  await p.sleep(400);
  console.log('input',await p.ev('[w.settings.raw.mouseLook,w.input.looking,!!document.pointerLockElement,document.elementFromPoint(550,360).id,g.busy,g.paused,w.player.hold]'));
  await check('w.input.looking');
  await key('H'); await check("shortcutHints.textContent.includes('B / K')");
  await p.shot('/tmp/wardkeys.png');
  for (const [k,page] of [['K','skills'],['M','spells'],['I','pockets'],['L','skills']]) {
    await key(k); await check(`g.book.isOpen && !w.input.looking && document.querySelector('#book [aria-selected=true]').dataset.tab==='${page}'`);
  }
  await check("document.querySelector('.heroLevel').open");
  await key('L'); await check('!g.book.isOpen && w.input.looking');
  await key('P'); await check('!panel.hidden && !w.input.looking');
  await key('K'); await check('!g.book.isOpen');
  await key('P'); await check('panel.hidden && w.input.looking');
  await key('T'); await check('w.player.sprint');
  await check("g.will.mode==='call'");
  await key('G'); await check("w.twin.world==='magic'&&!w.twin.switching");
  await p.ev("g.fight.mobs.clear();g.fight.fill();1");
  await check("g.will.mode==='leave'");
  await key('H'); await p.shot('/tmp/wardkeys_dark.png');
  await key('G'); await check("w.twin.world==='real'&&!w.twin.switching");
  assert.deepEqual(p.log.filter(l=>l.startsWith('EXCEPTION')),[]);
  console.log('ALL PASSED');
} finally {await p.close();}

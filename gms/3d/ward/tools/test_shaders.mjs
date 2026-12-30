// PORT=... node tools/test_shaders.mjs <CHROME port> [place,place]: does every shader compile, at the start, in the other world, in third person. The game itself does not ask (js/main.js, checkShaderErrors)
import { openPage, sleep } from './lib_cdp.mjs';
const [port = '9251', only = 'ward,home,station,unit,bush,park,road,site,docks'] = process.argv.slice(2), p = await openPage(+port); let bad = 0, seen = 0;
await p.before(`(()=>{const P=WebGL2RenderingContext.prototype,l=P.linkProgram,c=P.compileShader;window.__bad=[];window.__made=0;P.compileShader=function(s){c.call(this,s);__made++;if(!this.getShaderParameter(s,this.COMPILE_STATUS)){const t=this.getShaderSource(s)||'';__bad.push((t.match(/SHADER_NAME (\\S+)/)||[])[1]+': '+String(this.getShaderInfoLog(s)).slice(0,120))}};P.linkProgram=function(q){l.call(this,q);if(!this.getProgramParameter(q,this.LINK_STATUS))__bad.push('link: '+String(this.getProgramInfoLog(q)).slice(0,120))}})()`);
const ok = (n, c, i = '') => { seen++; if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, i); }, faults = async n => { const l = JSON.parse(await p.ev('JSON.stringify(__bad.splice(0))')); ok(n, !l.length, l.length ? JSON.stringify(l) : await p.ev('__made') + ' shaders'); };
for (const place of only.split(',')) {
  await p.go(`index.html?fresh=1&story=off&place=${place}`); if (!await p.until('window.__ready===true&&__ward.stage', 60000)) { ok(place + ': opens', false); continue; }
  const magic = await p.until('__ward.twin.open', 20000); await sleep(1500); await faults(place + ': start');
  await p.ev(`document.querySelector('#bView')?.click();1`); await sleep(1200); for (let i = 0; i < 4; i++) { await p.ev('__ward.rig.yaw+=1.57;1'); await sleep(500); } await faults(place + ': third person');
  if (magic) { await p.ev(`__ward.game.episode.call('magic',{});1`); const there = await p.until(`__ward.twin.world==='magic'&&!__ward.twin.switching`, 20000); await sleep(1500); if (there) await faults(place + ': other world'); else ok(place + ': goes over', false); }
}
if (!seen) { bad++; console.log('FAIL nothing checked'); } console.log(bad ? bad + ' FAILED' : 'ALL PASSED'); await p.close(); process.exit(bad ? 1 : 0);

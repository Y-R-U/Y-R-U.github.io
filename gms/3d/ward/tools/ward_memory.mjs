// node tools/ward_memory.mjs 9244 [screenshot-directory]
import { openPage } from './lib_cdp.mjs';
import { COUNT } from './lib_mem.mjs';
for(const props of ['original','compact']) {
  const p=await openPage(+(process.argv[2]||9244),{w:384,h:692,dpr:2.8125});
  try {
    await p.before(COUNT);
    await p.cache(false);
    await p.go('index.html?quality=high&story=off&fresh=1&place=ward&props='+props);
    if(!await p.until('window.__ready',45000))throw Error('Ward did not start '+p.log.slice(-4));
    await p.ev("__ward.game.episode.auto=false;__ward.game.thin.enabled=false;__ward.pose({x:.2,z:2.6,yaw:.45,pitch:-.15,view:'first'});1");
    await p.sleep(1700);
    const {tex,buf,rb,most}=await p.ev('JSON.parse(JSON.stringify(__mem))');
    const mib=n=>+(n/1048576).toFixed(2);
    console.log(props,{textures:mib(tex),buffers:mib(buf),targets:mib(rb),total:mib(tex+buf+rb),peak:mib(most)},await p.ev('__ward.renderer.info.render.triangles'),p.log.filter(x=>/^EXCEPTION|^error/.test(x)).slice(0,2));
    if(process.argv[3])await p.shot(process.argv[3]+'/'+props+'.jpg');
  }finally{await p.close()}
}

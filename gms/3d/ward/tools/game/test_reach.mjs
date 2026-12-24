// node tools/game/test_reach.mjs [port] [place ...]: everything that can lie broken can be put right by somebody on foot, whatever it fell against or under
import { player } from './lib.mjs';
const [port = '9244', ...list] = process.argv.slice(2);
let bad = 0; for (const place of list.length ? list : ['home', 'bush', 'park', 'ward', 'station', 'unit']) {
  const g = await player({ port, query: `fresh=1&story=off&npc=mobs&place=${place}` }), r = JSON.parse(await g.ev(`(async()=>{
    const w=__ward,t=w.twin,G=w.game,{createNav,boundsOf}=await import('./js/mobs/nav.js'),out=[];G.episode.auto=false;G.thin.enabled=false;window.requestAnimationFrame=()=>0;
    for(let run=0;run<8;run++){t.sim.repairAll('debug');t.settle();const s=w.stage.place.spawns,start=Object.values(s)[0];w.player.teleport(start.x,start.z);let seed=run*77+5;const R=()=>(seed=seed*16807%2147483647)/2147483647;
      for(const e of t.sim.list()){if(e.home.x===start.x)continue;const a=R()*6.283;t.sim.hit(e.id,run>5?e.max*(.3+.5*R()):999,{x:Math.sin(a),z:Math.cos(a)},'debug')}t.settle();const n=createNav({world:w.world,...boundsOf(w.world)}),all=t.sim.list().filter(e=>e.step).length;let spots=[];
      const flood=()=>{n.ready();const c=.2,W=n.W,D=n.D,hw=W*c/2,hd=D*c/2,seen=new Uint8Array(W*D),q=[];const from=[start,...Object.values(s)];for(const f of from){const p=n.nearestFree(f.x,f.z,.24);if(!p)continue;const o=n.openCell(p.x,p.z,.235);if(o>=0&&!seen[o]){seen[o]=1;q.push(o)}}for(let i=0;i<q.length;i++){const o=q[i],x=o%W,z=o/W|0;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const u=x+a,v=z+b;if(u<0||v<0||u>=W||v>=D)continue;const k=v*W+u;if(seen[k])continue;const X=(u+.5)*c-hw,Z=(v+.5)*c-hd;if(n.space(X,Z)<.235)continue;seen[k]=1;q.push(k)}}return q.map(o=>[(o%W+.5)*c-hw,((o/W|0)+.5)*c-hd])};
      let left=t.sim.list().filter(e=>e.step),round=0,tried=0;while(left.length&&round++<12){spots=flood();const now=left.filter(e=>e.step&&spots.some(([x,z])=>Math.abs(x-e.x)<4&&Math.abs(z-e.z)<4&&G.tidyFrom(e.id,x,z)));if(!now.length)break;for(const e of now)t.sim.repair(e.id,'debug',true);tried+=now.length;left=t.sim.list().filter(e=>e.step)}
      out.push({all,rounds:round,left:left.map(e=>e.id+'@'+e.x.toFixed(1)+','+e.z.toFixed(1)+' '+e.step)})}return JSON.stringify(out)})()`));
  g.ok(`${place}: nothing stays broken`, r.every(q => !q.left.length), r.map(q => `${q.all} broken, ${q.left.length} left${q.left.length ? ': ' + q.left.slice(0, 12).join(' | ') : ''}`)); if (g.errors.length) console.log(g.errors.slice(0, 3)); bad += r.some(q => q.left.length); await g.close();
}
console.log(bad ? 'FAILED' : 'ALL PASSED'); process.exit(bad ? 1 : 0);

// Up and down a hill of up to 18 degrees that also falls to the side: do the soles lie on the ground, do they stay there, does the body keep its height over the ground under it?
//   node tools/people_move/check_slope.mjs PORT [who,who] [1,2]      LAYER=./other/index.js: the same with another copy of the layer
import { openPage } from '../lib_cdp.mjs';
export const LIMITS = { deep: 1.6, float: 0.8, gap: 1.5, slide: 1, drop: 16 };      // cm a sole goes under the ground; cm the lower foot is over it; cm between ground and sole of a flat standing foot, on the average of its points; cm it slides; cm the hips are lower over the ground under them than when standing
const [port = '9271', who = 'gardener', sets = '2'] = process.argv.slice(2), p = await openPage(port, { w: 300, h: 300, dpr: 1 }); let fails = 0; await p.cache(false);
for (const id of who.split(',')) for (const set of sets.split(',')) {
  await p.go(`dev_people_move.html?still=1&bare=1&act=slope&who=${id}${set === '2' ? '&set=2' : ''}${process.env.LAYER ? '&layer=' + process.env.LAYER : ''}`); await p.until('window.__ready', 60000);
  const x = await p.ev(`(async()=>{const T=await import('three'),P=__who.after,B=P.rig.B,m=P.meshes[0],g=m.geometry,SI=g.attributes.skinIndex,SW=g.attributes.skinWeight,names=m.skeleton.bones.map(b=>b.name),feet=[[],[]],v=new T.Vector3(),w=new T.Vector3();let low=9;const A=g.attributes.position;for(let i=0;i<A.count;i++)low=Math.min(low,A.getY(i));
   for(let i=0;i<A.count;i++){let k=0;for(let j=1;j<4;j++)if(SW.getComponent(i,j)>SW.getComponent(i,k))k=j;const n=names[SI.getComponent(i,k)];if(/^(foot|ball)_/.test(n)&&A.getY(i)<low+0.022)feet[n.endsWith('_l')?0:1].push(i)}
   const r={deep:0,float:0,gap:0,slide:0,drop:0},t0={},put=(k,x,t)=>{if(x>r[k]){r[k]=x;t0[k]=+t.toFixed(2)}},was=[null,null],lg=P.move.steps.leg;__act('after');const hip=()=>{B.thigh_l.getWorldPosition(v);B.thigh_r.getWorldPosition(w);v.add(w).multiplyScalar(.5);return v.y-__hill(v.x,v.z)};P.object.updateMatrixWorld(true);const h0=hip();
   for(let i=0;i<17*60;i++){const t=i/60;__drive(1/60);P.object.updateMatrixWorld(true);const lows=feet.map((l,f)=>{let lo=9,sum=0;for(const q of l){m.getVertexPosition(q,v);v.applyMatrix4(m.matrixWorld);const c=v.y-__hill(v.x,v.z);lo=Math.min(lo,c);sum+=Math.abs(c)}if(lg[f].on&&Math.abs(lg[f].pitch)<.02){put('gap',sum/l.length*100,t);B[f?'ball_r':'ball_l'].getWorldPosition(v);if(was[f])put('slide',Math.hypot(v.x-was[f][0],v.z-was[f][1])*100,t);else was[f]=[v.x,v.z]}else was[f]=null;return lo});
    put('deep',-Math.min(...lows)*100,t);put('float',Math.min(...lows)*100,t);put('drop',(h0-hip())*100,t)}return {r,t0}})()`);
  if (typeof x === 'string') { console.log(x); fails++; continue; } const bad = Object.keys(LIMITS).filter(k => x.r[k] > LIMITS[k]); if (bad.length || p.log.length) fails++;
  console.log(bad.length ? 'FAIL' : 'ok  ', id.padEnd(9), 'set', set, Object.entries(x.r).map(([k, v]) => `${bad.includes(k) ? '*' : ''}${k} ${v.toFixed(2)}@${x.t0[k]}`).join('  '), p.log.slice(0, 2).join(' '));
}
console.log(fails ? 'FAILED' : 'ALL PASSED'); await p.close(); process.exit(fails ? 1 : 0);

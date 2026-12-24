// What hips and legs may do in a turn: every turn from -180 to 180 in steps of 15, standing, out of a walk, setting off, and a short way there and back.
//   node tools/people_move/check_hips.mjs PORT [who,who] [1,2]      MODULE=./other/index.js: the same with another copy of the layer      ALL=1: the worst of every kind
import { openPage } from '../lib_cdp.mjs';
export const LIMITS = { in: 34, out: 48, cross: 20, over: 0.0, gap: 0.085, pelvis: 62, knee: 78, slide: 1, lean: 14, drop: 10 };      // degrees the thigh turns in and out, and leans over the middle; metres one ankle is past the other; metres between the bones of the legs; degrees from pelvis to foot; degrees a knee points away from its foot; cm; cm the hips are outside the line between two standing feet, for 0.3 s while they hardly move; cm the hips go down
const [port = '9271', who = 'nurse,doctor,visitor,frank', sets = '1,2'] = process.argv.slice(2), p = await openPage(port, { w: 300, h: 300, dpr: 1 }); let fails = 0; await p.cache(false);
const probe = `window.hips=async()=>{const T=await import('three'),V=T.Vector3,Q=T.Quaternion,P=__who.after,B=P.rig.B,S=P.meshes[0].parent.scale.x,o=P.object,D=180/Math.PI,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));o.parent.updateMatrixWorld(true);P.setPose('stand',{},true);
 const legs=['l','r'].map((s,i)=>({g:i?-1:1,t:B['thigh_'+s],c:B['calf_'+s],f:B['foot_'+s],b:B['ball_'+s],h:new V,k:new V,a:new V,toe:new V,ax:B['calf_'+s].position.clone().normalize(),was:new V,step:P.move.steps.leg[i]})),q=new Q,qi=new Q,v=new V,w=new V,x=new V,u=new V,out={};
 const gap=(a,b,c,d)=>{let m=9;for(let i=0;i<=8;i++)for(let j=0;j<=8;j++){v.lerpVectors(a,b,i/8);w.lerpVectors(c,d,j/8);m=Math.min(m,v.distanceTo(w))}return m};
 for(const kind of ['stand','turn','start','short','line'])for(let d=-180;d<=180;d+=15){if(kind==='line'&&d)continue;const m={in:0,out:0,cross:0,over:-9,gap:9,pelvis:0,knee:0,slide:0,lean:0,drop:0,steps:0},at={},put=(k,x,t,low)=>{if(low?x<m[k]:x>m[k]){m[k]=x;at[k]=+t.toFixed(2)}};
  const n={x:0,z:0,yaw:0,h:0,path:[]};o.position.set(0,0,0);o.rotation.y=0;P.move.snap();P.look(null);const r=d/D;let n0=0;const hist=[];for(const l of legs)l.on=false;
  for(let i=0;i<600;i++){const t=i/60-1.5;
   if(i===30&&(kind==='turn'||kind==='line')){n.path=[[0,1.05+2.2]]}
   if(i===90){n0=P.move.steps.steps;if(kind==='stand')n.yaw=r;else if(kind==='turn'){n.path=[[n.x+Math.sin(r)*2.2,n.z+Math.cos(r)*2.2]];n.yaw=r}else if(kind!=='line'){const l=kind==='start'?2:0.8;n.path=[[Math.sin(r)*l,Math.cos(r)*l]];n.yaw=kind==='short'?0:r}}
   let left=1.05/60,sp=0;while(n.path.length&&left>0){const[a,b]=n.path[0],dx=a-n.x,dz=b-n.z,e=Math.hypot(dx,dz),k=Math.min(1,left/(e||1));if(e>.01)n.h=Math.atan2(dx,dz);n.x+=dx*k;n.z+=dz*k;sp=1.05;left-=e;if(k===1)n.path.shift()}
   o.position.set(n.x,0,n.z);const e=wrap((sp?n.h:n.yaw)-o.rotation.y);o.rotation.y+=Math.sign(e)*Math.min(Math.abs(e)*(1-Math.exp(-5/60)),3.2/60);P.update(1/60,sp);o.updateMatrixWorld(true);if(i<60)continue;
   B.pelvis.getWorldQuaternion(q);qi.copy(q).invert();u.set(0,0,1).applyQuaternion(q);const py=Math.atan2(u.x,u.z);
   for(const l of legs){l.t.getWorldPosition(l.h);l.c.getWorldPosition(l.k);l.f.getWorldPosition(l.a);l.b.getWorldPosition(l.toe);
    v.copy(l.k).sub(l.h).applyQuaternion(qi);put('cross',Math.atan2(-l.g*v.x,Math.hypot(v.y,v.z))*D,t);const a=l.t.quaternion,tw=wrap(2*Math.atan2(l.ax.x*a.x+l.ax.y*a.y+l.ax.z*a.z,a.w))*D*-l.g;put('in',-tw,t);put('out',tw,t);
    const fy=l.step.yaw;put('pelvis',Math.abs(wrap(fy-l.step.splay-py))*D,t);
    x.copy(l.a).sub(l.h).normalize();v.copy(l.k).sub(l.h);v.addScaledVector(x,-v.dot(x));if(v.length()>0.045*S)put('knee',Math.abs(wrap(Math.atan2(v.x,v.z)-fy))*D,t);
    if(l.step.on&&l.on&&l.step.pitch>-.02){const e=Math.hypot(l.toe.x-l.was.x,l.toe.z-l.was.z)*100;put('slide',e,t)}else l.was.copy(l.toe);l.on=l.step.on}
   {const[a,b]=legs.map(l=>l.step);if((a.on||b.on)&&P.move.steps.speed<.35){const s=P.move,dx=b.x-a.x,dz=b.z-a.z,k=Math.max(0,Math.min(1,((s.x-a.x)*dx+(s.z-a.z)*dz)/(dx*dx+dz*dz)));hist.push(Math.hypot(s.x-a.x-dx*k,s.z-a.z-dz*k)/S*100)}else hist.length=0;if(hist.length>=18)put('lean',Math.min(...hist.slice(-18)),t);put('drop',-B.Root.position.y*100,t)}const[a,b]=legs;v.copy(a.a).sub(b.a).applyQuaternion(qi);put('over',-v.x/S,t);put('gap',Math.min(gap(a.h.clone().lerp(a.k,.35),a.k,b.h.clone().lerp(b.k,.35),b.k),gap(a.k,a.a,b.k,b.a),gap(a.k.clone(),a.k,b.k,b.a),gap(a.k,a.a,b.h.clone().lerp(b.k,.35),b.k),gap(a.h.clone().lerp(a.k,.35),a.k,b.k,b.a))/S,t,true)}
  m.steps=P.move.steps.steps-n0;out[kind+' '+d]={m,at}}return out}`;
for (const id of who.split(',')) for (const set of sets.split(',')) {
  await p.go(`dev_people_move.html?still=1&bare=1&act=turn&who=${id}${set === '2' ? '&set=2' : ''}`); await p.until('window.__ready', 60000);
  if (process.env.MODULE) await p.ev(`(async()=>{__who.after.move.off();const {attach}=await import(${JSON.stringify(process.env.MODULE)});attach(__who.after)})()`);
  await p.ev(probe + ';0'); const r = await p.ev('hips()'); let bad = 0; const kinds = {};
  for (const k in r) { const { m, at } = r[k], kind = k.split(' ')[0], w = kinds[kind] ||= {}; for (const f in LIMITS) { const low = f === 'gap', x = m[f]; if (!w[f] || (low ? x < w[f][0] : x > w[f][0])) w[f] = [+x.toFixed(f === 'over' || f === 'gap' ? 3 : 1), k.split(' ')[1] + '@' + at[f]]; if (low ? x < LIMITS[f] : x > LIMITS[f]) bad++; } }
  if (bad) fails++; console.log(bad ? 'FAIL' : 'ok  ', id, 'set', set, bad, 'over the limit;', 'steps standing', [15, 30, 45, 90, 135, 180, -180].map(d => r['stand ' + d].m.steps).join(' ')); if (bad || process.env.ALL) for (const k in kinds) console.log('    ', k.padEnd(6), Object.entries(kinds[k]).map(([f, x]) => `${(f === 'gap' ? x[0] < LIMITS[f] : x[0] > LIMITS[f]) ? '*' : ''}${f} ${x[0]} (${x[1]})`).join('  '));
}
if (p.log.length) console.log(p.log.join('\n').slice(0, 1000)); console.log(fails ? 'FAILED' : 'ALL PASSED'); await p.close(); process.exit(fails ? 1 : 0);

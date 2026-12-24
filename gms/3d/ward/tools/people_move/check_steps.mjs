// Do feet on the floor stand still? Turns and walks dev_people_move.html through at 60 and 30 pictures a second and measures the soles themselves, not what the code says about them.
//   node tools/people_move/check_steps.mjs PORT [more, e.g. '&set=2&who=doctor']
import { spawnSync } from 'node:child_process'; import { openPage } from '../lib_cdp.mjs';
const [port = '9271', more = ''] = process.argv.slice(2), p = await openPage(port, { w: 300, h: 300, dpr: 1 }); let fails = 0; await p.cache(false);
for (const act of ['turn', 'walk']) {
  await p.go(`dev_people_move.html?still=1&bare=1&act=${act}${more}`); await p.until('window.__ready', 60000);
  await p.ev(`window.probe=async(mode,fps,end)=>{const T=await import('three'),P=__who[mode],m=P.meshes[0],g=m.geometry,SI=g.attributes.skinIndex,SW=g.attributes.skinWeight,names=m.skeleton.bones.map(b=>b.name),V=new T.Vector3(),feet=[[],[]];
   for(let i=0;i<g.attributes.position.count;i++){let k=0;for(let j=1;j<4;j++)if(SW.getComponent(i,j)>SW.getComponent(i,k))k=j;const n=names[SI.getComponent(i,k)];if(/^(foot|ball)_/.test(n)&&g.attributes.position.getY(i)<0.045)feet[n.endsWith('_l')?0:1].push(i)}
   __act(mode);const was=feet.map(l=>l.map(()=>null));let drift=[],float=0,deep=0,deepAt=0,shakeAt=0,floatAt=0,knee=9,n=0,both=0,jump=0,head=null;const r={},B=P.rig.B;const hv=new T.Vector3();let hl=null,hvl=null,shake=0;
   for(let t=0;t<end;t+=1/fps){__drive(1/fps);n++;P.object.updateMatrixWorld(true);const low=[9,9];feet.forEach((l,f)=>l.forEach((i,k)=>{m.getVertexPosition(i,V);V.applyMatrix4(m.matrixWorld);low[f]=Math.min(low[f],V.y);const w=was[f][k];if(V.y<0.004){if(w){const d=Math.hypot(V.x-w[0],V.z-w[1]);w[2]=Math.max(w[2],d);w[3]++}else was[f][k]=[V.x,V.z,0,1,t]}else if(w){if(w[3]>2)drift.push([w[2],t,f,w[4]]);was[f][k]=null}}));
    if(Math.min(...low)>float){float=Math.min(...low);floatAt=t}if(Math.min(...low)<deep){deep=Math.min(...low);deepAt=t}if(low[0]<0.004&&low[1]<0.004)both++;B.head.getWorldPosition(hv);if(hl){const v=hv.clone().sub(hl).multiplyScalar(fps);if(hvl){const s=v.clone().sub(hvl).length()*fps;if(s>shake){shake=s;shakeAt=t}}hvl=v}hl=hv.clone()}
   was.flat().forEach(w=>{if(w&&w[3]>2)drift.push([w[2],end,9,w[4]])});drift.sort((a,b)=>b[0]-a[0]);const cm=x=>+(x*100).toFixed(2);return {frames:n,worst:cm(drift[0][0]),at:drift[0][1].toFixed(2),since:drift[0][3].toFixed(2),foot:drift[0][2],p95:cm(drift[Math.floor(drift.length*.05)][0]),float:cm(float),floatAt:floatAt.toFixed(2),deep:cm(deep),deepAt:deepAt.toFixed(2),headJerk:+shake.toFixed(1),jerkAt:shakeAt.toFixed(2),steps:P.move?.steps.steps}}`);
  for (const [mode, fps] of [['before', 60], ['after', 60], ['after', 30]]) { const r = await p.ev(`probe('${mode}',${fps},${act === 'turn' ? 20 : 18})`), ok = mode === 'before' || r.worst < 1 && r.float < 1 && r.deep > -1.2; if (!ok) fails++; console.log(mode === 'before' ? '    ' : ok ? 'ok  ' : 'FAIL', act, mode, fps + '/s, cm:', JSON.stringify(r)); }
}
if (p.log.length) console.log(p.log.join('\n').slice(0, 1000)); await p.close();
// hips and crossed legs, every turn from -180 to 180
{ const q = new URLSearchParams(more), r = spawnSync(process.execPath, [new URL('./check_hips.mjs', import.meta.url).pathname, port, q.get('who') || 'nurse', q.get('set') || '1'], { encoding: 'utf8' }); console.log((r.stdout + r.stderr).split('\n').filter(l => l && l !== 'ALL PASSED' && l !== 'FAILED').join('\n')); if (r.status) fails++; }
console.log(fails ? 'FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);

// node tools/game/test_tap_walls.mjs [port] [places]: third person, indoors and out, seen from every side: a finger on the visible floor of the hero's own room means that floor, never a wall that has been cut away
import { player, sleep } from './lib.mjs';
const [port = '9242', which = 'ward,home,station,unit,road,bush,park'] = process.argv.slice(2), W = '__ward'; let bad = 0; const say = (n, v, x = '') => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', n, x); };
for (const place of which.split(',')) {
  const g = await player({ port, out: '.', size: [384, 692], query: `fresh=1&story=off&npc=mobs&place=${place}` }), { ev, until } = g; await until('window.__ready===true', 60000); await ev(`${W}.game.episode.auto=false;${W}.setView('third');1`); await sleep(1200);
  const spots = await ev(`(()=>{const P=${W}.stage.place,b=P.spawns,l=[];for(const k in b){const s=b[k];if(!l.some(q=>Math.hypot(q[0]-s.x,q[1]-s.z)<1))l.push([s.x,s.z])}return l.slice(0,8)})()`); let floor = 0, wrong = 0, where = {};
  for (const [x, z] of spots) for (const zoom of [0.3, 0.6]) for (let k = 0; k < 8; k++) {
    await ev(`${W}.pose({x:${x},z:${z},yaw:${k * Math.PI / 4 + 0.05},zoom:${zoom}});1`); await sleep(130);
    const r = await ev(`(()=>{const w=innerWidth,h=innerHeight,c=${W}.camera,o=c.position,P=${W}.stage.place,p=${W}.player.pos,room=P.roomAt?.(p.x,p.z),rs=${W}.world.rects,d=${W}.world,H=d.depth;let n=0,m=0;for(let j=0;j<12;j++)for(let i=0;i<9;i++){const px=(i+.5)/9*w,py=(.16+j*.065)*h,v=o.clone().set(px/w*2-1,1-py/h*2,.5).unproject(c).sub(o);if(v.y>=-.02)continue;v.normalize();let t=0;const G=P.groundAt||(()=>0);while(t<60&&o.y+v.y*t>G(o.x+v.x*t,o.z+v.z*t))t+=.03;const x=o.x+v.x*t,z=o.z+v.z*t,open=r=>P.rooms[r]?.open;if(t>=60||Math.hypot(x-p.x,z-p.z)>18||!d.free(x,z,.02)||(P.roomAt?P.roomAt(x,z)!==room&&!(open(room)&&open(P.roomAt(x,z))):0))continue;const q=${W}.walk.touched(px,py);if(q?.at)continue;n++;if(!q||Math.hypot(q.x-x,q.z-z)>.15)m++}return [n,m]})()`);
    floor += r[0]; wrong += r[1]; if (r[1]) where[`${x},${z}`] = (where[`${x},${z}`] || 0) + r[1];
  }
  say(`${place}: the floor one sees is the floor one means`, floor > 200 && wrong <= floor * 0.01, `${wrong} of ${floor} wrong ${JSON.stringify(where)}`); say(`${place}: no errors`, !g.errors.length, g.errors.slice(0, 2).join(' ')); await g.close();
}
console.log(bad ? 'FAILED ' + bad : 'ALL PASSED'); process.exit(bad ? 1 : 0);

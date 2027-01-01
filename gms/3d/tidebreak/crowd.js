// Scatter once on a repeating strip. Keep each runner's neighbours as the strip
// advances, including across the seam. No neighbour searches during rendering.
const length=48, radius=.308, cell=.32, rows=150, cols=16
const strip=[], bins=Array.from({length:rows*cols},()=>[])
let seed=789
function random(){return (seed=seed*16807%2147483647)/2147483647}
function occupied(x,z,col,row){
 for(let i=-1;i<=1;i++){
  const offset=((row+i+rows)%rows)*cols
  for(let c=Math.max(0,col-1);c<=Math.min(cols-1,col+1);c++){
   for(const other of bins[offset+c]){
    const dz=Math.abs(z-other.z)
    if((x-other.x)**2+Math.min(dz,length-dz)**2<radius**2)return true
   }
  }
 }
 return false
}
for(let attempt=0;attempt<40000&&strip.length<1570;attempt++){
 const x=random()*5.12-2.56,z=random()*length
 const col=Math.floor((x+2.56)/cell),row=Math.floor(z/cell)
 if(occupied(x,z,col,row))continue
 const runner={x,z,scale:.281+.059*random(),angle:(random()-.5)*.65,phase:random()*6.28}
 bins[row*cols+col].push(runner)
 strip.push(runner)
}

export function reserves(front,tail,travel,time,leader,king,hits,unit,enemy=1){
 const shift=travel%length
 for(const p of strip){
  const depth=(p.z-shift+length)%length
  const z=front-depth
  if(z<tail)continue
  // Let the leading edge taper towards the active attackers.
  const edge=.24+.55*Math.abs(p.x)+.27*Math.sin(3*p.x+time*1.8)
  if(depth<edge)continue
  let x=p.x+.044*Math.sin(time*3.4+p.phase)+.12*Math.sin(p.z*1.9+time)
  let turn=p.angle
  if(leader){
   const dx=x-leader.x,dz=z-leader.z
   const reach=Math.max(0,1-(dz/4.2)**2)
   const gap=(king?2.13:1.51)*reach
   if(gap>0){
    const side=dx<0?-1:1
    x+=side*gap*Math.max(0,1-Math.abs(dx)/3)
    turn-=side*dz*.15*reach
    if(Math.abs(x)>2.83)continue
   }
  }
  let height=0
  if(depth<4)for(const b of hits){
   const d=(x-b.x)**2+(z-b.z)**2
   const u=1-b.life/b.duration
   if(d<b.size*b.size*.23*u)height=Math.max(height,Math.sin(u*Math.PI)*b.size*.31)
  }
  unit(x,z-height*.77,p.scale,turn+height*4,enemy,0,false,depth>2.45,height)
 }
}

import * as T from '../../lib/three/0.160.0/three.module.js'
import {machine,build,soldier,colours} from './models.js?v=19'
const scene=new T.Scene(),cam=new T.PerspectiveCamera(48,1,.08,490)
export const renderer=new T.WebGLRenderer({canvas:document.querySelector('canvas'),antialias:true,alpha:false})
const quality=document.getElementById('quality')
try{quality.value=localStorage.getItem('tidebreak.quality')==='eco'?'eco':'full'}catch{}
function resolution(){
 renderer.setPixelRatio(Math.min(devicePixelRatio,quality.value==='eco'?1:1.75))
}
quality.onchange=()=>{
 try{localStorage.setItem('tidebreak.quality',quality.value)}catch{}
 resolution()
 window.dispatchEvent(new Event('resize'))
}
resolution()
const clock={value:0},motion={value:0},map=new Map(),point=new T.Vector3()
const sky=0x92dfff
scene.background=new T.Color(sky)
scene.fog=new T.Fog(sky,30,72)
scene.add(new T.HemisphereLight(0xf0f7ff,0xffdecf,1.84))
let sun=new T.DirectionalLight(0xfff3db,2.25)
sun.position.set(-6,10,5);scene.add(sun)
const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.62})
const kit=paint.clone()
kit.roughness=.41
kit.metalness=.16
const rim=new T.DirectionalLight(0x9feaff,2.05)
rim.position.set(3,4,-5);scene.add(rim)
// One small repeating fleck texture for lacquer, metal and cloth.
kit.map=tex(128,128,c=>{
 c.fillStyle='#fafafa';c.fillRect(0,0,128,128)
 for(let i=0;i<3700;i++){
  c.fillStyle=i%2?'#91919128':'#ffffffac'
  c.fillRect(Math.random()*128,Math.random()*128,1+Math.random()*1.5,1)
 }
})
kit.onBeforeCompile=s=>{
 s.uniforms.time=clock;s.uniforms.motion=motion
 s.vertexShader='uniform float time,motion; attribute float stride;\n'+s.vertexShader.replace('#include <begin_vertex>',`
 vec3 transformed=position;
 float stepPhase=time*14.+instanceMatrix[3].x*18.+instanceMatrix[3].z*2.;
 if(stride>13.5){
   // Thruster plumes pulse along the exhaust axis.
   transformed.z+=.07*sin(time*17.+position.x*1.72);
 }else if(stride>12.5){
   float a=time*21.;
   vec2 tail=position.yz-vec2(.94,-1.193);
   transformed.yz=vec2(.94,-1.193)+mat2(cos(a),sin(a),-sin(a),cos(a))*tail;
 }else if(stride>11.5){
   float a=time*12.;
   transformed.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xz;
 }else if(stride>9.5){
   // Alternate leg assemblies, keeping each planted until its return stroke.
   float phase=time*6.8+instanceMatrix[3].x+(stride<10.5?0.:3.141593);
   transformed.z+=.15*sin(phase);
   transformed.y+=.142*max(0.,cos(phase));
 }else if(stride>8.5){
   // Storm wings hinge at the back. Keep the lower trailing edges clear.
   float angle=.32*sin(time*5.);
   vec2 wing=vec2(abs(position.x)-.34,position.y-1.);
   transformed.x=sign(position.x)*(.34+wing.x*cos(angle)-wing.y*sin(angle));
   transformed.y=1.+wing.x*sin(angle)+wing.y*cos(angle);
 }else if(stride>7.5){
   // Spirit flames stream away from the floating caster.
   float drift=sin(time*4.+position.y*4.+position.x*3.);
   transformed.x+=.066*drift;
   transformed.y+=.102*sin(time*3.+position.x*2.);
 }else if(stride>6.5){
   float beat=sin(time*3.+sign(position.x)*1.57);
   transformed.y+=.145*beat;
   transformed.z+=.144*beat;
 }else if(stride>5.5){
   float wave=time*3.6+position.x*3.+position.z*4.;
   float reach=smoothstep(.34,1.28,length(position.xz));
   transformed.x+=.083*reach*cos(wave);
   transformed.y+=.102*reach*sin(wave)*smoothstep(.1,.6,position.y);
 }else if(stride>4.5){
   // A ripple travelling down the lizard's tail.
   transformed.x+=.14*smoothstep(.42,1.41,-position.z)*sin(time*8.+position.z*3.);
 }else if(stride>3.5){
   // Sway the serpent above its coiled base.
   float rise=smoothstep(.39,1.49,position.y);
   transformed.x+=.09*rise*sin(time*3.2+position.y*.8);
   transformed.y+=.039*rise*cos(time*3.2);
 }else if(stride>2.5){
   // Hydraulic claws swing around their shoulder pivots.
   float angle=.16*sin(time*4.);
   vec2 arm=vec2(abs(position.x)-.78,position.z-.23);
   transformed.x=sign(position.x)*(.78+arm.x*cos(angle)-arm.y*sin(angle));
   transformed.z=.23+arm.x*sin(angle)+arm.y*cos(angle);
   transformed.y+=.06*cos(time*4.);
 }else if(stride>1.5){
   float angle=.49*sin(time*7.);
   float x=abs(position.x)-.18;
   transformed.x=sign(position.x)*(.18+x*cos(angle)-(position.y-.84)*sin(angle));
   transformed.y=.84+x*sin(angle)+(position.y-.84)*cos(angle);
 }else{
 float swing=sin(stepPhase)*stride*motion;
 transformed.z+=swing*(.42-position.y)*.53;
 transformed.y+=max(0.,cos(stepPhase)*stride)*.14*motion;
 transformed.y+=abs(sin(stepPhase))*.046*motion;
 }
 `)
}
function tex(w,h,draw){
 let a=document.createElement('canvas');a.width=w;a.height=h
 // Android can evict offscreen canvases together with the WebGL context.
 // Keep the actual pixel bytes so Three can upload them again on restoration.
 const ctx=a.getContext('2d',{willReadFrequently:true})
 draw(ctx,w,h)
 const bytes=new Uint8Array(ctx.getImageData(0,0,w,h).data.buffer)
 const t=new T.DataTexture(bytes,w,h)
 t.flipY=true;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
 t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter
 t.generateMipmaps=true;t.needsUpdate=true
 return t
}
const floor=tex(512,512,c=>{
 c.fillStyle='#827e89';c.fillRect(0,0,512,512)
 for(let y=0;y<512;y+=64)for(let x=y%128?-64:0;x<512;x+=128){
  c.fillStyle='#ede5d8';c.beginPath();c.roundRect(x+1,y+1,126,62,5);c.fill()
  c.fillStyle=['#c0bdbe','#c9c6c5','#d5cfc8','#c9c5c3'][Math.random()*4|0]
  c.beginPath();c.roundRect(x+2,y+4,125,59,4);c.fill()
 }
 for(let i=0;i<16000;i++){
  c.fillStyle=i%2?'#ffffff25':'#36294412';c.fillRect(Math.random()*512,Math.random()*512,Math.random()*4,1.6)
 }
 for(let x of [0,512,123,389]){
  let g=c.createLinearGradient(x-29,0,x+29,0)
  g.addColorStop(0,'#13376000');g.addColorStop(.5,'#16315c45');g.addColorStop(1,'#13376000')
  c.fillStyle=g;c.fillRect(x-29,0,58,512)
  c.fillStyle=x===123?'#0a91e5':'#ffba23';c.fillRect(x-3,0,6,512)
  c.fillStyle='#fff5d6';c.fillRect(x-1,0,2,512)
 }
})
floor.wrapT=T.RepeatWrapping;floor.repeat.y=10
const bridge=new T.Group();scene.add(bridge)
const road=new T.Mesh(new T.PlaneGeometry(10.8,108),new T.MeshBasicMaterial({map:floor}))
road.rotation.x=-Math.PI/2;road.position.z=-35;bridge.add(road)
const walls=build(),rocks=build()
for(let side of [-1,1]){
 let x=side*5.6
 walls.box('#606380',x,-.69,-35,.56,2,108)
 walls.box('#fcdfa9',x,.32,-35,.58,.09,108)
 for(let z=-80;z<17;z+=2){
  walls.box('#ddd5c6',x,.427,z,.64,.18,1.97)
  walls.box('#aaa6ac',x,.64,z,.53,.36,.76)
  if(z%8===0){
   walls.box('#253960',x,.89,z,.73,1.33,.73)
   walls.box('#ffb937',x,1.55,z,.82,.17,.82)
   walls.ring('#ffdf76',x,1.86,z,.01,.34,.5,4)
   walls.box(side<0?'#1474fd':'#ff9500',x,.969,z+.38,.46,.91,.04)
  }
 }
 for(let i=0;i<110;i++){
  let x=side*(9+Math.random()*30),z=13-Math.random()*68,h=Math.random()*5+.3
  rocks.ring('#456686',x,-1,z,1,2,h,6)
  rocks.ring('#41ac89',x,h*.5-1,z,.89,1.05,.28,6)
  if(i%4===0){
   rocks.ring('#eee1c9',x,h*.5,z,.86,1.1,4,8)
   rocks.ring('#1960a2',x,h*.5+3,z,0,1.28,2.5,8)
   rocks.box('#173355',x,h*.5+1,z+.89,.27,.64,.06)
  }
 }
}
const rail=new T.Mesh(walls.finish(),paint);bridge.add(rail)
const lookout=build()
for(let side of [-1,1]){
 for(let i=0;i<4;i++){
  let x=side*(2.8+i*1.83),z=-13+i*1.2,h=[1.65,1.25,2.23,1.4][i]
  lookout.ring('#506588',x,-.74,z,1,1.65,2,7)
  lookout.ring('#27b997',x,.25,z,.96,1.1,.32,7)
  lookout.ring('#fae5c7',x,h*.5,z,.52,.67,h,8)
  lookout.ring('#2e69a4',x,h+.55,z,.015,.73,1.21,8)
  lookout.box('#244273',x,h-.29,z+.528,.145,.33,.05)
  lookout.ring('#ffc645',x,h+1.21,z,.067,.067,.14,6)
 }
}
const towers=new T.Mesh(lookout.finish(),paint);scene.add(towers)
const islands=new T.Mesh(rocks.finish(),paint);scene.add(islands)
const sea=new T.Mesh(new T.PlaneGeometry(240,240),new T.ShaderMaterial({
 uniforms:{time:clock,storm:{value:0}},vertexShader:`varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
 fragmentShader:`varying vec3 p;uniform float time,storm;uniform vec3 coast[4];void main(){
 vec2 a=p.xz;float s=time*.75;
 float f=sin(a.x*3.+sin(a.y*4.+s))+sin(a.y*6.+s)+cos(7.*a.x+3.*a.y-s);
 float edge=abs(a.x)-5.9;
 vec3 c=mix(coast[0],coast[1],.52+.12*f+.3*cos(a.y*.7+a.x*.55));
 c=mix(c,coast[2],smoothstep(2.5,2.95,f)+.58*(1.-smoothstep(.05,.85,edge+f*.16)));
 c=mix(c,c*vec3(.76,.4,.83)+vec3(.09,.01,.12),storm);
 gl_FragColor=vec4(mix(c,mix(coast[3],vec3(.22,.18,.51),storm),smoothstep(27.,65.,length(p-cameraPosition))),1.);}`}))
sea.rotation.x=-Math.PI/2;sea.position.y=-.89;scene.add(sea)
import {courseScenery} from './biomes.js?v=19'
const scenery=courseScenery({scene,islands,road,sea,sun,rim,build,paint})
const base=build()
for(let [y,t,b,h,color] of [[-.55,2.05,2.3,1,'#17315b'],[-.11,2.21,2.22,.12,'#ffa924'],[-.05,2.14,2.2,.12,'#3e6182'],[.014,1.66,1.7,.02,'#ffc23a'],[.03,1.59,1.6,.023,'#234065']])base.ring(color,0,y,0,t,b,h,48)
const podium=new T.Mesh(base.finish(),paint);scene.add(podium)
const shadow=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:tex(64,64,c=>{
 let g=c.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#081027ca');g.addColorStop(.65,'#08122e71');g.addColorStop(1,'#00132900');c.fillStyle=g;c.fillRect(0,0,64,64)
})})
function batch(g,m,n){
 let mesh=new T.InstancedMesh(g,m,n);mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.count=0;mesh.frustumCulled=false;scene.add(mesh);return mesh
}
const shadows=batch(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),shadow,3100)
const effects=batch(new T.BoxGeometry(),new T.MeshBasicMaterial(),900)
function put(mesh,x,y,z,w,h,d,angle=0,col){
 // Yaw is the only rotation in these batches. Write the scaled axes directly.
 const i=mesh.count++,offset=i*16,m=mesh.instanceMatrix.array
 const c=Math.cos(angle),s=Math.sin(angle)
 m[offset]=c*w;m[offset+2]=-s*w
 m[offset+5]=h
 m[offset+8]=s*d;m[offset+10]=c*d
 m[offset+12]=x;m[offset+13]=y;m[offset+14]=z
 // InstancedMesh initializes all remaining entries to the identity matrix.
 if(col)mesh.setColorAt(i,col)
}
export function fx(x,y,z,w,h,d,a,color){if(effects.count<900)put(effects,x,y,z,w,h,d,a,color)}
const sparkTint=new T.Color(0x148fff)
const titans=new Set(['kraken','colossus','stormdragon','necromancer'])
const fixedSkins=new Set([...titans,'crab','eel','leech','viper','wisp','turtle','phoenix'])
export function unit(x,z,size,angle,color,gun=0,boss=false,lite=false,y=0){
 const id=boss===true?'king':boss||'soldier'
 const key=lite?color+100:id==='soldier'?color*16+gun:fixedSkins.has(id)?id:id+color+(id==='armour'?gun:'')
 let m=map.get(key)
 if(!m){
  const body=id==='soldier'||id==='king'||id==='armour'
  const geometry=body?soldier(colours[color],gun,id==='king',lite,id==='armour'):machine(id,colours[color])
  m=batch(geometry,kit,lite?2600:256)
  map.set(key,m)
 }
 put(m,x,y,z,size,size,size,angle)
 if(id==='wisp')glow(x,y+.8*size,z,size*(2.48+.22*Math.sin(clock.value*6)),sparkTint)
 if(!lite||z>-16){
  const span=id==='crab'||id==='eel'||titans.has(id)?size*1.65:size
  put(shadows,x+.1*size,Math.min(y,.055)+.014,z,1.71*span,1,1.2*span)
 }
 return m.geometry.attributes.position.count/3
}
const signs=[],labels=new Map()
const gateStyles=[
 ['#56efff','#005bfa','SQUAD'],['#fff884','#ff9100','POWER'],
 ['#ff99ff','#7023eb','WEAPON'],['#45ffca','#007e6b','SPECIAL'],
 ['#4ef9ff','#2651b9','HARPOON'],['#df88ff','#321eb3','ARC RIFLE'],
 ['#ffbd48','#da1f0e','FLAMETHROWER'],['#92fff1','#006775','RAILGUN'],
 ['#ccff54','#018134','PLASMA CANNON'],['#ff8796','#98133b','MISSILE SWARM'],
 ['#ea5fff','#240546','GRAVITY CANNON'],['#fff7b3','#e26026','ORBITAL LASER']
]
function label(str,type,caption){
 let key=type+':'+str+':'+caption
 if(labels.has(key))return labels.get(key)
 let map=tex(256,176,c=>{
  const [a,b,title]=gateStyles[type]
  let g=c.createLinearGradient(0,0,0,176);g.addColorStop(0,a);g.addColorStop(1,b)
  c.fillStyle=g;c.fillRect(0,0,256,176)
  c.strokeStyle='#fffc';c.lineWidth=6;c.strokeRect(4,4,248,168)
  c.fillStyle='#fff4';c.beginPath();c.moveTo(0,0);c.lineTo(130,0);c.lineTo(0,120);c.fill()
  c.textAlign='center';c.textBaseline='middle';c.lineJoin='round'
  c.fillStyle='white';c.strokeStyle='#081935'
  for(let [txt,y,font] of [[str,73,96],[caption||(type===2&&!str.startsWith('×')?'LOCK':title),143,30]]){
   c.font='1000 '+font+'px system-ui';c.lineWidth=font*.13;c.strokeText(txt,128,y,228);c.fillText(txt,128,y,228)
  }
 })
 // Bound the cache of changing lock numbers. Keep visible panels intact.
 if(labels.size>=64)for(const [old,mat] of labels){
  if(signs.some(m=>m.children[0]?.material===mat))continue
  labels.delete(old);mat.map.dispose();mat.dispose();break
 }
 let mat=new T.MeshBasicMaterial({map});labels.set(key,mat);return mat
}
const frame=build()
for(let i of [-1,1]){
 frame.box('#202e4a',i*1.092,.82,0,.153,1.65,.28)
 frame.box('#ffa926',i*1.092,1.61,0,.22,.19,.34)
 frame.box('#394965',i*1.092,.15,0,.29,.3,.51)
}
const casing=frame.finish(),panel=new T.PlaneGeometry(2.06,1.55)
let active=0
export function gate(x,z,str,type,caption){
 let m=signs[active++]
 if(!m){
  m=new T.Mesh(casing,paint);scene.add(m);signs.push(m)
  const face=new T.Mesh(panel,label(str,type,caption));face.position.set(0,.872,.108);face.rotation.x=-.43;m.add(face)
 }
 m.visible=true;m.position.set(x,0,z);m.children[0].material=label(str,type,caption)
}
export function begin(mode,t,dist,zoom,qty,storm=false,stage=1){
 let play=mode==='run',lab=mode==='lab',ratio=innerWidth/innerHeight
 clock.value=t;motion.value=play||lab&&qty>1?1:0
 towers.visible=!play&&!lab;bridge.visible=play;podium.visible=!play&&(!lab||qty===1)
 islands.visible=!lab;sea.visible=!lab
 const weather=storm?0x382f82:sky
 scene.background.set(lab?0x173454:weather)
 scene.fog.color.set(weather)
 sea.material.uniforms.storm.value=storm?1:0
 sun.color.set(storm?0xcab4ff:0xfff3db)
 rim.color.set(storm?0x52eaff:0x9feaff)
 scenery(play&&!storm?stage:0,dist)
 scene.fog.near=lab?180:play?32:7;scene.fog.far=lab?300:play?64:34
 rail.position.z=dist%8;floor.offset.y=dist/10.8
 cam.aspect=ratio;cam.clearViewOffset()
 if(play){
  cam.position.set(0,19,16);cam.lookAt(0,0,-8)
  cam.fov=2*Math.atan(Math.max(.48,.242/ratio))*180/Math.PI
 }else{
  const d=lab?zoom*(qty===1?7.1:Math.sqrt(qty)*2.4):5.97
  cam.position.set(0,lab&&qty>1?d*.87:d*.312,d)
  cam.lookAt(0,qty>1&&lab?.5:.69,0)
  cam.fov=2*Math.atan(Math.max(.38,.174/ratio))*180/Math.PI
  cam.setViewOffset(innerWidth,innerHeight,0,innerHeight*(ratio>=1.3?0:lab?.063:.015),innerWidth,innerHeight)
 }
 if(lab&&qty>1)cam.fov=2*Math.atan(Math.max(.44,.31/ratio))*180/Math.PI
 cam.updateProjectionMatrix();cam.updateMatrixWorld()
 for(let m of map.values())m.count=0
 effects.count=shadows.count=flares.count=waves.count=active=0
}
export function place(el,x,y,z){
 point.set(x,y,z).project(cam)
 el.style.left=(1+point.x)*50+'%';el.style.top=(1-point.y)*50+'%'
}
export function draw(){
 for(let i=active;i<signs.length;i++)signs[i].visible=false
 for(let m of [...map.values(),effects,shadows,flares,waves]){
  m.visible=m.count>0
  if(m.count){
   m.instanceMatrix.clearUpdateRanges();m.instanceMatrix.addUpdateRange(0,m.count*16)
   m.instanceMatrix.needsUpdate=true
   if(m.instanceColor){
    m.instanceColor.clearUpdateRanges();m.instanceColor.addUpdateRange(0,m.count*3)
    m.instanceColor.needsUpdate=true
   }
  }
 }
 renderer.render(scene,cam)
}
function resize(){if(innerWidth&&innerHeight)renderer.setSize(innerWidth,innerHeight)}
export function restoreGraphics(){
 renderer.resetState()
 resize()
 for(const t of [kit.map,floor,shadow.map,flareMap])t.needsUpdate=true
 for(const mat of labels.values())mat.map.needsUpdate=true
}
addEventListener('resize',resize);resize()

// Instanced additive sprites keep the light spill local to each hit.
const flareMap=tex(64,64,c=>{
 let g=c.createRadialGradient(32,32,0,32,32,32)
 for(let [r,a] of [[0,1],[.12,.93],[.32,.39],[.6,.115],[1,0]])g.addColorStop(r,'rgba(255,255,255,'+a+')')
 c.fillStyle=g;c.fillRect(0,0,64,64)
})
const glowMat=new T.MeshBasicMaterial({map:flareMap,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
const flares=batch(new T.PlaneGeometry().rotateX(-.66),glowMat,120)
const waves=batch(new T.RingGeometry(.454,.5,36).rotateX(-Math.PI/2),new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending}),16)
export function glow(x,y,z,d,c){if(flares.count<120)put(flares,x,y,z,d,d,d,0,c)}
export function wave(x,z,d,c){if(waves.count<16)put(waves,x,.09,z,d,1,d,0,c)}

// Reuse one accessory mesh per evolution tier across the whole squad.
export function crest(level,x,y,z,size){
 const tier=level>=10?3:level>=6?2:1
 const key='crest'+tier
 let mesh=map.get(key)
 if(!mesh){
  const {ring,finish}=build(),metal=['','#35dbff','#bc63ff','#ffb411'][tier]
  ring(metal,0,0,0,.42,.37,.11,10)
  ring('#252960',0,.06,0,.405,.405,.04,10)
  for(let i=0;i<5;i++){
   const t=i*1.257,px=.34*Math.cos(t),pz=.34*Math.sin(t)
   ring(metal,px,.13,pz,.018,.127,.14*tier,4)
   if(tier>1)ring(tier===3?'#ed2856':'#52feff',px,.14+.07*tier,pz,.045,.068,.09,5)
  }
  mesh=batch(finish(),paint,8)
  map.set(key,mesh)
 }
 put(mesh,x,y,z,size,size,size,clock.value*.95)
}

import * as T from '../../lib/three/0.160.0/three.module.js'

// Sky, road and lights are sRGB. The sea writes directly to the framebuffer,
// so its palette stores the shader's original channel values without decoding.
function region(id,name,enemy,sky,road,sun,rim,deep,shallow,foam){
 const palette=new Float32Array([...deep,...shallow,...foam,sky>>16&255,sky>>8&255,sky&255])
 for(let k=9;k<12;k++)palette[k]/=255
 return {id,name,enemy,sky,road,sun,rim,palette}
}
const regions=[
 region('causeway','Suncrest',1,0x92dfff,0xffffff,0xfff3db,0x9feaff,[.015,.29,.53],[.02,.78,.79],[.9,1,1]),
 region('tropical','Palm Keys',3,0x7dedff,0xfff1c9,0xfff3d8,0x5affc5,[.01,.4,.54],[.07,.94,.69],[.89,1,.84]),
 region('volcano','Cinder Strait',4,0xff865e,0xd0a598,0xffcf97,0xff6145,[.36,.03,.07],[1,.25,.005],[1,.9,.28]),
 region('frozen','Frost Sound',1,0xbce6ff,0xc4eeff,0xe3f4ff,0x96bdff,[.075,.26,.55],[.44,.81,1],[.98,1,1]),
 region('desert','Golden Narrows',3,0xffcd92,0xffdc97,0xffe5ad,0xffbb66,[.68,.32,.16],[.99,.72,.32],[1,.89,.57]),
 region('futuristic','Neon Reach',4,0x6747ab,0x9aa5de,0xddd0ff,0x3feaff,[.04,.027,.19],[.21,.115,.61],[.24,.94,1])
]
// Match the original horizon exactly on the causeway and in Stormtide.
regions[0].palette.set([.57,.87,1],9)
export function regionFor(stage){
 return regions[Math.floor((Math.max(stage,1)-1)/10)%regions.length]
}

// A single 32-unit strip repeats along the course. The camera looks down the
// -Z axis. Recycle once the trailing edge is behind it and the far edge in fog.
const length=32
export function courseScenery({scene,islands,road,sea,sun,rim,build,paint}){
 const base=regions[0]
 const coast=sea.material.uniforms.coast={value:base.palette}
 let strip,loaded,current=base
 function activate(next){
  current=next
  road.material.color.set(next.road)
  coast.value=next.palette
  if(next===base){
   strip.visible=false
   return
  }
  if(loaded!==next){
   const geometry=landmarks(next.id,build)
   if(!strip){
    strip=new T.InstancedMesh(geometry,paint,4)
    const matrix=new T.Matrix4()
    for(let i=0;i<strip.count;i++)strip.setMatrixAt(i,matrix.makeTranslation(0,0,-i*length))
    strip.frustumCulled=false
    scene.add(strip)
   }else{
    strip.geometry.dispose()
    strip.geometry=geometry
   }
   loaded=next
  }
  strip.visible=true
 }
 return function update(stage,dist){
  const next=stage?regionFor(stage):base
  if(next!==current)activate(next)
  if(next===base)return
  // begin() supplies the default weather and visibility before this call.
  islands.visible=false
  strip.position.z=dist%length
  scene.background.set(next.sky)
  scene.fog.color.copy(scene.background)
  sun.color.set(next.sun)
  rim.color.set(next.rim)
 }
}

function landmarks(id,build){
 const {ring:R,box:B,add,finish}=build()
 const white='#f7ffff',stone='#35324d',ember='#ff6810',mint='#60fff5',gold='#ffba33'
 function palm(x,y,z,side){
  const crown=x+side*.32
  R('#8e472f',x+side*.16,y+.957,z,.095,.172,1.972,6,0,0,-side*.168)
  for(let j=0;j<7;j++){
   const a=j*2*Math.PI/7
   // A thin pointed, ridged frond. The outer layer droops at the tips.
   const leaf=new T.CylinderGeometry(0,.305,1.39,4).scale(1,1,.34)
   add(leaf,j%2?'#2bc756':'#00885b',crown+.63*Math.sin(a),y+1.974+(j%2?.14:-.086),z+.63*Math.cos(a),1.71-(j%2)*.37,a)
  }
  R('#bd632a',crown,y+1.821,z+.111,.177,.109,.251,5)
 }
 function pine(x,y,z,h){
  B('#664048',x,y+.26,z,.211,.52,.216)
  for(let j=0;j<3;j++){
   const level=y+.32+j*h*.233,r=h*(.324-j*.058)
   R('#136379',x,level+h*.177,z,0,r,h*.354,6)
   R(white,x,level+h*.222,z,0,r*.937,h*.298,6)
  }
 }
 function outcrop(x,z,i,side,far){
  const h=far?1.43+(i%3)*.73:.48+(i%3)*.153
  const r=far?2.64:1.2
  if(id==='tropical'){
   R('#176076',x,h*.5-.68,z,r*.88,r*1.32,h+1.23,7)
   R('#ffe69f',x,h-.036,z,r*.777,r,.29,7)
   R('#70cf5d',x,h+.136,z,r*.61,r*.725,.11,7)
   if(!far||i%2)palm(x,h+.14,z,side)
   else{
    B('#f2b16c',x,h+.749,z,1.404,1.121,1.409)
    R('#c65629',x,h+1.651,z,.128,1.64,.964,4)
    B('#3c2c47',x,h+.655,z+.712,.57,.948,.041)
    B('#bd6233',x,h+2.414,z,.079,1.143,.079)
    B('#ff5643',x+.315,h+2.731,z,.634,.412,.072)
   }
  }else if(id==='volcano'){
   if(far){
    // Stepped caldera with a gold lip and three descending lava streams.
    R('#372537',x,h*.5-.62,z,r*.691,r*1.42,h+1.36,7)
    R('#773238',x,h+.67,z,r*.41,r*.748,1.56,7)
    R(ember,x,h+1.399,z,r*.432,r*.498,.321,7)
    R('#ffe350',x,h+1.551,z,r*.325,r*.38,.067,7)
    for(const dx of [-1,0,1])B(ember,x+dx*.585,h+.69,z+1.412,.108,1.784,.121,-.54,0,.126*dx)
   }else{
    for(const dx of [-1,0,1]){
     const a=h+(dx?0:.694)
     R(stone,x+dx*.482,a*.5-.576,z,.359,.542,a+1.16,6)
     R(ember,x+dx*.482,a,z,.341,.364,.134,6)
     R('#502d3a',x+dx*.482,a+.151,z,.326,.345,.185,6)
    }
   }
  }else if(id==='frozen'){
   R('#3495cb',x,h*.5-.657,z,r,r*.887,h+1.252,6)
   R(white,x,h,z,r*.942,r*1.032,.245,6)
   if(far||i%2===0){
    pine(x,h+.11,z,far?3.54:2.1)
    if(far)pine(x+side*1.29,h+.11,z+.686,2.341)
   }else for(const dx of [-1,0,1]){
    const y=dx?.903:1.722
    R('#6aefff',x+dx*.405,h+y*.41,z,.236,.301,y,5,0,0,-dx*.255)
    R(white,x+dx*.548,h+y*.911+.166,z,0,.241,.398,5,0,0,-dx*.255)
   }
  }else if(id==='desert'){
   if(far){
    R('#cd7435',x,h*.5-.684,z,r,r*.949,h+1.45,6)
    R('#ffba55',x,h+.13,z,r*.964,r*1.079,.406,6)
    R('#e49d48',x,h+1.636,z,.341,r,2.644,4)
    R(gold,x,h+3.131,z,0,.365,.42,4)
   }else{
    R('#af542a',x,h*.5-.63,z,r*.73,r,h+1.262,6)
    R('#ffb958',x,h,z,r*.889,r*.872,.264,6)
    if(i%2){
     R('#248352',x,h+.957,z,.141,.181,1.658,6)
     for(const dx of [-1,1]){
      B('#339453',x+dx*.23,h+.874+dx*.142,z,.475,.193,.211)
      R('#2ba96b',x+dx*.402,h+1.113+dx*.142,z,.102,.119,.576,5)
     }
     R('#f72b59',x,h+1.81,z,.131,.061,.125,5)
    }else{
     R('#e98d4a',x,h+.972,z,.307,.54,1.754,4)
     R('#344a6d',x,h+1.773,z,.348,.45,.234,4)
     R(gold,x,h+2.102,z,0,.34,.494,4)
    }
   }
  }else{
   const accent=i%2?mint:'#ff47c9'
   const y=far?3.7+h:1.03+h
   const width=far?2.304:.915
   B('#15163e',x,y*.5-.603,z,width,y+1.206,width)
   B('#433473',x,y-.142,z,width*1.103,.271,width*1.103)
   B(accent,x,y+.032,z,width*.954,.139,width*.954)
   for(let j=0;j<4;j++)B(accent,x,y-.559-j*.36,z+width*.505,width*.675,.089,.044)
   B(accent,x-side*width*.504,y*.485,z,.034,y*.8,width*.19)
   if(far){
    B('#242555',x,y+.674,z,width*.661,1.322,width*.661)
    B(accent,x,y+1.721,z,.099,1.254,.103)
    B(white,x,y+2.39,z,.216,.219,.216)
   }else{
    add(new T.TorusGeometry(.557,.064,4,10),accent,x,y+.942,z,0,-side*.528)
    B(white,x,y+.942,z,.308,.308,.146,0,-side*.528,.785)
   }
  }
 }
 for(const side of [-1,1]){
  // Stagger near and distant silhouettes; keep every obstruction off the deck.
  for(let i=0;i<4;i++){
   const z=14.4-i*8+(side<0?2.23:0)
   outcrop(side*(7.89+.378*(i%2)),z,i,side,false)
   outcrop(side*(13.742+(i%3)*1.63),z-3.532,i,side,true)
  }
 }
 const geometry=finish()
 geometry.deleteAttribute('stride')
 return geometry
}

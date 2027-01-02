import {build} from './models.js?v=19'

// Fixed anchors for the bridge axes, paths, map labels and delivery routes.
export const outerPlots={farm:[-3.14,-3.02],ranch:[3.14,-3.02],fishery:[-3.14,3.02],restaurant:[3.14,3.02]}

export function makeOuter(e){
 const {box:B,ring:R,finish}=build()
 const cream='#fff4cc',wood='#98532d',gold='#ffbd31',navy='#183759',red='#e8432f',sand='#ffe396'
 let seed=941
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 function shore(x,z,r,hue){
  for(const [k,y,h,c] of [[1.39,-.71,.062,'#09accb'],[1.27,-.64,.059,'#17dacf'],[1.16,-.58,.064,'#b1fef0'],[1.105,-.365,.55,'#b47a51'],[1.09,-.081,.128,sand],[.936,-.019,.056,hue]]){
   R(c,x,y,z,k*r,k*r+.04,h,14)
  }
 }
 function palm(x,z,h){
  R('#458951',x,.032,z,.334,.335,.034)
  R(wood,x,h*.5,z,.057,.095,h,6)
  for(let i=0;i<5;i++){
   const a=i*1.2566
   B(i%2?'#008052':'#0aab59',x+.206*Math.sin(a),h,z+.206*Math.cos(a),.175,.09,.532,.27,a)
  }
  R('#8ad132',x,h+.109,z,.026,.236,.169,5)
 }
 function hut(x,z,c,roof){
  B(wood,x,.072,z,1.31,.113,.98)
  B(c,x,.472,z,1.146,.779,.856)
  B(navy,x,.347,z+.44,.334,.523,.054)
  for(const side of [-1,1]){
   B('#1b95c4',x+side*.397,.49,z+.439,.194,.25,.061)
   B(roof,x,.993,z+side*.281,1.394,.129,.72,side*.54)
   B(cream,x+side*.553,.47,z+.423,.074,.82,.076)
  }
  B(cream,x,1.198,z,1.439,.089,.134)
 }
 function bridge(x,z){
  const angle=Math.atan2(x,z),d=Math.hypot(x,z),u=x/d,v=z/d
  B('#f3c77f',x*.48,.036,z*.48,.394,.037,d*.823,0,angle)
  for(let i=0;i<=8;i++){
   const t=1.05+i*.176
   B(i%2?'#bb7147':'#d99862',t*u,.015,t*v,.58,.112,.159,0,angle)
   if(i%4===0)for(const side of [-1,1]){
    const xx=t*u+side*.255*v,zz=t*v-side*.255*u
    B(wood,xx,-.241,zz,.079,1.147,.079)
    B(gold,xx,.329,zz,.117,.09,.117)
   }
  }
  for(const side of [-1,1])B(cream,1.75*u+side*.255*v,.25,1.75*v-side*.255*u,.055,.058,1.46,0,angle)
 }
 function cow(x,z,colour){
  for(const dx of [-1,1])for(const dz of [-1,1])B(navy,x+dx*.207,.189,z+dz*.108,.081,.321,.081)
  B(cream,x,.406,z,.657,.373,.367)
  B(colour,x+.091,.444,z,.222,.333,.376)
  B(colour,x-.307,.542,z,.307,.299,.347)
  B('#ffb698',x-.489,.454,z,.145,.176,.291)
  for(const side of [-1,1])B(gold,x-.353,.72,z+side*.138,.066,.138,.071)
 }
 function skiff(x,z,c){
  B(wood,x,-.469,z,.58,.193,1.177)
  B(cream,x,-.358,z,.532,.042,1.127)
  R(wood,x,-.058,z,.041,.044,.73,6)
  B(c,x+.104,.028,z,.242,.504,.051)
  for(const side of [-1,1])B(c,x+side*.292,-.328,z,.059,.121,1.201)
 }
 function parasol(x,z,c){
  R(wood,x,.356,z,.044,.059,.741)
  R(cream,x,.31,z,.325,.334,.069)
  R(c,x,.764,z,.099,.482,.303,8)
  R(cream,x,.885,z,.053,.207,.128,8)
  for(const side of [-1,1])B(wood,x+side*.389,.144,z,.225,.243,.286)
 }
 for(let i=0;i<360;i++)B(i%4?'#37c7e9':'#bcf5fc',rand()*32-16,-.748,rand()*22-11,.15+rand()*.51,.023,.046)
 shore(0,0,1.21,'#7dcb69')
 R('#d79c61',0,.037,0,.893,.89,.04,12)
 R(cream,0,.117,0,.459,.542,.205,12)
 R('#1795ca',0,.243,0,.385,.385,.059,12)
 R('#78fff1',0,.393,0,.046,.079,.39,7)
 R('#66d9fa',0,.583,0,.21,.235,.062)
 R('#ceffff',0,.715,0,.029,.055,.241)
 for(const [id,[x,z]] of Object.entries(outerPlots)){
  const n=e[id]||0,side=Math.sign(x)
  shore(x,z,2.12,id==='restaurant'?'#8cce54':id==='farm'?'#a7cb4f':'#7ac650')
  for(let i=0;i<58;i++){
   const t=rand()*6.28,r=.5+rand()*1.42
   B(i%4?'#9adb65':'#fff08d',x+r*Math.cos(t),.023,z+r*Math.sin(t),.078,.042,.072)
  }
  palm(x+side*1.32,z-.68,.916)
  if(!n){
   palm(x-.81*side,z+.83,.66)
   R('#e8dd85',x,.026,z,.846,.877,.044,12)
   R(wood,x,.39,z,.033,.049,.804)
   B(cream,x+.223,.658,z,.448,.274,.038)
   continue
  }
  bridge(x,z)
  B('#e9c082',x,.04,z,.437,.029,1.398)
  if(n>=3)palm(x-.957*side,z-.94,.741)
  if(id==='farm'){
   hut(x-.329,z-.802,cream,red)
   for(let row=0;row<3;row++){
    B('#a66439',x-.593,.065,z+.036+row*.386,1.837,.054,.343)
    for(let j=0;j<6;j++){
     const xx=x-1.327+j*.289,zz=z+.043+row*.386
     R('#418f36',xx,.216,zz,.109,.066,.259,5)
     R(n>=3&&row===2?'#ff7221':gold,xx,.352,zz,.071,.127,.183,6)
    }
   }
   if(n>=2){
    R('#acd2d4',x+.763,.51,z-.957,.298,.316,1.017)
    R(red,x+.763,1.131,z-.957,.033,.352,.278)
   }
  }else if(id==='ranch'){
   hut(x+.152,z-.81,red,navy)
   for(const i of [-1,1]){
    for(const j of [-1,1])B(wood,x+i,.237,z+.393+j*.634,.089,.438,.089)
    B(cream,x+i,.32,z+.393,.064,.095,1.364)
   }
   B(cream,x,.303,z+1.027,2.08,.101,.073)
   cow(x+.374,z+.127,navy)
   if(n>=2)cow(x-.389,z+.66,wood)
   if(n>=3)for(let i=0;i<3;i++)R(gold,x+1.31,.161+i*.226,z+.256,.241,.252,.228,7)
  }else if(id==='fishery'){
   hut(x+.466,z+.213,cream,'#077fae')
   for(let i=0;i<13;i++)B(wood,x-.37-.171*i,.024,z+.326,.154,.107,.618)
   for(const i of [-1,1])B(navy,x-2.403,-.256,z+.325+i*.294,.089,1.046,.089)
   skiff(x-2.429,z+1.456,red)
   if(n>=2)skiff(x-2.529,z-.734,gold)
   if(n>=3)for(const i of [-1,1])B('#cf8231',x+i*.191,.231,z+1.071,.331,.364,.339)
  }else{
   hut(x+.28,z-.47,'#ffd26e','#c42844')
   for(let i=-3;i<=3;i++)B(i%2?red:cream,x+.28+i*.191,.617,z+.177,.191,.119,.481,.33)
   parasol(x+.635,z+.916,'#1cabb0')
   if(n>=2)parasol(x-.621,z+.754,'#ff5c2a')
   if(n>=3)for(let i=-2;i<=2;i++)B(i%2?gold:cream,x+1.383+i*.146,.463,z+.186,.146,.888,.342)
  }
 }
 return finish()
}

let ctx,bus,current,loading
const clips=['laser_small_000',null,'laser_large_002','low_frequency_explosion_000','explosion_crunch_002','force_field_001','impact_metal_001']
const buffers=[],playing=new Set()
const mix={master:80,music:42,effects:70,shots:48}
try{
 if(localStorage.getItem('tidebreak.mute')==='1')mix.master=0
 Object.assign(mix,JSON.parse(localStorage.getItem('tidebreak.mix')))
}catch{}
function apply(){
 if(!ctx)return
 for(const name of Object.keys(mix))bus[name].gain.setTargetAtTime(mix[name]/100,ctx.currentTime,.025)
}
async function load(name){
 const response=await fetch('audio/'+name+'.mp3')
 if(!response.ok)throw Error(name)
 return ctx.decodeAudioData(await response.arrayBuffer())
}
let managing=false
const musicBuffers=new Map()
export function empireMusic(active){
 managing=active
 enable()
}
function selectedTrack(){
 return picker.value==='auto'?(managing?'suncrest':'slipstream'):picker.value
}
const tracks={auto:'Auto • Orchestra in Empire',suncrest:'Suncrest • Orchestra',slipstream:'Slipstream • Electronic'}
const picker=document.createElement('select')
picker.id='soundtrack'
picker.setAttribute('aria-label','Soundtrack')
for(const [id,title] of Object.entries(tracks))picker.add(new Option(title,id))
try{
 const saved=localStorage.getItem('tidebreak.soundtrack')
 if(Object.hasOwn(tracks,saved))picker.value=saved
}catch{}
picker.onchange=()=>{
 try{localStorage.setItem('tidebreak.soundtrack',picker.value)}catch{}
 enable()
}
async function loop(){
 const id=selectedTrack()
 if(loading||current?.id===id||!mix.music||!mix.master)return
 loading=true
 try{
  const buffer=musicBuffers.get(id)??await load(id)
  musicBuffers.set(id,buffer)
  if(selectedTrack()!==id)return
  const music=ctx.createBufferSource(),gain=ctx.createGain(),now=ctx.currentTime
  music.buffer=buffer;music.loop=true;music.connect(gain);gain.connect(bus.music)
  gain.gain.setValueAtTime(0,now)
  gain.gain.linearRampToValueAtTime(1,now+.32)
  music.onended=()=>{music.disconnect();gain.disconnect()}
  music.start()
  if(current){
   current.gain.gain.cancelScheduledValues(now)
   current.gain.gain.setValueAtTime(current.gain.gain.value,now)
   current.gain.gain.linearRampToValueAtTime(0,now+.32)
   current.music.stop(now+.33)
  }
  current={id,music,gain}
 }catch{
  console.warn('Soundtrack unavailable')
  if(current&&picker.value===id)picker.value=current.id
 }finally{
  loading=false
  if(selectedTrack()!==id)loop()
 }
}
export function enable(){
 if(!window.AudioContext||!mix.master)return
 if(!ctx){
  ctx=new AudioContext()
  bus={}
  for(const name of Object.keys(mix)){
   bus[name]=ctx.createGain()
   bus[name].gain.value=mix[name]/100
   bus[name].connect(name==='master'?ctx.destination:bus.master)
  }
  clips.forEach(async (name,i)=>{
   if(name)try{buffers[i]=await load(name)}catch{}
  })
 }
 if(ctx.state!=='running')ctx.resume().catch(()=>{})
 loop()
}
addEventListener('pointerdown',enable,{once:true})
addEventListener('keydown',enable,{once:true})
document.addEventListener('visibilitychange',()=>{
 if(ctx)document.hidden?ctx.suspend():enable()
})
for(const [name,title] of Object.entries({master:'Master',music:'Music',effects:'Effects',shots:'Gunfire'})){
 const label=document.createElement('label')
 label.innerHTML=title+'<input type="range" min="0" max="100"><output></output>'
 const input=label.querySelector('input'),out=label.querySelector('output')
 input.value=mix[name];out.value=input.value+'%'
 input.oninput=()=>{
  mix[name]=+input.value;out.value=input.value+'%';enable();apply()
  try{localStorage.setItem('tidebreak.mix',JSON.stringify(mix))}catch{}
 }
 input.onchange=()=>{if(name==='shots')sound(1,.39);if(name==='effects')sound(5,.5,1.72)}
 document.getElementById('mix').append(label)
 if(name==='music')document.getElementById('mix').append(picker)
}
export function sound(i,volume=1,pitch=1){
 // The repeater uses the carbine sample with a lower pitch and softer attack.
 if(i===1){i=0;pitch*=.88;volume*=.76}
 if(!mix.master||!buffers[i]||playing.size>=14)return
 const node=ctx.createBufferSource(),gain=ctx.createGain()
 node.buffer=buffers[i];node.playbackRate.value=pitch*(.96+Math.random()*.08)
 gain.gain.value=volume
 node.connect(gain);gain.connect(i<3?bus.shots:bus.effects)
 playing.add(node);node.onended=()=>{playing.delete(node);node.disconnect();gain.disconnect()}
 node.start()
}

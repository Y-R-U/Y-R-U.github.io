let ctx,bus,muted=false
const clips=['laser_small_000','laser_retro_003','laser_large_002','low_frequency_explosion_000','explosion_crunch_002','force_field_001','impact_metal_001']
const buffers=[],playing=new Set()
const toggle=document.getElementById('sound')
try{muted=localStorage.getItem('tidebreak.mute')==='1'}catch{}
function label(){toggle.textContent=muted?'Sound off':'Sound on'}
label()
export function enable(){
 if(muted||!window.AudioContext)return
 if(!ctx){
  ctx=new AudioContext()
  bus=ctx.createGain();bus.gain.value=.58;bus.connect(ctx.destination)
  clips.forEach(async (name,i)=>{
   try{
    const response=await fetch('audio/'+name+'.mp3')
    buffers[i]=await ctx.decodeAudioData(await response.arrayBuffer())
   }catch{}
  })
 }
 if(ctx.state!=='running')ctx.resume().catch(()=>{})
}
toggle.onclick=()=>{
 muted=!muted
 try{localStorage.setItem('tidebreak.mute',muted?'1':'0')}catch{}
 label();enable()
 if(bus)bus.gain.value=muted?0:.58
}
export function sound(i,volume=1,pitch=1){
 if(muted||!buffers[i]||playing.size>=14)return
 const node=ctx.createBufferSource(),gain=ctx.createGain()
 node.buffer=buffers[i];node.playbackRate.value=pitch*(.96+Math.random()*.08)
 gain.gain.value=volume
 node.connect(gain);gain.connect(bus)
 playing.add(node);node.onended=()=>{playing.delete(node);node.disconnect();gain.disconnect()}
 node.start()
}

// Shared by the course, equipment logic and inspection screen.
export const roster={
 soldier:['Soldier','Starting infantry • pick up weapons in purple gates'],
 armour:['Guard','Plated armour • +45 HP and 25% damage resistance'],
 bike:['Motorbike','Scout bikes • +15% firepower and faster steering',1.15],
 jeep:['Jeep','Patrol jeeps • +25% firepower and 30 HP',1.25],
 tank:['Tank','Heavy armour • +50% firepower and 55 HP',1.5],
 dozer:['Bulldozer','Ram blade • +60% firepower and blocks infantry contact',1.6],
 digger:['Digger','Salvage crew • +65% firepower and 25 bonus coins',1.65],
 jet:['Jet','Strike fighters • double firepower and evade infantry',2],
 dragon:['Emberwing','Flying helper • automatic fireballs every second'],
 ram:['Breakjaw','First mini-boss • spiked siege plough'],
 mortar:['Broadside','Second mini-boss • twin naval cannons'],
 crab:['Ironclaw','Pincer strike • move to the centre'],
 eel:['Stormcoil','Electric surge • stay on the outside lanes'],
 king:['Tide King','Final boss • dodge the marked siege strikes']
}
export const multiplier=[1,1.6,2.5,2.95,3.4]
export const unlocks={armour:1,repeater:1,bike:2,cannon:3,jeep:4,dragon:5,tank:6,harpoon:7,dozer:8,arc:9,digger:10,jet:12}
export function course(runs,stage){
 const long=runs>=3,rows=long?30:16
 const rotation=stage<7?0:(stage-6)%4
 const gates=[],minis=long?[
  {at:43,id:rotation%2?'crab':'ram',hp:620},
  {at:103,id:rotation>=2?'eel':'mortar',hp:2350}
 ]:[]
 const guns={5:1,12:2,16:3,22:4},available=[0,unlocks.repeater,unlocks.cannon,unlocks.harpoon,unlocks.arc]
 const locks=[0,12,42,150,350]
 const special={3:'armour',8:'bike',14:'jeep',17:'tank',21:'dozer',24:'digger',27:'jet'}
 // Keep every gate and both encounters, but ease pressure over stages 11–15.
 const ease=Math.max(0,Math.min(1,(stage-10)/5))
 const difficulty=Math.min(stage,10)-ease*5
 const strength=1+.19*(difficulty-1)
 // The damage cap gives each mini-boss time for a first attack even with a strong squad.
 for(const [index,m] of minis.entries()){
  m.index=index
  m.hp=Math.round(m.hp*strength)
  m.maxHit=Math.ceil(m.hp/10)
 }
 for(let i=0;i<rows;i++)for(let side of [-1,1]){
  const gun=side>0&&guns[i]&&stage>=available[guns[i]]?guns[i]:0
  const specialId=side<0?special[i]:i===10||i===20?'dragon':null
  const item=specialId&&stage>=unlocks[specialId]?specialId:null
  const lock=gun?locks[gun]:item==='dragon'?32:item&&i>14?10*i:0
  const add=i===9||i===15?3:i>15?2+(i%3):1
  gates.push({x:4*side,at:6+i*5.4,gun,item,lock,add})
 }
 return {long,gates,minis,difficulty,speed:3.3+ease*.8,end:long?168:92}
}
export const weapons=['Carbine','Repeater','Sun cannon','Harpoon','Arc rifle']

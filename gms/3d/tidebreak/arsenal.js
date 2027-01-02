// Shared by the course, equipment logic and inspection screen.
export const roster={
 soldier:['Soldier','Starting infantry • pick up weapons in purple gates'],
 armour:['Guard','Plated armour • +45 HP and 25% damage resistance'],
 bike:['Motorbike','Scout bikes • +15% firepower and faster steering',1.15],
 jeep:['Jeep','Patrol jeeps • +25% firepower and 30 HP',1.25],
 tank:['Tank','Heavy armour • +50% firepower and 55 HP',1.5],
 dozer:['Bulldozer','Ram blade • +60% firepower and blocks infantry contact',1.6],
 digger:['Digger','Salvage crew • +65% firepower and 25 bonus coins',1.65],
 heli:['Helicopter','Flight • ×1.55 firepower, fast steering and evade infantry',1.55],
 mech:['Siege Mech','Stomp • ×1.6 firepower and shockwaves every 2 seconds',1.6],
 hover:['Sky Destroyer','Flight • ×1.85 firepower and a shield every 4 seconds',1.85],
 jet:['Jet','Strike fighters • double firepower and evade infantry',2],
 stealth:['Ironwing','Stealth fighter • ×2.25 firepower and evade infantry',2.25],
 rockets:['Rocket battery','Mobile launcher • ×2.5 firepower and rocket barrages',2.5],
 angel:['Ice Angel','Freezes advancing enemies for 1.2 seconds'],
 phoenix:['Phoenix','Ignites the road and scorches bosses'],
 leech:['Bloodwing','Drains enemies to heal the squad'],
 viper:['Acid Viper','Poison weakens targets for +20% damage'],
 wisp:['Volt Wisp','Electric shock • adds 150% volley damage every 1.36 seconds'],
 turtle:['Shield Turtle','Halves incoming damage for 2 seconds every 4 seconds'],
 dragon:['Emberwing','Flying helper • automatic fireballs every second'],
 ram:['Breakjaw','First mini-boss • spiked siege plough'],
 mortar:['Broadside','Second mini-boss • twin naval cannons'],
 crab:['Ironclaw','Pincer strike • move to the centre'],
 eel:['Stormcoil','Electric surge • stay on the outside lanes'],
 kraken:['Kraken','Alternating tentacle slams • cross to the clear half'],
 colossus:['Iron Colossus','Break the armour to weaken its hammer strikes'],
 stormdragon:['Storm Dragon','Lightning sweeps across three lanes • follow the flashes'],
 necromancer:['Necromancer','Summons waves of drowned guards • dodge the curse'],
 king:['Tide King','Final boss • dodge the marked siege strikes']
}
export const phaseMoves={
 king:'Twin siege',kraken:'Tidal crush',colossus:'Fault line',
 stormdragon:'Thunder cage',necromancer:'Drowned legion'
}
const milestoneBosses=['kraken','colossus','stormdragon','necromancer']
export function bossFor(stage){
 if(stage%10===0)return milestoneBosses[(stage/10-1)%4]
 // Keep early farming routes familiar. Then interleave recurring challengers with the King.
 if(stage<16||stage%2)return 'king'
 return milestoneBosses[Math.floor((stage-16)/2)%4]
}
export const gunIds={repeater:1,cannon:2,harpoon:3,arc:4,flamethrower:5,railgun:6,plasma:7,missiles:8,gravity:9,orbital:10}
export const weapons=['Carbine','Repeater','Sun cannon','Harpoon','Arc rifle','Flamethrower','Railgun','Plasma cannon','Missiles','Gravity gun','Orbital laser']
export const multiplier=[1,1.6,2.5,2.95,3.4,3.8,4.2,4.6,5,5.4,6]
// Rows and lock strength indexed by gun ID. Keep each weapon on a fixed row.
const rowsByGun=[0,6,13,17,23,10,16,20,25,27,29]
const locks=[0,12,42,150,350,80,140,220,420,500,600]
export const petIds=['dragon','angel','phoenix','leech','viper','wisp','turtle']
export const unlocks={armour:1,repeater:1,bike:3,cannon:5,jeep:7,dragon:10,tank:13,harpoon:16,dozer:20,arc:24,digger:30,heli:32,angel:35,flamethrower:40,jet:50,phoenix:60,railgun:65,stealth:75,mech:80,plasma:85,leech:90,rockets:100,missiles:110,viper:125,gravity:150,wisp:150,hover:175,turtle:200,orbital:250}
// The trial uses the original stage 9 loan kit and route.
const trial={armour:1,repeater:1,bike:2,cannon:3,jeep:4,dragon:5,tank:6,harpoon:7,dozer:8,arc:9,digger:10,jet:12}
export function course(runs,stage,event=false,mods){
 // Owners of the Barbed harpoon from the original shop keep its weapon gate.
 const ownsHarpoon=mods?.harpoon==='on'||mods?.harpoon==='off'
 const requirements=event?trial:ownsHarpoon?{...unlocks,harpoon:1}:unlocks
 const long=runs>=3,rows=long?30:16
 const rotation=stage<7?0:(stage-6)%4
 const gates=[],minis=long?[
  {at:43,id:rotation%2?'crab':'ram',hp:620},
  {at:103,id:rotation>=2?'eel':'mortar',hp:2350}
 ]:[]
 const guns={}
 for(const [key,id] of Object.entries(gunIds)){
  if(stage>=requirements[key])guns[rowsByGun[id]-1]=id
 }
 const special={3:'armour',8:'bike',14:'jeep',17:'tank',19:'heli',21:'dozer',22:'mech',24:'digger',25:'hover',27:'jet',28:'stealth',29:'rockets'}
 const companions={2:'wisp',6:'turtle',7:'angel',10:'dragon',13:'phoenix',18:'leech',20:'dragon',23:'viper'}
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
  const gun=side>0?guns[i]||0:0
  const specialId=side<0?special[i]:companions[i]
  const item=specialId&&stage>=requirements[specialId]?specialId:null
  const lock=gun?locks[gun]:item==='dragon'?32:item&&side>0?Math.max(5,i*6):item&&i>14?10*i:0
  const add=i===9||i===15?3:i>15?2+(i%3):1
  gates.push({x:4*side,at:6+i*5.4,gun,item,lock,add})
 }
 return {long,gates,minis,difficulty,speed:3.3+ease*.8,end:long?168:92}
}

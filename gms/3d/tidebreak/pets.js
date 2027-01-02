import {petIds,unlocks} from './arsenal.js?v=19'

export const projects={
 sanctuary:{name:'Pet sanctuary',land:12,store:1,cost:25000,effect:'Train all unlocked companions and evolve their skills.'},
 nursery:{name:'Hatchery',land:16,store:2,cost:55000,effect:'Pair two trained pets to hatch a starter companion.'},
 lodge:{name:'Twin lodges',land:18,store:3,cost:90000,effect:'Deploy with two starter pets.'},
 tower:{name:'Sky tower',land:22,store:3,cost:180000,effect:'Deploy with three starter pets.'}
}
export function requirement(save,id){
 const {land,store}=projects[id]
 if((save.island.land||0)<land)return 'Island Lv '+land
 if((save.island.petstore||0)<store)return 'Pet Store Lv '+store
 if(id!=='sanctuary'&&!save.island.sanctuary)return 'Build sanctuary'
 if(id==='tower'&&!save.island.lodge)return 'Build lodges'
 return ''
}
export const capacity=s=>s.island?.tower?3:s.island?.lodge?2:1
export function buildFacility(save,id){
 const p=projects[id]
 if(!p||save.island[id]||requirement(save,id)||save.coins<p.cost)return false
 save.coins-=p.cost
 save.island[id]=1
 return true
}
export const available=(s,id)=>petIds.includes(id)&&(s.stage>=unlocks[id]||!!s.mods?.[id])
export const rank=n=>n>=10?'Legendary':n>=6?'Epic':n>=3?'Rare':'Common'
export const tuition=n=>1200*(n+1)**2
export function train(save,id){
 const n=save.training?.[id]||0
 if(!save.island.sanctuary||!available(save,id)||n>=10||save.coins<tuition(n))return false
 save.coins-=tuition(n)
 save.training??={}
 save.training[id]=n+1
 return true
}
export const hatchCost=38000
export function parents(save){
 return petIds.filter(id=>available(save,id)&&save.training?.[id]>=3)
}
// The hatchling inherits the first parent's species. Both parents remain available.
export function breed(save,id,mate){
 const eligible=parents(save)
 if(!save.island.nursery||save.mods?.[id]||id===mate||!eligible.includes(id)||!eligible.includes(mate)||save.coins<hatchCost)return false
 save.coins-=hatchCost
 save.mods??={}
 save.mods[id]='off'
 return true
}
export function equipPet(save,id){
 if(!petIds.includes(id)||!save.mods?.[id])return false
 if(save.mods[id]==='on'){save.mods[id]='off';return true}
 const active=petIds.filter(k=>save.mods[k]==='on')
 if(active.length>=capacity(save))save.mods[active[0]]='off'
 save.mods[id]='on'
 return true
}

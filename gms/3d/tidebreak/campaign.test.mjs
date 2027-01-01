import test from 'node:test'
import assert from 'node:assert/strict'
import {resumeCampaign,empireReady,completeRun} from './campaign.js'
function campaign(stage=1,land=0){
 const save={stage,island:{land}}
 resumeCampaign(save)
 return save
}
test('practice wins never count for Empire and three full victories need not be consecutive',()=>{
 for(const practiceWins of [0,1,2,3]){
  let save=campaign()
  for(let i=0;i<3;i++)assert.equal(completeRun(save,i<practiceWins),false)
  assert.equal(save.fullWins,0)
  for(const win of [false,true,false,true,false]){
   assert.equal(completeRun(save,win),false)
   save=JSON.parse(JSON.stringify(save))
   resumeCampaign(save)
   assert.equal(empireReady(save),false)
  }
  assert.equal(completeRun(save,true),true)
  assert.equal(completeRun(save,true),false)
  assert.equal(empireReady(save),true)
 }
})
test('existing islands stay accessible and old saves retain guaranteed wins',()=>{
 assert.equal(empireReady(campaign(2,1)),true)
 assert.equal(empireReady(campaign(7)),true)
 const save=campaign(6)
 assert.equal(save.fullWins,2)
 assert.equal(empireReady(save),false)
 assert.equal(completeRun(save,true),true)
})

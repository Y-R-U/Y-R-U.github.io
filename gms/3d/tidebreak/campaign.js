// Older saves recorded total wins (stage - 1) but not which wins were in practice.
// Credit every guaranteed full win. Existing islands keep access.
export function resumeCampaign(save){
 save.runs??=save.stage-1
 save.fullWins??=Math.max(0,save.stage-1-3)
}
export function empireReady(save){
 return save.island.land>0||(save.runs>=3&&save.fullWins>=3)
}
export function completeRun(save,won){
 const ready=empireReady(save)
 if(won){
  if(save.runs>=3)save.fullWins++
  save.stage++
 }
 save.runs++
 return !ready&&empireReady(save)
}

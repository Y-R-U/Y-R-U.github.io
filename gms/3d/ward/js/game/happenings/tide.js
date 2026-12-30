// The clock belongs to the west cargo stack. Follow its twin if a blow moves it.
import { BOARD } from '../../places/docks/plan.js';
export default {
  id:'tide',places:['docks'],
  create(C) {
    const D=C.game.save.data.docks ||= {};
    return {
      update(){},
      offer(){
        if(!D.signed || D.paid || C.fight.engaged || C.fight.down || C.twin.switching)return null;
        const e=C.sim.get('freightbox3');
        if(!e)return null;
        if(C.magic && !D.wound && C.far(e.x,e.z)<1.7) return {
          text:'Wind the clock',icon:'hand',at:e,need:1.1,bend:true,top:true,
          done(){D.wound=true;C.sound('metal_knock',{rate:1.4});C.think('tick','There. Eight of them were keeping time. This one was keeping it to itself.',true);C.save();}
        };
        if(C.real && D.wound && !e.step && C.far(BOARD.x,BOARD.z)<1.7) return {
          text:'Sign the tally',icon:'read',at:BOARD,need:.85,
          done(){if(D.paid)return;D.paid=true;C.game.found('watch');C.game.skills.gain('mending',60);
            C.game.say('Nell','All nine. Take the little one. It runs fast, but so do you.','happen',0);C.save();}
        };
        return null;
      }
    };
  }
};

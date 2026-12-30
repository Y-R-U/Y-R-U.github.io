export const PLACEMENTS = [], MOBS = [];
const n = {};
function put(type,x,z,rot=0,variant=1,kind,level=11) {
  const bay = n[type] = (n[type] || 0) + 1;
  PLACEMENTS.push({type,bay,x,z,rot,variant,place:'docks'});
  if (kind) MOBS.push({kind,twin:type+bay,level});
}
const E = Math.PI/2;
// Offset rows leave a central haul road and a second route behind each stack.
for (const s of [-1,1]) {
  put('freight',s*9,7.9,-s*E,s<0?1:2);
  put('freight',s*14.1,3.2,0,s<0?3:4);
  put('freight',s*6,0.5,0,s<0?4:1);
  put('freight',s*13.1,-6.2,-s*E,s<0?2:3);
  put('pallet',s*10.4,5.7,0.08);
  put('pallet',s*14,-3.6,0.4);
  put('cablereel',s*12,1.6,0.2,1,'rat');
  put('generator',s*9.3,-1.7,s*0.15,1,'thorn',13);
  put('barrier',s*5.4,-4.5,s*0.2);
  put('cone',s*4.1,-4.5);
  put('cone',s*2.3,6);
  put('drum',s*4.8,5.6,0,1,'rat',10);
  put('drum',s*4,5.9,0,2);
  put('drum',s*8.2,-8.4,0,1,'thorn',14);
  put('drum',s*9,-8.5,0,2);
  put('drum',s*9.2,-7.6);
  put('freightbox',s*3.1,2.5,0.12,1,'mouse',10);
  put('freightbox',s*10.3,2.8,0.1,2,'rat',12);
  put('freightbox',s*10.3,4.1,-0.06,s<0?3:1);
  put('freightbox',s*12.4,-9.5,s*0.3,2,'mouse',12);
  put('freightbox',s*14,-9.3,s*0.14);
  put('freightbox',s*15,-1.9,0.05,1,'thorn',13);
  put('freightbox',s*15.2,7.6,s*0.3,2);
  put('freightbox',s*8.6,0.3,s*0.05);
}
put('trestle',4.4,10.2,0);
put('plasticchair',5.8,10.4,2.7);
put('bucket',6.8,10.5);
put('cablereel',-5.4,10.35,0.32);
export const AFTERMATH = [['drum1',2,1,0],['freightbox1',3,0,1],['cone2',1,1,0]];

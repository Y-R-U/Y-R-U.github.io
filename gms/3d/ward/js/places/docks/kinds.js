import { KINDS_SITE } from '../site/kinds.js';
export const shared = ['pallet','cablereel','generator','barrier','cone','drum','trestle','plasticchair','bucket'];
export const KINDS_DOCKS = {
  ...Object.fromEntries(shared.map(k=>[k,KINDS_SITE[k]])),
  freight:{hp:120,mode:'fixed',rects:()=>[{x:0,z:0,w:2.44,d:6.06}]},
  freightbox:{hp:48,mode:'topple',h:0.94,shove:0.12,turn:0.3,falls:[0,1,2,3],rects:()=>[{x:0,z:0,w:1.08,d:0.94}]},
};

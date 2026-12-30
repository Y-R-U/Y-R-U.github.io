// Harbour Road. Distances are metres, north is -z. Leave the northern apron clear.
export const MAP = { x:640, z:-330, yaw:0 };
export const BOUNDS = { w:34, d:24, h:6, wall:0.2 };
export const SUN = { dir:[0.6,0.68,-0.42], color:[11.8,10.2,7.9] };
export const GATE = {x:0,z:11.7}, BOARD = {x:-2.6,z:10.65};
export const EDGE = [
  { x:0,z:-11.88,w:34,d:0.24 }, { x:0,z:11.88,w:34,d:0.24 },
  ...[-1,1].map(s=>({x:s*16.88,z:0,w:0.24,d:24})),
  {x:BOARD.x,z:BOARD.z,w:1.75,d:0.22},
  ...[-13,-6,0,6,13].map(x=>({x,z:-11.3,w:0.55,d:0.55})),
].map(r=>({...r,rot:0,tag:'land'}));
export const SPAWNS = {
  start:{ x:0,z:9.6,yaw:-0.09 }, west:{x:-9,z:1.4,yaw:1.4},
  east:{x:10,z:-3,yaw:-0.85}, apron:{x:1,z:-5,yaw:-0.15},
};

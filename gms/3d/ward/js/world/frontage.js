// Two independently streamed public approaches. The gates keep the place's
// story checks, save state and combat on the other side of the fence.
import { S, CELL, signUV } from './surfaces.js';
import { shrub, clump, hedge } from './plants.js';
import { rng } from './map.js';

function strip(k, x0, x1, z0, z1, y, layer, colour) {
  k.mat(layer, colour);
  for (let x = x0; x < x1; x += 5) for (let z = z0; z < z1; z += 5) {
    const u = Math.min(x + 5, x1), v = Math.min(z + 5, z1);
    k.quad([x,y,v], [u,y,v], [u,y,z], [x,y,z], 'm', [0,0,0]);
  }
}
function fence(k, a, b, z, high) {
  const h = high ? 1.68 : 1.02, n = Math.ceil((b - a) / 2.5);
  k.solid(a, z - .09, b, z + .09, h);
  for (let i = 0; i <= n; i++) {
    const x = a + i * (b - a) / n, end = a + (i + 1) * (b - a) / n;
    k.mat(S.timber, '#77604b').box(x-.07, -.1, z-.07, x+.07, h+.08, z+.07, 'y');
    if (i === n) break;
    if (high) k.mat(S.timber, '#a18c73').box(x, -.1, z-.04, end, h, z+.04, 'yxX');
    else for (const y of [.34,.84]) k.box(x,y,z-.04,end,y+.13,z+.04,'xX');
  }
}
function sign(k, park) {
  k.mat(S.timber, '#694630');
  for (const x of [-.68,.68]) k.box(x-.06,-.1,-.08,x+.06,1.86,.08,'y');
  k.box(-.89,.89,-.1,.89,1.82,.1,'').solid(-.89,-.1,.89,.1,1.82);
  k.mat(S.sign, '#fff').quad([.83,.94,-.11],[-.83,.94,-.11],[-.83,1.77,-.11],[.83,1.77,-.11],signUV(park ? 'park' : 'walk'));
}
function seat(k) {
  k.solid(-1,-.32,1,.32,.88);
  for (const x of [-.78,.78]) k.mat(S.metal,'#344c47').box(x-.05,0,-.26,x+.05,.46,.23,'y').box(x-.05,.4,.2,x+.05,.98,.28,'y');
  k.mat(S.timber,'#be8051');
  for (let i=0; i<4; i++) k.box(-1,.46,i*.14-.32,1,.51,i*.14-.2,'');
  for (const y of [.62,.81]) k.box(-1,y,.14,1,y+.15,.2,'');
}
function garden(k, g, r) {
  // Green pergola with cream trim and climbing roses.
  for (const x of [-1.8,1.8]) {
    for (const z of [-1.2,1.2]) {
      k.mat(S.brick,'#9c634e').box(x-.24,0,z-.24,x+.24,.76,z+.24,'y');
      k.mat(S.render,'#f5e2bc').box(x-.27,.76,z-.27,x+.27,.86,z+.27,'y');
      k.mat(S.paint,'#275745').box(x-.11,.86,z-.11,x+.11,3,z+.11,'y');
      for (let i=0;i<5;i++) clump(g,x,z,.6,.65,CELL.rose,'#ffdfcc',r,.8+i*.4);
    }
    k.mat(S.paint,'#2c5842').box(x-.1,2.88,-1.9,x+.1,3.08,1.9,'');
    hedge(g, x-.22,x+.22,-.1,.33,.86,'#a9ce86',r);
  }
  for (let i=-4;i<=4;i++) k.mat(S.paint,'#fae5bc').box(-2.28,3.08,i*.4-.05,2.28,3.22,i*.4+.05,'');
  for (let i=0;i<14;i++) shrub(g, (r()<.5?-1:1)*(1+r()),r()*3-1.5,.55,.44,CELL.rose,'#ffe2cc',r,3.18);
}
// A distant version of the park's pelican fountain, using the street materials.
function fountain(k) {
  const tier = (y, h, a, b, c) => k.mat(S.render,c).tube([[0,y,0],[0,y+h,0]],u=>a+(b-a)*u,16,true);
  tier(0,.4,1.8,1.8,'#ad9981');
  tier(.4,.13,1.91,1.91,'#d2c1a6');
  tier(.53,.01,1.61,1.61,'#68b4b0');
  tier(.53,.54,.26,.15,'#c4b496');
  tier(1.07,.21,.2,.78,'#d9c6a9');
  tier(1.28,.24,.22,.19,'#b8a78e');
  k.mat(S.metal,'#8e7956').tube([[-.31,1.75,0],[0,1.72,0],[.23,1.8,0]],u=>.23-Math.abs(.5-u)*.39,7,true);
  k.tube([[.13,1.76,0],[.12,2.08,0],[.24,2.16,0],[.57,2.08,0]],u=>u===1?.018:.075,6,true);
  for (let i=0;i<8;i++) k.at(0,0,0,i*Math.PI/4,()=>k.mat(S.plain,'#a1d7dc').tube([[.72,1.28,0],[.94,1.24,0],[1.12,1.03,0],[1.27,.53,0]],.02,4));
}
function bridge(k, g, r) {
  strip(k,-10,10,-1.94,1.94,.054,S.pane,'#4b9189');
  for (let i=0;i<24;i++) {
    const z = -2.4 + i*.2;
    k.mat(S.timber,i%3?'#a47752':'#b28861').box(-1.25,.065,z,1.25,.14,z+.19,'yxX');
  }
  k.floor(-1.25,-2.4,1.25,2.4,.14);
  for (const side of [-1,1]) {
    const x = side*1.19;
    k.solid(x-.08,-2.45,x+.08,2.45,1.18);
    for (let i=-2;i<=2;i++) k.mat(S.timber,'#765139').box(x-.08,0,i*1.18-.08,x+.08,1.28,i*1.18+.08,'y');
    for (const y of [.52,1.08]) k.box(x-.07,y,-2.45,x+.07,y+.11,2.45,'');
    for (let i=0;i<22;i++) {
      const u=side*(1.55+8.5*r()), z=(r()<.5?-1:1)*(1.7+r()*.7);
      clump(g,u,z,.5+r()*.52,.74,CELL.tuft,'#d0d7a0',r);
      k.mat(S.plain,'#857e6e').tube([[u,0,z],[u,.1+r()*.22,z]],t=>.34-.18*t,5,true);
    }
  }
}
export function* frontage(k, g, t, plan) {
  const {s0:a, s1:b, gate:x, entrance:e} = t, {back,path,gate} = plan;
  const park = t.place === 'park', r = rng(park?514:775);
  strip(k,a-0.01,b,back,76,.032,S.grass,park?'#dcf0bc':'#e0d8a1');
  strip(k,a,b,path-1.7,path+1.7,.062,S.asphalt,'#948d83');
  k.floor(a,path-1.7,b,path+1.7,.062);
  for (const z of [path-1.77,path+1.77]) strip(k,a,b,z-.07,z+.07,.065,S.slabs,'#dcd4c1');
  fence(k,a,e-1.32,back,true);
  fence(k,e+1.32,b,back,true);
  const edge = park ? a : b;
  k.at(edge,0,back,Math.PI/2,()=>fence(k,back-gate,0,0,false));
  yield;
  // Keep the long path open right across the tile boundary.
  for (const dir of [-1,1]) {
    const l = dir < 0 ? a : x+1.35, h = dir < 0 ? x-1.35 : b;
    fence(k,l,h,gate,false);
    fence(k,l,h,path+5,false);
    for (let u=l+1;u<h-.5;u+=1.8) {
      shrub(g,u,gate-1-r()*4,.75+r()*.65,1+r(),park?CELL.rose:CELL.broad,park?'#f6eaca':'#c4ce93',r);
      clump(g,u,path+4.7,.45,.8,park?CELL.agapanthus:CELL.tuft,'#e2e5b7',r);
    }
    k.at(x+dir*1.35,0,path+5,Math.PI/2,()=>fence(k,path+5-gate,0,0,false));
    yield;
  }
  strip(k,x-1.34,x+1.34,path+1.78,gate+14,.049,park?S.pavers:S.earth,park?'#dcb39a':'#d7b98a');
  k.floor(x-1.34,path+1.78,x+1.34,gate,.049);
  k.at(x+2.7,0,path+3.25,0,()=>sign(k,park));
  for (let u=a+5;u<b-3;u+=13) {
    if (Math.abs(u-x)<5) continue;
    k.at(u,0,path+2.7,0,()=>seat(k));
  }
  k.at(x,0,path+7.7,0,()=>park?garden(k,g,r):bridge(k,g,r));
  yield;
  if (park) k.at(x+1,0,gate+11,0,()=>fountain(k));
  for (let i=0; i<40; i++) {
    const u=a+(b-a)*r(), z=gate+3+r()*22;
    if (Math.abs(u-x)<3 && z<gate+14) continue;
    shrub(g,u,z,1+r(),park?.8+r():1.8+r()*2,CELL.broad,park?'#c4d595':'#9fbd85',r);
    if (i%10===0) yield;
  }
  k.mat(park?S.paint:S.timber,park?'#305b4a':'#886044').solid(x-1.35,gate-.08,x+1.35,gate+.08,1.18);
  for (let i=0;i<4;i++) k.box(x-1.35,.2+i*.27,gate-.05,x+1.35,.29+i*.27,gate+.05,'');
  for (const d of [-1.25,-.08,.08,1.25]) k.box(x+d-.05,.14,gate-.09,x+d+.05,1.17,gate+.09,'');
}

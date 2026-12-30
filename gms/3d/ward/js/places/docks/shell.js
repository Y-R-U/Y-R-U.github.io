import * as THREE from 'three';
import { box, cyl, merge, quad, xf } from '../../props/geo.js';
import { mat } from '../kit.js';
import { T } from '../../twin/look.js';
import { BOARD } from './plan.js';
import { harbour } from './harbour.js';
import './art.js';

// Both skies move with the switch. The distance clamp keeps the far shore
// inside the wave even when the hero starts at the opposite end of the pier.
const atmosphere = `
varying vec3 P;
uniform vec4 twMix,twWave;
uniform float twTime;
float night() {
  float edge = min(14.,length(P-twWave.xyz))-twWave.w;
  return mix(twMix.x,twMix.y,smoothstep(-.6,.6,edge));
}
float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.005837))));}
float ripple(vec2 p){
  vec2 a=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);
}`;
function scenery(geometry, fragment, name) {
  const material=new THREE.ShaderMaterial({
    uniforms:{twMix:T.twMix,twWave:T.twWave,twTime:T.twTime},
    side:THREE.DoubleSide,vertexColors:!!geometry.attributes.color,
    vertexShader:`varying vec3 P; varying vec3 tint; void main(){
      P=(modelMatrix*vec4(position,1.)).xyz;
      #ifdef USE_COLOR
        tint=color;
      #else
        tint=vec3(1.);
      #endif
      gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
    }`,
    fragmentShader:atmosphere+`varying vec3 tint;
    void main(){float m=night();vec3 ray=normalize(P-cameraPosition);vec3 c;
      ${fragment}
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  });
  material.userData={sky:true,noOcclude:true};
  const mesh=new THREE.Mesh(geometry,material);mesh.name=name;return mesh;
}
const sky = `
  float h=clamp(ray.y,0.,1.); vec2 st=ray.xz/(h+.12);
  float cloud=ripple(st*1.8)+.42*ripple(st*5.+.06*twTime);
  vec3 day=mix(vec3(1.34,.88,.54),vec3(.085,.31,.62),pow(h,.42));
  day+=smoothstep(.6,1.32,cloud)*.43;
  float sun=max(dot(ray,normalize(vec3(.6,.68,-.42))),0.);
  day+=vec3(1.,.73,.4)*(pow(sun,9.)+.95*pow(sun,190.)+6.*smoothstep(.9994,.9998,sun));
  vec3 dusk=mix(vec3(.21,.23,.32),vec3(.008,.018,.062),pow(h,.36));
  float moon=max(0.,dot(ray,normalize(vec3(-.48,.37,-1.))));
  dusk+=vec3(.7,.86,1.)*(.26*pow(moon,22.)+2.*smoothstep(.9986,.99885,moon));
  dusk+=.4*step(.998,hash(floor(st*350.)))*smoothstep(.1,.5,h);
  c=mix(day,dusk*(.6+.45*cloud),m);`;
const sea = `
  vec2 q=P.xz*vec2(1.,5.);float w=ripple(q+twTime*.61)*.6+ripple(q*2.2-twTime*.8)*.4;
  float fres=pow(1.-abs(ray.y),4.);
  c=mix(vec3(.02,.15,.18),vec3(.007,.032,.053),m)*(.7+w*.6);
  c+=mix(vec3(.42,.58,.64),vec3(.10,.14,.2),m)*fres*(.42+.6*w);
  c+=vec3(1.,.72,.37)*smoothstep(.76,.95,w)*(.12+fres)*(.48+.42*sin(P.x*1.2));
  c+=vec3(.25,.41,.42)*smoothstep(.63,.83,w)*step(max(abs(P.x)-17.,abs(P.z)-12.),1.1);`;

export function buildShell(){
  const group=new THREE.Group();group.name='docks';
  const backdrop=scenery(new THREE.SphereGeometry(76,32,16),sky,'channel-sky');
  const water=scenery(new THREE.PlaneGeometry(145,145).rotateX(-Math.PI/2).translate(0,-1.3,0),sea,'channel');
  const day=scenery(harbour(false),'if(m>.5)discard;c=tint;','freighter');
  const night=scenery(harbour(true),'if(m<=.5)discard;c=tint;','tall-ship');
  group.add(backdrop,water,day,night);
  const list=[];
  function put(g,col,x,y,z,rot=0){
    const c=new THREE.Color(col), a=new Float32Array(g.attributes.position.count*3);
    for(let i=0;i<a.length;i+=3)c.toArray(a,i);
    g.setAttribute('color',new THREE.BufferAttribute(a,3));list.push(xf(g,[x,y,z],[0,rot,0]));
  }
  const block=(x,y,z,w,h,d,c,r)=>put(box(w,h,d),c,x,y,z,r);
  const yellow='#e7ad33', steel='#334449', white='#dfd7b9';
  block(0,-.87,0,34,1.73,24,'#615e54');
  for(let i=-8;i<=8;i++)for(let j=-5;j<=5;j++){
    const h=0.183+0.017*Math.sin(i*623+j*94);
    block(i*2, -.028,j*2,1.989,.056,1.989,new THREE.Color(h,h*.962,h*.89));
  }
  for(const s of [-1,1]){
    block(s*16.6,.007,0,.16,.012,24,yellow);
    block(s*2,.007,3,.095,.012,16,white);
    block(s*9.5,.007,-4,13,.012,.09,white);
    for(let i=0;i<8;i++)block(s*2.45,.009,10-i*1.86,.68,.01,.14,yellow,s*.65);
    for(let i=0;i<=7;i++){
      const x=s*(1.65+i*2.15);
      block(x,1.1,11.83,.095,2.2,.1,steel);
      if(i<7) for(let j=1;j<=8;j++) block(x+s*j*.24,1.06,11.83,.035,2,.04,steel);
    }
    for(const y of [.24,1.91])block(s*9.2,y,11.83,15.1,.065,.08,steel);
    block(s*1.6,1.35,11.79,.24,2.7,.24,yellow);
    for(const z of [-9,-2,6]) {
      block(s*16.85,2.55,z,.12,5.1,.12,steel);
      block(s*16.39,5.06,z,1,.12,.14,steel);
      block(s*15.94,4.97,z,.45,.17,.55,'#fce9a3');
    }
  }
  block(0,.009,-10.75,34,.014,.17,yellow);
  for(let i=-16;i<=16;i++)block(i,.009,-11.55,.48,.014,.7,i%2?yellow:'#262c2c',-.35);
  for(const x of [-13,-6,0,6,13]){
    put(cyl(.29,.09,.01,10),steel,x,.01,-11.3);
    put(cyl(.17,.42,.01,10),yellow,x,.09,-11.3);
    put(cyl(.25,.1,.01,10),steel,x,.49,-11.3);
  }
  for(const x of [-.69,.69])block(BOARD.x+x,1,BOARD.z,.07,2,.07,steel);
  block(BOARD.x,1.48,BOARD.z,1.8,.94,.1,steel);
  const sign=new THREE.Mesh(quad(1.74,.87).rotateY(Math.PI),mat('dockprint'));
  sign.position.set(BOARD.x,1.48,BOARD.z-.06);group.add(sign);
  // One repeating aggregate texture. Reuse the quay batch for the wheel marks.
  for(const x of [-1.04,-.93,.93,1.04])block(x,.002,3,.104,.002,16,'#656464');
  const geo=merge(list), pos=geo.attributes.position, uv=new Float32Array(pos.count*2);
  for(let i=0;i<pos.count;i++){uv[2*i]=pos.getX(i)*.31;uv[2*i+1]=pos.getZ(i)*.31;}
  geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  const pixels=new Uint8Array(256*256*4);
  let seed=29;
  for(let i=0;i<pixels.length;i+=4){
    seed=Math.imul(1664525,seed)+1013904223|0;
    pixels.fill(150+(seed>>>26)*1.65,i,i+3);pixels[i+3]=255;
  }
  const grit=new THREE.DataTexture(pixels,256,256);
  grit.wrapS=grit.wrapT=THREE.RepeatWrapping;grit.generateMipmaps=true;
  grit.minFilter=THREE.LinearMipmapLinearFilter;grit.magFilter=THREE.LinearFilter;grit.needsUpdate=true;
  const floor=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({map:grit,vertexColors:true,roughness:.81}));
  floor.name='quay';floor.userData.shade='solid';group.add(floor);
  return {group,floor,update(){
    const m=T.twMix.value;day.visible=m.x<.5||m.y<.5;night.visible=m.x>.5||m.y>.5;
  }};
}

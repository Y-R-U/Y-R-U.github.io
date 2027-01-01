import * as T from 'three';
import {HOME} from './brain.js';
const {sin,cos,PI} = Math;
const shell=0xbb3926, red=0xfa5830, dark=0x152334, teal=0x19606a, gold=0xffb64d, ivory=0xffecb2, ice=0x68fffa;

// Bake the facets and their lighting into one mesh per moving part.
function piece(parent,material,build) {
  const points=[], colours=[], normal=new T.Vector3(), light=new T.Vector3(-.4,.85,.4);
  function add(g,c,x,y,z,rx=0,ry=0,rz=0) {
    g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); g.translate(x,y,z);
    const geo=g.index?g.toNonIndexed():g, p=geo.attributes.position;
    geo.computeVertexNormals();
    const tint=new T.Color(c);
    for(let i=0;i<p.count;i++){
      normal.fromBufferAttribute(geo.attributes.normal,i);
      const v=c===ice?1.6:.56+.57*Math.max(0,normal.dot(light));
      points.push(p.getX(i),p.getY(i),p.getZ(i)); colours.push(v*tint.r,v*tint.g,v*tint.b);
    }
    geo.dispose(); if(geo!==g)g.dispose();
  }
  const box=(c,x,y,z,w,h,d,a=0)=>add(new T.BoxGeometry(w,h,d),c,x,y,z,0,0,a);
  const drum=(c,x,y,z,r,h,n=12)=>add(new T.CylinderGeometry(r,r,h,n),c,x,y,z,PI/2);
  const ball=(c,x,y,z,w,h,d)=>add(new T.SphereGeometry(1,9,6).scale(w,h,d),c,x,y,z);
  build({add,box,drum,ball});
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colours,3));
  const m=new T.Mesh(geo,material); parent.add(m); return m;
}
export function createModel() {
  const object=new T.Group(), pivot=new T.Group(), mat=new T.MeshBasicMaterial({vertexColors:true});
  object.position.set(HOME.x,0,HOME.z); object.add(pivot); object.userData.dynamic=true;
  const body=piece(pivot,mat,({add,ball,box,drum})=>{
    ball(teal,0,0,0,1.32,.83,.94);
    ball(shell,0,.18,-.12,1.52,.77,1.04);
    drum(dark,0,.04,.72,.86,.34,20); drum(gold,0,.04,.92,.79,.12,20);
    drum(teal,0,.04,1,.68,.08,20); drum(dark,0,.04,1.05,.61,.03,20);
    for(let i=0;i<12;i++){
      const a=i*PI/6;
      box(i%3?gold:ice,.52*sin(a),.04+.52*cos(a),1.08,.045,i%3?.09:.17,.04,-a);
    }
    for(const s of [-1,1]){
      box(dark,s*.71,.78,.35,.2,.63,.2,-s*.24);
      drum(gold,s*.78,1.03,.51,.235,.4); drum(dark,s*.78,1.03,.74,.2,.1);
      drum(ice,s*.76,1.02,.803,.12,.05); drum(dark,s*.75,1.02,.84,.046,.04,6);
      box(red,s*.77,1.23,.69,.57,.11,.32,s*.25);
      for(let i=0;i<3;i++){
        const z=.53-.61*i,x=1.46+i*.17;
        box(shell,s*(x-.42),-.24,z,.98,.23,.23,s*.42);
        drum(gold,s*x,-.09,z,.16,.29,7);
        add(new T.CylinderGeometry(.16,.045,1.35,6),teal,s*(x+.32),-.67,z,0,0,s*.5);
        box(gold,s*(x+.6),-1.18,z,.15,.2,.18,s*.5);
      }
    }
    // A ship's bell and a pair of signal lights.
    add(new T.CylinderGeometry(.14,.32,.42,10),gold,0,1.02,-.08);
    add(new T.CylinderGeometry(.35,.35,.08,12),ivory,0,.81,-.08);
    ball(gold,0,1.26,-.08,.1,.1,.1);
  });
  const hand=piece(body,mat,({box,drum})=>{
    box(ice,0,.17,0,.055,.55,.055); box(ivory,.1,.08,.012,.07,.31,.06,-.92);
    drum(gold,0,0,.055,.092,.08,8);
  });
  hand.position.set(0,.04,1.12);
  const arms=[-1,1].map(s=>{
    const claw=piece(body,mat,({box,drum,ball})=>{
      box(teal,s*.38,-.06,.05,1,.36,.39,-s*.23);
      drum(gold,s*.78,-.12,.16,.29,.46,8);
      ball(shell,s*1,-.02,.48,.55,.5,.46);
      box(red,s*1.24,.37,.59,.38,.87,.46,-s*.17);
      box(red,s*1.12,.8,.59,.29,.64,.39,s*.71);
      box(ivory,s*.87,1.06,.59,.17,.22,.26,s*.71);
      box(red,s*.65,.28,.59,.32,.69,.4,s*.45);
      box(ivory,s*.54,.64,.59,.18,.28,.31,-s*.15);
      drum(gold,s*.94,-.06,.937,.14,.08,7);
    });
    claw.position.set(s*1.03,.07,.23);return claw;
  });
  const warn=new T.MeshBasicMaterial({color:0xff5a21,transparent:true,opacity:.65,depthWrite:false,side:T.DoubleSide});
  function marker(g) {
    const m=new T.Mesh(g,warn);object.add(m);m.visible=false;m.rotation.x=-PI/2;m.position.y=.055;return m;
  }
  const rings=[0,1,2].map(()=>marker(new T.RingGeometry(.89,1,48)));
  const anchors=rings.map(()=>piece(object,mat,({box,drum})=>{
    drum(gold,0,1.24,0,.22,.13,9);drum(dark,0,1.24,.085,.12,.06,8);
    box(teal,0,.72,0,.17,1.13,.17);box(gold,0,.9,0,.85,.12,.18);
    for(const s of [-1,1]){
      box(teal,.28*s,.23,0,.75,.17,.18,s*.48);
      box(gold,.58*s,.47,0,.2,.34,.22,s*.32);
    }
  }));
  const lane=marker(new T.PlaneGeometry(1,1));
  const shadow=marker(new T.CircleGeometry(1.65,20));
  shadow.material=new T.MeshBasicMaterial({color:0x080b23,transparent:true,opacity:.52,depthWrite:false});
  shadow.visible=true;shadow.position.y=.018;
  let time=0, flash=0;
  function animate(dt,b) {
    time+=dt; flash=Math.max(0,flash-dt);
    const wind=b.state==='wind', strike=b.state==='strike', fall=b.state==='bare'?b.u:0;
    const raise=wind?b.u:strike?1-b.u:0;
    pivot.rotation.y=b.yaw; pivot.position.y=1.28+.045*sin(time*2.6);
    pivot.scale.setScalar(1-fall*.98);
    pivot.position.y*=1-fall;
    body.rotation.z=.025*sin(time*2)+fall*PI;
    body.rotation.x=b.state==='recover'?.23*sin(b.u*PI):-.09*raise;
    hand.rotation.z-=dt*(wind?8:b.furious?3:.8);
    mat.color.setRGB(1+flash*5,1+flash*10,1+flash*10);
    arms.forEach((a,i)=>{
      a.rotation.z=(i?1:-1)*(.09*sin(time*2+i)+raise*.73-(strike?.95*sin(b.u*PI):0));
      a.rotation.y=(i?-1:1)*(.32+(strike?.76*sin(b.u*PI):0));
    });
    warn.color.setHex(strike?0x64fffa:b.furious?0xff2949:0xff8524);
    warn.opacity=strike?.9*(1-b.u):.48+.25*b.u+.14*sin(time*19);
    lane.visible=(wind||strike)&&b.name==='tide';
    if(lane.visible){
      const a=b.attack;lane.scale.set(a.width*2,a.reach,1);
      lane.position.set(sin(b.yaw)*a.reach/2,strike?.22:.055,cos(b.yaw)*a.reach/2);
      lane.rotation.set(-PI/2,b.yaw,0,'YXZ');
    }
    rings.forEach((m,i)=>{
      const mark=b.name==='claw'&&!i?b:b.marks[i];
      m.visible=(wind||strike)&&!!mark;
      const anchor=anchors[i];
      anchor.visible=m.visible && b.name==='anchor';
      if(anchor.visible){
        anchor.position.set(mark.x-b.x,strike?.12:4.5*(1-b.u*b.u)+.12,mark.z-b.z);
        anchor.rotation.y=time*2;
      }
      if(m.visible){m.position.set(mark.x-b.x,.06,mark.z-b.z);m.scale.setScalar(b.attack.reach);}
    });
  }
  return {object,animate,chip(){flash=.11;},dispose(){
    object.traverse(m=>m.geometry?.dispose()); mat.dispose();warn.dispose();shadow.material.dispose();
  }};
}

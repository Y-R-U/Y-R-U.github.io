import { kaiten } from './kaiten.js';

// Metres, with the main aisle running along Z. Everything here is allocated
// on the first sign inspection and reused on subsequent visits.
export function restaurant(T,renderer,skyline,liner) {
  const room = new T.Scene();
  const eye = new T.PerspectiveCamera(65,1,.025,50);
  const conveyor = kaiten(T,room);
  const light = color => new T.MeshBasicMaterial({color});
  const finish = (color,roughness=.48,metalness=0,map=null) =>
    new T.MeshStandardMaterial({color,roughness,metalness,map});
  function paint(w,h,draw) {
    const canvas = document.createElement('canvas');
    canvas.width=w;
    canvas.height=h;
    draw(canvas.getContext('2d'),w,h);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    return map;
  }
  const image = map => new T.MeshBasicMaterial({map});
  // Broad window and pendant reflections for the lacquer, ceramics and steel.
  room.environment = paint(512,256,c=>{
    c.fillStyle='#241b20';
    c.fillRect(0,0,512,256);
    c.fillStyle='#88bbdc';
    c.fillRect(195,74,130,70);
    for(let i=0;i<12;i++) {
      c.fillStyle=i%3?'#ffb467':'#fff4e2';
      c.fillRect(i*44,48,14,49);
      c.fillRect(i*44,155,30,4);
    }
    c.fillStyle='#ff3a24';
    c.fillRect(20,110,86,19);
  });
  room.environment.mapping=T.EquirectangularReflectionMapping;
  room.environmentIntensity=.68;
  room.fog=new T.FogExp2(0x342330,.037);
  room.add(new T.HemisphereLight(0xffe0bc,0x652938,.62));
  function bulb(x,y,z,color,power,range) {
    const l=new T.PointLight(color,power,range);
    l.position.set(x,y,z);
    room.add(l);
  }
  for(const z of [-4.4,0,3.55]) bulb(.16,2.25,z,0xffb66b,5.6,5.4);
  bulb(-2.5,2,2,0x46cfff,5,6);
  bulb(2.9,2,3,0xff5030,2.4,4);
  const batches=new Map();
  const cube=new T.BoxGeometry(), tube=new T.CylinderGeometry(1,1,1,24);
  const plane=new T.PlaneGeometry(), oval=new T.SphereGeometry(1,24,18);
  const pose=new T.Object3D();
  function part(g,m,x,y,z,w,h,d,ry=0,rx=0,rz=0) {
    let group=batches.get(m);
    if(!group) batches.set(m,group=new Map());
    if(!group.has(g)) group.set(g,[]);
    pose.position.set(x,y,z);
    pose.scale.set(w,h,d);
    pose.rotation.set(rx,ry,rz,'YXZ');
    pose.updateMatrix();
    group.get(g).push(pose.matrix.clone());
  }
  const box=(...args)=>part(cube,...args);
  const cyl=(m,x,y,z,r,h)=>part(tube,m,x,y,z,r,h,r);
  const face=(m,x,y,z,w,h,ry=0,rx=0)=>part(plane,m,x,y,z,w,h,1,ry,rx);
  const PI=Math.PI;
  const grain=paint(512,1024,(c,w,h)=>{
    c.fillStyle='#cd8953';
    c.fillRect(0,0,w,h);
    for(let i=0;i<2300;i++){
      const x=Math.random()*w, y=Math.random()*h;
      c.strokeStyle=i%3?'#461d0a20':'#ffe5ad40';
      c.lineWidth=Math.random()*2;
      c.beginPath();
      for(let j=-300;j<320;j+=8) c.lineTo(x+3*Math.sin((y+j)*.022+x*.035),y+j);
      c.stroke();
    }
  });
  const oak=finish(0xffffff,.24,.12,grain), walnut=finish(0x824032,.42,.07,grain);
  const black=finish(0x17171e,.32,.32), gold=finish(0xefaa56,.24,.72);
  const seat=finish(0x8f241e,.39), ceramic=finish(0xc6d8d5,.25), ink=finish(0x172932,.17);
  const amber=light(0xffc173), white=light(0xfff2c9), aqua=light(0x63faff);
  const radial=paint(128,128,c=>{
    const halo=c.createRadialGradient(64,64,0,64,64,64);
    for(const [n,a] of [[0,1],[.22,.49],[.55,.12],[1,0]]) halo.addColorStop(n,'rgba(255,255,255,'+a+')');
    c.fillStyle=halo;
    c.fillRect(0,0,128,128);
  });
  const shade=new T.MeshBasicMaterial({map:radial,transparent:true,color:0,depthWrite:false,opacity:.91});
  const shadow=(x,y,z,w,d)=>face(shade,x,y,z,w,d,0,-PI/2);
  const glow=new T.SpriteMaterial({map:radial,color:0xff7636,opacity:.39,blending:T.AdditiveBlending,depthWrite:false});
  function halo(x,y,z,size){
    const sprite=new T.Sprite(glow);
    sprite.position.set(x,y,z);
    sprite.scale.setScalar(size);
    room.add(sprite);
  }
  // Sample two different heights of the original city artwork directly.
  // The end window faces the quiet spires above the transit lanes.
  const glass=new T.ShaderMaterial({
    uniforms:{sky:{value:skyline}},
    vertexShader:`varying vec2 v, cityUV;
      void main(){
        v=uv;
        bool endWindow=instanceMatrix[3].z>7.;
        cityUV=endWindow ? vec2(.08,.47)+uv*vec2(.54,.43)
                         : vec2(0.,.18)+uv*vec2(1.,.59);
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`uniform sampler2D sky; varying vec2 v, cityUV;
      void main(){
        vec3 c=texture2D(sky,cityUV).rgb;
        float edge=smoothstep(0.,.22,min(v.y,1.-v.y));
        gl_FragColor=vec4(c*vec3(.63,.82,.92)*(.58+.42*edge)+vec3(.014,.036,.06),1.);
      }`
  });
  face(glass,-3.6,1.75,0,15.6,3.5,PI/2);
  face(glass,0,1.75,7.75,7.4,3.5,PI);

  // One small mesh between the long pane and its mullions. It moves with
  // the room's frame clock, with no offscreen city pass or texture uploads.
  const ferry=new T.Mesh(liner.geometry,liner.material.clone());
  ferry.material.color.set(0xb9d6e3);
  ferry.material.transparent=true;
  ferry.material.depthWrite=false;
  ferry.rotation.y=PI/2;
  ferry.scale.set(.009,.008,.0016);
  room.add(ferry);
  for(let i=-5;i<=5;i++){
    box(black,-3.52,1.75,i*1.5,.16,3.5,.085);
    box(gold,-3.43,1.75,i*1.5,.02,3.5,.022);
    if(Math.abs(i)<3) box(black,i*1.5,1.75,7.66,.085,3.5,.16);
  }
  for(const y of [.42,2.93,3.32]){
    box(black,-3.5,y,0,.25,.14,15.6);
    box(black,0,y,7.61,7.3,.14,.25);
    box(amber,-3.36,y+.04,0,.01,.014,15.6);
  }
  box(walnut,-3.48,.22,0,.32,.44,15.6);
  box(walnut,0,.22,7.58,7.4,.44,.32);
  box(black,0,3.55,0,7.4,.12,15.6);
  box(black,3.62,1.75,0,.1,3.5,15.6);
  box(black,0,1.75,-7.74,7.4,3.5,.1);
  const stone=finish(0x292831,.18,.33);
  for(let i=-4;i<=4;i++) for(let j=-9;j<=9;j++)
    box(stone,i*.82,-.04,j*.82,.814,.08,.814);
  for(let i=-24;i<=24;i++) {
    box(walnut,i*.15,3.4,0,.085,.24,15.6);
    box(walnut,i*.15,1.72,-7.6,.1,3.5,.16);
  }
  for(let i=-52;i<=52;i++) box(walnut,3.5,1.72,i*.15,.16,3.5,.1);
  // A piped lip and rounded bolster on each seat.
  const piping=new T.TorusGeometry(.211,.011,6,32);
  const bolster=new T.SphereGeometry(1,24,12);
  const points=bolster.attributes.position;
  const round=v=>Math.sign(v)*Math.abs(v)**.43;
  for(let i=0;i<points.count;i++){
    points.setXYZ(i,round(points.getX(i)),round(points.getY(i)),round(points.getZ(i)));
  }
  bolster.computeVertexNormals();
  const sauce=finish(0x2b0903,.11);
  const label=image(paint(128,128,c=>{
    c.fillStyle='#e8c897';
    c.fillRect(0,0,128,128);
    c.fillStyle='#9d1e15';
    c.font='bold 82px serif';
    c.fillText('醤',23,92);
  }));
  for(const s of [-1,1]){
    for(const x of [.64,2.82]) {
      box(black,s*x,3.25,0,.14,.12,15.5);
      box(white,s*x,3.18,0,.061,.018,15.5);
    }
    // Continuous bar with brass reveal, foot rail and leather swivel stools.
    box(oak,s*1.14,.81,0,.56,.10,10);
    box(gold,s*1.422,.788,0,.008,.016,10);
    box(amber,s*1.28,.75,0,.05,.018,10);
    box(walnut,s*1.01,.38,0,.23,.76,10);
    box(gold,s*1.29,.24,0,.035,.035,10);
    for(let i=-5;i<=5;i++){
      const z=i*.91,x=s*1.79;
      shadow(x,.004,z,1.13,1.05);
      cyl(black,x,.024,z,.252,.045);
      cyl(gold,x,.051,z,.175,.013);
      cyl(black,x,.3,z,.052,.5);
      cyl(gold,x,.508,z,.18,.035);
      part(bolster,seat,x,.575,z,.228,.066,.228);
      part(piping,gold,x,.538,z,1,1,1,0,PI/2);
      cyl(gold,x,.55,z,.225,.006);
      for(const t of [-1,1]) box(gold,x+s*.18,.725,z+t*.132,.023,.33,.023);
      part(bolster,seat,x+s*.20,.894,z,.055,.113,.241);
      box(gold,x+s*.245,.894,z,.005,.018,.39);
      box(gold,s*1.19,.24,z,.21,.026,.026);
      // Tea, soy dish, chopsticks and folded indigo linen.
      shadow(s*1.18,.861,z,.65,.78);
      box(ink,s*1.206,.864,z,.332,.006,.46);
      for(const o of [-.012,.012]) box(oak,s*1.32+o,.879,z,.007,.008,.24);
      box(ceramic,s*1.32,.872,z-.061,.061,.011,.018);
      cyl(ceramic,s*1.13,.875,z,.063,.016);
      cyl(sauce,s*1.13,.884,z,.052,.003);
      shadow(s*1.135,.868,z+.165,.19,.19);
      shadow(s*1.13,.868,z,.20,.20);
      if(i%2===0){
        const a=z-.396;
        shadow(s*1.12,.862,a,.36,.44);
        box(walnut,s*1.12,.879,a,.18,.032,.255);
        cyl(sauce,s*1.13,.956,a,.051,.13);
        cyl(seat,s*1.13,1.028,a,.046,.02);
        cyl(black,s*1.13,1.046,a,.029,.017);
        box(seat,s*1.13,1.03,a,.024,.014,.139);
        face(label,s*1.182,.963,a,.052,.052,s*PI/2);
        for(const j of [-1,1]){
          cyl(ceramic,s*1.13,.935,a+j*.087,.031,.082);
          cyl(gold,s*1.13,.982,a+j*.087,.032,.013);
        }
      }
      cyl(ink,s*1.135,.925,z+.165,.042,.116);
      cyl(gold,s*1.135,.977,z+.165,.043,.006);
      cyl(black,s*1.135,.984,z+.165,.037,.003);
    }
    // Half-round bar ends.
    const end=new T.CylinderGeometry(1.42,1.42,.1,48,1,false,-PI/2,PI);
    part(end,oak,0,.81,5*s,1,1,1,s>0?0:PI);
  }
  // Ribbed washi shades with black lacquer caps.
  const paper=image(paint(512,512,(c,w,h)=>{
    const gradient=c.createLinearGradient(0,0,0,h);
    ['#7a1c10','#ff6528','#fffac1','#ffa034','#761408'].forEach((v,i)=>gradient.addColorStop(i/4,v));
    c.fillStyle=gradient;
    c.fillRect(0,0,w,h);
    c.fillStyle='#69110868';
    for(let i=0;i<h;i+=14)c.fillRect(0,i,w,2);
    c.fillStyle='#3b1515';
    c.font='bold 80px serif';
    c.textAlign='center';
    for(let i=0;i<4;i++) c.fillText('鮨',64+128*i,281);
  }));
  for(let i=-4;i<=4;i++){
    const z=i*1.43;
    for(const x of [0,3]){
      const y=x?2.32:2.71;
      cyl(black,x,(3.5+y)/2,z,.009,3.5-y);
      part(oval,paper,x,y,z,.191,.307,.191);
      for(const s of [-1,1]) cyl(black,x,y+s*.29,z,.107,.06);
      halo(x,y,z,1.72);
    }
  }
  function board(title,sub,color){
    return image(paint(1024,384,(c,w,h)=>{
      c.fillStyle='#0b101b';
      c.fillRect(0,0,w,h);
      c.textAlign='center';
      c.strokeStyle=c.shadowColor=color;
      c.shadowBlur=30;
      c.lineWidth=6;
      c.strokeRect(22,22,w-44,h-44);
      c.font='bold 200px serif';
      c.fillStyle=color;
      for(let i=0;i<3;i++) c.fillText(title,512,231,925);
      c.fillStyle='#fff3db';
      c.fillText(title,512,231,925);
      c.shadowColor='#13eaff';
      c.fillStyle='#96ffff';
      c.font='bold 47px monospace';
      c.fillText(sub,512,323);
    }));
  }
  const logo=board('回 転 寿 司','S K Y L I N E   /   0 7','#ff2741');
  face(logo,0,1.95,-7.48,4.1,1.54);
  const menu=board('本日のおすすめ','鮪    •    サーモン    •    海老','#ff6530');
  for(const z of [-4.8,0,4.8]){
    face(z?logo:menu,3.37,2.1,z,2.65,.99,-PI/2);
    box(black,3.27,.54,z,.49,1.08,3.5);
    box(oak,3.24,1.1,z,.6,.06,3.56);
    // Stacks of clean saucers, tea caddies and cups on the service benches.
    for(let j=-4;j<=4;j++){
      const a=z+j*.34;
      shadow(3.18,1.132,a,.55,.45);
      if(j%2){
        for(let k=0;k<6+j;k++){
          cyl(ceramic,3.2,1.14+k*.024,a,.115,.017);
          cyl(ink,3.2,1.149+k*.024,a,.116,.003);
        }
      } else {
        cyl(ink,3.24,1.234,a,.085,.207);
        cyl(gold,3.24,1.33,a,.088,.015);
        cyl(black,3.24,1.35,a,.026,.025);
        for(const d of [-.061,.061]){
          cyl(ceramic,3.086,1.19,a+d,.048,.116);
          cyl(ink,3.086,1.249,a+d,.041,.004);
        }
      }
    }
    box(amber,2.96,1.05,z,.026,.019,3.46);
  }
  // The warm shelf lights rake across the oak behind the sake bottles.
  bulb(0,1.52,-6.64,0xff5324,3.2,3.9);
  const bottle=finish(0x1b493c,.17,.18);
  for(let i=-16;i<=16;i++){
    const x=i*.19;
    for(const y of [.45,.91]){
      const m=[bottle,ink,walnut][(i+18)%3];
      cyl(m,x,y+.125,-7.12,.064,.25);
      cyl(m,x,y+.29,-7.12,.028,.096);
      cyl(gold,x,y+.34,-7.12,.03,.031);
      cyl(ceramic,x,y+.13,-7.12,.065,.09);
    }
  }
  for(const y of [.425,.885]){
    box(walnut,0,y,-7.1,6.5,.05,.45);
    box(amber,0,y,-6.87,6.5,.014,.01);
  }
  for(let i=-7;i<=7;i++){
    for(const y of [1.44,2.76]){
      const z=i*.96;
      box(walnut,3.23,y,z,.46,.048,.96);
      box(amber,2.993,y,z,.012,.015,.96);
      if(y<2) continue;
      for(let j=-2;j<=2;j++){
        const a=z+.156*j;
        const m=[bottle,ink,sauce][(i+j+12)%3];
        cyl(m,3.18,2.913,a,.061,.25);
        cyl(m,3.18,3.07,a,.029,.092);
        cyl(gold,3.18,3.12,a,.031,.026);
        cyl(ceramic,3.18,2.91,a,.062,.107);
        face(label,3.117,2.91,a,.056,.074,-PI/2);
      }
    }
  }
  // Low planters of bamboo grass between the two runs.
  const green=finish(0x508343);
  const leaf=new T.ConeGeometry(1,1,5);
  for(let i=-2;i<=2;i++){
    const z=i*2;
    box(ink,0,1.057,z,.246,.114,.76);
    box(gold,0,1.11,z,.25,.009,.765);
    for(let j=0;j<63;j++){
      const h=.07+.11*Math.random();
      part(leaf,green,.16*(Math.random()-.5),1.104+h*.4,z+.70*(Math.random()-.5),
        .016,h,.009,Math.random()*PI,Math.random()-.5,Math.random()-.5);
    }
  }
  // A suspended double-sided neon blade above the train.
  const blade=board('天空鮨','S K Y L I N E','#ff214a');
  for(const z of [-2.145,.715]){
    box(black,0,2.06,z,.116,.57,1.52);
    for(const s of [-1,1]){
      face(blade,s*.06,2.06,z,1.5,.56,s*PI/2);
      cyl(gold,0,2.8,z+s*.53,.012,1.05);
    }
    box(aqua,0,1.77,z,.108,.012,1.5);
  }
  for(const [material,group] of batches) for(const [geometry,matrices] of group){
    const mesh=new T.InstancedMesh(geometry,material,matrices.length);
    matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));
    room.add(mesh);
  }
  // A single environment probe picks up the actual pendants, neon,
  // woodwork and window views in the polished surfaces.
  const probe=new T.WebGLCubeRenderTarget(128,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
  const capture=new T.CubeCamera(.08,35,probe);
  capture.position.set(1.21,1.19,2.53);
  function draw(time,t,aspect,yaw,pitch){
    const z=10-(time*.42)%20;
    ferry.position.set(-3.555,2.22+.045*Math.sin(time*.55),z);
    ferry.visible=Math.abs(z)<7.1;
    ferry.material.opacity=.92*(1-T.MathUtils.smoothstep(Math.abs(z),5.8,7.1));
    conveyor(time);
    if(room.environment!==probe.texture){
      capture.update(renderer,room);
      room.environment.dispose();
      room.environment=probe.texture;
      room.environmentIntensity=.84;
    }
    const settle=1-(1-t)**2;
    eye.aspect=aspect;
    eye.fov=T.MathUtils.clamp(77-aspect*7,60,74);
    eye.updateProjectionMatrix();
    eye.position.set(1.70+.75*Math.sin(PI*settle),1.38+.42*(1-settle),7.58-3.88*settle);
    const turn=T.MathUtils.smoothstep(t,0,.94);
    eye.rotation.set(-.11+turn*(-.13+pitch),.18+turn*(.54+Math.atan2(Math.sin(yaw),Math.cos(yaw))),0,'YXZ');
    renderer.render(room,eye);
  }
  function pick(ray,point){
    ray.setFromCamera(point,eye);
    const hit=ray.intersectObjects(room.children,false).find(h=>!h.object.material.transparent);
    return hit?.object.userData.dish?.(hit.instanceId);
  }
  return {draw,pick,dispose(){
    if(room.environment!==probe.texture) room.environment.dispose();
    probe.dispose();
    room.traverse(o=>{
      if(o.isInstancedMesh)o.dispose();
      if(o!==ferry) o.geometry?.dispose();
      o.material?.map?.dispose();
      o.material?.dispose();
    });
  }};
}

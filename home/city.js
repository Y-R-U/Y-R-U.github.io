// Camera projection from the original portrait artwork. Each profile traces
// a skyline in image space, with distances in camera units. The narrow
// returns join successive silhouettes as the eye moves off axis.
export async function city(T, scene, inspect) {
  const map = await new T.TextureLoader().loadAsync(new URL('canal.webp', import.meta.url).href);
  const time = { value: 0 };
  const material = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { plate: { value: map }, time },
    vertexShader: `
      varying vec3 reference;
      attribute float inset;
      varying float face;
      void main(){
        face = inset;
        reference = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 reference;
      varying float face;
      uniform sampler2D plate;
      uniform float time;
      void main(){
        vec2 p = vec2(450.,592.5) + vec2(870.,-870.) * reference.xy / -reference.z;
        p.x += face*.45;
        float edge = max(-p.x,p.x-900.);
        float shade = 1. - .52*smoothstep(0.,235.,edge);
        if(p.x<0.) p.x = mod(-p.x*.69,135.);
        if(p.x>900.) p.x = 900.-mod((p.x-900.)*.46,88.);
        if(p.y<0.) p.y = -p.y*.62;
        shade *= 1.-.85*smoothstep(1110.,1310.,p.y);
        if(p.y>1180.) p.y = 1180.+4.*sin((p.y-1180.)*.08);
        if(-reference.z>2800. && p.y<435.){
          float mask = smoothstep(226.,375.,p.x)*(1.-smoothstep(470.,548.,p.x))*(1.-smoothstep(220.,315.,p.y));
          p.x += mask*28.*sin(.16*time+p.y*.004);
        }
        float gleam = 0.;
        if(p.y>745. && p.x>395. && p.x<467. && -reference.z>1050.){
          float wave = sin(p.y*1.9+time*2.+sin(.23*p.x)) * sin(p.y*.28-time*1.5);
          p.x += wave*1.6;
          gleam = .062*wave;
        }
        vec3 c = texture2D(plate,vec2(p.x/900.,1.-p.y/1185.)).rgb;
        c += gleam*c;
        float wall = smoothstep(0.,4.,abs(face));
        c = mix(c,c*.81+vec3(.018,.023,.026),wall);
        float dusk = smoothstep(20.,45.,time)*(.5+.5*sin(.064*time-1.6));
        c = mix(c,c*vec3(1.07,.78,.76)+vec3(.014,.008,.048),dusk);
        gl_FragColor = vec4(c*shade,1.);
      }`
  });

  // Pairs of vertices describe each cross section of a continuous surface.
  function strip(name, text, rows, recess=0) {
    const vertices = [], indices = [];
    rows.forEach((row, i) => {
      for (const [x,y,d] of row) vertices.push((x-450)*d/870,(592.5-y)*d/870,-d);
      const n = i*2;
      if (i) indices.push(n-2,n-1,n,n,n-1,n+1);
    });
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
    geo.setIndex(indices);
    geo.setAttribute('inset', new T.Float32BufferAttribute(rows.flatMap(() => [0,recess]),1));
    const mesh = new T.Mesh(geo,material);
    scene.add(mesh);
    inspect(mesh,name,text);
  }
  function tower(name,text,left,outer,near,far,profile) {
    const rows = profile.map(([y,x,d=near]) => [[outer,y,near],[x,y,d]]);
    strip(name,text,rows);
    const sign = left ? 1 : -1;
    strip(name,text,rows.map(([,v]) => [v,[v[0]+sign*.15,v[1],far]]),-sign*28);
  }
  strip('The Spires','The narrow towers in the mist harvest water from clouds. At dawn their reservoirs feed the canal.',[
    [[-2200,-900,3000],[3100,-900,3000]], [[-2200,2100,3000],[3100,2100,3000]]
  ]);
  tower('West intake','Those fins catch the prevailing wind and funnel it into turbine shafts below the gardens.',true,0,1850,3010,
    [[290,324],[298,330],[337,331],[367,340],[426,335],[438,352],[445,335],[580,335],[650,340],[734,374],[900,407],[1600,407]]);
  strip('Tidal canal','The tide reverses twice a day. Look between the bridges to see the light ripple on the current.',[
    [[280,728,2300],[610,728,2300]], [[275,855,1480],[640,855,1480]], [[230,1190,840],[720,1190,840]], [[200,1800,620],[760,1800,620]]
  ]);
  tower('Roof gardens','The long green roofs grow herbs and rice for the kitchens above the water.',false,910,925,1900,
    [[654,519,1540],[673,501,1470],[703,523,1440],[737,498,1310],[810,485,1180],[898,494,995],[938,466,950],[1110,495,790],[1600,533,650]]);
  tower('Lantern tower','The gold lamps guide pilots in low cloud. The last lamp marks the train crossing.',false,620,825,3000,
    [[111,574],[116,557],[128,550],[455,550],[638,550],[823,548],[862,565]]);
  tower('East docks','The sunlit concourse is the departure gate for the cloud ferries. The gardens below are open to anyone.',false,900,630,3010,
    [[-440,648],[95,648],[104,628],[169,613],[207,594],[228,594],[229,614],[345,611],[382,592],[384,614],[523,614],[565,594],[745,594],[806,611],[872,623],[916,609],[950,632],[1040,690],[1580,740]]);
  tower('Transit exchange','The coloured strip shows the next six departures. Blue flights stay inside the city. Gold flights climb above the cloud line.',true,-10,605,3010,
    [[-430,207],[110,214],[172,210],[199,204],[265,205],[282,214],[394,219],[428,224],[449,253],[475,262,555],[517,265,555],[552,214],[792,215],[812,272,575],[843,302,570],[888,302],[930,312],[959,292],[986,215],[1600,215]]);
  for (const [y,d,h] of [[746,1630,11],[774,1430,13],[803,1230,13],[827,1070,9],[849,960,17],[897,790,47]]) {
    strip(y===849?'Canal line':'Skybridge '+(y===897?'07':'network'),
      y===849?'The express has no driver. Watch for the two silver noses meeting above the canal.':'These crossings tie the two halves of the city together. The coloured lights mark the pedestrian deck.',
      [[ [288,y,d],[625,y,d] ],[ [288,y+h,d],[625,y+h,d] ]]);
  }

  // Close structural columns frame the additional field of view on desktop.
  for (const side of [-1,1]) {
    const base = side<0?0:900;
    strip('Lock station','The lock operators work here, just above the ferry channel.',[
      [[base,-800,490],[base+side*2500,-800,490]],[[base,2000,490],[base+side*2500,2000,490]]
    ]);
    const group = new T.Group();
    scene.add(group);
    inspect(group,'Lock station','The outermost gantry carries power from the canal turbines to the station.');
    const metal = new T.MeshStandardMaterial({color:0x39484b,metalness:.42,roughness:.56});
    const dark = new T.MeshStandardMaterial({color:0x141c23});
    const lamp = new T.MeshBasicMaterial({color:side<0?0x94faff:0xffe5ac});
    function beam(x,y,w,h,depth,mat) {
      const object = new T.Mesh(new T.BoxGeometry(w,h,16),mat);
      object.position.set(side*x,y,-depth);
      group.add(object);
    }
    const halo = new T.ShaderMaterial({
      transparent:true, depthWrite:false, blending:T.AdditiveBlending,
      uniforms:{ tint:{value:new T.Color(lamp.color)} },
      vertexShader:`varying vec2 point;
        void main(){ point=uv-.5; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader:`varying vec2 point; uniform vec3 tint;
        void main(){ gl_FragColor=vec4(tint,.48*exp(-7.*length(point))); }`
    });
    for (const x of [221,322,470]) {
      beam(x,0,24,1200,438,dark);
      const pipe = new T.Mesh(new T.CylinderGeometry(11,11,1200,20),metal);
      pipe.position.set(side*x,0,-435);
      group.add(pipe);
      beam(x-4,0,3,1200,423,dark);
      for(let i=-2;i<=2;i++) {
        beam(x,i*135,21,7,422,dark);
        beam(x-4,i*135+28,1.4,29,420,lamp);
        const glow = new T.Mesh(new T.PlaneGeometry(42,85),halo);
        glow.position.set(side*(x-4),i*135+28,-411);
        group.add(glow);
      }
    }
    for (const y of [-155,184]) {
      beam(399,y,340,16,447,metal);
      beam(399,y-9,340,4,442,dark);
    }
  }
  scene.add(new T.HemisphereLight(0xc8eeff,0x352b25,1.35));
  const sun = new T.DirectionalLight(0xffebcd,2);
  sun.position.set(-1,1,.24);
  scene.add(sun);
  return { map, update(seconds) { time.value = seconds; } };
}

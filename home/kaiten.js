// All distances along the belt are measured on its centreline. The steel
// links and the dishes share the same clock, including on the end turns.
export function kaiten(T, scene) {
  const radius = .68, turn = Math.PI * radius, half = 10 + turn;
  const length = half * 2;
  function pose(s) {
    const side = s < half ? 1 : -1;
    const d = s % half, angle = Math.max(0, d - 10) / radius;
    return [side * Math.cos(angle), side * Math.sin(angle), side * (Math.min(10,d) - 5)];
  }

  // Batch each recipe into a single indexed mesh with per-vertex glazes.
  const color = new T.Color();
  function batch() {
    const xyz = [], rgb = [], uv = [], indices = [];
    function vertex(x, y, z, tint, u = 0, v = 0) {
      xyz.push(x,y,z);
      color.set(tint).toArray(rgb,rgb.length);
      uv.push(u,v);
    }
    function grid(w,h,point) {
      for (let j=0; j<=h; j++) for (let i=0; i<=w; i++) {
        const a = xyz.length/3, b = a + w + 1;
        point(i/w, j, vertex);
        if (i<w && j<h) indices.push(a,b,a+1, b,b+1,a+1);
      }
    }
    function add(shape,tint) {
      const base = xyz.length/3, p = shape.attributes.position;
      for (let i=0; i<p.count; i++) vertex(p.getX(i),p.getY(i),p.getZ(i),tint);
      for (const index of shape.index.array) indices.push(index+base);
    }
    function geometry() {
      const g = new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
      g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      g.setIndex(indices);
      g.computeVertexNormals();
      return g;
    }
    return {grid,add,geometry};
  }

  const steel = new T.MeshStandardMaterial({vertexColors:true, metalness:.66, roughness:.25});
  const glow = new T.MeshBasicMaterial({vertexColors:true});
  function track(profile,material) {
    const shell = batch();
    // Straight sections need just one span. Use finer steps on the bends.
    const steps = [0];
    for (const offset of [0,half]) {
      for (let i=0; i<=40; i++) steps.push(offset+10+turn*i/40);
    }
    shell.grid(profile.length-1,steps.length-1,(u,j,vertex) => {
      const [r,y,tint] = profile[Math.round(u*(profile.length-1))];
      const [c,s,z] = pose(steps[j]);
      vertex(r*c,y,z+r*s,tint,u,steps[j]/length);
    });
    scene.add(new T.Mesh(shell.geometry(),material));
  }
  const dark=0x191e2a, silver=0xbdc6c8, gold=0xffb565;
  track([
    [0,1,0x414050],[.43,1,dark],[.436,1.046,dark],[.44,1.055,gold],
    [.465,1.055,gold],[.473,1.05,dark],[.473,1.027,dark],
    [.886,1.027,dark],[.886,1.049,silver],[.891,1.054,silver],
    [.911,1.054,silver],[.92,1.045,dark],[.92,1.025,dark],
    [.912,1.021,silver],[.912,.991,dark],[.922,.984,silver],
    [.922,.976,gold],[.915,.971,dark],[.915,.902,0x361613],
    [.922,.895,gold],[.922,.89,gold],[.914,.885,dark],[.914,0,dark]
  ],steel);
  track([[.914,1.016,0xacffff],[.914,1.005,0x29edff]],glow);
  track([[.916,.921,0xff9c36],[.916,.915,0xffeeb6]],glow);

  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const finish = ctx.createLinearGradient(0,0,0,64);
  for (const [at,tint] of [[0,'#15131e'],[.05,'#34313c'],[.08,'#ffffff'],
      [.12,'#bbb8b3'],[.92,'#909398'],[1,'#242630']]) finish.addColorStop(at,tint);
  ctx.fillStyle=finish;
  ctx.fillRect(0,0,128,64);
  for (const x of [7,121]) {
    ctx.fillStyle='#282128';
    ctx.beginPath();
    ctx.arc(x,32,2.1,0,Math.PI*2);
    ctx.fill();
  }
  const links = new T.CanvasTexture(canvas);
  links.colorSpace = T.SRGBColorSpace;
  links.wrapT = T.RepeatWrapping;
  links.repeat.y = 216;
  links.anisotropy = 4;
  const belt = steel.clone();
  belt.map = links;
  belt.metalness = .42;
  track([[.475,1.04,silver],[.885,1.04,silver]],belt);

  const glaze = new T.MeshStandardMaterial({vertexColors:true,roughness:.23});
  const fresh = new T.MeshStandardMaterial({vertexColors:true,roughness:.36});
  const count = 48;
  function instances(model,material,n) {
    const mesh = new T.InstancedMesh(model.geometry(),material,n);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  }
  // Contact falloff stays under each plate even on the bends. No shadow
  // pass is needed for the hundreds of moving parts.
  const shade = batch();
  const shadowRings = [[0,0x262531],[.075,0x484044],[.105,0xb0adb0],[.146,0xffffff]];
  shade.grid(20,shadowRings.length-1,(u,j,vertex) => {
    const [r,tint] = shadowRings[j], a = u*Math.PI*2;
    vertex(r*Math.cos(a),.0006,r*Math.sin(a),tint);
  });
  const shadows = instances(shade,new T.MeshBasicMaterial({
    blending:T.MultiplyBlending,premultipliedAlpha:true,vertexColors:true,transparent:true,depthWrite:false,fog:false
  }),count);

  function plate(base,inner) {
    const dish = batch();
    const rim = [[.051,.001,dark],[.056,.009,base],[.124,.028,base],
      [.132,.034,gold],[.132,.037,gold],[.125,.037,base],[.112,.032,base],
      [.11,.032,gold],[.107,.031,inner],[.08,.019,inner],[.052,.018,0x70605d],[0,.018,dark]];
    dish.grid(32,rim.length-1,(u,j,vertex) => {
      const [r,y,tint] = rim[j], a = u*Math.PI*2;
      vertex(r*Math.cos(a),y,r*Math.sin(a),tint);
    });
    return instances(dish,glaze,count/3);
  }
  const plates = [plate(0xac1b17,0xffeee0),plate(0x12465a,0x19354d),plate(0xf5ede1,0x292439)];

  function recipe(kind) {
    const food = batch();
    const rice = 0xfff6e4, nori = 0x12231a;
    function oval(x,y,z,w,h,d,tint,segments=8) {
      food.add(new T.SphereGeometry(1,segments,5).scale(w,h,d).translate(x,y,z),tint);
    }
    function disk(x,y,z,r,h,tint) {
      food.add(new T.CylinderGeometry(r,r,h,14).translate(x,y,z),tint);
    }
    if (kind==='maki' || kind==='roe') {
      for (const [x,z] of [[-.038,-.025],[.038,-.025],[0,.039]]) {
        disk(x,.046,z,.033,.054,nori);
        if (kind==='roe') {
          oval(x,.074,z,.03,.01,.03,0xc94105);
          for (let i=0;i<9;i++) {
            const a=i*Math.PI/4, r=i===8 ? 0 : .021;
            oval(x+Math.sin(a)*r,.08+(i%3)*.002,z+Math.cos(a)*r,.009,.009,.009,
              i%2 ? 0xff7910 : 0xff4d09,5);
          }
        } else {
          disk(x,.072,z,.029,.006,rice);
          disk(x-.006,.075,z,.012,.005,0xff583d);
          disk(x+.01,.075,z+.004,.008,.006,0x8eb836);
        }
      }
    } else {
      for (const side of [-1,1]) {
        const z = side*.034;
        const mound = new T.SphereGeometry(1,14,7);
        const p = mound.attributes.position;
        const press = v => Math.sign(v)*Math.abs(v)**.68;
        for (let i=0;i<p.count;i++) {
          const grain = 1+.045*Math.sin(i*8);
          p.setXYZ(i,press(p.getX(i))*.063,.043+press(p.getY(i))*.024,
            z+press(p.getZ(i))*.027*grain);
        }
        food.add(mound,rice);
        // The fillet curls over the ends of the rice. Its fat seams follow
        // the same surface and slant across the grain.
        const salmon = kind.startsWith('salmon');
        const fish = salmon ? 0xff6430 : kind==='egg' ? 0xffc024 : 0xc81e3e;
        function fillet(u,v,vertex,tint,lift) {
          const x = u*2-1;
          const taper = Math.sqrt(1-x**12);
          vertex(.078*x,.077-.034*x**4+(-.01*v*v+lift)*taper,z+.031*v*taper,tint);
        }
        food.grid(14,8,(u,j,vertex) => {
          const a = j*Math.PI/4;
          fillet(u,Math.sin(a),vertex,fish,.012*Math.cos(a));
        });
        if (kind==='salmon negi') {
          for (let i=-2;i<=2;i++) {
            const scallion = new T.TorusGeometry(.006,.0018,4,7);
            scallion.rotateX(i*.67).translate(i*.006,.093,z+.008*Math.sin(i*4));
            food.add(scallion,i%2 ? 0x6ba828 : 0xc0db55);
          }
        }
        if (kind==='egg') {
          food.add(new T.BoxGeometry(.022,.072,.061).translate(0,.055,z),nori);
        } else {
          for (let i=1;i<=6;i++) {
            food.grid(1,6,(u,j,vertex) => {
              const a=(j-3)*.48;
              fillet(i/7+.083*Math.sin(a)+u*(salmon ? .028 : .012),Math.sin(a),
                vertex,salmon ? 0xffcea1 : 0xf76670,.012*Math.cos(a)+.0014);
            });
          }
        }
      }
    }
    oval(.087,.032,0,.014,.014,.018,0x9fb93c);
    for (let i=0;i<3;i++) oval(-.085,.029+.005*i,.012*(i-1),.014,.006,.016,0xffb29b);
    return instances(food,fresh,count/6);
  }
  const menu = [
    ['salmon','Salmon nigiri · サーモン','Two slices of salmon over hand-shaped vinegared rice. The pale streaks of fat give each bite a buttery finish.'],
    ['maki','Salmon maki · 細巻き','Three small rolls with salmon and crisp cucumber. A thin sheet of toasted nori holds the rice and filling together.'],
    ['tuna','Tuna nigiri · まぐろ','Lean red tuna laid over vinegared rice. A little soy on the fish brings out its clean, savoury flavour.'],
    ['egg','Tamago nigiri · 玉子','Layers of sweet rolled omelette rest on rice, secured with a narrow strip of nori. A gentle finish to a sushi meal.'],
    ['roe','Ikura gunkan · いくら','A collar of nori holds glossy salmon roe above the rice. The little cups are called gunkan for their boat-like shape.'],
    ['salmon negi','Negi salmon · ねぎサーモン','Salmon nigiri topped with fine curls of spring onion. The sharp, fresh greens balance the richness of the fish.']
  ].map(([kind,title,description])=>({kind,title,description}));
  const dishes = menu.map(({kind})=>recipe(kind));
  // Food repeats every six slots, glazes every three. Both must identify
  // the same dish even when the visitor touches only the porcelain rim.
  dishes.forEach((mesh,i)=>mesh.userData.dish=()=>menu[i]);
  plates.forEach((mesh,i)=>mesh.userData.dish=id=>menu[(id*plates.length+i)%menu.length]);
  const moving = [shadows,...plates,...dishes];
  const matrix = new T.Matrix4();
  return function update(seconds) {
    const travel = seconds*.145 % length;
    links.offset.y = -travel/length*links.repeat.y;
    for (let i=0; i<count; i++) {
      const [c,s,z] = pose((travel+i*length/count)%length);
      matrix.makeRotationY(-Math.atan2(s,c)+.35*Math.sin(i*11));
      matrix.setPosition(radius*c,1.04,z+radius*s);
      shadows.setMatrixAt(i,matrix);
      plates[i%3].setMatrixAt(Math.floor(i/3),matrix);
      dishes[i%6].setMatrixAt(Math.floor(i/6),matrix);
    }
    for (const mesh of moving) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.boundingSphere = null; // Recalculate on the next raycast.
    }
  };
}

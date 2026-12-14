// The video runs for 20 seconds. Use its 900 × 1185 reference frame to
// choreograph the flights, leaving projection and occlusion to the camera.
export function traffic(T, scene, inspect) {
  const hull = new T.MeshBasicMaterial({vertexColors: true, toneMapped: false});
  const sun = new T.Vector3(-.46, .84, .26).normalize();
  const glint = new T.Vector3(-.15, .77, .62).normalize();

  // Bake the small panels and their lighting together for one draw per ship.
  // Faces underneath pick up a soft amber bounce from the canyon.
  function ship(name, description, build) {
    const vertices = [], colors = [];
    const normal = new T.Vector3(), color = new T.Color();
    function part(shape, x, y, z, paint, lit = false) {
      const {position, normal: normals} = shape.attributes;
      for (let i = 0; i < shape.index.count; ++i) {
        const j = shape.index.getX(i);
        vertices.push(x + position.getX(j), y + position.getY(j), z + position.getZ(j));
        color.setHex(paint);
        if (!lit) {
          normal.fromBufferAttribute(normals, j);
          color.multiplyScalar(.10 + .95 * Math.max(0, normal.dot(sun)));
          color.addScalar(.52 * Math.pow(Math.max(0, normal.dot(glint)), 30));
          color.r += .012 * Math.max(0, -normal.y);
        }
        colors.push(color.r, color.g, color.b);
      }
    }
    const box = (x,y,z, w,h,d, paint,lit) =>
      part(new T.BoxGeometry(w,h,d), x,y,z, paint,lit);
    const tube = (x,y,z, length,back,front, paint,lit) =>
      part(new T.CylinderGeometry(front,back,length,16).rotateZ(-Math.PI/2), x,y,z, paint,lit);
    build(box, tube);
    const mesh = new T.BufferGeometry();
    mesh.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
    mesh.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    const craft = new T.Mesh(mesh, hull);
    craft.name = name;
    scene.add(craft);
    inspect(craft, name, description);
    return craft;
  }

  const steel = 0x8a9294, ash = 0x414749, graphite = 0x282c30, ivory = 0xf2dfbe;
  const shuttle = ship('Orbital tender', 'Twin hot drives carry this tug up through the clouds. It returns with empty cargo frames from the orbital docks.', (box, tube) => {
    box(0,-3,0, 130,27,49, ash);
    box(5,-18,0, 121,5,43, graphite);
    box(63,1,0, 20,16,34, steel);
    box(72,2,0, 4,8,30, graphite);
    for (const side of [-1,1]) {
      const z = side * 19;
      tube(0,1,z, 120,17,14, ash);
      tube(54,1,z, 23,15,10, steel);
      tube(-57,1,z, 32,16,18, steel);
      tube(-71,1,z, 6,15,16, graphite);
      tube(-74,1,z, 1,10.8,11, 0xf64510,true);
      tube(-75,1,z, 2,6.8,7, 0xff9632,true);
      tube(-76,1,z, 1,3,3, 0xffeda6,true);
      for (let i=0; i<10; i++) {
        const r = 18 - i*.3;
        tube(-45+i*10,1,z, 8.6,r,r-.3, [steel,ash,graphite,0x605954][i%4]);
        box(-44+i*10,1,z+side*r, 7,7,1, i%3 ? ash : steel);
        box(-44+i*10,-15,z, 7,3,10, i%2 ? ash : graphite);
      }
      for (let i=0; i<5; i++) box(i*25-55,18,z, 12,7,9, i%2 ? ash : steel);
      box(47,-3,side*34, 43,10,8, steel);
      box(57,-2,side*38, 12,1,1, 0xffecab,true);
      box(-7,-21,z, 102,1,2, 0xb99456,true);
    }
  });

  const liner = ship('The causeway ferry', 'The ferry holds here while its magnetic coupler locks onto the tower. The windows along the cream hull look straight down to the canal.', (box,tube) => {
    tube(1,-2,0, 101,9,6, ash);
    tube(57,0,0, 18,5,1, ivory);
    tube(-53,0,0, 22,2,8, steel);
    box(-17,7,0, 51,4,11, 0xc4ae8c);
    for (const side of [-1,1]) {
      const z = side * 8;
      tube(-23,0,z, 56,6,6, ivory);
      tube(11,0,z, 12,6,3, ivory);
      tube(-55,0,z, 8,3,6, ivory);
      box(-24,1,z*1.72, 53,5,1, 0xc6b699,true);
      box(33,1,z, 33,4,1, 0xab9a80,true);
      box(-3,0,z*1.8, 10,7,2, ash);
      box(-3,0,z*1.95, 7,4,1, graphite);
      for (let i=0;i<12;i++) box(i*3-47,1,z*1.81, 1.6,1.6,1, i%5 ? graphite : 0xffda87, true);
      for (let i=0;i<8;i++) box(i*3+21,1,z*1.08, 2,1,1, graphite);
    }
    box(-22,-10,0, 43,2,9, graphite);
  });

  const barge = ship('Cloud collector', 'The spires on its stern comb water from low cloud. The tanks supply the gardens on the upper decks.', (box,tube) => {
    box(3,0,0, 70,6,9, ash);
    tube(-32,0,0, 22,1,4, ash);
    box(-18,3,0, 17,6,10, steel);
    for (let i=0;i<6;i++) tube(6*i-5,2,0, 5,4,4, i%2 ? graphite : ash);
    for (const x of [13,32,39]) {
      box(x,5,0, 2,15,6, steel);
      box(x,12,0, 2,1,2, 0xff825d,true);
    }
  });

  const courier = ship('Night mail', 'These small couriers fly in a tight formation to share a single lane. Watch for the blue lights under their wings.', (box,tube) => {
    tube(2,0,0, 50,6,1, 0x48647b);
    box(-5,0,0, 12,2,39, steel);
    for (const z of [-17,17]) {
      tube(-6,0,z, 20,4,2, graphite);
      box(-17,0,z, 2,4,4, 0x93ffff,true);
      box(-12,5,z, 5,9,1, 0xd86b3a);
    }
  });

  // Soft exhaust halos with the cores modelled in the hull itself.
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const fade = ctx.createRadialGradient(32,32,0,32,32,32);
  fade.addColorStop(0,'white');
  fade.addColorStop(.35,'rgba(255,255,255,.32)');
  fade.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle = fade;
  ctx.fillRect(0,0,64,64);
  const map = new T.CanvasTexture(canvas);
  function engines(parent,x,z,size,color) {
    const material = new T.SpriteMaterial({map,color,blending:T.AdditiveBlending,depthWrite:false});
    for (const side of [-1,1]) {
      const halo = new T.Sprite(material);
      halo.position.set(x,1,side*z);
      halo.scale.setScalar(size);
      parent.add(halo);
    }
    return material;
  }
  const burners = engines(shuttle,-79,19,56,0xff571d);
  shuttle.scale.x = 1.22;
  barge.scale.setScalar(1.9);
  liner.scale.setScalar(1.39);
  engines(courier,-19,17,23,0x4ffcff);
  const flock = [courier,courier.clone(),courier.clone()];
  scene.add(flock[1],flock[2]);
  inspect(flock[1],courier.name,'The lead courier sets the pace for the whole formation.');
  inspect(flock[2],courier.name,'The trailing courier keeps watch for incoming traffic.');

  function place(craft,x,y,depth) {
    craft.position.set((x-450)*depth/870,(592.5-y)*depth/870,-depth);
  }
  let nextFlight = 22, altitude, speed, spread;
  function update(seconds) {
    const t = seconds % 20;
    const climb = t > 16 ? t-20 : t;
    shuttle.visible = climb < 11;
    place(shuttle,179+68*climb,150-29*climb,850+123*Math.max(0,climb));
    shuttle.rotation.set(.035*Math.sin(climb*2),.84,.4+.033*climb,'ZXY');
    burners.opacity = .79+.11*Math.sin(t*19)+.07*Math.sin(t*31);
    barge.visible = t < 16;
    place(barge,663-34.5*t,269-t,1580);
    const approach = Math.max(0,7-t), leave = Math.max(0,t-11);
    const x = 553-8*approach**2-7*leave**2;
    liner.visible = x > 60;
    place(liner,x,421+1.7*Math.sin(t*1.4),1200);
    liner.rotation.z = .012*(approach-leave);

    // After the opening loop, a different flight path on each crossing.
    if (seconds >= nextFlight && speed === undefined) {
      altitude = 200+Math.random()*170;
      speed = 85+Math.random()*63;
      spread = 22+Math.random()*15;
    }
    const elapsed = seconds-nextFlight;
    const flying = elapsed >= 0 && elapsed*speed < 880;
    flock.forEach((bird,i) => {
      bird.visible = flying;
      if (!flying) return;
      const phase = elapsed-i*.36;
      place(bird,10+phase*speed,altitude+spread*i+12*Math.sin(phase),1050+i*120);
      bird.rotation.set(.46*Math.sin(phase),.4,-.15*Math.cos(phase));
    });
    if (elapsed >= 0 && !flying) {
      speed = undefined;
      nextFlight = seconds+8+Math.random()*14;
    }
  }
  return { update, liner };
}

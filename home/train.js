// Two pairs of coupled express cars, with a rounded cross-section tapering
// into the cab at each end. The side elevation doubles as a paint map.
export function train(T, scene, inspect) {
  const positions = [], uv = [], indices = [];
  const stations = [0, 66, 80, 89, 96, 102, 105];
  const roofs = [12,12,11,9,6,1,-3];
  const widths = [10,10,10,9,7,4,1];
  const sides = 16;
  for (let i = -6; i <= 6; i++) {
    const k = Math.abs(i), x = Math.sign(i)*stations[k];
    const bottom = k === 6 ? -6 : -9;
    for (let j = 0; j < sides; j++) {
      const angle = 2*Math.PI*j/sides;
      const curve = v => Math.sign(v)*Math.pow(Math.abs(v),.52);
      const y = bottom + (roofs[k]-bottom)*(1+curve(Math.cos(angle)))*.5;
      const z = widths[k]*curve(Math.sin(angle));
      const p = positions.length/3;
      positions.push(x,y,z);
      uv.push((x+105)/210,(y+10)/23);
      if (i < 6) {
        const next = j === sides-1 ? p-j : p+1;
        indices.push(p,p+sides,next, next,p+sides,next+sides);
      }
    }
  }
  const shell = new T.BufferGeometry();
  shell.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  shell.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  shell.setIndex(indices);

  function livery(silver) {
    const sheet = document.createElement('canvas');
    sheet.width = 840;
    sheet.height = 92;
    const c = sheet.getContext('2d');
    c.scale(4,4);
    const body = c.createLinearGradient(0,0,0,23);
    const shades = silver
      ? ['#393943','#ece6df','#858593','#363a42','#a1a2a8','#171a23']
      : ['#64636a','#fffaf0','#d6d8de','#aeb1b7','#bcbec5','#26272d'];
    shades.forEach((shade,i)=>body.addColorStop([0,.19,.39,.66,.8,1][i],shade));
    c.fillStyle = body;
    c.fillRect(0,0,210,23);
    for(let i=0;i<2;i++) {
      c.fillStyle = '#212632';
      c.beginPath();
      c.moveTo(10,12); c.lineTo(20,5); c.lineTo(27,5); c.lineTo(22,12);
      c.fill();
      c.fillRect(36,6,5,11);
      c.fillStyle = '#ffffff72';
      c.fillRect(37,7,.6,8);
      c.fillStyle = '#32313a99';
      for(const x of [33,44,55]) c.fillRect(x,1,.7,20);
      c.fillStyle = '#fff7d1';
      c.fillRect(3,15,5,1.5);
      c.translate(210,0);
      c.scale(-1,1);
    }
    c.fillStyle = '#252932';
    for(let i=0;i<15;i++) c.fillRect(46+i*8,9,silver ? 6.4 : 7.7,silver ? 4 : 2.8);
    c.fillRect(0,19,210,1.8);
    const map = new T.CanvasTexture(sheet);
    map.colorSpace = T.SRGBColorSpace;
    return new T.MeshBasicMaterial({map,side:T.DoubleSide});
  }

  const express = new T.Group();
  const paint = [livery(true), livery(false)];
  const bogie = new T.BoxGeometry(37,4,14);
  const chassis = new T.MeshBasicMaterial({color:0x35353b});
  for(let i=0;i<4;i++) {
    const car = new T.Mesh(shell,paint[Math.floor(i/2)]);
    car.position.x = (i-1.5)*211;
    for(const x of [-61,61]) {
      const base = new T.Mesh(bogie,chassis);
      base.position.set(x,-10,0);
      car.add(base);
    }
    express.add(car);
  }
  express.scale.setScalar(930/870);
  scene.add(express);
  inspect(express,'Canal express','Two silver cars and two pearl cars cross the canal together. At the next junction they split for the upper gardens and the harbour.');
  return seconds => {
    const t = seconds % 20;
    const x = t < 9 ? 399+(4.3-t)*151 : 399+(t-12.3)*151;
    express.visible = x > -180 && x < 1080;
    express.position.set((x-450)*930/870,(592.5-836)*930/870,-930);
  };
}

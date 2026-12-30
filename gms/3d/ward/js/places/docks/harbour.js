// The outer harbour. Coordinates in metres relative to the centre of the pier.
// A single prelit batch. All its posts are off the pier, down in the water.
import * as THREE from 'three';

export function harbour(magic = false) {
  const { PI, sin, cos, abs, max, min } = Math, tau = 2 * PI;
  let seed = 761;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  // Allocate once. Faces have independent normals, so four corners for each rectangle.
  const paint = new Map();
  let p = new Float32Array(75000), n = new Float32Array(p.length), col = new Float32Array(p.length);
  let pos = 0, ix = new Uint16Array(34000), ptr = 0;
  const grow = a => { const out = new a.constructor(a.length * 2); out.set(a); return out; };
  const haze = new THREE.Color(magic ? 0x434e68 : 0xdac8b0);
  const ink = magic ? 0x17212d : 0x233b45, iron = magic ? 0x485565 : 0x49565a;
  const pale = magic ? 0x9e987f : 0xe8dfc8, gold = magic ? 0xbb8343 : 0xd99c3d;
  const light = magic ? 0xff9b38 : 0xffda83, brick = magic ? 0x71342b : 0xab4231;
  const rope = magic ? 0x4a3931 : 0x958671, sea = -1.3, keel = -2.2;

  // Flat facets, warmer on the sun side, lighter and hazier with distance.
  function face(c, a, b, d, e, gain = 1) {
    const x = b[0]-a[0], y = b[1]-a[1], z = b[2]-a[2], X = d[0]-a[0], Y = d[1]-a[1], Z = d[2]-a[2];
    let i = y*Z-z*Y, j = z*X-x*Z, k = x*Y-y*X;
    const inv = 1 / Math.sqrt(i*i+j*j+k*k);
    i *= inv; j *= inv; k *= inv;
    const sun = max(0, -0.65*i + 0.58*j + 0.49*k);
    const diffuse = magic ? 0.47 + 0.12*j + 0.51*sun : 0.47 + 0.16*j + 0.76*sun;
    const amount = gain > 1.8 ? gain : diffuse * gain;
    let C = paint.get(c);
    if (!C) { C = new THREE.Color(c); paint.set(c,C); }
    const r = C.r * amount * (magic ? 0.89 : 1.05), g = C.g * amount, bl = C.b * amount * (magic ? 1.16 : 0.88);
    if (pos+12>p.length) { p=grow(p); n=grow(n); col=grow(col); }
    if (ptr+6>ix.length) ix=grow(ix);
    const o = pos / 3;
    ix[ptr++]=o; ix[ptr++]=o+1; ix[ptr++]=o+2;
    if (e) { ix[ptr++]=o; ix[ptr++]=o+2; ix[ptr++]=o+3; }
    const size=e ? 4 : 3;
    for (let j0=0;j0<size;j0++) {
      const v=j0===0 ? a : j0===1 ? b : j0===2 ? d : e;
      const dist = v[0]*v[0]+v[2]*v[2];
      const f = min(magic ? 0.54 : 0.52, max(0,dist - 630) * 0.000155);
      const q = (1-f) * (gain > 1.8 ? 1 : min(1,0.78 + (v[1]-sea)*0.09));
      p[pos]=v[0]; n[pos]=i; col[pos++]=r*q+haze.r*f;
      p[pos]=v[1]; n[pos]=j; col[pos++]=g*q+haze.g*f;
      p[pos]=v[2]; n[pos]=k; col[pos++]=bl*q+haze.b*f;
    }
  }
  // Two matching rings, clockwise seen from above, with the first edge facing +z.
  function join(c, low, high, gain = 1) {
    for (let i = 0; i < low.length; i++) {
      const j = (i+1)%low.length;
      face(c,low[i],low[j],high[j],high[i],gain);
    }
  }
  function cap(c, ring, gain) {
    for (let j = 1; j < ring.length - 1; j++) face(c,ring[0],ring[j],ring[j+1],null,gain);
  }
  function rect(x,y,z,w,d) {
    return [[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2]];
  }
  function block(c,x,y,z,w,h,d,gain = 1) {
    const lo = rect(x,y-h/2,z,w,d), hi = rect(x,y+h/2,z,w,d);
    join(c,lo,hi,gain); cap(c,hi,gain); cap(c,lo.reverse(),gain);
  }
  function ring(x,y,z,r,count,depth=r) {
    return Array.from({length:count}, (_,i) => [x+r*sin(tau*i/count),y,z+depth*cos(tau*i/count)]);
  }
  function drum(c,x,y,z,r,h,top=r,count=8) {
    const hi = ring(x,y+h,z,top,count);
    join(c,ring(x,y,z,r,count),hi);
    cap(c,hi);
  }
  function beam(c,a,b,width,tip=width) {
    const x=b[0]-a[0], y=b[1]-a[1], z=b[2]-a[2], len=Math.hypot(x,y,z), l=Math.hypot(x,z);
    const u=l ? z/l : 1, v=l ? -x/l : 0, r=v*y/len, s=(u*z-v*x)/len, t=-u*y/len;
    const section = (o,w) => {
      const at = (i,j) => [o[0]+(u*i+r*j)*w/2,o[1]+s*j*w/2,o[2]+(v*i+t*j)*w/2];
      return [at(-1,-1),at(1,-1),at(1,1),at(-1,1)];
    };
    const lo=section(a,width), hi=section(b,tip);
    join(c,lo,hi); face(c,...hi); face(c,...lo.reverse());
  }
  function cable(c,a,b,width,sag=0.35) {
    const mid=[(a[0]+b[0])/2,(a[1]+b[1])/2-sag,(a[2]+b[2])/2];
    beam(c,a,mid,width); beam(c,mid,b,width);
  }
  // Flat inset on a broadside or a deckhouse.
  function pane(c,x,y,z,w,h,gain=1) {
    face(c,[x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z],gain);
  }
  function flag(x,y,z,w,h,c) {
    const a=[x,y,z], b=[x+w*0.46,y+0.12,z-0.34], d=[x+w,y-0.22,z+0.15];
    face(c,a,[x,y-h,z],[b[0],b[1]-h,b[2]],b);
    face(c,b,[b[0],b[1]-h,b[2]],d);
  }

  // The breakwater, warehouses and the headland beyond.
  for (let band = 0; band < 2; band++) {
    const base = band ? 52 : 61, count = 68;
    const ridge = [];
    for (let i=0;i<count;i++) {
      const a = tau*i/count, r = base-3*random();
      const h = 4+1.5*sin(7*a)+3.3*cos(3*a+0.3)+2*random()+ (band ? 0 : 5);
      ridge.push([r*sin(a),h,r*cos(a)]);
    }
    for (let i=0;i<count;i++) {
      const a=ridge[i], b=ridge[(i+1)%count];
      face(magic ? 0x1a2532 : band ? 0x5b6c61 : 0x697b83, b,a,[a[0]*0.95,keel,a[2]*0.95],[b[0]*0.95,keel,b[2]*0.95],0.85+random()*0.18);
    }
  }
  function shed(x,z,w,d,h) {
    const wall=magic ? 0x4d4140 : random()<0.5 ? 0x958576 : 0x9fa8a7, roof=magic ? 0x283342 : 0x53686d;
    block(wall,x,(h-2)/2,z,w,h+2,d);
    const ridge=h+w*(magic ? 0.38 : 0.16);
    for (const s of [-1,1]) {
      const Z = z+s*d/2, X=x+s*(w/2+0.3);
      face(wall,[x-s*w/2,h,Z],[x+s*w/2,h,Z],[x,ridge,Z]);
      face(roof,[X,h-0.1,z+s*(d/2+0.3)],[X,h-0.1,z-s*(d/2+0.3)],[x,ridge,z-s*(d/2+0.3)],[x,ridge,z+s*(d/2+0.3)]);
      block(ink,x,1.5,Z,w*0.43,3,0.12);
      for (let j=-2;j<=2;j++) pane(magic ? light : ink,x+j*w/6,h-0.68,Z+0.08*s,w/8,0.74,magic ? 2.5 : 1);
      block(iron,x,h-0.05,Z,w+0.3,0.17,0.25);
      for (let j=0;j<4;j++) block(magic ? light : ink,x+s*w/2,h-1.4,z+d*(j-1.5)/5,0.07,0.77,d/7,magic ? 2.5 : 1);
    }
  }
  for (const s of [-1,1]) {
    block(iron,45*s,-1.2,0,9,3,55);
    for (let i=-2;i<=2;i++) shed(s*(45+random()*2),i*10,7,9,4+random()*4);
    for (let j=0;j<3;j++) {
      const x=s*(43+3*j), z=-14+16*j, h=9+random()*9;
      if (magic) {
        drum(iron,x,0,z,2.1,h,1.55);
        drum(ink,x,h,z,2.2,6,0.08);
        drum(light,x,h-1.3,z,1.65,0.5);
      } else {
        drum(0xb5aca1,x,0,z,2.7,7);
        drum(iron,x,6.9,z,2.8,0.42);
        drum(brick,x,7,z,0.78,h-7,0.55);
        for (const u of [1,3]) drum(pale,x,h-u,z,0.68,0.84);
      }
    }
    shed(12*s,24,14,10,6.5);
    shed(28*s,25,13,12,7.2);
    shed(6*s,39,11,10,8);
    if (!magic) {
      for (let i=0;i<2;i++) {
        const x=(28+12*i)*s;
        beam(iron,[x,0,-29],[x,11,-29],0.72);
        beam(iron,[x-4*s,8,-29],[x+7*s,16,-29],0.59);
        beam(iron,[x+7*s,16,-29],[x+7*s,9,-29],0.09);
        block(brick,x,10,-29,2.7,2,2);
        block(iron,x,-1,-29,6,3,5);
      }
    }
  }
  // Light on the western point.
  drum(iron,-34,keel,-18,4.4,3.1,3.25);
  drum(pale,-34,0.9,-18,1.85,9.3,1.08);
  drum(brick,-34,4.3,-18,1.60,2.45,1.40);
  drum(ink,-34,10.1,-18,1.33,0.64,1.82);
  drum(light,-34,10.74,-18,1.03,1.45);
  drum(brick,-34,12.19,-18,1.46,1.57,0.12);
  for (let i=0;i<6;i++) beam(ink,[-34+sin(i*tau/6),10.72,-18+cos(i*tau/6)],[-34+sin(i*tau/6),12.2,-18+cos(i*tau/6)],0.09);

  // Tenders, well clear of the entrance.
  function tender(x,z) {
    const lo=rect(x,keel,z,2.45,6), hi=rect(x,-0.25,z,3.2,7.4);
    join(ink,lo,hi); cap(rope,hi);
    face(brick,hi[1],hi[0],[x,-0.16,z+5.55]);
    for (const s of [-1,1]) face(ink,[x+s*1.60,-0.25,z+3.7],[x,-0.16,z+5.55],[x,keel,z+4.8],[x+s*1.225,keel,z+3]);
    if (magic) {
      beam(rope,[x,-0.25,z],[x,6,z],0.12);
      face(pale,[x,5.8,z],[x,0.22,z+1.2],[x-0.67,0.5,z-3.1]);
      flag(x,6,z,-1.7,0.5,brick);
    } else {
      block(pale,x,0.6,z,2.4,1.7,3.3); block(ink,x,1.18,z,2.46,0.52,3.35);
      block(brick,x,1.62,z,2.75,0.18,3.75);
      beam(iron,[x,1.7,z],[x,3.72,z],0.13); beam(iron,[x,3.26,z-1],[x,3.26,z+1],0.14);
      drum(brick,x,-0.25,z-2.4,0.52,2.3);
      drum(ink,x,2.05,z-2.4,0.52,0.45);
    }
  }
  tender(-27,1); tender(-35,12); tender(32,11);

  // North berth. Each station is [distance along keel, half beam, sheer].
  const Z = -19.6, plank = magic ? 0x52382b : 0x214257;
  const stations = [[-21,0.14,1.25],[-19,1.45,1.10],[-16.5,3.17,0.79],[-14,4.03,0.44],[-11,4.52,0.08],[-8,4.6,0],[0,4.6,0],[9,4.6,0],[12,4.43,0.07],[15,3.94,0.41],[16.5,3.27,0.62]];
  const strips = magic
    ? [[keel,0.72,ink],[-0.7,0.91,plank],[-0.5,0.95,gold],[0.08,1,plank],[0.24,1.015,iron],[1.50,1,plank],[1.66,1.025,gold],[2.33,1,plank],[2.45,1.02,gold]]
    : [[keel,0.87,brick],[-0.66,0.97,brick],[-0.45,0.99,0x883827],[1.93,1,plank],[2.09,1,0xc98337],[2.29,1,plank],[2.45,1.01,0x182632]];
  function strake(side, [y,w]) {
    return stations.map(([x,r,h]) => [x + (x < -13 ? max(0,2.45-y)*(-13-x)*0.062 : 0),y+h*max(0,y+0.72)/3.17,Z+side*r*w]);
  }
  for (let i=1;i<strips.length;i++) {
    const e=strake(1,strips[i-1]), f=strake(-1,strips[i-1]), a=strake(1,strips[i]), b=strake(-1,strips[i]);
    const c=strips[i][2];
    for (let j=1;j<a.length;j++) {
      face(c,e[j-1],e[j],a[j],a[j-1],0.9+0.1*random());
      face(c,f[j],f[j-1],b[j-1],b[j]);
      if (i===strips.length-1) face(rope,a[j-1],a[j],b[j],b[j-1]);
    }
    face(c,f[0],e[0],a[0],b[0]); face(c,e.at(-1),f.at(-1),b.at(-1),a.at(-1));
  }
  // Hawse, mooring lines and old tyres hanging from the two dolphins.
  for (const s of [-1,1]) {
    const x=13.7*s, z=-13.38;
    drum(iron,x,keel,z,0.44,2.92); drum(gold,x,0.70,z,0.50,0.14);
    drum(ink,x,0.84,z,0.20,0.45); drum(ink,x,1.29,z,0.28,0.08);
    for (const q of [-1,1]) cable(rope,[x+q*0.15,1.12,z],[s*(10.2+q*1.1),2.79,-15.35],0.08,0.35);
    for (let i=0;i<12;i++) {
      const tyre = (a,r) => [x+sin(a)*r,-0.2+cos(a)*r,z+0.48];
      const a=tau*i/12, b=tau*(i+1)/12;
      face(0x171d21,tyre(a,0.71),tyre(a,0.4),tyre(b,0.4),tyre(b,0.71));
    }
    for (let j=0;j<2;j++) {
      drum(ink,s*(9.1+2.2*j),2.44,-15.42,0.17,0.5);
      drum(ink,s*(9.1+2.2*j),2.94,-15.42,0.27,0.09);
    }
  }
  for (let j=0;j<=20;j++) {
    const x=j-10;
    beam(pale,[x,2.45,-15.16],[x,3.35,-15.16],0.045);
    if (j%2===0) {
      if (magic) {
        pane(ink,x,0.86,-14.96,0.88,0.82);
        pane(light,x,0.87,-14.94,0.58,0.54,2.4);
        pane(ink,x,0.87,-14.92,0.065,0.58);
        pane(ink,x,0.87,-14.92,0.60,0.056);
        block(0x332824,x,1.34,-14.77,0.97,0.08,0.54);
      } else {
        pane(ink,x,1.57,-14.994,0.52,0.21);
        pane(0x59808a,x,1.65,-14.986,0.50,0.039);
        const w=0.04+random()*0.18;
        face(0x795449,[x-w,1.46,-14.99],[x,-0.28+random(),-14.98],[x+w,1.46,-14.99]);
      }
    }
  }
  for (let y of [2.97,3.35]) beam(magic ? rope : pale,[-10.03,y,-15.16],[10.03,y,-15.16],0.052);
  if (!magic) {
    // Fluted sides, corner castings, twist locks and a small pair of hazmat diamonds.
    const palette=[0xb44b32,0x447176,0xd5a044,0xf1e7c9,0x334d6e,0x9a4031];
    function container(x,y,z,c) {
      block(c,x,y,z,6.04,2.54,2.45);
      const f=z+1.225;
      for (const a of [-1,1]) {
        pane(ink,x,y+a*1.204,f+0.013,6,0.086);
        pane(c,x+a*2.92,y,f+0.023,0.132,2.5,1.35);
        for (const b of [-1,1]) {
          block(iron,x+2.91*a,y+1.21*b,f,0.16,0.12,0.12);
          block(iron,x+3.03*a,y,z+b*0.60,0.045,2.26,0.055);
        }
        block(ink,x+a*3.023,y,z,0.027,2.48,0.046);
      }
      for (let j=-9;j<=9;j++) {
        const a=x+j*0.296;
        pane(c,a-0.079,y,f+0.012,0.064,2.26,0.50);
        pane(c,a+0.077,y,f+0.012,0.039,2.26,1.52);
      }
      pane(pale,x+2.42,y+0.68,f+0.038,0.53,0.29);
      for (const a of [2.07,2.46]) face(gold,[x+a-0.17,y-0.70,f+0.04],[x+a,y-0.87,f+0.04],[x+a+0.17,y-0.70,f+0.04],[x+a,y-0.53,f+0.04]);
    }
    for (let i=0;i<3;i++) for (let j=0;j<2;j++) {
      const x=-11.05+i*6.18;
      container(x,3.86,-17.34-j*2.58,palette[(i*2+j+1)%6]);
      if (i!==0 || j===1) container(x,6.43,-17.34-j*2.58,palette[(i*3+j)%6]);
    }
    container(-4.87,9,-19.92,palette[4]);
    // Wheelhouse set high over the engine room.
    block(pale,8.86,5.70,Z,8.54,6.44,7.25);
    for (let i=0;i<3;i++) {
      const y=3.82+i*1.98;
      block(0xa19e8d,8.86,y-0.75,Z,8.90,0.18,7.55);
      for (let j=0;j<8;j++) {
        const x=5.18+j*1.04;
        pane(ink,x,y,-15.96,0.63,0.66);
        pane(j===2&&i===1 ? light : 0x42606b,x,y,-15.95,0.55,0.51);
      }
      for (const s of [-1,1]) {
        const x=s<0 ? 4.5 : 13.28;
        for (let q=0;q<4;q++) block(ink,x,y,Z+q*1.43-2,0.24,0.65,0.83);
      }
    }
    block(ink,8.66,8.96,Z,9.34,0.20,8.37);
    // Sloping glass, sun visor, bridge wings and both running lights.
    block(0x334751,8.66,9.94,Z,9.29,1.88,8.21);
    block(pale,8.66,9.28,Z,9.51,0.52,8.48);
    for (let i=-5;i<=5;i++) {
      const x=8.66+i*0.84;
      pane(i%3 ? 0x406375 : 0x74939a,x,10.12,-15.477,0.76,1.03);
      beam(pale,[x-0.40,9.5,-15.42],[x-0.40,10.78,-15.42],0.062);
    }
    block(pale,8.66,10.90,Z,9.81,0.31,8.96);
    block(brick,8.66,11.06,Z,9.84,0.08,9);
    for (const s of [-1,1]) {
      block(pale,8.66+4.94*s,9.20,Z,0.72,0.64,5);
      block(s<0 ? brick : 0x488760,8.66+4.94*s,9.64,Z+2.31,0.25,0.29,0.29);
    }
    for (let j=0;j<2;j++) {
      const y=11.21+0.64*j;
      block(iron,9,y,-15.43,8.8,0.043,0.043);
    }
    for (let j=0;j<=8;j++) block(iron,4.6+j*1.10,11.53,-15.43,0.038,0.66,0.038);
    drum(pale,7.8,11.10,Z,0.18,5.88,0.057);
    for (let i=0;i<3;i++) block(pale,7.8,12.3+i*1.4,Z,4.12-i*0.88,0.095,0.21);
    flag(7.8,16.9,Z,2.2,0.94,brick);
    block(brick,12.27,12,Z-1,1.62,3,2.93); block(ink,12.27,13.32,Z-1,1.73,0.68,3);
    for (const x of [11.86,12.66]) drum(iron,x,13.47,Z-0.96,0.33,0.77);
    drum(iron,-16.4,3.28,Z,0.14,6.34,0.072);
    block(pale,-16.4,8.64,Z,2.14,0.084,0.08);
    cable(ink,[-19.7,3.58,Z],[-16.4,9.44,Z],0.045);
    cable(ink,[-16.4,9.44,Z],[7.8,16.42,Z],0.043,1.26);
    flag(-16.4,9.41,Z,1.63,0.81,brick);
  }

  if (magic) {
    // The stern galleries have shallow, leaded lantern windows.
    for (let i=0;i<3;i++) {
      const y=3.32+i*1.41, x=12.5+i*0.32, f=-15.66+i*0.12;
      block(0x382a26,x,y,Z,6.57,1.39,2*(f-Z));
      block(gold,x,y+0.7,Z,6.9,0.17,2*(f-Z)+0.43);
      for (let j=-3;j<=3;j++) {
        const X=x+j*0.86;
        pane(ink,X,y,f+0.01,0.77,1.24);
        pane(light,X,y,f+0.023,0.59,0.93,2.16+0.77*random());
        pane(ink,X,y,f+0.04,0.06,1.1);
        pane(ink,X,y+0.14,f+0.044,0.65,0.07);
        block(rope,X+0.41,y,f+0.19,0.097,1.38,0.13);
      }
    }
    for (const x of [10.86,15.98]) {
      drum(ink,x,6.88,-16.08,0.52,1.23,0.69);
      drum(light,x,8.11,-16.08,0.39,0.86,0.48);
      drum(gold,x,8.97,-16.08,0.68,1.33,0.05);
    }
    const timber=0x483326;
    beam(timber,[-16,3.4,Z],[-27.56,7.18,Z],0.46,0.23);
    beam(rope,[-20.59,0.34,Z],[-27.49,7.04,Z],0.08);
    face(0xad986b,[-27,7.26,Z],[-12.71,17.5,Z],[-17.5,6.51,Z]);
    cable(rope,[-27.56,7.22,Z],[-12.21,18.4,Z],0.067);
    const masts=[[-12.1,18.6,9.9],[0,22.7,12.7],[11,17.2,8.6]];
    for (let i=0;i<masts.length;i++) {
      const [x,h,w]=masts[i];
      const y0=i===2 ? 7 : 2.5;
      beam(timber,[x,y0,Z],[x,h,Z],0.52,0.16);
      drum(rope,x,h*0.66,Z,0.56,0.76,0.92);
      drum(gold,x,h*0.66+0.76,Z,0.98,0.10);
      for (let j=0;j<3;j++) drum(gold,x,h*0.75+j*0.35,Z,0.21,0.1);
      flag(x,h,Z,i===1 ? 6.6 : 3.5,i===1 ? 1.65 : 1.1,0x9f4330);
      if (i) cable(rope,[masts[i-1][0],masts[i-1][1]-1,Z],[x,h-1,Z],0.055,1.23);
      for (const s of [-1,1]) {
        const foot=[x+4*s,y0+0.5,Z+2.69];
        beam(rope,[x,h-1,Z],foot,0.060);
        for (let j=0;j<4;j++) {
          const at=t=>[x+s*(1-t)*(1.72+j*0.34),y0+(h*0.66-y0)*t,Z+3.49*(1-t)];
          beam(rope,at(0),at(1),0.044);
          if (!j) for (let k=1;k<10;k++) {
            const t=k*0.067, a=at(t);
            beam(rope,a,[a[0]+s*(1-t)*1.02,a[1],a[2]],0.037);
          }
        }
      }
      // Billow and loose, torn lower panels. Wind slews each yard a different amount.
      const count=i===2 ? 2 : 3;
      for (let j=0;j<count;j++) {
        const W=w*(1-j*0.17), H=(h-2-y0)/count, y=h-1.84-(count-j-1)*H;
        const twist=0.21-0.109*i+j*0.026, color=j===0 ? 0x863d36 : 0x918d77;
        const yard=u=>[x+W*u,y,Z+0.43+twist*u*W];
        beam(timber,yard(-0.56),yard(0.56),0.18);
        for (const s of [-1,1]) {
          const a=yard(0.55*s); cable(rope,a,[x,min(y+3,h),Z],0.055,0.22);
          cable(rope,a,[x+s*(W*0.37),y-H,Z+0.50],0.052,0.37);
        }
        const torn=Array.from({length:15},()=>0.01+random()**4*0.20);
        const at=(u,v,offset=0) => {
          const a=u*2-1, q=sin(PI*v)*(1-0.39*a*a);
          return [x+a*W*0.5*(1-0.07*v-0.08*q), y-v*H*(0.93-0.15*(1-a*a)), Z+0.47+twist*a*W*0.5+q*1.37+v*0.14+offset];
        };
        for (let k=0;k<14;k++) {
          const u=k/14, v=(k+1)/14;
          const c=j===0 && (k===0 || k===13) ? gold : color;
          for (let l=0;l<5;l++) {
            const top=l*0.17, low=(l+1)*0.17;
            face(c,at(u,low),at(v,low),at(v,top),at(u,top),k%2 ? 1 : 0.92);
          }
          if ((3+k*17+j*7+i)%11) {
            face(c,at(u,0.85),at(u+0.003,0.99+torn[k]),at(v-0.003,0.96+torn[k+1]),at(v,0.85));
          }
        }
        // A ring split by a long needle, painted on the mainsail.
        if (i===1 && j===0) {
          const point = (a,r) => at(0.5+sin(a)*r,0.48+cos(a)*r*2.4,0.10);
          for (let k=0;k<26;k++) {
            const a=k*tau/26, b=(k+1)*tau/26;
            face(0xe1ad64,point(a,0.103),point(b,0.103),point(b,0.123),point(a,0.123));
          }
          for (let k=0;k<8;k++) {
            const t=0.09+0.10*k, u=t+0.10, f=sin(k*PI/8)*0.016, g=sin((k+1)*PI/8)*0.016;
            const a=at(0.5-f,t,0.11), b=at(0.5-g,u,0.11), d=at(0.5+g,u,0.11), e=at(0.5+f,t,0.11);
            if (k===7) face(gold,a,b,e); else face(gold,a,b,d,k===0 ? null : e);
          }
        }
      }
    }
  }
  // End of the crane rails, east of the playable quay.
  for (const z of [-9,1]) {
    for (const x of [19.6,26]) {
      block(iron,x,-0.78,z,2.45,3.25,2.85);
      block(0x868582,x,0.87,z,2.81,0.38,3.17);
    }
    block(ink,22.8,0.44,z,9,0.68,1.56);
  }
  if (!magic) {
    // Lattice ship-to-shore gantry, braced back to its two high points.
    const paint=0xcd6732, dark=0x683524;
    for (const x of [19.6,26]) {
      block(iron,x,1.11,-4,0.63,0.53,13);
      for (const s of [-1,1]) {
        beam(paint,[x,1.12,-4+s*5],[x,13.6,-4+s*1.56],0.91,0.68);
        block(dark,x,1.62,-4+s*5,1.26,1,2.1);
        for (const z of [-0.64,0.64]) beam(ink,[x-0.69,1.35,-4+s*5+z],[x+0.69,1.35,-4+s*5+z],0.66);
      }
      beam(paint,[x,8,-6.87],[x,8,-1.13],0.54);
    }
    for (const z of [-5.5,-2.5]) {
      for (const y of [13.7,15.12]) block(paint,19,y,z,33,0.24,0.27);
      for (let i=0;i<22;i++) {
        const x=2.5+i*1.5;
        beam(paint,[x,i%2 ? 13.77 : 15,z],[x+1.5,i%2 ? 15 : 13.77,z],0.139);
      }
      beam(paint,[19.6,14,z],[21.5,23,z],0.60);
      beam(paint,[21.5,23,z],[26,14,z],0.48);
      for (const x of [2.6,11.1,34.9]) beam(iron,[21.5,22.85,z],[x,15.12,z],0.115);
      block(iron,21.5,23,z,1.02,0.72,1.04);
    }
    for (const x of [2.53,11,19.6,26,31,35.49]) block(iron,x,14.4,-4,0.34,1.58,3.15);
    for (const z of [-9,1]) beam(paint,[19.6,1.8,z],[26,1.8,z],0.47);
    block(pale,30.3,16.3,-4,5.2,2.2,4.28); block(dark,34.1,13.10,-4,2.8,2.12,3.25);
    for (let i=0;i<5;i++) block(iron,27.65,15.67+0.29*i,-4,0.16,0.15,2.98);
    block(paint,12.4,13.31,-4,3.5,0.63,4.58);
    block(pale,13.1,12.12,-1.45,2.41,2.41,1.85);
    block(ink,13.1,12.27,-1.45,2.5,1.29,1.92);
    block(paint,13.1,13.31,-1.45,2.75,0.36,2.03);
    for (const s of [-1,1]) for (const q of [-1,1]) {
      beam(iron,[12.4+s*1.46,13.12,-4+q*1.55],[12.4+s*2.6,8.1,-4+q*0.88],0.055);
    }
    block(gold,12.4,8.04,-4,6.32,0.49,2.03);
    for (const s of [-1,1]) for (let i=-3;i<=3;i++) {
      beam(ink,[12.5+i*0.9,8.27,-4+s*1.03],[12.12+i*0.9,7.81,-4+s*1.03],0.21);
    }
  }

  if (magic) {
    // The Keeper. A weathered stone figure with the last light of the harbour.
    block(ink,22.8,1,-4,9,1.7,12.9);
    const stone=0x596174, shadow=0x30394b, jade=0x5a827e;
    drum(shadow,22.8,1.82,-4,4.27,0.84,4.15,12);
    drum(stone,22.8,2.66,-4,3.89,1.11,3.56,12);
    drum(gold,22.8,3.77,-4,3.65,0.23,3.65,12);
    // Forward is towards the entrance. The lantern hangs over the berth.
    const P=(u,y,v) => [22.8+0.6*u-0.8*v,y,-4+0.8*u+0.6*v];
    const circle=(y,u,v,w,d,fold=0) => Array.from({length:24},(_,i)=>{
      const a=i*tau/24, f=1-(i%2)*fold;
      return P(u+sin(a)*w*f,y,v+cos(a)*d*f);
    });
    let prev=circle(3.98,0,0,3.36,3.19,0.11);
    for (const [y,v,w,d,fold,c] of [[5,0,3.21,2.99,0.16,stone],[10.2,0.32,1.96,1.79,0.24,stone],[10.48,0.32,2,1.82,0.14,gold],[13,0.28,2.62,1.94,0.11,stone],[14.21,0.19,2.72,1.85,0.12,jade],[15.46,0,1.38,1.29,0.1,jade]]) {
      const next=circle(y,0,v,w,d,fold); join(c,prev,next); prev=next;
    }
    cap(stone,prev);
    for (const s of [-1,1]) {
      beam(gold,P(1.72*s,14.58,1.32),P(0,12.74,2.36),0.16);
      beam(shadow,P(1.34*s,4,3),P(0.48*s,10.28,2.12),0.19);
    }
    beam(gold,P(0,12.14,2.34),P(0,13.02,2.34),0.5);
    beam(iron,P(0,14.89,0),P(0,17,0.7),2.1);
    const hood=[circle(14.98,0,0.55,1.87,1.42),circle(17.65,0,0.47,1.58,1.85),circle(18.71,0,0.36,0.74,0.8)];
    join(shadow,hood[0],hood[1]); join(jade,hood[1],hood[2]); cap(jade,hood[2]);
    face(ink,P(-0.68,15,2.09),P(0.68,15,2.09),P(1.08,17.39,2.44),P(-1.08,17.39,2.44));
    for (const s of [-1,1]) {
      beam(jade,P(0.61*s,14.78,2.10),P(1.03*s,17.26,2.42),0.41,0.57);
      beam(gold,P(1.03*s,17.25,2.42),P(0,17.91,2.14),0.24);
      face(light,P(0.16*s,16.28,2.51),P(0.64*s,16.54,2.51),P(0.32*s,16.24,2.51),null,4);
    }
    for (let i=-5;i<=5;i++) {
      const a=i*0.356;
      beam(gold,P(1.72*sin(a),16.62+1.76*cos(a),0),P(3.46*sin(a),16.62+(i%2 ? 3.56 : 4.57)*cos(a),0),0.41,0.041);
    }
    beam(stone,P(2,13.6,0),P(3.91,11.22,0.08),1.72,1.43);
    beam(jade,P(3.91,11.22,0.08),P(3.49,12.35,3.22),2.51,1.16);
    beam(gold,P(3.5,3.97,3.46),P(3.5,18,3.46),0.24);
    for (const s of [-1,1]) beam(gold,P(3.5,16.49,3.46),P(3.5+0.87*s,18.37,3.46),0.41,0.045);
    beam(stone,P(-2.1,13.73,0),P(-3.66,13.2,2.6),1.6,1.71);
    beam(jade,P(-3.66,13.2,2.6),P(-3.91,14.1,5.22),2.45,1.24);
    beam(gold,P(-3.9,14.1,5.2),P(-3.95,14.2,5.52),1.25);
    beam(stone,P(-3.95,14.2,5.52),P(-3.98,14.06,6.11),0.88);
    const [x,,z]=P(-3.98,14.06,6.11);
    beam(iron,[x,14.11,z],[x,9.25,z],0.15);
    for (let j=0;j<6;j++) drum(gold,x,10.33+j*0.56,z,0.17,0.15,0.17,6);
    drum(gold,x,9.12,z,1.41,1.08,0.13);
    drum(ink,x,6.3,z,1.06,0.27,1.43);
    drum(gold,x,5.21,z,0.16,1.09,1.06);
    for (let j=0;j<8;j++) {
      const a=tau*j/8;
      beam(iron,[x+1.16*cos(a),6.48,z+1.16*sin(a)],[x+1.16*cos(a),9.14,z+1.16*sin(a)],0.14);
    }
    join(light,ring(x,6.53,z,1.08,8),ring(x,9.18,z,1.08,8),3.5);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.BufferAttribute(p.subarray(0,pos),3));
  geometry.setAttribute('normal',new THREE.BufferAttribute(n.subarray(0,pos),3));
  geometry.setAttribute('color',new THREE.BufferAttribute(col.subarray(0,pos),3));
  geometry.setIndex(new THREE.BufferAttribute(ix.subarray(0,ptr),1));
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(),65);
  return geometry;
}

// Coordinates are in the 900 × 1185 opening shot. Bake the tube halos into
// small textures so the city doesn't need a full-screen bloom pass.
export function neon(THREE, scene, inspect) {
  function surface(w, h, resolution = 2) {
    const canvas = document.createElement('canvas');
    canvas.width = w * resolution;
    canvas.height = h * resolution;
    const ctx = canvas.getContext('2d');
    ctx.scale(resolution, resolution);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return { ctx, texture };
  }

  function panel(texture, x, y, depth) {
    const { width, height } = texture.image;
    const scale = depth / 870;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width / 2, height / 2),
      new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false }));
    mesh.position.set((x - 450) * scale, (592.5 - y) * scale, -depth);
    mesh.scale.setScalar(scale);
    scene.add(mesh);
    return mesh;
  }

  const cyan = '#18ebff', gold = '#ffbe27', pink = '#ff278d';
  function artwork(warm, open) {
    const { ctx, texture } = surface(232, 280);
    ctx.translate(30, 28);
    ctx.lineCap = ctx.lineJoin = 'round';
    const tube = (path, color, thickness = 3.6) => {
      const shape = new Path2D(path);
      ctx.shadowColor = ctx.strokeStyle = color;
      ctx.lineWidth = thickness + 1;
      ctx.shadowBlur = 24;
      ctx.stroke(shape);
      ctx.shadowBlur = 7;
      ctx.stroke(shape);
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#fffef6';
      ctx.lineWidth = thickness * 0.57;
      ctx.stroke(shape);
    };
    const tint = ctx.createLinearGradient(0, 0, 0, 225);
    tint.addColorStop(0, '#043c57ee');
    tint.addColorStop(0.36, '#091632eb');
    tint.addColorStop(1, '#041330e0');
    ctx.fillStyle = tint;
    ctx.beginPath();
    ctx.roundRect(-4, -5, 176, 226, 8);
    ctx.fill();
    ctx.fillStyle = '#45cfff27';
    for (let y = 2; y < 216; y += 4) ctx.fillRect(1, y, 166, 1);
    tube('M0 132V2Q0 0 3 0H164Q168 0 168 4V153 M0 174V208L10 214 M114 215H167V209', open ? pink : cyan, 5);

    // Bent script tubes, followed by 回転寿司 (conveyor-belt sushi).
    if (open) {
      tube('M27 19C9 36 7 67 28 56C48 42 52 4 27 19M46 58L58 15M51 20C86 1 88 34 54 39M113 16H92L79 57H102M88 36H104M114 57L128 16L138 57L153 16', warm ? gold : cyan, 5);
    } else {
      tube('M22 31C56 18 33 5 21 24C10 43 39 38 32 54C27 65 1 59 11 51Q17 47 26 51M41 38C56 1 66 8 52 36C31 80 56 55 75 21L63 58M81 31C111 18 94 5 80 23C66 40 98 37 89 54C84 64 62 60 72 51Q77 47 84 51M97 58L112 20M121 16L107 59M91 46Q98 38 121 40M134 18L120 59M140 39L151 16', warm ? gold : cyan, 4.8);
    }
    tube('M13 73H41V110H13Z M21 84H33V100H21Z M56 70V112M48 75H65M49 82H63V98H49Z M50 90H62M48 105H63M68 75H79M67 87H80M74 88L67 109L80 106M77 98L82 111', gold, 2.9);
    tube('M90 74H116M92 81H115M88 88H118M103 69Q102 98 88 111M92 96H118M111 90V112L106 110M98 101L102 107M124 72H152V111H147M125 80H145M127 87H142V102H127Z', '#ff4a23', 3.1);

    // Two rolls and a porcelain plate.
    tube('M108 163C181 161 185 201 118 207M114 177C146 177 141 197 112 197', '#5098ff', 3);
    tube('M3 164L11 193M19 172L25 210C30 231 101 221 105 201L111 170', cyan, 3.4);
    tube('M19 177C-23 152 28 124 74 145M100 158C77 134 1 158 22 184C39 205 110 191 104 164', gold, 4.3);
    tube('M15 163Q13 148 38 152M31 180Q29 158 57 164T82 169Q88 180 96 172', pink, 2.8);
    tube('M40 174Q52 182 48 170M48 185Q63 165 75 180L68 179', '#31cfff', 2.8);
    tube('M84 211L167 98M90 213L185 110', pink, 4);
    tube('M104 134V149M97 142H111M122 128V137M117 133H126', warm ? cyan : gold, 2);
    return texture;
  }

  const cards = [artwork(false, false), artwork(true, false), artwork(false, true), artwork(true, true)];
  const sign = panel(cards[0], 719, 240, 560);
  inspect(sign, 'Skyline Sushi', 'A conveyor belt runs through both towers. The chef sends a plate across the canal every time the sign lights up.');

  const strip = surface(50, 180);
  const bridge = surface(354, 58);
  panel(strip.texture, 153, 355, 585);
  panel(bridge.texture, 470, 932, 760);
  const lamps = ['#ff4726', gold, '#95ff27', cyan];
  const floors = ['#f4ffff', pink, cyan, '#04aaa5', '#35c9ff', '#2a60fa'];

  function lights(frame) {
    const left = strip.ctx;
    left.clearRect(0, 0, 50, 180);
    left.shadowBlur = 17;
    for (let i = 0; i < 6; i++) {
      left.fillStyle = left.shadowColor = floors[(i + frame) % 6];
      left.fillRect(15, 15 + i * 25, 20, 24);
    }
    left.shadowBlur = 0;
    left.fillStyle = '#061f4230';
    for (let x = 16; x < 35; x += 4) left.fillRect(x, 15, 1, 149);
    strip.texture.needsUpdate = true;

    const span = bridge.ctx;
    span.clearRect(0, 0, 354, 58);
    span.shadowBlur = 14;
    for (let i = -9; i <= 9; i++) {
      span.shadowColor = span.fillStyle = lamps[(i + 12 + frame) % 4];
      span.fillRect(175 + i * 17.35, 34 - i * i * 0.19, 3, 6);
    }
    bridge.texture.needsUpdate = true;
  }

  let lastFrame = -1;
  return function update(seconds, visibleWidth, visibleHeight, centerY) {
    const frame = Math.floor(seconds * 3);
    if (frame !== lastFrame) {
      lights(frame);
      lastFrame = frame;
    }
    // Keep the tubes just inside the right edge on narrow phones and
    // under the skyline on short, wide screens.
    const size = Math.min(1, visibleWidth / 810, visibleHeight / 600);
    sign.scale.setScalar(size * 560 / 870);
    sign.position.x = Math.min(269, visibleWidth / 2 - size * 120) * 560 / 870;
    const top = centerY - visibleHeight / 2;
    sign.position.y = (592.5 - Math.max(240, top + 158 * size)) * 560 / 870;

    const phase = seconds % 20;
    const age = seconds < 20 ? phase - 5 : phase % 10;
    const duration = seconds < 20 ? 8.7 : 8;
    const glow = THREE.MathUtils.smoothstep(age, 0, 0.5) * (1 - THREE.MathUtils.smoothstep(age, duration - 0.8, duration));
    sign.visible = glow > 0;
    sign.material.opacity = glow * (0.96 + 0.04 * Math.sin(seconds * 4.5));
    const open = seconds >= 20 && age > 4;
    sign.material.map = cards[(open ? 2 : 0) + Math.floor(seconds * 1.35) % 2];
  };
}

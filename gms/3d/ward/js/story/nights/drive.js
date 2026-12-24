// The way home at three in the morning, seen from the passenger seat: a dark window, rain, lamps going by. Laid over the picture, under the words.
// What moves outside is left to the browser's own animations, so it goes on smoothly whatever else is loading.
const el = (cls, to, tag = 'div') => { const e = document.createElement(tag); e.className = cls; to?.append(e); return e; }, rnd = s => () => (s = s * 16807 % 2147483647) / 2147483647;

function street(near) {      // roofs, trees, a window here and there where somebody else is awake
  const c = document.createElement('canvas'); c.width = 1600; c.height = 220; const g = c.getContext('2d'), r = rnd(near ? 77 : 31); g.fillStyle = near ? '#05080b' : '#0a1016'; let x = 0;
  while (x < 1600) { const w = Math.min(1600 - x, 90 + r() * 130), h = (near ? 60 : 92) + r() * 46, y = 220 - h; g.fillStyle = near ? '#05080b' : '#0a1016';
    if (r() < (near ? 0.55 : 0.3)) { for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(x + w * (0.15 + r() * 0.7), y + 20 + r() * 40, 16 + r() * 22, 0, 7); g.fill(); } g.fillRect(x + w * 0.45, y + 40, 8, h); }
    else { g.beginPath(); g.moveTo(x + 2, 220); g.lineTo(x + 2, y + 26); g.lineTo(x + w * 0.5, y); g.lineTo(x + w - 2, y + 26); g.lineTo(x + w - 2, 220); g.fill(); if (r() < 0.34) { g.fillStyle = r() < 0.7 ? '#d9a55c' : '#9db7cf'; g.fillRect(x + w * (0.25 + r() * 0.4), y + 44, 13, 17); } }
    g.fillStyle = near ? '#05080b' : '#0a1016'; g.fillRect(x, 206, w + 1, 14); x += w; }
  return c.toDataURL('image/png');
}

// somebody small has drawn on this glass once, with a finger. It only shows while the window is misted
function drawing(c) {
  const g = c.getContext('2d'), W = c.width, H = c.height, r = rnd(9), m = g.createRadialGradient(W * 0.5, H * 0.62, W * 0.12, W * 0.5, H * 0.6, Math.max(W, H) * 0.72); m.addColorStop(0, 'rgba(128,143,156,.66)'); m.addColorStop(0.6, 'rgba(104,120,134,.52)'); m.addColorStop(1, 'rgba(90,106,120,.14)'); g.fillStyle = m; g.fillRect(0, 0, W, H);
  g.globalAlpha = 0.05; for (let i = 0; i < 2600; i++) { g.fillStyle = r() < 0.5 ? '#fff' : '#22303a'; g.fillRect(r() * W, r() * H, 2, 2); } g.globalAlpha = 1;
  const s = Math.min(W * 0.58, H * 0.5) / 100, x0 = W * (W > H * 1.2 ? 0.5 : 0.4) - 50 * s, y0 = Math.min(H - 104 * s, H * 0.44), P = (x, y) => [x0 + (x + (r() - 0.5) * 1.1) * s, y0 + (y + (r() - 0.5) * 1.1) * s]; g.globalCompositeOperation = 'destination-out'; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = g.fillStyle = 'rgba(0,0,0,.93)'; g.shadowColor = 'rgba(0,0,0,.9)'; g.shadowBlur = s * 1.2;
  const line = (pts, w = 3.3) => { const q = pts.map(p => P(...p)); g.lineWidth = w * s; g.beginPath(); g.moveTo(...q[0]); for (let i = 1; i < q.length - 1; i++) g.quadraticCurveTo(...q[i], (q[i][0] + q[i + 1][0]) / 2, (q[i][1] + q[i + 1][1]) / 2); g.lineTo(...q.at(-1)); g.stroke(); }, ring = (x, y, a, b = a, w, from = 0, to = 6.5) => line(Array.from({ length: 15 }, (_, i) => { const t = from + (to - from) * i / 14; return [x + Math.sin(t) * a, y - Math.cos(t) * b]; }), w), dot = (x, y, q) => { g.beginPath(); g.arc(...P(x, y), q * s, 0, 7); g.fill(); };
  // wide, squat, pleased with itself: head, eyes, mouth, body, toes; a tap on its head, a plug on a chain
  line([[17, 55], [15, 44], [24, 35], [38, 33], [50, 33.5], [62, 33], [76, 35], [85, 44], [83, 55]]); ring(32, 31, 8.4); ring(68, 31, 8.4); dot(33, 32, 2.6); dot(67, 32, 2.6); line([[24, 47], [36, 54], [50, 56], [64, 54], [77, 46]]);
  line([[17, 55], [8, 66], [6, 80], [16, 90], [34, 92]]); line([[83, 55], [93, 66], [94, 80], [85, 90], [66, 92]]); for (const x of [18, 25, 32]) line([[x, 90], [x - 3, 97]], 3.2); for (const x of [68, 75, 82]) line([[x, 90], [x + 3, 97]], 3.2);
  line([[50, 27], [50, 14]]); line([[37, 12], [50, 12.5], [63, 12]]); dot(36, 12, 3.4); dot(64, 12, 3.4); dot(50, 11.5, 3.4); line([[30, 62], [38, 72], [50, 76], [62, 72], [70, 61]], 2.2); ring(50, 81, 5.2, 5.2, 3.2);
  g.shadowBlur = 0; for (const [x, y, l] of [[16, 90, 22], [50, 86, 30], [84, 55, 16], [64, 14, 9]]) { const [a, b] = P(x, y), k = g.createLinearGradient(0, b, 0, b + l * s); k.addColorStop(0, 'rgba(0,0,0,.8)'); k.addColorStop(1, 'rgba(0,0,0,.25)'); g.strokeStyle = k; g.lineWidth = 1.5 * s; g.beginPath(); g.moveTo(a, b); g.lineTo(a + s * 0.6, b + l * s); g.stroke(); }
}

// day: what ../home/street.js draws goes past instead, and the window stays dry
export function createDrive(hud, day = null) {
  const root = el('', null); root.id = 'drive'; const pane = el('pane', root), out = el('out', pane), far = el('row far', out), near = el('row near', out), lamps = []; if (day) { root.classList.add('day'); far.style.backgroundImage = `url(${day.far().toDataURL()})`; near.style.backgroundImage = `url(${day.near().toDataURL()})`; } else for (const [n, o] of [[far, false], [near, true]]) n.style.backgroundImage = `url(${street(o)})`;
  const r = rnd(5); for (let i = 0; i < (day ? 0 : 7); i++) { const l = el('lamp' + (i === 3 ? ' cool' : i === 5 ? ' small' : ''), out); l.style.top = 14 + r() * 16 + '%'; l.style.animationDelay = -i * 1.31 - r() * 0.5 + 's'; lamps.push(l); } const signal = el('signal', out);
  const mist = el('mist', pane, 'canvas'), rain = el('rain', pane, 'canvas'), sweep = el('sweep', root); el('door', root); el('strip', root); el('seat', root); el('belt', root); hud.before(root);
  let speed = 1, want = 1, raf = 0, last = 0, on = false, drops = [], sprite = null, W = 1, H = 1, k = 1;
  const moving = () => [far, near, ...lamps, sweep].flatMap(e => e.getAnimations()).concat(sights.filter(s => !s.still).map(s => s.run));
  // ---- by day: SPEED units a second; one sight after another comes in on the right and leaves on the left, together with the houses
  const SPEED = 350, sights = []; let unit = 1, stop = null, staying = 0;
  function lay() { const b = pane.getBoundingClientRect(); unit = near.offsetHeight / day.H; near.style.setProperty('--tile', day.TILE * unit + 'px'); near.style.width = day.TILE * unit + b.width + 'px'; near.style.animationDuration = day.TILE / SPEED + 's'; const f = far.offsetHeight / 300; far.style.setProperty('--tile', day.FAR * f + 'px'); far.style.width = day.FAR * f + b.width + 'px'; }
  function pass(name, { at = 0, up = 0, seconds = 0, scale = 1 } = {}) {
    const S = day.SIGHTS[name], k = unit * scale, w = S.w * k, W0 = pane.getBoundingClientRect().width, c = day.sight(name); c.className = 'sight'; c.dataset.name = name; Object.assign(c.style, { width: w + 'px', height: (S.h || day.H) * k + 'px', bottom: `calc(${getComputedStyle(near).bottom} + ${up * unit}px)`, zIndex: S.over ? 1 : 2 }); out.append(c);
    const from = W0 + 10 + at * unit, to = -w - 10, run = seconds ? c.animate([{ transform: `translateX(${to}px)` }, { transform: `translateX(${from}px)` }], { duration: seconds * 1000, fill: 'both' }) : c.animate([{ transform: `translateX(${from}px)` }, { transform: `translateX(${to}px)` }], { duration: (from - to) / unit / SPEED * 1000, fill: 'both' });
    const s = { name, c, run, still: !!seconds, x: () => from - run.currentTime / 1000 * SPEED * unit, w, W0 }; if (!seconds) run.playbackRate = Math.max(0.001, speed); run.onfinish = () => { c.remove(); sights.splice(sights.indexOf(s), 1); }; sights.push(s); return s;
  }
  function size() { const b = pane.getBoundingClientRect(); if (day) { lay(); return; } k = Math.min(1.5, devicePixelRatio || 1); W = rain.width = Math.max(2, b.width * k | 0); H = rain.height = Math.max(2, b.height * k | 0); mist.width = W; mist.height = H; if (mist.drawn) drawing(mist); const n = Math.round(W * H / 1500 / k / k); drops = Array.from({ length: Math.min(230, n) }, () => drop({})); }
  const drop = d => Object.assign(d, { x: Math.random() * W * 1.2, y: Math.random() * H, r: (1.3 + 3.9 * Math.random() ** 2.6) * k, v: 0, wait: 1 + Math.random() * 14 });
  function bead() { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), a = g.createRadialGradient(16, 16, 3, 16, 16, 15); a.addColorStop(0, 'rgba(150,170,190,.10)'); a.addColorStop(0.72, 'rgba(10,16,22,.42)'); a.addColorStop(1, 'rgba(10,16,22,0)'); g.fillStyle = a; g.fillRect(0, 0, 32, 32); const b = g.createRadialGradient(18, 23, 0, 18, 23, 8); b.addColorStop(0, 'rgba(255,214,150,.95)'); b.addColorStop(1, 'rgba(255,190,110,0)'); g.fillStyle = b; g.fillRect(0, 0, 32, 32); g.fillStyle = 'rgba(235,245,255,.7)'; g.beginPath(); g.arc(11.5, 10, 1.7, 0, 7); g.fill(); return c; }
  function frame(now) {
    if (!on) return; raf = requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000); if (dt < 0.028) return; last = now; if (Math.abs(speed - want) > 0.002) { speed += (want - speed) * (1 - Math.exp(-dt * 1.1)); if (Math.abs(speed - want) < 0.01) speed = want; for (const a of moving()) a.playbackRate = speed; }
    if (day) { if (stop && stop.x() + stop.w / 2 < stop.W0 * 0.6 + SPEED * unit / 1.1) { stop = null; want = 0; } if (staying && (staying -= dt) <= 0) { staying = 0; for (const s of sights) if (s.name === 'cat') { s.still = false; s.run.playbackRate = speed; } } return; }
    const g = rain.getContext('2d'); g.clearRect(0, 0, W, H); for (const d of drops) { if (!d.v && (d.wait -= dt) < 0 && d.r > 1.9 * k) d.v = (18 + d.r * 14) * k; if (d.v) { const s = d.v * dt; d.y += s * (1 - speed * 0.45); d.x -= s * speed * 1.7; g.strokeStyle = 'rgba(160,185,205,.13)'; g.lineWidth = d.r * 0.9; g.beginPath(); g.moveTo(d.x, d.y); g.lineTo(d.x + speed * 26 * k, d.y - (1 - speed * 0.45) * 26 * k); g.stroke(); } if (d.y > H + 9 || d.x < -9) { drop(d); if (Math.random() < 0.5) d.y = Math.random() * H * 0.5; } const q = d.r * 2.6; g.drawImage(sprite, d.x - q / 2, d.y - q / 2, q, q * 1.15); }
  }
  const api = {
    el: root, get on() { return on; }, get speed() { return speed; }, get misted() { return mist.classList.contains('on'); },
    start() { if (!day) sprite ||= bead(); on = true; root.classList.add('on'); speed = 0.05; want = 1; size(); for (const a of moving()) a.playbackRate = speed; last = performance.now(); raf = requestAnimationFrame(frame); },
    go() { want = 1; signal.className = 'signal green'; setTimeout(() => { signal.className = 'signal'; }, 1500); }, halt() { want = 0; signal.className = 'signal red'; }, slow() { want = 0; },
    // by day
    pass, works() { stop = pass('works', { at: 640 }); pass('cat', { at: 640 + day.SIGHTS.works.w / 2 - 0.36 * stop.W0 / unit, up: day.WALL - 2 }); }, get still() { return want === 0 && speed < 0.03; },
    // the car moves off, and the cat is still there for a while
    leaveCat(seconds) { const c = sights.find(s => s.name === 'cat'); if (c) { c.still = true; c.run.playbackRate = 0; staying = seconds; } want = 1; },
    mist(v) { if (v && !mist.drawn) { mist.drawn = true; drawing(mist); } mist.classList.toggle('on', v); }, dark() { root.classList.add('dark'); },
    dispose() { on = false; cancelAnimationFrame(raf); removeEventListener('resize', size); root.remove(); },
  };
  addEventListener('resize', size); return api;
}

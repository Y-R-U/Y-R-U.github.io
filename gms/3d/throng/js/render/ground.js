import * as THREE from 'three';
import { shaderCommon, fogUniforms, CAUSTICS } from './shared.js';
import { reefPatches } from './reef.js';
import { plainsLayout } from './plains.js';

const EXT = 150;
const EVE_LAWN = '#4c6a30';

function canvas(n) {
  const c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(n, n) : Object.assign(document.createElement('canvas'), { width: n, height: n });
  const ctx = c.getContext('2d', { willReadFrequently: false });
  ctx.setTransform(n / (2 * EXT), 0, 0, n / (2 * EXT), n / 2, n / 2);
  return { c, ctx, n };
}

function rectPath(ctx, x0, z0, x1, z1) { ctx.beginPath(); ctx.rect(x0, z0, x1 - x0, z1 - z0); }
function roundPath(ctx, x0, z0, w, d, r) { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x0, z0, w, d, r); else ctx.rect(x0, z0, w, d); }

// reef: soft meadows / rubble fields / bleached flats over the sand (the props in reef.js follow the same list)
function paintPatches(map, ctx) {
  for (const p of reefPatches(map)) {
    let s = p.seed;
    const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const col = p.kind === 'grass' ? [58, 92, 44, 0.3] : p.kind === 'rubble' ? [78, 76, 70, 0.22] : [246, 240, 222, 0.22];
    for (let k = 0; k < 14; k++) {
      const a = rnd() * 6.283, rr = p.r * Math.sqrt(rnd()) * 0.75, x = p.x + Math.cos(a) * rr, z = p.z + Math.sin(a) * rr, R = p.r * (0.3 + rnd() * 0.4);
      const g = ctx.createRadialGradient(x, z, 0, x, z, R);
      g.addColorStop(0, `rgba(${col[0]},${col[1]},${col[2]},${col[3]})`); g.addColorStop(1, `rgba(${col[0]},${col[1]},${col[2]},0)`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, z, R, 0, Math.PI * 2); ctx.fill();
    }
    if (p.kind === 'rubble') {
      for (let k = 0; k < 70; k++) {
        const a = rnd() * 6.283, rr = p.r * Math.sqrt(rnd()), v = 40 + rnd() * 50;
        ctx.fillStyle = `rgba(${v},${v},${v - 6},0.5)`; ctx.beginPath(); ctx.arc(p.x + Math.cos(a) * rr, p.z + Math.sin(a) * rr, 0.08 + rnd() * 0.22, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
}

function paintColour(map, n, P, reef) {
  const { c, ctx } = canvas(n);
  const H = map.size / 2, E = map.edge;
  ctx.fillStyle = P.base; ctx.fillRect(-EXT, -EXT, EXT * 2, EXT * 2);
  // outer streets beyond the perimeter
  ctx.fillStyle = P.outerSt;
  for (const b of map.buildings) if (b.outer) { rectPath(ctx, b.x - b.w / 2 - 3, b.z - b.d / 2 - 3, b.x + b.w / 2 + 3, b.z + b.d / 2 + 3); ctx.fill(); }
  ctx.fillStyle = P.asphalt; ctx.fillRect(-H + E, -H + E, (H - E) * 2, (H - E) * 2);
  // lane markings
  for (const [roads, axis] of [[map.roadsX, 'x'], [map.roadsZ, 'z']]) {
    roads.forEach((r, idx) => {
      const boulevard = r.w > 19.5;
      ctx.strokeStyle = P.lane; ctx.lineWidth = 0.18;
      ctx.setLineDash(boulevard ? [] : [2.4, 2.2]);
      const offs = boulevard ? [-0.25, 0.25] : [0];
      for (const o of offs) {
        ctx.beginPath();
        if (axis === 'x') { ctx.moveTo(r.c + o, -H + E); ctx.lineTo(r.c + o, H - E); } else { ctx.moveTo(-H + E, r.c + o); ctx.lineTo(H - E, r.c + o); }
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.strokeStyle = P.edge; ctx.lineWidth = 0.14;
      for (const o of [-r.w / 2 + 1.2, r.w / 2 - 1.2]) {
        ctx.beginPath();
        if (axis === 'x') { ctx.moveTo(r.c + o, -H + E); ctx.lineTo(r.c + o, H - E); } else { ctx.moveTo(-H + E, r.c + o); ctx.lineTo(H - E, r.c + o); }
        ctx.stroke();
      }
      void idx;
    });
  }
  // intersections: clear markings
  ctx.fillStyle = P.asphalt;
  for (const rx of map.roadsX) for (const rz of map.roadsZ) ctx.fillRect(rx.a, rz.a, rx.w, rz.w);
  // crossings
  ctx.fillStyle = P.zebra;
  for (const cr of map.crossings) {
    if (cr.dir === 'x') { for (let z = cr.z - cr.d / 2; z < cr.z + cr.d / 2 - 0.3; z += 1.1) ctx.fillRect(cr.x - cr.w / 2, z, cr.w, 0.6); }
    else { for (let x = cr.x - cr.w / 2; x < cr.x + cr.w / 2 - 0.3; x += 1.1) ctx.fillRect(x, cr.z - cr.d / 2, 0.6, cr.d); }
  }
  // central plaza
  const bx = map.blocksX, bz = map.blocksZ;
  const c0x = bx[1].a, c1x = bx[2].b, c0z = bz[1].a, c1z = bz[2].b;
  const cx = (c0x + c1x) / 2, cz = (c0z + c1z) / 2, cr = Math.min(c1x - c0x, c1z - c0z) / 2;
  ctx.fillStyle = P.central; ctx.fillRect(c0x, c0z, c1x - c0x, c1z - c0z);
  ctx.strokeStyle = P.centralLine; ctx.lineWidth = 1.2; ctx.strokeRect(c0x + 2.5, c0z + 2.5, c1x - c0x - 5, c1z - c0z - 5);
  for (let r = cr - 4, k = 0; r > 8; r -= 2.6, k++) {
    ctx.strokeStyle = k % 2 ? P.ringA : P.ringB;
    ctx.lineWidth = k % 3 === 0 ? 0.9 : 0.35;
    ctx.beginPath(); ctx.arc(cx, cz, r, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.strokeStyle = P.spoke; ctx.lineWidth = 0.3;
  for (let k = 0; k < 32; k++) {
    const a = k * Math.PI / 16;
    ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * 8.5, cz + Math.sin(a) * 8.5); ctx.lineTo(cx + Math.cos(a) * (cr - 4), cz + Math.sin(a) * (cr - 4)); ctx.stroke();
  }
  ctx.fillStyle = P.star;
  for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 9, cz + Math.sin(a) * 9);
    ctx.lineTo(cx + Math.cos(a + 0.12) * 20, cz + Math.sin(a + 0.12) * 20);
    ctx.lineTo(cx + Math.cos(a) * 30, cz + Math.sin(a) * 30);
    ctx.lineTo(cx + Math.cos(a - 0.12) * 20, cz + Math.sin(a - 0.12) * 20);
    ctx.closePath(); ctx.fill();
  }
  // blocks
  for (const b of map.blocks) {
    if (b.kind === 'central') continue;
    const x0 = b.x - b.w / 2, z0 = b.z - b.d / 2;
    if (b.kind === 'park') {
      ctx.fillStyle = P.walk; ctx.fillRect(x0, z0, b.w, b.d);
      ctx.fillStyle = P.lawn; ctx.fillRect(x0 + 3, z0 + 3, b.w - 6, b.d - 6);
      for (let k = 0; k < 60; k++) {
        ctx.fillStyle = P.lawn === EVE_LAWN ? `rgba(${70 + (k * 37) % 40},${100 + (k * 53) % 40},${40 + (k * 17) % 20},0.35)` : 'rgba(255,255,255,0.08)';
        ctx.beginPath(); ctx.arc(x0 + 3 + ((k * 97) % 100) / 100 * (b.w - 6), z0 + 3 + ((k * 61) % 100) / 100 * (b.d - 6), 1.5 + (k % 4), 0, Math.PI * 2); ctx.fill();
      }
      ctx.strokeStyle = P.path; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(b.x, b.z, Math.min(b.w, b.d) * 0.3, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x0 + 3, z0 + 3); ctx.lineTo(x0 + b.w - 3, z0 + b.d - 3); ctx.moveTo(x0 + b.w - 3, z0 + 3); ctx.lineTo(x0 + 3, z0 + b.d - 3); ctx.stroke();
      ctx.fillStyle = P.path; ctx.beginPath(); ctx.arc(b.x, b.z, 6, 0, Math.PI * 2); ctx.fill();
    } else if (b.kind === 'plaza' || b.kind === 'square') {
      ctx.fillStyle = P.plaza; ctx.fillRect(x0, z0, b.w, b.d);
      ctx.strokeStyle = P.plazaLine; ctx.lineWidth = 0.8; ctx.strokeRect(x0 + 2.2, z0 + 2.2, b.w - 4.4, b.d - 4.4);
      const r0 = Math.min(b.w, b.d) / 2 - 3;
      for (let r = r0, k = 0; r > 5; r -= 1.8, k++) {
        ctx.strokeStyle = k % 2 ? P.pRingA : P.pRingB; ctx.lineWidth = 0.3;
        ctx.beginPath(); ctx.arc(b.x, b.z, r, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = P.dot;
      for (let k = 0; k < 4; k++) {
        const a = Math.PI / 4 + k * Math.PI / 2;
        ctx.beginPath(); ctx.arc(b.x + Math.cos(a) * r0 * 0.7, b.z + Math.sin(a) * r0 * 0.7, 1.6, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      ctx.fillStyle = P.walk; ctx.fillRect(x0, z0, b.w, b.d);
      ctx.fillStyle = P.yard; ctx.fillRect(x0 + map.sidewalk, z0 + map.sidewalk, b.w - map.sidewalk * 2, b.d - map.sidewalk * 2);
    }
  }
  // perimeter terrace sidewalk
  ctx.fillStyle = P.walk;
  ctx.fillRect(-H, -H, H * 2, E); ctx.fillRect(-H, H - E, H * 2, E); ctx.fillRect(-H, -H, E, H * 2); ctx.fillRect(H - E, -H, E, H * 2);
  // kerbs: a dark gutter on the road side, then a light kerbstone edge, round every block and the perimeter
  if (reef) paintPatches(map, ctx);
  const kerbRects = reef ? [] : map.blocks.filter((b) => b.kind !== 'central').map((b) => [b.x - b.w / 2, b.z - b.d / 2, b.w, b.d]);
  if (!reef) kerbRects.push([c0x, c0z, c1x - c0x, c1z - c0z], [-H + E, -H + E, (H - E) * 2, (H - E) * 2]);
  ctx.lineJoin = 'round';
  for (const [x, z, w, d] of kerbRects) {
    const inv = w > H;
    ctx.strokeStyle = P.gutter; ctx.lineWidth = 0.7;
    ctx.strokeRect(x + (inv ? 0.45 : -0.45), z + (inv ? 0.45 : -0.45), w + (inv ? -0.9 : 0.9), d + (inv ? -0.9 : 0.9));
    ctx.strokeStyle = P.kerb; ctx.lineWidth = 0.32;
    ctx.strokeRect(x + (inv ? -0.16 : 0.16), z + (inv ? -0.16 : 0.16), w + (inv ? 0.32 : -0.32), d + (inv ? 0.32 : -0.32));
  }
  // contact darkening around building bases
  for (const b of map.buildings) {
    if (reef) {
      for (const [g, a] of [[2.2, 0.1], [1.2, 0.12], [0.5, 0.16]]) {
        ctx.fillStyle = `rgba(16,26,28,${a})`;
        roundPath(ctx, b.x - b.w / 2 - g, b.z - b.d / 2 - g, b.w + g * 2, b.d + g * 2, Math.min(b.w, b.d) * 0.45 + g);
        ctx.fill();
      }
      continue;
    }
    for (const [lw, a] of [[2.4, 0.12], [1.2, 0.18], [0.5, 0.25]]) {
      ctx.strokeStyle = `rgba(20,14,18,${a})`; ctx.lineWidth = lw;
      ctx.strokeRect(b.x - b.w / 2, b.z - b.d / 2, b.w, b.d);
    }
  }
  for (const f of map.fountains) {
    ctx.fillStyle = 'rgba(30,22,26,0.25)'; ctx.beginPath(); ctx.arc(f.x, f.z, f.r + (f.kind === 'grand' ? 2.2 : 1), 0, Math.PI * 2); ctx.fill();
  }
  return c;
}

const polyPath = (ctx, pts) => { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.z) : ctx.moveTo(p.x, p.z))); ctx.closePath(); };
const inset = (pts, d) => pts.map((p) => ({ x: p.x - p.nx * d, z: p.z - p.nz * d }));

// plains (D24): golden grass, game trails along the old roads, lush rims and mud round every swamp, dust at the crag
function paintPlains(map, n, P) {
  const { c, ctx } = canvas(n), L = plainsLayout(map), H = map.size / 2;
  ctx.fillStyle = P.outer; ctx.fillRect(-EXT, -EXT, EXT * 2, EXT * 2);
  ctx.fillStyle = P.base; ctx.fillRect(-H - 2, -H - 2, H * 2 + 4, H * 2 + 4);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  for (const m of L.meadows) {
    const g = ctx.createRadialGradient(m.x, m.z, 0, m.x, m.z, m.r * 1.3);
    g.addColorStop(0, 'rgba(120,140,50,0.32)'); g.addColorStop(1, 'rgba(120,140,50,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(m.x, m.z, m.r * 1.3, 0, Math.PI * 2); ctx.fill();
  }
  // lusher, darker grass hugging every swamp and pond
  const rims = [...L.swamps.map((s) => s.skirt), ...L.ponds.map((p) => { const o = []; for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283; o.push({ x: p.x + Math.cos(a) * (p.r + 0.4), z: p.z + Math.sin(a) * (p.r + 0.4) }); } return o; })];
  for (const [w, a] of [[7, 0.07], [3, 0.12]]) {
    ctx.strokeStyle = P.lush; ctx.globalAlpha = a; ctx.lineWidth = w;
    for (const r of rims) { polyPath(ctx, r); ctx.stroke(); }
  }
  ctx.globalAlpha = 1;
  for (const t of L.trails) {
    for (const [w, a, col] of [[2.0, 0.24, P.trail], [0.7, 0.14, P.mud]]) {
      ctx.strokeStyle = col; ctx.globalAlpha = a; ctx.lineWidth = w;
      ctx.beginPath(); t.forEach(([x, z], i) => (i ? ctx.lineTo(x, z) : ctx.moveTo(x, z))); ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  const ld = L.land, g = ctx.createRadialGradient(ld.x, ld.z, ld.r, ld.x, ld.z, ld.r + 9);
  g.addColorStop(0, P.dust); g.addColorStop(0.55, 'rgba(168,138,96,0.45)'); g.addColorStop(1, 'rgba(168,138,96,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(ld.x, ld.z, ld.r + 9, 0, Math.PI * 2); ctx.fill();
  // marsh: everything inside the grass edge is mud and moss; the water itself is drawn by the shader
  for (const s of L.swamps) {
    ctx.fillStyle = P.moss; polyPath(ctx, s.skirt); ctx.fill();
    ctx.fillStyle = P.mud; polyPath(ctx, inset(s.water, -0.8)); ctx.fill();
  }
  for (const p of L.ponds) { ctx.fillStyle = P.mud; ctx.beginPath(); ctx.arc(p.x, p.z, p.r + 0.3, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = P.mud; ctx.beginPath(); ctx.arc(ld.x, ld.z, ld.r - 0.2, 0, Math.PI * 2); ctx.fill();
  for (const s of map.statues) if (s.kind === 'bandstand' || s.kind === 'obelisk') {
    const gg = ctx.createRadialGradient(s.x, s.z, s.r * 0.5, s.x, s.z, s.r + 3);
    gg.addColorStop(0, P.mud); gg.addColorStop(1, 'rgba(74,60,38,0)');
    ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(s.x, s.z, s.r + 3, 0, Math.PI * 2); ctx.fill();
  }
  return c;
}

// plains mask over the ground square: R water depth (0 land … 1 deep), G wildflower density, B open-water distance
export function paintSwampMask(map, n) {
  const L = plainsLayout(map);
  const a = canvas(n), b = canvas(n);
  let ctx = a.ctx;
  ctx.fillStyle = '#000'; ctx.fillRect(-EXT, -EXT, EXT * 2, EXT * 2);
  ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgb(85,85,85)';
  for (const s of L.swamps) for (const d of [0, 1.1, 2.8]) { polyPath(ctx, inset(s.water, d)); ctx.fill(); }
  for (const p of L.ponds) for (const d of [0, 0.8, 1.8]) { const r = (p.kind === 'tiny' ? p.r - 0.5 : p.r - 0.7) - d; if (r > 0.2) { ctx.beginPath(); ctx.arc(p.x, p.z, r, 0, Math.PI * 2); ctx.fill(); } }
  for (const d of [0.6, 1.5, 2.6]) { ctx.beginPath(); ctx.arc(L.land.x, L.land.z, L.land.r - d, 0, Math.PI * 2); ctx.fill(); }
  ctx.globalCompositeOperation = 'source-over';
  for (const s of L.swamps) for (const i of s.islands) { ctx.fillStyle = 'rgb(60,60,60)'; ctx.beginPath(); ctx.arc(i.x, i.z, i.r + 0.5, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(i.x, i.z, i.r, 0, Math.PI * 2); ctx.fill(); }
  // B: how far into open water (3 … 11 m from the shore), so the shader can shape a wandering deep core
  const dc = canvas(n);
  dc.ctx.fillStyle = '#000'; dc.ctx.fillRect(-EXT, -EXT, EXT * 2, EXT * 2);
  dc.ctx.globalCompositeOperation = 'lighter'; dc.ctx.fillStyle = 'rgb(63,63,63)';
  for (const s of L.swamps) for (const d of [3, 5.5, 8, 11]) { polyPath(dc.ctx, inset(s.water, d)); dc.ctx.fill(); }
  dc.ctx.globalCompositeOperation = 'source-over';
  for (const s of L.swamps) for (const i of s.islands) { const g = dc.ctx.createRadialGradient(i.x, i.z, i.r, i.x, i.z, i.r + 6); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); dc.ctx.fillStyle = g; dc.ctx.beginPath(); dc.ctx.arc(i.x, i.z, i.r + 6, 0, Math.PI * 2); dc.ctx.fill(); }
  ctx = b.ctx;
  ctx.fillStyle = '#000'; ctx.fillRect(-EXT, -EXT, EXT * 2, EXT * 2);
  for (const m of L.meadows) {
    const g = ctx.createRadialGradient(m.x, m.z, 0, m.x, m.z, m.r);
    g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(m.x, m.z, m.r, 0, Math.PI * 2); ctx.fill();
  }
  for (const bl of map.blocks) if (bl.kind === 'park') { ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(bl.x - bl.w / 2 + 3, bl.z - bl.d / 2 + 3, bl.w - 6, bl.d - 6); }
  const A = a.ctx.getImageData(0, 0, n, n).data, B = b.ctx.getImageData(0, 0, n, n).data, Dp = dc.ctx.getImageData(0, 0, n, n).data;
  const f = new Float32Array(n * n * 4);
  for (let i = 0; i < n * n; i++) { f[i * 4] = A[i * 4]; f[i * 4 + 1] = B[i * 4]; f[i * 4 + 2] = Dp[i * 4]; }
  blur(f, n, 0, Math.max(1, Math.round(n / 512)));
  blur(f, n, 2, Math.max(2, Math.round(n / 200)));
  const out = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) { out[i * 4] = Math.round(f[i * 4]); out[i * 4 + 1] = Math.round(f[i * 4 + 1]); out[i * 4 + 2] = Math.round(f[i * 4 + 2]); out[i * 4 + 3] = 255; }
  return out;
}

function blur(px, n, ch, rad) {
  const tmp = new Float32Array(n * n);
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < n; y++) {
      let acc = 0;
      const row = y * n;
      for (let x = -rad; x <= rad; x++) acc += px[(row + Math.min(n - 1, Math.max(0, x))) * 4 + ch];
      for (let x = 0; x < n; x++) {
        tmp[row + x] = acc / (2 * rad + 1);
        acc += px[(row + Math.min(n - 1, x + rad + 1)) * 4 + ch] - px[(row + Math.max(0, x - rad)) * 4 + ch];
      }
    }
    for (let x = 0; x < n; x++) {
      let acc = 0;
      for (let y = -rad; y <= rad; y++) acc += tmp[Math.min(n - 1, Math.max(0, y)) * n + x];
      for (let y = 0; y < n; y++) {
        px[(y * n + x) * 4 + ch] = acc / (2 * rad + 1);
        acc += tmp[Math.min(n - 1, y + rad + 1) * n + x] - tmp[Math.max(0, y - rad) * n + x];
      }
    }
  }
}

function paintInfo(map, n, sunDir, noShops, reef, plains) {
  const H = map.size / 2;
  const L = Math.hypot(sunDir.x, sunDir.z) / sunDir.y;
  const sx = -sunDir.x / Math.hypot(sunDir.x, sunDir.z), sz = -sunDir.z / Math.hypot(sunDir.x, sunDir.z);
  // R: sun visibility
  const sh = canvas(n);
  let ctx = sh.ctx;
  ctx.fillStyle = '#fff'; ctx.fillRect(-EXT, -EXT, EXT * 2, EXT * 2);
  ctx.fillStyle = '#000';
  const shadowBox = (x0, z0, x1, z1, h) => {
    const ox = sx * h * L, oz = sz * h * L;
    const p = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
    ctx.beginPath(); ctx.rect(x0, z0, x1 - x0, z1 - z0); ctx.fill();
    for (let k = 0; k < 4; k++) {
      const a = p[k], b = p[(k + 1) % 4];
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(b[0] + ox, b[1] + oz); ctx.lineTo(a[0] + ox, a[1] + oz); ctx.closePath(); ctx.fill();
    }
  };
  if (plains) {
    const Lp = plainsLayout(map);
    for (const t of Lp.trees) {
      if (t.h < 1.2) continue;
      const hc = t.kind === 'conifer' ? t.h * 0.5 : t.h * 0.92;
      ctx.globalAlpha = t.kind === 'snag' ? 0.2 : 0.42;
      ctx.beginPath(); ctx.ellipse(t.x + sx * hc * L, t.z + sz * hc * L, t.cr, t.cr, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 0.85;
    const ld = Lp.land;
    for (let k = 0; k <= 6; k++) { const h = k / 6 * 15.5, r = ld.rr * (1 - k / 6 * 0.62); ctx.beginPath(); ctx.arc(ld.rx + sx * h * L, ld.rz + sz * h * L, r, 0, Math.PI * 2); ctx.fill(); }
    for (const s of map.statues) if (s.kind === 'obelisk') { ctx.lineWidth = 1.6; ctx.strokeStyle = '#000'; ctx.beginPath(); ctx.moveTo(s.x, s.z); ctx.lineTo(s.x + sx * 7 * L, s.z + sz * 7 * L); ctx.stroke(); }
    ctx.globalAlpha = 1;
  }
  for (const b of map.buildings) {
    if (plains) break;
    if (reef) {
      const ox = sx * 4.4 * L, oz = sz * 4.4 * L;
      for (const t of [0, 0.5, 1]) { roundPath(ctx, b.x - b.w / 2 + ox * t, b.z - b.d / 2 + oz * t, b.w, b.d, Math.min(b.w, b.d) * 0.42); ctx.fill(); }
      continue;
    }
    const extra = b.roof === 'mansard' || b.roof === 'dome' ? 3.2 : b.roof === 'pitched' ? Math.min(b.w, b.d) * 0.3 : 0.5;
    shadowBox(b.x - b.w / 2, b.z - b.d / 2, b.x + b.w / 2, b.z + b.d / 2, b.h + extra * 0.7);
  }
  for (const t of plains ? [] : map.trees) {
    ctx.globalAlpha = 0.38;
    ctx.beginPath(); ctx.ellipse(t.x + sx * 3.4 * t.s * L, t.z + sz * 3.4 * t.s * L, 1.9 * t.s, 1.9 * t.s, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 0.45;
  for (const s of plains ? [] : map.statues) {
    const hh = s.kind === 'obelisk' ? 13 : 6;
    ctx.lineWidth = 1.4; ctx.strokeStyle = '#000'; ctx.beginPath(); ctx.moveTo(s.x, s.z); ctx.lineTo(s.x + sx * hh * L, s.z + sz * hh * L); ctx.stroke();
  }
  for (const f of map.fountains) if (f.kind === 'grand' && !plains) { ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(f.x, f.z); ctx.lineTo(f.x + sx * 8 * L, f.z + sz * 8 * L); ctx.stroke(); }
  ctx.globalAlpha = 1;
  // G: surface kind
  const kd = canvas(n);
  ctx = kd.ctx;
  ctx.fillStyle = '#000'; ctx.fillRect(-EXT, -EXT, EXT * 2, EXT * 2);
  const bx = map.blocksX, bz = map.blocksZ;
  ctx.fillStyle = 'rgb(170,170,170)'; ctx.fillRect(bx[1].a, bz[1].a, bx[2].b - bx[1].a, bz[2].b - bz[1].a);
  for (const b of map.blocks) {
    if (b.kind === 'central') continue;
    const x0 = b.x - b.w / 2, z0 = b.z - b.d / 2;
    ctx.fillStyle = b.kind === 'build' ? 'rgb(85,85,85)' : 'rgb(170,170,170)';
    ctx.fillRect(x0, z0, b.w, b.d);
    if (b.kind === 'park') {
      ctx.fillStyle = '#fff'; ctx.fillRect(x0 + 3, z0 + 3, b.w - 6, b.d - 6);
      ctx.strokeStyle = 'rgb(170,170,170)'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(b.x, b.z, Math.min(b.w, b.d) * 0.3, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x0 + 3, z0 + 3); ctx.lineTo(x0 + b.w - 3, z0 + b.d - 3); ctx.moveTo(x0 + b.w - 3, z0 + 3); ctx.lineTo(x0 + 3, z0 + b.d - 3); ctx.stroke();
      ctx.fillStyle = 'rgb(170,170,170)'; ctx.beginPath(); ctx.arc(b.x, b.z, 6, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.fillStyle = 'rgb(85,85,85)';
  ctx.fillRect(-H, -H, H * 2, map.edge); ctx.fillRect(-H, H - map.edge, H * 2, map.edge); ctx.fillRect(-H, -H, map.edge, H * 2); ctx.fillRect(H - map.edge, -H, map.edge, H * 2);
  // B: warm lamp + shop light
  const lp = canvas(n);
  ctx = lp.ctx;
  ctx.fillStyle = '#000'; ctx.fillRect(-EXT, -EXT, EXT * 2, EXT * 2);
  ctx.globalCompositeOperation = 'lighter';
  for (const l of map.lamps) {
    const r = l.grand ? 11 : 12;
    const g = ctx.createRadialGradient(l.x, l.z, 0, l.x, l.z, r);
    g.addColorStop(0, 'rgba(255,255,255,0.85)'); g.addColorStop(0.3, 'rgba(255,255,255,0.4)'); g.addColorStop(0.65, 'rgba(255,255,255,0.12)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(l.x, l.z, r, 0, Math.PI * 2); ctx.fill();
  }
  for (const b of map.buildings) {
    if (b.outer || noShops) continue;
    const x0 = b.x - b.w / 2, x1 = b.x + b.w / 2, z0 = b.z - b.d / 2, z1 = b.z + b.d / 2;
    const strip = (ax0, az0, ax1, az1, gx0, gz0, gx1, gz1) => {
      const g = ctx.createLinearGradient(gx0, gz0, gx1, gz1);
      g.addColorStop(0, 'rgba(255,255,255,0.42)'); g.addColorStop(0.4, 'rgba(255,255,255,0.16)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.fillRect(ax0, az0, ax1 - ax0, az1 - az0);
    };
    const S = 8;
    if (b.ext.s) strip(x0, z1, x1, z1 + S, 0, z1, 0, z1 + S);
    if (b.ext.n) strip(x0, z0 - S, x1, z0, 0, z0, 0, z0 - S);
    if (b.ext.e) strip(x1, z0, x1 + S, z1, x1, 0, x1 + S, 0);
    if (b.ext.w) strip(x0 - S, z0, x0, z1, x0, 0, x0 - S, 0);
  }
  for (const f of map.fountains) {
    const r = f.r * 1.9;
    const g = ctx.createRadialGradient(f.x, f.z, f.r * 0.8, f.x, f.z, r);
    g.addColorStop(0, 'rgba(255,255,255,0.25)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(f.x, f.z, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';

  // A: 0 inside solid building blocks (rings dim there)
  const fm = canvas(n);
  ctx = fm.ctx;
  ctx.fillStyle = '#fff'; ctx.fillRect(-EXT, -EXT, EXT * 2, EXT * 2);
  ctx.fillStyle = '#000';
  for (const o of map.obstacles) if (o.type === 'rect') ctx.fillRect(o.x - o.w / 2 + 0.4, o.z - o.d / 2 + 0.4, o.w - 0.8, o.d - 0.8);
  ctx.fillRect(-EXT, -EXT, EXT * 2, EXT - H); ctx.fillRect(-EXT, H, EXT * 2, EXT - H); ctx.fillRect(-EXT, -EXT, EXT - H, EXT * 2); ctx.fillRect(H, -EXT, EXT - H, EXT * 2);
  const get = (cv) => cv.ctx.getImageData(0, 0, n, n).data;
  const R = get(sh), Gk = get(kd), B = get(lp), Fm = get(fm);
  const out = new Uint8Array(n * n * 4);
  const fr = new Float32Array(n * n * 4);
  for (let i = 0; i < n * n; i++) fr[i * 4] = R[i * 4];
  blur(fr, n, 0, Math.max(1, Math.round(n / 1024)));
  for (let i = 0; i < n * n; i++) {
    out[i * 4] = Math.round(70 + fr[i * 4] * (185 / 255));
    out[i * 4 + 1] = Gk[i * 4];
    out[i * 4 + 2] = Math.min(255, B[i * 4]);
    out[i * 4 + 3] = Fm[i * 4];
  }
  return out;
}

// coloured light on the ground: lamp pools in the theme's lamp colour, shop-window spill (neon on night-neon)
function paintSpill(map, n, T) {
  const { c, ctx } = canvas(n);
  ctx.fillStyle = '#000'; ctx.fillRect(-EXT, -EXT, EXT * 2, EXT * 2);
  if (!T.lampsOn) return c;
  ctx.globalCompositeOperation = 'lighter';
  const lc = T.lamp, mx = Math.max(lc[0], lc[1], lc[2]);
  const rgb = (r, g, b, a) => `rgba(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)},${a})`;
  const L = (a) => rgb(lc[0] / mx, lc[1] / mx, lc[2] / mx, a);
  for (const l of map.lamps) {
    const r = l.grand ? 11 : 12;
    const g = ctx.createRadialGradient(l.x, l.z, 0, l.x, l.z, r);
    g.addColorStop(0, L(0.85)); g.addColorStop(0.3, L(0.4)); g.addColorStop(0.65, L(0.12)); g.addColorStop(1, L(0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(l.x, l.z, r, 0, Math.PI * 2); ctx.fill();
  }
  for (const b of map.buildings) {
    if (b.outer || T.noShops) continue;
    let sc = [1.0, 0.72, 0.42];
    if (T.signs) { const h = T.signs[b.seed % T.signs.length]; sc = [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255]; }
    const S = T.signs ? 11 : 8, a0 = T.signs ? 1.0 : 0.42;
    const x0 = b.x - b.w / 2, x1 = b.x + b.w / 2, z0 = b.z - b.d / 2, z1 = b.z + b.d / 2;
    const strip = (ax0, az0, ax1, az1, gx0, gz0, gx1, gz1) => {
      const g = ctx.createLinearGradient(gx0, gz0, gx1, gz1);
      g.addColorStop(0, rgb(sc[0], sc[1], sc[2], a0)); g.addColorStop(0.4, rgb(sc[0], sc[1], sc[2], a0 * 0.38)); g.addColorStop(1, rgb(sc[0], sc[1], sc[2], 0));
      ctx.fillStyle = g; ctx.fillRect(ax0, az0, ax1 - ax0, az1 - az0);
    };
    if (b.ext.s) strip(x0, z1, x1, z1 + S, 0, z1, 0, z1 + S);
    if (b.ext.n) strip(x0, z0 - S, x1, z0, 0, z0, 0, z0 - S);
    if (b.ext.e) strip(x1, z0, x1 + S, z1, x1, 0, x1 + S, 0);
    if (b.ext.w) strip(x0 - S, z0, x0, z1, x0, 0, x0 - S, 0);
  }
  for (const f of map.fountains) {
    const r = f.r * 1.9;
    const g = ctx.createRadialGradient(f.x, f.z, f.r * 0.8, f.x, f.z, r);
    g.addColorStop(0, 'rgba(120,190,255,0.3)'); g.addColorStop(1, 'rgba(120,190,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(f.x, f.z, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
  return c;
}

export function buildGround(map, shared, quality, T) {
  const cn = quality === 'lite' ? 1024 : 2048;
  const col = T.plains ? paintPlains(map, cn, T.g) : paintColour(map, cn, T.g, !!T.reef);
  const spill = new THREE.CanvasTexture(paintSpill(map, 512, T));
  spill.flipY = false;
  spill.minFilter = THREE.LinearFilter; spill.generateMipmaps = false;
  // where crowds have walked (snow): R8 over the playable square, stamped from the renderer
  const TN = 256, trodData = new Uint8Array(TN * TN);
  const trod = new THREE.DataTexture(trodData, TN, TN, THREE.RedFormat);
  trod.magFilter = trod.minFilter = THREE.LinearFilter;
  trod.needsUpdate = true;
  const half = map.size / 2;
  const tex = new THREE.CanvasTexture(col);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = false;
  tex.anisotropy = 4;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  const n = 1024;
  const info = paintInfo(map, n, shared.uSunDir.value, !!T.noShops, !!T.reef, !!T.plains);
  const sm = T.plains ? 1024 : 1;
  const swamp = new THREE.DataTexture(T.plains ? paintSwampMask(map, sm) : new Uint8Array(4), sm, sm, THREE.RGBAFormat);
  swamp.magFilter = THREE.LinearFilter; swamp.minFilter = T.plains ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
  swamp.generateMipmaps = !!T.plains; swamp.flipY = false; swamp.needsUpdate = true;
  const lin = (a) => new THREE.Color(a[0], a[1], a[2]);
  if (!T.lampsOn) for (let i = 2; i < info.length; i += 4) info[i] = 0;
  const itex = new THREE.DataTexture(info, n, n, THREE.RGBAFormat);
  itex.magFilter = itex.minFilter = THREE.LinearFilter;
  itex.flipY = false;
  itex.needsUpdate = true;
  shared.uInfo.value = itex;
  shared.uInfoXf.value.set(-EXT, -EXT, 1 / (2 * EXT), 1 / (2 * EXT));
  const mat = new THREE.ShaderMaterial({
    vertexShader: GROUND_VERT, fragmentShader: GROUND_FRAG, fog: true,
    transparent: true, depthWrite: true,
    uniforms: {
      ...fogUniforms(), ...shared,
      uMap: { value: tex },
      uMapXf: { value: new THREE.Vector4(-EXT, -EXT, 1 / (2 * EXT), 1 / (2 * EXT)) },
      uRefl: { value: 1 },
      uHalf: { value: map.size / 2 },
      uSkyRefl: { value: new THREE.Color(T.skyRefl[0], T.skyRefl[1], T.skyRefl[2]) },
      uOuter: { value: T.reef || T.plains ? new THREE.Color(T.outer) : new THREE.Color(T.outer).convertSRGBToLinear() },
      uSwamp: { value: swamp },
      uWaterA: { value: lin(T.water || [0, 0, 0]) },
      uWaterB: { value: lin(T.waterDeep || [0, 0, 0]) },
      uSpill: { value: spill },
      uSpillK: { value: T.lampsOn ? Math.max(T.lamp[0], T.lamp[1], T.lamp[2]) * T.lamp[3] : 0 },
      uTrod: { value: trod },
      uTrodK: { value: T.snow > 0 ? 1 : 0 },
    },
  });
  const geo = new THREE.PlaneGeometry(1600, 1600);
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = -1;
  mesh.frustumCulled = false;
  return {
    mesh, colorTex: tex, infoTex: itex, swampTex: swamp,
    setReflect(on) { mat.uniforms.uRefl.value = on ? 1 : 0; mat.transparent = !!on; mat.needsUpdate = true; },
    // stamp crowd discs into the trodden-snow mask
    stamp(crowds, dt) {
      if (!mat.uniforms.uTrodK.value) return;
      let dirty = false;
      const k = Math.min(1, dt * 2.2) * 255;
      for (const c of crowds) {
        if (!c || !c.alive) continue;
        const R = Math.max(1.2, c.visR * 0.85), sc = TN / map.size;
        const cx = (c.x + half) * sc, cz = (c.z + half) * sc, rr = R * sc;
        const i0 = Math.max(0, Math.floor(cx - rr)), i1 = Math.min(TN - 1, Math.ceil(cx + rr));
        const j0 = Math.max(0, Math.floor(cz - rr)), j1 = Math.min(TN - 1, Math.ceil(cz + rr));
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
          const d2 = ((i - cx) ** 2 + (j - cz) ** 2) / (rr * rr);
          if (d2 > 1) continue;
          const o = j * TN + i, v = trodData[o];
          if (v < 250) { trodData[o] = Math.min(255, v + Math.ceil(k * (1 - d2 * 0.7) * 0.25)); dirty = true; }
        }
      }
      if (dirty) trod.needsUpdate = true;
    },
    dispose() { geo.dispose(); mat.dispose(); tex.dispose(); itex.dispose(); spill.dispose(); trod.dispose(); swamp.dispose(); },
  };
}

const GROUND_VERT = /* glsl */`
varying vec3 vW;
#include <fog_pars_vertex>
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  vec4 mvPosition = viewMatrix * w;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}
`;

const GROUND_FRAG = /* glsl */`
uniform sampler2D uMap;
uniform vec4 uMapXf;
uniform float uRefl;
uniform float uHalf;
uniform float uTime;
uniform vec3 uSkyRefl;
uniform vec3 uOuter;
uniform sampler2D uSpill;
uniform float uSpillK;
uniform sampler2D uTrod;
uniform float uTrodK;
uniform float uWet;
uniform float uRain;
uniform float uSnow;
uniform sampler2D uSwamp;
uniform vec3 uWaterA;
uniform vec3 uWaterB;
uniform float uDusk;
varying vec3 vW;
${shaderCommon.lightPars}
${CAUSTICS}
#include <fog_pars_fragment>

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float tiles(vec2 p, vec2 size, float bond, float fw, out float h) {
  vec2 q = p / size;
  q.x += bond * mod(floor(q.y), 2.0) * 0.5;
  vec2 cell = floor(q);
  vec2 f = fract(q);
  vec2 e = min(f, 1.0 - f) * size;
  float ed = min(e.x, e.y);
  h = hash(cell);
  float g = 1.0 - smoothstep(0.035, 0.035 + fw * 1.2, ed);
  return g * (1.0 - smoothstep(0.05, 0.2, fw / min(size.x, size.y)));
}

void main() {
  vec2 p = vW.xz;
  // reef: the painted layout is domain-warped so block edges and plaza rings read as drifted sand, not kerbs
  vec2 pm = uReef > 0.5 ? p + (vec2(vnoise(p * 0.08), vnoise(p * 0.08 + 17.0)) - 0.5) * 4.5 + (vec2(vnoise(p * 0.33 + 5.0), vnoise(p * 0.33 + 9.0)) - 0.5) * 1.1 : p;
  vec2 uv = (pm - uMapXf.xy) * uMapXf.zw;
  bool inside = uv.x > 0.0 && uv.y > 0.0 && uv.x < 1.0 && uv.y < 1.0;
  vec3 base = inside ? texture2D(uMap, uv).rgb : uOuter;
  vec3 info = sampleInfo(p);
  float kind = info.g;
  float fw = length(fwidth(p));
  float inMap = step(max(abs(p.x), abs(p.y)), uHalf);
  float h = 0.5, g = 0.0;
  vec3 sw = vec3(0.0);
  float big = vnoise(p * 0.11 + 3.0);
  if (uReef > 0.5) {
    // sand: grain, wind-ripples that fade below pixel size, rock flats a little rougher
    float grain = vnoise(p * 3.1) * 0.5 + vnoise(p * 9.7) * 0.3 + vnoise(p * 0.7) * 0.2;
    h = mix(0.5, grain, 1.0 - smoothstep(0.03, 0.14, fw));
    base *= 0.9 + 0.2 * h;
    float rp = sin(dot(p, vec2(1.55, 0.8)) + vnoise(p * 0.21) * 7.0);
    base *= 1.0 + 0.075 * rp * (1.0 - smoothstep(0.08, 0.35, fw)) * (kind < 0.17 || kind > 0.6 ? 1.0 : 0.45);
    base *= 1.0 - 0.1 * smoothstep(0.55, 0.7, vnoise(p * 0.09 + 4.0));
    // large-scale variety that survives pulling out: darker algae flats, bleached sand, long dune bands
    float pt = vnoise(p * 0.026 + 31.0) * 0.6 + vnoise(p * 0.067 + 7.0) * 0.4;
    base = mix(base, base * vec3(0.7, 0.8, 0.66), smoothstep(0.56, 0.74, pt) * 0.7);
    base = mix(base, base * 1.1 + 0.025, (1.0 - smoothstep(0.24, 0.4, pt)) * 0.7);
    float dune = sin(dot(p, vec2(0.33, 0.19)) + vnoise(p * 0.045) * 8.0);
    base *= 1.0 + 0.075 * dune * (0.35 + 0.65 * vnoise(p * 0.035 + 3.0)) * (1.0 - smoothstep(0.8, 3.0, fw)) * inMap;
  } else if (uPlains > 0.5) {
    sw = inside ? texture2D(uSwamp, uv).rgb : vec3(0.0);
    // grass: blade streaks and clumps, faded to their mean below pixel size
    float fine = 1.0 - smoothstep(0.035, 0.15, fw);
    float bl = vnoise(vec2(p.x * 6.5 + p.y * 1.7, p.y * 2.2 - p.x * 0.9)) * 0.55 + vnoise(p * 2.7) * 0.45;
    h = mix(0.5, bl, fine);
    base *= 0.84 + 0.32 * h;
    // clumps at 1-5 m: darker green tussocks and pale straw, kept when the blades have faded
    float cl = vnoise(p * 0.55 + 13.0) * 0.6 + vnoise(p * 1.3 + 2.0) * 0.4;
    base = mix(base, base * vec3(0.78, 0.9, 0.74), smoothstep(0.55, 0.8, cl) * 0.8);
    base = mix(base, base * vec3(1.14, 1.08, 0.9), (1.0 - smoothstep(0.2, 0.42, cl)) * 0.7);
    // large-scale: sun-dried golden flats and lusher hollows that hold when pulled out
    float pt = vnoise(p * 0.021 + 31.0) * 0.6 + vnoise(p * 0.057 + 7.0) * 0.4;
    float dry = smoothstep(0.54, 0.74, pt) * inMap * (1.0 - sw.y);
    base = mix(base, base * vec3(1.34, 1.16, 0.8), dry * 0.9);
    base = mix(base, base * vec3(0.74, 0.98, 0.7), (1.0 - smoothstep(0.26, 0.46, pt)) * 0.75 * inMap);
    // darker clover patches at 8-20 m, away from the dry flats
    float cv = smoothstep(0.6, 0.74, vnoise(p * 0.085 + 40.0) * 0.75 + vnoise(p * 0.3 + 9.0) * 0.25) * (1.0 - dry) * inMap;
    base = mix(base, base * vec3(0.7, 0.86, 0.66), cv * 0.75);
    base *= 1.0 + 0.06 * sin(dot(p, vec2(0.21, 0.13)) + vnoise(p * 0.05) * 7.0) * (1.0 - smoothstep(0.8, 3.0, fw)) * inMap;
    // wildflowers: sparse coloured specks, a meadow tint when too small to see
    vec2 fq = p * 1.7, fc = floor(fq);
    float fh = hash(fc), dens = (0.03 + 0.24 * sw.y) * inMap * (1.0 - step(0.08, sw.x));
    if (fh < dens) {
      float d = length(fract(fq) - 0.5 - (vec2(hash(fc + 3.1), hash(fc + 7.3)) - 0.5) * 0.5), q = hash(fc + 11.0);
      vec3 fcol = q < 0.3 ? vec3(0.85, 0.12, 0.08) : q < 0.55 ? vec3(0.95, 0.75, 0.12) : q < 0.8 ? vec3(0.92, 0.9, 0.85) : vec3(0.55, 0.25, 0.75);
      base = mix(base, fcol * 0.8, (1.0 - smoothstep(0.08, 0.12 + fw * 1.6, d)) * fine);
    }
    base = mix(base, base * vec3(1.14, 1.02, 0.98) + vec3(0.035, 0.02, 0.03), sw.y * (1.0 - fine) * 0.8);
  } else if (kind < 0.17) {
    float grain = vnoise(p * 3.1) * 0.5 + vnoise(p * 9.7) * 0.3 + vnoise(p * 0.7) * 0.2;
    h = mix(0.5, grain, 1.0 - smoothstep(0.03, 0.14, fw));
    base *= 0.9 + 0.2 * h;
    base *= 1.0 - 0.07 * smoothstep(0.58, 0.62, vnoise(p * 0.07 + 11.0));
  } else {
    vec2 sz = kind < 0.5 ? vec2(0.9, 0.9) : kind < 0.83 ? vec2(1.2, 0.6) : vec2(1.0);
    if (kind < 0.83) {
      g = tiles(p, sz, kind < 0.5 ? 0.0 : 1.0, fw, h);
      float cf = 1.0 - smoothstep(0.08, 0.3, fw / min(sz.x, sz.y));
      base *= 1.0 + (h - 0.5) * 0.16 * cf;
      base *= 1.0 - g * 0.32;
      base *= 1.0 - 0.06 * (1.0 - cf);
    } else { h = vnoise(p * 1.7); base *= 0.9 + 0.2 * h; }
  }
  base *= 0.96 + 0.08 * big * inMap;

  float n1 = vnoise(p * 0.23) * 0.55 + vnoise(p * 0.61) * 0.3 + vnoise(p * 1.7) * 0.15;
  float road0 = 1.0 - smoothstep(0.1, 0.25, kind);
  float pw = clamp(uWet - 1.0, 0.0, 1.0) * 0.07;
  float pe = max(fw * 0.04, 0.05);
  float puddle = mix(smoothstep(0.63 - pw, 0.63 - pw + pe, n1) * 0.7, smoothstep(0.6 - pw, 0.6 - pw + pe, n1), road0) * (kind > 0.83 ? 0.0 : 1.0) * inMap * min(uWet, 1.0);
  float road = 1.0 - smoothstep(0.1, 0.25, kind);
  float wet = ((kind > 0.83 ? 0.15 : 0.6 + 0.3 * road) + 0.4 * puddle) * min(uWet, 1.3);
  vec2 tuv = p / (uHalf * 2.0) + 0.5;
  float trod = uTrodK > 0.0 && inMap > 0.5 ? texture2D(uTrod, tuv).r * uTrodK : 0.0;
  if (uSnow > 0.0) {
    float drift = vnoise(p * 0.35 + 7.0) * 0.6 + vnoise(p * 1.9) * 0.4;
    float cover = (kind < 0.17 ? 0.16 + 0.1 * drift : 0.85 + 0.15 * drift) * (1.0 - trod * 0.75);
    vec3 slush = base * vec3(0.78, 0.8, 0.86);
    base = mix(slush, vec3(0.86, 0.89, 0.96) * (0.92 + 0.08 * drift), cover * uSnow * inMap);
    wet *= 1.0 - cover * 0.8;
    puddle *= 1.0 - cover;
  }
  base *= mix(1.0, mix(0.8, 0.62, road0), puddle);

  vec3 N = vec3(0.0, 1.0, 0.0);
  vec3 V = normalize(cameraPosition - vW);
  vec3 spill = texture2D(uSpill, uv).rgb * uSpillK * (inside ? 1.0 : 0.0);
  vec3 col = base * (lightAt(N, vec3(info.r, info.g, 0.0)) + spill * 0.72);
  if (uReef > 0.5) col += base * uSunCol * caustic(p, uTime) * (0.25 + 0.75 * info.r) * 0.42;
  if (uPlains > 0.5) {
    // swamp water: murky green-brown, darker in the middle, a wet dark rim at the shore, ripples and glints
    float wm = smoothstep(0.27, 0.36, sw.x), rim = smoothstep(0.06, 0.27, sw.x) * (1.0 - wm);
    float far = smoothstep(0.08, 0.6, fw);
    col *= 1.0 - mix(0.38, 0.22, far) * rim;
    if (wm > 0.0) {
      // the deep core wanders (noise on the depth) so a swamp reads as a pond from far, not a dark rounded square
      float wob = (vnoise(p * 0.07 + 11.0) - 0.5) * 0.6 + (vnoise(p * 0.21 + 5.0) - 0.5) * 0.22;
      float dep = smoothstep(0.42, 1.0, sw.x) * 0.55 + 0.45 * smoothstep(0.12, 0.75, sw.z + wob * smoothstep(0.0, 0.25, sw.z) * 1.2), t = uTime, fade = 1.0 - smoothstep(0.06, 0.45, fw);
      float ph = vnoise(p * 0.35 + t * 0.04) * 6.0;
      vec2 d1 = vec2(0.8, 0.6), d2 = vec2(-0.5, 0.866), d3 = vec2(0.174, -0.985);
      vec2 gr = d1 * cos(dot(p, d1) * 2.2 + t * 1.2 + ph) * 0.5 + d2 * cos(dot(p, d2) * 3.3 - t * 1.6 + ph * 0.7) * 0.35 + d3 * cos(dot(p, d3) * 5.1 + t * 2.3) * 0.22;
      vec3 Nw = normalize(vec3(-gr.x * 0.13 * fade, 1.0, -gr.y * 0.13 * fade));
      float scum = smoothstep(0.6, 0.74, vnoise(p * 0.32 + vec2(t * 0.015, 3.0))) * (1.0 - dep * 0.75);
      vec3 wc = mix(uWaterA, uWaterB, dep);
      // lighter, greener shallows toward the shore
      wc = mix(wc, vec3(0.16, 0.21, 0.07), (1.0 - smoothstep(0.32, 0.7, sw.x + wob * 0.3)) * 0.6);
      wc = mix(wc, vec3(0.16, 0.2, 0.05), scum * 0.75);
      // lily clusters: green mats that hold from far, notched pads in them up close
      float lm = smoothstep(0.6, 0.74, vnoise(p * 0.15 + 21.0) * 0.7 + vnoise(p * 0.47 + 3.0) * 0.3) * (1.0 - smoothstep(0.7, 0.95, dep));
      if (lm > 0.0) {
        vec2 lq = p * 1.05, lc = floor(lq), lf = fract(lq) - 0.5 - (vec2(hash(lc + 1.3), hash(lc + 8.1)) - 0.5) * 0.3;
        float lr = (0.26 + 0.18 * hash(lc + 4.4)) * step(hash(lc + 6.6), 0.45 + 0.5 * lm), la = atan(lf.y, lf.x) - hash(lc) * 6.283;
        float pad = (1.0 - smoothstep(lr - 0.03 - fw * 0.8, lr + fw * 0.8, length(lf))) * (1.0 - (1.0 - smoothstep(0.0, 0.25, abs(sin(la * 0.5)))) * step(length(lf), lr) * fade);
        float cov = mix(pad, 0.4, smoothstep(0.15, 0.5, fw)) * lm;
        wc = mix(wc, mix(vec3(0.13, 0.24, 0.05), vec3(0.1, 0.19, 0.045), hash(lc + 2.0)), cov);
        scum = max(scum, cov);
      }
      vec3 lw = wc * (uSkyCol * 1.4 + uGroundCol * 0.4 + uSunCol * uSunDir.y * 0.35 * (0.3 + 0.7 * info.r));
      float fr = 0.035 + 0.6 * pow(1.0 - max(dot(V, Nw), 0.0), 4.0);
      // sky tint: the fresnel term alone goes black looking straight down from far out
      lw += uSkyRefl * (fr * 0.3 + 0.012 + 0.03 * far) * (1.0 - scum);
      vec3 Lg = normalize(vec3(-V.x, V.y * 0.45, -V.z));
      float sp = pow(max(dot(reflect(-V, Nw), Lg), 0.0), 500.0) * (0.25 + 0.75 * info.r) * (1.0 - scum) * fade * smoothstep(0.2, 0.5, V.y);
      lw += uSunCol * sp * 0.12;
      col = mix(col, lw, wm);
    }
  }
  if (uNight > 0.5) {
    // night reef: scattered bioluminescent specks that pulse on the sand
    vec2 q = p * 0.9, c = floor(q);
    float hh = hash(c), d = length(fract(q) - 0.5 - (vec2(hash(c + 3.7), hash(c + 9.1)) - 0.5) * 0.6);
    float tw = step(0.92, hh) * (0.45 + 0.55 * sin(uTime * (1.2 + hh * 2.5) + hh * 40.0));
    col += vec3(0.2, 0.95, 0.85) * tw * (1.0 - smoothstep(0.03, 0.1 + fw, d)) * (1.0 - smoothstep(0.25, 0.7, fw)) * inMap;
  }
  float nj = (1.0 - puddle) * (1.0 - smoothstep(0.05, 0.2, fw));
  vec3 Nj = normalize(vec3((h - 0.5) * 0.16 * nj, 1.0, (vnoise(p * 2.3 + 5.0) - 0.5) * 0.16 * nj));
  vec3 R = reflect(-V, Nj);
  float spec = pow(max(dot(R, uSunDir), 0.0), 60.0) * wet * info.r;
  col += uSunCol * spec * 0.9;
  float glint = 0.6 + 0.6 * (0.5 + (h - 0.5) * 0.35) * (1.0 - puddle) + 1.1 * puddle;
  float sb = max(spill.r, max(spill.g, spill.b)) / max(uSpillK, 1e-3);
  col += spill * vec3(1.0, 0.85, 0.7) * sb * wet * glint * (0.35 + 0.5 * road);
  col += uLampCol * vec3(1.0, 0.8, 0.6) * road * wet * 0.03;
  if (uRain > 0.0) {
    float rip = 0.0;
    for (int L = 0; L < 2; L++) {
      vec2 q = p * (1.4 + float(L) * 0.9) + float(L) * 7.3;
      vec2 cc = floor(q), f = fract(q) - 0.5;
      vec2 o = vec2(hash(cc + 3.1), hash(cc + 7.7)) - 0.5;
      float t = fract(uTime * 1.2 + hash(cc));
      float d = length(f - o * 0.5);
      float e = (d - t * 0.42) / 0.035;
      rip += exp(-e * e) * (1.0 - t);
    }
    float wetA = max(puddle, road * 0.35) * (1.0 - smoothstep(0.05, 0.25, fw));
    col += (uSkyRefl * 0.5 + spill * 0.6) * rip * wetA * uRain;
  }
  float fres = pow(max(1.0 - max(V.y, 0.0), 0.0), 4.0);
  float refl = clamp((mix(0.08 + 0.06 * road, 0.4, puddle) * (kind > 0.83 ? 0.2 : 1.0) + fres * 0.14) * min(uWet, 1.35), 0.0, 0.65);
  float a = 1.0;
  if (uRefl > 0.5) a = 1.0 - refl;
  else col += uSkyRefl * (refl - 0.3 * puddle * road) * 0.3;
  col = safeTint(col, p);
  gl_FragColor = vec4(col, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
  #ifdef USE_FOG
  #ifndef FOG_EXP2
  gl_FragColor.a = mix(gl_FragColor.a, 1.0, smoothstep(fogNear, fogFar, vFogDepth));
  #endif
  #endif
}
`;

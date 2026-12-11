// One flow field, rooted at the player: every walker reads the same table. Cells are 1 m. Rebuilt a few times a second.
// nav.rebuild(x0, z0, x1, z1) after scenery is destroyed re-reads which cells are open.
export function createNav(zone) {
  const W = zone.size.w, H = zone.size.d, ox = -W / 2, oz = -H / 2, N = W * H;
  const open = new Uint8Array(N), dist = new Uint16Array(N), queue = new Int32Array(N), FAR = 65535;
  const cell = (x, z) => { const i = Math.floor(x - ox), j = Math.floor(z - oz); return i < 0 || j < 0 || i >= W || j >= H ? -1 : j * W + i; };
  const nav = {
    open, dist, cell,
    rebuild(x0 = ox, z0 = oz, x1 = -ox, z1 = -oz) {
      for (let j = Math.max(0, Math.floor(z0 - oz)); j < Math.min(H, Math.ceil(z1 - oz)); j++) for (let i = Math.max(0, Math.floor(x0 - ox)); i < Math.min(W, Math.ceil(x1 - ox)); i++) open[j * W + i] = zone.walkable(ox + i + 0.5, oz + j + 0.5, 0.48) ? 1 : 0;
    },
    flood(x, z, max = 90) {
      dist.fill(FAR); const s = cell(x, z); if (s < 0) return;
      let h = 0, t = 0; queue[t++] = s; dist[s] = 0;
      while (h < t) {
        const c = queue[h++], d = dist[c] + 1; if (d > max) break;
        if (c % W > 0 && open[c - 1] && dist[c - 1] === FAR) { dist[c - 1] = d; queue[t++] = c - 1; }
        if (c % W < W - 1 && open[c + 1] && dist[c + 1] === FAR) { dist[c + 1] = d; queue[t++] = c + 1; }
        if (c >= W && open[c - W] && dist[c - W] === FAR) { dist[c - W] = d; queue[t++] = c - W; }
        if (c < N - W && open[c + W] && dist[c + W] === FAR) { dist[c + W] = d; queue[t++] = c + W; }
      }
    },
    at(x, z) { const c = cell(x, z); return c < 0 ? FAR : dist[c]; },
    reachable(x, z) { const c = cell(x, z); return c >= 0 && open[c] === 1 && dist[c] !== FAR; },
    // Unit vector towards the root. Straight when nothing is in the way, down the field otherwise.
    dir(x, z, tx, tz, out) {
      const dx = tx - x, dz = tz - z, L = Math.hypot(dx, dz) || 1, c = cell(x, z), d = c < 0 ? FAR : dist[c];
      out.x = dx / L; out.z = dz / L;
      if (d === FAR || d <= (Math.abs(dx) + Math.abs(dz)) * 1.08 + 1.5) return out;
      let best = d, bi = 0, bj = 0; const i = c % W, j = (c / W) | 0;
      for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) {
        if (!p && !q) continue; const a = i + p, b = j + q; if (a < 0 || b < 0 || a >= W || b >= H) continue;
        if (p && q && (!open[j * W + a] || !open[b * W + i])) continue;
        const v = dist[b * W + a]; if (v < best) { best = v; bi = p; bj = q; }
      }
      if (bi || bj) { const gx = ox + i + bi + 0.5 - x, gz = oz + j + bj + 0.5 - z, g = Math.hypot(gx, gz) || 1; out.x = gx / g; out.z = gz / g; }
      return out;
    },
  };
  nav.rebuild();
  return nav;
}

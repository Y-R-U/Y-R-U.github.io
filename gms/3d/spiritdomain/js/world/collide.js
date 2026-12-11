// Uniform spatial hash over solid breakables. Boxes are axis aligned in the breakable's own frame (rot about Y).
const CELL = 4;
export function createCollider(size) {
  const W = Math.ceil(size.w / CELL) + 2, H = Math.ceil(size.d / CELL) + 2;
  const ox = -size.w / 2 - CELL, oz = -size.d / 2 - CELL;
  const cells = Array.from({ length: W * H }, () => []);
  const span = (b) => {
    const c = Math.abs(Math.cos(b.rot || 0)), s = Math.abs(Math.sin(b.rot || 0));
    const ex = b.shape.hx * c + b.shape.hz * s, ez = b.shape.hx * s + b.shape.hz * c;
    const i0 = Math.max(0, Math.floor((b.x - ex - ox) / CELL)), i1 = Math.min(W - 1, Math.floor((b.x + ex - ox) / CELL));
    const j0 = Math.max(0, Math.floor((b.z - ez - oz) / CELL)), j1 = Math.min(H - 1, Math.floor((b.z + ez - oz) / CELL));
    return [i0, i1, j0, j1];
  };
  const each = (b, fn) => { const [i0, i1, j0, j1] = span(b); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) fn(cells[j * W + i]); };
  const col = {
    add(b) { each(b, (c) => c.push(b)); },
    remove(b) { each(b, (c) => { const k = c.indexOf(b); if (k >= 0) c.splice(k, 1); }); },
    // Push a circle out of everything solid at ground level. Mutates p {x,z}; returns true on contact.
    push(p, r) {
      let hit = false;
      for (let it = 0; it < 2; it++) {
        const i0 = Math.max(0, Math.floor((p.x - r - ox) / CELL)), i1 = Math.min(W - 1, Math.floor((p.x + r - ox) / CELL));
        const j0 = Math.max(0, Math.floor((p.z - r - oz) / CELL)), j1 = Math.min(H - 1, Math.floor((p.z + r - oz) / CELL));
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
          const list = cells[j * W + i];
          for (let n = 0; n < list.length; n++) {
            const b = list[n];
            if (!b.solid || b.y > 1.5) continue;
            const c = Math.cos(b.rot || 0), s = Math.sin(b.rot || 0);
            const dx = p.x - b.x, dz = p.z - b.z;
            const lx = dx * c - dz * s, lz = dx * s + dz * c;
            const hx = b.shape.hx, hz = b.shape.hz;
            const qx = Math.max(-hx, Math.min(hx, lx)), qz = Math.max(-hz, Math.min(hz, lz));
            let ex = lx - qx, ez = lz - qz;
            const d2 = ex * ex + ez * ez;
            if (d2 >= r * r) continue;
            hit = true;
            let nx, nz;
            if (d2 > 1e-8) { const d = Math.sqrt(d2), k = (r - d) / d; nx = lx + ex * k; nz = lz + ez * k; }
            else if (hx - Math.abs(lx) < hz - Math.abs(lz)) { nx = (lx < 0 ? -1 : 1) * (hx + r); nz = lz; }
            else { nx = lx; nz = (lz < 0 ? -1 : 1) * (hz + r); }
            p.x = b.x + nx * c + nz * s; p.z = b.z - nx * s + nz * c;
          }
        }
      }
      return hit;
    },
    // Every solid whose centre lies within r, once each.
    near(x, z, r, fn) {
      const i0 = Math.max(0, Math.floor((x - r - ox) / CELL)), i1 = Math.min(W - 1, Math.floor((x + r - ox) / CELL)), j0 = Math.max(0, Math.floor((z - r - oz) / CELL)), j1 = Math.min(H - 1, Math.floor((z + r - oz) / CELL));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) for (const b of cells[j * W + i]) if (b.y < 1.5 && Math.floor((b.x - ox) / CELL) === Math.max(i0, Math.min(i1, i)) && Math.floor((b.z - oz) / CELL) === j) fn(b);
    },
    free(x, z, r = 0.1) { const p = { x, z }; return !col.push(p, r); },
  };
  return col;
}

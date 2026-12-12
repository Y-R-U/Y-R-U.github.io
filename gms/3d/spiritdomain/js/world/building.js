import { CELL_X, CELL_Z, STOREY } from '../config.js';
import { h2 } from '../sim/rng.js';

const PART = { w: 'window', p: 'plain', s: 'shop', d: 'door', b: 'boarded', g: 'gap', l: 'lancet' };
const CLUTTER = ['rug', 'boxes', 'armchair', 'papers', 'lampFloor', 'rug', 'crate', 'rubble.plaster0', 'table', 'bookcase', 'papers', 'tv'];
const HP = { brick: 60, plaster: 45, stone: 90, tile: 45, concrete: 80, wood: 35, deco: 60 };

// Assembles a building from 2 m segments. Every segment is a breakable; `above` lists what it holds up, so a collapse
// can be walked without knowing anything about buildings.
//   x0, zFront   west edge and street face (metres, on the 2 x 2.5 m grid)
//   w, d, F      cells wide, cells deep, storeys
//   front        one string per storey, a letter per cell (PART)
//   bites        [{i, j, r, h, k}] ruin: height (in storeys) falls to h inside radius r and recovers at k per cell
//   paper/floor  per-storey interior wall + floor styles
//   rooms        [{s, j, from, to, paper}] partition walls facing the street, one row behind the opening
//   furniture    [[kind, i, j, s, rot?]] cell coordinates, fractions allowed
export function buildBuilding(zone, spec) {
  const { x0, zFront, w, d, F, style, name } = spec;
  const seed = Math.round(x0 * 31 + zFront * 17);
  const id = zone.buildings.length;
  const H = (i, j) => {
    let h = F + 1;
    for (const b of spec.bites || []) {
      const dist = Math.hypot(i - b.i, j - b.j);
      h = Math.min(h, b.h + Math.max(0, dist - b.r) * (b.k ?? 1.2));
    }
    return h + (h2(i * 7 + seed, j * 13, 5) - 0.5) * 0.35;
  };
  const hp = HP[style] || 50, bur = spec.burnt || 0;
  const cx = (i) => x0 + (i + 0.5) * CELL_X, cz = (j) => zFront - (j + 0.5) * CELL_Z;
  const segs = [], at = new Map();
  const burntAt = (i, j, s) => (h2(i + seed, j * 5 + s * 11, 9) < bur ? 1 : 0);
  const put = (key, below, b) => {
    b.bld = id;
    const r = zone.add(b);
    segs.push(r.id); at.set(key, r);
    for (const k of below) { const u = at.get(k); if (u) { u.above.push(r.id); break; } }
    return r;
  };
  const wallStage = (h, s, i, j) => {
    const left = h - s;
    if (left < 0.22) return -1;
    if (left < 1) return 2;
    return h2(i * 3 + seed, j * 5 + s * 7, 3) < (spec.crack ?? 0.3) || left < 1.5 ? 1 : 0;
  };
  const slope = (hl, hr) => (Math.abs(hl - hr) < 0.15 ? 0 : hl < hr ? 1 : 2);

  for (let s = 0; s < F; s++) {
    const y = s * STOREY;
    const row = spec.front[Math.min(s, spec.front.length - 1)];
    for (let i = 0; i < w; i++) {
      const h = H(i, 0), st = wallStage(h, s, i, 0), part = PART[row[i % row.length]] || 'plain';
      if (st < 0 || part === 'gap') continue;
      put(`f${i},${s}`, [`f${i},${s - 1}`], {
        kind: `${style}.${part}`, x: cx(i), y, z: zFront, stage: st, variant: slope(H(i - 1, 0), H(i + 1, 0)), hp, burnt: burntAt(i, 0, s),
        solid: part !== 'door' && s === 0, flammable: style === 'wood', shape: { hx: 1, hy: STOREY, hz: 0.17 },
      });
    }
    for (let i = 0; i < w; i++) {
      const h = H(i, d - 1), st = wallStage(h, s, i, d);
      if (st < 0) continue;
      const paper = (spec.paper || ['bare'])[Math.min(s, (spec.paper || ['bare']).length - 1)];
      put(`b${i},${s}`, [`b${i},${s - 1}`], {
        kind: `inner.${paper}`, x: cx(i), y, z: zFront - d * CELL_Z + 0.31, stage: st, variant: slope(H(i - 1, d - 1), H(i + 1, d - 1)), hp, burnt: burntAt(i, d, s),
        solid: s === 0, shape: { hx: 1, hy: STOREY, hz: 0.17 },
      });
    }
    for (const side of [0, 1]) for (let j = 0; j < d; j++) {
      const i = side ? w - 1 : 0, h = H(i, j), st = wallStage(h, s, i + side * 50, j);
      if (st < 0) continue;
      put(`s${side},${j},${s}`, [`s${side},${j},${s - 1}`], {
        kind: `side.${style}`, x: x0 + side * w * CELL_X + (side ? -0.125 : 0.125), y, z: cz(j), stage: st, variant: slope(H(i, j + 1), H(i, j - 1)), hp, burnt: burntAt(i, j, s),
        solid: s === 0, shape: { hx: 0.125, hy: STOREY, hz: CELL_Z / 2 },
      });
    }
    if (s > 0) for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) {
      const h = H(i, j);
      if (h < s + 0.02 || (spec.hollow && j >= spec.hollow)) continue;
      const fl = (spec.floor || ['boards'])[Math.min(s, (spec.floor || ['boards']).length - 1)];
      put(`l${i},${j},${s}`, [j === 0 ? `f${i},${s - 1}` : j === d - 1 ? `b${i},${s - 1}` : i === 0 ? `s0,${j},${s - 1}` : i === w - 1 ? `s1,${j},${s - 1}` : `l${i},${j - 1},${s}`], {
        kind: `slab.${fl}`, x: cx(i), y, z: cz(j), stage: h < s + 0.4 ? 2 : 0, variant: slope(H(i - 1, j), H(i + 1, j)), hp: 40, burnt: burntAt(i, j, s + 20),
        flammable: true, shape: { hx: 1, hy: 0.3, hz: CELL_Z / 2 },
      });
    }
  }
  const roof = spec.roof || 'flat';
  for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) {
    const h = H(i, j);
    if (roof === 'none' || h < F + 0.12) continue;
    const ridge = roof.startsWith('tiles') ? Math.min(j, d - 1 - j) : 0;
    put(`r${i},${j}`, [j === 0 ? `f${i},${F - 1}` : j === d - 1 ? `b${i},${F - 1}` : i === 0 ? `s0,${j},${F - 1}` : `r${i},${j - 1}`], {
      kind: roof.startsWith('tiles') ? `roof.${roof}${j <= (d - 1) / 2 ? 'F' : 'B'}` : `roof.${roof}`, x: cx(i), y: F * STOREY + ridge * 8 / 9.6, z: cz(j),
      stage: h < F + 0.6 ? 2 : h2(i + seed, j, 4) < 0.2 ? 1 : 0, variant: slope(H(i - 1, j), H(i + 1, j)), hp: 35, burnt: burntAt(i, j, 40),
      flammable: true, shape: { hx: 1, hy: 0.4, hz: CELL_Z / 2 },
    });
  }
  if (spec.cornice !== false) for (let i = 0; i < w; i++) {
    const h = H(i, 0);
    if (h < F + 0.12) continue;
    put(`c${i}`, [`f${i},${F - 1}`], {
      kind: `cornice.${style}`, x: cx(i), y: F * STOREY, z: zFront, stage: h < F + 0.6 ? 2 : 0, hp: 30, burnt: burntAt(i, 0, 60),
      shape: { hx: 1, hy: 0.6, hz: 0.25 },
    });
  }
  for (const r of spec.rooms || []) for (let i = r.from; i <= r.to; i++) {
    const h = H(i, r.j), st = wallStage(h, r.s, i, r.j + 30);
    if (st < 0) continue;
    put(`p${i},${r.j},${r.s}`, [`l${i},${r.j},${r.s}`], {
      kind: `inner.${r.paper}`, x: cx(i), y: r.s * STOREY, z: zFront - r.j * CELL_Z, stage: st, variant: slope(H(i - 1, r.j), H(i + 1, r.j)), hp: 30,
      solid: r.s === 0, flammable: true, shape: { hx: 1, hy: STOREY, hz: 0.17 },
    });
  }
  for (const [kind, i, j, s = 0, opt = {}] of spec.furniture || []) {
    if (s > 0 && H(Math.round(i), Math.round(j)) < s + 0.4) continue;
    put(`x${kind}${i},${j},${s}`, [`l${Math.round(i)},${Math.round(j)},${s}`], {
      kind, x: cx(i), y: s * STOREY + (s ? 1 / 9.6 : 0), z: cz(j), hp: 18, solid: s === 0, flammable: true, shape: { hx: 0.8, hy: 1, hz: 0.5 }, ...opt,
    });
  }
  // Open-topped rooms get lived-in clutter wherever the spec left a cell bare.
  const s1 = F - 1, taken = (i, j) => (spec.furniture || []).some((f) => (f[3] || 0) === s1 && Math.hypot(f[1] - i, f[2] - j) < 1.1);
  if (s1 > 0 && !spec.hollow) for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) {
    const h = H(i, j), r = h2(i + seed, j, 88);
    if (h < s1 + 0.55 || h > F + 0.1 || taken(i, j) || r > 0.62) continue;
    put(`z${i},${j}`, [`l${i},${j},${s1}`], { kind: CLUTTER[Math.floor((r / 0.62) * CLUTTER.length)], x: cx(i) + (h2(i, j, 89) - 0.5) * 0.4, y: s1 * STOREY + 1 / 9.6, z: cz(j), hp: 12, flammable: true, burnt: burntAt(i, j, s1 + 20), shape: { hx: 0.6, hy: 0.8, hz: 0.5 } });
  }
  for (const [kind, i, y, opt = {}] of spec.signs || []) {
    const hi = H(Math.round(i), 0);
    if (hi * STOREY < y * STOREY - 0.2) continue;
    put(`n${kind}${i}`, [`f${Math.round(i)},${Math.max(0, Math.min(F - 1, Math.ceil(y) - 1))}`], {
      kind, x: cx(i), y: y * STOREY, z: zFront + 0.05, hp: 25, flammable: true, shape: { hx: 1, hy: 1, hz: 0.4 }, ...opt,
    });
  }
  // Rubble spills out of every bite that reaches the street.
  for (const b of spec.bites || []) {
    if (b.h > 1.1) continue;
    const n = 2 + Math.round(b.r * 1.5);
    for (let k = 0; k < n; k++) {
      const a = h2(k, seed, 21) * 6.28, rr = h2(k, seed, 22) * (b.r + 0.8);
      const i = b.i + Math.cos(a) * rr, j = b.j + Math.sin(a) * rr * 0.8 - (b.j <= 0 ? 0.35 : 0);
      if (i < -0.6 || i > w - 0.4 || j > d - 0.5) continue;
      zone.add({ kind: `rubble.${style}${k % 3}`, x: cx(i), z: cz(j), rot: 0, hp: 20, variant: 0, shape: { hx: 0.9, hy: 0.5, hz: 0.7 }, bld: id });
    }
  }
  const fl0 = (spec.floor || ['boards'])[0];
  zone.ground.rects.push({ t: `floor.${fl0}`, x0, z0: zFront - d * CELL_Z, x1: x0 + w * CELL_X, z1: zFront });
  const b = { id, name, x0, x1: x0 + w * CELL_X, z0: zFront - d * CELL_Z, z1: zFront, floors: F, style, segs };
  zone.buildings.push(b);
  return b;
}

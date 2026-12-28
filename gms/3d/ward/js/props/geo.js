import * as THREE from 'three';
// Geometry helpers. Everything returns indexed BufferGeometry with position, normal, uv (uv in metres unless noted).
const { sin, cos, PI, abs, min, max, tan, sqrt, floor, hypot } = Math;
export const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// Segment-count scale: 1 at 'high'.
let Q = 1;
export const setDetail = q => { Q = q; };
export const detail = () => Q;
// The compact profile has its own cache key below the legacy low setting (0.5).
export const COMPACT_DETAIL = 0.32;
export const compact = () => Q === COMPACT_DETAIL;
const seg_ = (n, lo = Q < 0.6 ? 3 : 4) => n <= lo ? n : max(lo, Math.round(n * Q));

const h2 = (x, y) => { const s = sin(x * 127.1 + y * 311.7) * 43758.5453; return s - floor(s); };
export function noise(x, y = 0) {
  const i = floor(x), j = floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  return lerp(lerp(h2(i, j), h2(i + 1, j), u), lerp(h2(i, j + 1), h2(i + 1, j + 1), u), v) * 2 - 1;
}
export const ridge = (x, y) => { const n = 1 - abs(noise(x, y)); return n * n * n; };
export function rng(seed) { let s = seed * 7919 + 17; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

export function geom(pos, nor, uv, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

// Rounded box centred on origin. div = [nx,ny,nz] flat subdivisions (needed when it is bent afterwards).
export function rbox(w, h, d, r = 0.01, s = 1, div = [1, 1, 1]) {
  if (compact()) {
    if (r > .025 || (r >= .014 && min(w,h,d) > .035 && max(w,h,d) > .3))
      return chamfer(w,h,d,min(r,w*.48,h*.48,d*.48));
    const g = box(w,h,d);
    // Match the metre-based wood grain on the original bevelled faces.
    const uv = g.attributes.uv;
    for (let i=0; i<uv.count; i++) {
      const axis = floor(i/8);
      uv.setXY(i, (uv.getX(i)-.5)*(axis===0?d:w), (uv.getY(i)-.5)*(axis===1?d:h));
    }
    return g;
  }
  r = min(r, w / 2, h / 2, d / 2); if (s > 1 && Q <= 1 && max(w, h, d) < 0.14) s = 1;
  if (s === 1 && Q <= 1 && div[0] * div[1] * div[2] === 1) return chamfer(w, h, d, r);
  const H = [w / 2 - r, h / 2 - r, d / 2 - r], pos = [], nor = [], uv = [], idx = [];
  const line = (a) => {
    const l = [];
    for (let k = 0; k <= s; k++) l.push([-H[a], -tan(PI / 4 * (1 - k / s))]);
    for (let k = 1; k < div[a]; k++) l.push([lerp(-H[a], H[a], k / div[a]), 0]);
    for (let k = 0; k <= s; k++) l.push([H[a], tan(PI / 4 * k / s)]);
    return l;
  };
  for (const [n, u, v, sg] of [[0, 1, 2, 1], [0, 2, 1, -1], [1, 2, 0, 1], [1, 0, 2, -1], [2, 0, 1, 1], [2, 1, 0, -1]]) {
    const U = line(u), V = line(v), o = pos.length / 3;
    for (const [cv, tv] of V) for (const [cu, tu] of U) {
      const q = [0, 0, 0]; q[u] = tu; q[v] = tv; q[n] = sg;
      const l = hypot(...q), p = [0, 0, 0]; p[u] = cu; p[v] = cv; p[n] = sg * H[n];
      for (let i = 0; i < 3; i++) { q[i] /= l; p[i] += q[i] * r; }
      pos.push(...p); nor.push(...q);
      if (n === 0) uv.push(-sg * p[2], p[1]); else if (n === 1) uv.push(p[0], -sg * p[2]); else uv.push(sg * p[0], p[1]);
    }
    const m = U.length;
    for (let j = 0; j < V.length - 1; j++) for (let i = 0; i < m - 1; i++) {
      const a = o + j * m + i; idx.push(a, a + 1, a + m + 1, a, a + m + 1, a + m);
    }
  }
  return geom(pos, nor, uv, idx);
}

// 44-triangle bevelled box: only face normals, so bevels shade as a smooth roll between faces.
function chamfer(w, h, d, r) {
  const F = [w / 2, h / 2, d / 2], pos = [], nor = [], uv = [], idx = [], id = {};
  const at = (n, s) => { const k = n + s.join(), p = s.map((q, i) => q * (F[i] - (i === n ? 0 : r))); if (id[k] === undefined) { id[k] = pos.length / 3; pos.push(...p); nor.push(...s.map((q, i) => i === n ? q : 0)); uv.push(...(n === 0 ? [-s[0] * p[2], p[1]] : n === 1 ? [p[0], -s[1] * p[2]] : [s[2] * p[0], p[1]])); } return id[k]; };
  const tri = (a, b, c) => { const v = i => pos.slice(i * 3, i * 3 + 3), A = v(a), B = v(b), C = v(c), x = B.map((q, i) => q - A[i]), y = C.map((q, i) => q - A[i]), m = A.map((q, i) => q + B[i] + C[i]); const o = (x[1] * y[2] - x[2] * y[1]) * m[0] + (x[2] * y[0] - x[0] * y[2]) * m[1] + (x[0] * y[1] - x[1] * y[0]) * m[2]; if (o > 0) idx.push(a, b, c); else idx.push(a, c, b); };
  const S = (n, a, u, b, v, c) => { const s = [0, 0, 0]; s[n] = a; s[u] = b; s[v] = c; return s; };
  for (let n = 0; n < 3; n++) for (const a of [-1, 1]) { const u = (n + 1) % 3, v = (n + 2) % 3, q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([b, c]) => at(n, S(n, a, u, b, v, c))); tri(q[0], q[1], q[2]); tri(q[0], q[2], q[3]); }
  for (let n = 0; n < 3; n++) { const u = (n + 1) % 3, v = (n + 2) % 3; for (const b of [-1, 1]) for (const c of [-1, 1]) { const p = S(n, -1, u, b, v, c), q = S(n, 1, u, b, v, c); tri(at(u, p), at(u, q), at(v, q)); tri(at(u, p), at(v, q), at(v, p)); } }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) { const s = [x, y, z]; tri(at(0, s), at(1, s), at(2, s)); }
  return geom(pos, nor, uv, idx);
}

// Plain 12-triangle box for parts a few millimetres across.
export function box(w, h, d) {
  const g = new THREE.BoxGeometry(w, h, d); g.clearGroups(); return g;
}

// Polygon with filleted corners -> dense outline. pts: [x,y,(radius)]
export function roundPoly(pts, r = 0.02, seg = 4) {
  if (compact()) {
    if (r < .014) return pts.map(([x,y]) => [x,y]);
    seg = 1;
  }
  const out = [], n = pts.length;
  for (let i = 0; i < n; i++) {
    const p = pts[i], a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], R = p[2] ?? r;
    const la = hypot(a[0] - p[0], a[1] - p[1]), lb = hypot(b[0] - p[0], b[1] - p[1]);
    const ua = [(a[0] - p[0]) / la, (a[1] - p[1]) / la], ub = [(b[0] - p[0]) / lb, (b[1] - p[1]) / lb];
    const half = Math.acos(clamp(ua[0] * ub[0] + ua[1] * ub[1], -1, 1)) / 2;
    if (R <= 0 || half > PI / 2 - 0.02) { out.push([p[0], p[1]]); continue; }
    const t = min(R / tan(half), la * 0.499, lb * 0.499);
    const A = [p[0] + ua[0] * t, p[1] + ua[1] * t], B = [p[0] + ub[0] * t, p[1] + ub[1] * t];
    const rr = t * tan(half), bis = [ua[0] + ub[0], ua[1] + ub[1]], bl = hypot(...bis), cd = rr / sin(half);
    const c = [p[0] + bis[0] / bl * cd, p[1] + bis[1] / bl * cd];
    let a0 = Math.atan2(A[1] - c[1], A[0] - c[0]), a1 = Math.atan2(B[1] - c[1], B[0] - c[0]), da = a1 - a0;
    while (da > PI) da -= 2 * PI; while (da < -PI) da += 2 * PI;
    for (let k = 0; k <= seg; k++) out.push([c[0] + rr * cos(a0 + da * k / seg), c[1] + rr * sin(a0 + da * k / seg)]);
  }
  return out;
}
export const rect = (w, h, r = 0.02, seg = 4, cx = 0, cy = 0) => roundPoly([[cx - w / 2, cy - h / 2], [cx + w / 2, cy - h / 2], [cx + w / 2, cy + h / 2], [cx - w / 2, cy + h / 2]], r, seg);
const area = p => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0);

// Outline in xy extruded along z (centred) with a rolled edge of radius r and optional rounded holes.
export function plate(outline, depth, r = 0.004, { holes = [], s = 1 } = {}) {
  r = compact() ? 0 : min(r, depth / 2);
  const pos = [], nor = [], uv = [], idx = [];
  const loops = [area(outline) > 0 ? outline : [...outline].reverse(), ...holes.map(h => area(h) < 0 ? h : [...h].reverse())];
  const cap = [];
  for (const L of loops) {
    const n = L.length, N = L.map((p, i) => {
      const a = L[(i + n - 1) % n], b = L[(i + 1) % n];
      const e1 = [p[0] - a[0], p[1] - a[1]], e2 = [b[0] - p[0], b[1] - p[1]], l1 = hypot(...e1) || 1, l2 = hypot(...e2) || 1;
      const x = e1[1] / l1 + e2[1] / l2, y = -e1[0] / l1 - e2[0] / l2, l = hypot(x, y) || 1; return [x / l, y / l];
    });
    const rings = [];
    for (let k = 0; k <= s; k++) rings.push([-(depth / 2 - r), -PI / 2 * (1 - k / s)]);
    for (let k = 0; k <= s; k++) rings.push([depth / 2 - r, PI / 2 * k / s]);
    if (!r) rings.splice(0, rings.length, [-depth/2, 0], [depth/2, 0]);
    const o = pos.length / 3;
    for (const [z, a] of rings) for (let i = 0; i <= n; i++) {
      const p = L[i % n], q = N[i % n], k = r * (1 - cos(a));
      pos.push(p[0] - q[0] * k, p[1] - q[1] * k, z + r * sin(a)); nor.push(q[0] * cos(a), q[1] * cos(a), sin(a)); uv.push(p[0], p[1] + z);
    }
    const m = n + 1;
    for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) {
      const a = o + j * m + i; idx.push(a, a + 1, a + m + 1, a, a + m + 1, a + m);
    }
    cap.push(L.map((p, i) => [p[0] - N[i][0] * r, p[1] - N[i][1] * r]));
  }
  const V = l => l.map(p => new THREE.Vector2(p[0], p[1]));
  const tri = THREE.ShapeUtils.triangulateShape(V(cap[0]), cap.slice(1).map(V)), flat = cap.flat();
  for (const sg of [1, -1]) {
    const o = pos.length / 3;
    for (const p of flat) { pos.push(p[0], p[1], sg * depth / 2); nor.push(0, 0, sg); uv.push(p[0], p[1]); }
    for (const [a, b, c] of tri) {
      const A = flat[a], B = flat[b], C = flat[c], ccw = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]) > 0;
      if (ccw === (sg > 0)) idx.push(o + a, o + b, o + c); else idx.push(o + a, o + c, o + b);
    }
  }
  return geom(pos, nor, uv, idx);
}

// Straight runs joined by arcs of radius R: cheap in triangles, clean bends.
export function bends(pts, R = 0.05, seg = 4) {
  if (compact() && R < .07) return pts.map(p => new THREE.Vector3(...p));
  if (compact()) seg = R > .2 ? 3 : 1;
  const P = pts.map(p => new THREE.Vector3(...p)), out = [P[0]];
  for (let i = 1; i < P.length - 1; i++) {
    const p = P[i], a = P[i - 1].clone().sub(p), b = P[i + 1].clone().sub(p), la = a.length(), lb = b.length();
    a.normalize(); b.normalize(); const half = a.angleTo(b) / 2;
    if (half > PI / 2 - 0.02) { out.push(p); continue; }
    const t = min(R / tan(half), la * 0.49, lb * 0.49), r = t * tan(half);
    const c = p.clone().add(a.clone().add(b).normalize().multiplyScalar(r / sin(half)));
    const A = p.clone().addScaledVector(a, t).sub(c), B = p.clone().addScaledVector(b, t).sub(c), w = A.angleTo(B);
    for (let k = 0; k <= seg; k++) { const f = k / seg; out.push(A.clone().multiplyScalar(sin((1 - f) * w) / sin(w)).addScaledVector(B, sin(f * w) / sin(w)).add(c)); }
  }
  out.push(P[P.length - 1]); return out;
}
export const spline = (pts, n = 16, closed = false) => new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), closed, 'centripetal').getPoints(compact() ? max(pts.length - 1, Math.round(n * .3)) : n);
export function coil(a, b, turns, r, seg = 7) {
  if (compact()) { turns = min(turns,3); seg = 3; }
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), t = d.clone().normalize();
  const u = new THREE.Vector3(abs(t.x) > 0.8 ? 0 : 1, 0, abs(t.x) > 0.8 ? 1 : 0).cross(t).normalize(), v = t.clone().cross(u), o = [], n = turns * seg;
  for (let i = 0; i <= n; i++) { const w = i / seg * 2 * PI, q = r * min(1, i / 4, (n - i) / 4); o.push(A.clone().addScaledVector(d, i / n).addScaledVector(u, cos(w) * q).addScaledVector(v, sin(w) * q)); }
  return o;
}

// Swept tube. section = closed [[x,y]..] in the (side, up) plane for rails and tracks.
export function tube(path, r, { radial = 8, cap = true, closed = false, section = null, up = null } = {}) {
  if (compact() && (typeof r === 'function' || r < .016)) cap = false;
  radial = seg_(radial); if (Q <= 1 && typeof r === 'number') radial = min(radial, r < 0.0045 ? 4 : r < 0.0075 ? 5 : r < 0.0105 ? 6 : r < 0.013 ? 7 : 99);
  const P = path[0].isVector3 ? path : path.map(p => new THREE.Vector3(...p)), n = P.length;
  const T = P.map((p, i) => { const a = P[closed ? (i + n - 2) % (n - 1) : max(0, i - 1)], b = P[closed ? (i + 1) % (n - 1) : min(n - 1, i + 1)]; return b.clone().sub(a).normalize(); });
  let N = new THREE.Vector3(abs(T[0].y) > 0.9 ? 1 : 0, abs(T[0].y) > 0.9 ? 0 : 1, 0);
  const pos = [], nor = [], uv = [], idx = [], rings = [], m = (section ? section.length : radial) + 1; let len = 0;
  const sn = section && section.map((p, i) => { const a = section[(i + section.length - 1) % section.length], b = section[(i + 1) % section.length], x = b[1] - a[1], y = a[0] - b[0], l = hypot(x, y); return [x / l, y / l]; });
  const R = i => typeof r === 'function' ? r(i / (n - 1)) : r;
  const ring = (c, S, k, tilt, t) => {
    rings.push(pos.length / 3);
    for (let j = 0; j < m; j++) {
      let x, y, nx, ny;
      if (section) { [x, y] = section[j % section.length]; [nx, ny] = sn[j % section.length]; }
      else { const a = j / radial * 2 * PI; nx = cos(a); ny = sin(a); x = nx * k; y = ny * k; }
      pos.push(c.x + S.x * x + N.x * y, c.y + S.y * x + N.y * y, c.z + S.z * x + N.z * y);
      const ct = cos(tilt), st = sin(tilt);
      nor.push((S.x * nx + N.x * ny) * ct + t.x * st, (S.y * nx + N.y * ny) * ct + t.y * st, (S.z * nx + N.z * ny) * ct + t.z * st);
      uv.push(j / (m - 1) * 2 * PI * (section ? 0.02 : k), len);
    }
  };
  const caps = cap && !closed && !section;
  for (let i = 0; i < n; i++) {
    const t = T[i], k = R(i); if (i) len += P[i].distanceTo(P[i - 1]);
    if (up) N = new THREE.Vector3(...up);
    N.addScaledVector(t, -N.dot(t)).normalize(); const S = t.clone().cross(N);
    const big = !compact() && k > 0.007;
    if (!i && caps) { ring(P[0].clone().addScaledVector(t, -k * 0.5), S, k * 1e-3, -PI / 2, t); if (big) ring(P[0].clone().addScaledVector(t, -k * 0.35), S, k * 0.72, -PI / 4, t); }
    ring(P[i], S, k, 0, t);
    if (i === n - 1 && caps) { if (big) ring(P[i].clone().addScaledVector(t, k * 0.35), S, k * 0.72, PI / 4, t); ring(P[i].clone().addScaledVector(t, k * 0.5), S, k * 1e-3, PI / 2, t); }
  }
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < m - 1; j++) { const a = rings[i] + j, b = rings[i + 1] + j; idx.push(a, a + 1, b + 1, a, b + 1, b); }
  return orient(geom(pos, nor, uv, idx));
}
// Flip winding globally if it disagrees with the normals.
export function orient(g) {
  const p = g.attributes.position, n = g.attributes.normal, ix = g.index.array, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), q = new THREE.Vector3();
  let s = 0;
  for (let i = 0; i < ix.length; i += 3) {
    a.fromBufferAttribute(p, ix[i]); b.fromBufferAttribute(p, ix[i + 1]).sub(a); c.fromBufferAttribute(p, ix[i + 2]).sub(a);
    s += b.cross(c).dot(q.fromBufferAttribute(n, ix[i]));
  }
  if (s < 0) flip(g); return g;
}
const flip = g => { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } return g; };

// Profile [[r,y]...] from bottom centre, outward, up, back in. Length-weighted normals keep caps flat and bevels lit.
export function lathe(pr, seg = 16, { crease = 55, arc = 2 * PI, start = 0, fixed = false } = {}) {
  if (compact()) {
    const radius = max(...pr.map(p=>p[0]));
    // Some callers choose the segment count before scaling the profile.
    if (!fixed) {
      // A pottery shard only covers a fraction of the circumference.
      const full = radius > .14 ? 20 : radius > .065 ? 10 : radius > .03 ? 8 : 4;
      seg = min(seg, max(3, Math.round(full * abs(arc) / (2 * PI))));
    }
    // For small turned fittings remove redundant bevel rings, retaining the open ends.
    if (radius < .08 && pr.length >= 5 && crease < 180) {
      const points = pr.filter(([r])=>r>0);
      if (points.length && points.every(([r,y],i) => r > radius*.6 && (!i || y >= points[i-1][1])) && points.at(-1)[1] > points[0][1]) {
        pr = [...(pr[0][0] ? [] : [pr[0]]), [radius,points[0][1]], [radius,points.at(-1)[1]], ...(pr.at(-1)[0] ? [] : [pr.at(-1)])];
      }
    }
  } else seg = seg_(seg);
  if (!fixed && Q <= 1 && crease < 180) { const R = max(...pr.map(p => p[0])); seg = min(seg, R < 0.01 ? 7 : R < 0.018 ? 9 : R < 0.03 ? 12 : 99); }
  const pos = [], nor = [], uv = [], idx = [], segs = [];
  for (let i = 0; i < pr.length - 1; i++) { const dx = pr[i + 1][0] - pr[i][0], dy = pr[i + 1][1] - pr[i][1], l = hypot(dx, dy) || 1e-9; segs.push([dy / l, -dx / l, l]); }
  const lim = cos(crease * PI / 180); let len = 0;
  const nAt = (i, own) => {
    const a = segs[i - 1], b = segs[i], o = own ? b : a, p = own ? a : b;
    if (!p || a[0] * b[0] + a[1] * b[1] < lim) return o;
    const x = a[0] * a[2] + b[0] * b[2], y = a[1] * a[2] + b[1] * b[2], l = hypot(x, y); return [x / l, y / l];
  };
  for (let i = 0; i < segs.length; i++) {
    const o = pos.length / 3;
    for (const [p, n, v] of [[pr[i], nAt(i, true), len], [pr[i + 1], nAt(i + 1, false), len + segs[i][2]]]) for (let j = 0; j <= seg; j++) {
      const a = start + arc * j / seg, c = cos(a), s = sin(a);
      pos.push(p[0] * c, p[1], -p[0] * s); nor.push(n[0] * c, n[1], -n[0] * s); uv.push(j / seg, v);
    }
    len += segs[i][2];
    for (let j = 0; j < seg; j++) {
      const a = o + j, b = a + seg + 1;
      if (pr[i][0] > 1e-6) idx.push(a, a + 1, b + 1);
      if (pr[i + 1][0] > 1e-6) idx.push(a, b + 1, b);
    }
  }
  return geom(pos, nor, uv, idx);
}
export const cyl = (r, h, b = 0.002, seg = 14) => lathe(compact() || r < 0.0125 && Q <= 1 ? [[0, 0], [r, 0], [r, h], [0, h]] : [[0, 0], [r - b, 0], [r, b], [r, h - b], [r - b, h], [0, h]], seg);
export const ball = (rx, ry = rx, rz = rx, seg = 12) => {
  if (compact()) seg = max(rx,ry,rz) > .032 ? 8 : 4;
  const p = []; for (let i = 0; i <= seg / 2; i++) { const a = -PI / 2 + PI * i / (seg / 2); p.push([max(0, cos(a)), sin(a)]); }
  return xf(lathe(p, seg, { crease: 180, fixed: true }), [0, 0, 0], [0, 0, 0], [rx, ry, rz]);
};

// fn(u,v) -> [x,y,z]; normals by finite difference so coarse grids still shade smoothly.
export function surf(fn, nu, nv, { uv = null, flip: fl = false, grid = null } = {}) {
  if (!grid) { nu = seg_(nu, 2); nv = seg_(nv, 2); }
  const pos = [], nor = [], uvs = [], idx = [], e = 1e-3;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = grid?.u ? grid.u[i] : i / nu, v = grid?.v ? grid.v[j] : j / nv, p = fn(u, v), a = fn(u - e, v), b = fn(u + e, v), c = fn(u, v - e), d = fn(u, v + e);
    // Some cloth profiles are only defined on [0,1]. Use a one-sided derivative at a singular rim.
    if (compact() && (i === 0 || i === nu || j === 0 || j === nv)) {
      for (const q of [a,b,c,d]) if (!q.every(Number.isFinite)) for (let k=0;k<3;k++) q[k]=p[k];
    }
    const x1 = b[0] - a[0], y1 = b[1] - a[1], z1 = b[2] - a[2], x2 = d[0] - c[0], y2 = d[1] - c[1], z2 = d[2] - c[2];
    let nx = y1 * z2 - z1 * y2, ny = z1 * x2 - x1 * z2, nz = x1 * y2 - y1 * x2; const l = (hypot(nx, ny, nz) || 1) * (fl ? -1 : 1);
    pos.push(...p); nor.push(nx / l, ny / l, nz / l); uvs.push(...(uv ? uv(u, v, p) : [u, v]));
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * (nu + 1) + i, b = a + nu + 1;
    if (fl) idx.push(a, b + 1, a + 1, a, b, b + 1); else idx.push(a, a + 1, b + 1, a, b + 1, b);
  }
  return geom(pos, nor, uvs, idx);
}

// Soft cushion/pillow: pinched corners, optional dent [x,z,radius,depth] and creases. Sits on y=0.
export function pillow(w, h, d, { nu = 16, nv = 12, pinch = 0.06, flat = 0.35, dent = null, crease = 0.006, seed = 1, sq = 4 } = {}) {
  nu = seg_(nu); nv = seg_(nv);
  const half = (top) => (u, v) => {
    u = u * 2 - 1; v = v * 2 - 1;
    const au = min(1, abs(u)), av = min(1, abs(v));
    const x = w / 2 * u * (1 - pinch * (1 - v * v) * au ** 3), z = d / 2 * v * (1 - pinch * 1.3 * (1 - u * u) * av ** 3);
    const T = ((1 - au ** sq) * (1 - av ** sq)) ** 0.52;
    const edge = smooth(0.35, 1, max(au, av)) * T;
    let y = h * (top ? flat + (1 - flat) * T : flat * (1 - T));
    if (top) {
      const an = Math.atan2(v, u);
      y += crease * edge * (ridge(an * 5 + seed * 3, 1.3) - 0.4) * 2.2 + crease * noise(x * 9 + seed * 5, z * 9) * T;
      if (dent) { const q = ((x - dent[0]) ** 2 + ((z - dent[1]) * 1.3) ** 2) / dent[2] ** 2; y -= dent[3] * Math.exp(-q * 1.4) * T; y += dent[3] * 0.22 * T * ridge(Math.atan2(z - dent[1], x - dent[0]) * 2.6 + seed, 0.5) * smooth(0.5, 1.4, q) * (1 - smooth(1.6, 5, q)); }
    }
    return [x, y, z];
  };
  const G = n => Array.from({ length: n + 1 }, (_, i) => { const t = i / n * 2 - 1; return (Math.sign(t) * (1 - (1 - abs(t)) ** 1.5) + 1) / 2 * 0.996 + 0.002; });
  const grid = { u: G(nu), v: G(nv) }, uv = (u, v, p) => [p[0], p[2]];
  return merge([surf(half(true), nu, nv, { flip: true, uv, grid }), surf(half(false), nu, 4, { uv, grid: { u: grid.u, v: [grid.v[0], 0.15, 0.5, 0.85, grid.v[nv]] } })]);
}
// Closed perimeter of the pillow above, for piping.
export function pillowSeam(w, h, d, { pinch = 0.06, flat = 0.35 } = {}, n = 8) {
  const o = [], f = (u, v) => [w / 2 * u * (1 - pinch * (1 - v * v) * abs(u) ** 3), h * flat, d / 2 * v * (1 - pinch * 1.3 * (1 - u * u) * abs(v) ** 3)];
  for (let i = 0; i < n; i++) o.push(f(-1 + 2 * i / n, -1)); for (let i = 0; i < n; i++) o.push(f(1, -1 + 2 * i / n));
  for (let i = 0; i < n; i++) o.push(f(1 - 2 * i / n, 1)); for (let i = 0; i <= n; i++) o.push(f(-1, 1 - 2 * i / n));
  return o;
}

// Flat quad facing +z mapped to an atlas region [u0,v0,u1,v1].
export function quad(w, h, R = [0, 0, 1, 1]) {
  const x = w / 2, y = h / 2;
  return geom([-x, -y, 0, x, -y, 0, x, y, 0, -x, y, 0], [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], [R[0], R[1], R[2], R[1], R[2], R[3], R[0], R[3]], [0, 1, 2, 0, 2, 3]);
}
// Label wrapped on a cylinder, centred on +z.
export function wrap(r, h, arc, R, seg = 8) {
  return surf((u, v) => { const a = (u - 0.5) * arc; return [sin(a) * r, (v - 0.5) * h, cos(a) * r]; }, seg, 1, { uv: (u, v) => [lerp(R[0], R[2], u), lerp(R[1], R[3], v)] });
}

const _q = new THREE.Quaternion(), _e = new THREE.Euler();
export const mtx = (p, r, s) => { p ||= [0, 0, 0]; r ||= [0, 0, 0]; s ||= [1, 1, 1]; return new THREE.Matrix4().compose(new THREE.Vector3(...p), _q.setFromEuler(_e.set(...r)), new THREE.Vector3(...(Array.isArray(s) ? s : [s, s, s]))); };
export function apply(g, m) { g.applyMatrix4(m); return m.determinant() < 0 ? flip(g) : g; }
export const xf = (g, p, r, s) => apply(g, mtx(p, r, s));

// fn(x,y,z,nx,ny,nz) -> brightness multiplier baked into vertex colour (cheap AO).
export function shade(g, fn) {
  const p = g.attributes.position.array, n = g.attributes.normal.array, k = new Float32Array(p.length / 3);
  for (let i = 0; i < k.length; i++) k[i] = fn(p[i * 3], p[i * 3 + 1], p[i * 3 + 2], n[i * 3], n[i * 3 + 1], n[i * 3 + 2]);
  g.setAttribute('k', new THREE.BufferAttribute(k, 1)); return g;
}
export function merge(list) {
  let nv = 0, ni = 0; for (const g of list) { nv += g.attributes.position.count; ni += g.index.count; }
  const names = Object.keys(list[0].attributes), out = new THREE.BufferGeometry(), ix = new (nv > 65535 ? Uint32Array : Uint16Array)(ni);
  for (const nm of names) { const z = list[0].attributes[nm].itemSize, a = new Float32Array(nv * z); let o = 0; for (const g of list) { a.set(g.attributes[nm].array, o); o += g.attributes[nm].array.length; } out.setAttribute(nm, new THREE.BufferAttribute(a, z)); }
  let o = 0, b = 0; for (const g of list) { const q = g.index.array; for (let i = 0; i < q.length; i++) ix[o + i] = q[i] + b; o += q.length; b += g.attributes.position.count; }
  out.setIndex(new THREE.BufferAttribute(ix, 1)); return out;
}

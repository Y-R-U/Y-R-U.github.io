#!/usr/bin/env node
/**
 * Food field checks, in a node VM (no browser):
 *   - ambient count and the radial "U" (centre > edge band > middle)
 *   - an eaten-out ring refills itself, not the rest of the arena
 *   - death pellets never count toward (or suppress) ambient food
 *   - the FoodGrid finds exactly what a brute-force scan finds
 *
 *   node gms/pwa/snake/tools/foodgate.mjs [snakeDir]
 */
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const DIR = process.argv[2] || resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ctx = { console, performance, Math };
vm.createContext(ctx);
for (const f of ['config', 'utils', 'world', 'collision']) vm.runInContext(readFileSync(`${DIR}/js/${f}.js`, 'utf8'), ctx, { filename: f });
vm.runInContext('globalThis.CONFIG = CONFIG; globalThis.World = World; globalThis.FoodGrid = FoodGrid;', ctx);
const { CONFIG, World, FoodGrid } = ctx;

let fails = 0;
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fails++; };

let seed = 3;
ctx.Math.random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

const w = new World();
const ambient = () => w.food.filter(f => !f.isDeath && !f.isBoost);
check(Math.abs(ambient().length - CONFIG.FOOD_COUNT) <= w.ringTarget.length, `ambient ${ambient().length} ≈ FOOD_COUNT ${CONFIG.FOOD_COUNT}`);

const R = CONFIG.WORLD_RADIUS;
const band = (a, b) => {
    let n = 0;
    for (const f of ambient()) { const r = Math.hypot(f.x, f.y) / R; if (r >= a && r < b) n++; }
    return n / (Math.PI * R * R * (b * b - a * a));
};
const centre = band(0, 0.15), mid = band(0.5, 0.65), edge = band(0.82, 0.96);
check(centre > edge * 1.3, `centre density ${(centre * 1e6).toFixed(1)} > edge ${(edge * 1e6).toFixed(1)} (per Mpx²)`);
check(edge > mid * 2, `edge density > 2x middle ${(mid * 1e6).toFixed(1)}`);
check(ambient().every(f => f.value === CONFIG.FOOD_VALUE), 'every ambient pellet carries FOOD_VALUE exactly');

const K = 5;
const before = w.ringCount.slice();
for (let i = w.food.length - 1; i >= 0; i--) if (w.food[i].ring === K) w.removeFood(i);
check(w.ringCount[K] === 0, `ring ${K} eaten out`);
for (let i = 0; i < 20; i++) w.replenish();
check(w.ringCount[K] === w.ringTarget[K], `ring ${K} refilled to ${w.ringTarget[K]} (got ${w.ringCount[K]})`);
let others = true;
for (let k = 0; k < before.length; k++) if (k !== K && w.ringCount[k] !== before[k]) others = false;
check(others, 'no other ring overfilled by the refill');
const inK = w.food.filter(f => f.ring === K).every(f => {
    const r = Math.hypot(f.x, f.y) / w.ringOuter * w.ringTarget.length;
    return r >= K - 1e-9 && r < K + 1 + 1e-9;
});
check(inK, `refilled pellets sit inside ring ${K}`);

const n0 = ambient().length;
w.addDeathPellets(Array.from({ length: 200 }, (_, i) => ({ x: i, y: i, radius: 6, value: 3, color: '#ff0000' })));
for (let i = w.food.length - 1; i >= 0; i--) if (!w.food[i].isDeath && w.food[i].ring === 0) w.removeFood(i);
for (let i = 0; i < 20; i++) w.replenish();
check(ambient().length === n0, `death pellets do not suppress ambient top-up (${ambient().length} vs ${n0})`);
check(w.food.filter(f => f.isDeath).every(f => f.ring === -1), 'death pellets carry no ring');

const counts = w.ringCount.slice();
for (const f of w.food) delete f.ring;          // a follower's rows carry no ring
w.recountRings();
// Positions are rounded to whole pixels, so a pellet on a ring boundary may
// be counted in its neighbour: totals must match, each ring within a couple.
const sum = a => a.reduce((x, y) => x + y, 0);
check(sum([...counts]) === sum([...w.ringCount]) && counts.every((c, k) => Math.abs(c - w.ringCount[k]) <= 3)
    && w.food.filter(f => f.isDeath).every(f => f.ring === -1),
    'recountRings (host handoff) rebuilds the ring counts');

const g = new FoodGrid(120, R + 400);
const pts = [];
for (let i = 0; i < 5000; i++) pts.push({ x: (Math.random() - 0.5) * 2 * (R + 600), y: (Math.random() - 0.5) * 2 * (R + 600) });
g.build(pts);
let gridOk = true;
for (let q = 0; q < 300; q++) {
    const x = (Math.random() - 0.5) * 2 * R, y = (Math.random() - 0.5) * 2 * R, rad = 20 + Math.random() * 700;
    const want = new Set();
    pts.forEach((p, i) => { if (Math.hypot(p.x - x, p.y - y) <= rad) want.add(i); });
    const got = new Set();
    g.forEachNear(x, y, rad, i => { if (Math.hypot(pts[i].x - x, pts[i].y - y) <= rad) got.add(i); return false; });
    if (got.size !== want.size || [...want].some(i => !got.has(i))) { gridOk = false; break; }
}
check(gridOk, 'FoodGrid.forEachNear matches brute force (300 queries, incl. pellets past the edge)');

console.log(fails ? `${fails} FAILED` : 'all passed');
process.exit(fails ? 1 : 0);

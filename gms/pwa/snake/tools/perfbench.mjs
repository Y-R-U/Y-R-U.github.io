#!/usr/bin/env node
/**
 * Frame-cost bench: a late-game arena (big snakes, a full field of pellets),
 * then _update() and _render() timed separately, in real GPU-backed Chrome.
 *
 *   node gms/pwa/snake/tools/perfbench.mjs [rootDir ...]
 *
 * Each root is a directory served as the site root (default: this repo), so a
 * baseline copy can be compared with the working tree in the same run.
 */
import { spawn, execFileSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const roots = process.argv.slice(2).length ? process.argv.slice(2) : [resolve(HERE, '../../../..')];
const CDP = 9262;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const procs = [];
process.on('exit', () => {
    for (const p of procs) try { p.kill(); } catch (e) {}
    try { execFileSync(process.env.HOME + '/.claude/bin/cdp', ['stop', String(CDP)], { stdio: 'ignore' }); } catch (e) {}
});
// A killed bench must not leave its http.server behind: the next run's
// "baseline" port would quietly serve the wrong tree.
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => process.exit(1));

roots.forEach((root, i) => procs.push(spawn('python3', ['-m', 'http.server', String(8870 + i), '--bind', '127.0.0.1'], { cwd: root, stdio: 'ignore' })));
execFileSync(process.env.HOME + '/.claude/bin/cdp', ['start', '--port', String(CDP), '--idle', '120', '--max', '600', '--', '--use-angle=metal'], { stdio: 'ignore' });
await sleep(900);

const v = await (await fetch(`http://127.0.0.1:${CDP}/json/version`)).json();
const ws = new WebSocket(v.webSocketDebuggerUrl);
await new Promise(r => ws.addEventListener('open', r, { once: true }));
let id = 0;
const W = new Map();
ws.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && W.has(m.id)) { W.get(m.id)(m); W.delete(m.id); } });
const send = (method, params = {}, sessionId) => new Promise(r => { const i = ++id; W.set(i, r); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });

// Three scenes, all seeded:
//   early  — a fresh run parked in the arena centre (the densest food) at level-1 zoom
//   late   — the player at 4,000 mass in the centre, every bot (300–3,000) crowded
//            on screen and 1,600 death pellets around them: the worst case
//   edge   — the same player at 4,000 mass out by the wall, bots left where they
//            spawned, so the edge food band and the wall are both on screen
const SETUP = scene => `(() => {
    let seed = 7;
    Math.random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    game._startGame();
    const P = game.player;
    const scene = ${JSON.stringify(scene)};
    P.x = scene === 'edge' ? CONFIG.WORLD_RADIUS * 0.85 : 0; P.y = 0;
    if (scene !== 'early') {
        P.setMass ? P.setMass(4000) : (P.mass = 4000, P._recomputeSize());
    }
    P._initBody();
    for (const s of game.snakes) {
        if (s === P || scene === 'early') continue;
        const m = 300 + Math.random() * 2700;
        s.mass = m; s._recomputeSize();
        if (scene === 'late') { s.x = P.x + (Math.random() - 0.5) * 2400; s.y = P.y + (Math.random() - 0.5) * 1600; }
        s._initBody();
    }
    if (scene === 'late') {
        const pellets = [];
        for (let i = 0; i < 1600; i++) pellets.push({ x: P.x + (Math.random() - 0.5) * 3000, y: P.y + (Math.random() - 0.5) * 2000, color: game.snakes[i % game.snakes.length].skin.colors[0], radius: 6 + Math.random() * 10, value: 5 });
        game.world.addDeathPellets(pellets);
    }
    game.camera.zoom = game.camera.targetZoom = P.levelZoom;
    game.camera.x = P.x; game.camera.y = P.y;
    window.__benchCam = { x: P.x, y: P.y };
    P.isInvulnerable = () => true;
    game.paused = true;
    const b = game.camera.getViewBounds();
    let onScreen = 0;
    for (const f of game.world.food) if (f.x > b.left && f.x < b.right && f.y > b.top && f.y < b.bottom) onScreen++;
    return { snakes: game.snakes.length, food: game.world.food.length, onScreen, zoom: game.camera.zoom };
})()`;

const MEASURE = `(() => {
    const N = 240;
    const t = (fn) => { const a = performance.now(); for (let i = 0; i < N; i++) fn(); return (performance.now() - a) / N; };
    // Warm up both paths before timing.
    for (let i = 0; i < 30; i++) { game._update(16.7, performance.now()); game._render(); }
    const upd = t(() => game._update(16.7, performance.now()));
    // The update loop carries the player ~1,000px; put the camera back on the
    // scene so every run draws the same field.
    game.camera.x = __benchCam.x; game.camera.y = __benchCam.y; game.camera._boundsDirty = true;
    const ren = t(() => { game._render(); game.renderer.ctx.getImageData(0, 0, 1, 1); });
    const r = game.renderer, c = game.camera;
    const flush = () => r.ctx.getImageData(0, 0, 1, 1);
    const food = t(() => { r.drawFood(game.world.food, c); flush(); });
    const snakes = t(() => { for (const s of game.snakes) r.drawSnake(s, c, s === game.player); flush(); });
    const hud = t(() => { r.drawHUD(game.player, game.snakes, 1000); r.drawMinimap(game.player, game.snakes, c); flush(); });
    const grid = t(() => { r.clear(); r.drawGrid(c); r.drawBoundary(c); flush(); });
    const clr = t(() => { r.clear(); flush(); });
    const gr = t(() => { r.drawGrid(c); flush(); });
    const bd = t(() => { r.drawBoundary(c); flush(); });
    const rest = t(() => { r.drawPowerups(game.world.powerups, c); r.drawParticles(game.particles, c); r.drawBoundaryWarning(game.player); r.drawJoystick(game.input.getJoystickData()); flush(); });
    const nothing = t(() => { flush(); });
    return { update: +upd.toFixed(3), render: +ren.toFixed(3), food: +food.toFixed(2), snakes: +snakes.toFixed(2), hud: +hud.toFixed(2), grid: +grid.toFixed(2), clr: +clr.toFixed(2), gr: +gr.toFixed(2), bd: +bd.toFixed(2), rest: +rest.toFixed(2), nothing: +nothing.toFixed(2) };
})()`;

const SCENES = (process.env.SCENES || 'early,late,edge').split(',');
for (const scene of SCENES) for (let i = 0; i < roots.length; i++) {
    for (const vp of [{ w: 1280, h: 800, dpr: 2, label: 'laptop 2x' }, { w: 400, h: 860, dpr: 3, label: 'phone 3x' }]) {
        const { targetId } = (await send('Target.createTarget', { url: 'about:blank' })).result;
        const { sessionId } = (await send('Target.attachToTarget', { targetId, flatten: true })).result;
        await send('Network.enable', {}, sessionId);
        await send('Network.setCacheDisabled', { cacheDisabled: true }, sessionId);
        await send('Emulation.setDeviceMetricsOverride', { width: vp.w, height: vp.h, deviceScaleFactor: vp.dpr, mobile: vp.dpr > 2 }, sessionId);
        await send('Page.navigate', { url: `http://127.0.0.1:${8870 + i}/gms/pwa/snake/?test` }, sessionId);
        await sleep(1500);
        const ev = async expr => (await send('Runtime.evaluate', { expression: expr, returnByValue: true }, sessionId)).result.result.value;
        let info;
        const runs = [];
        for (let k = 0; k < 3; k++) { info = await ev(SETUP(scene)); runs.push(await ev(MEASURE)); }
        const best = key => Math.min(...runs.map(r => r[key])).toFixed(2);
        console.log(`${scene.padEnd(5)} ${roots[i]}  ${vp.label}  snakes ${info.snakes} food ${info.food} (${info.onScreen} on screen)  update ${best('update')}ms  render ${best('render')}ms  [food ${best('food')} snakes ${best('snakes')} hud ${best('hud')} bg ${best('grid')} = clear ${best('clr')} grid ${best('gr')} edge ${best('bd')}; rest ${best('rest')}; readback ${best('nothing')}]`);
        await send('Target.closeTarget', { targetId });
    }
}
process.exit(0);

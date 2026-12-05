/**
 * Canvas renderer - draws everything
 */
const POWERUP_LIST = Object.values(CONFIG.POWERUP_TYPES);
class Renderer {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.width = 0;
        this.height = 0;
        this.resize();

        this._resizeHandler = () => this.resize();
        window.addEventListener('resize', this._resizeHandler);
        window.addEventListener('orientationchange', this._resizeHandler);
        if (window.visualViewport) window.visualViewport.addEventListener('resize', this._resizeHandler);

        // The one that actually catches everything: the canvas fills the
        // viewport by CSS, so if its box changes for any reason we hear about
        // it — including the cases where mobile browsers never fire `resize`.
        if (window.ResizeObserver) {
            this._ro = new ResizeObserver(() => this.resize());
            this._ro.observe(this.canvas);
        }
    }

    /**
     * Size the backing store to the canvas ELEMENT, never to window.innerWidth.
     *
     * Those two disagree the moment the visual viewport does — the on-screen
     * keyboard opening on the name field, the URL bar collapsing — and iOS in
     * particular does not reliably fire `resize` when the keyboard goes away.
     * That left the game drawing into a slice of the screen with stale pixels
     * around it until the page was reloaded.
     */
    resize() {
        const rect = this.canvas.getBoundingClientRect();
        const w = Math.round(rect.width) || window.innerWidth;
        const h = Math.round(rect.height) || window.innerHeight;
        if (!w || !h) return;                          // laid out at zero; try again later
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        if (this.width === w && this.height === h && this._dpr === dpr) return;

        this._dpr = dpr;
        this.canvas.width = Math.round(w * dpr);
        this.canvas.height = Math.round(h * dpr);
        this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);   // canvas.width already reset it; be explicit
        this.width = w;
        this.height = h;
    }

    /**
     * How much room the br8t account avatar is taking in the top-right corner,
     * in CSS pixels. Zero when the account layer is not loaded. Polled rather
     * than read every frame — getComputedStyle is far too expensive for that,
     * and the value only changes when the avatar mounts.
     */
    _accountSpace() {
        const now = performance.now();
        if (this._accountSpaceAt === undefined || now - this._accountSpaceAt > 500) {
            this._accountSpaceAt = now;
            const v = getComputedStyle(document.documentElement)
                .getPropertyValue('--br8t-account-space');
            this._accountSpaceVal = parseFloat(v) || 0;
        }
        return this._accountSpaceVal;
    }

    /** Draw a rounded rect (polyfill for older browsers) */
    _roundRect(x, y, w, h, r) {
        const ctx = this.ctx;
        if (ctx.roundRect) {
            ctx.beginPath();
            ctx.roundRect(x, y, w, h, r);
        } else {
            ctx.beginPath();
            ctx.moveTo(x + r, y);
            ctx.lineTo(x + w - r, y);
            ctx.arcTo(x + w, y, x + w, y + r, r);
            ctx.lineTo(x + w, y + h - r);
            ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
            ctx.lineTo(x + r, y + h);
            ctx.arcTo(x, y + h, x, y + h - r, r);
            ctx.lineTo(x, y + r);
            ctx.arcTo(x, y, x + r, y, r);
            ctx.closePath();
        }
    }

    /** Clear the entire canvas */
    clear() {
        this.ctx.fillStyle = CONFIG.BG_COLOR;
        this.ctx.fillRect(0, 0, this.width, this.height);
    }

    /** Draw the background grid */
    drawGrid(camera) {
        const ctx = this.ctx;
        const bounds = camera.getViewBounds();
        // Zoomed far out the hairlines crowd into a haze that costs a lot to
        // stroke; every other line still reads as a grid.
        let gridSize = CONFIG.GRID_SIZE;
        while (gridSize * camera.zoom < 24) gridSize *= 2;

        ctx.strokeStyle = CONFIG.GRID_COLOR;
        ctx.lineWidth = 1;
        ctx.beginPath();

        const startX = Math.floor(bounds.left / gridSize) * gridSize;
        const startY = Math.floor(bounds.top / gridSize) * gridSize;

        for (let x = startX; x <= bounds.right; x += gridSize) {
            const s = camera.worldToScreen(x, bounds.top);
            const e = camera.worldToScreen(x, bounds.bottom);
            ctx.moveTo(s.x, s.y);
            ctx.lineTo(e.x, e.y);
        }
        for (let y = startY; y <= bounds.bottom; y += gridSize) {
            const s = camera.worldToScreen(bounds.left, y);
            const e = camera.worldToScreen(bounds.right, y);
            ctx.moveTo(s.x, s.y);
            ctx.lineTo(e.x, e.y);
        }
        ctx.stroke();
    }

    /**
     * Draw the world boundary — only when it is actually on screen. It used to
     * fill a radial gradient across the whole 8,000px world circle every frame,
     * which was the single most expensive thing the renderer did (13ms on a
     * phone, 31ms on a 2x laptop) and almost always invisible.
     */
    drawBoundary(camera) {
        const b = camera.getViewBounds();
        const R = CONFIG.WORLD_RADIUS;
        const fx = Math.max(Math.abs(b.left), Math.abs(b.right));
        const fy = Math.max(Math.abs(b.top), Math.abs(b.bottom));
        if (fx * fx + fy * fy < (R - CONFIG.BOUNDARY_WARNING) * (R - CONFIG.BOUNDARY_WARNING)) return;

        const ctx = this.ctx;
        const center = camera.worldToScreen(0, 0);
        const radius = R * camera.zoom;
        const band = CONFIG.BOUNDARY_WARNING * camera.zoom;

        // Warning glow: a ring stroked with the gradient, rather than a filled
        // disc, so only the band itself is ever rasterised.
        const inner = radius - band;
        if (inner > 0) {
            const gradient = ctx.createRadialGradient(center.x, center.y, inner, center.x, center.y, radius);
            gradient.addColorStop(0, 'rgba(255,50,50,0)');
            gradient.addColorStop(1, 'rgba(255,50,50,0.15)');
            ctx.beginPath();
            ctx.arc(center.x, center.y, radius - band / 2, 0, Math.PI * 2);
            ctx.strokeStyle = gradient;
            ctx.lineWidth = band;
            ctx.stroke();
        }

        ctx.beginPath();
        ctx.arc(center.x, center.y, radius, 0, Math.PI * 2);
        ctx.strokeStyle = CONFIG.BOUNDARY_COLOR;
        ctx.lineWidth = 4 * camera.zoom;
        ctx.stroke();
    }

    /** Small integer id per pellet colour, so a frame's pellets can be grouped by it. */
    _colourId(color) {
        let id = this._colourIds.get(color);
        if (id === undefined) {
            id = this._colours.length;
            this._colourIds.set(color, id);
            this._colours.push(color);
            this._glows.push(Utils.hexToRgba(color, 0.15));
        }
        return id;
    }

    /**
     * Draw all food pellets, culled to the view (with a margin for the glow).
     *
     * Visible pellets are counting-sorted by colour first and drawn a colour at
     * a time, so fillStyle is set twice per colour rather than per pellet
     * (it parses the string every time). Pellets at or under
     * FOOD_LOD_PX on screen are two fillRects in a cross instead of an arc,
     * which reads as the same dot. Pre-rendered sprites were tried: drawImage
     * measured 25µs+ a pellet in GPU Chrome against ~2µs for an arc.
     */
    drawFood(food, camera) {
        const ctx = this.ctx;
        const bounds = camera.getViewBounds();
        const zoom = camera.zoom;
        const ox = this.width / 2 - camera.x * zoom + camera.shakeX;
        const oy = this.height / 2 - camera.y * zoom + camera.shakeY;
        const m = 40;
        const L = bounds.left - m, Rt = bounds.right + m, T = bounds.top - m, B = bounds.bottom + m;
        const lod = CONFIG.FOOD_LOD_PX;

        if (!this._colourIds) {
            this._colourIds = new Map();
            this._colours = [];
            this._glows = [];
            this._fvis = new Int32Array(4096);
            this._forder = new Int32Array(4096);
            this._fcount = new Int32Array(257);
        }
        if (this._colours.length > 900) { this._colourIds.clear(); this._colours.length = 0; this._glows.length = 0; }
        if (this._fvis.length < food.length) {
            this._fvis = new Int32Array(food.length * 2);
            this._forder = new Int32Array(food.length * 2);
        }
        const vis = this._fvis, order = this._forder;
        let nv = 0;
        for (let i = 0; i < food.length; i++) {
            const f = food[i];
            const fx = f.x, fy = f.y;
            if (fx < L || fx > Rt || fy < T || fy > B) continue;
            if (f._ci === undefined || this._colours[f._ci] !== f.color) f._ci = this._colourId(f.color);
            vis[nv++] = i;
        }
        const nc = this._colours.length;
        if (this._fcount.length < nc + 1) this._fcount = new Int32Array(nc * 2 + 1);
        const count = this._fcount;
        count.fill(0, 0, nc + 1);
        for (let k = 0; k < nv; k++) count[food[vis[k]]._ci + 1]++;
        for (let c = 0; c < nc; c++) count[c + 1] += count[c];
        for (let k = 0; k < nv; k++) { const i = vis[k]; order[count[food[i]._ci]++] = i; }

        // count[c] is now the END of colour c's run in `order`.
        let start = 0;
        for (let c = 0; c < nc; c++) {
            const end = count[c];
            if (end === start) continue;
            ctx.fillStyle = this._glows[c];
            for (let k = start; k < end; k++) {
                const f = food[order[k]];
                const r = f.radius * zoom;
                if (r <= 2 || r <= lod) continue;
                ctx.beginPath();
                ctx.arc(f.x * zoom + ox, f.y * zoom + oy, r * 2, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.fillStyle = this._colours[c];
            for (let k = start; k < end; k++) {
                const f = food[order[k]];
                const sx = f.x * zoom + ox, sy = f.y * zoom + oy;
                const r = f.radius * zoom;
                const rc = r > 1.5 ? r : 1.5;
                if (r <= lod) {
                    const w = rc * 1.2;
                    ctx.fillRect(sx - rc, sy - w / 2, rc * 2, w);
                    ctx.fillRect(sx - w / 2, sy - rc, w, rc * 2);
                } else {
                    ctx.beginPath();
                    ctx.arc(sx, sy, rc, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
            start = end;
        }
    }

    /** Draw power-ups */
    drawPowerups(powerups, camera) {
        const ctx = this.ctx;
        const now = performance.now();

        for (const pu of powerups) {
            if (!camera.isVisible(pu.x, pu.y, 30)) continue;

            const s = camera.worldToScreen(pu.x, pu.y);
            const r = pu.radius * camera.zoom;
            const pulse = 1 + Math.sin(now / 300 + pu.pulsePhase) * 0.2;
            const pr = r * pulse;

            // Outer glow
            const gradient = ctx.createRadialGradient(s.x, s.y, pr * 0.5, s.x, s.y, pr * 2.5);
            gradient.addColorStop(0, Utils.hexToRgba(pu.type.color, 0.4));
            gradient.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.beginPath();
            ctx.arc(s.x, s.y, pr * 2.5, 0, Math.PI * 2);
            ctx.fillStyle = gradient;
            ctx.fill();

            // Core circle
            ctx.beginPath();
            ctx.arc(s.x, s.y, pr, 0, Math.PI * 2);
            ctx.fillStyle = pu.type.color;
            ctx.fill();
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 2 * camera.zoom;
            ctx.stroke();

            // Icon text
            ctx.fillStyle = '#fff';
            ctx.font = `bold ${Math.round(12 * camera.zoom)}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(pu.type.icon, s.x, s.y);
        }
    }

    /**
     * Draw a snake.
     *
     * The dark border is one continuous stroked polyline rather than a second
     * full pass of circles. That is both cheaper and better looking — the old
     * two-pass version needed every outline drawn before every fill to avoid
     * dark rings between segments, which meant touching each segment twice.
     * Sub-paths are broken whenever a run of segments goes off screen, otherwise
     * the stroke would draw a line straight across the view.
     */
    drawSnake(snake, camera, isPlayer) {
        if (!snake.alive) return;
        const ctx = this.ctx;
        const bounds = camera.getViewBounds();
        const zoom = camera.zoom;
        const ox = this.width / 2 - camera.x * zoom + camera.shakeX;
        const oy = this.height / 2 - camera.y * zoom + camera.shakeY;
        const n = snake.segCount;
        const segX = snake.segX, segY = snake.segY;

        const pad = snake.bodyRadius + 20;
        const left = bounds.left - pad, right = bounds.right + pad;
        const top = bounds.top - pad, bottom = bounds.bottom + pad;
        const screenR = snake.bodyRadius * zoom;

        // Border pass: one path, drawn tail to head.
        if (screenR >= CONFIG.RENDER_OUTLINE_MIN_RADIUS) {
            ctx.beginPath();
            let pen = false;
            for (let i = n - 1; i >= 0; i--) {
                const wx = segX[i], wy = segY[i];
                if (wx < left || wx > right || wy < top || wy > bottom) { pen = false; continue; }
                const sx = wx * zoom + ox, sy = wy * zoom + oy;
                if (pen) ctx.lineTo(sx, sy);
                else { ctx.moveTo(sx, sy); pen = true; }
            }
            ctx.strokeStyle = 'rgba(0,0,0,0.35)';
            ctx.lineWidth = (snake.bodyRadius + 1.5) * 2 * zoom;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.stroke();
        }

        // Body fill: tail to head so the head sits on top.
        for (let i = n - 1; i >= 1; i--) {
            const wx = segX[i], wy = segY[i];
            if (wx < left || wx > right || wy < top || wy > bottom) continue;

            const sx = wx * zoom + ox, sy = wy * zoom + oy;
            const r = snake.getRadiusAt(i) * zoom;

            ctx.beginPath();
            ctx.arc(sx, sy, r, 0, Math.PI * 2);
            ctx.fillStyle = snake.getColorAt(i);
            ctx.fill();
        }

        // Draw head
        const hs = { x: snake.x * zoom + ox, y: snake.y * zoom + oy };
        const hr = snake.getRadiusAt(0) * zoom;
        const headColor = snake.getColorAt(0);

        // Head glow for player
        if (isPlayer) {
            ctx.beginPath();
            ctx.arc(hs.x, hs.y, hr * 1.8, 0, Math.PI * 2);
            ctx.fillStyle = Utils.hexToRgba(headColor, 0.15);
            ctx.fill();
        }

        // Head outline
        ctx.beginPath();
        ctx.arc(hs.x, hs.y, hr + 1, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.fill();

        // Head circle
        ctx.beginPath();
        ctx.arc(hs.x, hs.y, hr, 0, Math.PI * 2);
        ctx.fillStyle = headColor;
        ctx.fill();

        // Eyes
        const eyeAngle = snake.eyeAngle;
        const eyeOffset = hr * 0.45;
        const eyeR = hr * 0.35;
        const pupilR = hr * 0.18;

        for (let side = -1; side <= 1; side += 2) {
            const ex = hs.x + Math.cos(eyeAngle + side * 0.5) * eyeOffset;
            const ey = hs.y + Math.sin(eyeAngle + side * 0.5) * eyeOffset;

            // White of eye
            ctx.beginPath();
            ctx.arc(ex, ey, eyeR, 0, Math.PI * 2);
            ctx.fillStyle = '#fff';
            ctx.fill();

            // Pupil (positioned toward look direction)
            const px = ex + Math.cos(eyeAngle) * pupilR * 0.4;
            const py = ey + Math.sin(eyeAngle) * pupilR * 0.4;
            ctx.beginPath();
            ctx.arc(px, py, pupilR, 0, Math.PI * 2);
            ctx.fillStyle = '#111';
            ctx.fill();
        }

        // Name tag (only if reasonably zoomed)
        if (camera.zoom > CONFIG.NAME_TAG_MIN_ZOOM) {
            ctx.fillStyle = isPlayer ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.7)';
            ctx.font = `bold ${Math.round(11 * camera.zoom)}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'bottom';
            ctx.fillText(snake.name, hs.x, hs.y - hr - 6 * camera.zoom);

            // Mass display
            ctx.fillStyle = 'rgba(255,255,255,0.5)';
            ctx.font = `${Math.round(9 * camera.zoom)}px sans-serif`;
            ctx.fillText(Utils.formatNumber(snake.mass), hs.x, hs.y - hr - 18 * camera.zoom);
        }

        // Active powerup indicators (a plain loop: this runs for every snake, every frame)
        let idx = 0;
        const now = performance.now();
        for (const config of POWERUP_LIST) {
            const until = snake.powerups[config.id];
            if (!until || until <= now) continue;
            ctx.fillStyle = config.color;
            ctx.font = `bold ${Math.round(10 * camera.zoom)}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.fillText(`${config.icon} ${((until - now) / 1000).toFixed(0)}s`,
                hs.x, hs.y + hr + (14 + idx * 14) * camera.zoom);
            idx++;
        }
    }

    /** Draw particles */
    drawParticles(particles, camera) {
        const ctx = this.ctx;
        for (const p of particles.particles) {
            if (!camera.isVisible(p.x, p.y, 10)) continue;
            const s = camera.worldToScreen(p.x, p.y);
            const r = p.radius * camera.zoom;

            ctx.globalAlpha = p.alpha;
            ctx.beginPath();
            ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
            ctx.fillStyle = p.color;
            ctx.fill();
        }
        ctx.globalAlpha = 1;
    }

    /** Draw HUD overlay */
    drawHUD(playerSnake, allSnakes, gameTime) {
        const ctx = this.ctx;

        // Score - top center. On a narrow screen the account avatar's callout
        // reaches the middle, so the centre column drops below it too.
        const top = this.width < 600 ? this._accountSpace() : 0;
        if (playerSnake && playerSnake.alive) {
            ctx.fillStyle = '#fff';
            ctx.font = 'bold 24px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'top';
            ctx.fillText(Utils.formatNumber(playerSnake.mass), this.width / 2, 16 + top);

            ctx.fillStyle = 'rgba(255,255,255,0.5)';
            ctx.font = '12px sans-serif';
            ctx.fillText('MASS', this.width / 2, 44 + top);

            // Below the pause button, which owns the top-left corner.
            ctx.fillStyle = 'rgba(255,215,0,0.75)';
            ctx.font = 'bold 12px sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText('LV ' + playerSnake.level, 16, 66);
            ctx.textAlign = 'center';

            this._drawGoal(playerSnake.mass, top);
        }

        // Leaderboard - top right. Re-ranked four times a second, not every frame.
        const tnow = performance.now();
        if (!this._lb || tnow - this._lbAt > 250 || this._lbFor !== allSnakes) {
            this._lb = allSnakes.filter(s => s.alive).sort((a, b) => b.mass - a.mass);
            this._lbAt = tnow;
            this._lbFor = allSnakes;
        }
        const sorted = this._lb.filter(s => s.alive);
        const top10 = sorted.slice(0, 10);

        // The account avatar publishes its top-right footprint as a CSS var; drop
        // the leaderboard below it rather than squeezing it into the mass counter.
        const lbX = this.width - 12;
        const lbY = 16 + this._accountSpace();
        const lbW = 140;

        // Find player rank
        let playerRank = -1;
        if (playerSnake && playerSnake.alive) {
            playerRank = sorted.findIndex(s => s.isPlayer) + 1;
        }
        const showPlayerRank = playerRank > 10;
        const lbRows = top10.length + (showPlayerRank ? 1 : 0);

        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        this._roundRect(lbX - lbW, lbY, lbW, 22 + lbRows * 18, 6);
        ctx.fill();

        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'top';
        ctx.fillText('LEADERBOARD', lbX - 8, lbY + 4);

        top10.forEach((s, i) => {
            const y = lbY + 22 + i * 18;
            const isP = s.isPlayer;
            ctx.fillStyle = isP ? '#ffcc00' : 'rgba(255,255,255,0.6)';
            ctx.font = isP ? 'bold 10px sans-serif' : '10px sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText(`${i + 1}. ${s.name}`, lbX - lbW + 8, y);
            ctx.textAlign = 'right';
            ctx.fillText(Utils.formatNumber(s.mass), lbX - 8, y);
        });

        // Show player rank if not in top 10
        if (showPlayerRank && playerSnake) {
            const y = lbY + 22 + top10.length * 18;
            ctx.fillStyle = '#ffcc00';
            ctx.font = 'bold 10px sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText(`${playerRank}. ${playerSnake.name}`, lbX - lbW + 8, y);
            ctx.textAlign = 'right';
            ctx.fillText(Utils.formatNumber(playerSnake.mass), lbX - 8, y);
        }

        // Kill count - below the score and goal bar
        if (playerSnake && playerSnake.alive && playerSnake.kills > 0) {
            const y = (playerSnake.mass / CONFIG.WIN_MASS >= 0.1 ? 82 : 60) + top;
            ctx.fillStyle = '#ff4444';
            ctx.font = 'bold 14px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'top';
            ctx.fillText(`${playerSnake.kills} kill${playerSnake.kills > 1 ? 's' : ''}`, this.width / 2, y);
        }
    }

    /**
     * Progress toward the 10,000 win. Hidden early on — nobody needs a progress
     * bar at 40 mass — and it turns gold as it fills.
     */
    _drawGoal(mass, top) {
        const goal = CONFIG.WIN_MASS;
        const frac = Utils.clamp(mass / goal, 0, 1);
        if (frac < 0.1) return;

        const ctx = this.ctx;
        const w = Math.min(180, this.width * 0.45);
        const h = 5;
        const x = (this.width - w) / 2;
        const y = 62 + top;

        ctx.fillStyle = 'rgba(255,255,255,0.14)';
        this._roundRect(x, y, w, h, h / 2);
        ctx.fill();

        ctx.fillStyle = frac >= 1 ? '#ffd700' : (frac > 0.75 ? '#ffcc00' : '#4CAF50');
        this._roundRect(x, y, Math.max(h, w * frac), h, h / 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.font = '9px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(`${Utils.formatNumber(goal)} TO WIN`, this.width / 2, y + h + 3);
    }

    /** Draw minimap */
    drawMinimap(playerSnake, allSnakes, camera) {
        const ctx = this.ctx;
        const size = CONFIG.MINIMAP_SIZE;
        const margin = CONFIG.MINIMAP_MARGIN;
        const x = margin;
        const y = this.height - size - margin;
        const scale = size / (CONFIG.WORLD_RADIUS * 2);

        // Background
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.beginPath();
        ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
        ctx.fill();

        // Boundary circle
        ctx.strokeStyle = 'rgba(255,255,255,0.3)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(x + size / 2, y + size / 2, size / 2 - 1, 0, Math.PI * 2);
        ctx.stroke();

        // Other snakes as dots
        for (const snake of allSnakes) {
            if (!snake.alive) continue;
            const sx = x + size / 2 + snake.x * scale;
            const sy = y + size / 2 + snake.y * scale;
            const r = Utils.clamp(1 + Math.sqrt(snake.mass) / 12, 1.5, 5);

            if (snake.isPlayer) {
                ctx.fillStyle = '#ffcc00';
                ctx.beginPath();
                ctx.arc(sx, sy, r + 1, 0, Math.PI * 2);
                ctx.fill();
            } else {
                ctx.fillStyle = snake.skin.colors[0];
                ctx.beginPath();
                ctx.arc(sx, sy, r, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        // Viewport rectangle
        const bounds = camera.getViewBounds();
        const vx = x + size / 2 + bounds.left * scale;
        const vy = y + size / 2 + bounds.top * scale;
        const vw = (bounds.right - bounds.left) * scale;
        const vh = (bounds.bottom - bounds.top) * scale;
        ctx.strokeStyle = 'rgba(255,255,255,0.4)';
        ctx.lineWidth = 1;
        ctx.strokeRect(vx, vy, vw, vh);
    }

    /** Draw joystick overlay */
    drawJoystick(inputData) {
        if (!inputData) return;
        const ctx = this.ctx;

        // Base circle
        ctx.beginPath();
        ctx.arc(inputData.baseX, inputData.baseY, inputData.radius, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.15)';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Stick
        ctx.beginPath();
        ctx.arc(inputData.stickX, inputData.stickY, 18, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.2)';
        ctx.fill();
    }

    /** Draw boundary warning overlay */
    drawBoundaryWarning(playerSnake) {
        if (!playerSnake || !playerSnake.alive) return;
        const distToEdge = CONFIG.WORLD_RADIUS - Utils.dist(0, 0, playerSnake.x, playerSnake.y);
        if (distToEdge > CONFIG.BOUNDARY_WARNING) return;

        const ctx = this.ctx;
        const alpha = Utils.clamp((CONFIG.BOUNDARY_WARNING - distToEdge) / CONFIG.BOUNDARY_WARNING, 0, 0.4);

        ctx.fillStyle = `rgba(255,0,0,${alpha * 0.3})`;
        ctx.fillRect(0, 0, this.width, this.height);

        ctx.fillStyle = `rgba(255,100,100,${alpha})`;
        ctx.font = 'bold 16px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('BOUNDARY WARNING', this.width / 2, this.height - 60);
    }
}

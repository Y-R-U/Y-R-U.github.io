/**
 * World - manages food, power-ups, and arena
 *
 * Food removal is swap-with-last, not splice: at high mass a snake eats dozens
 * of pellets a frame and the array runs into the thousands, so an O(n) memmove
 * per pellet showed up in profiles. Order is meaningless here, so swap-pop is
 * free. Callers must remove indices in DESCENDING order for it to be safe.
 */
class World {
    constructor() {
        this.food = [];
        this.powerups = [];
        this.lastPowerupSpawn = 0;
        // Multiplayer: every pellet carries a fid, and while `log` is set the
        // host records what appeared and what was eaten so it can tell the room.
        this.nextFid = 1;
        this.nextPid = 1;
        this.log = null;
        this._init();
    }

    _track(f) {
        f.fid = this.nextFid++;
        if (this.log) this.log.add.push(f);
        return f;
    }

    _init() {
        this._buildProfile();
        for (let k = 0; k < this.ringTarget.length; k++) {
            while (this.ringCount[k] < this.ringTarget[k]) this.food.push(this._track(this._createFood(k)));
        }
    }

    /**
     * Ambient food follows CONFIG.FOOD_PROFILE: densest in the centre, thin
     * through the middle, thicker again by the wall. The arena is cut into
     * equal-width rings, each with its own target, so eaten patches refill
     * where they were rather than anywhere at all.
     */
    _buildProfile() {
        const P = CONFIG.FOOD_PROFILE;
        const n = P.rings;
        const w = [];
        let total = 0;
        for (let k = 0; k < n; k++) {
            const t = (k + 0.5) / n;
            const area = (k + 1) * (k + 1) - k * k;
            w.push(World.density(t) * area);
            total += w[k];
        }
        this.ringTarget = w.map(x => Math.round(CONFIG.FOOD_COUNT * x / total));
        this.ringCount = new Int32Array(n);
        this.ringOuter = CONFIG.WORLD_RADIUS * P.spawnRadius;
    }

    /** Relative food density at t = r / spawn radius. */
    static density(t) {
        const P = CONFIG.FOOD_PROFILE;
        const fall = Utils.smoothstep(0, P.midAt, t);
        const rise = Utils.smoothstep(P.edgeFrom, 1, t);
        return P.mid + (P.centre - P.mid) * (1 - fall) + (P.edge - P.mid) * rise;
    }

    /** Host taking over a follower's field: work out which ring each ambient pellet fills. */
    recountRings() {
        if (!this.ringCount) this._buildProfile();
        this.ringCount.fill(0);
        const n = this.ringCount.length, R = this.ringOuter;
        for (const f of this.food) {
            if (f.isDeath || f.isBoost) { f.ring = -1; continue; }
            const k = Math.min(n - 1, Math.floor(Math.hypot(f.x, f.y) / R * n));
            f.ring = k;
            this.ringCount[k]++;
        }
    }

    _createFood(ring) {
        const n = this.ringCount.length;
        const r0 = ring / n, r1 = (ring + 1) / n;
        const r = Math.sqrt(r0 * r0 + Math.random() * (r1 * r1 - r0 * r0)) * this.ringOuter;
        const a = Math.random() * Math.PI * 2;
        this.ringCount[ring]++;
        return {
            // Whole pixels: a room sends this row to every follower, and
            // "1234.75" is three bytes longer than "1235".
            x: Math.round(Math.cos(a) * r),
            y: Math.round(Math.sin(a) * r),
            radius: CONFIG.FOOD_RADIUS,
            value: CONFIG.FOOD_VALUE,
            color: Utils.hslToHex(Math.floor(Math.random() * CONFIG.FOOD_HUES) * (360 / CONFIG.FOOD_HUES), 70, 60),
            glow: CONFIG.FOOD_GLOW_RADIUS,
            owner: null,
            armAt: 0,
            ring
        };
    }

    /** Add death pellets to the food array */
    addDeathPellets(pellets) {
        for (const p of pellets) {
            if (this.food.length >= CONFIG.FOOD_MAX) break;
            this.food.push(this._track({
                x: p.x,
                y: p.y,
                radius: p.radius,
                value: p.value,
                color: p.color,
                glow: p.radius * 2,
                isDeath: true,
                owner: null,
                armAt: 0,
                ring: -1
            }));
        }
    }

    /**
     * Add a boost trail pellet. Tagged with its owner and a short arming delay
     * so a snake cannot turn on the spot and eat its own trail back.
     */
    addBoostPellet(x, y, color, value, ownerId, now) {
        if (this.food.length >= CONFIG.FOOD_MAX) return;
        // Take the value as given — the snake has already decided how much mass
        // this pellet carries, and rounding it up here would mint mass.
        const v = value > 0 ? value : CONFIG.FOOD_VALUE;
        this.food.push(this._track({
            x, y,
            radius: CONFIG.FOOD_RADIUS + Utils.clamp(Math.sqrt(v) * 0.6, 1, 6),
            value: v,
            color: color,
            glow: CONFIG.FOOD_GLOW_RADIUS,
            isBoost: true,
            ring: -1,
            owner: ownerId || null,
            armAt: (now || performance.now()) + CONFIG.OWN_PELLET_ARM_MS
        }));
    }

    /**
     * Remove food at index by swapping in the last element.
     * Safe only when called with descending indices within one frame.
     */
    removeFood(index) {
        const last = this.food.length - 1;
        if (index < 0 || index > last) return;
        const f = this.food[index];
        if (this.log) this.log.del.push(f.fid);
        if (f.ring >= 0) this.ringCount[f.ring]--;
        if (index !== last) this.food[index] = this.food[last];
        this.food.pop();
    }

    /** Top each ring back up to its share, a bounded number per frame. */
    replenish() {
        let budget = CONFIG.FOOD_RESPAWN_PER_FRAME;
        const n = this.ringTarget.length;
        for (let k = 0; k < n && budget > 0; k++) {
            while (this.ringCount[k] < this.ringTarget[k] && budget > 0 && this.food.length < CONFIG.FOOD_MAX) {
                this.food.push(this._track(this._createFood(k)));
                budget--;
            }
        }
    }

    /** Spawn power-ups periodically */
    updatePowerups(now) {
        if (now - this.lastPowerupSpawn > CONFIG.POWERUP_SPAWN_INTERVAL &&
            this.powerups.length < CONFIG.POWERUP_MAX_COUNT) {
            this.lastPowerupSpawn = now;
            const types = Object.values(CONFIG.POWERUP_TYPES);
            const type = Utils.randPick(types);
            const pos = Utils.randInCircle(CONFIG.WORLD_RADIUS * 0.8);
            this.powerups.push({
                pid: this.nextPid++,
                x: pos.x,
                y: pos.y,
                type: type,
                radius: CONFIG.POWERUP_RADIUS,
                spawnTime: now,
                pulsePhase: Math.random() * Math.PI * 2
            });
        }
    }

    /** Remove power-up at index */
    removePowerup(index) {
        const last = this.powerups.length - 1;
        if (index < 0 || index > last) return;
        if (index !== last) this.powerups[index] = this.powerups[last];
        this.powerups.pop();
    }

    /** Check if a point is outside the boundary */
    isOutOfBounds(x, y) {
        return Utils.dist(0, 0, x, y) > CONFIG.WORLD_RADIUS;
    }

    /** Get distance to boundary from a point */
    distToBoundary(x, y) {
        return CONFIG.WORLD_RADIUS - Utils.dist(0, 0, x, y);
    }

    /** Reset world for new game */
    reset() {
        this.food = [];
        this.powerups = [];
        this.lastPowerupSpawn = 0;
        this.log = null;
        this._init();
    }
}

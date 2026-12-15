import { xpFor } from './stats.js';
import { FOES, elitesFor } from '../data/foes.js';
import { rollDrop } from '../meta/items.js';
import { rng } from './rng.js';

// The shape of a run: spirit, expansions, surges, the mini-boss, the lieutenant, drops and levels.
// Spawns land ahead of the player's heading, outside the light where they can; the longer an expansion is put off, the
// harder the dark leans (S.lean).
export function installDirector(W) {
  const { S, P, R, zone, domain, zd } = W, LR = W.lootR = rng(W.seed * 613 + 29), LO = W.lootOpts || {}; let timer = 1.2, wave = 0, mini = false, bossT = -1, guard = 0;
  W.scale = () => { const i = S.stage; return { hp: zd.hp * zd.grow[i], dmg: zd.dmg * zd.bite[i] * (1 + S.lean * 0.1) }; };
  const mix = () => { const m = zd.mix[S.stage]; let s = 0; for (const k in m) s += m[k]; let r = R() * s; for (const k in m) if ((r -= m[k]) <= 0) return k; return 'anomaly'; };
  const EL = elitesFor(zd.id), elite = () => (R.chance(zd.elite[S.stage] + S.lean * 0.06) ? R.pick(EL) : null);

  // A free, reachable cell 11-19 m out. `ahead` biases hard into the way you are running.
  W.spawnPoint = (out, ahead, lo = 11, hi = 19) => {
    const v = Math.hypot(P.vx, P.vz), h = Math.atan2(P.vz, P.vx);
    for (let k = 0; k < 24; k++) {
      const a = v > 2 && R.chance(ahead ? 0.8 : 0.55) ? h + R.range(-0.8, 0.8) : R.range(0, 6.283), d = R.range(lo, hi), x = P.x + Math.cos(a) * d, z = P.z + Math.sin(a) * d;
      if (!zone.walkable(x, z, 0.9) || !W.nav.reachable(x, z)) continue; if (k < 14 && !domain.full && domain.contains(x, z, 1)) continue;
      out.x = x; out.z = z; return true;
    }
    return false;
  };
  const pt = { x: 0, z: 0 };
  const pack = (n, opt = {}) => { if (!W.spawnPoint(pt, true)) return 0; const x = pt.x, z = pt.z, el = elite(); let k = 0; for (let i = 0; i < n; i++) { const kind = mix(), m = 1 + (FOES[kind].pack && !(i && el) ? FOES[kind].pack - 1 : 0); for (let j = 0; j < m; j++) if (W.spawnFoe(kind, x + R.range(-1.6, 1.6), z + R.range(-1.6, 1.6), { ...opt, elite: i || j ? null : el })) k++; } return k; };

  // ---- drops ----
  const put = (kind, x, z, v) => {
    const L = S.pickups; if (L.length > 240) { const o = L.find((p) => p.kind === kind); if (o) { o.v += v; return; } }
    const a = R.range(0, 6.283), s = R.range(1, 3.4); L.push({ id: ++W.pid, kind, v, x, z, y: 0.6, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: R.range(2, 4), t: 0, pull: false, off: false });
  };
  W.drop = (e, purify) => {
    const d = e.def, el = e.elite ? 2.2 : 1, murk = domain.contains(e.x, e.z) ? 1 : 1.3;
    if (!purify) { const v = d.spirit * el * murk, n = Math.min(4, Math.max(1, Math.round(v))); for (let i = 0; i < n; i++) put('mote', e.x, e.z, v / n); }
    put('xp', e.x, e.z, d.xp * el * zd.xp);
    if (R.chance((0.16 + W.st.luck * 0.2) * murk * murk * (e.elite ? 6 : 1) * (d.mass >= 2 ? 2 : 1))) put('coin', e.x, e.z, Math.ceil((1 + d.xp * 0.2) * el * zd.coin));
    if (R.chance((P.hp < W.st.maxHp * 0.4 ? 0.06 : 0.018) * (e.elite ? 6 : 1) * murk)) put('heart', e.x, e.z, 18);
    for (const it of rollDrop(LR, { kind: e.elite ? 'elite' : 'normal', zone: zd.id, stage: S.stage, luck: W.st.luck * (LO.treasure || 1), murk: murk > 1 })) W.dropItem(it, e.x, e.z);
  };
  // Gear on the ground. It is never swept up by an expansion; it waits for you (and flies to you once the fight is won).
  W.dropItem = (it, x, z, big) => { const a = LR() * 6.283, s = big ? 2.4 : 1.6; S.pickups.push({ id: ++W.pid, kind: 'item', v: it, x, z, y: 0.8, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: big ? 7 : 4, t: 0, pull: false, off: false, big: !!big }); W.emit({ t: 'itemDrop', id: W.pid, r: it.r, u: it.u || '', set: it.set || '', big: !!big, x, z }); };
  W.put = put;
  W.bossLoot = (boss) => rollDrop(LR, { kind: 'boss', zone: zd.id, boss, luck: W.st.luck, first: !!LO.first });
  const collect = (p) => {
    p.off = true; W.emit({ t: 'pick', kind: p.kind, v: p.v, x: P.x, z: P.z });
    if (p.kind === 'mote') { W.gainSpirit(p.v); W.fire('mote', p); } else if (p.kind === 'xp') W.gainXp(p.v);
    else if (p.kind === 'item') { S.run.loot.push(p.v); W.emit({ t: 'loot', item: p.v, big: p.big, x: P.x, z: P.z }); }
    else if (p.kind === 'coin' && p.raw) P.coins += Math.round(p.v); else if (p.kind === 'coin') { const n = Math.max(1, Math.round(p.v * W.st.coin)); P.coins += n; S.run.coins += n; } else if (p.kind === 'heart') W.heal(p.v + W.st.maxHp * 0.06);
  };
  W.stepPickups = () => {
    const dt = W.dt, L = S.pickups, rad = W.st.pickup * (P.inside ? 1.4 : 1);
    for (const p of L) {
      p.t += dt; const dx = P.x - p.x, dz = P.z - p.z, d = Math.hypot(dx, dz);
      if (!p.pull) { if (p.t > 0.25 && P.hp > 0 && (p.kind === 'item' ? d < 1.3 || (S.over === 'won' && S.overT > 2.4) || p.t > 20 : p.ice ? d < 1.3 || S.over === 'won' : d < rad)) p.pull = true; p.vy -= 14 * dt; p.y += p.vy * dt; if (p.y < 0.35) { p.y = 0.35; p.vy *= -0.4; p.vx *= 0.7; p.vz *= 0.7; } p.x += p.vx * dt; p.z += p.vz * dt; const f = Math.exp(-dt * 3); p.vx *= f; p.vz *= f; if (p.t > 45 && p.kind !== 'item') p.off = true; if (p.ice && p.t > p.ice && !p.off) { p.off = true; W.emit({ t: 'fineLost', v: p.v, x: p.x, z: p.z }); } }
      else { p.s = Math.min(30, (p.s || 3) + 46 * dt); p.x += (dx / (d || 1)) * p.s * dt; p.z += (dz / (d || 1)) * p.s * dt; p.y += (0.9 - p.y) * dt * 6; if (d < 0.5 + p.s * dt) collect(p); }
    }
    let n = 0; for (const p of L) if (!p.off) L[n++] = p; L.length = n;
  };
  W.vacuum = () => { for (const p of S.pickups) if (p.kind !== 'item') p.pull = true; };

  // ---- levels ----
  W.gainXp = (n) => {
    n *= W.st.xp; P.xp += n; P.runXp += n;
    while (P.xp >= xpFor(P.level) && P.level < 100) { P.xp -= xpFor(P.level); P.level++; W.refresh(); W.heal(W.st.maxHp * 0.12, true); W.emit({ t: 'level', level: P.level, x: P.x, z: P.z }); }
    while (P.runXp >= xpFor(P.runLevel)) { P.runXp -= xpFor(P.runLevel); P.runLevel++; S.picksDue++; }
    P.xpNeed = xpFor(P.level);
  };
  W.gainSpirit = (n) => { const o = S.orb; if (domain.full || o.full) return; o.v = Math.min(o.need, o.v + n * W.st.spirit); if (o.v >= o.need - 1e-6) { o.full = true; W.emit({ t: 'orbFull' }); } };

  // ---- expanding ----
  W.canExpand = () => S.orb.full && !S.mini && domain.canExpand() && P.hp > 0 && !S.over && !S.cine;
  W.expand = () => {
    if (!W.canExpand()) { W.emit({ t: 'denied', what: S.mini ? 'mini' : 'orb' }); return false; }
    domain.expand(); P.inv = Math.max(P.inv, 3); W.act('cast', 0.9); W.vacuum(); S.orb.v = 0; S.orb.full = false; return true;
  };
  const sweep = () => {
    const last = domain.full;
    for (const e of S.foes) {
      if (e.hp <= 0 || e.boss || e.swept === wave) continue; const dx = e.x - zone.anchor.x, dz = e.z - zone.anchor.z, d = Math.hypot(dx, dz);
      if (domain.distance(e.x, e.z) > 0.6) continue; e.swept = wave; W.interrupt(e, 0.9); e.kx = dx / (d || 1) * 15 / Math.sqrt(e.mass); e.kz = dz / (d || 1) * 15 / Math.sqrt(e.mass);
      if (last || (e.def.weak && !e.elite)) W.killFoe(e, { purify: true, el: 'light' }); else W.hurtFoe(e, e.maxHp * 0.35, { src: 'boon', el: 'light' });
    }
  };
  W.onDomain = (ev) => {
    if (ev.t === 'domainWave') { wave++; S.stage = domain.stage; S.stageT = 0; S.lean = 0; S.run.stageT.push(S.time); S.orb.need = zd.quota[S.stage] || 1; P.rerolls++; W.heal(W.st.maxHp * 0.2, true); W.fire('wave', ev); }
    if (ev.t === 'domainSettled') { S.surge = zd.surge[S.stage] || 0; if (S.surge) W.emit({ t: 'surge', n: S.surge, stage: S.stage }); if (zd.mini.stage === S.stage) mini = true; if (ev.full) bossT = 0; }
  };

  W.stepDirector = () => {
    const dt = W.dt; if (domain.phase === 'wave') sweep();
    if (S.over) return;
    if (S.cine) { S.cine.t += dt; if (S.cine.t >= S.cine.dur) S.cine = null; return; }
    if (S.calm) return;                       // staged scenes: no spawns, no bosses, no clock
    if (S.boss || S.mini) S.fightT += dt; else S.fightT = 0;
    if (domain.phase === 'idle' || domain.phase === 'settle') { S.stageT += dt; const was = S.lean; S.lean = S.boss || bossT >= 0 ? 0 : Math.min(4, Math.max(0, (S.stageT - zd.lull) / 40)); if (!was && S.lean) W.emit({ t: 'lean' }); }
    if (mini && !S.mini && (guard += dt) > 1.4 && W.spawnPoint(pt, true, 9, 13)) { mini = false; guard = 0; W.spawnBoss(zd.mini.boss, pt.x, pt.z); return; }
    if (bossT >= 0 && !S.boss) {
      bossT += dt; const near = Math.hypot(P.x - zone.anchor.x, P.z - zone.anchor.z) < 17; S.called = true;
      if ((near && bossT > 2.5) || bossT > 45) { bossT = -1; S.called = false; const a = zd.arena; W.spawnBoss(zd.boss, Math.max(a.x0 + 6, Math.min(a.x1 - 6, P.x + (P.x > 0 ? -7 : 7))), 6.5); }
      return;
    }
    if (S.boss || domain.phase === 'charge' || domain.phase === 'wave') return;
    const target = zd.alive[S.stage] * (1 + S.lean * 0.6) * (S.mini ? 0.4 : 1);
    timer -= dt;
    if (S.surge > 0 && timer < 0.4) { const n = Math.min(S.surge, 4); pack(n); S.surge -= n; timer = 0.75; }
    else if (timer <= 0) { timer = zd.rate[S.stage] / (1 + S.lean * 0.6) * R.range(0.7, 1.3); if (S.foes.length < target) pack(R.chance(0.3) ? 2 : 1); }
  };

  W.bossGone = (b) => {
    if (b.mini) { S.mini = null; W.gainSpirit(zd.quota[S.stage] * 0.6); for (let i = 0; i < 8; i++) put('coin', b.x, b.z, 4); for (let i = 0; i < 5; i++) put('xp', b.x, b.z, 9); put('heart', b.x, b.z, 30); for (const it of rollDrop(LR, { kind: 'mini', zone: zd.id, boss: b.kind, luck: W.st.luck })) W.dropItem(it, b.x, b.z, true); S.bonus = 1; S.picksDue++; W.emit({ t: 'bossGone', id: b.kind, mini: true, x: b.x, z: b.z }); if (b.secret) W.secretBossDown(b); return; }
    S.boss = null; S.over = 'won'; S.overT = 0; S.run.reward = { ...zd.reward, relic: zd.relic }; P.coins += zd.reward.coins; S.run.coins += zd.reward.coins; W.vacuum();
    const loot = rollDrop(LR, { kind: 'boss', zone: zd.id, boss: b.kind, luck: W.st.luck, first: !!LO.first }); for (let i = 0; i < (LO.gilded || 0); i++) loot.push(...rollDrop(LR, { kind: 'mini', zone: zd.id, luck: W.st.luck })); loot.forEach((it, i) => W.dropItem(it, b.x + (i - (loot.length - 1) / 2) * 1.2, b.z + 1, true));
    W.emit({ t: 'bossGone', id: b.kind, mini: false, x: b.x, z: b.z }); b.def.onGone?.(W, b); W.emit({ t: 'complete', zone: zd.id, reward: S.run.reward });
  };
  W.die = () => { W.act('dead', 99); S.over = 'dead'; S.overT = 0; W.pull = null; for (const h of S.hazards) if (h.team === 'foe') h.off = true; W.emit({ t: 'death', cause: S.run.cause, stage: S.stage, x: P.x, z: P.z }); };
}

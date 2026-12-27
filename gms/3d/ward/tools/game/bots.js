// Runs inside the page: players who are not there. Same buttons, same rules, same thumbs' limits, but as fast as the computer can count.
//   Bots.fight({ skill: 'low'|'mid'|'high', who: [['mouse', 1], ...], level: 1, seed, at })  ->  { won, t, hp, hits, dodged, phase2At }
window.Bots = (() => {
  const W = window.__ward, G = W.game, DT = 1 / 60, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), rng = n => () => (n = n * 16807 % 2147483647) / 2147483647;
  // react: seconds from seeing to doing. dodge: how often a warning is acted on. tap: seconds between taps. heal: share of health at which the heart is remembered. spells: how eagerly the rest is used. aim: how fast the view follows
  const SKILL = {
    new: { react: 0.9, dodge: 0, tap: 0.85, pause: 0.6, heal: 0, spells: 0.03, hop: 0, aim: 1.2, shield: 0 },
    care: { react: 0.60, dodge: 0.35, tap: 0.55, pause: 0.35, heal: 0.45, spells: 0.25, hop: 0, aim: 2.0, shield: 0.15 },      // slow, but looks and remembers the heart
    low: { react: 0.60, dodge: 0.12, tap: 0.55, pause: 0.35, heal: 0.25, spells: 0.10, hop: 0, aim: 2.0, shield: 0 },
    mid: { react: 0.38, dodge: 0.55, tap: 0.36, pause: 0.12, heal: 0.45, spells: 0.45, hop: 0.25, aim: 4, shield: 0.3 },
    fists: { react: 0.5, dodge: 0, tap: 0.45, pause: 0.2, heal: 0, spells: 0.2, hop: 0, aim: 3, shield: 0 },      // knows the buttons, never steps aside, forgets the heart
    feet: { react: 0.42, dodge: 0.7, tap: 0.45, pause: 0.2, heal: 0, spells: 0.2, hop: 0.2, aim: 3, shield: 0 },     // the same person, who does
    high: { react: 0.24, dodge: 0.90, tap: 0.26, pause: 0.02, heal: 0.60, spells: 0.9, hop: 0.6, aim: 9, shield: 0.8 },
  };
  let off = false; const quiet = () => { if (off) return; off = true; Object.assign(G.tune.episode, { longest: 1e9, linger: 1e9, empty: 1e9, after: 1e9 }); G.tune.thin.back = 1e9; window.requestAnimationFrame = () => 0; G.episode.auto = false; if (G.faint) G.faint.own = () => true; G.pops.hurt = G.pops.xp = G.pops.word = () => {}; };
  function fight({ skill = 'mid', who = [['mouse', 1]], level = 1, seed = 1, at = null, max = 150, natural = false, boss = 0 }) {
    quiet(); G.episode.onSwitch({ phase: 'end' }); const S = SKILL[skill], R = rng(seed * 7919 + 13), f = G.fight, P = W.player, move = { x: 0, y: 0, active: false, run: false }; W.input.movement = () => move; W.input.takeLook = () => ({ x: 0, y: 0 });
    W.twin.repairAll('debug'); W.twin.settle(); for (const s of ['striking', 'warding', 'embercraft', 'frostcraft', 'mending', 'shaping', 'beastlore', 'will', 'gathering']) G.skills.set(s, level); f.stop(); f.start(); for (const k in f.cools) f.cools[k] = 0;
    const mobs = f.mobs; mobs.clear(); if (at) W.pose(at); let list = [];
    if (who === 'emperor' || who === 'foreman' || who === 'swan') { const k = f.keeper, b = k.boss.b, y = W.rig.yaw, q = b.ring || { x: b.home.x, z: b.home.z + (who === 'swan' ? 4.4 : -4.4) }; if (G.lair?.timer) { G.lair.timer.set(-1); k.boss.reset(); k.boss.stay(true, boss || k.boss.levelOf(0)); k.boss.reset(); } P.teleport(q.x, q.z); k.wake(); list = [k.mob]; void y; }
    else if (natural) { G.record.places[W.stage.place.id] = natural - 1; f.populate(); list = [...mobs.list]; } else who.forEach(([k, l], i) => { const y = W.rig.yaw + (i - (who.length - 1) / 2) * 0.9; list.push(mobs.spawn(k, { x: P.pos.x - Math.sin(y) * 3, z: P.pos.z - Math.cos(y) * 3, level: l, seed: seed * 31 + i, variant: 0 })); });
    f.fill(); let t = 0, tapAt = 0, react = null, dodgeT = 0, hits = 0, dodged = 0, blows = 0, casts = 0, two = 0, stuck = 0, still = 0, side = 1, off = [G.on('sound', e => { if (e.name === 'hurt') hits++; if (e.name === 'dodged') dodged++; if (e.name === 'swing') blows++; if (e.name === 'cast') casts++; if (e.name === 'foreman:stuck' || e.name === 'swan:stuck') stuck++; })], known = new WeakMap(); const lows = f.most, crowd = list.map(q => [q.kind, q.level]); let low = lows, met = 0, way = null, wayAt = 0;
    while (t < max && !f.down && list.some(m => m.up)) {
      t += DT; let m = f.target; if (!m) { m = list.filter(q => q.up).sort((a, b) => Math.hypot(a.x - P.pos.x, a.z - P.pos.z) - Math.hypot(b.x - P.pos.x, b.z - P.pos.z))[0]; }
      const d = Math.hypot(m.x - P.pos.x, m.z - P.pos.z), yaw = Math.atan2(P.pos.x - m.x, P.pos.z - m.z); W.rig.yaw += wrap(yaw - W.rig.yaw) * (1 - Math.exp(-DT * S.aim));
      if (m.stage === 2 && !two) two = t;
      // a warning is seen once, and answered or not
      for (const q of list) if (q.up && q.attack && q.phase === 'wind' && q.t < 0.05 && known.get(q) !== q.act + Math.round((t - q.t) * 4)) { known.set(q, q.act + Math.round((t - q.t) * 4)); if (R() < S.dodge) react = { q, at: t + S.react * (0.8 + 0.5 * R()), hop: R() < S.hop }; }
      move.x = 0; move.y = 0; let busy = false;
      if (react && t >= react.at) { const q = react.q; if (!q.up || !q.attack || q.phase === 'recover') react = null; else { busy = true; if (react.hop) { if (q.phase === 'strike' || q.u > 0.8) { f.hop(); react = null; } } else { if (still > 0.25) { side = -side; still = 0; } const by = q.attack.shots || q.attack.lunge || q.attack.aside; move.y = by ? 0 : -1; move.x = by ? side : 0; } } }
      if (!met && f.engaged) met = t;
      if (!busy) { if (d > (m.radius + 0.24 + 1.25)) { move.y = 1; if (natural && d > 1.8) { if (t > wayAt) { wayAt = t + 0.4; way = mobs.brain.nav.path(P.pos.x, P.pos.z, m.x, m.z, 0.27).path; } const q = way?.find(c => Math.hypot(c[0] - P.pos.x, c[1] - P.pos.z) > 0.45); if (q) { const l = Math.hypot(q[0] - P.pos.x, q[1] - P.pos.z), a = (q[0] - P.pos.x) / l, b = (q[1] - P.pos.z) / l, s = Math.sin(W.rig.yaw), c = Math.cos(W.rig.yaw); move.y = -a * s - b * c; move.x = a * c - b * s; } } } if (f.health < f.most * S.heal && f.cast(3)) casts++; else if (S.shield && R() < S.shield * DT && m.attack) f.cast(2); else if (R() < S.spells * DT * 2.2 && d < 7) f.cast(R() < 0.5 ? 0 : 1); if (t > tapAt && d < m.radius + 1.75) { f.attack(); tapAt = t + S.tap * (0.8 + 0.4 * R()) + (R() < 0.2 ? S.pause : 0); } }
      move.active = !!(move.x || move.y); const x0 = P.pos.x, z0 = P.pos.z; W.step(DT); still = move.active && Math.hypot(P.pos.x - x0, P.pos.z - z0) < 0.004 ? still + DT : 0; low = Math.min(low, f.health);
    }
    off.forEach(o => o()); const r = { odd: W.twin.world !== 'magic' || W.twin.switching, won: !f.down && list.every(m => !m.up), t: +t.toFixed(1), hp: Math.round(100 * f.health / f.most), low: Math.round(100 * low / f.most), hits, dodged, stuck, blows, casts, two: +two.toFixed(1), crowd, fight: +(t - met).toFixed(1), left: list.filter(m => m.up).map(m => m.kind + Math.round(m.hp * 100)).join() }; move.x = move.y = 0; return r;
  }
  function many(o, n = 12) { const l = []; for (let i = 0; i < n; i++) l.push(fight({ ...o, seed: i + 1 + (o.seed || 0) })); const mean = k => +(l.reduce((a, r) => a + r[k], 0) / n).toFixed(1); return { win: Math.round(100 * l.filter(r => r.won).length / n), t: mean('t'), hp: Math.round(l.filter(r => r.won).reduce((a, r) => a + r.hp, 0) / Math.max(1, l.filter(r => r.won).length)), hits: mean('hits'), dodged: mean('dodged'), stuck: mean('stuck'), blows: mean('blows'), lost: l.filter(r => !r.won).map(r => (r.hp ? 'time ' : 'down ') + r.left).slice(0, 3) }; }
  return { fight, many, SKILL };
})(); 1;

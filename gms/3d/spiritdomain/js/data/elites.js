// Elite modifiers beyond the first three (js/data/foes.js). Hooks: spawn / tick / hurt / strike / death / guard, each (W, e).
// `kind` is the actor tint index (js/render/chibi.js KIND) that picks the outline colour; `fx` names the renderer's effect.
// Strength grows with the dimension: dk(W) is 0 in Dimension 1 and 1 in Dimension 10.
const dk = (W) => Math.min(1, (W.zd.id - 1) / 9);
const reflect = (W, e) => ({ x: 2 * W.tx - e.x, z: 2 * W.tz - e.z });

export const ELITES2 = {
  mirrored: { name: 'Mirrored', color: 'e8f0ff', hp: 1.7, dmg: 1, speed: 1,
    spawn(W, e) { const p = reflect(W, e); if (!W.zone.walkable(p.x, p.z, e.r)) { p.x = e.x + 2; p.z = e.z; } const f = W.spawnFoe(e.kind, p.x, p.z, { pop: true }); if (!f) return; f.eliteId = 'mirrored'; f.hp = f.maxHp = e.maxHp; f.link = e; e.link = f; f.scale = e.scale; } },
  heavy: { name: 'Heavy', color: '8c94b0', hp: 3, dmg: 1.3, speed: 0.72,
    spawn(W, e) { e.scale *= 1.3; e.r *= 1.25; e.mass *= 4; e.reach = 1.3 + 0.2 * dk(W); e.armour += 10 + 10 * dk(W); },
    strike(W, e) { W.hazard({ team: 'foe', owner: e, name: e.kind, shape: 'ring', x: e.x, z: e.z, r: 1, w: 0.9, grow: 7, live: 0.6, dmg: 8 * W.foeDmg(e), knock: 6 }); } },
  haunted: { name: 'Haunted', color: 'a8fff0', hp: 2, dmg: 1.05, speed: 1.05,
    death(W, e) { const n = 1 + (dk(W) > 0.5 ? 1 : 0); for (let i = 0; i < n; i++) { const f = W.spawnFoe('shade', e.x + i, e.z, { pop: true }); if (f) f.dmg = e.dmg; } } },
  vampiric: { name: 'Vampiric', color: 'ff2848', hp: 2.2, dmg: 1.1, speed: 1.05,
    strike(W, e) { if (Math.hypot(W.P.x - e.x, W.P.z - e.z) < (e.def.attack.r || 2) + 1) { e.hp = Math.min(e.maxHp, e.hp + e.maxHp * (0.18 + 0.12 * dk(W))); W.emit({ t: 'mend', id: e.id, x: e.x, z: e.z, r: 1 }); } },
    tick(W, e) { if (W.S.time - e.hitAt > 2.5) e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.03 * W.dt); } },
  shielded: { name: 'Shielded', color: '5cb0ff', hp: 2, dmg: 1, speed: 0.95,
    guard(W, e) { const a = Math.atan2(W.P.x - e.x, W.P.z - e.z) - e.yaw; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > 1.15) return 1; if (W.S.time - (e.blockT || 0) > 0.25) { e.blockT = W.S.time; W.emit({ t: 'block', x: e.x, z: e.z, r: e.r }); } return 0.3 - 0.15 * dk(W); } },
  volatile: { name: 'Volatile', color: 'ffd23c', hp: 1.8, dmg: 1.1, speed: 1.1,
    death(W, e) { W.hazard({ team: 'foe', owner: null, name: 'volatile', shape: 'circle', x: e.x, z: e.z, r: 3 + dk(W), wind: 0.95, dmg: (22 + 14 * dk(W)) * W.foeDmg(e), knock: 12, shake: 0.4 }); } },
  phasing: { name: 'Phasing', color: 'b07cff', hp: 2, dmg: 1.1, speed: 1.1,
    tick(W, e) { if ((e.eliteT -= W.dt) > 0) return; if (e.ghost) { e.ghost = false; e.phased = false; e.eliteT = W.R.range(2.2, 3.4) - dk(W); } else if (e.act === 'move') { e.ghost = true; e.phased = true; e.eliteT = 1.1; } },
    hurt(W, e) { if (W.R.chance(0.15 + 0.1 * dk(W)) && e.act === 'move') { e.ghost = true; e.phased = true; e.eliteT = 0.8; } } },
  commanding: { name: 'Commanding', color: 'ffe9a0', hp: 2.4, dmg: 1.1, speed: 1,
    tick(W, e) { const t = W.S.time + 0.25; for (const f of W.S.foes) if (f !== e && f.hp > 0 && !f.boss && Math.hypot(f.x - e.x, f.z - e.z) < 7.5) f.rally = t;
      if ((e.eliteT -= W.dt) <= 0) { e.eliteT = 9 - 3 * dk(W); const L = W.zd.mix[W.S.stage] || { anomaly: 1 }, k = Object.keys(L)[0]; for (let i = 0; i < 2; i++) W.spawnFoe(k, e.x + (i ? 1.6 : -1.6), e.z + 1, { pop: true }); W.emit({ t: 'rally', id: e.id, x: e.x, z: e.z }); } } },
  frenzied: { name: 'Frenzied', color: 'ff5020', hp: 2.1, dmg: 1.15, speed: 1.15,
    tick(W, e) { const k = 1 - e.hp / e.maxHp; e.frenzy = 1 + k * (1.1 + 0.6 * dk(W)); e.cd -= W.dt * (e.frenzy - 1); } },
  rewinding: { name: 'Rewinding', color: '7cffd8', hp: 2, dmg: 1.05, speed: 1.05,
    spawn(W, e) { e.hist = true; e.rwLeft = 1 + (dk(W) > 0.4 ? 1 : 0); },
    hurt(W, e) { if (e.rwLeft > 0 && e.hp < e.maxHp * 0.45 && !(e.rw > 0)) { e.rwLeft--; e.rw = 2; e.rwHeal = true; } } },
  echoing: { name: 'Echoing', color: 'd8b0ff', hp: 1.9, dmg: 1, speed: 1,
    strike(W, e) { for (const h of W.S.hazards) if (h.owner === e && !h.fired && !h.off && !h.echo && h.dmg > 0) { const { id, ...c } = h; void id; W.hazard({ ...c, t: 0, k: 0, fired: false, wind: 0.55 + 0.1 * (1 - dk(W)), echo: true, hit: false }); } } },
};

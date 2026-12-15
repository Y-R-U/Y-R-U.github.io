import { SECRET, REACH, NO } from '../data/secrets.js';
import { rollItem } from '../meta/items.js';
import { zoneIlvl } from '../data/items.js';

// Secrets on the street. loadout.secrets = { found:[ids], cleared, final, count, relics }.
// Within REACH and inside your light, `interact` (F, a tap on the thing, or act {t:'secret'}) opens the nearest one.
// It emits `secret` (or `secretNo` with why). Boss secrets wake their mini-boss; it pays out as `secretWon` when it dies.
export function installSecrets(W, L = {}) {
  const { S, P } = W, found = new Set(L.found || []), relics = L.relics || [];
  const list = (W.zone.secrets || []).map((s) => ({ ...s, def: SECRET[s.id], done: found.has(s.id), busy: false }));
  S.secrets = list;
  const quiet = (s) => !S.foes.some((e) => e.hp > 0 && !e.ghost && Math.hypot(e.x - s.x, e.z - s.z) < 8);
  W.secretWhy = (s) => {
    const c = s.def.cond || {};
    if (c.stage && S.stage < c.stage) return 'stage';
    if (c.relic && !relics.includes(c.relic)) return 'relic';
    if (c.cleared && !L.cleared) return 'cleared';
    if (c.final && !L.final) return 'final';
    if (c.count && (L.count || 0) < c.count) return 'count';
    if (c.quiet && !quiet(s)) return 'quiet';
    if (s.def.reward.boss && (S.boss || S.mini || S.cine)) return 'quiet';
    return '';
  };
  // The nearest secret you could touch right now (lit, in reach, not spent). Conditions are checked on the touch.
  W.secretNear = () => {
    let b = null, bd = 1e9; if (P.hp <= 0 || S.over) return null;
    for (const s of list) { if (s.done || s.busy) continue; const d = Math.hypot(s.x - P.x, s.z - P.z) - s.r; if (d < REACH && d < bd && W.domain.contains(s.x, s.z)) { bd = d; b = s; } }
    return b;
  };
  W.secretsLeft = () => list.filter((s) => !s.done && !s.busy);
  W.interact = (id) => {
    const s = W.secretNear(); if (!s || (id && s.id !== id)) return false;
    const why = W.secretWhy(s);
    if (why) { W.emit({ t: 'secretNo', id: s.id, why, text: NO[why], x: s.x, z: s.z }); return false; }
    const r = s.def.reward;
    if (r.boss) {
      s.busy = true; let bx = s.x, bz = s.z + 5; const pt = { x: 0, z: 0 }; if (W.spawnPoint(pt, false, 5, 9)) { bx = pt.x; bz = pt.z; }
      const b = W.spawnBoss(r.boss, bx, bz); b.secret = s.id;
    } else s.done = true;
    W.emit({ t: 'secret', id: s.id, boss: !!r.boss, x: s.x, z: s.z, reward: r });
    return true;
  };
  // Called by the director when a mini-boss with `secret` dies: it drops a legendary on the street and pays the title.
  W.secretBossDown = (b) => {
    const s = list.find((q) => q.id === b.secret); if (!s) return; s.busy = false; s.done = true;
    W.dropItem(rollItem(W.lootR, { r: 4, ilvl: zoneIlvl(W.zd.id, 6) }), b.x, b.z, true);
    W.emit({ t: 'secretWon', id: s.id, x: b.x, z: b.z, reward: s.def.reward });
  };
}

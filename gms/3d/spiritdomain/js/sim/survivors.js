import { REACH_TALK } from '../data/survivors.js';

// Survivors on the street (zone.survivors, placed by js/world/survivors.js). loadout.survivors = [ids already home]
// or null (endless, staged scenes). One appears when the domain reaches its stage; a guarded one calls its pack when
// you come near, and nobody can be reached until the pack is dead. Reaching one emits `rescue`.
export function installSurvivors(W, home) {
  const { S, P } = W, done = new Set(home || []);
  const list = home ? (W.zone.survivors || []).filter((s) => !done.has(s.id)).map((s) => ({ ...s, state: 'hidden', guards: [], nag: -9 })) : [];
  S.survivors = list;
  const fodder = () => { const m = W.zd.mix[S.stage] || { anomaly: 1 }; return Object.keys(m).sort((a, b) => m[b] - m[a]); };
  W.stepSurvivors = () => {
    if (!list.length || S.calm || S.over || S.tick % 6) return;
    for (const s of list) {
      if (s.state === 'hidden') { if (S.stage >= s.stage && W.domain.phase === 'idle') { s.state = 'wait'; W.emit({ t: 'survivorSeen', id: s.id, x: s.x, z: s.z }); } continue; }
      if (s.state !== 'wait') continue;
      const d = Math.hypot(P.x - s.x, P.z - s.z);
      if (s.pack && !s.called && d < 11 && !S.cine) {
        s.called = true; const k = fodder();
        for (let i = 0; i < s.pack; i++) { const a = i / s.pack * 6.283 + 0.4, e = W.spawnFoe(k[i % Math.min(2, k.length)], s.x + Math.cos(a) * 2.2, s.z + Math.sin(a) * 2.2, { pop: true }); if (e) { e.guard = s.id; s.guards.push(e); } }
        W.emit({ t: 'survivorPack', id: s.id, x: s.x, z: s.z, n: s.guards.length });
      }
      if (d > REACH_TALK + 0.4 || P.hp <= 0) continue;
      if (s.guards.some((e) => e.hp > 0 && !e.dead && S.foes.includes(e))) { if (S.time - s.nag > 4) { s.nag = S.time; W.emit({ t: 'survivorGuarded', id: s.id, x: s.x, z: s.z }); } continue; }
      s.state = 'done'; s.guards.length = 0; W.emit({ t: 'rescue', id: s.id, x: s.x, z: s.z });
    }
  };
}

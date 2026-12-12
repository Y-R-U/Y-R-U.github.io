// Permanent, one per dimension. Same source shape as a boon: mods + on + flags. Each one changes a rule.
// zone = the dimension that offers it first. The dimension-complete screen offers its own relic plus two others.
export const RELICS = {
  spareKey: { zone: 1, name: 'The Spare Key', icon: 'key', text: 'You are always let in. Every dimension starts with the orb half full.', mods: () => [{ s: 'maxHp', add: 10 }], orbStart: 0.5 },
  divingBell: { zone: 2, name: 'The Diving Bell', icon: 'cup', text: 'Every dash rings out: a wave that pushes anomalies away and chills them.', applies: 'chill',
    on: { dash(W) { W.blast({ r: 3, dmg: W.st.dmg * 0.6, knock: 9, el: 'chill', afflict: ['chill', 1] }); } } },
  brokenRecord: { zone: 3, name: 'The Broken Record', icon: 'ring', text: 'Your third swing in a row always lands as a critical hit.', mul(W, c, v, m) { if (c.src !== 'hit') return 1; m.n = (m.n || 0) + 1; if (m.n % 3) return 1; return W.st.critMul; } },
  seedPacket: { zone: 4, name: 'A Packet of Seeds', icon: 'drop', text: 'Healing past full life becomes a shield, up to a fifth of your life.',
    on: { tick(W, c, v, m) { const P = W.P; if (P.hp >= W.st.maxHp - 0.01 && P.inside) P.shield = Math.min(W.st.maxHp * 0.2, P.shield + (W.st.domRegen + W.st.regen) * W.dt); } } },
  stoppedClock: { zone: 5, name: 'The Stopped Clock', icon: 'nova', text: 'The first time each stage that you would die, time stops and you stand back up at half life.',
    on: { wave(W, c, v, m) { W.P.stood = false; } }, lastStand: () => 0.5 },
  crucible: { zone: 6, name: 'The Crucible', icon: 'flame', text: 'Burns, chills and every other status last 40% longer, and every tenth hit sets things alight.', applies: 'burn',
    on: { hit(W, c, v, m) { if (c.src !== 'hit') return; m.n = (m.n || 0) + 1; if (m.n >= 10) { m.n = 0; W.afflict(c.e, 'burn', W.st.dmg * 0.4); } } }, mods: () => [{ s: 'status', inc: 0.4 }] },
  votive: { zone: 7, name: 'The Votive Candle', icon: 'lamp', text: 'Your aura burns a metre wider and Dread builds at half the speed.', mods: () => [{ s: 'dreadIn', more: 0.5 }, { s: 'aura', add: 1 }] },
  ticket: { zone: 8, name: 'The Ringmaster’s Ticket', icon: 'dice', text: 'Two extra boon rerolls every dimension, and offers lean rarer.', rerolls: () => 2, mods: () => [{ s: 'luck', add: 0.06 }] },
  ledger: { zone: 9, name: 'The Ledger', icon: 'coin', text: 'Coins come in half again as often. Spending them at the shop costs a tenth less.', mods: () => [{ s: 'coin', inc: 0.5 }], discount: 0.1 },
  mimicTooth: { zone: 10, name: 'The Mimic’s Tooth', icon: 'skull', text: 'Every twelfth kill coughs up a heart and a handful of coins.',
    on: { kill(W, c, v, m) { m.n = (m.n || 0) + 1; if (m.n < 12) return; m.n = 0; W.put('heart', c.e.x, c.e.z, 14); W.put('coin', c.e.x, c.e.z, 6); } } },
};
export const RELIC_IDS = Object.keys(RELICS);

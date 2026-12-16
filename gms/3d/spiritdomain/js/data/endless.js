import { ZONES, ROSTER } from './zones.js';

// Endless: unlocked by breaking the Mimic. Depth N plays city ((N-1) % 10) + 1 with a mixed roster and a random
// lieutenant. Its scaling is its own and never reads the campaign CURVE.
export const ENDLESS = {
  hp: 24, dmg: 13, hpGrow: 1.12, dmgGrow: 1.07,   // anomaly life and damage at depth 1, and per depth after
  speed: 1.12, speedGrow: 0.006, speedCap: 1.45,
  dens: 1.25, densGrow: 0.012, densCap: 1.9,
  elite: 0.08, eliteGrow: 0.004, eliteCap: 0.3,
  quotaK: 0.75,                                    // shorter depths than a campaign dimension
  bossK: 800, bossDmgK: 0.4,                      // lieutenant life and damage against the depth's anomaly scaling
  echoEvery: 5,                                    // Qettarak looks in: his usher holds the border and he speaks
  lieutenants: ['landlord', 'lt2', 'lt3', 'lt4', 'lt5', 'lt6', 'lt7', 'lt8', 'lt9'],
  minis: ['bailiff', 'lockkeeper', 'doorman', 'topiary', 'stationmaster', 'pourer', 'matron', 'strongman', 'notary'],
};
// Paid once each, the first time that depth is cleared. r = an item of that rarity.
export const MILESTONES = {
  5: { coins: 1500, potions: 1 }, 10: { coins: 3000, r: 4 }, 15: { coins: 4500, anchors: 1 }, 20: { coins: 6000, r: 4 },
  25: { coins: 8000, title: 'deepWalker' }, 30: { coins: 10000, r: 5 }, 40: { coins: 14000, r: 5 }, 50: { coins: 20000, r: 5 },
};
export const nextMilestone = (best) => Object.keys(MILESTONES).map(Number).find((d) => d > best) || 0;
export const endlessCity = (depth) => ((Math.max(1, depth | 0) - 1) % 10) + 1;
export const isEcho = (depth) => depth % ENDLESS.echoEvery === 0;

function pick(seed) { let a = seed >>> 0 || 1; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const kindsOf = (d) => (d === 1 ? ['anomaly', 'swift', 'stoker', 'brute', 'lodger', 'floorplan'] : ROSTER[d].kinds);

// The zone data a depth plays with, in the shape of js/data/zones.js. Same depth, same city, roster and lieutenant.
export function endlessZone(depth) {
  depth = Math.max(1, depth | 0); const E = ENDLESS, city = endlessCity(depth), R = pick(depth * 7919 + 13), base = ZONES[city], n = depth - 1;
  const hp = E.hp * E.hpGrow ** n, dmg = E.dmg * E.dmgGrow ** n, dens = Math.min(E.densCap, E.dens + E.densGrow * n), elite = Math.min(E.eliteCap, E.elite + E.eliteGrow * n);
  const guests = []; while (guests.length < 2) { const d = 1 + Math.floor(R() * 10); if (d !== city && !guests.includes(d)) guests.push(d); }
  const own = kindsOf(city), g = guests.flatMap((d) => kindsOf(d).slice(0, 3));
  const mix = base.mix.map((m, i) => { const o = { ...m }; if (i > 0 && i < 6) g.forEach((k, j) => { if (j % 3 <= Math.min(2, i - 1)) o[k] = (o[k] || 0) + 1.2; }); return o; });
  const echo = isEcho(depth), boss = E.lieutenants[Math.floor(R() * E.lieutenants.length)];
  return {
    ...base, id: city, depth, endless: true, echo, guests, name: `${base.name}, depth ${depth}`, line: echo ? 'He is watching this one.' : base.line,
    hp, dmg, speed: Math.min(E.speedCap, E.speed + E.speedGrow * n), xp: 2 + 0.15 * n, coin: 2.5 + 0.12 * n, level: city,
    quota: ZONES[1].quota.map((q) => Math.round(q * E.quotaK * (1 + 0.05 * Math.min(n, 20)))), alive: ZONES[1].alive.map((a) => Math.round(a * dens)), rate: ZONES[1].rate.map((r) => r / dens),
    surge: ZONES[1].surge.map((a) => Math.round(a * dens)), mix, elite: ZONES[1].elite.map((e, i) => (i === 6 ? 0 : e + elite)),
    mini: { stage: 3, boss: echo ? 'usher' : E.minis[Math.floor(R() * E.minis.length)] }, boss,
    bossHp: hp * E.bossK, bossDmg: dmg * E.bossDmgK, relic: null, reward: { coins: Math.round(200 + 60 * n) },
    kinds: [...own, ...g],
  };
}

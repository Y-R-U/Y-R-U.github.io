// Pacing and scaling per dimension. Index = domain stage (expansions made so far).
export const ZONES = {
  1: {
    id: 1, name: 'Ashfall Row', line: 'The high street, the night it stopped.', hp: 1, dmg: 1, xp: 1, coin: 1, level: 1,
    quota: [24, 80, 140, 165, 265, 315],         // spirit to fill the orb at each stage
    alive: [8, 14, 20, 24, 30, 36, 10],      // how many anomalies the dark keeps near you
    rate: [0.9, 0.62, 0.5, 0.42, 0.34, 0.3, 1.4],   // seconds between spawns while under that number
    surge: [0, 7, 10, 12, 15, 18, 0],        // dropped on you the moment an expansion settles
    grow: [1, 1.25, 1.65, 2.1, 2.7, 3.3, 3.3],       // hp multiplier
    bite: [1, 1.08, 1.18, 1.3, 1.42, 1.55, 1.6],       // damage multiplier
    mix: [
      { anomaly: 1 }, { anomaly: 7, swift: 3 }, { anomaly: 6, swift: 3, stoker: 1.6, brute: 0.7 },
      { anomaly: 5, swift: 4, stoker: 1.6, brute: 1, lodger: 1.2 }, { anomaly: 5, swift: 4, stoker: 1.8, brute: 1.2, lodger: 1.2, floorplan: 1.6 },
      { anomaly: 5, swift: 4.5, stoker: 2, brute: 1.6, lodger: 1.4, floorplan: 2 }, { anomaly: 5, swift: 3 }],
    elite: [0, 0, 0.03, 0.05, 0.07, 0.09, 0],
    lull: 85,                                 // seconds in one stage before the dark starts leaning in
    mini: { stage: 3, boss: 'bailiff' }, boss: 'landlord',
    arena: { x0: -21, x1: 21, z0: -3.5, z1: 14 },
    relic: 'spareKey', reward: { coins: 120 },
  },
};


// ---- Dimensions 2-10: the difficulty curve as data ----
// Multipliers against Dimension 1: anomaly life, damage, speed, how many the dark keeps near you, extra elite chance per
// stage, and the rewards that keep pace. Tuned on whole careers with tools/campaign.mjs, which carry boons between dimensions (docs/notes/bestiary_report.md).
export const CURVE = {
  //      hp     dmg   speed  dens   elite  xp     coin
  1:  [1, 1, 1, 1, 0, 1, 1],
  2:   [3, 2.1, 1.03, 1.08, 0.03, 1, 1.4],
  3:   [5, 3, 1.06, 1.15, 0.05, 1.3, 1.8],
  4:   [9.5, 5.5, 1.09, 1.22, 0.07, 1.6, 2.2],
  5:   [24, 13, 1.12, 1.3, 0.09, 2, 2.6],
  6:   [72, 41, 1.15, 1.36, 0.11, 2.4, 3],
  7:   [116, 62, 1.18, 1.42, 0.13, 2.8, 3.4],
  8:   [190, 95, 1.21, 1.48, 0.15, 3.2, 3.8],
  9:   [279, 127, 1.24, 1.54, 0.17, 3.6, 4.2],
  10:  [454, 200, 1.27, 1.6, 0.2, 4, 4.6],
};
// Who lives where, in the order they come in: fodder, then one more each stage. `prev` is the last dimension's, kept as an echo.
export const ROSTER = {
  2: { names: ['The Drowned Quarter', 'Canals where the street used to be.'], kinds: ['anomaly2', 'eel', 'drowner', 'washday', 'buoy'], prev: 'anomaly', mini: 'lockkeeper' },
  3: { names: ['Neon Mortuary', 'Last orders, for ever.'], kinds: ['swift3', 'flicker', 'jukebox', 'claw', 'bouncer'], prev: 'anomaly2', mini: 'doorman' },
  4: { names: ['The Overgrowth', 'The garden got out.'], kinds: ['puppet', 'puffcap', 'stag', 'sower', 'brute4'], prev: 'flicker', mini: 'topiary' },
  5: { names: ['Last Platform', 'Every train is delayed. Every passenger stayed.'], kinds: ['anomaly5', 'luggage', 'commuter', 'board', 'rime'], prev: 'puppet', mini: 'stationmaster' },
  6: { names: ['Slagworks', 'The furnaces never went out.'], kinds: ['swift6', 'belt', 'ladle', 'crane', 'slag'], prev: 'commuter', mini: 'pourer' },
  7: { names: ['Saint Vesper\'s', 'Visiting hours are over.'], kinds: ['choir', 'chair', 'acolyte', 'glass', 'brute7'], prev: 'belt', mini: 'matron' },
  8: { names: ['The Carnival That Stayed', 'One more go. One more go.'], kinds: ['anomaly8', 'balloon', 'horse', 'mirror', 'popcorn'], prev: 'choir', mini: 'strongman' },
  9: { names: ['Inverted Heights', 'The towers hang from the ground.'], kinds: ['paper', 'swift9', 'clerk', 'hanged', 'slab'], prev: 'anomaly8', mini: 'notary' },
  10: { names: ['The Folded Throne', 'Everything he took, folded into one room.'], kinds: ['gilt', 'folded', 'herald', 'mimic', 'brute10'], prev: 'paper', mini: 'usher' },
};
const STAGE_W = [[5, 2], [6, 3, 1.5], [5, 3, 1.6, 1.2], [5, 3, 1.6, 1.4, 1, 1], [5, 3.5, 1.8, 1.6, 1.3, 1.2], [5, 4, 2, 1.8, 1.6, 1.4], [5, 3]];
const RELIC_OF = { 2: 'divingBell', 3: 'brokenRecord', 4: 'seedPacket', 5: 'stoppedClock', 6: 'crucible', 7: 'votive', 8: 'ticket', 9: 'ledger', 10: 'mimicTooth' };
for (let n = 2; n <= 10; n++) {
  const [hp, dmg, speed, dens, elite, xp, coin] = CURVE[n], R = ROSTER[n], z1 = ZONES[1];
  const mix = STAGE_W.map((w) => { const m = {}; w.forEach((v, i) => { const k = i < R.kinds.length ? R.kinds[i] : R.prev; m[k] = (m[k] || 0) + v; }); return m; });
  ZONES[n] = {
    ...z1, id: n, name: R.names[0], line: R.names[1], hp, dmg, speed, xp, coin, level: n,
    quota: z1.quota.map((q) => Math.round(q * (1 + 0.1 * (n - 1)))),
    alive: z1.alive.map((a) => Math.round(a * dens)), rate: z1.rate.map((r) => r / dens), surge: z1.surge.map((a) => Math.round(a * dens)),
    mix, elite: z1.elite.map((e, i) => (i === 6 ? 0 : e + elite * (i ? 1 : 0.5))),
    mini: { stage: 3, boss: R.mini }, boss: 'lt' + n, relic: RELIC_OF[n], reward: { coins: Math.round(120 * (1 + 0.6 * (n - 1))) },
  };
}
ZONES[1].speed = 1;
export const zoneData = (id) => ZONES[id] || ZONES[1];


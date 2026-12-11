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
export const zoneData = (id) => ZONES[id] || ZONES[1];
